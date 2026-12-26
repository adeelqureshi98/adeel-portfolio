/* ============================================================================
   MUHAMMAD ADEEL — PORTFOLIO v4 "Maison Champagne 3D"
   Vanilla JS, zero dependencies.
   Curtain-split loader, sliding nav pill + scroll-spy, 3D specular tilt,
   3D spatial services deck, filtered 3D video gallery, scroll-driven ERP bezel,
   golden timeline spine, back-to-top ring, WhatsApp lead modal.
   ============================================================================ */
(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var desktopCine = window.matchMedia("(min-width: 1024px)").matches;

  /* ---------- 1. Luxury curtain-split loader ---------- */
  var loader = document.getElementById("loader"),
      lp = document.getElementById("loaderProgress"),
      prog = 0, pTarget = 0, loaderHidden = false, pEase = 0.065;
  function loaderFrame() {
    prog += (pTarget - prog) * pEase;
    if (pTarget >= 1 && prog > 0.992) prog = 1;
    if (lp) lp.style.transform = "scaleX(" + prog.toFixed(4) + ")";
    if (prog < 1 || !loaderHidden) {
      requestAnimationFrame(loaderFrame);
    } else {
      if (loader) loader.classList.add("done");
      setTimeout(function () {
        document.body.classList.add("hero-enter");
      }, 140);
    }
  }
  if (reduceMotion) {
    if (loader) loader.classList.add("done");
    document.body.classList.add("hero-enter");
  } else {
    requestAnimationFrame(loaderFrame);
    var creepTimer = setInterval(function () {
      if (pTarget < 0.88) pTarget += 0.06;
    }, 150);
    function hideLoader() {
      if (loaderHidden) return;
      loaderHidden = true;
      clearInterval(creepTimer);
      pTarget = 1; pEase = 0.18;
    }
    window.addEventListener("load", hideLoader);
    setTimeout(hideLoader, 1900);
  }

  /* ---------- 2. Scroll choreography: staggered reveals ---------- */
  var rvEls = Array.prototype.slice.call(document.querySelectorAll(".rv"));
  var groups = {};
  var scopes = document.querySelectorAll("section, footer, .hero-inner");
  rvEls.forEach(function (el) {
    var sec = el.closest("section, footer, .hero-inner") || document.body;
    var key = sec.tagName + "-" + Array.prototype.indexOf.call(scopes, sec);
    (groups[key] = groups[key] || []).push(el);
  });
  Object.keys(groups).forEach(function (key) {
    var items = groups[key];
    var slow = items.some(function (el) {
      return el.querySelector(".faq-item") || el.querySelector(".client-card");
    });
    var step = slow ? 75 : 55;
    items.forEach(function (el, i) {
      var isHeader = el.classList.contains("kicker") || el.classList.contains("section-title") || el.classList.contains("section-sub");
      el.style.transitionDelay = (isHeader ? 0 : Math.min(i * step, 420)) + "ms";
    });
  });
  if (reduceMotion) {
    rvEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.02, rootMargin: "0px 0px 8% 0px" });
    rvEls.forEach(function (el) { io.observe(el); });

    // Safety net: ensure jump-scrolls (hash links / scrollbar drag) reveal visible & passed elements immediately
    var rvSweepTick = false;
    function sweepReveals() {
      rvSweepTick = false;
      var vh = window.innerHeight;
      rvEls.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 1.05) {
          el.classList.add("in");
          io.unobserve(el);
        }
      });
    }
    window.addEventListener("scroll", function () {
      if (!rvSweepTick) { rvSweepTick = true; requestAnimationFrame(sweepReveals); }
    }, { passive: true });
    window.addEventListener("hashchange", function () { setTimeout(sweepReveals, 80); });
    setTimeout(sweepReveals, 180);
  }

  /* ---------- 3. Animated counters ---------- */
  var counters = document.querySelectorAll(".stat-num[data-count]");
  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target,
          target = parseInt(el.getAttribute("data-count"), 10) || 0,
          suffix = el.getAttribute("data-suffix") || "",
          t0 = null;
      cio.unobserve(el);
      if (reduceMotion) { el.textContent = target + suffix; return; }
      function frame(t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / 1450, 1);
        var ease = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * ease) + suffix;
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }, { threshold: 0.45 });
  counters.forEach(function (c) { cio.observe(c); });

  /* ---------- 4. Floating Nav, Mobile Menu & Sliding Pill Scroll-Spy ---------- */
  var nav = document.getElementById("nav"),
      menuBtn = document.getElementById("menuBtn"),
      navLinks = document.getElementById("navLinks"),
      navPill = document.getElementById("navPill"),
      navAnchors = navLinks ? Array.prototype.slice.call(navLinks.querySelectorAll("a[href^='#']")) : [];

  function onScrollNav() {
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 28);
  }
  window.addEventListener("scroll", onScrollNav, { passive: true });
  onScrollNav();

  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", function () {
      var open = navLinks.classList.toggle("open");
      menuBtn.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    navAnchors.forEach(function (a) {
      a.addEventListener("click", function () {
        navLinks.classList.remove("open");
        menuBtn.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  function moveNavPill(activeLink) {
    if (!navPill || !navLinks) return;
    if (!activeLink || window.innerWidth <= 1020) {
      navPill.style.opacity = "0";
      return;
    }
    var left = activeLink.offsetLeft;
    var w = activeLink.offsetWidth;
    navPill.style.width = w + "px";
    navPill.style.transform = "translate3d(" + (left - 5) + "px,0,0)";
    navPill.style.opacity = "1";
  }

  var trackedSections = navAnchors.map(function (a) {
    return { link: a, el: document.querySelector(a.getAttribute("href")) };
  }).filter(function (x) { return !!x.el; });

  function updateSpy() {
    var mid = window.scrollY + window.innerHeight * 0.34;
    var active = null;
    for (var i = 0; i < trackedSections.length; i++) {
      var s = trackedSections[i];
      if (s.el.offsetTop <= mid) active = s;
    }
    navAnchors.forEach(function (a) {
      a.classList.toggle("is-active", !!(active && a === active.link));
    });
    moveNavPill(active ? active.link : null);
  }
  window.addEventListener("scroll", updateSpy, { passive: true });
  window.addEventListener("resize", updateSpy);
  setTimeout(updateSpy, 200);

  /* ---------- 5. Scroll Progress Bar & Circular Back-to-Top Ring ---------- */
  var bar = document.getElementById("progress");
  var toTop = document.getElementById("toTop");
  var toTopRing = document.getElementById("toTopRing");
  var ringCirc = 2 * Math.PI * 21; // ~131.95
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }
  function updateProgressUI() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
    if (bar && !reduceMotion) bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    if (toTop) toTop.classList.toggle("show", window.scrollY > 420);
    if (toTopRing) toTopRing.style.strokeDashoffset = (ringCirc * (1 - p)).toFixed(2);
  }
  window.addEventListener("scroll", updateProgressUI, { passive: true });
  updateProgressUI();

  /* ---------- 6. Parallax: blobs, subtle backdrop, hero frame & ERP 3D bezel ---------- */
  var plx = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var bgStage = document.querySelector(".bg-stage");
  var heroFrame = document.querySelector("#heroVisual .video-frame");
  var erpShowcase = document.getElementById("erpShowcase");
  var erpPlayer = erpShowcase ? erpShowcase.querySelector(".erp-player") : null;
  var expTimeline = document.getElementById("expTimeline");
  var tlFill = document.getElementById("tlFill");
  var titles = Array.prototype.slice.call(document.querySelectorAll(".section-title"));
  var scrollTick = false;

  function onScrollFX() {
    scrollTick = false;
    var y = window.scrollY;
    var vh = window.innerHeight;

    // Experience timeline golden spine fill
    if (expTimeline && tlFill) {
      var tr = expTimeline.getBoundingClientRect();
      var tp = (vh * 0.72 - tr.top) / Math.max(tr.height, 1);
      tp = Math.min(1, Math.max(0, tp));
      tlFill.style.transform = "scaleY(" + tp.toFixed(4) + ")";
    }

    if (reduceMotion) return;

    plx.forEach(function (el) {
      var f = parseFloat(el.getAttribute("data-parallax")) || 0.1;
      el.style.transform = "translate3d(0," + (y * f).toFixed(1) + "px,0)";
    });
    if (bgStage) bgStage.style.transform = "translate3d(0," + (y * 0.04).toFixed(1) + "px,0)";

    // Hero showreel subtle un-tilt on scroll (when not pointer-hovered)
    if (heroFrame && desktopCine && !heroFrame.matches(":hover")) {
      var hp = Math.min(1, Math.max(0, y / Math.max(vh, 1)));
      var rotZ = 1.8 * (1 - hp);
      var rotX = 4.0 * (1 - hp * 1.15);
      heroFrame.style.transform = "rotate(" + rotZ.toFixed(2) + "deg) rotateX(" + rotX.toFixed(2) + "deg)";
    }

    // Vision ERP 3D bezel un-tilt as it enters center viewport (Apple Keynote feel)
    if (erpShowcase && erpPlayer && desktopCine && !erpPlayer.matches(":hover")) {
      var er = erpShowcase.getBoundingClientRect();
      var ec = (er.top + er.height * 0.5) - vh * 0.52;
      var norm = Math.max(0, Math.min(1, ec / (vh * 0.75)));
      var erx = norm * 14;
      var es = 1 - norm * 0.06;
      erpPlayer.style.transform = "rotateX(" + erx.toFixed(2) + "deg) scale(" + es.toFixed(3) + ")";
    }

    // Section title subtle vertical depth parallax
    titles.forEach(function (el) {
      if (!el.classList.contains("in")) return;
      if (el.closest(".cine-on")) return;
      el.style.transitionProperty = "opacity";
      var r = el.getBoundingClientRect();
      var d = (r.top + r.height / 2) - vh / 2;
      var shift = Math.max(-32, Math.min(32, d * -0.032));
      el.style.transform = "translate3d(0," + shift.toFixed(1) + "px,0)";
    });
  }
  function reqScrollFX() {
    if (!scrollTick) { scrollTick = true; requestAnimationFrame(onScrollFX); }
  }
  window.addEventListener("scroll", reqScrollFX, { passive: true });
  window.addEventListener("resize", reqScrollFX);
  onScrollFX();

  /* ---------- 7. 3D Specular Tilt on Luxury Cards ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".tilt").forEach(function (card) {
      var raf = null;
      card.addEventListener("pointermove", function (ev) {
        var r = card.getBoundingClientRect();
        var nx = (ev.clientX - r.left) / r.width;
        var ny = (ev.clientY - r.top) / r.height;
        var px = nx - 0.5;
        var py = ny - 0.5;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          card.style.setProperty("--gx", (nx * 100).toFixed(1) + "%");
          card.style.setProperty("--gy", (ny * 100).toFixed(1) + "%");
          card.style.animationPlayState = "paused";
          var maxTilt = card.classList.contains("erp-player") ? 5 : 8.5;
          card.style.transform =
            "perspective(1050px) rotateY(" + (px * maxTilt * 1.4).toFixed(2) + "deg) " +
            "rotateX(" + (-py * maxTilt * 1.4).toFixed(2) + "deg) translateY(-6px)";
        });
      });
      card.addEventListener("pointerleave", function () {
        if (raf) cancelAnimationFrame(raf);
        card.style.transform = "";
        card.style.animationPlayState = "";
      });
    });
  }

  /* ---------- 8. Staggered idle float ---------- */
  scopes.forEach(function (scope) {
    scope.querySelectorAll(".float-i").forEach(function (card, i) {
      card.style.setProperty("--fd", (-((i * 1.618) % 7.5)).toFixed(2) + "s");
      if (!card.classList.contains("float-soft")) {
        card.style.setProperty("--fdur", (6.8 + (i % 4) * 0.7).toFixed(2) + "s");
      }
    });
  });

  /* ---------- 9. Magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".magnetic").forEach(function (btn) {
      btn.addEventListener("pointermove", function (ev) {
        var r = btn.getBoundingClientRect();
        var dx = ev.clientX - (r.left + r.width / 2);
        var dy = ev.clientY - (r.top + r.height / 2);
        btn.style.transform = "translate3d(" + (dx * 0.16).toFixed(1) + "px," + (dy * 0.16).toFixed(1) + "px,0)";
      });
      btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
    });
  }

  /* ---------- 10. Cursor glow ---------- */
  var glow = document.getElementById("cursorGlow");
  if (glow && finePointer && !reduceMotion) {
    var gx = -400, gy = -400, tx = gx, ty = gy, shown = false;
    document.addEventListener("pointermove", function (ev) {
      tx = ev.clientX; ty = ev.clientY;
      if (!shown) { glow.style.opacity = "1"; shown = true; }
    }, { passive: true });
    (function loop() {
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
      glow.style.transform = "translate3d(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px,0) translate(-50%,-50%)";
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- 11. Video Lightbox Modal with dynamic WhatsApp lead CTA ---------- */
  var modal = document.getElementById("modal"),
      mVideo = document.getElementById("modalVideo"),
      mTitle = document.getElementById("modalTitle"),
      mCta = document.getElementById("modalCta");
  function openModal(src, title) {
    if (!modal || !mVideo) return;
    mVideo.src = src;
    if (mTitle) mTitle.textContent = title || "";
    if (mCta) {
      var msg = "Hi Adeel! I just watched \"" + (title || "your portfolio video") + "\" and would love to discuss a similar project for my brand.";
      mCta.href = "https://wa.me/923318009893?text=" + encodeURIComponent(msg);
    }
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    mVideo.play().catch(function () {});
  }
  function closeModal() {
    if (!modal || !mVideo) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    mVideo.pause();
    mVideo.removeAttribute("src");
    mVideo.load();
    document.body.style.overflow = "";
  }
  document.querySelectorAll("[data-play]").forEach(function (card) {
    card.addEventListener("click", function () {
      openModal(card.getAttribute("data-play"), card.getAttribute("data-title"));
    });
  });
  if (modal) {
    modal.querySelectorAll("[data-close]").forEach(function (b) {
      b.addEventListener("click", closeModal);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && modal.classList.contains("open")) closeModal();
    });
  }

  /* ---------- 12. Pause background videos when tab hidden ---------- */
  var bgVids = document.querySelectorAll(".bg-video, .hero-vid");
  document.addEventListener("visibilitychange", function () {
    bgVids.forEach(function (v) {
      if (document.hidden) v.pause();
      else if (!reduceMotion) v.play().catch(function () {});
    });
  });
  if (reduceMotion) {
    bgVids.forEach(function (v) {
      v.removeAttribute("autoplay");
      v.pause();
    });
  }

  /* ---------- 13. 3D Spatial Services Deck ---------- */
  (function () {
    var stage = document.getElementById("spotStage");
    if (!stage) return;
    var panels = Array.prototype.slice.call(stage.querySelectorAll(".spot-panel"));
    var chips = Array.prototype.slice.call(stage.querySelectorAll(".spot-chip"));
    var dotsWrap = stage.querySelector(".spot-dots");
    var prevBtn = stage.querySelector(".spot-prev");
    var nextBtn = stage.querySelector(".spot-next");
    var n = panels.length;
    if (!n) return;
    if (reduceMotion) { stage.classList.add("spot-static"); return; }

    var dots = panels.map(function (_, i) {
      var d = document.createElement("button");
      d.type = "button";
      d.setAttribute("aria-label", "Show service " + (i + 1) + " of " + n);
      d.addEventListener("click", function () { goTo(i); });
      dotsWrap.appendChild(d);
      return d;
    });

    var cur = 0, timer = null, resumeTimer = null;
    var INTERVAL = 6000, RESUME = 7000;

    function applyClasses() {
      var prevIdx = (cur - 1 + n) % n;
      var nextIdx = (cur + 1) % n;
      panels.forEach(function (p, i) {
        p.classList.remove("is-active", "is-prev", "is-next", "is-far-prev", "is-far-next");
        if (i === cur) {
          p.classList.add("is-active");
          p.removeAttribute("aria-hidden");
        } else if (i === prevIdx) {
          p.classList.add("is-prev");
          p.setAttribute("aria-hidden", "true");
        } else if (i === nextIdx) {
          p.classList.add("is-next");
          p.setAttribute("aria-hidden", "true");
        } else {
          var dist = (i - cur + n) % n;
          p.classList.add(dist > n / 2 ? "is-far-prev" : "is-far-next");
          p.setAttribute("aria-hidden", "true");
        }
      });
      chips.forEach(function (c, i) {
        var active = i === cur;
        c.classList.remove("is-active");
        // restart CSS progress bar animation cleanly
        if (active) { void c.offsetWidth; c.classList.add("is-active"); }
        c.setAttribute("aria-selected", active ? "true" : "false");
      });
      dots.forEach(function (d, i) { d.classList.toggle("active", i === cur); });
    }

    function stopAuto() {
      if (timer) { clearInterval(timer); timer = null; }
      stage.classList.add("spot-paused");
    }
    function startAuto() {
      if (timer || document.hidden) return;
      stage.classList.remove("spot-paused");
      timer = setInterval(function () { goTo(cur + 1); }, INTERVAL);
    }
    function restartAuto() {
      stopAuto();
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(startAuto, RESUME);
    }
    function goTo(i) {
      cur = ((i % n) + n) % n;
      applyClasses();
      restartAuto();
    }

    // Clicking flanking 3D cards flips straight to them
    panels.forEach(function (p, i) {
      p.addEventListener("click", function () {
        if (p.classList.contains("is-prev") || p.classList.contains("is-next")) goTo(i);
      });
    });

    if (prevBtn) prevBtn.addEventListener("click", function () { goTo(cur - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { goTo(cur + 1); });
    chips.forEach(function (c, i) {
      c.addEventListener("click", function () { goTo(i); });
    });

    // Touch swipe support for mobile
    var startX = 0;
    stage.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 48) goTo(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });

    stage.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowRight") { ev.preventDefault(); goTo(cur + 1); }
      else if (ev.key === "ArrowLeft") { ev.preventDefault(); goTo(cur - 1); }
    });
    stage.addEventListener("pointerenter", function () { stopAuto(); if (resumeTimer) clearTimeout(resumeTimer); });
    stage.addEventListener("pointerleave", restartAuto);
    stage.addEventListener("focusin", function () { stopAuto(); if (resumeTimer) clearTimeout(resumeTimer); });
    stage.addEventListener("focusout", restartAuto);
    document.addEventListener("visibilitychange", function () { document.hidden ? stopAuto() : startAuto(); });

    applyClasses();
    startAuto();
  })();

  /* ---------- 14. Selected Work: Category Filter + 3D Pinned Film-Strip ---------- */
  (function () {
    var sec = document.getElementById("work");
    var pin = document.getElementById("workPin");
    var track = document.getElementById("workTrack");
    var progEl = document.getElementById("workProg");
    var countEl = document.getElementById("workCount");
    var filterBtns = Array.prototype.slice.call(document.querySelectorAll(".wf-btn"));
    if (!sec || !pin || !track) return;

    var cells = Array.prototype.slice.call(track.querySelectorAll(".cine-cell"));
    var view = pin.querySelector(".cine-viewport");
    var usePin = desktopCine && !reduceMotion;
    if (usePin) sec.classList.add("cine-on");

    var activeCells = cells.slice();
    var ticking = false;

    function recalcPinHeight() {
      if (!usePin) { pin.style.height = ""; return; }
      var maxX = Math.max(0, track.scrollWidth - view.clientWidth);
      var desired = Math.max(window.innerHeight * 1.15, window.innerHeight + maxX * 0.65);
      pin.style.height = maxX > 0 ? Math.round(desired) + "px" : "auto";
    }

    function updateGallery() {
      ticking = false;
      if (!usePin) return;
      var maxX = Math.max(0, track.scrollWidth - view.clientWidth);
      if (maxX <= 0) {
        track.style.transform = "translate3d(0,0,0)";
        if (progEl) progEl.style.width = "100%";
        if (countEl) countEl.textContent = "01 / " + String(activeCells.length).padStart(2, "0");
        activeCells.forEach(function (c) { c.style.transform = ""; });
        return;
      }
      var top = pin.getBoundingClientRect().top;
      var total = pin.offsetHeight - window.innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, -top / total)) : 0;
      track.style.transform = "translate3d(" + (-p * maxX).toFixed(1) + "px,0,0)";
      if (progEl) progEl.style.width = (p * 100).toFixed(1) + "%";
      var curIdx = Math.min(activeCells.length, Math.max(1, Math.round(p * (activeCells.length - 1)) + 1));
      if (countEl) {
        countEl.textContent = String(curIdx).padStart(2, "0") + " / " + String(activeCells.length).padStart(2, "0");
      }
      // Subtle 3D curved gallery perspective relative to viewport center
      var vc = window.innerWidth * 0.5;
      activeCells.forEach(function (cell) {
        var r = cell.getBoundingClientRect();
        if (r.right < -200 || r.left > window.innerWidth + 200) return;
        var cc = r.left + r.width * 0.5;
        var norm = (cc - vc) / Math.max(window.innerWidth * 0.55, 1);
        norm = Math.max(-1.4, Math.min(1.4, norm));
        var ry = -norm * 10;
        var sc = 1 - Math.abs(norm) * 0.05;
        cell.style.transform = "rotateY(" + ry.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";
      });
    }

    function req() {
      if (!ticking) { ticking = true; requestAnimationFrame(updateGallery); }
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var filter = btn.getAttribute("data-filter");
        filterBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        activeCells = [];
        cells.forEach(function (cell) {
          var show = filter === "all" || cell.getAttribute("data-cat") === filter;
          cell.classList.toggle("is-filtered-out", !show);
          if (show) {
            cell.classList.add("in");
            activeCells.push(cell);
          }
        });
        if (usePin) {
          track.style.transform = "translate3d(0,0,0)";
          setTimeout(function () {
            recalcPinHeight();
            // Scroll gently to start of Selected Work when filtering inside pin
            var y = sec.getBoundingClientRect().top + window.scrollY;
            if (Math.abs(window.scrollY - y) > 40 && window.scrollY > y) {
              window.scrollTo({ top: y, behavior: "smooth" });
            }
            updateGallery();
          }, 40);
        }
      });
    });

    if (usePin) {
      window.addEventListener("scroll", req, { passive: true });
      window.addEventListener("resize", function () { recalcPinHeight(); req(); });
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { recalcPinHeight(); updateGallery(); });
      }
      window.addEventListener("load", function () { recalcPinHeight(); updateGallery(); });
      recalcPinHeight();
      updateGallery();
    }
  })();

  /* ---------- 15. v4.1 Morphing Context-Aware Cursor Reticle ---------- */
  (function () {
    var ret = document.getElementById("cursorReticle");
    var lbl = document.getElementById("cursorLabel");
    if (!ret || !lbl || !finePointer || reduceMotion) return;

    var rx = -100, ry = -100, tx = rx, ty = ry, visible = false;
    function setState(el) {
      var playTarget = el && el.closest(".work-card, .erp-player, .video-frame");
      var webTarget = el && el.closest(".web-card");
      var blogTarget = el && el.closest(".blog-card");
      var softTarget = el && el.closest("a, button, summary, .spot-chip, .inq-chip");
      if (playTarget) {
        lbl.textContent = "PLAY";
        ret.classList.add("is-active");
        ret.classList.remove("is-dot");
      } else if (webTarget) {
        lbl.textContent = "EXPLORE";
        ret.classList.add("is-active");
        ret.classList.remove("is-dot");
      } else if (blogTarget) {
        lbl.textContent = "READ";
        ret.classList.add("is-active");
        ret.classList.remove("is-dot");
      } else if (softTarget) {
        ret.classList.remove("is-active");
        ret.classList.add("is-dot");
      } else {
        ret.classList.remove("is-active", "is-dot");
      }
    }

    document.addEventListener("pointermove", function (ev) {
      tx = ev.clientX;
      ty = ev.clientY;
      if (!visible) { ret.style.opacity = "1"; visible = true; }
      setState(ev.target);
    }, { passive: true });
    document.addEventListener("pointerleave", function () {
      ret.style.opacity = "0";
      visible = false;
    });
    (function loop() {
      rx += (tx - rx) * 0.18;
      ry += (ty - ry) * 0.18;
      ret.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0) translate(-50%,-50%)";
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------- 16. v4.1 Scroll-Linked Horizontal Drift on Tools Stack ---------- */
  (function () {
    if (reduceMotion) return;
    var strip = document.getElementById("stackStrip");
    if (!strip) return;
    var rows = Array.prototype.slice.call(strip.querySelectorAll(".stack-row"));
    if (!rows.length) return;
    var ticking = false;
    function updateDrift() {
      ticking = false;
      if (window.innerWidth <= 900) {
        rows.forEach(function (r) { r.style.transform = ""; });
        return;
      }
      var rect = strip.getBoundingClientRect();
      var vh = window.innerHeight;
      var norm = ((rect.top + rect.height * 0.5) - vh * 0.5) / Math.max(vh, 1);
      norm = Math.max(-1.2, Math.min(1.2, norm));
      rows.forEach(function (r) {
        var dir = parseFloat(r.getAttribute("data-drift")) || 1;
        var shift = norm * dir * 32;
        r.style.transform = "translate3d(" + shift.toFixed(1) + "px,0,0)";
      });
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateDrift); }
    }, { passive: true });
    window.addEventListener("resize", updateDrift);
    updateDrift();
  })();

  /* ---------- 17. v4.1 Interactive Multi-Select Project Inquiry Brief ---------- */
  (function () {
    var wrap = document.getElementById("inquiryBuilder");
    var send = document.getElementById("inqSend");
    var nameInput = document.getElementById("inqName");
    if (!wrap || !send) return;
    var chips = Array.prototype.slice.call(wrap.querySelectorAll(".inq-chip"));
    var selected = [];

    function refreshHref() {
      var who = nameInput && nameInput.value.trim() ? " (from " + nameInput.value.trim() + ")" : "";
      var services = selected.length ? selected.join(", ") : "a creative project";
      var msg = "Hi Adeel!" + who + " I'm interested in: " + services + ". Could we discuss timeline & pricing?";
      send.href = "https://wa.me/923318009893?text=" + encodeURIComponent(msg);
    }

    chips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", "false");
      chip.addEventListener("click", function () {
        var svc = chip.getAttribute("data-service");
        var on = chip.classList.toggle("is-selected");
        chip.setAttribute("aria-pressed", on ? "true" : "false");
        if (on && selected.indexOf(svc) === -1) selected.push(svc);
        else if (!on) selected = selected.filter(function (s) { return s !== svc; });
        refreshHref();
      });
    });
    if (nameInput) nameInput.addEventListener("input", refreshHref);
    refreshHref();
  })();
})();
