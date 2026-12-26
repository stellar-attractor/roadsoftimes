(function (root) {
  "use strict";

  var MEASUREMENT_ID = "G-QDXYG1SE7B";
  var DATA_LAYER = "rotGa4DataLayer";
  var COOKIE_PREFIX = "rotga4";
  var ALLOWED_HOSTS = {
    "www.roadsoftimes.com": true,
    "roadsoftimes.com": true
  };
  var ALLOWED_QUERY = {
    utm_source: true,
    utm_medium: true,
    utm_campaign: true,
    utm_term: true,
    utm_content: true,
    utm_id: true
  };

  var attached = false;
  var state = "denied";
  var initialized = false;
  var configured = false;
  var lastAnalyticsGranted = null;

  function hostname() {
    return root.location && root.location.hostname ? String(root.location.hostname) : "";
  }

  function canonicalHost() {
    return ALLOWED_HOSTS[hostname()] === true;
  }

  function disableKey() {
    return "ga-disable-" + MEASUREMENT_ID;
  }

  function analyticsAllowed(consent) {
    return !!(consent && typeof consent.isAllowed === "function" && consent.isAllowed("analytics", "google-analytics4"));
  }

  function layer() {
    root[DATA_LAYER] = root[DATA_LAYER] || [];
    return root[DATA_LAYER];
  }

  function gtagLocal() {
    layer().push(arguments);
  }

  function consentState(analyticsGranted) {
    return {
      analytics_storage: analyticsGranted ? "granted" : "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    };
  }

  function safeAttributionValue(value) {
    var text = String(value == null ? "" : value);
    if (!text || text.length > 100) return false;
    if (text.indexOf("@") !== -1) return false;
    return true;
  }

  function sanitizeUrl(value) {
    if (!value) return "";
    try {
      var url = new URL(value, root.location && root.location.href ? root.location.href : "https://www.roadsoftimes.com/");
      var kept = [];
      url.searchParams.forEach(function (paramValue, key) {
        if (ALLOWED_QUERY[String(key).toLowerCase()] === true && safeAttributionValue(paramValue)) {
          kept.push([key, paramValue]);
        }
      });
      var clean = url.origin + url.pathname;
      if (kept.length) {
        var params = new URLSearchParams();
        kept.forEach(function (pair) {
          params.append(pair[0], pair[1]);
        });
        clean += "?" + params.toString();
      }
      return clean;
    } catch (err) {
      return String(value).split("#")[0].split("?")[0];
    }
  }

  function ownCookieNames() {
    var stream = MEASUREMENT_ID.replace(/^G-/, "");
    return [COOKIE_PREFIX + "_ga", COOKIE_PREFIX + "_ga_" + stream, COOKIE_PREFIX + "_gid"];
  }

  function expireCookie(name) {
    var host = hostname();
    var bare = host.replace(/^www\./, "");
    var parts = [
      name + "=; Max-Age=0; path=/",
      name + "=; Max-Age=0; path=/; domain=" + host,
      name + "=; Max-Age=0; path=/; domain=." + bare
    ];
    for (var i = 0; i < parts.length; i++) {
      try {
        root.document.cookie = parts[i];
      } catch (err) {}
    }
  }

  function cookiePresent(name) {
    var raw = "";
    try {
      raw = root.document.cookie || "";
    } catch (err) {
      return false;
    }
    return raw.split(";").some(function (part) {
      return part.split("=")[0].trim() === name;
    });
  }

  function clearOwnCookies() {
    ownCookieNames().forEach(function (name) {
      if (cookiePresent(name)) {
        expireCookie(name);
      }
    });
  }

  function ensureInit() {
    if (initialized) return;
    initialized = true;
    layer();
    gtagLocal("consent", "default", consentState(false));
    gtagLocal("js", new Date());
  }

  function setAnalyticsConsent(granted) {
    if (!initialized || lastAnalyticsGranted === granted) return;
    lastAnalyticsGranted = granted;
    gtagLocal("consent", "update", consentState(granted));
  }

  function configureIfAllowed(consent) {
    if (!canonicalHost() || !analyticsAllowed(consent) || root[disableKey()] === true) {
      return;
    }
    setAnalyticsConsent(true);
    if (!configured) {
      gtagLocal("config", MEASUREMENT_ID, {
        send_page_view: true,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_prefix: COOKIE_PREFIX,
        page_location: sanitizeUrl(root.location && root.location.href),
        page_referrer: sanitizeUrl(root.document && root.document.referrer)
      });
      configured = true;
    }
  }

  function loadScript(consent) {
    var scriptNode = root.document.createElement("script");
    scriptNode.async = true;
    scriptNode.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID + "&l=" + DATA_LAYER;
    scriptNode.setAttribute("data-rot-ga4", MEASUREMENT_ID);
    scriptNode.onload = function () {
      state = "loaded";
      if (analyticsAllowed(consent) && root[disableKey()] !== true) {
        configureIfAllowed(consent);
        return;
      }
      setAnalyticsConsent(false);
    };
    scriptNode.onerror = function () {
      state = "error";
    };
    root.document.head.appendChild(scriptNode);
  }

  function denyAnalytics() {
    root[disableKey()] = true;
    if (initialized) {
      setAnalyticsConsent(false);
    }
    clearOwnCookies();
    if (state !== "loading" && state !== "loaded" && state !== "error") {
      state = "denied";
    }
  }

  function sync(consent) {
    if (!canonicalHost()) {
      root[disableKey()] = true;
      return;
    }
    if (analyticsAllowed(consent)) {
      root[disableKey()] = false;
      if (state === "error") {
        return;
      }
      if (state === "loaded") {
        configureIfAllowed(consent);
        return;
      }
      if (state === "loading") {
        return;
      }
      ensureInit();
      state = "loading";
      loadScript(consent);
      return;
    }
    denyAnalytics();
  }

  function attach(consent) {
    if (!consent) return;
    sync(consent);
    if (attached) return;
    attached = true;
    if (typeof consent.subscribe === "function") {
      consent.subscribe(function () {
        sync(consent);
      });
    }
  }

  root.ILGa4Loader = {
    measurementId: MEASUREMENT_ID,
    dataLayerName: DATA_LAYER,
    cookiePrefix: COOKIE_PREFIX,
    attach: attach,
    sync: sync,
    sanitizeUrl: sanitizeUrl
  };
})(typeof window !== "undefined" ? window : globalThis);
