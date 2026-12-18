/**
 * Availability & Booking Rules for a pro's services (Servi, Figma 3400:38780): days the pro isn't taking bookings,
 * how customers can book, and weekly opening hours.
 *
 * Not on gigs-service yet. Until it is, the page says so; on a local build it shows the design's sample instead.
 */
import axios from "axios";

export type Weekday = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

export const WEEKDAYS: Weekday[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

export interface DayHours {
  day: Weekday;
  open: boolean;
  /** "HH:MM", 24-hour. */
  start: string;
  end: string;
  break: { start: string; end: string } | null;
}

export interface BlockedPeriod {
  id?: number;
  /** YYYY-MM-DD, inclusive. */
  start_date: string;
  end_date: string;
  all_day: boolean;
  start_time?: string | null;
  end_time?: string | null;
  /** Only the pro sees it. */
  reason: string;
}

export interface BookingRules {
  capacity: number;
  min_duration: number;
  slot_interval: number;
  buffer: number;
  min_notice_hours: number;
  max_days_ahead: number;
}

export interface Availability {
  rules: BookingRules;
  weekly_hours: DayHours[];
  blocked_periods: BlockedPeriod[];
}

export function defaultAvailability(): Availability {
  return {
    rules: { capacity: 1, min_duration: 30, slot_interval: 30, buffer: 0, min_notice_hours: 2, max_days_ahead: 30 },
    weekly_hours: WEEKDAYS.map((day) => ({
      day,
      open: day !== "sunday",
      start: "09:00",
      end: "18:00",
      break: null,
    })),
    blocked_periods: [],
  };
}

export function getAvailability() {
  return axios.get<{ data: Availability }>("/service-availability").then((r) => r.data.data);
}

export function saveAvailability(body: Availability) {
  return axios.put<{ data: Availability }>("/service-availability", body).then((r) => r.data.data);
}

export function getBookingCalendar(month: string) {
  return axios
    .get<{ data: Record<string, number> }>("/service-bookings/calendar", { params: { month } })
    .then((r) => r.data.data ?? {});
}

/** The design's example, for a local build while the API doesn't exist. */
export function sampleAvailability(): Availability {
  const breakLunch = { start: "13:00", end: "14:00" };
  const hours: Record<Weekday, Omit<DayHours, "day">> = {
    monday: { open: true, start: "09:00", end: "19:00", break: breakLunch },
    tuesday: { open: true, start: "09:00", end: "19:00", break: breakLunch },
    wednesday: { open: true, start: "09:00", end: "19:00", break: null },
    thursday: { open: true, start: "09:00", end: "19:00", break: breakLunch },
    friday: { open: true, start: "09:00", end: "21:00", break: null },
    saturday: { open: true, start: "08:00", end: "21:00", break: null },
    sunday: { open: false, start: "09:00", end: "18:00", break: null },
  };
  const year = new Date().getFullYear();
  return {
    rules: { capacity: 2, min_duration: 30, slot_interval: 30, buffer: 10, min_notice_hours: 2, max_days_ahead: 30 },
    weekly_hours: WEEKDAYS.map((day) => ({ day, ...hours[day] })),
    blocked_periods: [
      { id: 1, start_date: `${year}-11-20`, end_date: `${year}-11-22`, all_day: true, reason: "Lagos Barbers Expo" },
      { id: 2, start_date: `${year}-11-27`, end_date: `${year}-11-27`, all_day: true, reason: "Family event" },
      { id: 3, start_date: `${year}-12-24`, end_date: `${year}-12-26`, all_day: true, reason: "Christmas break" },
    ],
  };
}

// ---- Dates and times -------------------------------------------------------------------------------------------

/** YYYY-MM-DD in local time. */
export function isoDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseIso(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function weekdayOf(date: Date): Weekday {
  return WEEKDAYS[(date.getDay() + 6) % 7];
}

export function minutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function clock(total: number) {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** What's wrong with a day's opening hours, or "" when they're fine. */
export function hoursProblem(day: DayHours) {
  if (!day.open) return "";
  if (minutes(day.end) <= minutes(day.start)) return "Closing time must be after opening time.";
  if (day.break) {
    const start = minutes(day.break.start);
    const end = minutes(day.break.end);
    if (end <= start) return "The break must end after it starts.";
    if (start < minutes(day.start) || end > minutes(day.end)) return "The break must be inside opening hours.";
  }
  return "";
}

/** Whether a period covers this day (all day or part of it). */
export function periodsOn(day: string, periods: BlockedPeriod[]) {
  return periods.filter((period) => period.start_date <= day && day <= period.end_date);
}

/**
 * The start times a customer can pick on a day: every slot_interval minutes from opening, for an appointment of
 * min_duration plus the clean-up buffer, skipping the break and any part-day block, ending by closing time.
 */
export function slotsFor(date: Date, availability: Availability): string[] {
  const hours = availability.weekly_hours.find((item) => item.day === weekdayOf(date));
  if (!hours?.open) return [];
  const day = isoDate(date);
  const blocks = periodsOn(day, availability.blocked_periods);
  if (blocks.some((block) => block.all_day)) return [];
  const { min_duration, buffer } = availability.rules;
  const step = Math.max(availability.rules.slot_interval, min_duration + buffer);
  const open = minutes(hours.start);
  const close = minutes(hours.end);
  const busy = [
    ...(hours.break ? [[minutes(hours.break.start), minutes(hours.break.end)]] : []),
    ...blocks.filter((block) => block.start_time && block.end_time).map((block) => [minutes(block.start_time!), minutes(block.end_time!)]),
  ];
  const slots: string[] = [];
  for (let start = open; start + min_duration <= close; start += step) {
    const end = start + min_duration;
    if (busy.some(([from, to]) => start < to && end > from)) continue;
    slots.push(clock(start));
  }
  return slots;
}

export function formatShort(value: string, withWeekday = true) {
  const date = parseIso(value);
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  const dayMonth = date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return withWeekday ? `${weekday}, ${dayMonth}` : dayMonth;
}

/** "20 – 22 Nov", "27 Nov", "30 Nov – 2 Dec". */
export function formatPeriod(period: BlockedPeriod) {
  if (period.start_date === period.end_date) return formatShort(period.start_date, false);
  const start = parseIso(period.start_date);
  const end = parseIso(period.end_date);
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  return sameMonth ? `${start.getDate()} – ${formatShort(period.end_date, false)}` : `${formatShort(period.start_date, false)} – ${formatShort(period.end_date, false)}`;
}
