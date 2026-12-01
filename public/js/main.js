(function () {
  'use strict';

  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* Mobile menu */
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  var hdr = document.querySelector('.hdr');
  function setMenu(open) {
    if (open) nav.style.top = Math.max(0, hdr.getBoundingClientRect().bottom) + 'px';
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false); });

  /* Reveal on scroll */
  var revealEls = document.querySelectorAll('.lane, .ticket, .sec-head, .story__img, .story__body, .rev, .big-quote, .area__map, .sos__body');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { el.classList.add('rv'); io.observe(el); });
  }

  /* Fleet track: drag to scroll on desktop */
  var track = document.querySelector('.fleet__track');
  if (track) {
    var down = false, startX = 0, startLeft = 0, moved = false;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
      track.classList.add('is-drag');
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      track.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', function () { down = false; track.classList.remove('is-drag'); });
    track.addEventListener('click', function (e) { if (moved) e.preventDefault(); }, true);
  }

  /* Gallery filter */
  var grid = document.getElementById('grid');
  var links = Array.prototype.slice.call(grid.querySelectorAll('a'));
  document.querySelector('.filters').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-f]');
    if (!b) return;
    this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
    var f = b.dataset.f;
    links.forEach(function (a) { a.classList.toggle('is-hidden', f !== 'all' && a.dataset.c !== f); });
  });

  /* Lightbox */
  var lb = document.getElementById('lb');
  var lbImg = lb.querySelector('img');
  var idx = 0, lastFocus = null;
  function visible() { return links.filter(function (a) { return !a.classList.contains('is-hidden'); }); }
  function show(i) {
    var list = visible();
    idx = (i + list.length) % list.length;
    lbImg.src = list[idx].getAttribute('href');
    lbImg.alt = list[idx].querySelector('img').alt;
  }
  function openLb(a) {
    lastFocus = a;
    show(visible().indexOf(a));
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    lb.querySelector('.lb__x').focus();
  }
  function closeLb() {
    lb.hidden = true;
    lbImg.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  grid.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    openLb(a);
  });
  lb.addEventListener('click', function (e) {
    if (e.target.closest('.lb__prev')) return show(idx - 1);
    if (e.target.closest('.lb__next')) return show(idx + 1);
    if (e.target === lb || e.target.closest('.lb__x')) closeLb();
  });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    tx = null;
  });

  /* Quote form */
  var form = document.getElementById('qform');
  var msg = document.getElementById('qmsg');
  var sosBox = document.getElementById('emergency-box');
  var sosNote = document.getElementById('sos-note');
  var timelineField = document.getElementById('timeline-field');
  var btn = document.getElementById('qsubmit');

  sosBox.addEventListener('change', function () {
    var on = sosBox.checked;
    form.classList.toggle('is-sos', on);
    sosNote.hidden = !on;
    timelineField.hidden = on;
    btn.textContent = on ? 'Send emergency request' : 'Send my quote request';
    btn.classList.toggle('btn--hot', on);
    btn.classList.toggle('btn--teal', !on);
    if (on) {
      var util = form.querySelector('input[name="services"][value="Sewer / water / storm drain"]');
      if (util) util.checked = true;
    }
  });

  function clearErrors() {
    form.querySelectorAll('.has-err').forEach(function (f) { f.classList.remove('has-err'); });
    form.querySelectorAll('.err').forEach(function (n) { n.remove(); });
  }
  function fieldError(name, text) {
    var input = form.querySelector('[name="' + name + '"]');
    if (!input) return;
    var f = input.closest('.field');
    f.classList.add('has-err');
    var p = document.createElement('p');
    p.className = 'err';
    p.textContent = text;
    f.appendChild(p);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearErrors();
    msg.className = 'qform__msg';
    msg.textContent = '';

    var fd = new FormData(form);
    var data = {
      name: fd.get('name'),
      company: fd.get('company'),
      phone: fd.get('phone'),
      email: fd.get('email'),
      town: fd.get('town'),
      job_type: fd.get('job_type') || '',
      services: fd.getAll('services'),
      timeline: fd.get('timeline'),
      contact_pref: fd.get('contact_pref'),
      details: fd.get('details'),
      emergency: sosBox.checked,
      company_site: fd.get('company_site')
    };

    var bad = false;
    if (!data.name || data.name.trim().length < 2) { fieldError('name', 'Please add your name.'); bad = true; }
    if (!data.phone || data.phone.replace(/\D/g, '').length < 10) { fieldError('phone', 'Please add a phone number we can reach you at.'); bad = true; }
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { fieldError('email', 'That email looks off.'); bad = true; }
    if (bad) {
      msg.className = 'qform__msg bad';
      msg.textContent = 'Check the highlighted fields.';
      var first = form.querySelector('.has-err input');
      if (first) first.focus();
      return;
    }

    btn.disabled = true;
    var label = btn.textContent;
    btn.textContent = 'Sending...';

    fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) {
          if (res.j.fields) Object.keys(res.j.fields).forEach(function (k) { fieldError(k, res.j.fields[k]); });
          throw new Error(res.j.error || 'Something went wrong.');
        }
        var first = (data.name || '').trim().split(' ')[0];
        var done = document.createElement('div');
        done.className = 'done';
        done.innerHTML = '<div class="check">&#10003;</div><h3>Got it, ' + first.replace(/[<>&"]/g, '') + '.</h3>' +
          (data.emergency
            ? '<p>Your emergency request is flagged. If water or sewage is backing up right now, please also call <a href="tel:+12078544583"><b>207-854-4583</b></a>.</p>'
            : '<p>We\'ll reach out soon, usually the same business day. Need us sooner? Call <a href="tel:+12078544583"><b>207-854-4583</b></a>.</p>');
        form.appendChild(done);
        form.classList.add('is-done');
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      })
      .catch(function (err) {
        msg.className = 'qform__msg bad';
        msg.textContent = err.message + ' You can also call 207-854-4583.';
        btn.disabled = false;
        btn.textContent = label;
      });
  });
})();
