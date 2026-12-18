/**
 * A booking of a pro's service (Servi), on both sides of it:
 * - the pro's day (Figma 2740:23411), and managing one booking (2745:25536 "Manage Booking Action", 2744:25001 "Suggest New Time");
 * - the client's appointment pass (2740:23857), and what they see when the pro couldn't take it (2745:25863).
 *
 * Not on gigs-service yet: today a Servi booking is only a "hiring" chat message.
 * The PIN is only ever sent to the client, and money fields are the backend's: the screens never work them out.
 * On a local build or the test site, the id "demo" shows the design's example, and bookings made there are samples (sampleBookings.ts).
 */
import axios from "axios";
import { FEATURE_PREVIEWS } from "../config/previews";
import { actOnSampleBooking, getSampleBooking, isSampleBooking } from "./sampleBookings";

// Every endpoint here is listed for the backend in "Servi: what's missing before it works end to end" (30 Nov 2026), so the
// screens connect as soon as it exists. Until then the test site runs them on sample bookings (sampleBookings.ts).

/**
 * awaiting_payment: booked, but the card or transfer hasn't been confirmed yet; the slot is held until `payment_expires_at`.
 * expired: the pro didn't answer by `respond_by`, so the client was refunded.
 */
export type BookingStatus =
  | "awaiting_payment"
  | "pending"
  | "confirmed"
  | "in_progress"
  | "time_suggested"
  | "declined"
  | "cancelled"
  | "expired"
  | "completed";

export type PaymentMethod = "transfer" | "card" | "wallet";

/**
 * What the signed-in person may do to this booking now. The server decides (its rules on cancelling, reporting and the rest),
 * so the screens don't change when a rule does. Without it, the screens fall back to `allowedFallback`.
 */
export interface BookingActions {
  pay?: boolean;
  cancel?: boolean;
  decline_suggestion?: boolean;
  report?: boolean;
  accept?: boolean;
  suggest?: boolean;
  decline?: boolean;
  check_in?: boolean;
  complete?: boolean;
  release?: boolean;
  rebook?: boolean;
}

export interface BookingReport {
  reason: ReportReason;
  message?: string | null;
  by: "client" | "pro";
  created_at: string;
  /** open: support is looking into it. resolved: `outcome` says what was decided. */
  status: "open" | "resolved";
  outcome?: string | null;
}

export interface BookingPro {
  id?: number;
  name: string;
  username?: string;
  avatar?: string | null;
  headline?: string | null;
  verified?: boolean;
  rating?: number | null;
  completed_bookings?: number | null;
  /** Where the appointment is, when it's at the pro's place. */
  venue?: { name?: string | null; address: string; notes?: { title: string; body: string }[] } | null;
}

export interface ServiceBooking {
  id: number | string;
  /** "#NOUN-LK-300". */
  reference: string;
  status: BookingStatus;
  service: { id?: number; title: string };
  client: {
    name: string;
    username?: string;
    avatar?: string | null;
    location?: string | null;
    /** Bookings this client has had with this pro. */
    previous_visits?: number;
    rating?: number | null;
  };
  /** ISO date-time of the booked slot. */
  start_at: string;
  /** Naira held in escrow for this booking. */
  amount: number;
  /** Set once a new time has been suggested. */
  suggested_start_at?: string | null;
  /** What the pro said with the new time. */
  suggestion_note?: string | null;
  /** Which side of the booking the signed-in person is on. */
  viewer?: "pro" | "client";
  pro?: BookingPro;
  duration_minutes?: number | null;
  /** What the client asked for. */
  note?: string | null;
  /** The client's check-in code. Never sent to the pro. */
  pin?: string | null;
  /** When a pending booking stops waiting for the pro. */
  respond_by?: string | null;
  paid_at?: string | null;
  accepted_at?: string | null;
  checked_in_at?: string | null;
  completed_at?: string | null;
  /** When the client approved and escrow was paid out. */
  released_at?: string | null;
  declined_at?: string | null;
  decline_reason?: DeclineReason | null;
  decline_message?: string | null;
  refund?: { amount: number; reference?: string | null; credited_at?: string | null } | null;
  /** Other times with the same pro, after a decline (ISO). */
  open_slots?: string[];
  payment_method?: PaymentMethod | null;
  /** awaiting_payment: when the held slot is let go if the payment hasn't arrived. */
  payment_expires_at?: string | null;
  cancelled_at?: string | null;
  /** Who cancelled: the client, the pro, or the system (an unpaid booking, for example). */
  cancelled_by?: "client" | "pro" | "system" | null;
  cancel_reason?: CancelReason | null;
  cancel_message?: string | null;
  expired_at?: string | null;
  /** A problem either side reported. */
  report?: BookingReport | null;
  /** completed: when the money goes to the pro if the client does nothing. */
  auto_release_at?: string | null;
  /** What the signed-in person may do now. */
  can?: BookingActions;
}

/** One day of a service's open times. */
export interface SlotDay {
  /** YYYY-MM-DD, in Lagos time. */
  date: string;
  slots: { start_at: string; available: boolean }[];
}

/** For a card or transfer: what the ALATPay window needs (the same shape as Bring your client's). */
export interface BookingCheckout {
  reference: string;
  amount: number;
}

export const DECLINE_REASONS = [
  { value: "power", title: "Generator / power issues", body: "Generator servicing, fuel queue, or a sudden blackout." },
  { value: "running_late", title: "Running too late", body: "An earlier customer is taking longer than planned." },
  { value: "personal", title: "Personal emergency", body: "You need to step away unexpectedly." },
  { value: "equipment", title: "Equipment repair", body: "Cleaning or fixing tools, or equipment that broke down." },
  { value: "other", title: "Other reason", body: "Say what happened in the message below." },
] as const;

export type DeclineReason = (typeof DECLINE_REASONS)[number]["value"];

/** Why the client cancels. "declined_new_time" and "unpaid" are set by the server, not chosen. */
export const CANCEL_REASONS = [
  { value: "changed_plans", title: "My plans changed" },
  { value: "wrong_time", title: "I booked the wrong time" },
  { value: "found_another", title: "I found another pro" },
  { value: "other", title: "Another reason" },
] as const;

export type CancelReason = (typeof CANCEL_REASONS)[number]["value"] | "declined_new_time" | "unpaid";

export const REPORT_REASONS = [
  { value: "no_show", title: "They didn’t turn up", sides: ["client", "pro"] },
  { value: "late", title: "They were very late", sides: ["client", "pro"] },
  { value: "not_as_agreed", title: "The work wasn’t what we agreed", sides: ["client"] },
  { value: "safety", title: "I felt unsafe", sides: ["client", "pro"] },
  { value: "other", title: "Something else", sides: ["client", "pro"] },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

/**
 * What a booking's status allows when the server hasn't said (a sample, the demo, or an older answer). The server's `can`
 * wins: these are only the plain cases, so a rule the team hasn't decided (cancelling a confirmed booking) stays off.
 */
export function allowedFallback(booking: ServiceBooking, action: keyof BookingActions): boolean {
  const status = booking.status;
  const reported = Boolean(booking.report);
  switch (action) {
    case "pay":
      return status === "awaiting_payment";
    case "cancel":
      return status === "awaiting_payment" || status === "pending";
    case "decline_suggestion":
      return status === "time_suggested";
    case "report":
      return !reported && (status === "confirmed" || status === "in_progress" || (status === "completed" && !booking.released_at));
    case "accept":
      return status === "pending";
    case "suggest":
    case "decline":
      return status === "pending" || status === "confirmed" || status === "time_suggested";
    case "check_in":
      return status === "confirmed";
    case "complete":
      return status === "in_progress";
    case "release":
      return status === "completed" && !booking.released_at && !reported;
    case "rebook":
      return status === "declined" || status === "expired";
  }
}

/** Whether the signed-in person may do this now: the server's word when it gave one. */
export function allowed(booking: ServiceBooking | null | undefined, action: keyof BookingActions): boolean {
  if (!booking) return false;
  const said = booking.can?.[action];
  return typeof said === "boolean" ? said : allowedFallback(booking, action);
}

export const DEMO_BOOKING_ID = "demo";

export function isDemoBooking(id: string) {
  return FEATURE_PREVIEWS && id === DEMO_BOOKING_ID;
}

/** One booking. The demo booking is in whatever state the screen asking for it is about. */
export async function getBooking(id: string, demoStatus: BookingStatus = "pending") {
  if (isDemoBooking(id)) return demoBooking(demoStatus);
  if (isSampleBooking(id)) return getSampleBooking(id);
  return axios.get<{ data: ServiceBooking }>(`/service-bookings/${encodeURIComponent(id)}`).then((r) => r.data.data);
}

/** The pro's appointments on a day (YYYY-MM-DD), in time order. */
export function getProBookings(date: string) {
  return axios
    .get<{ data: ServiceBooking[] }>("/service-bookings", { params: { role: "pro", date } })
    .then((r) => [...(r.data.data ?? [])].sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at)));
}

/** The client's own bookings, soonest first. */
export function getClientBookings() {
  return axios
    .get<{ data: ServiceBooking[] }>("/service-bookings", { params: { role: "client" } })
    .then((r) => [...(r.data.data ?? [])].sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at)));
}

function act(id: string | number, action: string, body?: object) {
  if (isSampleBooking(id)) return actOnSampleBooking(id, action, body);
  return axios.post<{ data: ServiceBooking }>(`/service-bookings/${encodeURIComponent(String(id))}/${action}`, body).then((r) => r.data.data);
}

/** Pro: take the booking. */
export const acceptBooking = (id: string | number) => act(id, "accept");
/** Pro: the client has arrived and given their PIN. */
export const checkInBooking = (id: string | number, pin: string) => act(id, "check-in", { pin });
/** Pro: the work is done. */
export const completeBooking = (id: string | number) => act(id, "complete");
/** Client: happy with the work, so escrow is paid out. */
export const releaseBooking = (id: string | number) => act(id, "release");
/** Client: take the new time the pro suggested. */
export const acceptSuggestion = (id: string | number) => act(id, "suggestion", { accept: true });
/** Client: another time with the same pro, paid from the refund in the wallet. */
export const rebookBooking = (id: string | number, startAt: string) => act(id, "rebook", { start_at: startAt });

export const suggestTime = (id: string, body: { start_at: string; note: string }) => act(id, "suggest", body);
export const declineBooking = (id: string, body: { reason: DeclineReason; message: string }) => act(id, "decline", body);
/** Client: turn down the pro's suggested time. The server's rule decides what follows (cancelled and refunded, for now). */
export const declineSuggestion = (id: string | number) => act(id, "suggestion", { accept: false });
/** Client: cancel the booking. */
export const cancelBooking = (id: string | number, body: { reason: CancelReason; message: string }) => act(id, "cancel", body);
/** Either side: report a problem (a no-show, the work not as agreed). The payout waits until support has looked. */
export const reportBooking = (id: string | number, body: { reason: ReportReason; message: string; by: "client" | "pro" }) =>
  act(id, "report", body);

/** A service's open times for `days` days from `from` (YYYY-MM-DD). */
export function getOpenSlots(serviceId: number | string, from: string, days = 14) {
  return axios
    .get<{ data: SlotDay[] }>(`/services/${encodeURIComponent(String(serviceId))}/slots`, { params: { from, days } })
    .then((r) => r.data.data ?? []);
}

/**
 * Client: book a slot. A wallet payment finishes at once (the booking comes back `pending`); a card or transfer comes back
 * `awaiting_payment` with a checkout for the ALATPay window. 409 when the slot was just taken.
 */
export function createBooking(body: { service_id: number | string; start_at: string; note: string; payment_method: PaymentMethod }) {
  return axios
    .post<{ data: ServiceBooking; checkout?: BookingCheckout | null }>("/service-bookings", body)
    .then((r) => ({ booking: r.data.data, checkout: r.data.checkout ?? null }));
}

/** Client: start (or start again) paying for a booking that's waiting for payment. */
export function payBooking(id: string | number, method: PaymentMethod) {
  return axios
    .post<{ data: ServiceBooking; checkout?: BookingCheckout | null }>(`/service-bookings/${encodeURIComponent(String(id))}/pay`, {
      payment_method: method,
    })
    .then((r) => ({ booking: r.data.data, checkout: r.data.checkout ?? null }));
}

/** Client: after the ALATPay window, ask whether the money has arrived. The server also confirms from ALATPay's own callback. */
export function confirmBookingPayment(id: string | number, body: { reference: string; transaction_id?: string }) {
  return axios.post<{ data: ServiceBooking }>(`/service-bookings/${encodeURIComponent(String(id))}/pay/confirm`, body).then((r) => r.data.data);
}

/** Pro: how many bookings are waiting for their answer, for the account menu. */
export function getPendingProCount() {
  return axios
    .get<{ data: ServiceBooking[]; meta?: { total?: number }; total?: number }>("/service-bookings", {
      params: { role: "pro", status: "pending", per_page: 1 },
      quietStatuses: [401, 403, 404, 405],
    })
    .then((r) => Number(r.data.meta?.total ?? r.data.total ?? r.data.data?.length ?? 0));
}

// ---- The design's example ----------------------------------------------------------------------------------------

function clockAt(hour: number, minute = 0, daysAhead = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, minute, 0, 0);
  return date;
}

/** Kelechi's 3:00 PM fade, ₦7,500 in escrow. */
export function demoBooking(status: BookingStatus = "pending"): ServiceBooking {
  const now = Date.now();
  const ago = (mins: number) => new Date(now - mins * 60_000).toISOString();
  // The pass counts down to the appointment, so it has to be ahead of now.
  const start = status === "confirmed" && clockAt(15).getTime() <= now ? clockAt(15, 0, 1) : clockAt(15);
  return {
    id: DEMO_BOOKING_ID,
    reference: "#NOUN-LK-300",
    status,
    service: { title: "Executive Fade & Beard Sculpt" },
    client: { name: "Kelechi Nwosu", location: "Lekki Phase 1, Lagos", previous_visits: 3, rating: 5 },
    pro: {
      name: "Tunde Balogun",
      headline: "Barber",
      verified: true,
      rating: 4.9,
      completed_bookings: 142,
      venue: {
        name: "FadeKing Studio",
        address: "Shop 14, Admiralty Way, Lekki Phase 1, Lagos",
        notes: [
          { title: "Parking", body: "Guarded guest parking in front of the complex." },
          { title: "Late policy", body: "Your chair is held for 10 minutes past your start time." },
        ],
      },
    },
    start_at: start.toISOString(),
    duration_minutes: 45,
    amount: 7500,
    note: "Need a sharp line-up for a wedding reception by 5pm.",
    paid_at: ago(40),
    respond_by: status === "pending" ? new Date(now + 15 * 60_000).toISOString() : null,
    ...(status === "confirmed" ? { accepted_at: ago(26), pin: "4829" } : {}),
    ...(status === "declined"
      ? {
          declined_at: ago(5),
          decline_reason: "power" as const,
          decline_message: "Sorry Kelechi, the salon generator tripped and we’re doing emergency servicing till 5pm. Please book another time.",
          refund: { amount: 7500, reference: "TX-29104", credited_at: ago(5) },
          open_slots: [clockAt(10, 0, 1).toISOString(), clockAt(11, 30, 1).toISOString()],
        }
      : {}),
  };
}

/** The design's day for the pro: one done, one under way, one waiting for an answer, one confirmed. */
export function demoProBookings(): ServiceBooking[] {
  const base = demoBooking();
  const item = (id: string, name: string, title: string, start: Date, amount: number, status: BookingStatus): ServiceBooking => ({
    ...base,
    id,
    reference: `#NOUN-LK-${id}`,
    client: { name },
    service: { title },
    start_at: start.toISOString(),
    duration_minutes: 40,
    amount,
    status,
    note: null,
    respond_by: null,
  });
  return [
    { ...item("301", "Emeka Obi", "Signature Skin Fade + Hot Towel", clockAt(13, 30), 7500, "completed"), released_at: base.paid_at },
    item("302", "Femi Adu", "Traditional Beard Trim & Steam", clockAt(14, 15), 6000, "in_progress"),
    { ...base, duration_minutes: 40 },
    item("304", "Chinedu Bello", "VIP Grooming Package & Hair Dye", clockAt(16, 30), 12000, "confirmed"),
  ];
}

// ---- Words and times ---------------------------------------------------------------------------------------------

export function naira(value: number) {
  return `₦${Math.round(value).toLocaleString("en-NG")}`;
}

export function firstNameOf(name: string | null | undefined, fallback: string) {
  return (name ?? "").trim().split(/\s+/)[0] || fallback;
}

export function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** "3:00 PM". */
export function timeLabel(date: Date) {
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/** "3:00 PM – 3:40 PM", or just the start when the length isn't known. */
export function rangeLabel(booking: Pick<ServiceBooking, "start_at" | "duration_minutes">) {
  const start = new Date(booking.start_at);
  if (!booking.duration_minutes) return timeLabel(start);
  return `${timeLabel(start)} – ${timeLabel(new Date(start.getTime() + booking.duration_minutes * 60_000))}`;
}

/** "3:00 PM today", "10:00 AM tomorrow", "10:00 AM Fri, 4 Dec". */
export function slotLabel(date: Date) {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const day =
    date.toDateString() === now.toDateString()
      ? "today"
      : date.toDateString() === tomorrow.toDateString()
        ? "tomorrow"
        : date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return `${timeLabel(date)} ${day}`;
}

/** "03h 22m 39s", "14m 51s". Empty once the time has passed. */
export function countdownLabel(until: number, now: number) {
  const left = Math.floor((until - now) / 1000);
  if (!(left > 0)) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const days = Math.floor(left / 86_400);
  const hours = Math.floor((left % 86_400) / 3600);
  const tail = `${pad(Math.floor((left % 3600) / 60))}m ${pad(left % 60)}s`;
  if (days) return `${days}d ${pad(hours)}h ${tail}`;
  return hours ? `${pad(hours)}h ${tail}` : tail;
}

/** A calendar file (.ics) for the appointment, in UTC so it lands right in any time zone. */
export function bookingCalendarFile(booking: ServiceBooking) {
  const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const text = (value: string) => value.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const start = new Date(booking.start_at);
  const end = new Date(start.getTime() + (booking.duration_minutes ?? 60) * 60_000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Noun//Servi//EN",
    "BEGIN:VEVENT",
    `UID:servi-${booking.id}@noun`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${text(`${booking.service.title}${booking.pro ? ` with ${booking.pro.name}` : ""}`)}`,
    ...(booking.pro?.venue ? [`LOCATION:${text(booking.pro.venue.address)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
