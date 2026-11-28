# WorshipArts School

An all-in-one web app for the WorshipArts ministry school: student roster, classes and enrollment, tuition invoicing (paid through Zeffy), intern to-do lists, and internal and student calendars.

**To get it online, follow [SETUP.md](SETUP.md).**

## Features

- **Student roster**: contact and guardian info, notes, active/inactive status
- **Classes**: teacher, term, schedule, tuition, capacity, and a roster with enrollment status
- **Invoices**: auto-filled from a student's classes, draft → sent → paid, print/PDF, a pre-written email to the family, and a "Pay online" button linking to Zeffy
- **Tasks**: a to-do board for interns and staff, with assignments and due dates
- **Calendar**: month and upcoming views, with events marked staff-only, students, or everyone
- **Installable on phones**: "Add to Home Screen" support so it opens like a regular app, no app store needed
- **Role-based access**: admin, teacher, intern and student each see only what they should. These rules are enforced in the database, not just hidden in the app.

## Stack (all free tiers)

| Piece | Service |
|---|---|
| Frontend | React + Vite + Tailwind, hosted on Cloudflare Pages |
| Database and auth | Supabase (Postgres with row-level security) |
| Keep-alive and nightly backups | GitHub Actions (`.github/workflows/`) |
| Payments | Zeffy (external link on invoices) |

## Project layout

```
src/
  pages/          one file per screen (Students, Classes, Invoices, Tasks, Calendar…)
  components/     layout and shared UI pieces
  lib/            Supabase client, auth/roles, types, formatting helpers
supabase/migrations/   database schema and security rules (run in the Supabase SQL editor)
.github/workflows/     keep-alive ping and nightly backup
```
