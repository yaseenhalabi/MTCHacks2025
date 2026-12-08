import { type MouseEvent, useState } from "react";
import { Menu, X, ExternalLink } from "lucide-react";
import RegisterButton from "./RegisterButton";

type SectionLink = {
  id: string;
  label: string;
  external?: boolean;
};

const NAV_HEIGHT = 72;

const sectionLinks: SectionLink[] = [
  { id: "about", label: "About" },
  { id: "schedule", label: "Schedule" },
  { id: "prizes", label: "Prizes" },
  { id: "mentors", label: "Mentors" },
  { id: "faq", label: "FAQ" },
  { id: "sponsors", label: "Sponsors" },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLinkClick = (
    event: MouseEvent<HTMLAnchorElement>,
    id: string,
    external?: boolean
  ) => {
    if (external) {
      // External links will open normally, close mobile menu
      setIsMenuOpen(false);
      return;
    }

    event.preventDefault();

    const target = document.getElementById(id);
    if (!target) return;

    const scrollContainer = document.querySelector(
      ".snap-container"
    ) as HTMLElement | null;

    if (scrollContainer) {
      scrollContainer.scrollTo({
        top: Math.max(target.offsetTop - NAV_HEIGHT, 0),
        behavior: "smooth",
      });
    } else {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // Close mobile menu after clicking a link
    setIsMenuOpen(false);
  };

  return (
    <nav className="navbar" aria-label="Primary">
      {/* Desktop Navigation Links */}
      <div className="navbar-links">
        {sectionLinks.map(({ id, label, external }) => (
          <a
            key={id}
            href={external ? id : `#${id}`}
            className="navbar-link"
            onClick={(event) => handleLinkClick(event, id, external)}
            {...(external && { target: "_blank", rel: "noopener noreferrer" })}
          >
            {label}
            {external && (
              <ExternalLink size={14} style={{ marginLeft: "6px" }} />
            )}
          </a>
        ))}
      </div>

      <div className="navbar-actions">
        <RegisterButton variant="compact" />

        {/* Mobile Menu Button */}
        <button
          className="navbar-menu-button"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Toggle menu"
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Navigation Menu */}
      {isMenuOpen && (
        <div className="navbar-mobile-menu">
          {sectionLinks.map(({ id, label, external }) => (
            <a
              key={id}
              href={external ? id : `#${id}`}
              className="navbar-mobile-link"
              onClick={(event) => handleLinkClick(event, id, external)}
              {...(external && {
                target: "_blank",
                rel: "noopener noreferrer",
              })}
            >
              {label}
              {external && (
                <ExternalLink size={14} style={{ marginLeft: "6px" }} />
              )}
            </a>
          ))}
        </div>
      )}
    </nav>
  );
}
