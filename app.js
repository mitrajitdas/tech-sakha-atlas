/* Tech Sakha — Atlas-style interactions V2 (vanilla JS, no build step) */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var vh = function () { return window.innerHeight; };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- Preloader (logo only, ~1-3s) ---------- */
  var preloader = document.getElementById('preloader');
  function hidePreloader() {
    if (preloader) preloader.classList.add('done');
  }
  window.addEventListener('load', function () { setTimeout(hidePreloader, 500); });
  setTimeout(hidePreloader, 2500); // safety net

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.getElementById('menu-btn');
  var mobileNav = document.getElementById('mobile-nav');
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () {
      var open = mobileNav.classList.toggle('open');
      menuBtn.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mobileNav.classList.remove('open');
        menuBtn.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Typewriter factory (delete/retype, blinking caret) ---------- */
  function makeTypewriter(el, words, opts) {
    if (!el || !words || !words.length) return;
    var hold = (opts && opts.hold) || 2400;          // hold after each word
    var holdLast = (opts && opts.holdLast) || hold;  // hold after the FINAL word
    if (reduceMotion) { el.textContent = words[0]; return; }
    var wordIndex = 0, charIndex = words[0].length, deleting = true;
    var started = false;
    function tick() {
      var current = words[wordIndex];
      if (deleting) {
        charIndex -= 1;
        el.textContent = current.slice(0, charIndex);
        if (charIndex === 0) {
          deleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          current = words[wordIndex];
          el.classList.remove('swap');
          void el.offsetWidth; // restart pop animation
          el.classList.add('swap');
          setTimeout(tick, 350);
          return;
        }
        setTimeout(tick, 45);
      } else {
        charIndex += 1;
        el.textContent = current.slice(0, charIndex);
        if (charIndex === current.length) {
          deleting = true;
          var isLast = wordIndex === words.length - 1;
          setTimeout(tick, isLast ? holdLast : hold);
          return;
        }
        setTimeout(tick, 75);
      }
    }
    function start() {
      if (started) return;
      started = true;
      tick();
    }
    if (opts && opts.startOnVisible) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { start(); io.disconnect(); }
        });
      }, { threshold: 0.4 });
      io.observe(el);
    } else {
      start();
    }
  }

  // Hero: cycle words, then HOLD the final word ~30s before restarting
  makeTypewriter(document.getElementById('rot-word'),
    ['Phone Se.', 'Claude Se.', 'Free Me.'],
    { hold: 2400, holdLast: 30000 });
  // About heading: cycles when scrolled into view
  makeTypewriter(document.getElementById('rot-about'),
    ['Mitrajit Das', 'a mentor', 'the founder of Tech Sakha'],
    { hold: 2400, startOnVisible: true });
  // Final CTA heading: cycles when scrolled into view
  makeTypewriter(document.getElementById('rot-cta'),
    ['banao.', 'launch karo.'],
    { hold: 2400, startOnVisible: true });

  /* ---------- Marquees: rAF-driven, exact px/s, seamless wrap ----------
     Tracks repeat one pattern several times (hero/bottom: 4 items x 3
     copies; brands: 7 phrases x 2 copies), so the wrap distance is the
     width of ONE copy, not half the track. CSS keyframe animations were
     removed for these tracks: rAF sets translateX directly, so speed and
     direction are exact. dir +1 = right, -1 = left. */
  function driveMarquee(track, pxPerSec, dir, copies) {
    if (!track || reduceMotion) return;
    track.style.animation = 'none';
    var unit = 0, start = null;
    function measure() { unit = track.scrollWidth / copies; }
    measure();
    window.addEventListener('resize', measure);
    function frame(now) {
      if (start === null) start = now;
      if (!unit) measure();
      var t = (now - start) / 1000;
      var off = (t * pxPerSec) % unit;
      var x = dir > 0 ? -unit + off : -off;
      track.style.transform = 'translateX(' + x + 'px)';
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  driveMarquee(document.getElementById('hero-strip-track'), 110, 1, 3); // rightward
  driveMarquee(document.getElementById('marquee-track'), 50, -1, 2);     // leftward
  driveMarquee(document.getElementById('bottom-track'), 108, -1, 3);     // leftward

  /* ---------- Scroll reveals (complete <1s) ---------- */
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(function (el) { revealObserver.observe(el); });

  /* ---------- Count-up stats ---------- */
  function formatCount(value, format) {
    if (format === 'k') return (value / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return value.toLocaleString('en-IN');
  }
  var countObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      countObserver.unobserve(el);
      var target = parseInt(el.getAttribute('data-countup'), 10);
      var format = el.getAttribute('data-format') || 'inr';
      if (reduceMotion) { el.textContent = formatCount(target, format); return; }
      var start = null, duration = 1600;
      (function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = formatCount(Math.round(target * eased), format);
        if (p < 1) requestAnimationFrame(step);
      })(performance.now());
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-countup]').forEach(function (el) { countObserver.observe(el); });

  /* ---------- Process SVG path draw on scroll (desktop snake + mobile line) ---------- */
  var processTrack = document.getElementById('process-track');
  var desktopPath = document.getElementById('process-path');
  var mobilePath = document.getElementById('process-path-mobile');
  var tip = document.getElementById('process-tip');
  var tipGlow = document.getElementById('process-tip-glow');
  var tipMobile = document.getElementById('process-tip-mobile');
  var isMobileProcess = function () { return window.innerWidth <= 1020; };
  var pathLen = { desktop: 0, mobile: 0 };
  function measurePaths() {
    [ ['desktop', desktopPath], ['mobile', mobilePath] ].forEach(function (pair) {
      try {
        var len = pair[1].getTotalLength();
        pathLen[pair[0]] = len;
        pair[1].style.strokeDasharray = len;
        pair[1].style.strokeDashoffset = len;
      } catch (e) { pathLen[pair[0]] = 0; }
    });
    drawProcessPath();
  }
  function drawProcessPath() {
    if (!processTrack) return;
    var rect = processTrack.getBoundingClientRect();
    var H = vh();
    // ~3% drawn at section entry (top at 85% vh), ~100% when bottom passes 35% vh
    var ratio = (H * 0.85 - rect.top) / (rect.height + H * 0.5);
    var p = 0.03 + 0.97 * clamp(ratio, 0, 1);
    if (reduceMotion) p = 1;
    var key = isMobileProcess() ? 'mobile' : 'desktop';
    var path = key === 'mobile' ? mobilePath : desktopPath;
    var len = pathLen[key];
    if (!path || !len) return;
    path.style.strokeDashoffset = len * (1 - p);
    // glowing tip follows the draw head
    try {
      var pt = path.getPointAtLength(len * p);
      if (key === 'desktop') {
        if (tip) { tip.setAttribute('cx', pt.x); tip.setAttribute('cy', pt.y); }
        if (tipGlow) { tipGlow.setAttribute('cx', pt.x); tipGlow.setAttribute('cy', pt.y); }
      } else if (tipMobile) {
        tipMobile.setAttribute('cx', pt.x);
        tipMobile.setAttribute('cy', pt.y);
      }
    } catch (e) { /* getPointAtLength unavailable */ }
  }

  /* ---------- Tools row: scroll-linked offset (no auto-move) ---------- */
  var toolsWrap = document.getElementById('tools-marquee');
  var toolsTrack = document.getElementById('tools-track');
  function drawToolsRow() {
    if (!toolsWrap || !toolsTrack || reduceMotion) return;
    var rect = toolsWrap.getBoundingClientRect();
    var H = vh();
    var p = clamp((H - rect.top) / (rect.height + H), 0, 1);
    var half = toolsTrack.scrollWidth / 2;
    toolsTrack.style.transform = 'translateX(' + (-p * half) + 'px)';
  }

  /* ---------- After-launch intro: word-by-word colour reveal ---------- */
  var afterIntro = document.getElementById('after-intro');
  var afterWords = [];
  if (afterIntro) {
    var raw = afterIntro.textContent.trim().split(/\s+/);
    var keyWords = ['saath', 'rehte', 'hain,'];
    afterIntro.textContent = '';
    raw.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'w' + (keyWords.indexOf(w) !== -1 ? ' w-key' : '');
      s.textContent = w;
      afterIntro.appendChild(s);
      if (i < raw.length - 1) afterIntro.appendChild(document.createTextNode(' '));
      afterWords.push(s);
    });
  }
  function drawWordReveal() {
    if (!afterIntro || !afterWords.length || reduceMotion) return;
    var rect = afterIntro.getBoundingClientRect();
    var H = vh();
    var p = clamp((H * 0.9 - rect.top) / (rect.height + H * 0.4), 0, 1);
    var lit = Math.floor(p * afterWords.length);
    afterWords.forEach(function (s, i) { s.classList.toggle('lit', i < lit); });
  }

  /* ---------- Scroll progress bar + all scroll-linked draws ---------- */
  var progress = document.getElementById('scroll-progress');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
      if (progress) progress.style.width = pct + '%';
      drawProcessPath();
      drawToolsRow();
      drawWordReveal();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    measurePaths();
    onScroll();
  });
  measurePaths();
  onScroll();

  /* ---------- Bottom strip: cylindrical perspective warp at the edges ---------- */
  var bottomStrip = document.getElementById('bottom-strip');
  var bottomCards = bottomStrip ? bottomStrip.querySelectorAll('.bottom-card') : [];
  function warpBottomStrip() {
    if (!bottomStrip || !bottomCards.length || reduceMotion) return;
    var rect = bottomStrip.getBoundingClientRect();
    var H = vh();
    if (rect.bottom < 0 || rect.top > H) { requestAnimationFrame(warpBottomStrip); return; }
    var cx = rect.left + rect.width / 2;
    bottomCards.forEach(function (card) {
      var r = card.getBoundingClientRect();
      var cardCx = r.left + r.width / 2;
      var off = (cardCx - cx) / (rect.width / 2); // -1..1 across the strip
      var rotY = clamp(off * 26, -22, 22);
      var scale = 1 - Math.min(Math.abs(off), 1) * 0.08;
      card.style.transform = 'perspective(1200px) rotateY(' + rotY.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
    });
    requestAnimationFrame(warpBottomStrip);
  }
  if (bottomCards.length) requestAnimationFrame(warpBottomStrip);

  /* ---------- Testimonial tabs (INSTANT swap, no fade) ---------- */
  var quoteEl = document.getElementById('testi-quote');
  var whoEl = document.getElementById('testi-who');
  var tabs = document.querySelectorAll('.testi-tab');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      if (quoteEl) quoteEl.textContent = tab.getAttribute('data-quote') || '';
      if (whoEl) {
        var name = tab.getAttribute('data-name') || '';
        var role = tab.getAttribute('data-role') || '';
        var rating = tab.getAttribute('data-rating') || '';
        whoEl.innerHTML = '';
        var b = document.createElement('b');
        b.textContent = name;
        whoEl.appendChild(b);
        whoEl.appendChild(document.createTextNode(' · ' + role + ' · '));
        var s = document.createElement('span');
        s.className = 'stars';
        s.textContent = rating;
        whoEl.appendChild(s);
      }
    });
  });

  /* ---------- FAQ exclusive accordion (open item click closes it) ---------- */
  var faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(function (item) {
    var btn = item.querySelector('.faq-q');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var wasOpen = item.classList.contains('open');
      faqItems.forEach(function (other) {
        other.classList.remove('open');
        var b = other.querySelector('.faq-q');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------- Services hover: View bubble + black preview card (desktop only) ---------- */
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var viewCursor = document.getElementById('view-cursor');
  var svcList = document.getElementById('svc-list');
  var previewGradients = ['t1', 't2', 't3', 't4'];
  if (finePointer && viewCursor && svcList && !reduceMotion) {
    var activePreview = null;
    svcList.querySelectorAll('.svc-row').forEach(function (row, idx) {
      row.addEventListener('mouseenter', function () {
        viewCursor.classList.add('show');
        var text = row.getAttribute('data-preview');
        if (text) {
          activePreview = document.createElement('div');
          activePreview.className = 'svc-preview';
          var visual = document.createElement('div');
          visual.className = 'svc-preview-visual ' + previewGradients[idx % previewGradients.length];
          visual.textContent = '▶';
          activePreview.appendChild(visual);
          var p = document.createElement('p');
          p.textContent = text;
          activePreview.appendChild(p);
          row.appendChild(activePreview);
        }
      });
      row.addEventListener('mouseleave', function () {
        viewCursor.classList.remove('show');
        if (activePreview) { activePreview.remove(); activePreview = null; }
      });
    });
    document.addEventListener('mousemove', function (e) {
      viewCursor.style.left = e.clientX + 'px';
      viewCursor.style.top = e.clientY + 'px';
    });
  }

  /* ---------- Booking: slot chips + WhatsApp submit ---------- */
  var selectedSlot = null;
  var slotChips = document.querySelectorAll('.slot-chip');
  slotChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      slotChips.forEach(function (c) { c.classList.remove('selected'); });
      chip.classList.add('selected');
      selectedSlot = chip.getAttribute('data-slot');
    });
  });
  var form = document.getElementById('booking-form');
  var errorEl = document.getElementById('book-error');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (document.getElementById('book-name').value || '').trim();
      var phone = (document.getElementById('book-phone').value || '').replace(/\D/g, '');
      var note = (document.getElementById('book-note').value || '').trim();
      var msg = '';
      if (!selectedSlot) msg = 'Pehle ek time slot chuno — 11 AM, 1 PM, 4 PM, 6 PM ya 8 PM.';
      else if (name.length < 2) msg = 'Apna naam likho.';
      else if (phone.length !== 10) msg = 'Sahi 10-digit WhatsApp number daalo.';
      if (errorEl) {
        if (msg) { errorEl.textContent = msg; errorEl.hidden = false; return; }
        errorEl.hidden = true;
      }
      var text = 'Hi Tech Sakha! Mujhe 1-on-1 Session (₹1,999+ wala) book karna hai.\n' +
        'Naam: ' + name + '\n' +
        'WhatsApp: ' + phone + '\n' +
        'Slot: ' + selectedSlot + '\n' +
        (note ? 'Note: ' + note : '');
      window.open('https://wa.me/918457999887?text=' + encodeURIComponent(text), '_blank');
    });
  }
})();
