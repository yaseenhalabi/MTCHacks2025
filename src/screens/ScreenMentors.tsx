import { ExternalLink, Users } from "lucide-react";
import ComingSoon from "../components/ComingSoon";
import { mentorBookingUrl, mentors } from "../data/mentors";

export default function ScreenMentors() {
  return (
    <section id="mentors" className="screen">
      <div className="screen-content mentors-section">
        <h1>Mentors</h1>
        {mentors.length === 0 ? (
          <ComingSoon icon={<Users size={28} />} title="Mentors Coming Soon">
            Mentors will be announced soon. Check back to see who will be helping
            teams during the event.
          </ComingSoon>
        ) : (
          <div className="mentors-grid">
            {mentors.map(({ name, role, organization, photo, url }) => {
              const body = (
                <>
                  {photo && <img src={photo} alt="" className="mentor-photo" />}
                  <h2 className="mentor-name">{name}</h2>
                  <p className="mentor-role">
                    {role}
                    {organization && ` · ${organization}`}
                  </p>
                </>
              );
              return (
                <article key={name} className="mentor-card">
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {body}
                    </a>
                  ) : (
                    body
                  )}
                </article>
              );
            })}
          </div>
        )}
        {mentorBookingUrl && mentors.length > 0 && (
          <a
            className="register-button register-button--ghost"
            href={mentorBookingUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Book a mentor <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}
