# LeadFlow CRM

A small-business lead management CRM and public website built with **Node.js**, **Express**, **native SQLite (`node:sqlite`)**, **React**, and **Tailwind CSS**.

## What’s Included

- **Public Website (`/`)**: Grounded small-business landing page with an interactive pipeline explorer, currency-switchable pricing preview (`USD`, `INR`, `EUR`), FAQ accordion, newsletter subscription, and connected demo/contact capture forms that write directly to the CRM database.
- **CRM Workspace (`/workspace` & `/admin`)**:
  - **Dashboard**: Live KPIs separating **Converted Revenue** from **Open Pipeline**, pipeline stage breakdown, recent activity log, and local rule-based **Next-Action Insights** (overdue follow-ups, due today, unassigned inquiries, stale high-value deals).
  - **Leads Management**: Searchable, multi-filter Table and drag-and-drop Kanban Board views (`New`, `Contacted`, `Qualified`, `Converted`, and optional `Lost`), slide-over Lead Detail Drawer (inline stage progression, follow-up date, owner assignment, notes), modal add/edit validation, click-to-copy contact actions, and CSV export.
  - **Analytics**: Dynamic monotonic conversion funnel, channel breakdown, and live team performance metrics.
  - **Team & Switcher**: Add, edit, and remove team members; switch the active workspace rep directly from the top bar.
  - **Settings**: Workspace profile, currency switcher (`USD $`, `INR ₹`, `EUR €`), notification alerts toggle, optional shared passcode lock, JSON backup export, and sample data restore.

## Quick Start

Requires **Node.js 24+** (`node:sqlite` built-in).

```bash
npm install
npm run dev
```

- **Dev Server (`devserver.jsx`):** `http://localhost:5173` and your local network IP (`http://<your-ip>:5173`) — served on a unified Node.js + Express server with `rolldown` JSX bundling, `@tailwindcss/node` CSS compilation, live reload, and SQLite APIs (no Vite).
- **Windows PowerShell note:** If PowerShell script execution policy blocks `npm`, run `npm.cmd run dev` or `cmd /c npm run dev`.

### Production Build & Run

```bash
npm run build
npm start
```

### Tests & Linting

```bash
npm test
npm run lint
```

## Project Structure

```text
├── devserver.jsx            # Unified Node.js dev server (React JSX + Tailwind + API + live reload)
├── index.html
├── public/favicon.svg
├── scripts/
│   ├── build.mjs            # Production asset builder (dist/assets/app.js & app.css)
│   ├── bundler.mjs          # Shared rolldown + @tailwindcss/node compiler & LAN helpers
│   └── jsx-loader.mjs       # Node.js registerHooks loader for .jsx execution
├── server/
│   ├── app.js               # Express routes & workspace API
│   ├── auth.js              # Scrypt passcode hashing & HMAC session tokens
│   ├── db.js                # node:sqlite schema & realistic sample seeding
│   ├── index.js             # Production server entrypoint
│   ├── insights.js          # Local rule-based insights & live analytics
│   └── validation.js        # Input validation & sanitization
├── src/
│   ├── components/          # Shared UI primitives (Modal, ConfirmDialog, CopyButton, Toast, etc.)
│   ├── lib/                 # API client & currency/date/CSV/clipboard helpers
│   ├── pages/               # LandingPage (/) and WorkspacePage (/workspace)
│   └── workspace/           # Dashboard, Leads (Table + Drag-and-Drop Board), Drawer, Analytics, Team, Settings
└── tests/                   # Automated node:test API & utility tests
```

## Author

**Debjit Kundu**  
BCA Student | Banwarilal Bhalotia College (B.B. College), affiliated with Kazi Nazrul University (KNU), Asansol  
Bankura, West Bengal, India

## License

Open source under the MIT License.
