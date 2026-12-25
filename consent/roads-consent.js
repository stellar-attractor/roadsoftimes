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
      "Сайт использует необходимые технологии, чтобы показать страницы. Запоминание вида «Карточки / Лента» и вкладки «Метки / Архив», а также загрузка видео YouTube включаются только по вашему выбору. Решение можно изменить позже.",
    accept: "Принять",
    reject: "Отклонить",
    manage: "Настроить",
    save: "Сохранить",
    cancel: "Отмена",
    settingsTitle: "Настройки конфиденциальности",
    footer: "Настройки конфиденциальности",
    noticeMissing: "Черновик уведомления ещё не утверждён.",
    noticeLink: "Уведомление о конфиденциальности",
    purposes: {
      preferences: "Запоминать вид ленты и вкладку боковой колонки на этом устройстве.",
      media: "Загружать выбранные видео YouTube."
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

  function youtubeIdFromUrl(url) {
    if (typeof url !== "string" || !url) {
      return null;
    }
    var match = url.match(
      /(?:youtube\.com\/(?:embed\/|watch\?v=)|youtube-nocookie\.com\/embed\/|youtu\.be\/)([A-Za-z0-9_-]{6,})/
    );
    return match ? match[1] : null;
  }

  function classContains(node, className) {
    if (!node || !className) {
      return false;
    }
    var value = node.className;
    if (typeof value !== "string") {
      return false;
    }
    return (" " + value + " ").indexOf(" " + className + " ") !== -1;
  }

  function isOwnedPlayer(iframe) {
    if (!iframe) {
      return false;
    }
    if (iframe.getAttribute && iframe.getAttribute("data-rot-owned-player") === "true") {
      return true;
    }
    var node = iframe.parentNode;
    while (node) {
      if (classContains(node, "rot-media-host")) {
        return true;
      }
      node = node.parentNode;
    }
    return false;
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
    var media = api.createMediaGate({ consent: consent });

    var live = {
      view: DEFAULT_VIEW,
      sidebarTab: DEFAULT_TAB
    };
    var session = {
      viewChanged: false,
      tabChanged: false
    };
    var lastWritePersisted = false;
    var placeholders = [];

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

    function watchYoutube(iframe) {
      if (isOwnedPlayer(iframe)) {
        return;
      }
      var src = iframe.getAttribute("src") || iframe.src || "";
      var videoId = youtubeIdFromUrl(src);
      if (!videoId) {
        return;
      }
      var itemId = "yt-" + videoId + "-" + placeholders.length;
      var host = document.createElement("div");
      host.className = "rot-media-host";
      host.setAttribute("data-media-item", itemId);
      host.setAttribute("data-media-provider", "youtube");
      host.setAttribute("data-media-src", src);

      var placeholder = document.createElement("div");
      placeholder.className = "rot-media-placeholder";
      var text = document.createElement("p");
      text.textContent =
        "Это видео размещено на YouTube. Плеер не загружается, пока вы сами не выберете его открыть.";
      var load = document.createElement("button");
      load.type = "button";
      load.setAttribute("data-load-media", "true");
      load.textContent = "Загрузить это видео YouTube";
      var link = document.createElement("a");
      link.href = "https://www.youtube.com/watch?v=" + videoId;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Смотреть на YouTube";
      placeholder.appendChild(text);
      placeholder.appendChild(load);
      placeholder.appendChild(link);
      host.appendChild(placeholder);

      if (iframe.parentNode) {
        iframe.parentNode.replaceChild(host, iframe);
      }
      placeholders.push({
        itemId: itemId,
        videoId: videoId,
        src: src,
        host: host,
        placeholder: placeholder
      });
      load.addEventListener("click", function () {
        if (!consent.isAllowed("media")) {
          return;
        }
        media.requestItem(itemId, "youtube");
        adapter.start(itemId, "youtube");
      });
    }

    function scanYoutube(rootNode) {
      var scope = rootNode && rootNode.querySelectorAll ? rootNode : document;
      var frames = scope.querySelectorAll
        ? scope.querySelectorAll("iframe[src*='youtube.com'], iframe[src*='youtu.be'], iframe[src*='youtube-nocookie.com']")
        : [];
      Array.prototype.forEach.call(frames, watchYoutube);
    }

    var adapter = api.createMediaAdapter({
      gate: media,
      onStart: function (itemId) {
        var item = placeholders.filter(function (entry) {
          return entry.itemId === itemId;
        })[0];
        if (!item) {
          return;
        }
        var iframe = document.createElement("iframe");
        iframe.setAttribute("data-rot-owned-player", "true");
        iframe.src = item.src.replace("youtube.com/embed/", "youtube-nocookie.com/embed/");
        iframe.title = "YouTube video player";
        iframe.allow =
          "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        iframe.allowFullscreen = true;
        iframe.width = "560";
        iframe.height = "315";
        while (item.host.firstChild) {
          item.host.removeChild(item.host.firstChild);
        }
        item.host.appendChild(iframe);
      },
      onStop: function (itemId) {
        var item = placeholders.filter(function (entry) {
          return entry.itemId === itemId;
        })[0];
        if (!item) {
          return;
        }
        while (item.host.firstChild) {
          item.host.removeChild(item.host.firstChild);
        }
        var restored = item.placeholder.cloneNode(true);
        item.host.appendChild(restored);
        var load = restored.querySelector("[data-load-media]");
        if (load) {
          load.addEventListener("click", function () {
            if (!consent.isAllowed("media")) {
              return;
            }
            media.requestItem(itemId, "youtube");
            adapter.start(itemId, "youtube");
          });
        }
      }
    });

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
      placeholders.forEach(function (item) {
        if (!media.isItemAllowed(item.itemId, "youtube")) {
          adapter.stop(item.itemId, "youtube");
        }
      });
    });

    restoreAuthorizedSettings();

    return {
      consent: consent,
      store: store,
      media: media,
      adapter: adapter,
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
      scanYoutube: scanYoutube,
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
      runtime.scanYoutube(document);
      if (typeof MutationObserver === "function") {
        var observer = new MutationObserver(function (records) {
          records.forEach(function (record) {
            Array.prototype.forEach.call(record.addedNodes || [], function (node) {
              if (node && node.querySelectorAll) {
                runtime.scanYoutube(node);
              }
              if (node && node.tagName === "IFRAME") {
                runtime.scanYoutube(node.parentNode || document);
              }
            });
          });
        });
        observer.observe(document.documentElement, { childList: true, subtree: true });
      }
    }
    return runtime;
  }

  root.RoadsConsentFactory = {
    createRuntime: createRuntime,
    youtubeIdFromUrl: youtubeIdFromUrl,
    SETTINGS_KEY: SETTINGS_KEY,
    LEGACY_VIEW_KEY: LEGACY_VIEW_KEY,
    LEGACY_TAB_KEY: LEGACY_TAB_KEY
  };

  if (typeof document !== "undefined" && document.getElementById("il-consent-manifest")) {
    boot();
  }
})(typeof window !== "undefined" ? window : globalThis);
