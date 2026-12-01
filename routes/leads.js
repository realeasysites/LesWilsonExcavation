'use strict';
const express = require('express');
const { createLead } = require('../lib/db');
const { notifyNewLead } = require('../lib/mailer');

const router = express.Router();

// Light in-memory rate limit: 5 submissions per IP per 10 minutes.
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

const clean = (v, max) => String(v == null ? '' : v).replace(/\s+$/g, '').slice(0, max).trim();

const ALLOWED_SERVICES = [
  'Sewer / water / storm drain',
  'Site work / new construction',
  'Septic system',
  'Foundation dig',
  'Driveway / parking lot / road',
  'Demolition',
  'Stumps / land clearing',
  'Pool / slab / sign base',
  'Test pits',
  'Loam & seed',
  'Snow plowing / sanding',
  'Something else'
];
const JOB_TYPES = ['Homeowner', 'Contractor / builder', 'Commercial', 'Town / municipal'];

router.post('/api/leads', async (req, res) => {
  const b = req.body || {};
  // Honeypot: real people never fill this.
  if (b.company_site) return res.json({ ok: true });

  if (rateLimited(req.ip)) {
    return res.status(429).json({ error: 'Too many requests. Please call 207-854-4583.' });
  }

  const name = clean(b.name, 120);
  const phone = clean(b.phone, 40);
  const email = clean(b.email, 160);
  const errors = {};
  if (name.length < 2) errors.name = 'Please add your name.';
  if (phone.replace(/\D/g, '').length < 10) errors.phone = 'Please add a phone number we can reach you at.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'That email looks off.';
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Check the highlighted fields.', fields: errors });

  let services = Array.isArray(b.services) ? b.services : b.services ? [b.services] : [];
  services = services.map(String).filter((s) => ALLOWED_SERVICES.includes(s));
  const jobType = JOB_TYPES.includes(String(b.job_type)) ? String(b.job_type) : '';
  const emergency = b.emergency === true || b.emergency === 'yes' || b.emergency === 'on' ? 1 : 0;

  const lead = {
    name,
    company: clean(b.company, 120),
    phone,
    email,
    town: clean(b.town, 160),
    job_type: jobType,
    services: services.join(', '),
    timeline: emergency ? 'EMERGENCY' : clean(b.timeline, 60),
    details: clean(b.details, 3000),
    contact_pref: clean(b.contact_pref, 20),
    emergency,
    source: clean(b.source || 'website', 40),
    ip: req.ip
  };

  const id = createLead(lead);
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  notifyNewLead(lead, baseUrl).catch(() => {});
  res.json({ ok: true, id, emergency: Boolean(emergency) });
});

module.exports = router;
