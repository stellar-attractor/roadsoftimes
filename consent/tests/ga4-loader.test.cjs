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
const DATA_LAYER = 'rotGa4DataLayer';
const COOKIE_PREFIX = 'rotga4';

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

function createCookieJar(initial) {
  const cookies = {};
  String(initial || '').split(';').forEach((part) => {
    const trimmed = part.trim();
    if (!trimmed) return;
    const eq = trimmed.indexOf('=');
    const name = eq === -1 ? trimmed : trimmed.slice(0, eq);
    const value = eq === -1 ? '' : trimmed.slice(eq + 1);
    cookies[name] = value;
  });
  return {
    cookies,
    get cookie() {
      return Object.keys(cookies).map((name) => name + '=' + cookies[name]).join('; ');
    },
    set cookie(value) {
      const parts = String(value).split(';');
      const first = parts[0] || '';
      const eq = first.indexOf('=');
      const name = (eq === -1 ? first : first.slice(0, eq)).trim();
      const cookieValue = eq === -1 ? '' : first.slice(eq + 1);
      const expired = parts.some((part) => /max-age\s*=\s*0/i.test(part));
      if (expired) delete cookies[name];
      else cookies[name] = cookieValue;
    }
  };
}

function createHarness(options) {
  const opts = options || {};
  const scripts = [];
  const jar = createCookieJar(opts.cookie || '_ga=keep-me; _ga_OTHER_PROPERTY=1; _gad=1; _gid=1; blogger=1');
  const foreignCalls = [];
  const context = {
    URL,
    URLSearchParams,
    console,
    setTimeout,
    clearTimeout,
    dataLayer: [{ foreign: true }],
    gtag() {
      foreignCalls.push(Array.from(arguments));
    },
    location: {
      hostname: opts.hostname || 'www.roadsoftimes.com',
      href: opts.href || 'https://www.roadsoftimes.com/museum?latitude=51.2&observerName=Test&utm_source=news&UTM_CAMPAIGN=Winter#comment=1'
    },
    document: {
      referrer: opts.referrer || 'https://example.test/?email=example%40invalid.test&utm_medium=ref#secret',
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
          onerror: null,
          setAttribute() {}
        };
      },
      get cookie() {
        return jar.cookie;
      },
      set cookie(value) {
        jar.cookie = value;
      },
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
  return { context, runtime, scripts, storage, jar, foreignCalls };
}

function ownCommands(context) {
  return (context[DATA_LAYER] || []).map((entry) => Array.from(entry));
}

function assertForeignUntouched(page) {
  assert.equal(page.foreignCalls.length, 0);
  assert.deepEqual(page.context.dataLayer, [{ foreign: true }]);
  assert.equal(page.jar.cookies._ga, 'keep-me');
  assert.equal(page.jar.cookies._ga_OTHER_PROPERTY, '1');
  assert.equal(page.jar.cookies._gad, '1');
  assert.equal(page.jar.cookies._gid, '1');
  assert.equal(page.jar.cookies.blogger, '1');
}

test('fresh and reject visits do not request GA4 or touch foreign tags', () => {
  const page = createHarness();
  assert.equal(page.scripts.length, 0);
  assertForeignUntouched(page);
  page.runtime.rejectAll();
  assert.equal(page.scripts.length, 0);
  assertForeignUntouched(page);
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
  assertForeignUntouched(page);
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
  assert.equal(
    page.scripts[0].src,
    'https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID + '&l=' + DATA_LAYER
  );
  page.scripts[0].onload();
  const configs = ownCommands(page.context).filter((item) => item[0] === 'config');
  assert.equal(configs.length, 1);
  assert.equal(configs[0][2].cookie_prefix, COOKIE_PREFIX);
  assert.equal(configs[0][2].page_location, 'https://www.roadsoftimes.com/museum?utm_source=news&UTM_CAMPAIGN=Winter');
  assert.equal(configs[0][2].page_referrer, 'https://example.test/?utm_medium=ref');
  assertForeignUntouched(page);
});

test('acceptAvailable loads one GA4 tag on the canonical host', () => {
  const page = createHarness();
  page.runtime.acceptAvailable();
  assert.equal(page.runtime.consent.getDecision().choices.analytics, true);
  assert.equal(page.scripts.length, 1);
  page.scripts[0].onload();
  page.runtime.acceptAvailable();
  page.context.ILGa4Loader.sync(page.runtime.consent);
  assert.equal(page.scripts.length, 1);
  assert.equal(ownCommands(page.context).filter((item) => item[0] === 'config').length, 1);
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
  assert.equal(ownCommands(page.context).filter((item) => item[0] === 'config').length, 0);
  assert.equal(page.context['ga-disable-' + MEASUREMENT_ID], true);
  assertForeignUntouched(page);
});

test('repeated grant while in flight does not configure before load', () => {
  const page = createHarness();
  page.runtime.acceptAvailable();
  page.runtime.acceptAvailable();
  assert.equal(page.scripts.length, 1);
  assert.equal(ownCommands(page.context).filter((item) => item[0] === 'config').length, 0);
  page.scripts[0].onload();
  assert.equal(ownCommands(page.context).filter((item) => item[0] === 'config').length, 1);
});

test('script load error is not treated as successful collection', () => {
  const page = createHarness();
  page.runtime.acceptAvailable();
  page.scripts[0].onerror();
  page.runtime.acceptAvailable();
  assert.equal(page.scripts.length, 1);
  assert.equal(ownCommands(page.context).filter((item) => item[0] === 'config').length, 0);
});

test('reload after a stored analytics grant loads GA4 once', () => {
  const storage = createMemoryStorage();
  const first = createHarness({ storage });
  first.runtime.acceptAvailable();
  first.scripts[0].onload();
  const second = createHarness({ storage });
  assert.equal(second.scripts.length, 1);
  second.scripts[0].onload();
  assert.equal(ownCommands(second.context).filter((item) => item[0] === 'config').length, 1);
});

test('cross-tab withdrawal disables further GA4 sending', () => {
  const listeners = [];
  const storage = createMemoryStorage();
  const scripts = [];
  const context = {
    URL,
    URLSearchParams,
    console,
    setTimeout,
    clearTimeout,
    location: { hostname: 'www.roadsoftimes.com', href: 'https://www.roadsoftimes.com/' },
    document: {
      referrer: '',
      head: { appendChild(node) { scripts.push(node); } },
      createElement() { return { async: false, src: '', onload: null, onerror: null, setAttribute() {} }; },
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
  page.jar.cookies[COOKIE_PREFIX + '_ga'] = 'own';
  page.runtime.rejectAll();
  assert.equal(page.jar.cookies[COOKIE_PREFIX + '_ga'], undefined);
  page.runtime.saveChoices({
    preferences: true,
    rememberObserverLocation: false,
    analytics: true,
    media: false,
    ads: false
  });
  assert.equal(page.scripts.length, 1);
  assert.equal(ownCommands(page.context).filter((item) => item[0] === 'config').length, 1);
  assertForeignUntouched(page);
});

test('denied startup deletes a prior-page own GA4 cookie and leaves foreign cookies', () => {
  const page = createHarness({
    cookie: '_ga=keep-me; _ga_OTHER_PROPERTY=1; _gad=1; _gid=1; blogger=1; rotga4_ga=prior; rotga4_ga_QDXYG1SE7B=prior-stream'
  });
  assert.equal(page.scripts.length, 0);
  assert.equal(page.jar.cookies.rotga4_ga, undefined);
  assert.equal(page.jar.cookies.rotga4_ga_QDXYG1SE7B, undefined);
  assertForeignUntouched(page);
});

test('grant then withdraw while loading deletes a prior-page own GA4 cookie', () => {
  const page = createHarness();
  page.runtime.acceptAvailable();
  assert.equal(page.scripts.length, 1);
  page.jar.cookies.rotga4_ga = 'prior';
  page.runtime.rejectAll();
  assert.equal(page.jar.cookies.rotga4_ga, undefined);
  page.scripts[0].onload();
  assert.equal(ownCommands(page.context).filter((item) => item[0] === 'config').length, 0);
  assertForeignUntouched(page);
});

test('second withdrawal after re-grant deletes a newly created own GA4 cookie', () => {
  const page = createHarness();
  page.runtime.acceptAvailable();
  page.scripts[0].onload();
  page.jar.cookies[COOKIE_PREFIX + '_ga'] = 'first';
  page.runtime.rejectAll();
  assert.equal(page.jar.cookies[COOKIE_PREFIX + '_ga'], undefined);
  page.runtime.saveChoices({
    preferences: true,
    rememberObserverLocation: false,
    analytics: true,
    media: false,
    ads: false
  });
  page.jar.cookies[COOKIE_PREFIX + '_ga'] = 'second';
  page.runtime.rejectAll();
  assert.equal(page.jar.cookies[COOKIE_PREFIX + '_ga'], undefined);
  assert.equal(ownCommands(page.context).filter((item) => item[0] === 'config').length, 1);
  assert.equal(page.context['ga-disable-' + MEASUREMENT_ID], true);
  assertForeignUntouched(page);
});

test('sanitizeUrl keeps safe UTM attribution and drops sensitive query and hash', () => {
  const page = createHarness();
  const cleaned = page.context.ILGa4Loader.sanitizeUrl(
    'https://user:pass@www.roadsoftimes.com/path?utm_id=abc&email=a%40b.test#frag'
  );
  assert.equal(cleaned, 'https://www.roadsoftimes.com/path?utm_id=abc');
});
