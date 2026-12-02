/*!
 * Chatbot widget - one file, no dependencies.
 * Usage:
 *   <script src="widget.js" data-bot-id="BOT_UUID"
 *           data-api="https://YOUR-PROJECT.supabase.co/functions/v1/chat"
 *           data-lang="en"></script>
 * Optional: data-lang="en|uz|ru"  data-position="right|left"
 */
(function () {
  "use strict";

  var script = document.currentScript;
  if (!script) return;
  var botId = script.getAttribute("data-bot-id");
  var api = script.getAttribute("data-api");
  if (!botId || !api) {
    console.error("[chatbot] data-bot-id and data-api are required");
    return;
  }
  var lang = (script.getAttribute("data-lang") || "en").toLowerCase();
  var side = script.getAttribute("data-position") === "left" ? "left" : "right";

  var I18N = {
    en: {
      placeholder: "Type your message...", send: "Send", contact: "Leave contact",
      name: "Your name", phone: "Phone number", submit: "Send", back: "Back",
      thanks: "Thank you! We will contact you soon.", error: "Something went wrong. Please try again.",
      offer: "Would you like us to contact you?", close: "Close", open: "Open chat",
      invalid: "Please enter a valid name and phone number."
    },
    uz: {
      placeholder: "Xabaringizni yozing...", send: "Yuborish", contact: "Aloqa qoldirish",
      name: "Ismingiz", phone: "Telefon raqam", submit: "Yuborish", back: "Orqaga",
      thanks: "Rahmat! Tez orada siz bilan bog'lanamiz.", error: "Xatolik yuz berdi. Qaytadan urinib ko'ring.",
      offer: "Siz bilan o'zimiz bog'lansak maylimi?", close: "Yopish", open: "Chatni ochish",
      invalid: "Ism va telefon raqamni to'g'ri kiriting."
    },
    ru: {
      placeholder: "Введите сообщение...", send: "Отправить", contact: "Оставить контакт",
      name: "Ваше имя", phone: "Номер телефона", submit: "Отправить", back: "Назад",
      thanks: "Спасибо! Мы скоро свяжемся с вами.", error: "Что-то пошло не так. Попробуйте ещё раз.",
      offer: "Хотите, чтобы мы с вами связались?", close: "Закрыть", open: "Открыть чат",
      invalid: "Введите корректные имя и номер телефона."
    }
  };
  var T = I18N[lang] || I18N.en;

  // ---- session id (kept per browser; falls back to memory if storage is blocked)
  var sid = "";
  try { sid = localStorage.getItem("cb_sid_" + botId) || ""; } catch (e) { }
  if (!sid) {
    sid = "s_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    try { localStorage.setItem("cb_sid_" + botId, sid); } catch (e) { }
  }

  function post(payload) {
    payload.bot_id = botId;
    payload.session_id = sid;
    return fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) {
          var err = new Error(data.error || "error");
          err.status = r.status;
          throw err;
        }
        return data;
      });
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function init(cfg) {
    var color = /^#[0-9a-fA-F]{3,8}$/.test(cfg.color || "") ? cfg.color : "#2563eb";

    var host = document.createElement("div");
    host.setAttribute("data-chatbot", botId);
    var root = host.attachShadow({ mode: "open" });

    var css = [
      ":host{all:initial}",
      "*{box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}",
      ".launcher{position:fixed;bottom:90px;" + side + ":20px;width:56px;height:56px;border-radius:50%;border:0;background:" + color + ";color:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;z-index:2147483000}",
      ".launcher svg{width:26px;height:26px;fill:#fff}",
      ".panel{position:fixed;bottom:88px;" + side + ":20px;width:360px;max-width:calc(100vw - 24px);height:520px;max-height:calc(100vh - 110px);background:#fff;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);display:none;flex-direction:column;overflow:hidden;z-index:2147483000}",
      ".panel.open{display:flex}",
      ".head{background:" + color + ";color:#fff;padding:12px 14px;display:flex;align-items:center;gap:8px}",
      ".head .t{flex:1;font-weight:600;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".head button{background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:8px;padding:5px 9px;font-size:12px;cursor:pointer}",
      ".head .x{font-size:16px;line-height:1;padding:4px 8px}",
      ".msgs{flex:1;overflow-y:auto;padding:14px;background:#f5f6f8;display:flex;flex-direction:column;gap:8px}",
      ".m{max-width:82%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.4;white-space:pre-wrap;word-wrap:break-word;color:#1b1f24}",
      ".m.bot{background:#fff;align-self:flex-start;border-bottom-left-radius:4px}",
      ".m.user{background:" + color + ";color:#fff;align-self:flex-end;border-bottom-right-radius:4px}",
      ".m.err{background:#fdecec;color:#a11}",
      ".m button{display:block;margin-top:8px;background:" + color + ";color:#fff;border:0;border-radius:8px;padding:7px 12px;font-size:13px;cursor:pointer}",
      ".dots{display:inline-flex;gap:4px;padding:2px 0}",
      ".dots i{width:6px;height:6px;border-radius:50%;background:#999;animation:b 1s infinite}",
      ".dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}",
      "@keyframes b{0%,60%,100%{opacity:.3}30%{opacity:1}}",
      ".form{display:flex;gap:8px;padding:10px;border-top:1px solid #e5e7eb;background:#fff}",
      ".form input{flex:1;border:1px solid #d5d9df;border-radius:10px;padding:9px 11px;font-size:14px;outline:none;color:#1b1f24;background:#fff}",
      ".form input:focus{border-color:" + color + "}",
      ".form button{background:" + color + ";color:#fff;border:0;border-radius:10px;padding:0 14px;font-size:14px;cursor:pointer}",
      ".form button:disabled{opacity:.5;cursor:default}",
      ".lead{display:none;flex-direction:column;gap:10px;padding:16px;background:#fff;flex:1}",
      ".lead.open{display:flex}",
      ".lead input{border:1px solid #d5d9df;border-radius:10px;padding:10px 12px;font-size:14px;outline:none;color:#1b1f24;background:#fff}",
      ".lead input:focus{border-color:" + color + "}",
      ".lead .row{display:flex;gap:8px}",
      ".lead button{flex:1;border:0;border-radius:10px;padding:10px;font-size:14px;cursor:pointer;background:" + color + ";color:#fff}",
      ".lead button.sec{background:#e5e7eb;color:#333}",
      ".lead .msg{font-size:13px;color:#a11;min-height:16px}"
    ].join("\n");
    var style = el("style");
    style.textContent = css;
    root.appendChild(style);

    // launcher
    var launcher = el("button", "launcher");
    launcher.setAttribute("aria-label", T.open);
    launcher.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/></svg>';

    // panel
    var panel = el("div", "panel");
    var head = el("div", "head");
    head.appendChild(el("div", "t", cfg.title || "Chat"));
    var contactBtn = el("button", "", T.contact);
    var closeBtn = el("button", "x", "✕");
    closeBtn.setAttribute("aria-label", T.close);
    if (cfg.lead_enabled) head.appendChild(contactBtn);
    head.appendChild(closeBtn);

    var msgs = el("div", "msgs");

    var form = el("form", "form");
    var input = el("input");
    input.type = "text";
    input.placeholder = T.placeholder;
    input.maxLength = 500;
    input.autocomplete = "off";
    var sendBtn = el("button", "", T.send);
    sendBtn.type = "submit";
    form.appendChild(input);
    form.appendChild(sendBtn);

    // lead form
    var lead = el("div", "lead");
    var leadName = el("input");
    leadName.type = "text";
    leadName.placeholder = T.name;
    leadName.maxLength = 100;
    var leadPhone = el("input");
    leadPhone.type = "tel";
    leadPhone.placeholder = T.phone;
    leadPhone.maxLength = 30;
    var leadMsg = el("div", "msg");
    var leadRow = el("div", "row");
    var leadBack = el("button", "sec", T.back);
    var leadSend = el("button", "", T.submit);
    leadRow.appendChild(leadBack);
    leadRow.appendChild(leadSend);
    lead.appendChild(leadName);
    lead.appendChild(leadPhone);
    lead.appendChild(leadMsg);
    lead.appendChild(leadRow);

    panel.appendChild(head);
    panel.appendChild(msgs);
    panel.appendChild(lead);
    panel.appendChild(form);
    root.appendChild(panel);
    root.appendChild(launcher);
    document.body.appendChild(host);

    // ---- behaviour
    var busy = false, userCount = 0, offered = false;

    function addMsg(kind, text) {
      var m = el("div", "m " + kind, text);
      msgs.appendChild(m);
      msgs.scrollTop = msgs.scrollHeight;
      return m;
    }
    function typing() {
      var m = el("div", "m bot");
      var d = el("span", "dots");
      d.appendChild(el("i")); d.appendChild(el("i")); d.appendChild(el("i"));
      m.appendChild(d);
      msgs.appendChild(m);
      msgs.scrollTop = msgs.scrollHeight;
      return m;
    }
    function showLead(on) {
      lead.classList.toggle("open", on);
      msgs.style.display = on ? "none" : "flex";
      form.style.display = on ? "none" : "flex";
      leadMsg.textContent = "";
      if (on) leadName.focus(); else input.focus();
    }
    function offerContact() {
      offered = true;
      var m = addMsg("bot", T.offer);
      var b = el("button", "", T.contact);
      b.type = "button";
      b.addEventListener("click", function () { showLead(true); });
      m.appendChild(b);
    }

    addMsg("bot", cfg.greeting || "Hello!");

    launcher.addEventListener("click", function () {
      var open = !panel.classList.contains("open");
      panel.classList.toggle("open", open);
      if (open) input.focus();
    });
    closeBtn.addEventListener("click", function () { panel.classList.remove("open"); });
    contactBtn.addEventListener("click", function () { showLead(true); });
    leadBack.addEventListener("click", function () { showLead(false); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text || busy) return;
      input.value = "";
      busy = true;
      sendBtn.disabled = true;
      addMsg("user", text);
      var t = typing();
      post({ action: "chat", message: text }).then(function (d) {
        t.remove();
        addMsg("bot", d.reply || "");
        userCount++;
        if (cfg.lead_enabled && !offered && userCount >= (cfg.lead_after_messages || 3)) offerContact();
      }).catch(function (err) {
        t.remove();
        addMsg("bot err", err && err.message ? err.message : T.error);
      }).then(function () {
        busy = false;
        sendBtn.disabled = false;
        input.focus();
      });
    });

    leadSend.addEventListener("click", function () {
      var n = leadName.value.trim(), p = leadPhone.value.trim();
      if (n.length < 2 || !/^[+\d][\d\s()\-]{5,}$/.test(p)) {
        leadMsg.textContent = T.invalid;
        return;
      }
      leadSend.disabled = true;
      post({ action: "lead", name: n, phone: p }).then(function () {
        leadName.value = "";
        leadPhone.value = "";
        showLead(false);
        addMsg("bot", T.thanks);
      }).catch(function (err) {
        leadMsg.textContent = err && err.message ? err.message : T.error;
      }).then(function () { leadSend.disabled = false; });
    });
  }

  function start() {
    post({ action: "config" }).then(init).catch(function (err) {
      console.error("[chatbot] could not load settings:", err && err.message);
    });
  }
  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start);
})();
