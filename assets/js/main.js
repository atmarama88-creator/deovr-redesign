/* ============================================================
   DeoVR redesign — interactions & scroll choreography
   Native scroll + IntersectionObserver reveals (no-JS safe),
   with full vanilla fallbacks. Drives the WebGL scene via window.__deo.
   ============================================================ */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.__deo = window.__deo || { scroll: 0, mx: 0, my: 0 };

  /* ---------- nav: scrolled state + mobile menu ---------- */
  var nav = document.getElementById("nav");
  var burger = document.getElementById("burger");
  function onScrollNav() {
    if (window.scrollY > 24) nav.classList.add("scrolled");
    else nav.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();
  if (burger) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll(".nav__mobile a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- scroll progress bus (drives WebGL camera + bar) ---------- */
  var progressBar = document.getElementById("progressBar");
  var bgEl = document.querySelector(".bg");
  var bgMesh = document.querySelector(".bg__mesh");
  var scrollP = 0;
  function updateProgress(y) {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
    window.__deo.scroll = scrollP = p;
    if (progressBar) progressBar.style.transform = "scaleX(" + p + ")";
    // gradient grows from near-invisible at the top to full strength at the bottom
    if (bgEl) bgEl.style.opacity = (0.12 + p * 0.88).toFixed(3);
  }
  updateProgress(window.scrollY);

  // living, scroll-reactive gradient — move ONLY the soft mesh (no hard edges)
  if (bgMesh && !reduce) {
    var mx = 0, my = 0;
    (function tickBg(t) {
      requestAnimationFrame(tickBg);
      var ix = Math.sin(t * 0.00006) * 5;          // idle drift
      var iy = Math.cos(t * 0.00008) * 5;
      var tx = ix, ty = iy - scrollP * 26;          // scroll travels the gradient
      mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
      bgMesh.style.transform = "translate3d(" + mx.toFixed(2) + "%," + my.toFixed(2) + "%,0) scale(1.25)";
    })(0);
  }

  /* ---------- mouse parallax bus ---------- */
  if (!reduce) {
    window.addEventListener("pointermove", function (e) {
      window.__deo.mx = (e.clientX / window.innerWidth) - 0.5;
      window.__deo.my = (e.clientY / window.innerHeight) - 0.5;
    }, { passive: true });
  }

  /* ---------- native scroll → progress bus (no smooth-scroll library) ---------- */
  window.addEventListener("scroll", function () { updateProgress(window.scrollY); }, { passive: true });

  /* ---------- scroll reveals (robust IntersectionObserver, no-JS safe) ---------- */
  var reveals = document.querySelectorAll(".reveal");
  function revealNow(el) {
    var d = +el.getAttribute("data-delay") || 0;
    if (d) el.style.transitionDelay = d + "ms";
    el.classList.add("in");
  }
  if (!reduce && "IntersectionObserver" in window && reveals.length) {
    document.documentElement.classList.add("reveal-on");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { revealNow(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
    // safety net: never leave an in-view block hidden
    function sweep() {
      reveals.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.95 && r.bottom > 0) { revealNow(el); io.unobserve(el); }
      });
    }
    window.addEventListener("load", function () { setTimeout(sweep, 150); });
    setTimeout(sweep, 1200);
  }
  /* if reduced-motion or no IO: reveal-on class is never added, so everything stays visible */

  /* ---------- audience view switch (users / developers) ---------- */
  var viewToggle = document.getElementById("viewtoggle");
  if (viewToggle) {
    var tabs = viewToggle.querySelectorAll(".viewtoggle__btn");
    function setView(v) {
      document.body.classList.toggle("view-dev", v === "dev");
      tabs.forEach(function (b) {
        var on = b.getAttribute("data-view") === v;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
      // recalc after the layout changes, and reveal anything now in view
      updateProgress(window.scrollY);
      document.querySelectorAll(".reveal").forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("in");
      });
      // play the hero video that's now visible
      var vid = document.querySelector(v === "dev" ? ".hero__video.only-dev" : ".hero__video.only-user");
      if (vid && vid.play) { try { vid.play(); } catch (e) {} }
    }
    tabs.forEach(function (b) {
      b.addEventListener("click", function () {
        setView(b.getAttribute("data-view"));
        window.scrollTo(0, 0);
      });
    });
    if (/type=developer|view=dev/.test(location.search)) setView("dev");
  }

  /* ---------- developer: live deep-link generator ---------- */
  var linkUrl = document.getElementById("linkUrl");
  var linkOut = document.getElementById("linkOut");
  var linkCopy = document.getElementById("linkCopy");
  if (linkUrl && linkOut) {
    function buildLink() {
      var u = linkUrl.value.trim();
      linkOut.textContent = "deovr://stream?url=" + (u ? encodeURI(u) : "");
    }
    linkUrl.addEventListener("input", buildLink);
    buildLink();
    if (linkCopy && navigator.clipboard) {
      linkCopy.addEventListener("click", function () {
        navigator.clipboard.writeText(linkOut.textContent).then(function () {
          var prev = linkCopy.textContent;
          linkCopy.textContent = "Copied";
          setTimeout(function () { linkCopy.textContent = prev; }, 1400);
        });
      });
    }
  }

  /* ---------- liquid cursor-light on editorial rows ---------- */
  if (!reduce && window.matchMedia("(hover:hover)").matches) {
    document.querySelectorAll(".row, .dl-list a").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (e.clientX - r.left) + "px");
        el.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- count-up metric (if present) ---------- */
  var counter = document.querySelector("[data-count]");
  if (counter && !reduce && "IntersectionObserver" in window) {
    var target = +counter.getAttribute("data-count");
    var co = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var start = null, dur = 1400;
        function step(t) {
          if (!start) start = t;
          var p = Math.min((t - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          counter.textContent = Math.floor(eased * target).toLocaleString("en-US") + "+";
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        obs.disconnect();
      });
    }, { threshold: 0.6 });
    co.observe(counter);
  }

  /* ---------- format-tag builder ---------- */
  var tags = document.querySelectorAll(".tag");
  var fileEl = document.getElementById("fileName");
  var resetBtn = document.getElementById("resetTags");
  var resolved = document.getElementById("resolved");
  var sel = { proj: null, stereo: null, audio: null };
  var PROJ = { _180: "180°", _360: "360°", _fisheye: "Fisheye", _mkx200: "MKX200 (200°)", _vrca220: "VRCA220 (220°)" };
  var STEREO = { _LR: "Left/Right 3D", _SBS: "Side-by-side 3D", _TB: "Top/Bottom 3D", _OverUnder: "Over/Under 3D" };
  var AUDIO = { _FB360: "Spatial (FB360)" };

  function render() {
    var order = ["proj", "stereo", "audio"], parts = [];
    order.forEach(function (k) { if (sel[k]) parts.push(sel[k]); });
    if (fileEl) {
      var html = "MyVideo";
      parts.forEach(function (p) { html += "<b>" + p + "</b>"; });
      html += ".mkv";
      fileEl.innerHTML = html;
    }
    setRow("proj", sel.proj ? PROJ[sel.proj] : "Auto");
    setRow("stereo", sel.stereo ? STEREO[sel.stereo] : "Mono");
    setRow("audio", sel.audio ? AUDIO[sel.audio] : "Off");
  }
  function setRow(key, val) {
    var b = resolved && resolved.querySelector('b[data-key="' + key + '"]');
    if (!b) return;
    if (b.textContent !== val) {
      b.textContent = val;
      b.classList.toggle("hot", val !== "Auto" && val !== "Mono" && val !== "Off");
    }
  }
  tags.forEach(function (tag) {
    tag.addEventListener("click", function () {
      var type = tag.getAttribute("data-type"), val = tag.getAttribute("data-val");
      if (sel[type] === val) { sel[type] = null; tag.classList.remove("active"); }
      else {
        sel[type] = val;
        document.querySelectorAll('.tag[data-type="' + type + '"]').forEach(function (t) {
          t.classList.toggle("active", t === tag);
        });
      }
      render();
    });
  });
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      sel = { proj: null, stereo: null, audio: null };
      tags.forEach(function (t) { t.classList.remove("active"); });
      render();
    });
  }

  /* ---------- 2D canvas fallback field (background until WebGL takes over) ---------- */
  var canvas = document.getElementById("bg-canvas");
  if (canvas && !reduce) {
    var ctx = canvas.getContext("2d");
    var w, h, dpr, pts = [], raf, last = 0;
    var COLORS = ["91,124,250", "154,108,240", "232,123,182", "255,176,136"];
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.width = window.innerWidth * dpr;
      h = canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      build();
    }
    function build() {
      pts = [];
      var count = Math.max(28, Math.min(Math.round((window.innerWidth * window.innerHeight) / 26000), 80));
      for (var i = 0; i < count; i++) {
        pts.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.18 * dpr, vy: (Math.random() - 0.5) * 0.18 * dpr,
          r: (Math.random() * 1.6 + 0.6) * dpr, c: COLORS[(Math.random() * COLORS.length) | 0]
        });
      }
    }
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (t - last < 1000 / 40) return; last = t;
      ctx.clearRect(0, 0, w, h);
      var link = 140 * dpr;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i]; p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < link) {
            ctx.strokeStyle = "rgba(" + p.c + "," + (1 - dist / link) * 0.16 + ")";
            ctx.lineWidth = dpr * 0.6;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        ctx.fillStyle = "rgba(" + p.c + ",0.7)";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    window.addEventListener("resize", resize);
    resize();
    raf = requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(frame);
    });
  }
})();
