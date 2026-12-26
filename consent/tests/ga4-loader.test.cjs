'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.join(__dirname, '../..');
const core = fs.readFileSync(path.join(rootDir, 'consent/vendor/consent-core.js'), 'utf8');
const store = fs.readFileSync(path.join(rootDir, 'consent/vendor/preferences-store.js'), 'utf8');
const loader = fs.readFileSync(path.join(rootDir, 'consent/ga4-loader.js'), 'utf8');
const adapterSource = fs.readFileSync(path.join(rootDir, 'consent/roads-consent.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'consent/vendor/roadsoftimes.json'), 'utf8'));
const MEASUREMENT_ID = 'G-QDXYG1SE7B';

function createMemoryStorage(initial) {
  return {
    data: Object.assign({}, initial || {}),
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(this.data, key) ? this.data[key] : null;
    },
    setItem(key, value) {
      this.data[key] = String(value);
    },
    removeItem(key) {
      delete this.data[key];
    }
  };
}

function createHarness(options) {
  const opts = options || {};
  const scripts = [];
  const context = {
    console,
    setTimeout,
    clearTimeout,
    location: {
      hostname: opts.hostname || 'www.roadsoftimes.com',
      href: opts.href || 'https://www.roadsoftimes.com/?q=museum&comment=1'
    },
    document: {
      referrer: opts.referrer || 'https://example.test/?name=Place',
      head: {
        appendChild(node) {
          scripts.push(node);
        }
      },
      createElement() {
        return {
          async: false,
          src: '',
          onload: null,
          setAttribute() {}
        };
      },
      get cookie() {
        return '_ga=1; blogger=1';
      },
      set cookie(_value) {},
      getElementById() { return null; },
      addEventListener() {},
      readyState: 'complete'
    }
  };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(core, context);
  vm.runInContext(store, context);
  vm.runInContext(loader, context);
  vm.runInContext(adapterSource, context);
  const storage = opts.storage || createMemoryStorage();
  const runtime = context.RoadsConsentFactory.createRuntime({
    storage,
    manifest,
    clock: opts.clock || { now: () => new Date('2026-12-26T08:00:00.000Z') },
    eventTarget: null
  });
  return { context, runtime, scripts, storage };
}

function dataLayerCommands(context) {
  return (context.dataLayer || []).map((entry) => Array.from(entry));
}

test('fresh and reject visits do not request GA4', () => {
  const page = createHarness();
  assert.equal(page.scripts.length, 0);
  page.runtime.rejectAll();
  assert.equal(page.scripts.length, 0);
});

test('preferences-only saveChoices keeps analytics off and does not load GA4', () => {
  const page = createHarness();
  const decision = page.runtime.saveChoices({
    preferences: true,
    rememberObserverLocation: false,
    analytics: false,
    media: false,
    ads: false
  });
  assert.equal(decision.choices.preferences, true);
  assert.equal(decision.choices.analytics, false);
  assert.equal(page.scripts.length, 0);
});

test('saveChoices can grant analytics without dropping the purpose', () => {
  const page = createHarness();
  const decision = page.runtime.saveChoices({
    preferences: false,
    rememberObserverLocation: false,
    analytics: true,
    media: false,
    ads: false
  });
  assert.equal(decision.choices.analytics, true);
  assert.equal(page.scripts.length, 1);
  assert.equal(page.scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID);
  page.scripts[0].onload();
  const configs = dataLayerCommands(page.context).filter((item) => item[0] === 'config');
  assert.equal(configs.length, 1);
  assert.equal(String(configs[0][2].page_location).includes('q='), false);
  assert.equal(String(configs[0][2].page_referrer).includes('name='), false);
});

test('acceptAvailable loads one GA4 tag on the canonical host', () => {
  const page = createHarness();
  page.runtime.acceptAvailable();
  assert.equal(page.runtime.consent.getDecision().choices.analytics, true);
  assert.equal(page.scripts.length, 1);
  page.scripts[0].onload();
  page.runtime.acceptAvailable();
  assert.equal(page.scripts.length, 1);
  assert.equal(dataLayerCommands(page.context).filter((item) => item[0] === 'config').length, 1);
});

test('preview hosts never load GA4', () => {
  const page = createHarness({ hostname: '127.0.0.1', href: 'http://127.0.0.1:4173/' });
  page.runtime.acceptAvailable();
  assert.equal(page.scripts.length, 0);
});

test('grant then withdraw before script executes does not configure GA4', () => {
  const page = createHarness();
  page.runtime.saveChoices({
    preferences: false,
    rememberObserverLocation: false,
    analytics: true,
    media: false,
    ads: false
  });
  page.runtime.rejectAll();
  page.scripts[0].onload();
  assert.equal(dataLayerCommands(page.context).filter((item) => item[0] === 'config').length, 0);
  assert.equal(page.context['ga-disable-' + MEASUREMENT_ID], true);
});

test('reload after a stored analytics grant loads GA4 once', () => {
  const storage = createMemoryStorage();
  const first = createHarness({ storage });
  first.runtime.acceptAvailable();
  first.scripts[0].onload();
  const second = createHarness({ storage });
  assert.equal(second.scripts.length, 1);
  second.scripts[0].onload();
  assert.equal(dataLayerCommands(second.context).filter((item) => item[0] === 'config').length, 1);
});

test('cross-tab withdrawal disables further GA4 sending', () => {
  const listeners = [];
  const storage = createMemoryStorage();
  const scripts = [];
  const context = {
    console,
    setTimeout,
    clearTimeout,
    location: { hostname: 'www.roadsoftimes.com', href: 'https://www.roadsoftimes.com/' },
    document: {
      referrer: '',
      head: { appendChild(node) { scripts.push(node); } },
      createElement() { return { async: false, src: '', onload: null, setAttribute() {} }; },
      cookie: '',
      getElementById() { return null; },
      addEventListener() {},
      readyState: 'complete'
    },
    addEventListener(type, listener) {
      if (type === 'storage') listeners.push(listener);
    },
    removeEventListener() {}
  };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(core, context);
  vm.runInContext(store, context);
  vm.runInContext(loader, context);
  vm.runInContext(adapterSource, context);
  const runtime = context.RoadsConsentFactory.createRuntime({
    storage,
    manifest,
    clock: { now: () => new Date('2026-12-26T08:00:00.000Z') },
    eventTarget: context
  });
  runtime.acceptAvailable();
  scripts[0].onload();
  storage.setItem('il-consent-v1', JSON.stringify({
    schemaVersion: 1,
    policyVersion: '2026-12-ga4-v2',
    decidedAt: '2026-12-26T08:00:00.000Z',
    expiresAt: '2027-06-24T08:00:00.000Z',
    choices: {
      preferences: false,
      rememberObserverLocation: false,
      analytics: false,
      media: false,
      ads: false
    }
  }));
  listeners.forEach((listener) => listener({ key: 'il-consent-v1' }));
  assert.equal(context['ga-disable-' + MEASUREMENT_ID], true);
});

test('re-grant after withdrawal does not duplicate config', () => {
  const page = createHarness();
  page.runtime.acceptAvailable();
  page.scripts[0].onload();
  page.runtime.rejectAll();
  page.runtime.saveChoices({
    preferences: true,
    rememberObserverLocation: false,
    analytics: true,
    media: false,
    ads: false
  });
  assert.equal(page.scripts.length, 1);
  assert.equal(dataLayerCommands(page.context).filter((item) => item[0] === 'config').length, 1);
});
