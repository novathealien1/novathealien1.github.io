/* assets/aliendesign-search.js
 *
 * Search engine + i18n dictionary for aliendesign search.
 * Two-tier matcher:
 *   1. exact tier1 keyword (Memberships / Coins / Apps / etc.)
 *      maps to a CSS selector that toggles result cards.
 *   2. fuzzy title / description / materials match across the
 *      full item catalog.
 * The catalog is built from a single ITEMS array so adding a
 * page later = appending one object.
 *
 * Language: 13 locales. setLang(code) repaints every
 * [data-i18n-key] / [data-i18n-placeholder-key] element.
 */
(function () {
  "use strict";

  // -------- catalog --------
  // Search phrasing covers all shipped surfaces in the project.
  // titles map to human-friendly result card titles; hrefs hit
  // either the live page or an external Aliendesign anchor.
  var ITEMS = [
    { title: "Alien Tube",                  tier: ["apps","tube","creator"],      href: "/alien-tube.html",          desc: "Post video. Hit 100K. Get paid fast. Cut-rate revenue share — Tech Alien.", category: "Apps" },
    { title: "Creator Dashboard",           tier: ["apps","dashboard","creator"], href: "/creator-dashboard.html",    desc: "KPIs, 100K goal bar, earnings list. Tag-driven repaint from localStorage.", category: "Apps" },
    { title: "Aliendesign Search Hub",      tier: ["apps","search"],              href: "/aliendesign-search.html",  desc: "NOVA 2.0 search across apps, coins, memberships — 13 locales.", category: "Apps" },
    { title: "Travel Hunt",                 tier: ["apps","travel","scam"],       href: "/travel-hunt.html",         desc: "CSV-based Wi-Fi session travel hunter. RED >600 mph, YELLOW >80 mph.", category: "Apps" },
    { title: "Alien Map System",            tier: ["apps","travel","map"],        href: "/alien-map.html",            desc: "SVG-canvas travel tracker. 4 agents, toast notifications, impossible-travel banner.", category: "Apps" },
    { title: "Alien Shield",                tier: ["apps","scam","shield"],       href: "/alien-shield.html",         desc: "Scam-buster dashboard. Live detection feed, Run Scan bursts.", category: "Apps" },
    { title: "Alien Pay",                   tier: ["apps","pay","wallet"],        href: "/alien-pay.html",            desc: "Card art surface for the Alien Pay wallet.", category: "Apps" },
    { title: "Alien Pay 2",                 tier: ["apps","pay","wallet"],        href: "/alien-pay-2.html",          desc: "Tap-the-hex payment widget. PIN-protected sends.", category: "Apps" },
    { title: "Alien Pay 3",                 tier: ["apps","pay","wallet"],        href: "/alien-pay-3.html",          desc: "Multi-card carousel with PIN cooldown for failed attempts.", category: "Apps" },
    { title: "Nova Pay",                    tier: ["apps","pay","wallet"],        href: "/nova-pay.html",             desc: "Phone-style balance + Send / Load + Recent Activity.", category: "Apps" },
    { title: "Alien Market",                tier: ["apps","market","listing"],    href: "/alien-market.html",         desc: "P2P listing grid. Category chips + live search.", category: "Apps" },
    { title: "Alien Feed",                  tier: ["apps","social","feed"],       href: "/alien-feed.html",           desc: "Friends Network social surface. Like / comment / share.", category: "Apps" },
    { title: "Alien Friends Network",       tier: ["apps","social","friends","join"], href: "/alien-friends-network.html", desc: "Welcome card + avatar builder CTA.", category: "Apps" },
    { title: "Alien Empire Hub",            tier: ["apps","hub"],                 href: "/alien-empire.html",         desc: "Platform landing surface. WE TAKE LESS. YOU KEEP MORE. 💸", category: "Apps" },
    { title: "Launching Soon",              tier: ["apps","launch","countdown"],  href: "/alien-launch.html",         desc: "Pre-launch countdown + Notify Me email capture.", category: "Apps" },
    { title: "Issues Board",                tier: ["apps","issues"],              href: "/issues.html",               desc: "Live GitHub issues feed, 1h localStorage cache.", category: "Apps" },
    { title: "Builds Feed",                 tier: ["apps","builds"],              href: "/builds.html",                desc: "Live GitHub Actions run feed.", category: "Apps" },

    { title: "Memberships",                 tier: ["membership","member"],       href: "#memberships",               desc: "Snipe-in: token-gated channels, holder badges, founder tiers.", category: "Memberships" },
    { title: "Coins (ALIEN/AC)",             tier: ["coins","crypto","token"],     href: "#coins",                     desc: "Utility + perks token; rocket emoji; the Alien fuel.", category: "Coins" },
    { title: "Staking & Rewards",           tier: ["coins","staking","rewards"],  href: "#staking",                   desc: "Lock tokens, earn yield, unlock perks.", category: "Coins" },
    { title: "Nova AI Greeter",             tier: ["membership","member"],        href: "#nova-ai",                   desc: "Front-door greeter inside the Friends Network & Join flow.", category: "Memberships" },
    { title: "Noba Bank Brick Tracker",     tier: ["apps","bank","brick"],        href: "/noba-bank.html",            desc: "Daily deposit brick tracker.", category: "Apps" },
    { title: "Stack Layer Translator",      tier: ["apps","tools"],               href: "/stacklayer.html",           desc: "Mobile code composer / translator surface.", category: "Apps" }
  ];

  // -------- i18n --------
  // 13 locales. Strings only — DOM stays simple.
  var I18N = {
    en: { titleNova:"2.0™©", titleSearch:"SEARCH", subtitle:"Search the Aliendesign universe — apps, coins, memberships, and more.",
          searchPlaceholder:"Search Aliendesign...", searchBtn:"Search",
          qMemberships:"Memberships", qCoins:"Coins", qApps:"Apps", qStaking:"Staking",
          qRewards:"Rewards", qNFTs:"NFTs", qHelp:"Help",
          noResults:"No matches. Try another word, alien.",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"Powered by ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    es: { titleNova:"2.0™©", titleSearch:"BUSCAR", subtitle:"Busca en el universo Aliendesign — apps, monedas, membresías y más.",
          searchPlaceholder:"Buscar en Aliendesign...", searchBtn:"Buscar",
          qMemberships:"Membresías", qCoins:"Monedas", qApps:"Apps", qStaking:"Staking",
          qRewards:"Recompensas", qNFTs:"NFTs", qHelp:"Ayuda",
          noResults:"Sin coincidencias. Prueba otra palabra, alien.",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"Desarrollado por ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    fr: { titleNova:"2.0™©", titleSearch:"RECHERCHE", subtitle:"Cherchez dans l'univers Aliendesign — applis, jetons, abonnements et plus.",
          searchPlaceholder:"Rechercher dans Aliendesign...", searchBtn:"Rechercher",
          qMemberships:"Abonnements", qCoins:"Jetons", qApps:"Apps", qStaking:"Staking",
          qRewards:"Récompenses", qNFTs:"NFTs", qHelp:"Aide",
          noResults:"Aucune correspondance. Essaie un autre mot, alien.",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"Propulsé par ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    de: { titleNova:"2.0™©", titleSearch:"SUCHE", subtitle:"Durchsuche das Aliendesign-Universum — Apps, Token, Mitgliedschaften und mehr.",
          searchPlaceholder:"In Aliendesign suchen...", searchBtn:"Suchen",
          qMemberships:"Mitgliedschaften", qCoins:"Token", qApps:"Apps", qStaking:"Staking",
          qRewards:"Belohnungen", qNFTs:"NFTs", qHelp:"Hilfe",
          noResults:"Keine Treffer. Versuche ein anderes Wort, Alien.",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"Unterstützt von ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    pt: { titleNova:"2.0™©", titleSearch:"BUSCAR", subtitle:"Pesquise o universo Aliendesign — apps, moedas, assinaturas e mais.",
          searchPlaceholder:"Buscar no Aliendesign...", searchBtn:"Buscar",
          qMemberships:"Assinaturas", qCoins:"Moedas", qApps:"Apps", qStaking:"Staking",
          qRewards:"Recompensas", qNFTs:"NFTs", qHelp:"Ajuda",
          noResults:"Sem resultados. Tente outra palavra, alien.",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"Desenvolvido por ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    it: { titleNova:"2.0™©", titleSearch:"CERCA", subtitle:"Esplora l'universo Aliendesign — app, monete, abbonamenti e altro.",
          searchPlaceholder:"Cerca in Aliendesign...", searchBtn:"Cerca",
          qMemberships:"Abbonamenti", qCoins:"Monete", qApps:"App", qStaking:"Staking",
          qRewards:"Ricompense", qNFTs:"NFT", qHelp:"Aiuto",
          noResults:"Nessun risultato. Prova un'altra parola, alien.",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"Powered by ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    nl: { titleNova:"2.0™©", titleSearch:"ZOEKEN", subtitle:"Zoek het Aliendesign-universum — apps, munten, lidmaatschappen en meer.",
          searchPlaceholder:"Zoek in Aliendesign...", searchBtn:"Zoeken",
          qMemberships:"Lidmaatschappen", qCoins:"Munten", qApps:"Apps", qStaking:"Staking",
          qRewards:"Beloningen", qNFTs:"NFT's", qHelp:"Hulp",
          noResults:"Geen resultaten. Probeer een ander woord, alien.",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"Mogelijk gemaakt door ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    ru: { titleNova:"2.0™©", titleSearch:"ПОИСК", subtitle:"Ищите по вселенной Aliendesign — приложения, монеты, членства и многое другое.",
          searchPlaceholder:"Искать в Aliendesign...", searchBtn:"Искать",
          qMemberships:"Членства", qCoins:"Монеты", qApps:"Приложения", qStaking:"Стейкинг",
          qRewards:"Награды", qNFTs:"NFT", qHelp:"Помощь",
          noResults:"Совпадений нет. Попробуйте другое слово, пришелец.",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"При поддержке ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    ar: { titleNova:"2.0™©", titleSearch:"بحث", subtitle:"ابحث في عالم Aliendesign — التطبيقات والعملات والعضويات والمزيد.",
          searchPlaceholder:"ابحث في Aliendesign...", searchBtn:"بحث",
          qMemberships:"العضويات", qCoins:"العملات", qApps:"التطبيقات", qStaking:"التخزين",
          qRewards:"المكافآت", qNFTs:"NFT", qHelp:"مساعدة",
          noResults:"لا توجد نتائج. جرّب كلمة أخرى، يا غريب.",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"مدعوم من ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    hi: { titleNova:"2.0™©", titleSearch:"खोजें", subtitle:"Aliensigniverse में खोजें — ऐप्स, सिक्के, सदस्यताएँ और बहुत कुछ।",
          searchPlaceholder:"Aliensign में खोजें...", searchBtn:"खोजें",
          qMemberships:"सदस्यता", qCoins:"सिक्के", qApps:"ऐप्स", qStaking:"स्टेकिंग",
          qRewards:"इनाम", qNFTs:"NFT", qHelp:"मदद",
          noResults:"कोई मिलान नहीं। कोई और शब्द आज़माएँ, एलियन।",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"द्वारा संचालित ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    zh: { titleNova:"2.0™©", titleSearch:"搜索", subtitle:"在 Aliendesign 世界中搜索——应用、代币、会员等。",
          searchPlaceholder:"搜索 Aliendesign...", searchBtn:"搜索",
          qMemberships:"会员", qCoins:"代币", qApps:"应用", qStaking:"质押",
          qRewards:"奖励", qNFTs:"NFT", qHelp:"帮助",
          noResults:"没有匹配项。换个词试试，外星人。",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"由 ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    ja: { titleNova:"2.0™©", titleSearch:"検索", subtitle:"Aliensigniverse を検索 — アプリ、トークン、メンバーシップなど。",
          searchPlaceholder:"Aliensign を検索...", searchBtn:"検索",
          qMemberships:"メンバーシップ", qCoins:"トークン", qApps:"アプリ", qStaking:"ステーキング",
          qRewards:"報酬", qNFTs:"NFT", qHelp:"ヘルプ",
          noResults:"一致なし。別の言葉で試して、エル・エイリアン。",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"提供：", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" },
    ko: { titleNova:"2.0™©", titleSearch:"검색", subtitle:"Aliensigniverse에서 검색 — 앱, 토큰, 멤버십 등.",
          searchPlaceholder:"Aliensign 검색...", searchBtn:"검색",
          qMemberships:"멤버십", qCoins:"토큰", qApps:"앱", qStaking:"스테이킹",
          qRewards:"보상", qNFTs:"NFT", qHelp:"도움",
          noResults:"일치 항목 없음. 다른 단어를 시도해 보세요, 에일리언.",
          metaTitle:"Nova 2.0™© — Aliendesign Search",
          powered:"Powered by ", footer:"ALIENDESIGN · NOVA 2.0™© · Tech Alien · powered by Nova 2.0" }
  };

  // -------- helpers --------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[c];
    });
  }
  function norm(s) {
    return String(s || "").toLowerCase().trim();
  }
  function tokenize(s) {
    return norm(s).split(/\s+/).filter(Boolean);
  }

  // -------- catalog render --------
  function renderAll() {
    var root = document.getElementById("results");
    if (!root) return;
    var html = ITEMS.map(function (it, idx) {
      // index mark used by tier-1 shortcut search -> scrolls/selects
      return '<div class="result-card" data-cat="' + esc(it.category) +
             '" data-idx="' + idx + '" data-tiers="' + esc(it.tier.join(" ")) + '">' +
             '<div class="r-title">' + esc(it.title) + '</div>' +
             '<div class="r-desc">' + esc(it.desc) + '</div>' +
             '</div>';
    }).join("");
    root.insertAdjacentHTML("beforeend", html);
  }

  function score(it, keys) {
    var hay = (it.title + " " + it.desc + " " + it.category + " " + it.tier.join(" ")).toLowerCase();
    var s = 0;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var hits = (hay.match(new RegExp(escapeRegex(k), "g")) || []).length;
      s += hits;
      // bonus for title prefix match
      if (it.title.toLowerCase().indexOf(k) === 0) s += 3;
    }
    return s;
  }
  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function applyFilter(q) {
    var norm = q.trim().toLowerCase();
    var cards = document.querySelectorAll(".result-card");
    var anyShown = false;

    // Tier 1: shorthand categories ("memberships" -> only Memberships cards).
    var tier1 = {
      memberships: "Memberships", coins: "Coins",
      apps: "Apps", staking: "Memberships",
      rewards: "Coins", nfts: "Coins", help: ""
    };
    if (norm && tier1.hasOwnProperty(norm)) {
      var want = tier1[norm];
      cards.forEach(function (c) {
        var cat = c.getAttribute("data-cat");
        var show = !want || cat === want;
        c.classList.toggle("hidden", !show);
        if (show) anyShown = true;
      });
      return anyShown;
    }

    var keys = tokenize(q);
    if (!keys.length) {
      cards.forEach(function (c) { c.classList.remove("hidden"); });
      return true;
    }
    // ranked fuzzy
    var ranked = ITEMS
      .map(function (it) { return { it: it, s: score(it, keys) }; })
      .filter(function (r) { return r.s > 0; })
      .sort(function (a, b) { return b.s - a.s; });

    var shown = new Set();
    ranked.forEach(function (r) {
      shown.add(r.it.title + "|" + r.it.href);
    });

    cards.forEach(function (c) {
      var idx = parseInt(c.getAttribute("data-idx"), 10);
      var it = ITEMS[idx];
      var k  = it.title + "|" + it.href;
      var show = shown.has(k);
      c.classList.toggle("hidden", !show);
      if (show) {
        anyShown = true;
        c.addEventListener("click", function () { window.location.href = it.href; }, { once: true });
      }
    });

    return anyShown;
  }

  // -------- public API --------
  window.runSearch   = function () {
    var input = document.getElementById("searchInput");
    var q = input ? input.value : "";
    var any = applyFilter(q);
    var nr = document.getElementById("noResults");
    if (nr) nr.style.display = any ? "none" : "block";
  };
  window.quickSearch = function (key) {
    var i = document.getElementById("searchInput");
    if (i) i.value = key;
    window.runSearch();
  };
  window.openExternal = function () {
    var i = document.getElementById("searchInput");
    var q  = i && i.value ? i.value : "Alien Tube";
    var url = "https://duckduckgo.com/?q=" + encodeURIComponent("Aliensign " + q);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  window.setLang = function (code) {
    if (!I18N[code]) code = "en";
    try { localStorage.setItem("aliensign:lang:v1", code); } catch (e) {}

    var dict = I18N[code];
    document.documentElement.lang = code;
    document.documentElement.dir = (code === "ar") ? "rtl" : "ltr";

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (dict[key] != null) el.textContent = dict[key];
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      if (dict[key] != null) el.setAttribute("placeholder", dict[key]);
    });

    // header / footer chrome
    var powered = document.querySelector("[data-i18n='powered']");
    if (powered && dict.powered) powered.textContent = dict.powered;

    var foot = document.querySelector("footer");
    if (foot && dict.footer) foot.innerHTML = esc(dict.footer);

    var titleEl = document.querySelector("title");
    if (titleEl && dict.metaTitle) titleEl.textContent = dict.metaTitle;

    var sel = document.getElementById("langSelect");
    if (sel) sel.value = code;
  };

  // -------- entry --------
  document.addEventListener("DOMContentLoaded", function () {
    renderAll();
    var savedLang;
    try { savedLang = localStorage.getItem("aliensign:lang:v1"); } catch (e) {}
    window.setLang(savedLang || "en");

    // if a #q=… fragment arrived from another page, pre-fill it
    if (location.hash && location.hash.indexOf("q=") === 1) {
      var q = decodeURIComponent(location.hash.slice(3));
      var i = document.getElementById("searchInput");
      if (i) i.value = q;
      window.runSearch();
    } else {
      // show all by default
      window.runSearch();
    }
  });
})();
