import { useEffect, useState } from "react";
import MainTitle from "../MainTitle";
import mtchackslogo from "../assets/mtchackslogo.png";
import { useViewport } from "../hooks/useViewport";
import { ChevronDown } from "lucide-react";
import RegisterButton from "../components/RegisterButton";
import { EVENT, REGISTRATION_COPY, eventLogistics } from "../config/event";
import { useRegistrationState } from "../registration/registrationState";

export default function ScreenOne() {
  const { width, height } = useViewport();
  const [showArrow, setShowArrow] = useState(true);
  const registrationState = useRegistrationState();
  const isMobile = width <= 768;
  // Leave room for the registration call to action on short screens.
  const logoWidth = Math.min(isMobile ? width / 2 : width / 4, height * 0.55);

  useEffect(() => {
    const handleScroll = () => {
      const scrollContainer = document.querySelector(".snap-container");
      if (scrollContainer && scrollContainer.scrollTop > 0) {
        setShowArrow(false);
      }
    };

    const scrollContainer = document.querySelector(".snap-container");
    if (scrollContainer) {
      scrollContainer.addEventListener("scroll", handleScroll, {
        passive: true,
      });
      handleScroll(); // Initial check
    }

    return () => {
      if (scrollContainer) {
        scrollContainer.removeEventListener("scroll", handleScroll);
      }
    };
  }, []);

  return (
    <section id="home" className="screen">
      <div className="hero">
        <div className="main-title-wrapper">
          <h1 className="visually-hidden">{EVENT.fullName}</h1>
          <MainTitle src={mtchackslogo} alt="mtc hacks logo" width={logoWidth} />
        </div>
        <div className="hero-cta">
          <p className="hero-edition">{EVENT.year}</p>
          {registrationState && (
            <span className={`status-pill status-pill--${registrationState}`}>
              {REGISTRATION_COPY[registrationState].badge}
            </span>
          )}
          <p className="hero-logistics">{eventLogistics()}</p>
          <RegisterButton />
        </div>
      </div>
      {showArrow && (
        <div className="scroll-indicator" aria-hidden="true">
          <ChevronDown size={32} />
        </div>
      )}
    </section>
  );
}
