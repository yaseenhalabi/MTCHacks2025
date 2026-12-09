// Mentors. Leave `mentors` empty to show "Mentors Coming Soon".
//
// Example (photo optional; put the file in src/assets and import it):
//   { name: "Jane Doe", role: "Software Engineer", organization: "Acme" },

export type Mentor = {
  name: string;
  role: string;
  organization?: string;
  photo?: string;
  url?: string;
};

export const mentors: Mentor[] = [];

/**
 * Optional link where participants book time with mentors (last year used a
 * cal.com team page). Shown as a button when set.
 */
export const mentorBookingUrl: string | null = null;
