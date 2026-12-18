<template>
  <div class="bg-noun-bg px-4 pb-20 pt-8 sm:px-8 lg:px-16 lg:pt-10">
    <div class="mx-auto max-w-[1152px]">
      <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p :class="kicker">Servi</p>
          <h1 class="mt-2 font-syne text-[32px] font-bold leading-[38px] tracking-[-0.64px] text-[#002323] sm:text-[40px] sm:leading-[46px]">My appointments</h1>
          <p class="mt-2 font-hanken text-[15px] text-[#46464B]">Answer new bookings, check clients in and see your day.</p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <label class="flex items-center gap-2 font-hanken text-[13px] font-semibold text-noun-ink">
            Day
            <input v-model="day" type="date" class="h-12 rounded-[6px] border-0 bg-white px-3 font-hanken text-[14px] focus:ring-2 focus:ring-noun-teal" />
          </label>
          <RouterLink :to="{ name: 'services.availability' }" :class="mutedButton"><Settings2 class="h-4 w-4" aria-hidden="true" /> Availability</RouterLink>
        </div>
      </div>

      <SampleBookingNotice v-if="sample" class="mt-6">
        <RouterLink v-for="item in otherDays" :key="item" :to="{ query: { date: item } }" class="underline">Your sample booking on {{ shortDay(item) }}</RouterLink>
        <RouterLink v-if="nextForClient" :to="{ name: 'service-booking.pass', params: { id: String(nextForClient.id) } }" class="underline">Next: see {{ nextForClient.service.title }} as the client</RouterLink>
        <RouterLink :to="{ name: 'service-booking.pass', params: { id: DEMO_BOOKING_ID } }" class="underline">What the client sees when you accept</RouterLink>
        <RouterLink :to="{ name: 'service-booking.declined', params: { id: DEMO_BOOKING_ID } }" class="underline">What they see when you decline</RouterLink>
      </SampleBookingNotice>

      <div v-if="loading" class="flex min-h-[40vh] items-center justify-center" role="status">
        <Loader2 class="h-8 w-8 animate-spin text-noun-teal" aria-hidden="true" />
        <span class="sr-only">Loading your appointments…</span>
      </div>

      <section v-else-if="problem" class="mx-auto mt-10 max-w-[560px] rounded-[10px] bg-white px-6 py-12 text-center">
        <CalendarX class="mx-auto h-8 w-8 text-[#9A9A94]" aria-hidden="true" />
        <h2 class="mt-4 font-syne text-[22px] font-bold text-[#002323]">{{ problem.title }}</h2>
        <p class="mt-2 font-hanken text-[15px] text-[#46464B]">{{ problem.body }}</p>
        <button v-if="problem.retry" type="button" :class="[primaryButton, 'mt-6']" @click="load">Try again</button>
      </section>

      <div v-else class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div class="flex min-w-0 flex-col gap-6">
          <!-- Waiting for an answer -->
          <section v-for="item in waiting" :key="item.id" class="overflow-hidden rounded-[10px] bg-white shadow-[0_10px_15px_-3px_rgba(0,0,0,0.08)]" data-test="new-booking">
            <div class="h-1.5 bg-noun-cta" aria-hidden="true" />
            <div class="p-5 sm:p-7">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p :class="kicker">New booking</p>
                  <h2 class="mt-1 font-syne text-[24px] font-bold leading-[30px] text-[#002323]">{{ slotLabel(new Date(item.start_at)) }}</h2>
                </div>
                <p v-if="replyLeft(item)" class="flex items-center gap-2 rounded-[6px] bg-[#FFF4E5] px-3 py-2 font-hanken text-[13px] font-semibold text-[#7A4B00]">
                  <Timer class="h-4 w-4" aria-hidden="true" /> Reply within <b class="font-mono">{{ replyLeft(item) }}</b>
                </p>
              </div>

              <div class="mt-5 grid gap-5 rounded-[8px] bg-[#F4F3F0] p-5 sm:grid-cols-2">
                <div>
                  <p :class="eyebrow">Client</p>
                  <div class="mt-2 flex items-center gap-3">
                    <img v-if="item.client.avatar" :src="item.client.avatar" alt="" class="h-11 w-11 rounded-[6px] object-cover" />
                    <span v-else class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] bg-[#2563EB] font-hanken text-[14px] font-bold text-white" aria-hidden="true">{{ initialsOf(item.client.name) }}</span>
                    <span class="min-w-0">
                      <span class="block font-syne text-[16px] font-bold text-[#002323]">{{ item.client.name }}</span>
                      <span class="block font-hanken text-[12px] text-[#46464B]">{{ clientMeta(item) }}</span>
                    </span>
                  </div>
                </div>
                <div>
                  <p :class="eyebrow">Service</p>
                  <p class="mt-2 font-syne text-[16px] font-bold text-[#002323]">{{ item.service.title }}</p>
                  <p class="mt-1 font-hanken text-[13px] text-[#46464B]">{{ rangeLabel(item) }}</p>
                  <p class="mt-2 font-syne text-[20px] font-bold text-[#002323]">{{ naira(item.amount) }} <span class="font-hanken text-[11px] font-bold uppercase tracking-[0.6px] text-noun-orange">in escrow</span></p>
                </div>
                <p v-if="item.note" class="rounded-[6px] bg-white p-3 font-hanken text-[13px] italic text-noun-ink sm:col-span-2">“{{ item.note }}”</p>
              </div>

              <p v-if="lapsed(item)" class="mt-5 rounded-[6px] bg-[#FDEBE7] p-3 font-hanken text-[13px] font-semibold text-[#7A1800]" data-test="reply-lapsed">
                The time to answer has passed, so {{ item.client.name.split(' ')[0] }} is being refunded.
              </p>
              <div v-else class="mt-5 flex flex-col gap-3 sm:flex-row">
                <button type="button" :class="[primaryButton, 'flex-1']" :disabled="busy === item.id" data-test="accept-booking" @click="accept(item)">
                  <Loader2 v-if="busy === item.id" class="h-4 w-4 animate-spin" aria-hidden="true" />
                  <CircleCheck v-else class="h-4 w-4" aria-hidden="true" /> Accept booking
                </button>
                <RouterLink :to="{ name: 'service-booking', params: { id: String(item.id) } }" :class="[mutedButton, 'flex-1']"><ArrowLeftRight class="h-4 w-4" aria-hidden="true" /> Suggest a time or decline</RouterLink>
              </div>
            </div>
          </section>

          <!-- The day -->
          <section :class="card">
            <h2 :class="h2">{{ isToday ? "Today’s appointments" : `Appointments on ${dayLabel}` }}</h2>
            <p v-if="!bookings.length" :class="['mt-3', body]">No appointments on this day.</p>
            <ul v-else class="mt-5 flex flex-col gap-3">
              <li
                v-for="item in bookings"
                :key="item.id"
                class="grid gap-3 rounded-[8px] p-4 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center"
                :class="rowClass(item)"
                data-test="appointment"
              >
                <p class="font-hanken text-[13px] font-bold">
                  {{ rangeLabel(item) }}
                  <span class="block text-[11px] font-bold uppercase tracking-[0.6px] opacity-80">{{ STATUS_LABELS[item.status] }}</span>
                  <span v-if="item.report?.status === 'open'" class="mt-1 inline-flex items-center gap-1 rounded-full bg-[#FFF4E5] px-2 py-0.5 text-[11px] font-bold text-[#7A4B00]">Problem reported</span>
                </p>
                <div class="min-w-0">
                  <p class="font-syne text-[17px] font-bold leading-6">{{ item.service.title }}</p>
                  <p class="font-hanken text-[13px] opacity-80">{{ item.client.name }}</p>
                </div>
                <div class="flex flex-wrap items-center gap-3 sm:justify-end">
                  <span class="font-syne text-[15px] font-bold">{{ naira(item.amount) }}</span>
                  <RouterLink :to="{ name: 'service-booking', params: { id: String(item.id) } }" class="font-hanken text-[13px] font-bold underline">Open</RouterLink>
                  <button v-if="item.status === 'in_progress'" type="button" class="min-h-[40px] rounded-[6px] bg-white px-4 font-hanken text-[13px] font-bold text-[#00332E] disabled:opacity-50" :disabled="busy === item.id" data-test="complete-booking" @click="complete(item)">Mark as done</button>
                </div>
              </li>
            </ul>
          </section>
        </div>

        <aside class="flex min-w-0 flex-col gap-6">
          <section :class="card">
            <p :class="eyebrow">Held in escrow for this day</p>
            <p class="mt-1 font-syne text-[32px] font-bold leading-10 text-[#002323]" data-test="day-escrow">{{ naira(held) }}</p>
            <p :class="body">{{ bookings.length }} {{ bookings.length === 1 ? "booking" : "bookings" }}</p>
          </section>

          <!-- Check in -->
          <section :class="card" aria-labelledby="check-in-title">
            <h2 id="check-in-title" :class="h2">Check a client in</h2>
            <p v-if="!arriving.length" :class="['mt-2', body]">Clients you’ve accepted for this day show here when they arrive.</p>
            <form v-else class="mt-4" novalidate @submit.prevent="checkIn">
              <label class="block font-hanken text-[13px] font-semibold text-noun-ink">
                Client
                <select v-model="checkInId" class="mt-2 h-12 w-full rounded-[6px] border-0 bg-[#F4F3F0] px-3 font-hanken text-[14px] focus:ring-2 focus:ring-noun-teal">
                  <option v-for="item in arriving" :key="item.id" :value="String(item.id)">{{ item.client.name }} · {{ timeLabel(new Date(item.start_at)) }}</option>
                </select>
              </label>
              <label class="mt-4 block font-hanken text-[13px] font-semibold text-noun-ink">
                Their 4-digit PIN
                <input v-model="pin" inputmode="numeric" autocomplete="off" maxlength="4" class="mt-2 h-14 w-full rounded-[6px] border-0 bg-[#F4F3F0] text-center font-mono text-[26px] tracking-[0.4em] focus:ring-2 focus:ring-noun-teal" data-test="check-in-pin" @input="pin = pin.replace(/\D/g, '').slice(0, 4)" />
              </label>
              <p v-if="sample" class="mt-2 font-hanken text-[12px] text-[#46464B]">Sample PIN: {{ SAMPLE_PIN }}</p>
              <p v-if="pinError" class="mt-2 font-hanken text-[13px] text-noun-accent" role="alert">{{ pinError }}</p>
              <button type="submit" :class="[primaryButton, 'mt-4 w-full']" :disabled="pin.length < 4 || busy !== null">Check in</button>
            </form>
          </section>

          <section :class="card">
            <h2 class="flex items-center gap-2 font-syne text-[18px] font-bold text-[#002323]"><ShieldCheck class="h-5 w-5 text-noun-orange" aria-hidden="true" /> How you’re paid</h2>
            <ol class="mt-4 flex flex-col gap-3">
              <li v-for="(text, index) in paidSteps" :key="text" class="flex gap-3 font-hanken text-[14px] leading-5 text-noun-ink">
                <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00332E] text-[12px] font-bold text-white" aria-hidden="true">{{ index + 1 }}</span> {{ text }}
              </li>
            </ol>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useHead } from "@unhead/vue";
import { toast } from "vue3-toastify";
import { AxiosError } from "axios";
import { ArrowLeftRight, CalendarX, CircleCheck, Loader2, Settings2, ShieldCheck, Timer } from "lucide-vue-next";
import SampleBookingNotice from "../../components/noun/booking/SampleBookingNotice.vue";
import { bookingClasses } from "../../components/noun/booking/styles";
import { bookingActionMessage, useNow } from "../../composables/useServiceBooking";
import { isoDate, parseIso } from "../../services/serviceAvailability";
import { bookingsKnownMissing, isSampleBooking, SAMPLE_PIN, sampleBookings, showsSamplesFor } from "../../services/sampleBookings";
import { isMissingRoute } from "../../utils/missingRoute";
import {
  acceptBooking,
  checkInBooking,
  completeBooking,
  countdownLabel,
  DEMO_BOOKING_ID,
  demoProBookings,
  getProBookings,
  initialsOf,
  naira,
  rangeLabel,
  slotLabel,
  timeLabel,
  type BookingStatus,
  type ServiceBooking,
} from "../../services/serviceBookings";

// Servi, the pro's day (Figma 2740:23411): new bookings to answer, the day's appointments, and checking a client in.
// Left out of the design until they're true: the bank, ranking and "vs last week" figures, and walk-in slots.
const { card, eyebrow, kicker, h2, body, primaryButton, mutedButton } = bookingClasses;

const STATUS_LABELS: Record<BookingStatus, string> = {
  awaiting_payment: "Waiting for payment",
  expired: "Expired: no reply",
  pending: "Needs your reply",
  confirmed: "Confirmed",
  in_progress: "In progress",
  time_suggested: "New time sent",
  declined: "Declined",
  cancelled: "Cancelled",
  completed: "Done",
};

const paidSteps = [
  "The client pays into escrow when they book.",
  "You accept, and check them in with their PIN when they arrive.",
  "You mark the work done, the client approves it, and the money goes to your Noun wallet.",
];

const now = useNow();
const route = useRoute();
const askedDay = () => (/^\d{4}-\d{2}-\d{2}$/.test(String(route.query.date ?? "")) ? String(route.query.date) : isoDate(new Date()));
const day = ref(askedDay());
const bookings = ref<ServiceBooking[]>([]);
const loading = ref(true);
const sample = ref(false);
const problem = ref<{ title: string; body: string; retry: boolean } | null>(null);
const busy = ref<number | string | null>(null);
const checkInId = ref("");
const pin = ref("");
const pinError = ref("");

const isToday = computed(() => day.value === isoDate(new Date(now.value)));
const dayLabel = computed(() => parseIso(day.value).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }));
const waiting = computed(() => bookings.value.filter((item) => item.status === "pending"));
const arriving = computed(() => bookings.value.filter((item) => item.status === "confirmed"));
/** Money still in escrow: not paid out, refunded or cancelled. */
const held = computed(() =>
  bookings.value
    .filter((item) => !item.released_at && !["declined", "cancelled", "expired", "awaiting_payment"].includes(item.status))
    .reduce((sum, item) => sum + item.amount, 0),
);

/** Days that have bookings made on this browser's Servi page, other than the one shown. */
const otherDays = computed(() => [...new Set((sample.value ? sampleBookings() : []).map((item) => isoDate(new Date(item.start_at))))].filter((item) => item !== day.value));
/** The booking made on the Servi page that has moved on and is the client's to look at. */
const nextForClient = computed(() => bookings.value.find((item) => isSampleBooking(item.id) && ["confirmed", "completed"].includes(item.status) && !item.released_at));
const shortDay = (value: string) => parseIso(value).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

watch(() => route.query.date, () => (day.value = askedDay()));
watch(arriving, (list) => {
  if (!list.some((item) => String(item.id) === checkInId.value)) checkInId.value = list.length ? String(list[0].id) : "";
});
watch(checkInId, () => {
  pin.value = "";
  pinError.value = "";
});

useHead({ title: "My appointments — Noun", meta: [{ name: "robots", content: "noindex, nofollow" }] });

/** The bookings made on this browser's Servi page for the day, and today the design's example day too. */
function showSamples(asked: string) {
  sample.value = true;
  const made = sampleBookings().filter((item) => isoDate(new Date(item.start_at)) === asked);
  const example = asked === isoDate(new Date()) ? demoProBookings() : [];
  bookings.value = [...made, ...example].sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at));
  loading.value = false;
}

async function load() {
  const asked = day.value;
  if (!asked) return;
  loading.value = true;
  problem.value = null;
  sample.value = false;
  if (bookingsKnownMissing()) return showSamples(asked);
  try {
    const list = await getProBookings(asked);
    if (asked === day.value) bookings.value = list;
  } catch (error) {
    if (asked !== day.value) return;
    bookings.value = [];
    if (showsSamplesFor(error)) {
      showSamples(asked);
    } else if (isMissingRoute(error)) {
      problem.value = { title: "Bookings aren’t available yet", body: "We’re still connecting this part of Servi. Please try again later.", retry: false };
    } else {
      problem.value = { title: "We couldn’t load your appointments", body: "Please try again in a few minutes.", retry: true };
    }
  } finally {
    if (asked === day.value) loading.value = false;
  }
}

onMounted(load);
watch(day, load);

function replace(id: number | string, next: ServiceBooking) {
  bookings.value = bookings.value.map((item) => (item.id === id ? next : item));
}

/** A booking whose reply time has run out: the server expires it and refunds the client, so it can't be accepted. */
function lapsed(item: ServiceBooking) {
  return Boolean(item.respond_by) && Date.parse(item.respond_by!) <= now.value;
}

function replyLeft(item: ServiceBooking) {
  return item.respond_by ? countdownLabel(Date.parse(item.respond_by), now.value) : "";
}

function clientMeta(item: ServiceBooking) {
  const { previous_visits: visits, rating, location } = item.client;
  return [rating ? `${rating.toFixed(1)} ★` : "", visits ? `${visits} previous visit${visits === 1 ? "" : "s"}` : "New client", location ?? ""].filter(Boolean).join(" · ");
}

function rowClass(item: ServiceBooking) {
  if (item.status === "in_progress") return "bg-[#00332E] text-white";
  if (item.status === "pending") return "border border-[#F5C4B8] bg-[#FDEBE7] text-noun-ink";
  if (["completed", "declined", "cancelled", "expired", "awaiting_payment"].includes(item.status)) return "bg-[#F4F3F0] text-[#46464B]";
  return "bg-[#EFEEEB] text-noun-ink";
}

/** The design's example day changes on screen only; a booking made on the Servi page keeps its changes. */
const drawn = (item: ServiceBooking) => sample.value && !isSampleBooking(item.id);

/** Run an action on a booking. */
async function run(item: ServiceBooking, action: () => Promise<ServiceBooking>, sampleStatus: BookingStatus, failure: string) {
  busy.value = item.id;
  try {
    replace(item.id, drawn(item) ? { ...item, status: sampleStatus, respond_by: null } : await action());
    return null;
  } catch (error) {
    return { error, message: bookingActionMessage(error, failure) };
  } finally {
    busy.value = null;
  }
}

async function accept(item: ServiceBooking) {
  const failed = await run(item, () => acceptBooking(item.id), "confirmed", "We couldn’t accept the booking. Please try again.");
  if (failed) toast.error(failed.message);
}

async function complete(item: ServiceBooking) {
  const failed = await run(item, () => completeBooking(item.id), "completed", "We couldn’t mark it as done. Please try again.");
  if (failed) toast.error(failed.message);
}

async function checkIn() {
  const item = arriving.value.find((entry) => String(entry.id) === checkInId.value);
  if (!item || pin.value.length < 4) return;
  pinError.value = "";
  if (drawn(item) && pin.value !== SAMPLE_PIN) {
    pinError.value = "That PIN doesn’t match. Ask your client to read it again.";
    return;
  }
  const entered = pin.value;
  const failed = await run(item, () => checkInBooking(item.id, entered), "in_progress", "We couldn’t check them in. Please try again.");
  if (failed) {
    const wrong = failed.error instanceof AxiosError && failed.error.response?.status === 422;
    pinError.value = wrong ? "That PIN doesn’t match. Ask your client to read it again." : failed.message;
    return;
  }
  pin.value = "";
}
</script>
