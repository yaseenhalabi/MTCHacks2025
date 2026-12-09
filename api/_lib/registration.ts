import { createHash } from "node:crypto";
import type pg from "pg";
import { MAX_RESUME_BYTES, type RegistrationConfig } from "./config.js";

// ---------------------------------------------------------------------------
// Registration state
// ---------------------------------------------------------------------------

/** Public availability state. Exact counts are never sent to the browser. */
export type RegistrationState = "open" | "waitlist" | "full";
export type RegistrationStatus = "confirmed" | "waitlisted";

export type Counts = { confirmed: number; waitlisted: number };

/**
 * First `confirmedCapacity` registrations are confirmed, the next
 * `waitlistCapacity` are waitlisted, then registration closes.
 *
 * If a confirmed participant cancels while people are still on the waitlist,
 * new applicants keep going to the waitlist (they can't jump the line).
 * Organizers promote from the waitlist in order with the CLI.
 */
export function stateFor(counts: Counts, config: RegistrationConfig): RegistrationState {
  if (counts.confirmed < config.confirmedCapacity && counts.waitlisted === 0) {
    return "open";
  }
  if (counts.waitlisted < config.waitlistCapacity) return "waitlist";
  return "full";
}

export async function readCounts(
  db: pg.Pool | pg.PoolClient,
  eventId: string
): Promise<Counts> {
  const { rows } = await db.query<{ confirmed: string; waitlisted: string }>(
    `SELECT count(*) FILTER (WHERE status = 'confirmed')  AS confirmed,
            count(*) FILTER (WHERE status = 'waitlisted') AS waitlisted
       FROM registrations
      WHERE event_id = $1`,
    [eventId]
  );
  return {
    confirmed: Number(rows[0]?.confirmed ?? 0),
    waitlisted: Number(rows[0]?.waitlisted ?? 0),
  };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export type FieldName = "fullName" | "university" | "email" | "resume";
export type FieldErrors = Partial<Record<FieldName, string>>;

export type ResumeUpload = {
  filename: string;
  contentType: string;
  data: Buffer;
};

export type RegistrationInput = {
  fullName: string;
  university: string;
  email: string;
  emailNormalized: string;
  resume: ResumeUpload | null;
};

const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g;

export function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.normalize("NFC").replace(CONTROL_CHARS, " ").replace(/\s+/g, " ").trim();
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return value.length <= 254 && EMAIL_RE.test(value);
}

/** Checks the file's actual bytes, not just its name or reported type. */
export function looksLikePdf(data: Buffer): boolean {
  // The PDF header must appear within the first 1024 bytes.
  return data.subarray(0, 1024).includes(Buffer.from("%PDF-"));
}

function cleanFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "resume.pdf";
  const cleaned = base.replace(CONTROL_CHARS, "").trim().slice(0, 200);
  return cleaned || "resume.pdf";
}

export async function parseRegistrationForm(
  form: FormData
): Promise<{ input: RegistrationInput | null; errors: FieldErrors }> {
  const errors: FieldErrors = {};

  const fullName = cleanText(form.get("fullName"));
  const university = cleanText(form.get("university"));
  const email = cleanText(form.get("email"));

  if (!fullName) errors.fullName = "Please enter your full name.";
  else if (fullName.length > 100) errors.fullName = "Name must be 100 characters or fewer.";

  if (!university) errors.university = "Please enter your university.";
  else if (university.length > 150)
    errors.university = "University must be 150 characters or fewer.";

  if (!email) errors.email = "Please enter your student email address.";
  else if (!isValidEmail(email)) errors.email = "Please enter a valid email address.";

  let resume: ResumeUpload | null = null;
  const file = form.get("resume");
  if (file !== null && typeof file !== "string" && file.size > 0) {
    const filename = cleanFilename(file.name);
    if (file.size > MAX_RESUME_BYTES) {
      errors.resume = "Resume must be 4 MB or smaller.";
    } else if (!filename.toLowerCase().endsWith(".pdf")) {
      errors.resume = "Resume must be a PDF file.";
    } else {
      const data = Buffer.from(await file.arrayBuffer());
      if (!looksLikePdf(data)) {
        errors.resume = "That file doesn't look like a valid PDF.";
      } else {
        resume = { filename, contentType: "application/pdf", data };
      }
    }
  }

  if (Object.keys(errors).length > 0) return { input: null, errors };
  return {
    input: {
      fullName,
      university,
      email,
      emailNormalized: normalizeEmail(email),
      resume,
    },
    errors,
  };
}

// ---------------------------------------------------------------------------
// Rate limiting helpers
// ---------------------------------------------------------------------------

export function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || null;
  return request.headers.get("x-real-ip");
}

export function hashIp(ip: string | null, salt: string): string | null {
  if (!ip) return null;
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/** Successful registrations allowed per IP per 10 minutes (0 disables). */
function ipLimit(): number {
  const raw = process.env.REGISTRATION_IP_LIMIT_PER_10_MIN;
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;
  // Generous default: many students may share one campus network.
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 25;
}

// ---------------------------------------------------------------------------
// Registering
// ---------------------------------------------------------------------------

export type RegisterResult =
  | {
      ok: true;
      registrationId: string;
      status: RegistrationStatus;
      state: RegistrationState;
    }
  | { ok: false; reason: "duplicate" | "full" | "rate_limited" };

/**
 * Registers one applicant atomically.
 *
 * The event row is locked with SELECT ... FOR UPDATE, so registrations for the
 * same event are processed one at a time. Counting, choosing the status and
 * inserting (including the resume) all happen inside that one transaction,
 * so simultaneous submissions can never push past capacity, and a failure
 * anywhere rolls everything back without using a spot.
 */
export async function register(
  pool: pg.Pool,
  config: RegistrationConfig,
  input: RegistrationInput,
  ipHash: string | null
): Promise<RegisterResult> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO registration_events (id) VALUES ($1) ON CONFLICT (id) DO NOTHING",
      [config.eventId]
    );
    await client.query("SELECT id FROM registration_events WHERE id = $1 FOR UPDATE", [
      config.eventId,
    ]);

    const duplicate = await client.query(
      "SELECT 1 FROM registrations WHERE event_id = $1 AND email_normalized = $2",
      [config.eventId, input.emailNormalized]
    );
    if (duplicate.rowCount) {
      await client.query("ROLLBACK");
      return { ok: false, reason: "duplicate" };
    }

    const limit = ipLimit();
    if (ipHash && limit > 0) {
      const recent = await client.query<{ n: string }>(
        `SELECT count(*) AS n FROM registrations
          WHERE event_id = $1 AND ip_hash = $2
            AND created_at > now() - interval '10 minutes'`,
        [config.eventId, ipHash]
      );
      if (Number(recent.rows[0].n) >= limit) {
        await client.query("ROLLBACK");
        return { ok: false, reason: "rate_limited" };
      }
    }

    const counts = await readCounts(client, config.eventId);
    const stateBefore = stateFor(counts, config);
    if (stateBefore === "full") {
      await client.query("ROLLBACK");
      return { ok: false, reason: "full" };
    }
    const status: RegistrationStatus = stateBefore === "open" ? "confirmed" : "waitlisted";

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO registrations
         (event_id, seq, full_name, university, email, email_normalized,
          status, has_resume, ip_hash)
       VALUES (
         $1,
         (SELECT coalesce(max(seq), 0) + 1 FROM registrations WHERE event_id = $1),
         $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        config.eventId,
        input.fullName,
        input.university,
        input.email,
        input.emailNormalized,
        status,
        input.resume !== null,
        ipHash,
      ]
    );
    const registrationId = inserted.rows[0].id;

    if (input.resume) {
      await client.query(
        `INSERT INTO registration_resumes
           (registration_id, filename, content_type, size_bytes, data)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          registrationId,
          input.resume.filename,
          input.resume.contentType,
          input.resume.data.length,
          input.resume.data,
        ]
      );
    }

    await client.query("COMMIT");

    const after =
      status === "confirmed"
        ? { ...counts, confirmed: counts.confirmed + 1 }
        : { ...counts, waitlisted: counts.waitlisted + 1 };
    return { ok: true, registrationId, status, state: stateFor(after, config) };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    // Unique violation: the same email raced in from two tabs at once.
    if ((error as { code?: string }).code === "23505") {
      return { ok: false, reason: "duplicate" };
    }
    throw error;
  } finally {
    client.release();
  }
}
