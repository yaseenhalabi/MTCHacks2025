// Server-side registration settings. All values come from environment
// variables so they can change per event without code changes.
// See .env.example and docs/REGISTRATION.md.

export const MAX_RESUME_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel caps request bodies at 4.5 MB)

function readInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a non-negative integer (got "${raw}")`);
  }
  return value;
}

export type RegistrationConfig = {
  eventId: string;
  confirmedCapacity: number;
  waitlistCapacity: number;
};

export function getConfig(): RegistrationConfig {
  const eventId = process.env.REGISTRATION_EVENT_ID?.trim();
  if (!eventId) {
    throw new Error(
      "REGISTRATION_EVENT_ID is not set. Set it to something like mtchacks-2026."
    );
  }
  return {
    eventId,
    confirmedCapacity: readInt("REGISTRATION_CONFIRMED_CAPACITY", 200),
    waitlistCapacity: readInt("REGISTRATION_WAITLIST_CAPACITY", 100),
  };
}
