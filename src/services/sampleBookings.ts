/**
 * Sample Servi bookings, so the whole flow can be walked through on the test site before the server has bookings: book and pay as the
 * client, then answer, check in and finish as the pro. They live in this browser only, and nothing in them is real. Never in production.
 *
 * They follow the same steps the API is asked for, so the screens call the same functions for a sample and a real booking.
 */
import { AxiosError, type AxiosResponse } from "axios";
import { FEATURE_PREVIEWS } from "../config/previews";
import { isMissingRoute } from "../utils/missingRoute";
import { isoDate, slotsFor, type Availability } from "./serviceAvailability";
import { parseServiceDuration } from "../utils/serviceDuration";
import type {
  BookingPro,
  BookingStatus,
  CancelReason,
  DeclineReason,
  PaymentMethod,
  ReportReason,
  ServiceBooking,
  SlotDay,
} from "./serviceBookings";

const BOOKINGS_KEY = "noun-servi-sample-bookings";
const AVAILABILITY_KEY = "noun-servi-sample-availability";
const ID_PREFIX = "sample-";

/**
 * How long a sample pro has to answer before the booking expires and the client is refunded. The real rule is the team's to
 * decide (question 1 in the backend doc); an hour leaves time to walk the flow through.
 */
export const SAMPLE_REPLY_MINUTES = 60;

/** What every sample client tells their pro. A real PIN is made by the server and only sent to the client. */
export const SAMPLE_PIN = "4829";

export function isSampleBooking(id: string | number) {
  return FEATURE_PREVIEWS && String(id).startsWith(ID_PREFIX);
}

let knownMissing = false;

/** The server has said it has no bookings: until the page is reloaded, the samples don't wait for it again. */
export function noteBookingsMissing(missing = true) {
  knownMissing = missing;
}

export function bookingsKnownMissing() {
  return FEATURE_PREVIEWS && knownMissing;
}

/**
 * Whether a failed booking list should show the samples: the server has no such route, or it didn't answer (a timeout or a server error)
 * and samples have been made here. A slow server mustn't hold up a sample; with none made, the failure is shown.
 */
export function showsSamplesFor(error: unknown) {
  if (!FEATURE_PREVIEWS) return false;
  if (isMissingRoute(error)) {
    noteBookingsMissing();
    return true;
  }
  const status = error instanceof AxiosError ? error.response?.status : undefined;
  return error instanceof AxiosError && (status === undefined || status >= 500) && sampleBookings().length > 0;
}

// Kept here too, for a browser that blocks storage.
const memory: Record<string, string> = {};

function read<T>(key: string, fallback: T): T {
  let text = memory[key];
  try {
    text = localStorage.getItem(key) ?? text;
  } catch {
    // Storage is blocked: the copy above has to do.
  }
  try {
    return text ? (JSON.parse(text) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  memory[key] = JSON.stringify(value);
  try {
    localStorage.setItem(key, memory[key]);
  } catch {
    // Storage is blocked or full.
  }
}

/** Every sample booking in this browser, soonest first. */
export function sampleBookings(): ServiceBooking[] {
  if (!FEATURE_PREVIEWS) return [];
  const stored = read<ServiceBooking[]>(BOOKINGS_KEY, []);
  const list = stored.map(expireIfUnanswered);
  // What the server's expiry job would have done: save it, so both sides see the same thing.
  if (list.some((item, index) => item !== stored[index])) write(BOOKINGS_KEY, list);
  return [...list].sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at));
}

/** A pending booking past its reply time: expired, and the client refunded in full. */
function expireIfUnanswered(booking: ServiceBooking): ServiceBooking {
  if (booking.status !== "pending" || !booking.respond_by || Date.parse(booking.respond_by) > Date.now()) return booking;
  const at = booking.respond_by;
  return {
    ...booking,
    status: "expired",
    expired_at: at,
    refund: { amount: booking.amount, reference: "SAMPLE-REFUND", credited_at: at },
    open_slots: otherTimes(booking.start_at),
  };
}

/** A booking already made in this browser: its start, and how long it lasts (the sample's shortest length when not known). */
export type TakenTime = string | { start_at: string; duration_minutes?: number | null };

/**
 * The open times on the next `days` days from the sample hours, sized to the service: a 3-hour service starts at most every
 * 3 hours (plus the buffer), and a time is taken when it overlaps a booking already made in this browser, not only when
 * it starts at the same minute. A service of a day or longer starts once a day, at opening time.
 *
 * These are the same sample hours for every pro (QA, 1 Dec 2026): a pro's real hours and free times need the server
 * (PUT /service-availability and GET /services/{id}/slots).
 */
export function sampleSlotDays(availability: Availability, taken: TakenTime[], days = 14, serviceMinutes?: number | null): SlotDay[] {
  const { min_notice_hours: notice, max_days_ahead: ahead } = availability.rules;
  const length = serviceMinutes && serviceMinutes > 0 ? serviceMinutes : availability.rules.min_duration;
  const wholeDay = length >= 24 * 60;
  const sized: Availability = {
    ...availability,
    rules: wholeDay
      ? { ...availability.rules, min_duration: 60, slot_interval: 24 * 60 }
      : { ...availability.rules, min_duration: length },
  };
  const booked = taken.map((item) => {
    const start = Date.parse(typeof item === "string" ? item : item.start_at);
    const minutes = (typeof item === "string" ? null : item.duration_minutes) || availability.rules.min_duration;
    return [start, start + minutes * 60_000];
  });
  const earliest = Date.now() + notice * 3_600_000;
  const latest = Date.now() + ahead * 86_400_000;
  const now = new Date();
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + index);
    const slots = slotsFor(date, sized)
      .map((time) => {
        const [hour, minute] = time.split(":").map(Number);
        return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute);
      })
      .filter((start) => start.getTime() >= earliest && start.getTime() <= latest)
      .map((start) => {
        const from = start.getTime();
        const to = from + (wholeDay ? length : sized.rules.min_duration) * 60_000;
        return { start_at: start.toISOString(), available: !booked.some(([s, e]) => from < e && to > s) };
      });
    return { date: isoDate(date), slots };
  });
}

/** A service's stored length ("1 Hour", "90 Minutes", "2 Days") in minutes, or null when it doesn't say. */
export function serviceMinutes(duration: string | null | undefined): number | null {
  const parsed = parseServiceDuration(duration);
  if (!parsed) return null;
  const per: Record<string, number> = { Minutes: 1, Hours: 60, Days: 24 * 60, Weeks: 7 * 24 * 60, Months: 30 * 24 * 60 };
  return parsed.value > 0 ? parsed.value * per[parsed.unit] : null;
}

/** Sample bookings waiting for the pro's answer. */
export function samplePendingCount() {
  return sampleBookings().filter((item) => item.status === "pending").length;
}

export function clearSampleBookings() {
  write(BOOKINGS_KEY, []);
}

/** The hours set on the availability page while there's nowhere to save them. */
export function savedSampleAvailability(): Availability | null {
  return FEATURE_PREVIEWS ? read<Availability | null>(AVAILABILITY_KEY, null) : null;
}

export function saveSampleAvailability(value: Availability) {
  write(AVAILABILITY_KEY, value);
}

function refuse(status: number, message: string): never {
  throw new AxiosError(message, undefined, undefined, undefined, { status, data: { message } } as AxiosResponse);
}

export function getSampleBooking(id: string | number): ServiceBooking {
  return sampleBookings().find((item) => item.id === id) ?? refuse(404, "This sample booking isn’t in this browser.");
}

export interface SampleBookingRequest {
  service: { id?: number; title: string };
  pro: BookingPro;
  client: { name: string; username?: string; avatar?: string | null };
  start_at: string;
  duration_minutes: number;
  amount: number;
  note: string;
  payment_method?: PaymentMethod;
}

/** Book and pay: the payment is pretend, and the booking waits for the pro. A taken slot is refused, as the server would. */
export function createSampleBooking(request: SampleBookingRequest): ServiceBooking {
  const list = sampleBookings();
  const clash = list.some(
    (item) => item.pro?.id === request.pro.id && item.start_at === request.start_at && !["declined", "cancelled", "expired"].includes(item.status),
  );
  if (clash) refuse(409, "That time was just booked. Please pick another.");
  const next = Math.max(1000, ...list.map((item) => Number(String(item.id).slice(ID_PREFIX.length)) || 0)) + 1;
  const now = Date.now();
  const booking: ServiceBooking = {
    ...request,
    id: `${ID_PREFIX}${next}`,
    reference: `#SAMPLE-${next}`,
    status: "pending",
    paid_at: new Date(now).toISOString(),
    respond_by: new Date(now + SAMPLE_REPLY_MINUTES * 60_000).toISOString(),
  };
  write(BOOKINGS_KEY, [...list, booking]);
  return booking;
}

function from(booking: ServiceBooking, ...allowed: BookingStatus[]) {
  if (!allowed.includes(booking.status)) refuse(409, "This booking has moved on. Please refresh the page.");
}

/** Another two times after a decline: the same time on each of the next two days. */
function otherTimes(startAt: string) {
  return [1, 2].map((days) => {
    const date = new Date(Math.max(Date.parse(startAt), Date.now()));
    date.setDate(date.getDate() + days);
    return date.toISOString();
  });
}

type ActionBody = {
  pin?: string;
  start_at?: string;
  note?: string;
  reason?: DeclineReason | CancelReason | ReportReason;
  message?: string;
  accept?: boolean;
  /** report: which side is reporting. The server knows from the sign-in; a sample is both sides in one browser. */
  by?: "client" | "pro";
};

/** The refund a cancelled or expired sample would get: all of it, until the team decides otherwise. */
function refundOf(booking: ServiceBooking, at: string) {
  return { amount: booking.amount, reference: "SAMPLE-REFUND", credited_at: at };
}

/** What the server would answer to an action on a booking. */
export async function actOnSampleBooking(id: string | number, action: string, body: ActionBody = {}): Promise<ServiceBooking> {
  const booking = getSampleBooking(id);
  const now = new Date().toISOString();
  let change: Partial<ServiceBooking>;
  switch (action) {
    case "accept":
      from(booking, "pending");
      if (booking.respond_by && Date.parse(booking.respond_by) <= Date.now()) refuse(409, "The time to answer this booking has passed.");
      change = { status: "confirmed", accepted_at: now, pin: SAMPLE_PIN, respond_by: null };
      break;
    case "cancel":
      from(booking, "awaiting_payment", "pending");
      change = {
        status: "cancelled",
        cancelled_at: now,
        cancelled_by: "client",
        cancel_reason: body.reason as CancelReason,
        cancel_message: body.message || null,
        refund: booking.status === "awaiting_payment" ? null : refundOf(booking, now),
        pin: null,
        respond_by: null,
      };
      break;
    case "report":
      from(booking, "confirmed", "in_progress", "completed");
      if (booking.report) refuse(409, "A problem has already been reported on this booking.");
      change = {
        report: { reason: body.reason as ReportReason, message: body.message || null, by: body.by ?? "client", created_at: now, status: "open" },
      };
      break;
    case "suggest":
      from(booking, "pending", "confirmed", "time_suggested");
      change = { status: "time_suggested", suggested_start_at: body.start_at, suggestion_note: body.note || null, pin: null };
      break;
    case "suggestion":
      from(booking, "time_suggested");
      // Turning the new time down cancels and refunds, until the team decides otherwise (question 6 in the backend doc).
      change =
        body.accept === false
          ? {
              status: "cancelled",
              cancelled_at: now,
              cancelled_by: "client",
              cancel_reason: "declined_new_time",
              suggested_start_at: null,
              suggestion_note: null,
              refund: refundOf(booking, now),
              pin: null,
            }
          : { status: "confirmed", start_at: booking.suggested_start_at ?? booking.start_at, suggested_start_at: null, suggestion_note: null, accepted_at: now, pin: SAMPLE_PIN };
      break;
    case "decline":
      from(booking, "pending", "confirmed", "time_suggested");
      change = {
        status: "declined",
        declined_at: now,
        decline_reason: body.reason as DeclineReason,
        decline_message: body.message || null,
        refund: { amount: booking.amount, reference: "SAMPLE-REFUND", credited_at: now },
        open_slots: otherTimes(booking.start_at),
        suggested_start_at: null,
        suggestion_note: null,
        pin: null,
      };
      break;
    case "rebook":
      from(booking, "declined", "expired");
      change = {
        status: "pending",
        start_at: body.start_at,
        paid_at: now,
        respond_by: new Date(Date.now() + SAMPLE_REPLY_MINUTES * 60_000).toISOString(),
        declined_at: null,
        decline_reason: null,
        decline_message: null,
        expired_at: null,
        refund: null,
        open_slots: [],
        accepted_at: null,
      };
      break;
    case "check-in":
      from(booking, "confirmed");
      if (body.pin !== booking.pin) refuse(422, "The PIN is wrong.");
      change = { status: "in_progress", checked_in_at: now };
      break;
    case "complete":
      from(booking, "in_progress");
      change = { status: "completed", completed_at: now };
      break;
    case "release":
      from(booking, "completed");
      change = { released_at: now };
      break;
    default:
      refuse(404, "Unknown action.");
  }
  const updated = { ...booking, ...change };
  write(BOOKINGS_KEY, sampleBookings().map((item) => (item.id === booking.id ? updated : item)));
  return updated;
}
