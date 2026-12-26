(function (root) {
  "use strict";

  var MEASUREMENT_ID = "G-QDXYG1SE7B";
  var ALLOWED_HOSTS = {
    "www.roadsoftimes.com": true,
    "roadsoftimes.com": true
  };
  var SENSITIVE_QUERY = {
    lat: true,
    lon: true,
    lng: true,
    tz: true,
    name: true,
    q: true,
    query: true,
    comment: true,
    comments: true,
    consent: true,
    observer: true,
    place: true,
    tab: true,
    profile: true,
    range: true,
    widget: true
  };

  var attached = false;
  var scriptRequested = false;
  var configured = false;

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

  function ensureGtag() {
    root.dataLayer = root.dataLayer || [];
    if (typeof root.gtag !== "function") {
      root.gtag = function () {
        root.dataLayer.push(arguments);
      };
    }
  }

  function consentState(analyticsGranted) {
    return {
      analytics_storage: analyticsGranted ? "granted" : "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    };
  }

  function sanitizeUrl(value) {
    if (!value) return "";
    try {
      var url = new URL(value, root.location && root.location.href ? root.location.href : "https://www.roadsoftimes.com/");
      var keys = [];
      url.searchParams.forEach(function (_value, key) {
        keys.push(key);
      });
      keys.forEach(function (key) {
        if (SENSITIVE_QUERY[String(key).toLowerCase()] === true) {
          url.searchParams.delete(key);
        }
      });
      return url.toString();
    } catch (err) {
      return String(value).split("?")[0];
    }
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

  function clearGaCookies() {
    var raw = "";
    try {
      raw = root.document.cookie || "";
    } catch (err) {
      return;
    }
    raw.split(";").forEach(function (part) {
      var name = part.split("=")[0].trim();
      if (name === "_gid" || name === "_gat" || name.indexOf("_ga") === 0) {
        expireCookie(name);
      }
    });
  }

  function denyAnalytics() {
    root[disableKey()] = true;
    if (typeof root.gtag === "function") {
      root.gtag("consent", "update", consentState(false));
    }
    clearGaCookies();
  }

  function configureIfAllowed(consent) {
    if (!canonicalHost() || !analyticsAllowed(consent) || root[disableKey()] === true) {
      return;
    }
    ensureGtag();
    root.gtag("consent", "default", consentState(false));
    root.gtag("consent", "update", consentState(true));
    if (!configured) {
      root.gtag("js", new Date());
      root.gtag("config", MEASUREMENT_ID, {
        send_page_view: true,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: sanitizeUrl(root.location && root.location.href),
        page_referrer: sanitizeUrl(root.document && root.document.referrer)
      });
      configured = true;
    }
  }

  function loadScript(consent) {
    if (scriptRequested) {
      configureIfAllowed(consent);
      return;
    }
    scriptRequested = true;
    var scriptNode = root.document.createElement("script");
    scriptNode.async = true;
    scriptNode.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
    scriptNode.setAttribute("data-rot-ga4", MEASUREMENT_ID);
    scriptNode.onload = function () {
      configureIfAllowed(consent);
    };
    root.document.head.appendChild(scriptNode);
  }

  function sync(consent) {
    if (!canonicalHost()) {
      root[disableKey()] = true;
      return;
    }
    if (analyticsAllowed(consent)) {
      root[disableKey()] = false;
      ensureGtag();
      root.gtag("consent", "default", consentState(false));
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
    attach: attach,
    sync: sync,
    sanitizeUrl: sanitizeUrl
  };
})(typeof window !== "undefined" ? window : globalThis);
