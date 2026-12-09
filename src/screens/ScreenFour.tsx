import RegisterButton from "../components/RegisterButton";
import { EVENT, REGISTRATION_COPY } from "../config/event";
import { useRegistrationState } from "../registration/registrationState";

export default function ScreenFour() {
  const state = useRegistrationState();
  return (
    <section id="participate" className="screen">
      <div className="screen-content participate-section">
        <h1>Participate</h1>
        {state && (
          <span className={`status-pill status-pill--${state}`}>
            {REGISTRATION_COPY[state].badge}
          </span>
        )}
        <p className="apply-deadline">
          {state
            ? REGISTRATION_COPY[state].detail
            : "Spots are first-come, first-served."}
        </p>
        <RegisterButton />
        <p className="participate-dropout">
          Already registered and can't make it? Email{" "}
          <a href={`mailto:${EVENT.contactEmail}`}>{EVENT.contactEmail}</a> so we
          can give your spot to someone on the waitlist.
        </p>
      </div>
    </section>
  );
}
