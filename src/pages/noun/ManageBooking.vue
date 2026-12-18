<template>
  <div class="bg-noun-bg px-4 pb-20 pt-8 sm:px-8 lg:px-16 lg:pt-10">
    <div class="mx-auto max-w-[1152px]">
      <SampleBookingNotice v-if="sample" class="mb-6">
        <RouterLink v-if="done && !isDemoBooking(id)" :to="clientSide" class="underline">Next: see it as the client</RouterLink>
      </SampleBookingNotice>

      <div v-if="loading" class="flex min-h-[50vh] items-center justify-center" role="status">
        <Loader2 class="h-8 w-8 animate-spin text-noun-teal" aria-hidden="true" />
        <span class="sr-only">Loading the booking…</span>
      </div>

      <section v-else-if="problem" class="mx-auto mt-10 max-w-[560px] rounded-[10px] bg-white px-6 py-12 text-center">
        <CalendarX class="mx-auto h-8 w-8 text-[#9A9A94]" aria-hidden="true" />
        <h1 class="mt-4 font-syne text-[22px] font-bold text-[#002323]">{{ problem.title }}</h1>
        <p class="mt-2 font-hanken text-[15px] text-[#46464B]">{{ problem.body }}</p>
        <RouterLink :to="appointments" :class="[primaryButton, 'mt-6']">Go to my appointments</RouterLink>
      </section>

      <template v-else-if="booking">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <nav class="flex items-center gap-2 font-hanken text-[13px] text-[#46464B]" aria-label="Breadcrumb">
            <RouterLink :to="appointments" class="hover:underline">My appointments</RouterLink>
            <ChevronRight class="h-3.5 w-3.5" aria-hidden="true" />
            <span class="font-semibold text-noun-ink" aria-current="page">Booking {{ booking.reference }}</span>
          </nav>
          <span class="inline-flex items-center gap-2 rounded-full bg-[#EFEEEB] px-4 py-2 font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-noun-ink">
            <span class="h-2 w-2 rounded-full" :class="statusDot" aria-hidden="true" /> {{ statusLabel }}
          </span>
        </div>

        <div class="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <!-- Client and booking -->
          <aside class="flex flex-col gap-4">
            <section class="rounded-[10px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
              <div class="flex items-center gap-3">
                <img v-if="booking.client.avatar" :src="booking.client.avatar" alt="" class="h-14 w-14 rounded-[8px] object-cover" />
                <span v-else class="flex h-14 w-14 items-center justify-center rounded-[8px] bg-[#2563EB] font-hanken text-[18px] font-bold text-white" aria-hidden="true">
                  {{ initials(booking.client.name) }}
                </span>
                <span class="min-w-0">
                  <span class="block font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-noun-orange">Client</span>
                  <span class="block truncate font-syne text-[20px] font-bold text-[#002323]">{{ booking.client.name }}</span>
                  <span v-if="booking.client.location" class="flex items-center gap-1 font-hanken text-[12px] text-[#46464B] wrap-anywhere">
                    <MapPin class="h-3 w-3" aria-hidden="true" /> {{ booking.client.location }}
                  </span>
                </span>
              </div>
              <p v-if="clientHistory" class="mt-3 font-hanken text-[12px] font-semibold text-[#46464B]">{{ clientHistory }}</p>

              <dl class="mt-4 flex flex-col gap-3 rounded-[6px] bg-[#F4F3F0] p-4 font-hanken text-[13px]">
                <div class="flex justify-between gap-3"><dt class="text-[#46464B]">Booked service</dt><dd class="text-right font-semibold text-noun-ink wrap-anywhere">{{ booking.service.title }}</dd></div>
                <div class="flex justify-between gap-3"><dt class="text-[#46464B]">Original slot</dt><dd class="font-semibold text-noun-orange">{{ slotLabel(start) }}</dd></div>
                <div class="flex items-center justify-between gap-3">
                  <dt class="text-[#46464B]">Total value</dt>
                  <dd class="font-syne text-[20px] font-bold text-noun-ink">{{ naira(booking.amount) }}</dd>
                </div>
              </dl>

              <div class="mt-4 rounded-[8px] bg-[#00332E] p-5 text-white">
                <p class="flex items-center gap-2 font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-white/70">
                  <Lock class="h-3.5 w-3.5" aria-hidden="true" /> Escrow funds protected
                </p>
                <p class="mt-2 font-hanken text-[13px] leading-5">
                  {{ clientFirst }}’s {{ naira(booking.amount) }} is held safely in Noun escrow.
                  <template v-if="mode === 'decline'">If you decline, the full amount goes straight back to {{ clientFirst }}’s Noun wallet.</template>
                  <template v-else>It stays protected while you agree a new time.</template>
                </p>
              </div>
            </section>

            <BookingReportNotice v-if="booking.report" :report="booking.report" viewer="pro" />
            <button
              v-if="allowed(booking, 'report')"
              type="button"
              class="inline-flex items-center gap-2 self-start font-hanken text-[13px] font-bold text-noun-ink hover:underline"
              data-test="manage-report"
              @click="reporting = true"
            >
              <Flag class="h-4 w-4" aria-hidden="true" /> Report a problem with this booking
            </button>

            <button
              v-if="mode === 'decline' && !done && canChange"
              type="button"
              class="flex items-center gap-3 rounded-[10px] bg-[#EFEEEB] p-5 text-left hover:bg-[#E7E6E1]"
              @click="mode = 'suggest'"
            >
              <CalendarClock class="h-5 w-5 shrink-0 text-noun-orange" aria-hidden="true" />
              <span class="flex-1">
                <span class="block font-hanken text-[14px] font-semibold text-noun-ink">Would you prefer to reschedule?</span>
                <span class="block font-hanken text-[12px] text-[#46464B]">Offer {{ clientFirst }} another time instead.</span>
              </span>
              <span class="rounded-[6px] bg-white px-3 py-2 font-hanken text-[13px] font-bold text-[#002323]">Suggest time</span>
            </button>
          </aside>

          <!-- Actions -->
          <section class="rounded-[10px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)] sm:p-8">
            <!-- Done -->
            <div v-if="done" class="py-6 text-center" role="status">
              <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full" :class="done === 'declined' ? 'bg-[#FDDCD6] text-[#B22200]' : 'bg-[#E9F8EF] text-noun-emerald'">
                <component :is="done === 'suggested' ? Send : done === 'accepted' ? CircleCheck : CircleX" class="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 class="mt-4 font-syne text-[24px] font-bold text-[#002323]">
                {{ done === "suggested" ? `New time sent to ${clientFirst}` : done === "accepted" ? "Booking accepted" : "Booking declined" }}
              </h2>
              <p class="mx-auto mt-2 max-w-[460px] font-hanken text-[15px] text-[#46464B]">
                <template v-if="done === 'accepted'">
                  {{ clientFirst }} has been told and given a check-in PIN. Ask for it when they arrive at {{ timeLabel(start) }}.
                </template>
                <template v-else-if="done === 'suggested'">
                  We’ve asked {{ clientFirst }} to confirm {{ slotLabel(chosenStart!) }}. Their {{ naira(booking.amount) }} stays in escrow, and we’ll let you know
                  when they reply.
                </template>
                <template v-else>{{ clientFirst }}’s {{ naira(booking.amount) }} is on its way back to their Noun wallet, and they’ve been told why.</template>
              </p>
              <div class="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <RouterLink :to="{ name: 'chat.home' }" :class="outlineButton">
                  <MessageCircle class="h-4 w-4" aria-hidden="true" /> Message {{ clientFirst }}
                </RouterLink>
                <RouterLink :to="appointments" :class="primaryButton">Back to my appointments</RouterLink>
              </div>
            </div>

            <!-- Under way or finished: nothing to suggest or decline -->
            <div v-else-if="!canChange" class="py-6 text-center" data-test="manage-locked">
              <h1 class="font-syne text-[24px] font-bold text-[#002323]">{{ lockedTitle }}</h1>
              <p class="mx-auto mt-2 max-w-[460px] font-hanken text-[15px] text-[#46464B]">{{ lockedBody }}</p>
              <RouterLink :to="appointments" :class="[primaryButton, 'mt-6']">Back to my appointments</RouterLink>
            </div>

            <template v-else>
              <p class="font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-noun-orange">Manage booking</p>
              <h1 class="mt-2 font-syne text-[28px] font-bold leading-[34px] text-[#002323] sm:text-[32px] sm:leading-[38px]">
                Manage booking {{ booking.reference }}
              </h1>
              <p class="mt-2 font-hanken text-[15px] text-[#46464B]">
                Choose how to handle the {{ timeLabel(start) }} appointment with {{ clientFirst }}.
              </p>

              <div v-if="allowed(booking, 'accept')" class="mt-6 flex flex-col gap-3 rounded-[8px] bg-[#E6F0EC] p-4 sm:flex-row sm:items-center sm:justify-between" data-test="manage-accept">
                <p class="font-hanken text-[14px] text-noun-ink">
                  <b class="block">Can you do {{ slotLabel(start) }}?</b>
                  <template v-if="replyLeft">Reply within <b class="font-mono">{{ replyLeft }}</b>, or {{ clientFirst }} is refunded.</template>
                </p>
                <button type="button" :class="primaryButton" :disabled="busy" data-test="manage-accept-button" @click="accept">
                  <Loader2 v-if="busy" class="h-4 w-4 animate-spin" aria-hidden="true" />
                  <CircleCheck v-else class="h-4 w-4" aria-hidden="true" /> Accept booking
                </button>
              </div>

              <div class="mt-6 grid grid-cols-2 gap-1 rounded-[8px] bg-[#F4F3F0] p-1" role="tablist" aria-label="What to do">
                <button
                  v-for="tab in tabs"
                  :key="tab.value"
                  type="button"
                  role="tab"
                  :aria-selected="mode === tab.value"
                  class="flex h-12 items-center justify-center gap-2 rounded-[6px] font-hanken text-[14px] font-bold transition-colors"
                  :class="mode === tab.value ? 'bg-[#00332E] text-white' : 'text-noun-ink hover:bg-white'"
                  @click="mode = tab.value"
                >
                  <component :is="tab.icon" class="h-4 w-4" aria-hidden="true" /> {{ tab.label }}
                </button>
              </div>

              <!-- Suggest a new time -->
              <form v-if="mode === 'suggest'" class="mt-6" novalidate @submit.prevent="sendSuggestion">
                <p class="flex gap-3 rounded-[6px] bg-[#F4F3F0] p-4 font-hanken text-[14px] leading-[21px] text-noun-ink">
                  <Info class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  Pick a time that works better for you. {{ clientFirst }} gets a notification and confirms it with one tap.
                </p>

                <p :class="[sectionLabel, 'mt-6']">Day</p>
                <div class="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Day">
                  <button
                    v-for="option in dayOptions"
                    :key="option.iso"
                    type="button"
                    role="radio"
                    :aria-checked="day === option.iso"
                    class="rounded-[6px] px-5 py-3 font-syne text-[16px] font-bold transition-colors sm:text-[18px]"
                    :class="day === option.iso ? 'bg-[#E3E2DD] text-[#002323]' : 'border border-[#E3E2DD] bg-white text-[#46464B] hover:border-[#00332E]'"
                    @click="chooseDay(option.iso)"
                  >
                    {{ option.label }}
                  </button>
                </div>

                <div class="mt-6 flex items-center justify-between gap-3">
                  <p :class="sectionLabel">Pick a time</p>
                  <p class="font-hanken text-[12px] font-semibold text-noun-orange">From your opening hours</p>
                </div>
                <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Time">
                  <button
                    v-for="(slot, index) in daySlots"
                    :key="slot"
                    type="button"
                    role="radio"
                    :aria-checked="time === slot && !customOpen"
                    class="flex flex-col items-start rounded-[6px] px-4 py-3 text-left transition-colors"
                    :class="time === slot && !customOpen ? 'bg-[#00332E] text-white' : 'bg-[#F4F3F0] text-noun-ink hover:bg-[#EAE9E4]'"
                    @click="pickSlot(slot)"
                  >
                    <span class="font-syne text-[18px] font-bold">{{ to12h(slot) }}</span>
                    <span class="font-hanken text-[12px]" :class="time === slot && !customOpen ? 'text-white/80' : 'text-[#46464B]'">
                      {{ index === 0 ? "Recommended" : slotHint(slot) }}
                    </span>
                  </button>
                  <button
                    type="button"
                    class="flex items-center justify-center gap-2 rounded-[6px] border border-dashed px-4 py-3 font-hanken text-[14px] font-semibold transition-colors"
                    :class="customOpen ? 'border-[#00332E] bg-[#E6F0EC] text-[#002323]' : 'border-[#C9C8C3] bg-[#FAFAF8] text-noun-ink hover:border-[#00332E]'"
                    :aria-expanded="customOpen"
                    @click="openCustom"
                  >
                    <Plus class="h-4 w-4" aria-hidden="true" /> Type a time
                  </button>
                </div>
                <p v-if="!daySlots.length" class="mt-2 font-hanken text-[13px] text-[#46464B]">No open times left on this day. Type a time, or pick the other day.</p>
                <label v-if="customOpen" class="mt-3 flex items-center gap-3">
                  <span class="font-hanken text-[13px] font-semibold text-noun-ink">Time</span>
                  <input v-model="customTime" type="time" class="h-11 w-[140px] rounded-[6px] border-0 bg-[#F4F3F0] px-3 font-hanken text-[14px] focus:ring-2 focus:ring-noun-teal" />
                </label>

                <label class="mt-6 block">
                  <span class="flex items-center justify-between">
                    <span :class="sectionLabel">Note for {{ clientFirst }} (optional)</span>
                    <span class="font-hanken text-[12px] text-[#707978]">{{ note.length }} / 250</span>
                  </span>
                  <textarea v-model="note" rows="3" maxlength="250" :class="textarea" :placeholder="`e.g. Sorry, running behind. I’ll be ready for you at ${chosenLabel || 'the new time'}.`" />
                </label>

                <p v-if="error" class="mt-3 font-hanken text-[13px] text-noun-accent" role="alert">{{ error }}</p>

                <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <RouterLink :to="appointments" class="text-center font-hanken text-[14px] font-semibold text-noun-ink hover:underline">
                    Cancel – keep the booking as it is
                  </RouterLink>
                  <button type="submit" :class="primaryButton" :disabled="busy">
                    <Loader2 v-if="busy" class="h-4 w-4 animate-spin" aria-hidden="true" />
                    <Send v-else class="h-4 w-4" aria-hidden="true" />
                    Send new time to {{ clientFirst }}
                  </button>
                </div>
              </form>

              <!-- Decline -->
              <form v-else class="mt-6" novalidate @submit.prevent="sendDecline">
                <p class="flex gap-3 rounded-[6px] border border-[#FDDCD6] bg-[#FFF6F4] p-4 font-hanken text-[14px] leading-[21px] text-noun-ink">
                  <BellRing class="mt-0.5 h-4 w-4 shrink-0 text-[#B22200]" aria-hidden="true" />
                  <span>
                    <b class="block text-[#B22200]">{{ clientFirst }} gets a full refund</b>
                    Declining sends {{ clientFirst }}’s {{ naira(booking.amount) }} straight back to their Noun wallet and tells them, so they can book
                    another time.
                  </span>
                </p>

                <div class="mt-6 flex items-center justify-between">
                  <p :class="sectionLabel">Why are you declining?</p>
                  <p class="font-hanken text-[12px] font-semibold text-noun-orange">Pick one</p>
                </div>
                <div class="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Reason">
                  <button
                    v-for="option in DECLINE_REASONS"
                    :key="option.value"
                    type="button"
                    role="radio"
                    :aria-checked="reason === option.value"
                    class="flex items-start gap-3 rounded-[8px] border p-4 text-left transition-colors"
                    :class="reason === option.value ? 'border-noun-orange bg-[#FFF6EE]' : 'border-transparent bg-[#F4F3F0] hover:bg-[#EAE9E4]'"
                    @click="reason = option.value"
                  >
                    <component :is="reasonIcons[option.value]" class="mt-0.5 h-4 w-4 shrink-0 text-noun-ink" aria-hidden="true" />
                    <span class="flex-1">
                      <span class="block font-hanken text-[14px] font-semibold text-noun-ink">{{ option.title }}</span>
                      <span class="block font-hanken text-[12px] text-[#46464B]">{{ option.body }}</span>
                    </span>
                    <CircleCheck v-if="reason === option.value" class="h-5 w-5 shrink-0 text-noun-orange" aria-hidden="true" />
                  </button>
                </div>

                <label class="mt-6 block">
                  <span class="flex items-center justify-between">
                    <span :class="sectionLabel">Message for {{ clientFirst }}</span>
                    <span class="font-hanken text-[12px] text-[#707978]">{{ message.length }} / 250</span>
                  </span>
                  <span class="mt-1 block font-hanken text-[12px] text-[#46464B]">Keep it polite and to the point. A clear reason keeps clients booking with you.</span>
                  <textarea v-model="message" rows="3" maxlength="250" :class="textarea" :placeholder="`e.g. Sorry ${clientFirst}, our generator broke down. Please book another time.`" />
                </label>

                <label class="mt-4 flex items-start gap-3 rounded-[6px] bg-[#F4F3F0] p-4 font-hanken text-[14px] text-noun-ink">
                  <input v-model="understood" type="checkbox" class="mt-0.5 h-5 w-5 rounded border-[#C9C8C3] text-noun-orange focus:ring-noun-teal" />
                  I understand {{ clientFirst }}’s {{ naira(booking.amount) }} will be refunded to their Noun wallet and this {{ timeLabel(start) }} appointment will be
                  cancelled.
                </label>

                <p v-if="error" class="mt-3 font-hanken text-[13px] text-noun-accent" role="alert">{{ error }}</p>

                <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button type="button" :class="outlineButton" @click="mode = 'suggest'">Go back</button>
                  <button type="submit" :class="ctaButton" :disabled="busy">
                    <Loader2 v-if="busy" class="h-4 w-4 animate-spin" aria-hidden="true" />
                    <LockOpen v-else class="h-4 w-4" aria-hidden="true" />
                    Decline and refund {{ naira(booking.amount) }}
                  </button>
                </div>
              </form>
            </template>
          </section>
        </div>

        <ReportBookingDialog v-if="reporting" :open="true" :booking="booking" side="pro" @close="reporting = false" @done="reported" />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch, type Component } from "vue";
import { useRoute } from "vue-router";
import { useHead } from "@unhead/vue";
import { AxiosError } from "axios";
import SampleBookingNotice from "../../components/noun/booking/SampleBookingNotice.vue";
import BookingReportNotice from "../../components/noun/booking/BookingReportNotice.vue";
import ReportBookingDialog from "../../components/noun/booking/ReportBookingDialog.vue";
import { useNow } from "../../composables/useServiceBooking";
import {
  BellRing,
  CalendarClock,
  CalendarX,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock,
  Flag,
  HeartPulse,
  Info,
  Loader2,
  Lock,
  LockOpen,
  MapPin,
  MessageCircle,
  PenLine,
  Plus,
  Send,
  Wrench,
  Zap,
} from "lucide-vue-next";
import {
  acceptBooking,
  allowed,
  countdownLabel,
  declineBooking,
  DECLINE_REASONS,
  getBooking,
  isDemoBooking,
  slotLabel,
  suggestTime,
  timeLabel,
  type DeclineReason,
  type ServiceBooking,
} from "../../services/serviceBookings";
import { getAvailability, isoDate, minutes, sampleAvailability, slotsFor, type Availability } from "../../services/serviceAvailability";
import { isSampleBooking, savedSampleAvailability } from "../../services/sampleBookings";

// Manage one booking (Figma 2745:25536 "Manage Booking Action" and 2744:25001 "Suggest New Time"):
// suggest a new time, or decline and refund the client's escrow.
const route = useRoute();
const id = computed(() => String(route.params.id ?? ""));
const sample = computed(() => isDemoBooking(id.value) || isSampleBooking(id.value));
/** Back to the day this booking is on. */
const appointments = computed(() => ({ name: "service-bookings", query: booking.value ? { date: isoDate(start.value) } : {} }));
const clientSide = computed(() => ({ name: done.value === "declined" ? "service-booking.declined" : "service-booking.pass", params: { id: id.value } }));

const primaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[6px] bg-[#00332E] px-6 font-hanken text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-50";
const outlineButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[6px] border border-[#00332E] bg-white px-6 font-hanken text-[14px] font-bold text-[#00332E] hover:bg-[#F4F3F0]";
const ctaButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[6px] bg-noun-cta px-6 font-hanken text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-50";
const sectionLabel = "font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-noun-ink";
const textarea =
  "mt-2 w-full rounded-[6px] border-0 bg-[#F4F3F0] px-4 py-3 font-hanken text-[14px] leading-[21px] text-noun-ink placeholder:text-[#707978] focus:ring-2 focus:ring-noun-teal";

const tabs = [
  { value: "suggest" as const, label: "Suggest new time", icon: Clock },
  { value: "decline" as const, label: "Decline and refund", icon: CalendarX },
];
const reasonIcons: Record<DeclineReason, Component> = { power: Zap, running_late: Clock, personal: HeartPulse, equipment: Wrench, other: PenLine };

const booking = ref<ServiceBooking | null>(null);
const availability = ref<Availability | null>(null);
const loading = ref(true);
const problem = ref<{ title: string; body: string } | null>(null);
const mode = ref<"suggest" | "decline">(route.query.action === "decline" ? "decline" : "suggest");
const busy = ref(false);
const error = ref("");
const done = ref<"suggested" | "declined" | "accepted" | null>(null);
const reporting = ref(false);
const now = useNow();
const replyLeft = computed(() => (booking.value?.respond_by ? countdownLabel(Date.parse(booking.value.respond_by), now.value) : ""));
/** Suggesting a time or declining only fits before the appointment starts. */
const canChange = computed(() => allowed(booking.value, "suggest") || allowed(booking.value, "decline"));
const lockedTitle = computed(() =>
  booking.value?.status === "in_progress" ? "This appointment is under way" : booking.value?.status === "completed" ? "This appointment is done" : "Nothing to change",
);
const lockedBody = computed(() => {
  const value = booking.value;
  if (!value) return "";
  if (value.status === "in_progress") return `Mark it done on your appointments page when you finish. ${clientFirst.value} then approves the payment.`;
  if (value.status === "completed")
    return value.released_at ? `${clientFirst.value} approved it, and the payment is in your Noun wallet.` : `Waiting for ${clientFirst.value} to approve the work and release the payment.`;
  return "This booking can’t be changed now.";
});

// Suggest
const day = ref(isoDate(new Date()));
const time = ref("");
const customOpen = ref(false);
const customTime = ref("");
const note = ref("");
// Decline
const reason = ref<DeclineReason | "">("");
const message = ref("");
const understood = ref(false);

const start = computed(() => new Date(booking.value?.start_at ?? Date.now()));
const clientFirst = computed(() => booking.value?.client.name.split(/\s+/)[0] ?? "the client");
const clientHistory = computed(() => {
  const client = booking.value?.client;
  if (!client) return "";
  const parts = [];
  if (client.previous_visits) parts.push(`${client.previous_visits} previous visit${client.previous_visits === 1 ? "" : "s"}`);
  if (client.rating) parts.push(`${client.rating.toFixed(1)} star client`);
  return parts.join(" · ");
});

const statusLabel = computed(
  () =>
    ({
      awaiting_payment: "Waiting for payment",
      expired: "Expired",
      pending: "Waiting for your reply",
      time_suggested: "New time sent",
      confirmed: "Confirmed",
      in_progress: "In progress",
      declined: "Declined",
      cancelled: "Cancelled",
      completed: "Completed",
    })[booking.value?.status ?? "pending"],
);
const statusDot = computed(() => (booking.value?.status === "declined" || booking.value?.status === "cancelled" ? "bg-[#B22200]" : ["confirmed", "in_progress", "completed"].includes(booking.value?.status ?? "") ? "bg-noun-emerald" : "bg-noun-orange"));

const dayOptions = computed(() => {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const short = (date: Date) => date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return [
    { iso: isoDate(now), label: `Today (${short(now)})` },
    { iso: isoDate(tomorrow), label: `Tomorrow (${short(tomorrow)})` },
  ];
});

/** Open start times on the chosen day from the pro's availability: later than now plus notice, not the booked slot. */
const daySlots = computed(() => {
  if (!availability.value) return [];
  const date = new Date(`${day.value}T00:00:00`);
  const now = new Date();
  const earliest = day.value === isoDate(now) ? now.getHours() * 60 + now.getMinutes() + availability.value.rules.min_notice_hours * 60 : 0;
  const booked = isoDate(start.value) === day.value ? start.value.getHours() * 60 + start.value.getMinutes() : -1;
  return slotsFor(date, availability.value)
    .filter((slot) => minutes(slot) >= earliest && minutes(slot) !== booked)
    .slice(0, 5);
});

const chosenStart = computed<Date | null>(() => {
  const value = customOpen.value ? customTime.value : time.value;
  if (!value) return null;
  const [h, m] = value.split(":").map(Number);
  const date = new Date(`${day.value}T00:00:00`);
  date.setHours(h, m, 0, 0);
  return date;
});
const chosenLabel = computed(() => (chosenStart.value ? timeLabel(chosenStart.value) : ""));

function to12h(slot: string) {
  const [h, m] = slot.split(":").map(Number);
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return timeLabel(date);
}

function slotHint(slot: string) {
  const at = minutes(slot);
  if (day.value === isoDate(new Date())) {
    const now = new Date();
    const wait = at - (now.getHours() * 60 + now.getMinutes());
    if (wait < 120) return `In ${wait} min`;
  }
  return at < 12 * 60 ? "Morning" : at < 16 * 60 ? "Afternoon" : "Evening";
}

function chooseDay(iso: string) {
  day.value = iso;
  time.value = daySlots.value[0] ?? "";
}

function pickSlot(slot: string) {
  customOpen.value = false;
  time.value = slot;
}

function openCustom() {
  customOpen.value = true;
  if (!customTime.value) customTime.value = time.value || "";
}

useHead({ title: () => (booking.value ? `Booking ${booking.value.reference} — Noun` : "Manage booking — Noun"), meta: [{ name: "robots", content: "noindex, nofollow" }] });

/** Load the booking in the address. Runs again when only the id changes, since the page itself is reused. */
async function load() {
  loading.value = true;
  booking.value = null;
  problem.value = null;
  done.value = null;
  error.value = "";
  try {
    booking.value = await getBooking(id.value);
    const status = booking.value.status;
    if (status === "declined" || status === "cancelled") {
      problem.value = { title: `This booking is ${status}`, body: "There’s nothing more to do with it." };
    } else if (status === "expired") {
      problem.value = { title: "This booking has expired", body: "It wasn’t answered in time, so the client was refunded." };
    } else if (status === "awaiting_payment") {
      problem.value = { title: "The client hasn’t paid yet", body: "You’ll be told as soon as they do. Then you can accept it." };
    }
  } catch (err) {
    const status = err instanceof AxiosError ? err.response?.status : undefined;
    problem.value =
      status === 404 || status === 405
        ? { title: "We can’t find this booking", body: "It may have been cancelled, or managing bookings isn’t available yet." }
        : { title: "We couldn’t load this booking", body: "Please refresh the page or try again in a few minutes." };
  }
  try {
    // A sample's times come from the sample hours, without waiting for the server.
    availability.value = sample.value ? savedSampleAvailability() ?? sampleAvailability() : await getAvailability();
  } catch {
    // No availability API yet: a local build uses the design's sample hours, elsewhere only "Type a time" is offered.
    availability.value = import.meta.env.DEV ? savedSampleAvailability() ?? sampleAvailability() : null;
  }
  loading.value = false;
  if (daySlots.value.length) time.value = daySlots.value[0];
  else chooseDay(dayOptions.value[1].iso);
}

onMounted(load);
watch(id, load);

function failure(err: unknown, fallback: string) {
  if (err instanceof AxiosError) {
    if ([404, 405].includes(err.response?.status ?? 0)) return "Managing bookings isn’t available yet. Please try again later.";
    return err.response?.data?.message || fallback;
  }
  return fallback;
}

async function sendSuggestion() {
  error.value = "";
  const when = chosenStart.value;
  if (!when) return (error.value = "Pick a time, or type one.");
  if (when.getTime() <= Date.now()) return (error.value = "That time has already passed. Pick a later one.");
  busy.value = true;
  try {
    if (!isDemoBooking(id.value)) booking.value = await suggestTime(id.value, { start_at: when.toISOString(), note: note.value.trim() });
    done.value = "suggested";
  } catch (err) {
    error.value = failure(err, "We couldn’t send the new time. Please try again.");
  } finally {
    busy.value = false;
  }
}

async function sendDecline() {
  error.value = "";
  if (!reason.value) return (error.value = "Pick the reason you’re declining.");
  if (reason.value === "other" && !message.value.trim()) return (error.value = `Tell ${clientFirst.value} what happened.`);
  if (!understood.value) return (error.value = "Tick the box to confirm the refund.");
  busy.value = true;
  try {
    if (!isDemoBooking(id.value)) booking.value = await declineBooking(id.value, { reason: reason.value, message: message.value.trim() });
    done.value = "declined";
  } catch (err) {
    error.value = failure(err, "We couldn’t decline the booking. Please try again.");
  } finally {
    busy.value = false;
  }
}

async function accept() {
  if (!booking.value) return;
  error.value = "";
  busy.value = true;
  try {
    if (!isDemoBooking(id.value)) booking.value = await acceptBooking(id.value);
    done.value = "accepted";
  } catch (err) {
    error.value = failure(err, "We couldn’t accept the booking. Please try again.");
  } finally {
    busy.value = false;
  }
}

function reported(updated: ServiceBooking) {
  reporting.value = false;
  booking.value = updated;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function naira(value: number) {
  return `₦${Math.round(value).toLocaleString("en-NG")}`;
}
</script>
