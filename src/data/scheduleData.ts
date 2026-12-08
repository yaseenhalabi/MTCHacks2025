// Event schedule. Leave `scheduleDays` empty to show "Schedule Coming Soon".
//
// Example day (one tab):
// {
//   id: "friday",
//   label: "Friday 10/30",
//   date: "2027-10-30",          // used to highlight the event happening now
//   items: [
//     { title: "Opening Ceremony", startTime: "6:30 PM", endTime: "7:00 PM",
//       icon: "flag", location: "CIF 4031" },
//   ],
// }
//
// `icon` is any lucide icon name in kebab-case (https://lucide.dev/icons).

export type ScheduleEvent = {
  title: string;
  startTime: string; // "6:30 PM"
  endTime: string; // "" if open-ended
  icon: string;
  location: string;
};

export type ScheduleDay = {
  id: string;
  label: string;
  /** YYYY-MM-DD in the event's local time zone */
  date: string;
  items: ScheduleEvent[];
};

export const scheduleDays: ScheduleDay[] = [];
