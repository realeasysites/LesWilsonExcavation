'use strict';
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'db', 'leads.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));

const STATUSES = ['new', 'contacted', 'quoted', 'scheduled', 'won', 'lost'];

const stmts = {
  insert: db.prepare(`INSERT INTO leads (name, company, phone, email, town, job_type, services, timeline, details, contact_pref, emergency, source, ip)
                      VALUES (@name, @company, @phone, @email, @town, @job_type, @services, @timeline, @details, @contact_pref, @emergency, @source, @ip)`),
  all: db.prepare('SELECT * FROM leads ORDER BY datetime(created_at) DESC, id DESC'),
  get: db.prepare('SELECT * FROM leads WHERE id = ?'),
  setStatus: db.prepare('UPDATE leads SET status = ? WHERE id = ?'),
  setNotes: db.prepare('UPDATE leads SET notes = ? WHERE id = ?'),
  del: db.prepare('DELETE FROM leads WHERE id = ?')
};

module.exports = {
  STATUSES,
  createLead: (lead) => stmts.insert.run(lead).lastInsertRowid,
  listLeads: () => stmts.all.all(),
  getLead: (id) => stmts.get.get(id),
  updateLead(id, { status, notes }) {
    if (status !== undefined) stmts.setStatus.run(status, id);
    if (notes !== undefined) stmts.setNotes.run(notes, id);
    return stmts.get.get(id);
  },
  deleteLead: (id) => stmts.del.run(id).changes > 0
};
