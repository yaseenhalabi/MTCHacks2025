-- MTCHacks registration schema (PostgreSQL 13+).
-- Safe to run more than once: `npm run registrations -- setup`
--
-- Every registration belongs to an event (e.g. "mtchacks-2027"), so each
-- year's registrations stay separate and only the current event's rows count
-- toward its capacity.

CREATE TABLE IF NOT EXISTS registration_events (
  id         text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS registrations (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          text NOT NULL REFERENCES registration_events (id),
  -- 1, 2, 3, ... in the order registrations succeeded. Waitlist order = seq order.
  seq               integer NOT NULL,
  full_name         text NOT NULL,
  university        text NOT NULL,
  email             text NOT NULL,
  -- trimmed + lowercased; used to block duplicate registrations
  email_normalized  text NOT NULL,
  status            text NOT NULL
                    CHECK (status IN ('confirmed', 'waitlisted', 'cancelled')),
  has_resume        boolean NOT NULL DEFAULT false,
  created_at        timestamptz NOT NULL DEFAULT now(),
  status_updated_at timestamptz NOT NULL DEFAULT now(),
  -- salted hash of the submitter's IP, used only for rate limiting
  ip_hash           text,
  UNIQUE (event_id, email_normalized),
  UNIQUE (event_id, seq)
);

CREATE INDEX IF NOT EXISTS registrations_event_status_seq_idx
  ON registrations (event_id, status, seq);

CREATE INDEX IF NOT EXISTS registrations_event_ip_created_idx
  ON registrations (event_id, ip_hash, created_at);

-- Resumes live in their own table so listing registrations stays fast.
-- They are written in the same transaction as the registration, so a failed
-- submission can never leave an orphaned file behind.
CREATE TABLE IF NOT EXISTS registration_resumes (
  registration_id uuid PRIMARY KEY REFERENCES registrations (id) ON DELETE CASCADE,
  filename        text NOT NULL,
  content_type    text NOT NULL,
  size_bytes      integer NOT NULL,
  data            bytea NOT NULL
);
