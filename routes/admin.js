'use strict';
const path = require('path');
const express = require('express');
const auth = require('../lib/auth');
const db = require('../lib/db');

const router = express.Router();
const VIEWS = path.join(__dirname, '..', 'views');

// Brute-force guard on login: 8 tries per IP per 15 minutes.
const tries = new Map();
function tooManyTries(ip) {
  const now = Date.now();
  const list = (tries.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  tries.set(ip, list);
  return list.length >= 8;
}

router.get(['/admin', '/admin/'], (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (auth.isAuthed(req)) return res.sendFile(path.join(VIEWS, 'dashboard.html'));
  return res.sendFile(path.join(VIEWS, 'login.html'));
});

router.get('/admin/status', (req, res) => {
  res.json({ loginEnabled: auth.loginEnabled(), authed: auth.isAuthed(req) });
});

router.post('/admin/login', (req, res) => {
  if (!auth.loginEnabled()) {
    return res.status(503).json({ error: 'Login is disabled until ADMIN_PASSWORD is set on the server.' });
  }
  if (tooManyTries(req.ip)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  const pw = (req.body && req.body.password) || '';
  if (!auth.checkPassword(pw)) {
    tries.get(req.ip).push(Date.now());
    return res.status(401).json({ error: 'Wrong password.' });
  }
  tries.delete(req.ip);
  auth.issueSession(res, req);
  res.json({ ok: true });
});

router.post('/admin/logout', (req, res) => {
  auth.clearSession(res);
  res.json({ ok: true });
});

router.get('/api/admin/leads', auth.requireAuthApi, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ leads: db.listLeads(), statuses: db.STATUSES });
});

router.patch('/api/admin/leads/:id', auth.requireAuthApi, (req, res) => {
  const id = Number(req.params.id);
  if (!db.getLead(id)) return res.status(404).json({ error: 'Not found' });
  const { status, notes } = req.body || {};
  if (status !== undefined && !db.STATUSES.includes(status)) return res.status(400).json({ error: 'Bad status' });
  const lead = db.updateLead(id, {
    status,
    notes: notes === undefined ? undefined : String(notes).slice(0, 4000)
  });
  res.json({ lead });
});

router.delete('/api/admin/leads/:id', auth.requireAuthApi, (req, res) => {
  const ok = db.deleteLead(Number(req.params.id));
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

router.get('/api/admin/leads.csv', auth.requireAuthApi, (req, res) => {
  const cols = ['id', 'created_at', 'status', 'emergency', 'name', 'company', 'phone', 'email', 'town', 'job_type', 'services', 'timeline', 'contact_pref', 'details', 'notes'];
  const q = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const csv = [cols.join(',')].concat(db.listLeads().map((l) => cols.map((c) => q(l[c])).join(','))).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="les-wilson-leads.csv"');
  res.send(csv);
});

module.exports = router;
