# Les Wilson & Sons — website + lead dashboard

Built by [Real Easy Sites](https://getrealeasysites.com) for Les Wilson & Sons, Inc. (Westbrook, ME, est. 1956).

## Stack
- Node 20 / Express, SQLite (better-sqlite3), nodemailer
- `server.js` entry → `routes/` (public lead form + admin) → `lib/` (db, auth, mailer)
- `public/` static site, `views/` admin login + dashboard (served only behind the password)

## Run locally
```bash
npm install
ADMIN_PASSWORD=choose-one npm start   # http://localhost:3000, dashboard at /admin
```

## Environment (Render)
| Var | What |
| --- | --- |
| `ADMIN_PASSWORD` | Dashboard password (login is disabled until set) |
| `SESSION_SECRET` | Optional, signs the admin cookie |
| `NOTIFY_EMAIL` | Inbox for new-lead alerts (e.g. chrisdigsdirt@gmail.com) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Mail account that sends alerts (Gmail: smtp.gmail.com / 465 / address / app password) |
| `DB_PATH` | Optional; point at a persistent disk, e.g. `/var/data/leads.db` |

## Lead dashboard
- Password-only login at `/admin`
- Every request: status (New → Contacted → Quoted → Scheduled → Won/Lost), private notes, Delete
- Emergency requests are flagged orange and counted separately; email subject starts with "EMERGENCY"
- CSV export

## Photos
All photos and the logo come from the company's existing site. No stock or AI images.
