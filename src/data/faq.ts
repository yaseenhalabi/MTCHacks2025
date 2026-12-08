export type FaqItem = {
  question: string;
  answer: string;
};

// Kept close to last year's wording. Answers marked "REVIEW" mention details
// that may change this year (days, team size, etc.) — confirm before launch.
export const faqs: FaqItem[] = [
  {
    question: "Who can join?",
    answer: "Any university student, regardless of major or skill level.",
  },
  {
    question: "Do I need to know how to code?",
    answer:
      "Not at all, MTCHacks is for everyone. Coders, designers, storytellers, and big thinkers from any background are welcome.",
  },
  {
    // REVIEW: confirm the max team size and that there's a team-finding kickoff.
    question: "Do I need a team?",
    answer:
      "You can work solo or with a team of up to 4. Don't have one yet? We'll help you find teammates at the kickoff.",
  },
  {
    // REVIEW: "by Sunday" assumes the same weekend format and deadline as last year.
    question: "What do I need to submit?",
    answer: "A demo, prototype, or pitch submitted by Sunday.",
  },
  {
    question: "I'm coming from out of town and need a place to stay.",
    answer: "TBD",
  },
  {
    question: "What can I expect?",
    answer:
      "A weekend of hacking, learning, mentorship, and fun capped off with demos, prizes, and most importantly, free food + free swag.",
  },
];
