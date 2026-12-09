import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Hourglass,
  Loader2,
  Upload,
} from "lucide-react";
import mtchackslogo from "../assets/mtchackslogo.png";
import {
  EVENT,
  REGISTRATION_COPY,
  REGISTRATION_SUCCESS,
  eventLogistics,
} from "../config/event";
import {
  type RegistrationStatus,
  setRegistrationState,
  useRegistrationState,
} from "../registration/registrationState";
import "./RegisterPage.css";

const MAX_RESUME_BYTES = 4 * 1024 * 1024; // keep in sync with api/_lib/config.ts
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;
const SUBMIT_TIMEOUT_MS = 45_000;

type Field = "fullName" | "university" | "email" | "resume";
type FieldErrors = Partial<Record<Field, string>>;
type Values = { fullName: string; university: string; email: string };

function validate(values: Values, resume: File | null): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.fullName.trim();
  const university = values.university.trim();
  const email = values.email.trim();

  if (!name) errors.fullName = "Please enter your full name.";
  else if (name.length > 100) errors.fullName = "Name must be 100 characters or fewer.";

  if (!university) errors.university = "Please enter your university.";
  else if (university.length > 150)
    errors.university = "University must be 150 characters or fewer.";

  if (!email) errors.email = "Please enter your student email address.";
  else if (email.length > 254 || !EMAIL_RE.test(email))
    errors.email = "Please enter a valid email address, like name@university.edu.";

  const resumeError = validateResume(resume);
  if (resumeError) errors.resume = resumeError;
  return errors;
}

function validateResume(file: File | null): string | undefined {
  if (!file) return undefined;
  const isPdf =
    file.name.toLowerCase().endsWith(".pdf") &&
    (file.type === "" || file.type === "application/pdf");
  if (!isPdf) return "Resume must be a PDF file.";
  if (file.size > MAX_RESUME_BYTES) return "Resume must be 4 MB or smaller.";
  if (file.size === 0) return "That file is empty.";
  return undefined;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function RegisterPage() {
  const state = useRegistrationState();
  const formId = useId();
  const mountedAt = useRef(Date.now());
  const submittingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);

  const [values, setValues] = useState<Values>({
    fullName: "",
    university: "",
    email: "",
  });
  const [resume, setResume] = useState<File | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<RegistrationStatus | null>(null);

  useEffect(() => {
    document.title = `Register · ${EVENT.fullName}`;
  }, []);

  useEffect(() => {
    if (result) successRef.current?.focus();
  }, [result]);

  const ids = {
    fullName: `${formId}-name`,
    university: `${formId}-university`,
    email: `${formId}-email`,
    resume: `${formId}-resume`,
  };

  const updateValue =
    (field: keyof Values) => (event: ChangeEvent<HTMLInputElement>) => {
      const next = { ...values, [field]: event.target.value };
      setValues(next);
      if (touched[field] || errors[field]) {
        setErrors((current) => ({ ...current, [field]: validate(next, resume)[field] }));
      }
    };

  const markTouched = (field: keyof Values) => () => {
    setTouched((current) => ({ ...current, [field]: true }));
    setErrors((current) => ({ ...current, [field]: validate(values, resume)[field] }));
  };

  const handleResumeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return; // picker cancelled: keep the current file
    const error = validateResume(file);
    setErrors((current) => ({ ...current, resume: error }));
    setResume(error ? null : file);
    event.target.value = "";
  };

  const removeResume = () => {
    setResume(null);
    setErrors((current) => ({ ...current, resume: undefined }));
    if (fileInputRef.current) fileInputRef.current.value = "";
    fileInputRef.current?.focus();
  };

  const focusFirstError = (fieldErrors: FieldErrors) => {
    const first = (["fullName", "university", "email", "resume"] as Field[]).find(
      (field) => fieldErrors[field]
    );
    if (first) document.getElementById(ids[first])?.focus();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return; // block double submits

    const fieldErrors = validate(values, resume);
    setTouched({ fullName: true, university: true, email: true, resume: true });
    setErrors(fieldErrors);
    if (Object.values(fieldErrors).some(Boolean)) {
      setFormError(null);
      focusFirstError(fieldErrors);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setFormError(null);

    const body = new FormData(event.currentTarget);
    body.set("fullName", values.fullName.trim());
    body.set("university", values.university.trim());
    body.set("email", values.email.trim());
    body.delete("resume");
    if (resume) body.set("resume", resume, resume.name);
    body.set("elapsedMs", String(Date.now() - mountedAt.current));

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), SUBMIT_TIMEOUT_MS);

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        body,
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && (data.status === "confirmed" || data.status === "waitlisted")) {
        if (data.state) setRegistrationState(data.state);
        setResult(data.status);
        return;
      }

      if (data.state === "full") setRegistrationState("full");
      if (data.fieldErrors) {
        setErrors((current) => ({ ...current, ...data.fieldErrors }));
        focusFirstError(data.fieldErrors);
      } else {
        window.requestAnimationFrame(() => bannerRef.current?.focus());
      }
      setFormError(
        data.error ??
          "Something went wrong on our end. Your information is still here, so please try again."
      );
    } catch {
      setFormError(
        controller.signal.aborted
          ? "The request timed out. Check your connection and try again. Your information is still here."
          : "We couldn't reach the server. Check your connection and try again. Your information is still here."
      );
      window.requestAnimationFrame(() => bannerRef.current?.focus());
    } finally {
      window.clearTimeout(timeout);
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const describedBy = (field: Field, hint?: boolean) =>
    [hint ? `${ids[field]}-hint` : "", errors[field] ? `${ids[field]}-error` : ""]
      .filter(Boolean)
      .join(" ") || undefined;

  const showError = (field: Field) => Boolean(errors[field]);
  const isWaitlist = state === "waitlist";
  const isFull = state === "full" && !result;

  return (
    <div className="register-page">
      <header className="register-header">
        <a className="register-back" href="/">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to {EVENT.fullName}
        </a>
      </header>

      <main className="register-main">
        <div className="register-intro">
          <a href="/" aria-label={`${EVENT.fullName} home`}>
            <img src={mtchackslogo} alt={`${EVENT.name} logo`} className="register-logo" />
          </a>
          {state && !result && (
            <span className={`status-pill status-pill--${state}`}>
              {REGISTRATION_COPY[state].badge}
            </span>
          )}
          <p className="register-edition">{EVENT.fullName}</p>
          <h1>{isWaitlist ? "Join the Waitlist" : "Register"}</h1>
          <p className="register-logistics">{eventLogistics()}</p>
        </div>

        <section className="register-card" aria-live="polite">
          {result ? (
            <div className="register-result">
              <div className={`register-result-icon register-result-icon--${result}`}>
                {result === "confirmed" ? (
                  <CheckCircle2 size={36} aria-hidden="true" />
                ) : (
                  <Hourglass size={34} aria-hidden="true" />
                )}
              </div>
              <h2 ref={successRef} tabIndex={-1}>
                {REGISTRATION_SUCCESS[result].title}
              </h2>
              <p>{REGISTRATION_SUCCESS[result].body}</p>
              <p className="register-dropout">
                {result === "confirmed" ? "Can't make it anymore? " : "No longer interested? "}
                Email <a href={`mailto:${EVENT.contactEmail}`}>{EVENT.contactEmail}</a>{" "}
                {result === "confirmed"
                  ? "so we can give your spot to someone on the waitlist."
                  : "and we'll take you off the waitlist."}
              </p>
              <a className="register-button" href="/">
                Back to home
              </a>
            </div>
          ) : isFull ? (
            <div className="register-result">
              <div className="register-result-icon register-result-icon--full">
                <AlertCircle size={34} aria-hidden="true" />
              </div>
              <h2>Registration Full</h2>
              <p>{REGISTRATION_COPY.full.detail}</p>
              <a className="register-button" href="/">
                Back to home
              </a>
            </div>
          ) : (
            <form className="register-form" onSubmit={handleSubmit} noValidate>
              <p className="register-form-note">
                {isWaitlist
                  ? REGISTRATION_COPY.waitlist.detail
                  : "It takes about a minute. Spots are first-come, first-served."}{" "}
                Fields marked <span className="field-tag">Required</span> must be filled in.
              </p>

              {formError && (
                <div className="form-error" role="alert" tabIndex={-1} ref={bannerRef}>
                  <AlertCircle size={18} aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <div className={`field${showError("fullName") ? " field--invalid" : ""}`}>
                <label htmlFor={ids.fullName}>
                  Full name <span className="field-tag">Required</span>
                </label>
                <input
                  id={ids.fullName}
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  required
                  aria-required="true"
                  aria-invalid={showError("fullName")}
                  aria-describedby={describedBy("fullName")}
                  value={values.fullName}
                  onChange={updateValue("fullName")}
                  onBlur={markTouched("fullName")}
                />
                {errors.fullName && (
                  <p className="field-error" id={`${ids.fullName}-error`}>
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className={`field${showError("university") ? " field--invalid" : ""}`}>
                <label htmlFor={ids.university}>
                  University <span className="field-tag">Required</span>
                </label>
                <input
                  id={ids.university}
                  name="university"
                  type="text"
                  autoComplete="organization"
                  maxLength={150}
                  required
                  aria-required="true"
                  aria-invalid={showError("university")}
                  aria-describedby={describedBy("university")}
                  value={values.university}
                  onChange={updateValue("university")}
                  onBlur={markTouched("university")}
                />
                {errors.university && (
                  <p className="field-error" id={`${ids.university}-error`}>
                    {errors.university}
                  </p>
                )}
              </div>

              <div className={`field${showError("email") ? " field--invalid" : ""}`}>
                <label htmlFor={ids.email}>
                  Student email address <span className="field-tag">Required</span>
                </label>
                <p className="field-hint" id={`${ids.email}-hint`}>
                  The email address your university gave you.
                </p>
                <input
                  id={ids.email}
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={254}
                  required
                  aria-required="true"
                  aria-invalid={showError("email")}
                  aria-describedby={describedBy("email", true)}
                  value={values.email}
                  onChange={updateValue("email")}
                  onBlur={markTouched("email")}
                />
                {errors.email && (
                  <p className="field-error" id={`${ids.email}-error`}>
                    {errors.email}
                  </p>
                )}
              </div>

              <div className={`field${showError("resume") ? " field--invalid" : ""}`}>
                <span className="field-label" id={`${ids.resume}-label`}>
                  Resume <span className="field-tag field-tag--optional">Optional</span>
                </span>
                <p className="field-hint" id={`${ids.resume}-hint`}>
                  PDF only, up to 4 MB.
                </p>
                <input
                  ref={fileInputRef}
                  id={ids.resume}
                  name="resume"
                  type="file"
                  accept="application/pdf,.pdf"
                  className="file-input"
                  tabIndex={resume ? -1 : 0}
                  aria-labelledby={`${ids.resume}-label`}
                  aria-describedby={describedBy("resume", true)}
                  aria-invalid={showError("resume")}
                  onChange={handleResumeChange}
                />
                {resume ? (
                  <div className="file-chip">
                    <FileText size={20} aria-hidden="true" />
                    <div className="file-chip-text">
                      <span className="file-chip-name">{resume.name}</span>
                      <span className="file-chip-size">{formatBytes(resume.size)}</span>
                    </div>
                    <button
                      type="button"
                      className="file-action"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={submitting}
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      className="file-action"
                      onClick={removeResume}
                      disabled={submitting}
                      aria-label={`Remove ${resume.name}`}
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label htmlFor={ids.resume} className="file-button">
                    <Upload size={18} aria-hidden="true" />
                    Choose PDF
                  </label>
                )}
                {errors.resume && (
                  <p className="field-error" id={`${ids.resume}-error`}>
                    {errors.resume}
                  </p>
                )}
              </div>

              {/* Spam trap: hidden from people, often filled in by bots. */}
              <div className="hp-field" aria-hidden="true">
                <label htmlFor={`${formId}-website`}>Website</label>
                <input
                  id={`${formId}-website`}
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <button
                type="submit"
                className="register-button register-submit"
                disabled={submitting}
                aria-busy={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="spin" aria-hidden="true" />
                    Submitting…
                  </>
                ) : isWaitlist ? (
                  "Join Waitlist"
                ) : (
                  "Register"
                )}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
