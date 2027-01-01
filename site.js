(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var root = document.documentElement;

  /* ---------- arrival: the door you came through closes behind you ---------- */
  var arriveKey = null;
  try {
    var arrived = sessionStorage.getItem("ok:arrive");
    if (arrived) {
      arriveKey = arrived;
      root.classList.add("arrive");
      root.setAttribute("data-arrive", arrived);
      sessionStorage.removeItem("ok:arrive");
    }
  } catch (e) {}
  arriveKey = arriveKey || root.getAttribute("data-arrive");
  if (arriveKey) {
    /* the arrival is a one-off. The class is also set by the inline head script, so clear it
       here for either path: left on, its filled sheet animation keeps overriding the sheet
       transform and the next walk-through's zoom never shows. */
    window.setTimeout(function () {
      root.classList.remove("arrive");
      root.removeAttribute("data-arrive");
    }, 1300);
  }

  function markArrival() {
    var key = root.getAttribute("data-arrive") || arriveKey;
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
      document.body.classList.remove("is-walking");
      var sh = document.querySelector(".sheet");
      if (sh) sh.style.transform = "";
      var vl = document.querySelector(".walkveil");
      if (vl) vl.style.opacity = "0";
      document.querySelectorAll(".doorway").forEach(function (d) { d.classList.remove("is-opening"); });
      document.querySelectorAll(".door.is-closing").forEach(function (d) { d.classList.remove("is-closing"); });
    }
  });

  /* ---------- door transitions ---------- */
  /* walking through: the door swings, then the whole page scales up around the lit gap beside
     the open door until the opening fills the screen, and the next page takes over from the
     same colour. Mirrors the reference: 70 degree spring swing, then one exponential push. */
  var WALK_SWING = 620, WALK_ZOOM = 1300;
  function walkThrough(way, href) {
    var go = function () { window.location.href = href; };
    var sheet = document.querySelector(".sheet");
    var opening = way.querySelector(".doorway__opening");
    var door = way.querySelector(".door");
    if (!sheet || !opening || !door) { window.setTimeout(go, WALK_SWING); return; }
    var veil = document.querySelector(".walkveil");
    if (!veil) {
      veil = document.createElement("div");
      veil.className = "walkveil";
      veil.setAttribute("aria-hidden", "true");
      document.body.appendChild(veil);
    }
    document.body.classList.add("is-walking");
    window.setTimeout(function () {
      var r = opening.getBoundingClientRect();
      var dr = door.getBoundingClientRect();
      /* the lit gap is on whichever side the door leaves open: the right in LTR, the left in RTL */
      var freeR = r.right - Math.min(dr.right, r.right), freeL = Math.max(dr.left, r.left) - r.left;
      var gapA, gapB;
      if (freeL > freeR) { gapA = r.left; gapB = Math.max(Math.min(dr.left, r.right), r.left + 6); }
      else { gapA = Math.min(Math.max(dr.right, r.left), r.right - 6); gapB = r.right; }
      var gw = Math.max(gapB - gapA, 10), gh = r.height;
      if (gh < 10) { go(); return; }
      var cx = (gapA + gapB) / 2, cy = r.top + gh * 0.5;
      var sEnd = Math.max(window.innerWidth / gw, window.innerHeight / gh) * 1.15;
      var tx = window.innerWidth / 2 - cx, ty = window.innerHeight / 2 - cy;
      var sr = sheet.getBoundingClientRect();
      sheet.style.transformOrigin = (cx - sr.left) + "px " + (cy - sr.top) + "px";
      var ease = function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
      var t0 = performance.now();
      var step = function (now) {
        var p = Math.min(1, (now - t0) / WALK_ZOOM), e = ease(p), sc = Math.exp(Math.log(sEnd) * e);
        var f = Math.min(1, e * 1.6);
        sheet.style.transform = "translate(" + (tx * f).toFixed(2) + "px," + (ty * f).toFixed(2) + "px) scale(" + sc.toFixed(4) + ")";
        veil.style.opacity = Math.max(0, (p - 0.55) / 0.45).toFixed(3);
        if (p < 1) requestAnimationFrame(step); else go();
      };
      requestAnimationFrame(step);
    }, WALK_SWING);
  }

  document.querySelectorAll("a[data-transition]").forEach(function (a) {
    a.addEventListener("click", function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#") return;
      var key = a.getAttribute("data-key") || (a.closest(".doorway") && a.closest(".doorway").getAttribute("data-key")) || "";
      if (reduce.matches) { try { sessionStorage.setItem("ok:arrive", key); } catch (e) {} return; }
      var way = a.closest(".doorway");
      if (!way) {
        ev.preventDefault();
        document.body.classList.add("is-leaving");
        try { sessionStorage.setItem("ok:arrive", key); } catch (e) {}
        window.setTimeout(function () { window.location.href = href; }, 620);
        return;
      }
      ev.preventDefault();
      way.classList.add("is-opening");
      try { sessionStorage.setItem("ok:arrive", key); } catch (e) {}
      walkThrough(way, href);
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

  /* ---------- the cord: drag it down for dark, back up for light ---------- */
  var cord = document.querySelector(".cord");
  if (cord) {
    var cordDown = parseFloat(getComputedStyle(cord).getPropertyValue("--cord-down")) || 30;
    var cordDragging = false, cordStartY = 0, cordStartPull = 0, cordPull = 0;
    var cordIsDark = function () { return document.documentElement.getAttribute("data-theme") === "dark"; };
    var cordSet = function (v) { cord.style.setProperty("--pull", v + "px"); };
    var cordSettle = function () {
      cord.style.transition = "";
      void cord.offsetHeight;
      cord.style.removeProperty("--pull");
    };
    cord.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      cordDragging = true;
      cordStartY = e.clientY;
      cordStartPull = cordIsDark() ? cordDown : 0;
      cordPull = cordStartPull;
      cord.style.transition = "none";
      cordSet(cordPull);
      try { cord.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    });
    cord.addEventListener("pointermove", function (e) {
      if (!cordDragging) return;
      cordPull = Math.max(0, Math.min(cordStartPull + cordDown + 16, cordStartPull + (e.clientY - cordStartY)));
      cordSet(cordPull);
      e.preventDefault();
    });
    var cordEnd = function (e) {
      if (!cordDragging) return;
      cordDragging = false;
      if (cordPull - cordStartPull >= cordDown * 0.75) toggleTheme();
      cordSettle();
      if (e && e.pointerId != null) { try { cord.releasePointerCapture(e.pointerId); } catch (err) {} }
    };
    cord.addEventListener("pointerup", cordEnd);
    cord.addEventListener("pointercancel", cordEnd);
    cord.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") { e.preventDefault(); toggleTheme(); }
    });
    cord.addEventListener("dragstart", function (e) { e.preventDefault(); });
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
  var cordBtn = document.querySelector(".cord");
  var root = document.documentElement;
  function syncTheme(t, silent) {
    var dark = t === "dark";
    [themeBtn, cordBtn].forEach(function (btn) {
      if (!btn) return;
      var toDark = btn.getAttribute("data-label-dark") || "Switch to dark mode";
      var toLight = btn.getAttribute("data-label-light") || "Switch to light mode";
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute("aria-label", dark ? toLight : toDark);
      btn.setAttribute("title", dark ? toLight : toDark);
    });
    var live = document.getElementById("themeStatus");
    if (live && !silent) {
      var on = (cordBtn && cordBtn.getAttribute("data-state-dark")) || "Dark mode on";
      var off = (cordBtn && cordBtn.getAttribute("data-state-light")) || "Dark mode off";
      live.textContent = dark ? on : off;
    }
  }
  function setTheme(t) {
    try { localStorage.setItem("ok:theme", t); } catch (e) {}
    root.setAttribute("data-theme", t);
    syncTheme(t);
  }
  function toggleTheme() {
    setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
  }
  syncTheme(root.getAttribute("data-theme") || "light", true);
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);
  try {
    if (!localStorage.getItem("ok:theme") && window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var onSys = function (e) { var t = e.matches ? "dark" : "light"; root.setAttribute("data-theme", t); syncTheme(t); };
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

/* ---------- project images: click to open full size ---------- */
(function () {
  "use strict";
  var shots = document.querySelectorAll("a.shot");
  if (!shots.length) return;

  var arabic = (document.documentElement.lang || "").indexOf("ar") === 0;
  var box = null, big = null, lastFocus = null;

  function build() {
    box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", arabic ? "الصورة بالحجم الكامل" : "Image, full size");
    box.innerHTML = '<button class="lightbox__close" type="button" aria-label="' +
      (arabic ? "إغلاق" : "Close") + '">&times;</button><img alt="">';
    big = box.querySelector("img");
    box.addEventListener("click", function (ev) {
      if (ev.target === box || ev.target.closest(".lightbox__close")) close();
    });
    document.body.appendChild(box);
  }

  function open(href, alt) {
    if (!box) build();
    big.src = href;
    big.alt = alt || "";
    lastFocus = document.activeElement;
    document.body.classList.add("is-locked");
    box.classList.add("is-open");
    box.querySelector(".lightbox__close").focus();
  }

  function close() {
    if (!box || !box.classList.contains("is-open")) return;
    box.classList.remove("is-open");
    document.body.classList.remove("is-locked");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    window.setTimeout(function () { if (!box.classList.contains("is-open")) big.removeAttribute("src"); }, 260);
  }

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") close();
  });

  Array.prototype.forEach.call(shots, function (a) {
    a.addEventListener("click", function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      var img = a.querySelector("img");
      open(a.getAttribute("href"), img ? img.alt : "");
    });
  });
})();
