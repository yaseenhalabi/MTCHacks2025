// Event details shown across the site. Update these once logistics are
// confirmed; leave a value as null to show a "coming soon" placeholder.

export const EVENT = {
  name: "MTCHacks",
  year: "2027",
  /** Name + year, used in page titles and headings. */
  get fullName() {
    return `${this.name} ${this.year}`;
  },
  /** e.g. "October 30 – November 1, 2026". null = not announced yet. */
  dates: "January 15–17, 2027",
  /** e.g. "CIF, University of Illinois Urbana-Champaign". null = not announced yet. */
  location: "DePaul Lincoln Park Campus",
  /** Where people email to drop out or ask questions. */
  contactEmail: "uiucmtc@gmail.com",
  instagramUrl: "https://www.instagram.com/mtcuiuc/",
  githubUrl: "https://github.com/yaseenhalabi/MTCHacks2025",
};

/** One-line summary of dates + location for the hero and registration page. */
export function eventLogistics(): string {
  if (EVENT.dates && EVENT.location) return `${EVENT.dates} · ${EVENT.location}`;
  if (EVENT.dates) return `${EVENT.dates} · Location to be announced`;
  if (EVENT.location) return `Dates to be announced · ${EVENT.location}`;
  return "Dates and location to be announced";
}

// Copy for registration capacity. The backend enforces the actual limits.
export const REGISTRATION_COPY = {
  open: {
    badge: "Registration Open",
    cta: "Register Now",
    detail: "Spots are first-come, first-served.",
  },
  waitlist: {
    badge: "Waitlist Open",
    cta: "Join Waitlist",
    detail:
      "All confirmed spots have been filled, but you can still join the waitlist.",
  },
  full: {
    badge: "Registration Full",
    cta: "Registration Full",
    detail:
      "Both confirmed spots and the waitlist have been filled. Thank you for your interest!",
  },
} as const;

export const REGISTRATION_SUCCESS = {
  confirmed: {
    title: "You're registered!",
    body: "Your spot at the hackathon is confirmed. Stay tuned for more event details.",
  },
  waitlisted: {
    title: "You're on the waitlist!",
    body: "We'll reach out if a spot becomes available.",
  },
} as const;
