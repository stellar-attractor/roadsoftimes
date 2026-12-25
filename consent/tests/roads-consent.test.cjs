'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '../..');
const core = fs.readFileSync(path.join(root, 'consent/vendor/consent-core.js'), 'utf8');
const store = fs.readFileSync(path.join(root, 'consent/vendor/preferences-store.js'), 'utf8');
const adapterSource = fs.readFileSync(path.join(root, 'consent/roads-consent.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'consent/vendor/roadsoftimes.json'), 'utf8'));

function createMemoryStorage(initial) {
  return {
    data: Object.assign({}, initial || {}),
    log: [],
    getItem(key) {
      this.log.push({ op: 'get', key });
      return Object.prototype.hasOwnProperty.call(this.data, key) ? this.data[key] : null;
    },
    setItem(key, value) {
      this.log.push({ op: 'set', key, value: String(value) });
      this.data[key] = String(value);
    },
    removeItem(key) {
      this.log.push({ op: 'remove', key });
      delete this.data[key];
    }
  };
}

function loadRuntime(storage, clock) {
  const context = {
    window: {},
    document: {
      getElementById() { return null; },
      addEventListener() {},
      readyState: 'complete'
    },
    console,
    setTimeout,
    clearTimeout
  };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(core, context);
  vm.runInContext(store, context);
  vm.runInContext(adapterSource, context);
  return context.RoadsConsentFactory.createRuntime({
    storage,
    manifest,
    clock: clock || { now: () => new Date('2026-12-25T12:00:00.000Z') },
    eventTarget: null
  });
}

test('fresh visit does not read or write optional preference keys', () => {
  const storage = createMemoryStorage({
    'rot-view': 'feed',
    'rot-sidebar-tab': 'sidebartab3'
  });
  const runtime = loadRuntime(storage);
  assert.equal(runtime.restoreView(), 'cards');
  assert.equal(runtime.restoreSidebarTab(), 'sidebartab2');
  const optional = storage.log.filter((entry) =>
    entry.key === 'rot-view' || entry.key === 'rot-sidebar-tab' || entry.key === 'rot-ui-settings'
  );
  assert.deepEqual(optional, []);
});

test('denied visit keeps controls in memory and writes no optional storage', () => {
  const storage = createMemoryStorage();
  const runtime = loadRuntime(storage);
  runtime.rejectAll();
  runtime.setView('feed');
  runtime.setSidebarTab('sidebartab3');
  assert.equal(runtime.getLiveSettings().view, 'feed');
  assert.equal(runtime.getLiveSettings().sidebarTab, 'sidebartab3');
  assert.equal(storage.getItem('rot-ui-settings'), null);
  assert.equal(storage.getItem('rot-view'), null);
  assert.equal(runtime.getWritePersisted(), false);
});

test('accept migrates valid legacy values and persists the owned envelope', () => {
  const storage = createMemoryStorage({
    'rot-view': 'feed',
    'rot-sidebar-tab': 'sidebartab3'
  });
  const runtime = loadRuntime(storage);
  runtime.acceptAvailable();
  const envelope = JSON.parse(storage.getItem('rot-ui-settings'));
  assert.equal(envelope.value.view, 'feed');
  assert.equal(envelope.value.sidebarTab, 'sidebartab3');
  assert.equal(storage.getItem('rot-view'), null);
  assert.equal(storage.getItem('rot-sidebar-tab'), null);
  assert.equal(runtime.getWritePersisted(), true);
});

test('session choice wins over legacy migration', () => {
  const storage = createMemoryStorage({
    'rot-view': 'feed',
    'rot-sidebar-tab': 'sidebartab3'
  });
  const runtime = loadRuntime(storage);
  runtime.setView('cards');
  runtime.acceptAvailable();
  const envelope = JSON.parse(storage.getItem('rot-ui-settings'));
  assert.equal(envelope.value.view, 'cards');
  assert.equal(envelope.value.sidebarTab, 'sidebartab3');
});

test('reload restores authorized settings only', () => {
  const storage = createMemoryStorage();
  const first = loadRuntime(storage);
  first.acceptAvailable();
  first.setView('feed');
  first.setSidebarTab('sidebartab3');
  const second = loadRuntime(storage);
  assert.equal(second.restoreView(), 'feed');
  assert.equal(second.restoreSidebarTab(), 'sidebartab3');
});

test('revoke clears owned storage and keeps live settings', () => {
  const storage = createMemoryStorage();
  const runtime = loadRuntime(storage);
  runtime.acceptAvailable();
  runtime.setView('feed');
  runtime.rejectAll();
  assert.equal(runtime.getLiveSettings().view, 'feed');
  assert.equal(storage.getItem('rot-ui-settings'), null);
  assert.equal(runtime.getWritePersisted(), false);
});

test('invalid stored envelope is ignored', () => {
  const storage = createMemoryStorage();
  const first = loadRuntime(storage);
  first.acceptAvailable();
  storage.setItem('rot-ui-settings', '{"schemaVersion":1,"value":{"view":"nope"}}');
  const second = loadRuntime(storage);
  assert.equal(second.restoreView(), 'cards');
});

test('quota failure keeps memory state and does not claim a save', () => {
  const storage = createMemoryStorage();
  storage.setItem = function () {
    throw new Error('quota');
  };
  const runtime = loadRuntime(storage);
  runtime.acceptAvailable();
  runtime.setView('feed');
  assert.equal(runtime.getLiveSettings().view, 'feed');
  assert.equal(runtime.getWritePersisted(), false);
  assert.match(runtime.statusText(), /не сохраняет/);
});

test('same-grant revalidation does not promote a failed write to saved', () => {
  const storage = createMemoryStorage();
  let fail = false;
  const original = storage.setItem.bind(storage);
  storage.setItem = function (key, value) {
    if (fail && key === 'rot-ui-settings') {
      throw new Error('quota');
    }
    return original(key, value);
  };
  const runtime = loadRuntime(storage);
  runtime.acceptAvailable();
  fail = true;
  runtime.setView('feed');
  assert.equal(runtime.getWritePersisted(), false);
  runtime.consent.revalidate();
  assert.equal(runtime.getWritePersisted(), false);
  assert.match(runtime.statusText(), /не сохраняет/);
});

test('expired decision returns defaults on the next visit', () => {
  const storage = createMemoryStorage();
  const first = loadRuntime(storage, { now: () => new Date('2026-01-01T00:00:00.000Z') });
  first.acceptAvailable();
  first.setView('feed');
  const later = loadRuntime(storage, { now: () => new Date('2026-12-25T00:00:00.000Z') });
  assert.equal(later.restoreView(), 'cards');
});

test('dialog commit path rejects without recursion', () => {
  const storage = createMemoryStorage();
  const runtime = loadRuntime(storage);
  const originalCommit = runtime.consent.commit.bind(runtime.consent);
  runtime.consent.commit = function (action, choices) {
    if (action === 'acceptAvailable') {
      return runtime.acceptAvailable();
    }
    if (action === 'rejectAll') {
      return runtime.rejectAll();
    }
    if (action === 'saveChoices') {
      return runtime.saveChoices(choices);
    }
    return originalCommit(action, choices);
  };
  const decision = runtime.consent.commit('rejectAll');
  assert.equal(decision.status, 'decided');
  assert.equal(decision.choices.preferences, false);
  runtime.setView('feed');
  runtime.setSidebarTab('sidebartab3');
  assert.equal(runtime.getLiveSettings().view, 'feed');
  assert.equal(storage.getItem('rot-ui-settings'), null);
});

test('cross-tab withdrawal clears owned settings and keeps the live view', () => {
  const storage = createMemoryStorage();
  const listeners = [];
  const eventTarget = {
    addEventListener(type, listener) {
      if (type === 'storage') {
        listeners.push(listener);
      }
    },
    removeEventListener() {}
  };
  const context = {
    window: {},
    document: {
      getElementById() { return null; },
      addEventListener() {},
      readyState: 'complete'
    },
    console,
    setTimeout,
    clearTimeout
  };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(core, context);
  vm.runInContext(store, context);
  vm.runInContext(adapterSource, context);
  const runtime = context.RoadsConsentFactory.createRuntime({
    storage,
    manifest,
    clock: { now: () => new Date('2026-12-25T12:00:00.000Z') },
    eventTarget
  });
  runtime.acceptAvailable();
  runtime.setView('feed');
  assert.equal(JSON.parse(storage.getItem('rot-ui-settings')).value.view, 'feed');
  storage.setItem('il-consent-v1', JSON.stringify({
    schemaVersion: 1,
    policyVersion: '2026-12-v1',
    decidedAt: '2026-12-25T12:00:00.000Z',
    expiresAt: '2027-06-23T12:00:00.000Z',
    choices: {
      preferences: false,
      rememberObserverLocation: false,
      analytics: false,
      media: false,
      ads: false
    }
  }));
  storage.removeItem('rot-ui-settings');
  listeners.forEach((listener) => listener({ key: 'il-consent-v1' }));
  assert.equal(runtime.getLiveSettings().view, 'feed');
  assert.equal(storage.getItem('rot-ui-settings'), null);
  assert.equal(runtime.consent.getDecision().choices.preferences, false);
});

test('youtube helper extracts the allowed provider id', () => {
  const runtimeContext = { window: {}, document: { getElementById() { return null; } } };
  runtimeContext.window = runtimeContext;
  vm.createContext(runtimeContext);
  vm.runInContext(adapterSource, runtimeContext);
  assert.equal(
    runtimeContext.RoadsConsentFactory.youtubeIdFromUrl('https://www.youtube.com/embed/yAxBBdmWYAA?si=1'),
    'yAxBBdmWYAA'
  );
});
