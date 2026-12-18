<template>
  <div class="bg-noun-bg px-4 pb-20 pt-8 sm:px-8 lg:px-16">
    <div class="mx-auto max-w-[1152px]">
      <SampleBookingNotice v-if="sample" class="mb-6">
        <RouterLink v-if="booking && !demo && !booking.released_at" :to="proSide" class="underline">{{ proSideLabel }}</RouterLink>
        <RouterLink :to="{ name: 'servi.bookings' }" class="underline">My bookings</RouterLink>
      </SampleBookingNotice>

      <div v-if="loading" class="flex min-h-[50vh] items-center justify-center" role="status">
        <Loader2 class="h-8 w-8 animate-spin text-noun-teal" aria-hidden="true" />
        <span class="sr-only">Loading your booking…</span>
      </div>

      <BookingProblemCard v-else-if="problem" :problem="problem" :sample-href="`/servi/bookings/${DEMO_BOOKING_ID}`" />

      <template v-else-if="booking">
        <!-- Where things stand -->
        <section class="flex flex-col gap-5 rounded-[10px] bg-[#00332E] p-6 text-white sm:flex-row sm:items-center sm:justify-between" data-test="pass-banner">
          <div class="flex items-start gap-4 sm:items-center">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-noun-cta">
              <component :is="banner.icon" class="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p class="font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-white/70">Booking {{ booking.reference }}</p>
              <h1 class="mt-1 font-syne text-[22px] font-bold leading-[28px] sm:text-[26px] sm:leading-[32px]">{{ banner.title }}</h1>
            </div>
          </div>
          <div class="shrink-0 rounded-[6px] bg-white/10 px-4 py-2">
            <p class="font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-white/70">Client</p>
            <p class="font-syne text-[15px] font-bold">{{ booking.client.name }}</p>
          </div>
        </section>

        <!-- Booked, but the card or transfer hasn't arrived: the slot is held for a while -->
        <section v-if="booking.status === 'awaiting_payment'" class="mt-6 rounded-[10px] border border-[#F5D9A8] bg-[#FFF8EA] p-5 sm:p-7" data-test="pass-pay">
          <h2 :class="h2">Finish paying to send your request</h2>
          <p :class="['mt-1', body]">
            {{ proFirst }} only sees your booking once {{ naira(booking.amount) }} is in escrow.
            <template v-if="holdLeft">Your {{ slotLabel(start) }} slot is held for <b class="font-mono">{{ holdLeft }}</b>.</template>
            <template v-else-if="booking.payment_expires_at">The hold on your slot has run out, so it may have gone.</template>
          </p>
          <fieldset class="mt-4 grid grid-cols-3 gap-2">
            <legend class="sr-only">Pay with</legend>
            <label
              v-for="option in PAY_METHODS"
              :key="option.value"
              class="flex cursor-pointer flex-col items-center gap-1 rounded-[6px] px-2 py-3 text-center font-hanken text-[12px] font-semibold"
              :class="payMethod === option.value ? 'bg-[#00332E] text-white' : 'bg-white text-noun-ink hover:bg-[#F4F3F0]'"
            >
              <input v-model="payMethod" type="radio" name="pass-payment" :value="option.value" class="sr-only" />
              <component :is="option.icon" class="h-4 w-4" aria-hidden="true" /> {{ option.label }}
            </label>
          </fieldset>
          <div class="mt-4 flex flex-col gap-3 sm:flex-row">
            <button type="button" :class="ctaButton" :disabled="busy || !allowed(booking, 'pay')" data-test="pass-pay-now" @click="payNow">
              <Loader2 v-if="busy" class="h-4 w-4 animate-spin" aria-hidden="true" /> Pay {{ naira(booking.amount) }}
            </button>
            <button v-if="allowed(booking, 'cancel')" type="button" :class="mutedButton" :disabled="busy" @click="dialog = 'cancel'">Cancel booking</button>
          </div>
        </section>

        <!-- Cancelled, by either side or because it wasn't paid -->
        <section v-if="booking.status === 'cancelled'" class="mt-6 rounded-[10px] bg-[#FDEBE7] p-5 sm:p-7" data-test="pass-cancelled">
          <h2 class="font-syne text-[20px] font-bold leading-[26px] text-[#7A1800]">{{ cancelTitle }}</h2>
          <p :class="['mt-1', body]">
            <template v-if="booking.refund">
              {{ naira(booking.refund.amount) }} {{ booking.refund.credited_at ? "is back in your Noun wallet." : "is on its way back to your Noun wallet." }}
            </template>
            <template v-else-if="!booking.paid_at">Nothing was charged.</template>
          </p>
          <p v-if="booking.cancel_message" class="mt-3 rounded-[6px] bg-white p-3 font-hanken text-[14px] italic text-noun-ink wrap-anywhere">“{{ booking.cancel_message }}”</p>
          <RouterLink :to="bookAgain" :class="[primaryButton, 'mt-4']">Book {{ proFirst }} again</RouterLink>
        </section>

        <!-- The pro asked for another time -->
        <section v-if="suggested" class="mt-6 rounded-[10px] border border-[#F5D9A8] bg-[#FFF8EA] p-5 sm:p-7" data-test="pass-suggestion">
          <h2 :class="h2">{{ proFirst }} suggested {{ slotLabel(suggested) }}</h2>
          <p :class="['mt-1', body]">You booked {{ slotLabel(start) }}. Your {{ naira(booking.amount) }} stays in escrow.</p>
          <p v-if="booking.suggestion_note" class="mt-3 rounded-[6px] bg-white p-3 font-hanken text-[14px] italic text-noun-ink">“{{ booking.suggestion_note }}”</p>
          <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button type="button" :class="primaryButton" :disabled="busy" data-test="accept-suggestion" @click="takeSuggestion">
              <Loader2 v-if="busy" class="h-4 w-4 animate-spin" aria-hidden="true" /> Accept {{ slotLabel(suggested) }}
            </button>
            <button v-if="allowed(booking, 'decline_suggestion')" type="button" :class="mutedButton" :disabled="busy" data-test="decline-suggestion" @click="dialog = 'decline_time'">
              Turn it down
            </button>
            <RouterLink :to="{ name: 'chat.home' }" :class="mutedButton"><MessageCircle class="h-4 w-4" aria-hidden="true" /> Message {{ proFirst }}</RouterLink>
          </div>
        </section>

        <BookingReportNotice v-if="booking.report" class="mt-6" :report="booking.report" viewer="client" />

        <div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
          <div class="flex min-w-0 flex-col gap-6">
            <!-- The pass -->
            <section class="overflow-hidden rounded-[10px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
              <div class="h-2 bg-noun-cta" aria-hidden="true" />
              <div class="p-5 sm:p-7">
                <div class="flex flex-wrap items-start justify-between gap-4">
                  <div class="flex min-w-0 items-center gap-3">
                    <img v-if="booking.pro?.avatar" :src="booking.pro.avatar" alt="" class="h-14 w-14 rounded-[8px] object-cover" />
                    <span v-else class="flex h-14 w-14 shrink-0 items-center justify-center rounded-[8px] bg-[#00332E] font-hanken text-[18px] font-bold text-white" aria-hidden="true">
                      {{ initialsOf(proName) }}
                    </span>
                    <div class="min-w-0">
                      <p v-if="proMeta" :class="kicker">{{ proMeta }}</p>
                      <p class="font-syne text-[20px] font-bold text-[#002323]">{{ proName }}</p>
                      <p v-if="venue" class="flex items-start gap-1 font-hanken text-[13px] text-[#46464B]">
                        <MapPin class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {{ venue.address }}
                      </p>
                    </div>
                  </div>
                  <div class="sm:text-right">
                    <p :class="eyebrow">
                      {{ booking.released_at ? "Paid out" : booking.status === "awaiting_payment" ? "To pay" : booking.status === "cancelled" ? "Refunded" : "In escrow" }}
                    </p>
                    <p class="font-syne text-[22px] font-bold text-[#002323]">{{ naira(booking.amount) }}</p>
                  </div>
                </div>

                <div class="mt-6 grid gap-4 border-t border-dashed border-[#D9D8D3] pt-6 sm:grid-cols-2">
                  <div class="rounded-[8px] bg-[#F4F3F0] p-4">
                    <p :class="eyebrow">Service</p>
                    <p class="mt-2 font-syne text-[18px] font-bold leading-6 text-[#002323]">{{ booking.service.title }}</p>
                    <p v-if="booking.duration_minutes" class="mt-3 flex items-center gap-2 font-hanken text-[13px] text-noun-ink">
                      <Clock class="h-4 w-4" aria-hidden="true" /> {{ booking.duration_minutes }} minutes
                    </p>
                  </div>
                  <div class="rounded-[8px] bg-[#EFEEEB] p-4">
                    <p :class="kicker">Your time</p>
                    <p class="mt-2 font-syne text-[18px] font-bold leading-6 text-[#002323]">{{ slotLabel(start) }}</p>
                    <p v-if="venue?.name" class="mt-3 flex items-center gap-2 font-hanken text-[13px] text-noun-ink">
                      <Store class="h-4 w-4" aria-hidden="true" /> {{ venue.name }}
                    </p>
                  </div>
                </div>

                <!-- Check-in PIN: only once the pro has accepted, and until it's been used -->
                <div v-if="showPin" class="mt-4 flex flex-col gap-4 rounded-[8px] border border-[#E3E2DD] bg-[#F4F3F0] p-5 sm:flex-row sm:items-center sm:justify-between" data-test="pass-pin">
                  <div>
                    <p :class="eyebrow">Check-in PIN</p>
                    <p class="mt-1 max-w-[280px] font-hanken text-[14px] leading-5 text-[#46464B]">
                      Tell {{ proFirst }} this PIN when you arrive. Don’t share it before then.
                    </p>
                  </div>
                  <div>
                    <p class="flex gap-2" :aria-label="`PIN ${booking.pin!.split('').join(' ')}`">
                      <span v-for="(digit, index) in booking.pin" :key="index" class="flex h-12 w-11 items-center justify-center rounded-[6px] bg-white font-syne text-[22px] font-bold text-[#002323] shadow-sm" aria-hidden="true">{{ digit }}</span>
                    </p>
                    <button type="button" class="mt-2 inline-flex items-center gap-1.5 font-hanken text-[13px] font-bold text-noun-orange hover:underline" @click="copyPin">
                      <Copy class="h-3.5 w-3.5" aria-hidden="true" /> {{ copied ? "Copied" : "Copy PIN" }}
                    </button>
                  </div>
                </div>

                <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <a v-if="venue" :href="directions" target="_blank" rel="noopener noreferrer" :class="tile"><Navigation class="h-5 w-5" aria-hidden="true" /> Get directions</a>
                  <button v-if="upcoming" type="button" :class="tile" @click="addToCalendar"><CalendarPlus class="h-5 w-5" aria-hidden="true" /> Add to calendar</button>
                  <RouterLink :to="{ name: 'chat.home' }" :class="tile"><MessageCircle class="h-5 w-5" aria-hidden="true" /> Message {{ proFirst }}</RouterLink>
                  <RouterLink v-if="upcoming" :to="{ name: 'chat.home' }" :class="tile"><CalendarClock class="h-5 w-5" aria-hidden="true" /> Ask to reschedule</RouterLink>
                </div>

                <div v-if="(allowed(booking, 'cancel') && booking.status !== 'awaiting_payment') || allowed(booking, 'report')" class="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#E3E2DD] pt-4">
                  <button
                    v-if="allowed(booking, 'cancel') && booking.status !== 'awaiting_payment'"
                    type="button"
                    class="font-hanken text-[13px] font-bold text-[#B22200] hover:underline"
                    data-test="pass-cancel"
                    @click="dialog = 'cancel'"
                  >
                    Cancel booking
                  </button>
                  <button v-if="allowed(booking, 'report')" type="button" class="inline-flex items-center gap-1.5 font-hanken text-[13px] font-bold text-noun-ink hover:underline" data-test="pass-report" @click="dialog = 'report'">
                    <Flag class="h-3.5 w-3.5" aria-hidden="true" /> Report a problem
                  </button>
                </div>
              </div>
            </section>

            <section v-if="venue" :class="card">
              <h2 :class="h2">Where to go</h2>
              <p class="mt-2 font-hanken text-[15px] text-noun-ink"><b v-if="venue.name" class="block">{{ venue.name }}</b>{{ venue.address }}</p>
              <dl v-if="venue.notes?.length" class="mt-4 grid gap-3 sm:grid-cols-2">
                <div v-for="item in venue.notes" :key="item.title" class="rounded-[8px] bg-[#F4F3F0] p-4">
                  <dt :class="eyebrow">{{ item.title }}</dt>
                  <dd :class="['mt-1', body]">{{ item.body }}</dd>
                </div>
              </dl>
            </section>
          </div>

          <!-- Progress -->
          <aside class="flex min-w-0 flex-col gap-6">
            <section :class="card">
              <p :class="kicker">Progress</p>
              <h2 :class="['mt-1', h2]">Your appointment</h2>
              <ol class="mt-5 flex flex-col">
                <li v-for="(item, index) in steps" :key="item.title" class="flex gap-3" :aria-current="item.state === 'now' ? 'step' : undefined">
                  <span class="flex flex-col items-center">
                    <span
                      class="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]"
                      :class="item.state === 'done' ? 'bg-[#00332E] text-white' : item.state === 'now' ? 'bg-noun-cta text-white' : 'bg-[#EFEEEB] text-[#707978]'"
                    >
                      <component :is="item.state === 'done' ? Check : item.icon" class="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span v-if="index < steps.length - 1" class="w-0.5 flex-1" :class="item.state === 'done' ? 'bg-[#00332E]' : 'bg-[#E3E2DD]'" aria-hidden="true" />
                  </span>
                  <div class="min-w-0 flex-1 pb-6" :class="item.state === 'next' ? 'opacity-70' : ''">
                    <p class="flex flex-wrap items-baseline justify-between gap-x-3 font-hanken text-[14px] font-bold text-noun-ink">
                      {{ item.title }} <span v-if="item.at" class="text-[12px] font-semibold text-[#46464B]">{{ timeLabel(new Date(item.at)) }}</span>
                    </p>
                    <p :class="['mt-0.5', body]">{{ item.body }}</p>
                    <p v-if="item.state === 'now' && item.countdown" class="mt-2 rounded-[6px] bg-[#F4F3F0] px-3 py-2 font-hanken text-[13px] text-noun-ink" data-test="pass-countdown">
                      Starts in <b class="font-mono">{{ item.countdown }}</b>
                    </p>
                  </div>
                </li>
              </ol>

              <div v-if="booking.status === 'completed' && !booking.released_at && allowed(booking, 'release')" class="border-t border-[#E3E2DD] pt-5">
                <label class="flex items-start gap-3 font-hanken text-[14px] text-noun-ink">
                  <input v-model="happy" type="checkbox" class="mt-0.5 h-5 w-5 rounded border-[#C9C8C3] text-[#00332E] focus:ring-noun-teal" />
                  I’m happy with the work. Release {{ naira(booking.amount) }} to {{ proFirst }}. This can’t be undone.
                </label>
                <button type="button" :class="[ctaButton, 'mt-4 w-full']" :disabled="!happy || busy" data-test="pass-release" @click="release">
                  <Loader2 v-if="busy" class="h-4 w-4 animate-spin" aria-hidden="true" /> Approve and release payment
                </button>
                <p v-if="booking.auto_release_at" class="mt-3 font-hanken text-[12px] text-[#46464B]" data-test="pass-auto-release">
                  If you don’t approve or report a problem, the payment goes to {{ proFirst }} on {{ slotLabel(new Date(booking.auto_release_at)) }}.
                </p>
                <button v-if="allowed(booking, 'report')" type="button" class="mt-3 font-hanken text-[13px] font-bold text-noun-ink underline" @click="dialog = 'report'">
                  Not happy? Report a problem instead
                </button>
              </div>
            </section>

            <section class="rounded-[10px] bg-[#EFEEEB] p-5 sm:p-7">
              <p class="flex items-center gap-2 font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-[#002323]">
                <ShieldCheck class="h-4 w-4" aria-hidden="true" /> Noun escrow
              </p>
              <h2 :class="['mt-2', h2]">{{ booking.released_at ? `${naira(booking.amount)} was released` : `Your ${naira(booking.amount)} is held safely` }}</h2>
              <p :class="['mt-2', body]">
                <template v-if="booking.released_at">You approved the work, so escrow paid {{ proFirst }}.</template>
                <template v-else>{{ proFirst }} is paid only after you approve the work. If {{ proFirst }} can’t take the appointment, the full amount goes back to your Noun wallet.</template>
              </p>
            </section>
          </aside>
        </div>

        <CancelBookingDialog
          v-if="dialog === 'cancel' || dialog === 'decline_time'"
          :open="true"
          :booking="booking"
          :kind="dialog === 'decline_time' ? 'decline_time' : 'cancel'"
          @close="dialog = null"
          @done="settled"
        />
        <ReportBookingDialog v-if="dialog === 'report'" :open="true" :booking="booking" side="client" @close="dialog = null" @done="settled" />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, type Component } from "vue";
import { useRouter } from "vue-router";
import { useHead } from "@unhead/vue";
import { toast } from "vue3-toastify";
import {
  BadgeCheck,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  Check,
  CircleX,
  Clock,
  Copy,
  CreditCard,
  Flag,
  Hourglass,
  Landmark,
  Wallet,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Scissors,
  ShieldCheck,
  Store,
  WalletCards,
} from "lucide-vue-next";
import BookingProblemCard from "../../components/noun/booking/BookingProblemCard.vue";
import BookingReportNotice from "../../components/noun/booking/BookingReportNotice.vue";
import CancelBookingDialog from "../../components/noun/booking/CancelBookingDialog.vue";
import ReportBookingDialog from "../../components/noun/booking/ReportBookingDialog.vue";
import SampleBookingNotice from "../../components/noun/booking/SampleBookingNotice.vue";
import { bookingClasses } from "../../components/noun/booking/styles";
import { bookingActionMessage, useNow, useServiceBooking } from "../../composables/useServiceBooking";
import { isoDate } from "../../services/serviceAvailability";
import {
  acceptSuggestion,
  allowed,
  bookingCalendarFile,
  CANCEL_REASONS,
  confirmBookingPayment,
  countdownLabel,
  DEMO_BOOKING_ID,
  firstNameOf,
  initialsOf,
  naira,
  payBooking,
  releaseBooking,
  slotLabel,
  timeLabel,
  type PaymentMethod,
  type ServiceBooking,
} from "../../services/serviceBookings";
import { useAuthStore } from "../../stores/auth";
import { openAlatPayWidget } from "../../utils/alatpay";

// Servi, the client's side of a booking (Figma 2740:23857): the appointment pass, its check-in PIN and progress.
// Left out of the design until they're true: the live "on station" status, the map picture and the escrow licence claim.
const { card, eyebrow, kicker, h2, body, primaryButton, mutedButton, ctaButton } = bookingClasses;
const tile = "flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-[6px] bg-[#EFEEEB] px-2 py-3 text-center font-hanken text-[12px] font-bold text-[#002323] hover:bg-[#E3E2DD]";

const router = useRouter();
const authStore = useAuthStore();
const { demo, sample, booking, loading, problem, load } = useServiceBooking("confirmed");
const now = useNow();
const copied = ref(false);
const happy = ref(false);
const busy = ref(false);
const dialog = ref<"cancel" | "decline_time" | "report" | null>(null);
const payMethod = ref<PaymentMethod>(booking.value?.payment_method ?? "transfer");

const PAY_METHODS = [
  { value: "transfer" as const, label: "Bank transfer", icon: Landmark },
  { value: "card" as const, label: "Debit card", icon: CreditCard },
  { value: "wallet" as const, label: "Noun wallet", icon: Wallet },
];

// A booking the pro couldn't take, or didn't answer in time, has its own page: the refund and other times.
watch(booking, (value) => {
  if (value?.status === "declined" || value?.status === "expired") router.replace({ name: "service-booking.declined", params: { id: String(value.id) } });
  if (value?.payment_method) payMethod.value = value.payment_method;
});

/** A dialog finished: show the booking as the server now has it. */
function settled(updated: ServiceBooking) {
  dialog.value = null;
  booking.value = updated;
}

const holdLeft = computed(() => (booking.value?.payment_expires_at ? countdownLabel(Date.parse(booking.value.payment_expires_at), now.value) : ""));
const replyLeft = computed(() => (booking.value?.respond_by ? countdownLabel(Date.parse(booking.value.respond_by), now.value) : ""));
const bookAgain = computed(() => ({ name: "servi", query: booking.value?.service.id ? { service: String(booking.value.service.id) } : {} }));
const cancelTitle = computed(() => {
  const value = booking.value;
  if (!value) return "";
  if (value.cancelled_by === "system" || value.cancel_reason === "unpaid") return "Cancelled: the payment didn’t arrive in time";
  if (value.cancel_reason === "declined_new_time") return "You turned down the new time, so the booking was cancelled";
  if (value.cancelled_by === "pro") return `${proFirst.value} cancelled this booking`;
  const reason = CANCEL_REASONS.find((item) => item.value === value.cancel_reason)?.title;
  return reason ? `You cancelled this booking: ${reason.toLowerCase()}` : "You cancelled this booking";
});

/** Pay for a booking that's waiting for its payment: ALATPay for a card or transfer, the wallet at once. */
async function payNow() {
  const value = booking.value;
  if (!value) return;
  busy.value = true;
  let windowOpen = false;
  try {
    const { booking: updated, checkout } = await payBooking(value.id, payMethod.value);
    booking.value = updated;
    if (!checkout || updated.status !== "awaiting_payment") return;
    const user = authStore.user;
    windowOpen = true;
    await openAlatPayWidget({
      amount: Number(checkout.amount),
      reference: checkout.reference,
      user: { email: user?.email ?? "", phone: user?.phone ?? "", first_name: user?.first_name ?? "", last_name: user?.last_name ?? "" },
      onSuccess: async (transactionId) => {
        try {
          booking.value = await confirmBookingPayment(value.id, { reference: checkout.reference, transaction_id: transactionId });
        } catch {
          toast.info("We’re still checking your payment. This page updates when it arrives.");
          load();
        }
        busy.value = false;
      },
      onClose: () => {
        busy.value = false;
        load();
      },
    });
  } catch (error) {
    windowOpen = false;
    toast.error(bookingActionMessage(error, "We couldn’t start the payment. Please try again."));
  } finally {
    if (!windowOpen) busy.value = false;
  }
}

const start = computed(() => new Date(booking.value?.start_at ?? Date.now()));
const suggested = computed(() => {
  const value = booking.value;
  return value?.status === "time_suggested" && value.suggested_start_at ? new Date(value.suggested_start_at) : null;
});
/** A sample booking's other side: the pro's day it falls on. */
const proSide = computed(() => ({ name: "service-bookings", query: { date: isoDate(start.value) } }));
const proSideLabel = computed(
  () =>
    ({
      pending: "Next: answer it as the pro",
      confirmed: "Next: check the client in as the pro",
      in_progress: "Next: mark it done as the pro",
    })[booking.value?.status as string] ?? "See the pro’s side",
);
const proName = computed(() => booking.value?.pro?.name ?? "Your pro");
const proFirst = computed(() => firstNameOf(booking.value?.pro?.name, "your pro"));
const venue = computed(() => booking.value?.pro?.venue ?? null);
const directions = computed(() => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.value?.address ?? "")}`);
const proMeta = computed(() => {
  const pro = booking.value?.pro;
  if (!pro) return "";
  return [pro.verified ? `Verified ${pro.headline?.toLowerCase() ?? "pro"}` : pro.headline, pro.rating ? `${pro.rating.toFixed(1)} ★` : ""].filter(Boolean).join(" · ");
});
const upcoming = computed(() => ["pending", "confirmed", "time_suggested"].includes(booking.value?.status ?? ""));
const showPin = computed(() => booking.value?.status === "confirmed" && Boolean(booking.value.pin));

const banner = computed<{ icon: Component; title: string }>(() => {
  const value = booking.value;
  if (value?.released_at) return { icon: BadgeCheck, title: `All done. ${proFirst.value} has been paid.` };
  switch (value?.status) {
    case "awaiting_payment":
      return { icon: CreditCard, title: "Your time is held. Finish paying to send the request" };
    case "pending":
      return { icon: Hourglass, title: `Waiting for ${proFirst.value} to accept` };
    case "time_suggested":
      return { icon: CalendarClock, title: `${proFirst.value} suggested another time` };
    case "in_progress":
      return { icon: Scissors, title: "You’re checked in" };
    case "completed":
      return { icon: WalletCards, title: `${proFirst.value} says the work is done` };
    case "cancelled":
      return { icon: CircleX, title: "This booking was cancelled" };
    default:
      return { icon: CalendarCheck, title: "Booking accepted. Your time is reserved." };
  }
});

/** Paid → accepted → arrive → service → approve. The first one not done is the current one. */
const steps = computed(() => {
  const value = booking.value;
  if (!value) return [];
  const accepted = ["confirmed", "in_progress", "completed"].includes(value.status);
  const arrived = ["in_progress", "completed"].includes(value.status);
  const paid = value.status !== "awaiting_payment";
  const waitingBody = replyLeft.value ? `${proFirst.value} has ${replyLeft.value} to reply, or you’re refunded.` : `${proFirst.value} hasn’t replied yet.`;
  const list = [
    {
      title: paid ? `Booked and paid ${naira(value.amount)}` : `Pay ${naira(value.amount)}`,
      body: paid ? "Your payment is held in Noun escrow." : "Your request goes to the pro once it’s paid.",
      at: paid ? value.paid_at : null,
      done: paid,
      icon: WalletCards,
    },
    { title: `Accepted by ${proFirst.value}`, body: accepted ? `Your time is reserved: ${slotLabel(start.value)}.` : waitingBody, at: value.accepted_at, done: accepted, icon: CalendarCheck },
    { title: "Arrive and check in", body: `Give ${proFirst.value} your PIN when you arrive.`, at: value.checked_in_at, done: arrived, icon: MapPin, countdown: countdownLabel(start.value.getTime(), now.value) },
    { title: "Your service", body: value.service.title, at: value.completed_at, done: value.status === "completed", icon: Scissors },
    { title: "Approve and release payment", body: "Check the work, then release the money.", at: value.released_at, done: Boolean(value.released_at), icon: BadgeCheck },
  ];
  const current = value.status === "cancelled" ? -1 : list.findIndex((item) => !item.done);
  return list.map((item, index) => ({ ...item, state: item.done ? "done" : index === current ? "now" : "next" }));
});

useHead({ title: () => (booking.value ? `Booking ${booking.value.reference} — Noun` : "Appointment pass — Noun"), meta: [{ name: "robots", content: "noindex, nofollow" }] });

async function copyPin() {
  try {
    await navigator.clipboard.writeText(booking.value?.pin ?? "");
    copied.value = true;
    setTimeout(() => (copied.value = false), 2000);
  } catch {
    toast.error("Couldn’t copy. Please read the PIN out instead.");
  }
}

function addToCalendar() {
  if (!booking.value) return;
  const url = URL.createObjectURL(new Blob([bookingCalendarFile(booking.value)], { type: "text/calendar" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "servi-booking.ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function takeSuggestion() {
  if (!booking.value) return;
  busy.value = true;
  try {
    booking.value = await acceptSuggestion(booking.value.id);
  } catch (error) {
    toast.error(bookingActionMessage(error, "We couldn’t accept the new time. Please try again."));
  } finally {
    busy.value = false;
  }
}

async function release() {
  if (!booking.value || !happy.value) return;
  busy.value = true;
  try {
    booking.value = demo.value ? { ...booking.value, released_at: new Date().toISOString() } : await releaseBooking(booking.value.id);
  } catch (error) {
    toast.error(bookingActionMessage(error, "We couldn’t release the payment. Please try again."));
  } finally {
    busy.value = false;
  }
}
</script>
