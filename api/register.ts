import { getConfig, MAX_RESUME_BYTES } from "./_lib/config.js";
import { getPool } from "./_lib/db.js";
import { isMissingSchema, json } from "./_lib/http.js";
import { clientIp, hashIp, parseRegistrationForm, register } from "./_lib/registration.js";

// Generous allowance for the text fields + multipart overhead on top of the resume.
const MAX_BODY_BYTES = MAX_RESUME_BYTES + 64 * 1024;
// Real people take longer than this to fill in the form; most bots don't.
const MIN_FILL_TIME_MS = 1500;

const GENERIC_REJECTION =
  "We couldn't accept this submission. Please refresh the page and try again.";

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") {
      return json({ error: "Method not allowed." }, 405, { Allow: "POST" });
    }

    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_BODY_BYTES) {
      return json(
        {
          error: "Your resume is too large. Please upload a PDF of 4 MB or less.",
          fieldErrors: { resume: "Resume must be 4 MB or smaller." },
        },
        413
      );
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return json({ error: "We couldn't read your submission. Please try again." }, 400);
    }

    // Spam protection: a hidden field people never see, plus a minimum fill time.
    const honeypot = form.get("website");
    const elapsed = Number(form.get("elapsedMs"));
    if (
      (typeof honeypot === "string" && honeypot.trim() !== "") ||
      !Number.isFinite(elapsed) ||
      elapsed < MIN_FILL_TIME_MS
    ) {
      return json({ error: GENERIC_REJECTION }, 400);
    }

    const { input, errors } = await parseRegistrationForm(form);
    if (!input) {
      return json({ error: "Please fix the highlighted fields.", fieldErrors: errors }, 400);
    }

    try {
      const config = getConfig();
      const salt = process.env.REGISTRATION_IP_SALT || config.eventId;
      const result = await register(
        getPool(),
        config,
        input,
        hashIp(clientIp(request), salt)
      );

      if (result.ok) {
        return json(
          {
            registrationId: result.registrationId,
            status: result.status,
            state: result.state,
          },
          201
        );
      }

      switch (result.reason) {
        case "duplicate":
          return json(
            {
              error: "This email address is already registered.",
              fieldErrors: { email: "This email address is already registered." },
            },
            409
          );
        case "full":
          return json(
            {
              error:
                "Registration is full. Both confirmed spots and the waitlist have been filled.",
              state: "full",
            },
            409
          );
        case "rate_limited":
          return json(
            { error: "Too many registrations from your network. Please try again in a few minutes." },
            429
          );
      }
    } catch (error) {
      console.error("[register] failed", error);
      if (isMissingSchema(error)) {
        return json({ error: "Registration isn't available yet. Please check back soon." }, 503);
      }
      return json(
        { error: "Something went wrong on our end. Your information is still here, so please try again." },
        500
      );
    }
  },
};
