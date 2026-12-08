# Registration — organizer guide

## How it works

- The `/register` page posts to a Vercel Function, `api/register.ts`.
- Registrations are stored in a **Postgres** database (`DATABASE_URL`).
- Resumes (optional, PDF only, up to 4 MB) are stored **inside the database**
  (`registration_resumes` table) in the same transaction as the registration.
  They have no public URL: the only ways to get them are the organizer CLI
  below or your database provider's console.
- `api/registration-status.ts` tells the site whether registration is
  `open`, `waitlist` or `full`. Exact counts are never sent to the browser.

### Capacity and waitlist

| Successful registrations | Status given | Site shows |
| --- | --- | --- |
| 1–200 | Confirmed | "Registration Open" / **Register Now** |
| 201–300 | Waitlisted | "Waitlist Open" / **Join Waitlist** |
| after 300 | rejected | "Registration Full" (buttons disabled) |

- The limits come from `REGISTRATION_CONFIRMED_CAPACITY` (default 200) and
  `REGISTRATION_WAITLIST_CAPACITY` (default 100).
- Each registration locks the event row (`SELECT … FOR UPDATE`), counts, picks
  the status and inserts in **one transaction**. Simultaneous submissions are
  processed one at a time, so capacity can't be exceeded.
- Failed or invalid submissions roll back completely. They use no spot and
  leave no resume behind.
- Duplicate emails are blocked per event, ignoring case and surrounding spaces.
- `seq` records the order people registered. The waitlist is promoted in `seq` order.
- If a confirmed person cancels while people are waiting, new applicants still
  go to the waitlist. Nobody can jump the line. Promote with the CLI.

### Separate events / years

Every row has an `event_id` taken from `REGISTRATION_EVENT_ID` (for example
`mtchacks-2027`). Only rows for the current event count toward capacity.
**Use a new value for each hackathon.** Old rows stay in the database and
can still be read with `--event <old id>`.

### Spam protection

- A hidden "website" field (bots fill it in, people never see it).
- A minimum time on the form before submitting (1.5 s).
- At most 25 successful registrations per IP address per 10 minutes. The limit
  is kept high because many students share campus networks. Change it with
  `REGISTRATION_IP_LIMIT_PER_10_MIN` (0 turns it off). IPs are stored only as
  salted hashes.

## Setup

1. **Create a Postgres database.** The easiest free option is Vercel →
   Project → Storage → Marketplace → **Neon**. It's free and adds
   `DATABASE_URL` to the project's environment variables. Supabase or any
   other Postgres also works. Use the *pooled* connection string.
2. **Set environment variables** in Vercel (Project → Settings → Environment
   Variables) for Production (and Preview if you want to test there with a
   separate database):
   - `DATABASE_URL` (set automatically by Neon)
   - `REGISTRATION_EVENT_ID`, for example `mtchacks-2027`
   - optional: `REGISTRATION_CONFIRMED_CAPACITY`, `REGISTRATION_WAITLIST_CAPACITY`,
     `REGISTRATION_IP_LIMIT_PER_10_MIN`, `REGISTRATION_IP_SALT`
3. **Create the tables** once, from your computer:
   ```bash
   cp .env.example .env.local   # then put the real DATABASE_URL + event id in it
   npm install
   npm run registrations -- setup
   ```
4. Redeploy so the functions pick up the variables.

## Organizer CLI

Run these from the project folder with `.env.local` set as above
(`DATABASE_URL` + `REGISTRATION_EVENT_ID`). `.env.local` is git-ignored.
Never commit it.

```bash
npm run registrations -- stats                     # counts + current public state
npm run registrations -- list                      # everyone, in registration order
npm run registrations -- list --status waitlisted  # waitlist in order
npm run registrations -- export                    # CSV of everything (status, timestamps, waitlist position)
npm run registrations -- export my-file.csv
npm run registrations -- resumes                   # downloads every resume as 001-confirmed-Name.pdf …
npm run registrations -- cancel someone@school.edu # frees their spot
npm run registrations -- promote 3                 # promotes the next 3 waitlisted people (in order)
npm run registrations -- stats --event mtchacks-2026   # look at a different/past event
```

Exports and resume folders contain personal data. They are git-ignored by
default (`registrations-*.csv`, `resumes-*/`). Store them somewhere private.

### Handling a cancellation

1. `npm run registrations -- cancel person@school.edu`
2. `npm run registrations -- promote 1`. This promotes the person who has
   waited longest and prints their name and email.
3. Email them to let them know. The site does not send emails.

`promote` won't go past the confirmed capacity unless you add `--force`.

### Using the database console instead

Everything is in the tables `registrations` and `registration_resumes`
(see `db/schema.sql`). For example, in Neon's SQL editor:

```sql
SELECT seq, status, full_name, university, email, created_at
  FROM registrations
 WHERE event_id = 'mtchacks-2027'
 ORDER BY seq;
```

## Local development

```bash
cp .env.example .env.local      # point DATABASE_URL at a local or dev database
npm run registrations -- setup
npm run dev                     # site + /api on http://localhost:5173
```

The Vite dev server runs the `/api` functions itself (see `vite.config.ts`),
so you don't need the Vercel CLI. Don't point local development at the
production database.
