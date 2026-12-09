#!/usr/bin/env node
// Organizer tool for MTCHacks registrations.
//
//   npm run registrations -- <command> [options]
//
// Commands
//   setup                 Create the database tables (safe to re-run)
//   stats                 Confirmed / waitlisted / cancelled counts and state
//   list [--status s]     Print registrations in order (s = confirmed|waitlisted|cancelled)
//   export [file.csv]     Export all registrations for the event to CSV
//   resumes [folder]      Download all resumes as PDFs
//   cancel <email>        Mark a registration as cancelled (frees the spot)
//   promote [n]           Promote the next n waitlisted people to confirmed (default 1)
//
// Options
//   --event <id>          Use a different event than REGISTRATION_EVENT_ID (e.g. a past year)
//   --force               (promote) allow promoting beyond the confirmed capacity
//
// Reads DATABASE_URL, REGISTRATION_EVENT_ID and the capacity variables from the
// environment, or from .env.local / .env in the project root.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const file of [".env.local", ".env"]) {
  const full = path.join(root, file);
  if (fs.existsSync(full)) {
    try {
      process.loadEnvFile(full);
    } catch {
      /* ignore malformed env files */
    }
  }
}

const args = process.argv.slice(2);
const command = args[0];
const VALUE_OPTIONS = new Set(["event", "status"]);
const options = {};
const positional = [];
for (let i = 1; i < args.length; i++) {
  const arg = args[i];
  if (arg.startsWith("--")) {
    const name = arg.slice(2);
    options[name] = VALUE_OPTIONS.has(name) ? args[++i] : true;
  } else {
    positional.push(arg);
  }
}
const option = (name) => (typeof options[name] === "string" ? options[name] : undefined);
const flag = (name) => options[name] === true || args.includes(`--${name}`);

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

const eventId = option("event") ?? process.env.REGISTRATION_EVENT_ID;
const confirmedCapacity = Number.parseInt(process.env.REGISTRATION_CONFIRMED_CAPACITY ?? "200", 10);
const waitlistCapacity = Number.parseInt(process.env.REGISTRATION_WAITLIST_CAPACITY ?? "100", 10);

if (!command || command === "help" || flag("help")) {
  const header = fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 21);
  console.log(header.map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(0);
}
if (!process.env.DATABASE_URL) fail("DATABASE_URL is not set (put it in .env.local).");
if (command !== "setup" && !eventId) fail("REGISTRATION_EVENT_ID is not set (or pass --event <id>).");

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });

function stateFor({ confirmed, waitlisted }) {
  if (confirmed < confirmedCapacity && waitlisted === 0) return "open";
  if (waitlisted < waitlistCapacity) return "waitlist";
  return "full";
}

async function counts(db = pool) {
  const { rows } = await db.query(
    `SELECT count(*) FILTER (WHERE status = 'confirmed')  AS confirmed,
            count(*) FILTER (WHERE status = 'waitlisted') AS waitlisted,
            count(*) FILTER (WHERE status = 'cancelled')  AS cancelled
       FROM registrations WHERE event_id = $1`,
    [eventId]
  );
  return {
    confirmed: Number(rows[0].confirmed),
    waitlisted: Number(rows[0].waitlisted),
    cancelled: Number(rows[0].cancelled),
  };
}

const LIST_SQL = `
  SELECT r.seq, r.id, r.status, r.full_name, r.university, r.email,
         r.has_resume, rr.filename AS resume_filename, rr.size_bytes AS resume_bytes,
         r.created_at, r.status_updated_at,
         CASE WHEN r.status = 'waitlisted'
              THEN row_number() OVER (PARTITION BY r.status ORDER BY r.seq) END AS waitlist_position
    FROM registrations r
    LEFT JOIN registration_resumes rr ON rr.registration_id = r.id
   WHERE r.event_id = $1`;

function csvCell(value) {
  if (value === null || value === undefined) return "";
  let text = value instanceof Date ? value.toISOString() : String(value);
  // Stop spreadsheet apps from treating user input as formulas.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function safeName(text) {
  return text.normalize("NFKD").replace(/[^\w.-]+/g, "_").replace(/_+/g, "_").slice(0, 60);
}

const commands = {
  async setup() {
    const sql = fs.readFileSync(path.join(root, "db", "schema.sql"), "utf8");
    await pool.query(sql);
    if (eventId) {
      await pool.query(
        "INSERT INTO registration_events (id) VALUES ($1) ON CONFLICT (id) DO NOTHING",
        [eventId]
      );
    }
    console.log(`Database tables are ready${eventId ? ` (event "${eventId}")` : ""}.`);
  },

  async stats() {
    const c = await counts();
    console.log(`Event:       ${eventId}`);
    console.log(`Confirmed:   ${c.confirmed} / ${confirmedCapacity}`);
    console.log(`Waitlisted:  ${c.waitlisted} / ${waitlistCapacity}`);
    console.log(`Cancelled:   ${c.cancelled}`);
    console.log(`Public state: ${stateFor(c)}`);
    if (c.confirmed < confirmedCapacity && c.waitlisted > 0) {
      console.log(
        `\n${confirmedCapacity - c.confirmed} confirmed spot(s) open and ${c.waitlisted} on the waitlist. ` +
          `Run "npm run registrations -- promote ${Math.min(confirmedCapacity - c.confirmed, c.waitlisted)}".`
      );
    }
  },

  async list() {
    const status = option("status");
    const { rows } = await pool.query(
      `${LIST_SQL} ${status ? "AND r.status = $2" : ""} ORDER BY r.seq`,
      status ? [eventId, status] : [eventId]
    );
    console.table(
      rows.map((r) => ({
        "#": r.seq,
        status: r.status,
        waitlist: r.waitlist_position ?? "",
        name: r.full_name,
        university: r.university,
        email: r.email,
        resume: r.has_resume ? "yes" : "",
        submitted: r.created_at.toISOString(),
      }))
    );
  },

  async export() {
    const file =
      positional[0] ?? `registrations-${eventId}-${new Date().toISOString().slice(0, 10)}.csv`;
    const { rows } = await pool.query(`${LIST_SQL} ORDER BY r.seq`, [eventId]);
    const header = [
      "order", "registration_id", "status", "waitlist_position", "full_name", "university",
      "email", "has_resume", "resume_filename", "submitted_at", "status_updated_at",
    ];
    const lines = [header.join(",")];
    for (const r of rows) {
      lines.push(
        [
          r.seq, r.id, r.status, r.waitlist_position, r.full_name, r.university, r.email,
          r.has_resume ? "yes" : "no", r.resume_filename, r.created_at, r.status_updated_at,
        ].map(csvCell).join(",")
      );
    }
    fs.writeFileSync(file, lines.join("\n") + "\n");
    console.log(`Wrote ${rows.length} registration(s) to ${file}`);
  },

  async resumes() {
    const dir = positional[0] ?? `resumes-${eventId}`;
    fs.mkdirSync(dir, { recursive: true });
    const { rows } = await pool.query(
      `SELECT r.seq, r.status, r.full_name, rr.data
         FROM registration_resumes rr JOIN registrations r ON r.id = rr.registration_id
        WHERE r.event_id = $1 ORDER BY r.seq`,
      [eventId]
    );
    for (const r of rows) {
      const name = `${String(r.seq).padStart(3, "0")}-${r.status}-${safeName(r.full_name)}.pdf`;
      fs.writeFileSync(path.join(dir, name), r.data);
    }
    console.log(`Saved ${rows.length} resume(s) to ${dir}/`);
  },

  async cancel() {
    const email = positional[0];
    if (!email) fail('Usage: npm run registrations -- cancel <email>');
    const { rows } = await pool.query(
      `UPDATE registrations SET status = 'cancelled', status_updated_at = now()
        WHERE event_id = $1 AND email_normalized = $2 AND status <> 'cancelled'
        RETURNING seq, full_name, email`,
      [eventId, email.trim().toLowerCase()]
    );
    if (!rows.length) fail(`No active registration found for ${email}.`);
    console.log(`Cancelled #${rows[0].seq} ${rows[0].full_name} <${rows[0].email}>.`);
    await commands.stats();
  },

  async promote() {
    const n = Number.parseInt(positional[0] ?? "1", 10);
    if (!Number.isFinite(n) || n < 1) fail("promote expects a positive number.");
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      // Same lock the website uses, so promotions never race with new registrations.
      await client.query("SELECT id FROM registration_events WHERE id = $1 FOR UPDATE", [eventId]);
      const c = await counts(client);
      const room = confirmedCapacity - c.confirmed;
      const take = flag("force") ? n : Math.min(n, room);
      if (take <= 0) {
        await client.query("ROLLBACK");
        fail(
          `All ${confirmedCapacity} confirmed spots are taken. Cancel someone first, or use --force.`
        );
      }
      const { rows } = await client.query(
        `UPDATE registrations SET status = 'confirmed', status_updated_at = now()
          WHERE id IN (
            SELECT id FROM registrations
             WHERE event_id = $1 AND status = 'waitlisted'
             ORDER BY seq LIMIT $2)
          RETURNING seq, full_name, email`,
        [eventId, take]
      );
      await client.query("COMMIT");
      if (!rows.length) {
        console.log("Nobody is on the waitlist.");
      } else {
        rows.sort((a, b) => a.seq - b.seq);
        console.log("Promoted to confirmed (let them know!):");
        for (const r of rows) console.log(`  #${r.seq} ${r.full_name} <${r.email}>`);
      }
      if (take < n) console.log(`Only ${take} confirmed spot(s) were available.`);
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  },
};

const run = commands[command];
if (!run) fail(`Unknown command "${command}". Run "npm run registrations -- help".`);
try {
  await run();
} catch (error) {
  if (error?.code === "42P01") fail('Tables not found. Run "npm run registrations -- setup" first.');
  fail(error?.message ?? String(error));
} finally {
  await pool.end();
}
