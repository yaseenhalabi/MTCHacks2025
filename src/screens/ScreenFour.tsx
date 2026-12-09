import RegisterButton from "../components/RegisterButton";
import { REGISTRATION_COPY } from "../config/event";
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
      </div>
    </section>
  );
}
