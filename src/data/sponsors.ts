// Sponsors. Leave `sponsors` empty to show "Sponsors Coming Soon".
//
// Example (put the logo file in src/assets and import it):
//   import hopprLogo from "../assets/hoppr logo.png";
//   { name: "Hoppr", logo: hopprLogo, url: "https://www.hoppr.ai/" },

export type Sponsor = {
  name: string;
  logo: string;
  url?: string;
};

export const sponsors: Sponsor[] = [];
