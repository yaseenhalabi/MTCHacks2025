import "./App.css";
import GrainyGradientBackground from "./components/GrainyGradientBackground";
import Navbar from "./components/Navbar";
import ScreenOne from "./screens/ScreenOne";
import ScreenTwo from "./screens/ScreenTwo";
import ScreenThree from "./screens/ScreenThree";
import ScreenFour from "./screens/ScreenFour";
import ScreenFive from "./screens/ScreenFive";
import ScreenSix from "./screens/ScreenSix";
import ScreenSeven from "./screens/ScreenSeven";
import ScreenMentors from "./screens/ScreenMentors";
import RegisterPage from "./pages/RegisterPage";
import { useViewport } from "./hooks/useViewport";
import { EVENT } from "./config/event";
import { Analytics } from "@vercel/analytics/react";

const isRegisterPage = /^\/register\/?$/.test(window.location.pathname);

function App() {
  // read viewport to trigger rerenders on size changes
  useViewport();

  if (isRegisterPage) {
    return (
      <>
        <Analytics />
        <GrainyGradientBackground />
        <RegisterPage />
      </>
    );
  }

  return (
    <>
      <Analytics />
      <Navbar />
      <GrainyGradientBackground />
      <div className="snap-container">
        <ScreenOne />
        <ScreenTwo />
        <ScreenThree />
        <ScreenSeven />
        <ScreenMentors />
        <ScreenFour />
        <ScreenFive />
        <ScreenSix />
      </div>
      <div className="follow-links">
        <a
          href={EVENT.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="follow-link"
        >
          follow us
        </a>
        <a
          href={EVENT.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="follow-link"
        >
          github
        </a>
      </div>
    </>
  );
}

export default App;
