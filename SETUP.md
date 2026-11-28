# Setup guide

This puts the app online for free. It takes about 30–45 minutes, and you only do it once.

You'll create three free accounts:

| Service | What it does |
|---|---|
| **Supabase** (supabase.com) | Database and sign-in |
| **Cloudflare** (cloudflare.com) | Hosts the website |
| **GitHub** (you already have it) | Holds the code, runs the nightly backup |

> **Do step 5 (first sign-in) as soon as the site is live.** The first person to sign in becomes the administrator.

---

## 1. Create the database (Supabase)

1. Go to **supabase.com** and sign up (free plan).
2. Click **New project**.
   - **Name:** `worshiparts-school`
   - **Database password:** click *Generate a password* and **save it in your password manager**. You'll need it in step 6.
   - **Region:** the US region closest to Michigan (e.g. *East US*).
3. Wait a minute or two for the project to finish setting up.
4. In the left sidebar open **SQL Editor** → **New query**.
5. Open the file [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) from this repository, copy **all** of it, paste it into the editor, and click **Run**. You should see "Success. No rows returned."

## 2. Copy your Supabase keys

In Supabase go to **Project Settings → API** (or the **Connect** button at the top) and copy these two values somewhere handy:

- **Project URL**: looks like `https://abcdefgh.supabase.co`
- **anon / publishable key**: a long string. This key is safe to put in a website; the database security rules protect your data.

## 3. Put the site online (Cloudflare Pages)

1. Go to **cloudflare.com** and sign up (free plan).
2. In the dashboard open **Workers & Pages** → **Create** → **Pages** tab → **Connect to Git**.
3. Connect your GitHub account and choose the **ClaudePDW** repository.
4. Build settings:
   - **Production branch:** `main`
   - **Framework preset:** `Vite` (or *None*)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. Open **Environment variables** and add:
   - `VITE_SUPABASE_URL` = your Project URL from step 2
   - `VITE_SUPABASE_ANON_KEY` = your anon key from step 2
6. Click **Save and Deploy**. When it finishes you'll get an address like `https://worshiparts-school.pages.dev`.

From now on, every change pushed to `main` goes live automatically within a minute or two.

*Optional:* to use your own address such as `app.yourdomain.org`, open the Pages project → **Custom domains**.

## 4. Tell Supabase where the site lives

In Supabase go to **Authentication → URL Configuration**:

- **Site URL:** your Cloudflare address (e.g. `https://worshiparts-school.pages.dev`)
- **Redirect URLs:** add the same address, plus your custom domain if you set one up.

### Sign-in emails (important)

The app signs people in with an emailed link. Supabase's built-in email sender only allows **a few emails per hour**. That's fine for testing but not for a whole school, so before you invite everyone, either:

- **Connect a free email sender**: create a free account at **resend.com** (3,000 emails/month), then in Supabase go to **Authentication → Emails → SMTP Settings** and enter the details Resend gives you. Or use your Google Workspace account's SMTP settings.
- **Or turn on Google sign-in** (see "Optional: Sign in with Google" below), which sends no emails at all.

### Add a sign-in code to the emails

People who install the app on an iPhone home screen need to type a code instead of tapping the link, because iPhone keeps home-screen apps separate from Safari. In Supabase go to **Authentication → Emails → Templates** and, in **both** the **Magic Link** and **Confirm signup** templates, replace the message body with:

```html
<h2>Sign in to WorshipArts School</h2>
<p><a href="{{ .ConfirmationURL }}">Tap here to sign in</a></p>
<p>Or enter this code in the app: <strong style="font-size:20px;letter-spacing:3px">{{ .Token }}</strong></p>
<p>This link and code expire in 1 hour. If you didn't ask to sign in, you can ignore this email.</p>
```

Click **Save** on each.

## 5. Sign in first (become the admin)

1. Open your site and enter **your** email. Click the link in the email you receive.
2. As the first account, you're automatically the **admin**.
3. Go to **Settings** and paste your **Zeffy payment form link**. Every invoice will show a "Pay online" button that goes there.

## 6. Turn on the keep-alive and nightly backups (GitHub)

The free database pauses after 7 days of no use, and it doesn't make backups. Two automatic jobs included in this repository fix both. They just need some settings:

1. In Supabase click **Connect** (top of the page) → **Session pooler** and copy the connection string. It looks like
   `postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:5432/postgres`.
   Replace `[YOUR-PASSWORD]` with the database password from step 1.
2. On GitHub open the repository → **Settings → Secrets and variables → Actions → New repository secret** and add:

| Name | Value |
|---|---|
| `SUPABASE_URL` | Project URL from step 2 |
| `SUPABASE_ANON_KEY` | anon key from step 2 |
| `SUPABASE_DB_URL` | the connection string from above |
| `BACKUP_PASSPHRASE` | a long passphrase you make up. **Save it in your password manager**, because backups can't be opened without it. |

3. Test them: **Actions** tab → **Keep database awake** → **Run workflow**, then do the same for **Back up database**. Both should finish with a green check.

Backups run every night and are kept for 90 days. To download one: **Actions → Back up database →** click a run **→ Artifacts**.

> Make sure this GitHub repository is **private** (Settings → General → Danger Zone → Change visibility), since backups are stored with it.

---

## Using the app

### Roles

| Role | Can see and do |
|---|---|
| **Admin** | Everything: roster, classes, invoices, tasks, calendar, people, settings |
| **Teacher** | Rosters for the classes they teach, all classes, the calendar (can add events), tasks (can assign them) |
| **Intern** | Their own to-do list, the class list, the full calendar |
| **Student** | Their own classes, their invoices (with the pay button), and student/everyone calendar events |

### Adding people

- **Students:** add them on the **Students** page *with their email*. When they sign in with that email, they're automatically connected to their record and can see their classes and invoices.
- **Teachers and interns:** have them open the site and sign in once. Then go to **People** and change their role from *pending* to *teacher* or *intern*.
- Anyone who signs in without being added sees a "waiting for approval" screen and nothing else.

### Billing with Zeffy

1. **Invoices → New invoice.** Pick a student; their current classes are filled in automatically at each class's tuition. Add or change lines as needed (use a negative amount for a scholarship or discount).
2. The invoice starts as a **draft**, which students can't see. Click **Mark as sent** when it's ready.
3. Click **Email family** to open a pre-written email in your mail program, with the amount and Zeffy link. Students also see the invoice and a **Pay online** button when they sign in.
4. When the payment shows up in Zeffy, open the invoice and click **Mark paid** (record the date and how it was paid).

The Invoices page shows what's outstanding, what's overdue, and what's been paid this year.

### Installing on phones

The app can be added to a phone's home screen so it opens full screen like a regular app. No app store is needed, and it updates automatically.

- **iPhone / iPad:** open the site in **Safari** → tap **Share** → **Add to Home Screen**. When signing in from the installed app, type the **code** from the email rather than tapping the link.
- **Android:** open the site in **Chrome** and tap **Install app** when prompted (or ⋮ menu → **Install app**).
- **Computer:** in Chrome or Edge, click the install icon at the right end of the address bar.

A banner on the app's pages explains this to students and staff the first time they visit. To replace the placeholder icon, put new images with the same names and sizes in `public/icons/`.

### Calendar

When creating an event, choose who sees it:
- **Staff only**: admins, teachers and interns
- **Students**: students too (if you pick a class, only that class's students)
- **Everyone**: all signed-in users

---

## Optional: Sign in with Google

1. Follow Supabase's guide: **Authentication → Sign In / Providers → Google** (it walks you through creating a Google OAuth client).
2. In Cloudflare Pages, add the environment variable `VITE_ENABLE_GOOGLE` = `true`, then redeploy (**Deployments → Retry deployment**).

## Restoring from a backup (if ever needed)

1. Download the backup artifact from GitHub Actions and unzip it.
2. Decrypt: `gpg -d backup-YYYY-MM-DD.tar.gz.gpg > backup.tar.gz`, then `tar xzf backup.tar.gz`.
3. In a fresh Supabase project, run `backup/schema.sql` and then `backup/data.sql` with `psql "<connection string>" -f <file>`.

This is a good task to ask Claude for help with.

## Working on the code locally

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and anon key
npm run dev                  # opens at http://localhost:5173
```

Database changes go in new numbered files in `supabase/migrations/` and are run in the Supabase SQL Editor.
