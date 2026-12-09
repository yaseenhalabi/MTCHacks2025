import { getConfig } from "./_lib/config.js";
import { getPool } from "./_lib/db.js";
import { isMissingSchema, json } from "./_lib/http.js";
import { readCounts, stateFor } from "./_lib/registration.js";

// Returns only the availability state ("open" | "waitlist" | "full"),
// never the actual counts.
export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "GET") {
      return json({ error: "Method not allowed." }, 405, { Allow: "GET" });
    }
    try {
      const config = getConfig();
      const counts = await readCounts(getPool(), config.eventId);
      return json({ state: stateFor(counts, config) });
    } catch (error) {
      console.error("[registration-status] failed", error);
      if (isMissingSchema(error)) {
        return json({ error: "Registration isn't set up yet." }, 503);
      }
      return json({ error: "Couldn't load registration status." }, 500);
    }
  },
};
