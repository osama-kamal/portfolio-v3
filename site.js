(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var root = document.documentElement;

  /* ---------- arrival: the door you came through closes behind you ---------- */
  try {
    var arrived = sessionStorage.getItem("ok:arrive");
    if (arrived) {
      root.classList.add("arrive");
      root.setAttribute("data-arrive", arrived);
      sessionStorage.removeItem("ok:arrive");
    }
  } catch (e) {}

  function markArrival() {
    var key = root.getAttribute("data-arrive");
    if (!key) return;
    var door = document.querySelector('.doorway[data-key="' + key + '"] .door');
    if (!door) return;
    door.classList.add("is-closing");
    window.setTimeout(function () { door.classList.remove("is-closing"); }, 1000);
  }
  if (document.readyState !== "loading") markArrival();
  else document.addEventListener("DOMContentLoaded", markArrival);

  window.addEventListener("pageshow", function (ev) {
    if (ev.persisted) {
      root.classList.remove("arrive");
      document.body.classList.remove("is-leaving");
      document.querySelectorAll(".doorway").forEach(function (d) { d.classList.remove("is-opening"); });
      document.querySelectorAll(".door.is-closing").forEach(function (d) { d.classList.remove("is-closing"); });
    }
  });

  /* ---------- door transitions ---------- */
  document.querySelectorAll("a[data-transition]").forEach(function (a) {
    a.addEventListener("click", function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#") return;
      var key = a.getAttribute("data-key") || (a.closest(".doorway") && a.closest(".doorway").getAttribute("data-key")) || "";
      if (reduce.matches) { try { sessionStorage.setItem("ok:arrive", key); } catch (e) {} return; }
      ev.preventDefault();
      var way = a.closest(".doorway");
      if (way) way.classList.add("is-opening");
      document.body.classList.add("is-leaving");
      try { sessionStorage.setItem("ok:arrive", key); } catch (e) {}
      window.setTimeout(function () { window.location.href = href; }, 620);
    });
  });

  /* ---------- press feedback on doors (touch + mouse) ---------- */
  document.querySelectorAll(".doorway").forEach(function (way) {
    var press = function () { way.classList.add("is-pressing"); };
    var release = function () { way.classList.remove("is-pressing"); };
    way.addEventListener("pointerdown", press);
    way.addEventListener("pointerup", release);
    way.addEventListener("pointercancel", release);
    way.addEventListener("pointerleave", release);
  });

  /* ---------- local time ---------- */
  var clockEl = document.getElementById("clock");
  if (clockEl) {
    var arabic = root.getAttribute("lang") === "ar";
    var fmt = new Intl.DateTimeFormat(arabic ? "ar-EG-u-nu-latn" : "en-GB", {
      timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit", hour12: true
    });
    var dateFmt = new Intl.DateTimeFormat(arabic ? "ar-EG-u-nu-latn" : "en-GB", {
      timeZone: "Africa/Cairo", day: "numeric", month: "long", year: "numeric"
    });
    var tick = function () {
      var now = new Date();
      clockEl.textContent = fmt.format(now).replace(/\s/g, arabic ? " " : "").toLowerCase();
      var d = document.getElementById("clockDate");
      if (d) d.textContent = dateFmt.format(now);
    };
    tick();
    window.setInterval(tick, 20000);
  }

  /* ---------- notebook role flip ---------- */
  var book = document.querySelector(".notebook");
  if (book) {
    var rolesAttr = book.getAttribute("data-roles");
    var roles = ["Full-stack developer", "Back-end developer", "React developer", "Arabic-first UI builder"];
    if (rolesAttr) { try { roles = JSON.parse(rolesAttr); } catch (e) {} }
    var roleEl = book.querySelector(".notebook__role");
    var countEl = book.querySelector(".notebook__count");
    var i = 0, timer = null;
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var show = function (next) {
      i = (next + roles.length) % roles.length;
      roleEl.textContent = roles[i];
      if (countEl) countEl.textContent = pad(i + 1) + " / " + pad(roles.length);
    };
    var step = function () {
      if (reduce.matches) { show(i + 1); return; }
      book.classList.add("is-flipping");
      window.setTimeout(function () { show(i + 1); }, 300);
      window.setTimeout(function () { book.classList.remove("is-flipping"); }, 660);
    };
    var start = function () { if (!timer) timer = window.setInterval(step, 4200); };
    var stop = function () { window.clearInterval(timer); timer = null; };
    show(0);
    start();
    book.addEventListener("mouseenter", stop);
    book.addEventListener("mouseleave", start);
    book.addEventListener("click", function () { stop(); step(); start(); });
    book.setAttribute("tabindex", "0");
    book.setAttribute("role", "button");
    book.setAttribute("aria-label", book.getAttribute("data-role-label") || "Change the role");
    book.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); stop(); step(); start(); }
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });
  }

  /* ---------- skill card ---------- */
  var pill = document.querySelector(".skillpill");
  var card = document.getElementById("skillcard");
  if (pill && card) {
    pill.addEventListener("click", function (ev) {
      ev.preventDefault();
      var open = card.classList.toggle("is-open");
      pill.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", function (ev) {
      if (!card.classList.contains("is-open")) return;
      if (card.contains(ev.target) || pill.contains(ev.target)) return;
      card.classList.remove("is-open");
      pill.setAttribute("aria-expanded", "false");
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { card.classList.remove("is-open"); pill.setAttribute("aria-expanded", "false"); }
    });
  }

  /* ---------- the cord ---------- */
  var cord = document.querySelector(".cord");
  if (cord) {
    cord.addEventListener("click", function () {
      if (reduce.matches) return;
      cord.classList.remove("is-pulled");
      void cord.offsetWidth;
      cord.classList.add("is-pulled");
      window.setTimeout(function () { cord.classList.remove("is-pulled"); }, 800);
    });
  }

  /* ---------- mobile nav ---------- */
  var toggle = document.querySelector(".nav__toggle");
  var links = document.getElementById("navLinks");
  if (toggle && links) {
    var nav = document.querySelector(".nav");
    var closeMenu = function () {
      links.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      if (nav) nav.classList.remove("is-menu-open");
      document.body.style.overflow = "";
    };
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (nav) nav.classList.toggle("is-menu-open", open);
      document.body.style.overflow = open ? "hidden" : "";
    });
    links.addEventListener("click", function (ev) {
      if (ev.target.tagName === "A") closeMenu();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && links.classList.contains("is-open")) closeMenu();
    });
  }

  /* ---------- language switch: remember the choice ---------- */
  var sw = document.querySelector(".langswitch");
  if (sw) {
    sw.addEventListener("click", function () {
      var set = sw.getAttribute("data-set");
      if (set) { try { localStorage.setItem("ok:lang", set); } catch (e) {} }
    });
  }

  /* ---------- dark mode: follows the system until the visitor picks ---------- */
  var themeBtn = document.querySelector(".themeswitch");
  var root = document.documentElement;
  function themeLabels(t) {
    if (!themeBtn) return;
    var dark = t === "dark";
    var toDark = themeBtn.getAttribute("data-label-dark") || "Switch to dark mode";
    var toLight = themeBtn.getAttribute("data-label-light") || "Switch to light mode";
    themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
    themeBtn.setAttribute("aria-label", dark ? toLight : toDark);
    themeBtn.setAttribute("title", dark ? toLight : toDark);
  }
  themeLabels(root.getAttribute("data-theme") || "light");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try { localStorage.setItem("ok:theme", next); } catch (e) {}
      root.setAttribute("data-theme", next);
      themeLabels(next);
    });
  }
  try {
    if (!localStorage.getItem("ok:theme") && window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var onSys = function (e) { var t = e.matches ? "dark" : "light"; root.setAttribute("data-theme", t); themeLabels(t); };
      if (mq.addEventListener) { mq.addEventListener("change", onSys); } else if (mq.addListener) { mq.addListener(onSys); }
    }
  } catch (e) {}

  /* ---------- contact form -> mail app ---------- */
  var form = document.getElementById("contactForm");
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = form.elements.name.value.trim();
      var from = form.elements.email.value.trim();
      var topic = form.elements.topic.value;
      var message = form.elements.message.value.trim();
      var subject = "Portfolio enquiry — " + (topic || "hello");
      var body = "Name: " + name + "\nEmail: " + from + "\nAbout: " + topic + "\n\n" + message;
      window.location.href = "mailto:osamahamroush9@gmail.com?subject=" +
        encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
  }
})();
