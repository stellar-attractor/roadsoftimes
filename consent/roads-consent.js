(function (root) {
  "use strict";

  var SETTINGS_KEY = "rot-ui-settings";
  var LEGACY_VIEW_KEY = "rot-view";
  var LEGACY_TAB_KEY = "rot-sidebar-tab";
  var DEFAULT_VIEW = "cards";
  var DEFAULT_TAB = "sidebartab2";
  var VALID_VIEWS = { cards: true, feed: true };
  var VALID_TABS = { sidebartab2: true, sidebartab3: true };

  var COPY = {
    banner:
      "Сайт использует необходимые технологии, чтобы показать страницы. Запоминание вида «Карточки / Лента», вкладки «Метки / Архив» и статистика посещений включаются только по вашему выбору. Решение можно изменить позже.",
    accept: "Принять",
    reject: "Отклонить",
    manage: "Настроить",
    save: "Сохранить",
    cancel: "Отмена",
    settingsTitle: "Настройки конфиденциальности",
    footer: "Настройки конфиденциальности",
    noticeMissing: "Уведомление о конфиденциальности недоступно.",
    noticeLink: "Уведомление о конфиденциальности",
    purposes: {
      preferences: "Запоминать вид ленты и вкладку боковой колонки на этом устройстве.",
      analytics: "Статистика посещений (Google Analytics)"
    }
  };

  function resolveStorage() {
    try {
      return root.localStorage;
    } catch (err) {
      return null;
    }
  }

  function readManifest() {
    var node = document.getElementById("il-consent-manifest");
    if (!node) {
      throw new Error("missing-manifest");
    }
    return JSON.parse(node.textContent);
  }

  function isValidView(value) {
    return typeof value === "string" && VALID_VIEWS[value] === true;
  }

  function isValidTab(value) {
    return typeof value === "string" && VALID_TABS[value] === true;
  }

  function isSettingsObject(value) {
    return (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      isValidView(value.view) &&
      isValidTab(value.sidebarTab)
    );
  }

  function readLegacyValue(storage, key, validator) {
    if (!storage || typeof storage.getItem !== "function") {
      return null;
    }
    try {
      var raw = storage.getItem(key);
      return validator(raw) ? raw : null;
    } catch (err) {
      return null;
    }
  }

  function clearLegacyKeys(storage) {
    if (!storage || typeof storage.removeItem !== "function") {
      return;
    }
    try {
      storage.removeItem(LEGACY_VIEW_KEY);
      storage.removeItem(LEGACY_TAB_KEY);
    } catch (err) {}
  }

  function noticeNode() {
    return document.getElementById("rot-privacy-notice");
  }

  function isNoticeTrigger(target) {
    var node = target;
    while (node && node !== document) {
      if (node.getAttribute) {
        if (node.getAttribute("data-notice") === "privacy") {
          return true;
        }
        if (node.getAttribute("href") === "#rot-privacy-notice") {
          return true;
        }
      }
      node = node.parentNode;
    }
    return false;
  }

  function openPrivacyNotice(event) {
    var notice = noticeNode();
    if (!notice) {
      return false;
    }
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }
    notice.hidden = false;
    return true;
  }

  function closePrivacyNotice() {
    var notice = noticeNode();
    if (notice) {
      notice.hidden = true;
    }
  }

  function createRuntime(options) {
    var opts = options || {};
    var storage = Object.prototype.hasOwnProperty.call(opts, "storage")
      ? opts.storage
      : resolveStorage();
    var api = root.ILConsent;
    if (!api || typeof api.createConsentManager !== "function") {
      throw new Error("missing-consent-vendor");
    }

    var consent = api.createConsentManager({
      manifest: opts.manifest || readManifest(),
      storage: storage,
      clock: opts.clock || { now: function () { return new Date(); } },
      eventTarget: opts.eventTarget === undefined ? root : opts.eventTarget
    });
    if (root.ILGa4Loader && typeof root.ILGa4Loader.attach === "function") {
      root.ILGa4Loader.attach(consent);
    }
    var vendorCommit = consent.commit.bind(consent);
    var store = api.createPreferencesStore({
      consent: consent,
      storage: storage,
      definitions: [
        {
          key: SETTINGS_KEY,
          purpose: "preferences",
          schemaVersion: 1,
          validate: isSettingsObject
        }
      ]
    });
    var live = {
      view: DEFAULT_VIEW,
      sidebarTab: DEFAULT_TAB
    };
    var session = {
      viewChanged: false,
      tabChanged: false
    };
    var lastWritePersisted = false;

    function canRestore() {
      var decision = consent.getDecision();
      return (
        decision.status === "decided" &&
        decision.choices.preferences === true &&
        decision.persistence === "storage"
      );
    }

    function currentSettings() {
      return { view: live.view, sidebarTab: live.sidebarTab };
    }

    function persistLiveSettings() {
      if (!consent.isAllowed("preferences")) {
        lastWritePersisted = false;
        return { persisted: false, memory: false };
      }
      var write = store.set(SETTINGS_KEY, currentSettings());
      lastWritePersisted = write.persisted === true;
      return write;
    }

    function restoreAuthorizedSettings() {
      if (!canRestore()) {
        return currentSettings();
      }
      var stored = store.get(SETTINGS_KEY);
      if (!isSettingsObject(stored)) {
        return currentSettings();
      }
      if (!session.viewChanged) {
        live.view = stored.view;
      }
      if (!session.tabChanged) {
        live.sidebarTab = stored.sidebarTab;
      }
      return currentSettings();
    }

    function migrateLegacyIfNeeded() {
      var next = currentSettings();
      if (!session.viewChanged) {
        var legacyView = readLegacyValue(storage, LEGACY_VIEW_KEY, isValidView);
        if (legacyView) {
          next.view = legacyView;
        }
      }
      if (!session.tabChanged) {
        var legacyTab = readLegacyValue(storage, LEGACY_TAB_KEY, isValidTab);
        if (legacyTab) {
          next.sidebarTab = legacyTab;
        }
      }
      live.view = next.view;
      live.sidebarTab = next.sidebarTab;
      return next;
    }

    function applyLiveView() {
      if (typeof root.rotApplyView === "function") {
        root.rotApplyView(live.view);
      }
    }

    function applyLiveTab() {
      if (typeof root.rotApplySidebarTab === "function") {
        root.rotApplySidebarTab(live.sidebarTab);
      }
    }

    function acceptPreferences() {
      migrateLegacyIfNeeded();
      persistLiveSettings();
      clearLegacyKeys(storage);
      applyLiveView();
      applyLiveTab();
    }

    function refusePreferences() {
      store.clearPurpose("preferences");
      clearLegacyKeys(storage);
      lastWritePersisted = false;
    }

    consent.subscribe(function (decision) {
      var allowed =
        decision.status === "decided" &&
        decision.choices.preferences === true &&
        decision.persistence === "storage";
      if (!allowed) {
        lastWritePersisted = false;
        if (decision.status === "decided" && decision.choices.preferences !== true) {
          refusePreferences();
        }
      } else if (decision.choices.preferences === true && !session.viewChanged && !session.tabChanged) {
        restoreAuthorizedSettings();
        applyLiveView();
        applyLiveTab();
      }
    });

    restoreAuthorizedSettings();

    return {
      consent: consent,
      store: store,
      storage: storage,
      copy: COPY,
      getLiveSettings: currentSettings,
      getWritePersisted: function () {
        return lastWritePersisted;
      },
      setView: function (view) {
        if (!isValidView(view)) {
          return currentSettings();
        }
        live.view = view;
        session.viewChanged = true;
        persistLiveSettings();
        applyLiveView();
        return currentSettings();
      },
      setSidebarTab: function (tab) {
        if (!isValidTab(tab)) {
          return currentSettings();
        }
        live.sidebarTab = tab;
        session.tabChanged = true;
        persistLiveSettings();
        applyLiveTab();
        return currentSettings();
      },
      restoreView: function () {
        restoreAuthorizedSettings();
        applyLiveView();
        return live.view;
      },
      restoreSidebarTab: function () {
        restoreAuthorizedSettings();
        applyLiveTab();
        return live.sidebarTab;
      },
      acceptAvailable: function () {
        var decision = vendorCommit("acceptAvailable");
        if (decision.choices.preferences) {
          acceptPreferences();
        } else {
          refusePreferences();
        }
        return decision;
      },
      rejectAll: function () {
        var decision = vendorCommit("rejectAll");
        refusePreferences();
        return decision;
      },
      saveChoices: function (choices) {
        var decision = vendorCommit("saveChoices", choices);
        if (decision.choices.preferences) {
          acceptPreferences();
        } else {
          refusePreferences();
        }
        return decision;
      },
      statusText: function () {
        var decision = consent.getDecision();
        if (decision.status === "decided" && decision.choices.preferences) {
          return lastWritePersisted && decision.persistence === "storage"
            ? "Настройки интерфейса запоминаются в этом браузере."
            : "Настройки работают в этом визите, но браузер их не сохраняет.";
        }
        return "Настройки интерфейса не запоминаются между визитами.";
      }
    };
  }

  function mountUi(runtime) {
    var footerHost = document.getElementById("rot-consent-footer") || document.body;
    var ui = root.ILConsent.createConsentUI({
      consent: runtime.consent,
      document: document,
      footerHost: footerHost,
      noticeHref: "#rot-privacy-notice",
      copy: runtime.copy
    });
    var bannerTitle = document.getElementById("il-consent-banner-title");
    if (bannerTitle) {
      bannerTitle.textContent = "Необязательные функции";
    }

    var footerButton = footerHost.querySelector
      ? footerHost.querySelector(".il-consent-footer-button")
      : null;
    if (footerButton && footerButton.parentNode) {
      var footerLink = document.createElement("a");
      footerLink.href = "#";
      footerLink.className = "il-consent-footer-link";
      footerLink.textContent = runtime.copy.footer;
      footerLink.addEventListener("click", function (event) {
        if (event && typeof event.preventDefault === "function") {
          event.preventDefault();
        }
        ui.openSettings();
      });
      footerButton.parentNode.replaceChild(footerLink, footerButton);
    }

    var originalCommit = runtime.consent.commit.bind(runtime.consent);
    runtime.consent.commit = function (action, choices) {
      if (action === "acceptAvailable") {
        return runtime.acceptAvailable();
      }
      if (action === "rejectAll") {
        return runtime.rejectAll();
      }
      if (action === "saveChoices") {
        return runtime.saveChoices(choices);
      }
      return originalCommit(action, choices);
    };

    document.addEventListener("click", function (event) {
      var target = event.target;
      if (!target) {
        return;
      }
      if (isNoticeTrigger(target)) {
        openPrivacyNotice(event);
        return;
      }
      if (target.getAttribute && target.getAttribute("data-notice-close") === "privacy") {
        closePrivacyNotice();
      }
    });
    return ui;
  }

  function boot() {
    var runtime = createRuntime();
    root.RoadsConsent = runtime;
    if (document.body) {
      mountUi(runtime);
    }
    return runtime;
  }

  root.RoadsConsentFactory = {
    createRuntime: createRuntime,
    SETTINGS_KEY: SETTINGS_KEY,
    LEGACY_VIEW_KEY: LEGACY_VIEW_KEY,
    LEGACY_TAB_KEY: LEGACY_TAB_KEY
  };

  if (typeof document !== "undefined" && document.getElementById("il-consent-manifest")) {
    boot();
  }
})(typeof window !== "undefined" ? window : globalThis);
