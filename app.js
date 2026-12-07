/* Tech Sakha — Atlas-style interactions (vanilla JS, no build step) */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Preloader ---------- */
  var preloader = document.getElementById('preloader');
  function hidePreloader() {
    if (preloader) preloader.classList.add('done');
  }
  window.addEventListener('load', function () { setTimeout(hidePreloader, 500); });
  setTimeout(hidePreloader, 2500); // safety net

  /* ---------- Scroll progress bar ---------- */
  var progress = document.getElementById('scroll-progress');
  function onScrollProgress() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
    if (progress) progress.style.width = pct + '%';
    drawProcessPath();
  }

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

  /* ---------- Active pill nav ---------- */
  var pillLinks = document.querySelectorAll('.pill-link');
  var navSections = ['top', 'work', 'services', 'about', 'book'].map(function (id) {
    return document.getElementById(id);
  }).filter(Boolean);
  var navObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var id = entry.target.id;
      pillLinks.forEach(function (link) {
        link.classList.toggle('active', link.getAttribute('href') === '#' + id);
      });
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  navSections.forEach(function (s) { navObserver.observe(s); });

  /* ---------- Hero typewriter rotating word ---------- */
  var rotWord = document.getElementById('rot-word');
  var words = ['Phone Se.', 'Claude Se.', 'Free Me.'];
  if (rotWord) {
    if (reduceMotion) {
      rotWord.textContent = words[0];
    } else {
      var wordIndex = 0, charIndex = words[0].length, deleting = false;
      (function tick() {
        var current = words[wordIndex];
        if (deleting) {
          charIndex -= 1;
          rotWord.textContent = current.slice(0, charIndex);
          if (charIndex === 0) {
            deleting = false;
            wordIndex = (wordIndex + 1) % words.length;
            current = words[wordIndex];
            rotWord.classList.remove('swap');
            void rotWord.offsetWidth; // restart pop animation
            rotWord.classList.add('swap');
            setTimeout(tick, 350);
            return;
          }
          setTimeout(tick, 45);
        } else {
          charIndex += 1;
          rotWord.textContent = current.slice(0, charIndex);
          if (charIndex === current.length) {
            deleting = true;
            setTimeout(tick, 2400);
            return;
          }
          setTimeout(tick, 75);
        }
      })();
    }
  }

  /* ---------- Scroll reveals ---------- */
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

  /* ---------- Process SVG path draw on scroll ---------- */
  var processPath = document.getElementById('process-path');
  var processTrack = document.getElementById('process-track');
  var pathLength = 0;
  if (processPath) {
    try {
      pathLength = processPath.getTotalLength();
      processPath.style.strokeDasharray = pathLength;
      processPath.style.strokeDashoffset = pathLength;
    } catch (e) { pathLength = 0; }
  }
  function drawProcessPath() {
    if (!processPath || !processTrack || !pathLength) return;
    var rect = processTrack.getBoundingClientRect();
    var vh = window.innerHeight;
    // progress: 0 when track top hits 80% of viewport, 1 when track bottom passes 40%
    var start = vh * 0.85;
    var end = vh * 0.35;
    var total = (rect.top - rect.bottom) * -1 + (start - end);
    var done = start - rect.top;
    var p = Math.max(0, Math.min(1, done / (rect.height + start - end)));
    if (reduceMotion) p = 1;
    processPath.style.strokeDashoffset = pathLength * (1 - p);
  }

  window.addEventListener('scroll', onScrollProgress, { passive: true });
  window.addEventListener('resize', onScrollProgress);
  onScrollProgress();

  /* ---------- Testimonial tabs ---------- */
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
      if (quoteEl) {
        quoteEl.textContent = tab.getAttribute('data-quote') || '';
        quoteEl.classList.remove('swap');
        void quoteEl.offsetWidth;
        quoteEl.classList.add('swap');
      }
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

  /* ---------- FAQ single-open accordion ---------- */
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

  /* ---------- Services "View" cursor + preview card (desktop, fine pointer only) ---------- */
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var viewCursor = document.getElementById('view-cursor');
  var svcList = document.getElementById('svc-list');
  if (finePointer && viewCursor && svcList && !reduceMotion) {
    var activePreview = null;
    svcList.querySelectorAll('.svc-row').forEach(function (row) {
      row.addEventListener('mouseenter', function () {
        viewCursor.classList.add('show');
        var text = row.getAttribute('data-preview');
        if (text) {
          activePreview = document.createElement('div');
          activePreview.className = 'svc-preview';
          var label = document.createElement('b');
          label.textContent = 'Preview';
          activePreview.appendChild(label);
          activePreview.appendChild(document.createTextNode(text));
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
