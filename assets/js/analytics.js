/* Keysi marketing site — opt-in analytics (Google Analytics 4).
 *
 * Nothing from Google loads until the visitor actively clicks "Accept" on
 * the banner below — not gtag.js, not a single request, not even a
 * default-denied Consent Mode ping. That's a stricter (and simpler) stance
 * than Consent Mode v2's usual "load gtag.js immediately with consent
 * denied" pattern, chosen because it needs no consent-mode wiring at all
 * and keeps this in step with Keysi the app's own "nothing leaves your
 * Mac unless you choose it" posture — see site/privacy.html's Analytics
 * section and Keysi/Services/AnalyticsService.swift's doc comment for the
 * app-side equivalent of this same rule.
 *
 * The choice is remembered in localStorage (not a cookie — no need for
 * one before consent exists) so the banner shows at most once per
 * browser. A visitor sending Do Not Track or Global Privacy Control is
 * treated as having already declined, silently — asking again would
 * ignore a signal they already sent.
 *
 * Withdrawing has to be as easy as agreeing (GDPR art. 7(3)), so every page
 * gets a "Cookie settings" entry in its footer, added from here rather than
 * written into ~200 pages and their generators. It reopens the banner, and
 * Decline after an earlier Accept deletes Google's _ga cookies and tells a
 * running gtag that consent is gone. Google signals and ad personalisation
 * are switched off in the config itself, so the only thing Accept turns on
 * is page-view statistics; site/privacy.html#analytics says the same.
 */
(function () {
  "use strict";

  var GA_MEASUREMENT_ID = "G-RCKB9SSJXD";
  // Google Ads tag (ad-click measurement for the Keysi search campaign). It
  // rides on the same gtag.js, loads only after Accept, and keeps advertising
  // storage denied: no ads cookie, no remarketing, no ad personalisation.
  var ADS_ID = "AW-995452288";
  var STORAGE_KEY = "keysi_analytics_consent"; // "granted" | "denied"

  // The site root, read off this script's own URL the way hold.js does it.
  // A bare `privacy.html` resolved against /es/ pages to /es/privacy.html,
  // which does not exist: the privacy page is English-only, at the root.
  var BASE = (function () {
    var self = document.currentScript;
    if (!self || !self.src) return "";
    return self.src.replace(/assets\/js\/analytics\.js(\?.*)?$/, "");
  })();

  // Same table shape, and the same reason, as hold.js and copy.js.
  // `scripts/site-i18n.py --check` fails if a locale ships a page with no
  // entry here.
  var STRINGS = {
    en: {
      region: "Cookie consent",
      before: "This site uses Google Analytics to understand traffic — nothing loads unless you accept. See the ",
      link: "privacy page",
      after: " for details.",
      decline: "Decline",
      accept: "Accept",
      settings: "Cookie settings"
    },
    es: {
      region: "Consentimiento de cookies",
      before: "Este sitio usa Google Analytics para entender el tráfico; no se carga nada salvo que lo aceptes. Consulta la ",
      link: "página de privacidad (en inglés)",
      after: " para más detalles.",
      decline: "Rechazar",
      accept: "Aceptar",
      settings: "Configuración de cookies"
    },
    de: {
      region: "Cookie-Einwilligung",
      before: "Diese Website nutzt Google Analytics, um den Traffic zu verstehen – geladen wird nichts, solange du nicht zustimmst. Details auf der ",
      link: "Datenschutzseite (auf Englisch)",
      after: ".",
      decline: "Ablehnen",
      accept: "Zustimmen",
      settings: "Cookie-Einstellungen"
    },
    fr: {
      region: "Consentement aux cookies",
      before: "Ce site utilise Google Analytics pour comprendre sa fréquentation ; rien n’est chargé tant que vous n’avez pas accepté. Voir la ",
      link: "page de confidentialité (en anglais)",
      after: " pour en savoir plus.",
      decline: "Refuser",
      accept: "Accepter",
      settings: "Paramètres des cookies"
    },
    ja: {
      region: "Cookie の同意",
      before: "このサイトはアクセス状況を把握するために Google Analytics を使用します。同意されるまでは何も読み込まれません。詳しくは",
      link: "プライバシーのページ（英語）",
      after: "をご覧ください。",
      decline: "拒否",
      accept: "同意する",
      settings: "Cookie の設定"
    }
  };

  var T = STRINGS[(document.documentElement.lang || "en").split("-")[0].toLowerCase()] ||
    STRINGS.en;

  function storedConsent() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null; // Private browsing / storage blocked — treat as unset.
    }
  }

  function storeConsent(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch (e) {
      // Nothing to do — the banner will just reappear next visit.
    }
  }

  function respectsDoNotTrack() {
    return (
      navigator.doNotTrack === "1" ||
      navigator.doNotTrack === "yes" ||
      window.doNotTrack === "1" ||
      navigator.globalPrivacyControl === true
    );
  }

  var gaLoaded = false;

  function loadGoogleAnalytics() {
    // A Decline earlier in this page view set Google's off switch; Accept
    // lifts it whether or not gtag.js had loaded by then.
    window["ga-disable-" + GA_MEASUREMENT_ID] = false;
    window["ga-disable-" + ADS_ID] = false;
    if (gaLoaded) {
      // Accepted again after a Decline in this same page view: gtag is
      // already here, so turn its storage back on instead of loading twice.
      window.gtag("consent", "update", { analytics_storage: "granted" });
      return;
    }
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    window.gtag = gtag;
    // Accept covers statistics and nothing else: advertising storage and
    // signals stay denied, and Google signals (cross-device, demographics)
    // are off, so no Google ad profile is fed from this site.
    gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    });
    gtag("js", new Date());
    gtag("config", GA_MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    gtag("config", ADS_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_MEASUREMENT_ID;
    document.head.appendChild(script);
  }

  // Withdrawal: stop a running gtag and delete the cookies it set. GA4's are
  // _ga and _ga_<container>, on this host or its registrable domain.
  function withdrawGoogleAnalytics() {
    // Denying storage alone leaves gtag.js sending cookieless pings (scroll,
    // outbound clicks, user_engagement) for the rest of the page view. The
    // ga-disable flag is Google's documented off switch for the property.
    window["ga-disable-" + GA_MEASUREMENT_ID] = true;
    window["ga-disable-" + ADS_ID] = true;
    if (gaLoaded && typeof window.gtag === "function") {
      window.gtag("consent", "update", { analytics_storage: "denied" });
    }
    var host = window.location.hostname;
    var domains = ["", host, "." + host.replace(/^www\./, "")];
    document.cookie.split(";").forEach(function (part) {
      var name = part.split("=")[0].trim();
      if (name !== "_ga" && name.indexOf("_ga_") !== 0 &&
          name.indexOf("_gcl_") !== 0 && name !== "_gac") return;
      domains.forEach(function (d) {
        document.cookie = name + "=; Max-Age=0; path=/" + (d ? "; domain=" + d : "");
      });
    });
  }

  function buildBanner() {
    var banner = document.createElement("div");
    banner.className = "consent-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", T.region);

    var text = document.createElement("p");
    text.className = "consent-banner-text";
    text.appendChild(document.createTextNode(T.before));
    var link = document.createElement("a");
    link.href = BASE + "privacy.html#analytics";
    link.textContent = T.link;
    text.appendChild(link);
    text.appendChild(document.createTextNode(T.after));

    var actions = document.createElement("div");
    actions.className = "consent-banner-actions";

    var decline = document.createElement("button");
    decline.type = "button";
    decline.className = "btn btn-secondary btn-sm";
    decline.textContent = T.decline;

    var accept = document.createElement("button");
    accept.type = "button";
    accept.className = "btn btn-primary btn-sm";
    accept.textContent = T.accept;

    function dismiss() {
      banner.remove();
      openBanner = null;
      // Opened from Cookie settings: hand focus back to that control rather
      // than dropping it on <body> with the button that held it.
      if (opener && document.body.contains(opener)) opener.focus();
      opener = null;
    }

    accept.addEventListener("click", function () {
      storeConsent("granted");
      loadGoogleAnalytics();
      dismiss();
    });
    decline.addEventListener("click", function () {
      storeConsent("denied");
      withdrawGoogleAnalytics();
      dismiss();
    });

    actions.appendChild(decline);
    actions.appendChild(accept);
    banner.appendChild(text);
    banner.appendChild(actions);
    return banner;
  }

  var openBanner = null;

  var opener = null;

  function showBanner(event) {
    opener = event && event.currentTarget ? event.currentTarget : null;
    if (!openBanner) {
      openBanner = buildBanner();
      document.body.appendChild(openBanner);
    }
    // Opened on purpose from the footer: move focus to the choice so a
    // keyboard or VoiceOver user lands on it rather than at the page end.
    var first = openBanner.querySelector("button");
    if (first) first.focus();
  }

  // "Cookie settings" in every footer, next to Privacy. A button rather than
  // a link: it changes a setting and goes nowhere.
  function addFooterControl() {
    var footer = document.querySelector(".site-footer");
    if (!footer || footer.querySelector(".consent-settings")) return;
    var item = document.createElement("li");
    var button = document.createElement("button");
    button.type = "button";
    button.className = "consent-settings";
    button.textContent = T.settings;
    button.addEventListener("click", showBanner);
    item.appendChild(button);
    // Right after Privacy, in whichever list holds it: the one-row footer
    // most pages have, or the home page's Legal column.
    var privacy = footer.querySelector('li > a[href$="privacy.html"]');
    if (privacy) {
      var li = privacy.parentNode;
      li.parentNode.insertBefore(item, li.nextSibling);
      return;
    }
    var list = footer.querySelector("ul");
    if (list) list.appendChild(item);
  }

  // privacy.html has an empty slot, data-cookie-settings, where the same
  // control goes. Created here rather than written in the HTML, like
  // copy.js's buttons: without JavaScript it could do nothing.
  function fillSettingsSlots() {
    var slots = document.querySelectorAll("[data-cookie-settings]");
    for (var i = 0; i < slots.length; i++) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn-secondary btn-sm";
      button.textContent = T.settings;
      button.addEventListener("click", showBanner);
      slots[i].appendChild(button);
    }
  }

  function init() {
    addFooterControl();
    fillSettingsSlots();
    var consent = storedConsent();
    if (consent === "granted") {
      loadGoogleAnalytics();
      return;
    }
    if (consent === "denied" || respectsDoNotTrack()) {
      return;
    }
    var banner = buildBanner();
    openBanner = banner;
    document.body.appendChild(banner);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
