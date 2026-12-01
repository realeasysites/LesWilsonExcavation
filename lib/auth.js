'use strict';
const crypto = require('crypto');

// Password-only admin login. No username. No default password:
// until ADMIN_PASSWORD is set, login is disabled.
const COOKIE = 'lws_admin';
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

function secret() {
  return process.env.SESSION_SECRET || `lws::${process.env.ADMIN_PASSWORD || ''}`;
}

function sign(value) {
  return crypto.createHmac('sha256', secret()).update(value).digest('hex');
}

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) {
    crypto.timingSafeEqual(ab, ab); // keep timing flat
    return false;
  }
  return crypto.timingSafeEqual(ab, bb);
}

function loginEnabled() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

function checkPassword(pw) {
  if (!loginEnabled()) return false;
  return safeEqual(pw || '', process.env.ADMIN_PASSWORD);
}

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function issueSession(res, req) {
  const expires = Date.now() + MAX_AGE_MS;
  const payload = `admin.${expires}`;
  const token = `${payload}.${sign(payload)}`;
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    maxAge: MAX_AGE_MS,
    path: '/'
  });
}

function clearSession(res) {
  res.clearCookie(COOKIE, { path: '/' });
}

function isAuthed(req) {
  if (!loginEnabled()) return false;
  const token = parseCookies(req)[COOKIE];
  if (!token) return false;
  const lastDot = token.lastIndexOf('.');
  const payload = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  if (!safeEqual(sig, sign(payload))) return false;
  const expires = Number(payload.split('.')[1]);
  return Number.isFinite(expires) && expires > Date.now();
}

function requireAuthApi(req, res, next) {
  if (isAuthed(req)) return next();
  return res.status(401).json({ error: 'Not signed in' });
}

module.exports = { loginEnabled, checkPassword, issueSession, clearSession, isAuthed, requireAuthApi };
