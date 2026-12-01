(function () {
  'use strict';
  var LABELS = { new: 'New', contacted: 'Contacted', quoted: 'Quoted', scheduled: 'Scheduled', won: 'Won', lost: 'Lost' };
  var leads = [];
  var statuses = Object.keys(LABELS);
  var tab = 'open';
  var q = '';

  var listEl = document.getElementById('list');
  var emptyEl = document.getElementById('empty');
  var statsEl = document.getElementById('stats');
  var tabsEl = document.getElementById('tabs');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function api(url, opts) {
    return fetch(url, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts || {})).then(function (r) {
      if (r.status === 401) { window.location.reload(); throw new Error('Signed out'); }
      return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Request failed'); return j; });
    });
  }
  function when(iso) {
    var d = new Date(iso.replace(' ', 'T') + 'Z');
    if (isNaN(d)) return iso;
    var diff = (Date.now() - d) / 1000;
    var rel = diff < 3600 ? Math.max(1, Math.round(diff / 60)) + ' min ago'
      : diff < 86400 ? Math.round(diff / 3600) + ' hr ago'
      : Math.round(diff / 86400) + ' days ago';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ', ' +
      d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) + ' (' + rel + ')';
  }
  function telHref(p) { return 'tel:' + String(p).replace(/[^\d+]/g, ''); }
  function smsHref(p) { return 'sms:' + String(p).replace(/[^\d+]/g, ''); }

  function matches(l) {
    if (tab === 'open' && (l.status === 'won' || l.status === 'lost')) return false;
    if (tab !== 'open' && tab !== 'all' && l.status !== tab) return false;
    if (!q) return true;
    return [l.name, l.company, l.phone, l.email, l.town, l.job_type, l.services, l.details, l.notes].join(' ').toLowerCase().indexOf(q) > -1;
  }

  function renderStats() {
    var count = function (s) { return leads.filter(function (l) { return l.status === s; }).length; };
    var week = leads.filter(function (l) { return Date.now() - new Date(l.created_at.replace(' ', 'T') + 'Z') < 7 * 864e5; }).length;
    var hot = leads.filter(function (l) { return l.emergency && l.status === 'new'; }).length;
    statsEl.innerHTML = [
      ['New', count('new')], ['This week', week], ['Quoted', count('quoted')], ['Scheduled', count('scheduled')], ['Won', count('won')], ['All time', leads.length]
    ].map(function (s) { return '<div class="stat"><b>' + s[1] + '</b><span>' + s[0] + '</span></div>'; }).join('') +
      (hot ? '<div class="stat hot"><b>' + hot + '</b><span>Emergency, new</span></div>' : '');
  }

  function renderTabs() {
    var tabs = [['open', 'Open']].concat(statuses.map(function (s) { return [s, LABELS[s]]; })).concat([['all', 'All']]);
    tabsEl.innerHTML = tabs.map(function (t) {
      var n = leads.filter(function (l) {
        if (t[0] === 'all') return true;
        if (t[0] === 'open') return l.status !== 'won' && l.status !== 'lost';
        return l.status === t[0];
      }).length;
      return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + ' <i>' + n + '</i></button>';
    }).join('');
  }

  function card(l) {
    var opts = statuses.map(function (s) { return '<option value="' + s + '"' + (s === l.status ? ' selected' : '') + '>' + LABELS[s] + '</option>'; }).join('');
    var chips = (l.services || '').split(',').filter(Boolean).map(function (s) { return '<span class="tag">' + esc(s.trim()) + '</span>'; }).join('');
    return '<article class="lead st-' + l.status + (l.emergency ? ' is-emergency' : '') + '" data-id="' + l.id + '">' +
      '<div class="lead__head">' +
        '<div><h2>' + (l.emergency ? '<span class="badge-hot">Emergency</span>' : '') + esc(l.name) + (l.company ? ' <small>(' + esc(l.company) + ')</small>' : '') + '</h2><p class="lead__when">' + esc(when(l.created_at)) + (l.town ? ' &middot; ' + esc(l.town) : '') + (l.job_type ? ' &middot; ' + esc(l.job_type) : '') + '</p></div>' +
        '<select class="status" aria-label="Status">' + opts + '</select>' +
      '</div>' +
      '<div class="lead__contact">' +
        '<a class="btn-call" href="' + telHref(l.phone) + '">Call ' + esc(l.phone) + '</a>' +
        '<a class="btn-sm" href="' + smsHref(l.phone) + '">Text</a>' +
        (l.email ? '<a class="btn-sm" href="mailto:' + esc(l.email) + '">' + esc(l.email) + '</a>' : '') +
        (l.contact_pref ? '<span class="pref">Prefers: ' + esc(l.contact_pref) + '</span>' : '') +
      '</div>' +
      (chips ? '<div class="tags">' + chips + '</div>' : '') +
      (l.timeline ? '<p class="meta"><b>Timeline:</b> ' + esc(l.timeline) + '</p>' : '') +
      (l.details ? '<p class="details">' + esc(l.details) + '</p>' : '') +
      '<label class="notes"><span>Private notes</span><textarea rows="2" placeholder="Walked the site Tues, quoted $...">' + esc(l.notes) + '</textarea></label>' +
      '<div class="lead__foot"><span class="saved" aria-live="polite"></span><button class="del">Delete</button></div>' +
    '</article>';
  }

  function render() {
    renderStats();
    renderTabs();
    var shown = leads.filter(matches);
    listEl.innerHTML = shown.map(card).join('');
    emptyEl.hidden = shown.length > 0;
  }

  function load() {
    return api('/api/admin/leads').then(function (j) { leads = j.leads; statuses = j.statuses; render(); });
  }

  tabsEl.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-tab]');
    if (!b) return;
    tab = b.dataset.tab;
    render();
  });
  document.getElementById('search').addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); render(); });

  listEl.addEventListener('change', function (e) {
    if (!e.target.classList.contains('status')) return;
    var art = e.target.closest('.lead');
    var id = Number(art.dataset.id);
    api('/api/admin/leads/' + id, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }).then(function (j) {
      leads = leads.map(function (l) { return l.id === id ? j.lead : l; });
      render();
    }).catch(function (err) { alert(err.message); });
  });

  var noteTimers = {};
  listEl.addEventListener('input', function (e) {
    if (e.target.tagName !== 'TEXTAREA') return;
    var art = e.target.closest('.lead');
    var id = Number(art.dataset.id);
    var val = e.target.value;
    var saved = art.querySelector('.saved');
    saved.textContent = 'Saving...';
    clearTimeout(noteTimers[id]);
    noteTimers[id] = setTimeout(function () {
      api('/api/admin/leads/' + id, { method: 'PATCH', body: JSON.stringify({ notes: val }) }).then(function (j) {
        leads = leads.map(function (l) { return l.id === id ? j.lead : l; });
        saved.textContent = 'Notes saved';
      }).catch(function () { saved.textContent = 'Could not save notes'; });
    }, 600);
  });

  listEl.addEventListener('click', function (e) {
    if (!e.target.classList.contains('del')) return;
    var art = e.target.closest('.lead');
    var id = Number(art.dataset.id);
    var lead = leads.filter(function (l) { return l.id === id; })[0];
    if (!window.confirm('Delete the request from ' + (lead ? lead.name : 'this lead') + '? This cannot be undone.')) return;
    api('/api/admin/leads/' + id, { method: 'DELETE' }).then(function () {
      leads = leads.filter(function (l) { return l.id !== id; });
      render();
    }).catch(function (err) { alert(err.message); });
  });

  document.getElementById('logout').addEventListener('click', function () {
    fetch('/admin/logout', { method: 'POST' }).then(function () { window.location.href = '/admin'; });
  });

  load();
  setInterval(function () { if (!document.hidden && !document.activeElement.matches('textarea')) load(); }, 60000);
})();
