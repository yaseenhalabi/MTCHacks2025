import { Handshake } from "lucide-react";
import ComingSoon from "../components/ComingSoon";
import { sponsors } from "../data/sponsors";

export default function ScreenSix() {
  return (
    <section id="sponsors" className="screen">
      <div className="screen-content sponsors-section">
        {sponsors.length === 0 ? (
          <>
            <h1>Sponsors</h1>
            <ComingSoon icon={<Handshake size={28} />} title="Sponsors Coming Soon">
              We're lining up this year's partners. Check back soon to see who's
              supporting MTCHacks.
            </ComingSoon>
          </>
        ) : (
          <>
            <h1>Sponsored By</h1>
            <div className="sponsor-logos">
              {sponsors.map(({ name, logo, url }) =>
                url ? (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${name} website`}
                  >
                    <img src={logo} alt={name} className="sponsor-logo" />
                  </a>
                ) : (
                  <img key={name} src={logo} alt={name} className="sponsor-logo" />
                )
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
