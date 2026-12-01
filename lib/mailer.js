'use strict';
const nodemailer = require('nodemailer');

// Optional email alert for new quote / emergency requests.
// Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and NOTIFY_EMAIL in Render.
// For Gmail: SMTP_HOST=smtp.gmail.com, SMTP_PORT=465, SMTP_USER=<gmail>, SMTP_PASS=<app password>.
let transporter = null;
function getTransport() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  const port = Number(SMTP_PORT || 465);
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  return transporter;
}

const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function notifyNewLead(lead, baseUrl) {
  const to = process.env.NOTIFY_EMAIL;
  const t = getTransport();
  if (!to || !t) {
    console.log('[lead] new request (email alerts not configured):', lead.emergency ? 'EMERGENCY' : '', lead.name, lead.phone);
    return false;
  }
  const rows = [
    ['Name', lead.name],
    ['Company', lead.company],
    ['Phone', lead.phone],
    ['Email', lead.email],
    ['Job town / address', lead.town],
    ['Job type', lead.job_type],
    ['Work needed', lead.services],
    ['Timeline', lead.timeline],
    ['Best way to reach', lead.contact_pref],
    ['Details', lead.details]
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#666;vertical-align:top">${k}</td><td style="padding:6px 0">${esc(v).replace(/\n/g, '<br>')}</td></tr>`)
    .join('');
  const tag = lead.emergency ? 'EMERGENCY utility request' : 'New quote request';
  try {
    await t.sendMail({
      from: `"Les Wilson & Sons Website" <${process.env.SMTP_USER}>`,
      to,
      replyTo: lead.email || undefined,
      subject: `${tag}: ${lead.name} (${lead.services || lead.job_type || 'site work'})`,
      priority: lead.emergency ? 'high' : 'normal',
      html: `<div style="font-family:Arial,sans-serif;font-size:15px">
        <h2 style="margin:0 0 12px;${lead.emergency ? 'color:#d63a0a' : ''}">${tag}</h2>
        <table>${rows}</table>
        <p style="margin-top:18px"><a href="tel:${esc(lead.phone)}">Call ${esc(lead.name)}</a> &middot; <a href="${esc(baseUrl)}/admin">Open lead dashboard</a></p>
      </div>`
    });
    return true;
  } catch (err) {
    console.error('[lead] email alert failed:', err.message);
    return false;
  }
}

module.exports = { notifyNewLead };
