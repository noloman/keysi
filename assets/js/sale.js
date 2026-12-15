/* Keysi marketing site — the current dated sale ("New Year, new shortcuts" 2027;
 * Black Friday 2026 ran from this same file).
 *
 * ONE WINDOW, TWO GUARDS. The banner only appears between SALE_START and
 * SALE_END (UTC), decided in the visitor's browser, so nothing has to be
 * redeployed to end it and a cached page cannot go on promising a price
 * after the window closes. The Gumroad discount code carries the same end
 * date, so the link and the checkout agree. Without JavaScript the page
 * shows the normal $14.99 price, which is always true.
 *
 * Rendering is plain DOM work on top of the existing page: a bar above the
 * nav, the two Get Pro links gaining the offer code, and the pricing card
 * showing the old price struck through. The base price in the HTML never
 * changes, so site-check's price guard and the structured data stay right.
 *
 * The app runs the same sale (PromoOffer.newYear2027 in
 * Keysi/Core/LicenseConfig.swift, shipped in the December release), and LicenseConfigTests reads CODE,
 * SALE_PRICE, FULL_PRICE, SALE_START and SALE_END back from this file, so
 * keep their exact shape.
 *
 * To run another sale: change the constants and TEXT below, add a PromoOffer
 * to the app (with its own Occasion and note) and create the Gumroad code.
 * To remove this one for good: delete this file and its <script> tags.
 * No analytics event, same reason as copy.js: privacy.html promises nothing else.
 */
(function () {
  "use strict";

  var SALE_START = Date.UTC(2027, 0, 4, 0, 0, 0);   // Mon 4 Jan 2027
  var SALE_END = Date.UTC(2027, 0, 11, 8, 0, 0);    // Sun 10 Jan ends 11 Jan 08:00 UTC (midnight Pacific)
  var CODE = "NEWYEAR27";
  var NAME = "New Year offer";        // the bar's accessible name
  var CAMPAIGN = "new_year_banner";   // utm_campaign of the bar's link
  var SALE_PRICE = "$10.49";
  var FULL_PRICE = "$14.99";

  var SELF = document.currentScript; // null once the page has loaded, so read it now

  // ?sale=preview shows the banner outside the window, for checking only.
  var preview = /[?&]sale=preview\b/.test(location.search);
  var now = Date.now();
  if (!preview && (now < SALE_START || now >= SALE_END)) return;

  var TEXT = {
    en: { msg: "New Year, new shortcuts: Keysi Pro is 30% off, " + SALE_PRICE + " once, until Sunday 10 January.", cta: "Get Pro for " + SALE_PRICE, free: "The free overlay stays free." },
    es: { msg: "Año nuevo, atajos nuevos: Keysi Pro con un 30% de descuento, " + SALE_PRICE + " una sola vez, hasta el domingo 10 de enero.", cta: "Conseguir Pro por " + SALE_PRICE, free: "El panel gratuito sigue siendo gratis." },
    de: { msg: "Neues Jahr, neue Tastaturkurzbefehle: Keysi Pro mit 30 % Rabatt, " + SALE_PRICE + " einmalig, bis Sonntag, 10. Januar.", cta: "Pro für " + SALE_PRICE, free: "Das kostenlose Overlay bleibt kostenlos." },
    fr: { msg: "Nouvelle année, nouveaux raccourcis : Keysi Pro à -30 %, " + SALE_PRICE + " une seule fois, jusqu'au dimanche 10 janvier.", cta: "Obtenir Pro pour " + SALE_PRICE, free: "L'overlay gratuit reste gratuit." },
    ja: { msg: "新年、新しいショートカット: Keysi Pro が30%オフ、" + SALE_PRICE + "（買い切り）、1月10日（日）まで。", cta: SALE_PRICE + " で Pro を入手", free: "無料のオーバーレイはこれからも無料です。" }
  };
  var lang = (document.documentElement.lang || "en").slice(0, 2);
  var t = TEXT[lang] || TEXT.en;

  function withCode(href) {
    if (href.indexOf("gumroad.com/l/") === -1 || href.indexOf("offer_code=") !== -1) return href;
    return href + (href.indexOf("?") === -1 ? "?" : "&") + "offer_code=" + CODE + "&code=" + CODE;
  }

  function init() {
    var links = document.querySelectorAll('a[href*="gumroad.com/l/"]');
    var buy = null;
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      a.href = withCode(a.getAttribute("href"));
      if (!buy) buy = a.href.replace(/utm_campaign=[^&]*/, "utm_campaign=" + CAMPAIGN);
    }
    // Most pages (shortcut pages, comparisons, guides) have no Gumroad link
    // of their own: they send people to the home page's pricing section.
    // The bar still has to appear there, or the visitors a search brings in
    // would never hear about the sale, so it points at that section (which
    // carries the code itself). The site root is read off this script's own
    // URL, the way analytics.js does it, so locale pages find it too.
    if (!buy) {
      var root = SELF && SELF.src ? SELF.src.replace(/assets\/js\/sale\.js(\?.*)?$/, "") : "";
      buy = root + "?utm_source=keysi-site&utm_medium=website&utm_campaign=" + CAMPAIGN + "#pricing";
    }

    var bar = document.createElement("div");
    bar.className = "sale-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", NAME);
    var p = document.createElement("p");
    p.textContent = t.msg + " " + t.free + " ";
    var btn = document.createElement("a");
    btn.className = "sale-bar-cta";
    btn.href = buy;
    btn.textContent = t.cta;
    p.appendChild(btn);
    bar.appendChild(p);
    document.body.insertBefore(bar, document.body.firstChild);

    var amount = null;
    var amounts = document.querySelectorAll(".price-amount");
    for (var j = 0; j < amounts.length; j++) {
      if (amounts[j].textContent.indexOf(FULL_PRICE) !== -1) { amount = amounts[j]; break; }
    }
    if (amount) {
      var span = amount.querySelector("span");
      var once = span ? span.textContent : "once";
      amount.textContent = "";
      var old = document.createElement("s");
      old.className = "price-was";
      old.textContent = FULL_PRICE;
      amount.appendChild(old);
      amount.appendChild(document.createTextNode(" " + SALE_PRICE + " "));
      var s2 = document.createElement("span");
      s2.textContent = once;
      amount.appendChild(s2);
    }
    var big = document.querySelector('.btn-row a.btn-primary[href*="gumroad.com/l/"]');
    if (big) big.textContent = big.textContent.replace(FULL_PRICE, SALE_PRICE);
  }

  // Every other visible mention of the full price says the sale price for
  // the length of the sale, so a page never shows $10.49 in one place and
  // $14.99 in another. Text only: the HTML, the structured data and the
  // meta tags keep the real price, which is what site-check guards. The
  // struck-through "was" price stays, and so does the changelog, which is
  // history.
  function repriceText() {
    if (/changelog\.html$/.test(location.pathname)) return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      if (n.nodeValue.indexOf(FULL_PRICE) === -1) return;
      var el = n.parentNode;
      if (!el || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName)) return;
      if (el.closest("s, .price-was")) return;
      n.nodeValue = n.nodeValue.split(FULL_PRICE).join(SALE_PRICE);
    });
    document.title = document.title.split(FULL_PRICE).join(SALE_PRICE);
  }

  function start() { init(); repriceText(); }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
