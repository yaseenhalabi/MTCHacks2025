// Prizes. Leave `prizes` empty to show "Prizes Coming Soon".
//
// Example:
//   { title: "1st Place", amount: "$1,000", icon: "medal" },
// `icon` is "medal" | "trophy" | "award".

export type Prize = {
  title: string;
  amount: string;
  icon: "medal" | "trophy" | "award";
};

/** Optional sentence shown above the prize cards, e.g. how tracks work. */
export const prizesIntro = "";

export const prizes: Prize[] = [];
