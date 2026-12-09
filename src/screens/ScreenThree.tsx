import { useState, useEffect } from "react";
import { CalendarClock } from "lucide-react";
import * as LucideIcons from "lucide-react";
import ComingSoon from "../components/ComingSoon";
import { type ScheduleDay, scheduleDays } from "../data/scheduleData";

function parseTime(date: string, time: string): Date | null {
  const match = time.match(/(\d+):(\d+)\s*(AM|PM)/i);
  const [year, month, day] = date.split("-").map(Number);
  if (!match || !year || !month || !day) return null;
  let hour = parseInt(match[1]);
  const minute = parseInt(match[2]);
  const period = match[3].toUpperCase();
  if (period === "PM" && hour !== 12) hour += 12;
  if (period === "AM" && hour === 12) hour = 0;
  return new Date(year, month - 1, day, hour, minute);
}

function getIcon(iconName: string) {
  const iconKey = iconName
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
  const IconComponent = (
    LucideIcons as unknown as Record<string, React.ComponentType<{ size?: number }>>
  )[iconKey];
  return IconComponent || LucideIcons.Circle;
}

/** True while an event is happening. Open-ended events last until the next
 * event starts, or two hours at most. */
function isEventActive(day: ScheduleDay, index: number, now: Date): boolean {
  const item = day.items[index];
  const start = parseTime(day.date, item.startTime);
  if (!start) return false;

  if (item.endTime) {
    const end = parseTime(day.date, item.endTime);
    if (end) return now >= start && now < end;
  }

  let end = start.getTime() + 2 * 60 * 60 * 1000;
  const next = day.items[index + 1];
  const nextStart = next ? parseTime(day.date, next.startTime) : null;
  if (nextStart) end = Math.min(end, nextStart.getTime());
  return now >= start && now.getTime() < end;
}

export default function ScreenThree() {
  const [activeDayId, setActiveDayId] = useState(scheduleDays[0]?.id);
  const [currentTime, setCurrentTime] = useState(new Date());
  const currentDay =
    scheduleDays.find((day) => day.id === activeDayId) ?? scheduleDays[0];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  return (
    <section id="schedule" className="screen">
      <div className="screen-content schedule-section">
        <h1>Schedule</h1>
        {!currentDay ? (
          <ComingSoon icon={<CalendarClock size={28} />} title="Schedule Coming Soon">
            The full event timeline will be posted here once it's finalized.
          </ComingSoon>
        ) : (
          <>
            <div className="schedule-tabs">
              {scheduleDays.map((day) => (
                <button
                  key={day.id}
                  className={`schedule-tab ${
                    day.id === currentDay.id ? "schedule-tab--active" : ""
                  }`}
                  onClick={() => setActiveDayId(day.id)}
                  type="button"
                  aria-pressed={day.id === currentDay.id}
                >
                  {day.label}
                </button>
              ))}
            </div>

            <div className="schedule-day">
              <ul>
                {currentDay.items.map((item, index) => {
                  const Icon = getIcon(item.icon);
                  const isActive = isEventActive(currentDay, index, currentTime);
                  return (
                    <li key={index} className="schedule-event">
                      <div
                        className={`schedule-event-icon${
                          isActive ? " schedule-event-icon--active" : ""
                        }`}
                      >
                        <Icon size={20} />
                      </div>
                      <div className="schedule-event-details">
                        {item.startTime && (
                          <div className="schedule-event-time">
                            {item.startTime}
                            {item.endTime && ` - ${item.endTime}`}
                            {" • "}
                            {item.location}
                          </div>
                        )}
                        <div className="schedule-event-title">{item.title}</div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
