/*! FAQ Chatbot Widget — serversiz, kalitsiz, bitta fayl.
 *  Sozlash: pastdagi CONFIG ni o'zgartiring (yoki sahifada window.CHATBOT_CONFIG bering). */
(function () {
  "use strict";

  var DEFAULTS = {
    title: "Yordam",
    subtitle: "Odatda zudlik bilan javob beramiz",
    greeting: "Assalomu alaykum! 👋 Savolingizni yozing yoki quyidagilardan birini tanlang.",
    placeholder: "Savolingizni yozing...",
    fallback: "Kechirasiz, bu savolga javob topolmadim. Iltimos, biz bilan bevosita bog'laning.",
    color: "#2563eb",
    position: "right", // "right" yoki "left"
    suggestions: 4,    // boshida nechta tezkor savol ko'rsatiladi
    contact: [         // javob topilmasa chiqadigan tugmalar (keraksizini o'chiring)
      { label: "Telegram", url: "https://t.me/username" },
      { label: "Telefon", url: "tel:+998901234567" }
    ],
    faq: [
      { q: "Ish vaqtingiz qanday?", a: "Dushanbadan shanbagacha 09:00–18:00 da ishlaymiz.", keywords: ["ish vaqti", "soat", "qachon ochiq", "grafik"] },
      { q: "Manzilingiz qayerda?", a: "Xorazm viloyati Shovot tumani Cho'qli qishlog'i To'qmang'it MFY", keywords: ["manzil", "qayerda", "lokatsiya", "adres", "joylashgan"] },
      { q: "Narxlar qancha?", a: "Narxlar xizmat turiga qarab o'zgaradi. Aniq narxni bilish uchun biz bilan bog'laning.", keywords: ["narx", "qancha", "necha pul", "tarif", "to'lov"] },
      { q: "Qanday bog'lanish mumkin?", a: "Telefon: +998 90 123 45 67 yoki Telegram: @username.", keywords: ["bog'lanish", "telefon", "raqam", "aloqa", "telegram"] }
    ]
  };

  var CFG = Object.assign({}, DEFAULTS, window.CHATBOT_CONFIG || {});

  // ---------- Qidiruv ----------
  function norm(s) {
    return String(s).toLowerCase()
      .replace(/[ʻʼ`´’‘']/g, "")   // o'zbekcha tutuq belgilari
      .replace(/[^a-z0-9а-яё\s]/gi, " ")
      .replace(/\s+/g, " ").trim();
  }
  function tokens(s) { return norm(s).split(" ").filter(function (w) { return w.length > 1; }); }
  function same(a, b) {
    if (a === b) return true;
    var n = Math.min(a.length, b.length);
    if (n < 4) return false;
    var p = Math.min(5, n);              // qo'shimchalarga bardoshli: "narxlar" ~ "narx"
    return a.slice(0, p) === b.slice(0, p);
  }
  var index = CFG.faq.map(function (item) {
    return {
      item: item,
      qTokens: tokens(item.q),
      phrases: (item.keywords || []).map(norm),
      kwTokens: tokens((item.keywords || []).join(" "))
    };
  });
  function findAnswer(text) {
    var n = norm(text), t = tokens(text);
    if (!t.length) return null;
    var best = null, bestScore = 0;
    index.forEach(function (e) {
      var score = 0;
      e.phrases.forEach(function (p) { if (p && n.indexOf(p) !== -1) score += 3; });
      t.forEach(function (w) {
        if (e.kwTokens.some(function (k) { return same(w, k); })) score += 1.5;
        if (e.qTokens.some(function (k) { return same(w, k); })) score += 1;
      });
      if (score > bestScore) { bestScore = score; best = e.item; }
    });
    return bestScore >= 1.5 ? best : null;
  }

  // ---------- UI (Shadow DOM: sayt uslublari bilan aralashmaydi) ----------
  var host = document.createElement("div");
  host.setAttribute("data-chatbot", "");
  var root = host.attachShadow({ mode: "open" });
  var side = CFG.position === "left" ? "left" : "right";
  root.innerHTML =
    '<style>' +
    ':host{all:initial}' +
    '*{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '.fab{position:fixed;bottom:90px;' + side + ':20px;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;background:' + CFG.color + ';color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;z-index:2147483646}' +
    '.fab svg{width:28px;height:28px;fill:#fff}' +
    '.win{position:fixed;bottom:90px;' + side + ':20px;width:360px;max-width:calc(100vw - 24px);height:520px;max-height:calc(100vh - 110px);background:#fff;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.28);display:none;flex-direction:column;overflow:hidden;z-index:2147483647}' +
    '.win.open{display:flex}' +
    '.head{background:' + CFG.color + ';color:#fff;padding:14px 16px;display:flex;align-items:center;justify-content:space-between}' +
    '.head b{font-size:16px;display:block}.head small{opacity:.85;font-size:12px}' +
    '.x{background:none;border:0;color:#fff;font-size:24px;cursor:pointer;line-height:1}' +
    '.msgs{flex:1;overflow-y:auto;padding:14px;background:#f5f6f8;display:flex;flex-direction:column;gap:8px}' +
    '.m{max-width:82%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.4;white-space:pre-wrap;word-wrap:break-word}' +
    '.bot{background:#fff;color:#111;align-self:flex-start;border-bottom-left-radius:4px;box-shadow:0 1px 2px rgba(0,0,0,.08)}' +
    '.me{background:' + CFG.color + ';color:#fff;align-self:flex-end;border-bottom-right-radius:4px}' +
    '.chips{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start;max-width:95%}' +
    '.chip,.link{border:1px solid ' + CFG.color + ';color:' + CFG.color + ';background:#fff;border-radius:16px;padding:6px 12px;font-size:13px;cursor:pointer;text-decoration:none}' +
    '.chip:hover,.link:hover{background:' + CFG.color + ';color:#fff}' +
    '.form{display:flex;gap:8px;padding:10px;border-top:1px solid #e5e7eb;background:#fff}' +
    '.form input{flex:1;border:1px solid #d1d5db;border-radius:20px;padding:9px 14px;font-size:14px;outline:none}' +
    '.form input:focus{border-color:' + CFG.color + '}' +
    '.form button{border:0;background:' + CFG.color + ';color:#fff;border-radius:20px;padding:0 16px;font-size:14px;cursor:pointer}' +
    '</style>' +
    '<button class="fab" aria-label="Chatni ochish"><svg viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-5 4V6a2 2 0 0 1 1-2z"/></svg></button>' +
    '<div class="win" role="dialog" aria-label="Chat">' +
    '<div class="head"><div><b></b><small></small></div><button class="x" aria-label="Yopish">×</button></div>' +
    '<div class="msgs"></div>' +
    '<form class="form"><input type="text" autocomplete="off"><button type="submit">➤</button></form>' +
    '</div>';

  var $ = function (s) { return root.querySelector(s); };
  var win = $(".win"), msgs = $(".msgs"), input = $(".form input");
  $(".head b").textContent = CFG.title;
  $(".head small").textContent = CFG.subtitle;
  input.placeholder = CFG.placeholder;

  function scroll() { msgs.scrollTop = msgs.scrollHeight; }
  function say(text, who) {
    var d = document.createElement("div");
    d.className = "m " + who; d.textContent = text;
    msgs.appendChild(d); scroll();
  }
  function chips(items, onClick, asLink) {
    var w = document.createElement("div"); w.className = "chips";
    items.forEach(function (it) {
      var el = document.createElement(asLink ? "a" : "button");
      el.className = asLink ? "link" : "chip";
      el.textContent = it.label;
      if (asLink) { el.href = it.url; el.target = "_blank"; el.rel = "noopener"; }
      else { el.type = "button"; el.onclick = function () { onClick(it); }; }
      w.appendChild(el);
    });
    msgs.appendChild(w); scroll();
  }
  function suggest() {
    chips(CFG.faq.slice(0, CFG.suggestions).map(function (f) { return { label: f.q }; }),
      function (it) { ask(it.label); });
  }
  function ask(text) {
    say(text, "me");
    setTimeout(function () {
      var hit = findAnswer(text);
      if (hit) { say(hit.a, "bot"); }
      else {
        say(CFG.fallback, "bot");
        if (CFG.contact && CFG.contact.length) chips(CFG.contact, null, true);
      }
      suggest();
    }, 350);
  }

  var started = false;
  function toggle(open) {
    win.classList.toggle("open", open);
    if (open && !started) { started = true; say(CFG.greeting, "bot"); suggest(); }
    if (open) input.focus();
  }
  $(".fab").onclick = function () { toggle(!win.classList.contains("open")); };
  $(".x").onclick = function () { toggle(false); };
  $(".form").onsubmit = function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (!v) return;
    input.value = ""; ask(v);
  };

  function mount() { document.body.appendChild(host); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
