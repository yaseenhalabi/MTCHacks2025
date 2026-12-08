import { Trophy, Medal, Award } from "lucide-react";
import ComingSoon from "../components/ComingSoon";
import { prizes, prizesIntro, type Prize } from "../data/prizes";

const icons: Record<Prize["icon"], React.ReactNode> = {
  medal: <Medal size={48} />,
  trophy: <Trophy size={48} />,
  award: <Award size={48} />,
};

export default function ScreenSeven() {
  return (
    <section id="prizes" className="screen">
      <div className="screen-content prizes-section">
        <h1>Prizes</h1>
        {prizes.length === 0 ? (
          <ComingSoon icon={<Trophy size={28} />} title="Prizes Coming Soon">
            Prize categories and amounts will be announced closer to the event.
          </ComingSoon>
        ) : (
          <>
            {prizesIntro && <p className="prizes-intro">{prizesIntro}</p>}
            <div className="prizes-grid">
              {prizes.map(({ title, amount, icon }) => (
                <article key={title} className="prize-card">
                  <div className="prize-icon">{icons[icon]}</div>
                  <h2 className="prize-title">{title}</h2>
                  <span className="prize-amount">{amount}</span>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
