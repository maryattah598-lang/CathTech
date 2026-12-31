/* Region pricing and wording by visitor IP. Prices are written in GBP in the site and converted on screen.
   Update the rates below when needed. Test any region with ?region=GB, EU, NG or INT */
(function () {
  var REGIONS = {
    GB:  { rate: 1,    sym: "£", step: 1,    lang: "en-GB", money: "pounds sterling", biz: "UK businesses",       market: "UK" },
    EU:  { rate: 1.20, sym: "€", step: 1,    lang: "en-IE", money: "euros", biz: "European businesses", market: "European" },
    NG:  { rate: 1778.13, sym: "₦", step: 1000, lang: "en-NG", money: "naira", biz: "Nigerian businesses", market: "Nigerian" },
    INT: { rate: 1.28, sym: "$", step: 1,    lang: "en",    money: "US dollars", biz: "businesses worldwide", market: "international" }
  };
  /* Countries that use the euro, plus the other EU countries */
  var EUROPE = "AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES CZ DK HU PL RO SE AD MC SM VA ME XK".split(" ");
  function regionFor(c) { return c === "GB" ? "GB" : c === "NG" ? "NG" : EUROPE.indexOf(c) > -1 ? "EU" : "INT"; }

  var KEYS = ["Digital solutions that ", "help your business grow", ".", "Friendly, professional websites, online shops and business tools for UK businesses, built step by step and looked after once they’re live.", "Clear UK pricing"];
  var COPY = {"EU": ["Digital solutions that ", "help your business grow", ".", "Professional websites, online shops and business tools for European businesses, delivered remotely with clear steps and ongoing care.", "Clear pricing in euros"], "NG": ["Digital solutions that ", "help your business grow", ".", "Websites, online shops and business tools for Nigerian businesses. Reach us on WhatsApp, get found online and win more customers.", "Clear prices in naira"], "INT": ["Digital solutions that ", "help your business grow", ".", "Professional websites, online shops and business tools for businesses worldwide, built step by step and supported online.", "Clear international pricing"]};
  var current;
  function localise(text, r) {
    if (current === "GB") return text;
    var i = KEYS.indexOf(text);
    if (i > -1 && COPY[current]) return COPY[current][i];
    if (current === "NG") text = text.replace(/\+44\s?7446\s?315\s?817/g, "+234 703 364 1773");
    return text
      .replace(/We do not convert currencies\./g, "Converted website prices are a guide, and your quote confirms the amount.")
      .replace(/Prices are in pounds sterling\./g, "Prices are shown in " + r.money + ".")
      .replace(/Pounds are our default\. Choose US dollars if you prefer\./g,  "Your local currency is selected automatically. You can change it.")
      .replace(/£\s?(\d[\d,]*(?:\.\d+)?)/g, function (_, n) {
        var v = Math.round(parseFloat(n.replace(/,/g, "")) * r.rate / r.step) * r.step;
        return r.sym + v.toLocaleString("en-GB");
      })
      .replace(/The UK is our main market[^.]*\./g, "We work with " + r.biz + " by phone, WhatsApp, email and online calls.")
      .replace(/UK businesses/g, r.biz)
      .replace(/Clear UK /g, "Clear " + r.market + " ");
  }

  var CUR = { GB: "GBP", EU: "EUR", NG: "NGN", INT: "USD" };
  var seen = new WeakMap(), picker;

  /* Remembers the original of each value, so any region can be applied again without reloading */
  function swap(node, key, value, write, fn) {
    var all = seen.get(node) || {};
    var rec = all[key];
    if (!rec || rec.out !== value) rec = { src: value };
    rec.out = fn(rec.src);
    all[key] = rec;
    seen.set(node, all);
    if (rec.out !== value) write(rec.out);
  }
  function words(t) { return localise(t, REGIONS[current]); }
  function walk(node) {
    if (node === picker) return;
    if (node.nodeType === 3) return swap(node, "t", node.nodeValue, function (v) { node.nodeValue = v; }, words);
    if (node.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(node.tagName)) return;
    ["aria-label", "href"].forEach(function (name) {
      var value = node.getAttribute(name);
      if (value === null) return;
      swap(node, name, value, function (v) { node.setAttribute(name, v); }, function (src) {
        if (name !== "href") return words(src);
        if (current !== "NG") return src;
        if (src.indexOf("tel:") === 0) return "tel:+2347033641773";
        if (src.indexOf("wa.me/447446315817") < 0) return src;
        var text = src.split("?")[1];
        return "https://wa.me/2347033641773?" + (text || "s=t");
      });
    });
    for (var c = node.firstChild; c; c = c.nextSibling) walk(c);
  }
  function setCurrency() {
    var s = document.getElementById("f-currency");
    if (!s || s.dataset.auto === current) return;
    s.dataset.auto = current;
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, CUR[current]);
    s.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function show(code) {
    current = code;
    window.cathCurrency = CUR[code];
    document.documentElement.lang = REGIONS[code].lang;
    picker.value = code;
    walk(document.body);
    setCurrency();
  }

  picker = document.createElement("select");
  picker.id = "cath-region";
  picker.setAttribute("aria-label", "Choose your region and currency");
  picker.style.cssText = "position:fixed;left:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:999;padding:8px;border-radius:8px;background:#0B1220;color:#fff;border:1px solid #fff;font-size:14px";
  [["GB", "UK (£)"], ["EU", "Europe (€)"], ["NG", "Nigeria (₦)"], ["INT", "Worldwide ($)"]].forEach(function (o) { picker.add(new Option(o[1], o[0])); });
  var chosen = false;
  picker.onchange = function () {
    chosen = true;
    try { localStorage.setItem("cath-region-choice", picker.value); } catch (e) {}
    show(picker.value);
  };
  document.body.appendChild(picker);

  /* First guess from the phone's time zone, then corrected by the IP lookup */
  var zone = "";
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  var guess = zone === "Europe/London" ? "GB" : zone === "Africa/Lagos" ? "NG" : zone.indexOf("Europe/") === 0 ? "EU" : "INT";
  var forced = (new URLSearchParams(location.search).get("region") || "").toUpperCase();
  var saved;
  try { saved = localStorage.getItem("cath-region-choice"); } catch (e) {}
  chosen = !!(REGIONS[forced] || REGIONS[saved]);
  show(REGIONS[forced] ? forced : REGIONS[saved] ? saved : guess);

  new MutationObserver(function (list) {
    list.forEach(function (m) {
      if (m.type === "childList") m.addedNodes.forEach(walk);
      else walk(m.target);
    });
    setCurrency();
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["aria-label", "href"] });

  var SERVICES = [["https://api.country.is/", "country"], ["https://ipwho.is/", "country_code"], ["https://get.geojs.io/v1/ip/country.json", "country"]];
  (function lookup(i) {
    if (chosen || !SERVICES[i]) return;
    fetch(SERVICES[i][0], { cache: "no-store" })
      .then(function (res) { if (!res.ok) throw new Error(); return res.json(); })
      .then(function (d) {
        var country = d[SERVICES[i][1]];
        if (!country) throw new Error();
        if (!chosen) show(regionFor(country));
      })
      .catch(function () { lookup(i + 1); });
  })(0);
})();
