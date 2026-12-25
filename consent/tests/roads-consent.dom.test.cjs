'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '../..');
const core = fs.readFileSync(path.join(root, 'consent/vendor/consent-core.js'), 'utf8');
const store = fs.readFileSync(path.join(root, 'consent/vendor/preferences-store.js'), 'utf8');
const ui = fs.readFileSync(path.join(root, 'consent/vendor/consent-ui.js'), 'utf8');
const adapterSource = fs.readFileSync(path.join(root, 'consent/roads-consent.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'consent/vendor/roadsoftimes.json'), 'utf8'));

function createMemoryStorage() {
  return {
    data: {},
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

function createDocument() {
  const observers = [];
  const listeners = {};

  function matches(node, selector) {
    let rest = selector.trim();
    if (!rest) {
      return false;
    }
    const tag = rest.match(/^[a-zA-Z0-9-]+/);
    if (tag) {
      if (node.tagName !== tag[0].toUpperCase()) {
        return false;
      }
      rest = rest.slice(tag[0].length);
    }
    while (rest) {
      if (rest[0] === '.') {
        const name = rest.slice(1).match(/^[a-zA-Z0-9_-]+/);
        if (!name || !` ${node.className || ''} `.includes(` ${name[0]} `)) {
          return false;
        }
        rest = rest.slice(1 + name[0].length);
      } else if (rest[0] === '#') {
        const id = rest.slice(1).match(/^[a-zA-Z0-9_-]+/);
        if (!id || node.attrs.id !== id[0]) {
          return false;
        }
        rest = rest.slice(1 + id[0].length);
      } else if (rest[0] === '[') {
        const end = rest.indexOf(']');
        if (end < 0) {
          return false;
        }
        const body = rest.slice(1, end);
        rest = rest.slice(end + 1);
        const contains = body.split('*=');
        if (contains.length === 2) {
          const value = String(node.attrs[contains[0]] || node[contains[0]] || '');
          const expected = contains[1].replace(/^['"]|['"]$/g, '');
          if (!value.includes(expected)) {
            return false;
          }
        } else if (body.includes('=')) {
          const parts = body.split('=');
          const expected = parts.slice(1).join('=').replace(/^['"]|['"]$/g, '');
          if (node.attrs[parts[0]] !== expected) {
            return false;
          }
        } else if (!Object.prototype.hasOwnProperty.call(node.attrs, body)) {
          return false;
        }
      } else {
        return false;
      }
    }
    return true;
  }

  function collect(node, selector, out) {
    (node.children || []).forEach((child) => {
      selector.split(',').forEach((part) => {
        if (matches(child, part.trim())) {
          out.push(child);
        }
      });
      collect(child, selector, out);
    });
    return out;
  }

  function makeNode(tag) {
    const node = {
      tagName: tag.toUpperCase(),
      children: [],
      attrs: {},
      parentNode: null,
      className: '',
      hidden: false,
      textContent: '',
      style: {},
      listeners: {},
      set src(value) {
        this.attrs.src = String(value);
      },
      get src() {
        return this.attrs.src || '';
      },
      get firstChild() {
        return this.children[0] || null;
      },
      appendChild(child) {
        child.parentNode = this;
        this.children.push(child);
        notify(child);
        return child;
      },
      removeChild(child) {
        const index = this.children.indexOf(child);
        if (index >= 0) {
          this.children.splice(index, 1);
          child.parentNode = null;
        }
        return child;
      },
      replaceChild(next, previous) {
        const index = this.children.indexOf(previous);
        if (index < 0) {
          throw new Error('missing-child');
        }
        next.parentNode = this;
        previous.parentNode = null;
        this.children[index] = next;
        notify(next);
        return previous;
      },
      setAttribute(name, value) {
        this.attrs[name] = String(value);
        if (name === 'src') {
          this.src = String(value);
        }
        if (name === 'class') {
          this.className = String(value);
        }
      },
      getAttribute(name) {
        return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null;
      },
      addEventListener(type, listener) {
        this.listeners[type] = this.listeners[type] || [];
        this.listeners[type].push(listener);
      },
      querySelector(selector) {
        return collect(this, selector, [])[0] || null;
      },
      querySelectorAll(selector) {
        return collect(this, selector, []);
      },
      cloneNode(deep) {
        const copy = makeNode(this.tagName.toLowerCase());
        copy.className = this.className;
        copy.textContent = this.textContent;
        copy.hidden = this.hidden;
        Object.keys(this.attrs).forEach((name) => copy.setAttribute(name, this.attrs[name]));
        if (deep !== false) {
          this.children.forEach((child) => copy.appendChild(child.cloneNode(true)));
        }
        return copy;
      },
      click() {
        dispatch(this, { type: 'click', target: this, preventDefault() {} });
      }
    };
    return node;
  }

  function dispatch(node, event) {
    let current = node;
    while (current) {
      (current.listeners[event.type] || []).forEach((listener) => listener(event));
      current = current === document ? null : current.parentNode;
    }
  }

  function notify(node) {
    observers.slice().forEach((observer) => {
      observer.callback([{ addedNodes: [node] }]);
    });
  }

  const document = makeNode('#document');
  document.documentElement = makeNode('html');
  document.body = makeNode('body');
  document.appendChild(document.documentElement);
  document.documentElement.appendChild(document.body);
  document.readyState = 'complete';
  document.createElement = makeNode;
  document.getElementById = function (id) {
    return collect(document.documentElement, `#${id}`, [])[0] || null;
  };
  document.querySelector = function (selector) {
    return collect(document.documentElement, selector, [])[0] || null;
  };
  document.querySelectorAll = function (selector) {
    return collect(document.documentElement, selector, []);
  };
  document.addEventListener = function (type, listener) {
    listeners[type] = listeners[type] || [];
    listeners[type].push(listener);
  };
  document.listeners = listeners;
  document.MutationObserver = class {
    constructor(callback) {
      this.callback = callback;
    }
    observe() {
      observers.push(this);
    }
    disconnect() {
      const index = observers.indexOf(this);
      if (index >= 0) {
        observers.splice(index, 1);
      }
    }
  };
  return document;
}

function bootPage(storage, options) {
  const document = createDocument();
  const iframe = document.createElement('iframe');
  iframe.setAttribute('src', 'https://www.youtube.com/embed/yAxBBdmWYAA');
  document.body.appendChild(iframe);
  const footer = document.createElement('a');
  footer.setAttribute('href', '#rot-privacy-notice');
  footer.setAttribute('data-notice', 'privacy');
  footer.textContent = 'Уведомление о конфиденциальности';
  document.body.appendChild(footer);
  const footerHost = document.createElement('span');
  footerHost.setAttribute('id', 'rot-consent-footer');
  document.body.appendChild(footerHost);
  const manifestNode = document.createElement('script');
  manifestNode.setAttribute('id', 'il-consent-manifest');
  manifestNode.textContent = JSON.stringify(manifest);
  document.body.appendChild(manifestNode);

  const context = {
    window: {},
    document,
    MutationObserver: document.MutationObserver,
    console,
    setTimeout,
    clearTimeout,
    localStorage: storage
  };
  context.window = context;
  context.globalThis = context;
  vm.createContext(context);
  if (options && options.noticeBeforeBoot) {
    appendNotice(document);
  }
  vm.runInContext(core, context);
  vm.runInContext(store, context);
  vm.runInContext(ui, context);
  vm.runInContext(adapterSource, context);
  if (options && options.noticeAfterBoot) {
    appendNotice(document);
  }
  return { document, context, runtime: context.RoadsConsent };
}

function appendNotice(document) {
  const notice = document.createElement('div');
  notice.setAttribute('id', 'rot-privacy-notice');
  notice.hidden = true;
  const close = document.createElement('button');
  close.setAttribute('data-notice-close', 'privacy');
  close.textContent = 'Закрыть';
  notice.appendChild(close);
  document.body.appendChild(notice);
  return notice;
}

function clickText(document, text, occurrence) {
  const nodes = document.querySelectorAll('button,a').filter((item) => item.textContent === text);
  const node = nodes[occurrence || 0];
  if (!node) {
    throw new Error(`missing-control:${text}`);
  }
  node.click();
  return node;
}

test('authorized player survives the observer and a later revoke', () => {
  const storage = createMemoryStorage();
  const page = bootPage(storage, { noticeBeforeBoot: true });
  const document = page.document;
  assert.equal(document.querySelectorAll('iframe').length, 0);
  assert.equal(document.querySelectorAll('.rot-media-host').length, 1);
  clickText(document, 'Принять');
  clickText(document, 'Загрузить это видео YouTube');
  assert.equal(document.querySelectorAll('iframe').length, 1);
  assert.equal(document.querySelectorAll('.rot-media-host').length, 1);
  assert.equal(document.querySelector('iframe').getAttribute('data-rot-owned-player'), 'true');
  clickText(document, 'Настройки конфиденциальности');
  clickText(document, 'Отклонить');
  assert.equal(document.querySelectorAll('iframe').length, 0);
  clickText(document, 'Загрузить это видео YouTube');
  assert.equal(document.querySelectorAll('iframe').length, 1);
  assert.equal(document.querySelectorAll('.rot-media-host').length, 1);
  assert.equal(page.runtime.consent.getDecision().choices.media, false);
  assert.equal(JSON.parse(storage.getItem('il-consent-v1')).choices.media, false);
});

test('fresh explicit click loads one video without a global media grant', () => {
  const storage = createMemoryStorage();
  const page = bootPage(storage, { noticeBeforeBoot: true });
  const document = page.document;
  assert.equal(document.querySelectorAll('iframe').length, 0);
  clickText(document, 'Загрузить это видео YouTube');
  assert.equal(document.querySelectorAll('iframe').length, 1);
  assert.equal(document.querySelectorAll('.rot-media-host').length, 1);
  assert.equal(page.runtime.consent.getDecision().status, 'undecided');
  assert.equal(page.runtime.consent.getDecision().choices.media, false);
  assert.equal(storage.getItem('il-consent-v1'), null);
});

test('reject then explicit click loads one video without changing stored consent', () => {
  const storage = createMemoryStorage();
  const page = bootPage(storage, { noticeBeforeBoot: true });
  const document = page.document;
  clickText(document, 'Отклонить');
  assert.equal(document.querySelectorAll('iframe').length, 0);
  clickText(document, 'Загрузить это видео YouTube');
  assert.equal(document.querySelectorAll('iframe').length, 1);
  assert.equal(document.querySelectorAll('.rot-media-host').length, 1);
  assert.equal(page.runtime.consent.getDecision().choices.media, false);
  assert.equal(JSON.parse(storage.getItem('il-consent-v1')).choices.media, false);
});

test('privacy notice opens after boot from footer and settings', () => {
  const storage = createMemoryStorage();
  const { document } = bootPage(storage, { noticeAfterBoot: true });
  const notice = document.getElementById('rot-privacy-notice');
  assert.equal(notice.hidden, true);
  clickText(document, 'Уведомление о конфиденциальности');
  assert.equal(notice.hidden, false);
  clickText(document, 'Закрыть');
  assert.equal(notice.hidden, true);
  clickText(document, 'Настроить');
  clickText(document, 'Уведомление о конфиденциальности', 1);
  assert.equal(notice.hidden, false);
  clickText(document, 'Закрыть');
  assert.equal(notice.hidden, true);
});
