# LeadFlow CRM

A small-business lead management CRM and public website built with plain **HTML5**, **CSS3**, and **Vanilla JavaScript** — ready to open directly in any browser or host on GitHub Pages with zero build steps.


💡 Why I Built This

Most small businesses track their leads in WhatsApp chats, sticky notes, or messy Excel sheets. Things fall through the cracks. Follow-ups get missed. Deals are lost.

I built LeadFlow CRM to solve exactly that — a clean, simple dashboard where a small sales team can see every lead, track where each one stands, and actually close more deals.

No subscription fees. No complex setup. Just open the browser and start working.


🖥️ What It Looks Like

The project has two parts:

1. The Public Website — What your customers see when they visit. A professional landing page that explains your product, shows pricing, and lets visitors book a demo or contact you.

2. The Admin Panel — What you (the business owner or sales team) use every day. A private dashboard to manage everything behind the scenes.


✨ What You Can Do With It

### As a Visitor (Public Site)

- Interactive pipeline preview showing follow-up due-date automation
- Compare pricing plans (`Starter`, `Professional`, `Enterprise`) with Monthly / Annual (`-20%`) toggle and `USD` / `INR` / `EUR` currency switcher
- Book a demo (sets CRM follow-up due date) or send a contact inquiry directly into the CRM
- Subscribe to the newsletter & browse the FAQ

### As an Admin (Admin Panel)

- **Dashboard & Due-Date Queue:** Live KPIs, overdue & due-today counts, converted revenue vs open pipeline, pipeline chart, and one-click follow-up actions
- **Leads (Table & Drag-and-Drop Kanban Board):** Search, stage & due-date filters (`Overdue`, `Due Today`, `Upcoming`), sorting, slide-over Lead Detail Drawer, quick reschedule pills (`Today`, `+1d`, `+3d`, `+7d`), and CSV export
- **Automation & Due Dates:** Auto-schedule follow-up due dates on stage moves, auto-assign incoming leads via round-robin, auto-prioritize high-value deals, and auto-escalate overdue leads
- **Analytics:** Live conversion funnel, dynamic lead sources, due-date health breakdown, and team performance
- **Team & Settings:** Manage team reps, switch workspace currency (`USD`, `INR`, `EUR`), toggle Dark Mode, export JSON backups, or restore sample data



📁 Files at a Glance

LeadFlow-CRM/
│
├── index.html          ← The public website visitors see
├── style.css           ← Website styling
├── script.js           ← Website interactions
│
├── admin.html          ← Your private CRM dashboard
├── admin-style.css     ← Dashboard styling
└── admin-script.js     ← Dashboard logic


🚀 How to Run It

No installations. No npm install. Nothing complicated.

Quick way — just open it:
Double-click index.html. Done.

Better way — run a local server:

```bash
python -m http.server 8000
```

Then visit:

- 🌐 **Website:** `http://localhost:8000/index.html`
- 🔧 **Admin Panel:** `http://localhost:8000/admin.html`



📊 Using the Admin Panel

| What you want to do | How to do it |
| --- | --- |
| Add a new lead | Leads tab → `+ Add New Lead` → fill the form |
| Update a lead's status | Click `Edit` on any row → change status → save |
| Remove a lead | Click `Delete` → confirm |
| Find someone fast | Type their name, email, or company in the search bar |
| Add a team member | Team tab → `+ Add Team Member` |

How a lead moves through your pipeline:

New  →  Contacted  →  Qualified  →  Converted  🎉


🛠️ Tech Stack

Built with just the basics — no frameworks, no dependencies, nothing to install.

| What | Why |
| --- | --- |
| HTML5 | Structure |
| CSS3 | Design + animations + responsive layout |
| Vanilla JavaScript | All interactivity and `localStorage` data persistence |

> **Note:** Leads, team members, activity logs, and settings are stored in browser `localStorage` on your device.




📱 Works on Every Device

| Device | Screen Size |
| --- | --- |
| Desktop | 1024px and above |
| Tablet | 768px – 1024px |
| Mobile | 480px – 768px |
| Small phones | Below 480px |


🔮 What's Coming Next

This is version 1 — a working prototype. Here's what I'm planning to add:


 Real backend with Node.js or Firebase so data actually saves
 Login system so only authorized users can access the admin panel
 Export leads to CSV or PDF
 Email alerts when a lead status changes
 Charts and monthly reports
 Calendar to schedule follow-ups



🙋 About Me

Debjit Kundu
BCA Student | Banwarilal Bhalotia College (B.B. College), affiliated with Kazi Nazrul University (KNU), Asansol
📍 Bankura, West Bengal, India

I'm building real-world projects to sharpen my skills and create a strong portfolio. LeadFlow CRM is one of those projects — built from scratch to solve a real problem.


📄 License

Open source under the MIT License. Use it, learn from it, build on it.


If you find this useful or have suggestions, feel free to open an issue or drop a message. Always open to feedback.
