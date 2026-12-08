import { useEffect, useState } from "react";

export type RegistrationState = "open" | "waitlist" | "full";
export type RegistrationStatus = "confirmed" | "waitlisted";

// Tiny shared store so the navbar, hero and registration page all show the
// same state from a single request.
let current: RegistrationState | null = null;
let pending: Promise<void> | null = null;
const listeners = new Set<(state: RegistrationState | null) => void>();

function publish(state: RegistrationState | null) {
  current = state;
  listeners.forEach((listener) => listener(state));
}

export function setRegistrationState(state: RegistrationState) {
  publish(state);
}

function isState(value: unknown): value is RegistrationState {
  return value === "open" || value === "waitlist" || value === "full";
}

export function loadRegistrationState(force = false): Promise<void> {
  if (pending && !force) return pending;
  pending = fetch("/api/registration-status", { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : null))
    .then((body) => {
      if (body && isState(body.state)) publish(body.state);
    })
    .catch(() => {
      // Leave the state unknown; the buttons fall back to "Register Now" and
      // the backend still enforces capacity.
    });
  return pending;
}

/** Current public registration state, or null while unknown. */
export function useRegistrationState(): RegistrationState | null {
  const [state, setState] = useState<RegistrationState | null>(current);
  useEffect(() => {
    listeners.add(setState);
    loadRegistrationState();
    return () => {
      listeners.delete(setState);
    };
  }, []);
  return state;
}
