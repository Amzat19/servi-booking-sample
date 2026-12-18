<template>
  <div class="bg-noun-bg px-4 pb-20 pt-8 sm:px-8 lg:px-16">
    <div class="mx-auto max-w-[1024px]">
      <SampleBookingNotice v-if="sample" class="mb-6">
        <RouterLink :to="{ name: 'servi.bookings' }" class="underline">My bookings</RouterLink>
      </SampleBookingNotice>

      <div v-if="loading" class="flex min-h-[50vh] items-center justify-center" role="status">
        <Loader2 class="h-8 w-8 animate-spin text-noun-teal" aria-hidden="true" />
        <span class="sr-only">Loading your booking…</span>
      </div>

      <BookingProblemCard v-else-if="problem" :problem="problem" :sample-href="`/servi/bookings/${DEMO_BOOKING_ID}/declined`" />

      <section v-else-if="booking && rebooked" class="mx-auto mt-6 max-w-[620px] rounded-[10px] bg-white px-6 py-12 text-center" role="status">
        <CalendarCheck class="mx-auto h-10 w-10 text-noun-emerald" aria-hidden="true" />
        <h1 class="mt-4 font-syne text-[26px] font-bold text-[#002323]">New time requested</h1>
        <p class="mt-2 font-hanken text-[15px] text-[#46464B]">
          We’ve asked {{ proFirst }} for {{ slotLabel(new Date(rebooked)) }}, paid from your Noun wallet. We’ll tell you when they reply.
        </p>
        <RouterLink :to="{ name: 'service-booking.pass', params: { id: String(booking.id) } }" :class="[primaryButton, 'mt-6']">See your booking</RouterLink>
      </section>

      <template v-else-if="booking">
        <section class="flex flex-col gap-4 rounded-[10px] bg-[#FDEBE7] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex items-start gap-4">
            <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-[8px] bg-[#B22200] text-white"><CalendarX class="h-5 w-5" aria-hidden="true" /></span>
            <div>
              <p class="font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-[#B22200]">Booking {{ booking.reference }} · {{ slotLabel(start) }}</p>
              <p class="mt-1 font-syne text-[18px] font-bold leading-6 text-[#7A1800]">{{ expired ? "No reply in time" : "Appointment not available" }}</p>
            </div>
          </div>
          <span class="inline-flex items-center gap-2 self-start rounded-full bg-white px-4 py-2 font-hanken text-[13px] font-bold text-[#002323] sm:self-auto">
            <Lock class="h-3.5 w-3.5" aria-hidden="true" /> {{ refunded ? `${naira(refundAmount)} refunded` : `${naira(booking.amount)} refund on its way` }}
          </span>
        </section>

        <p :class="[eyebrow, 'mt-8']">{{ booking.client.name }}</p>
        <h1 class="mt-2 max-w-[820px] font-syne text-[32px] font-bold leading-[38px] tracking-[-0.64px] text-[#002323] sm:text-[48px] sm:leading-[54px]" data-test="declined-title">
          {{ expired ? `${proFirst} didn’t reply to your ${timeLabel(start)} booking in time` : `${proFirst} couldn’t accept your ${timeLabel(start)} booking` }}
        </h1>
        <p class="mt-4 max-w-[640px] font-hanken text-[16px] leading-6 text-[#46464B]">
          Your money was never paid to {{ proFirst }}. It was held in Noun escrow{{ refunded ? " and is back in your Noun wallet." : ", and it’s on its way back to your Noun wallet." }}
        </p>

        <section class="mt-6 flex flex-col gap-5 rounded-[10px] bg-[#EFEEEB] p-6 sm:flex-row">
          <img v-if="booking.pro?.avatar" :src="booking.pro.avatar" alt="" class="h-20 w-20 rounded-[8px] object-cover" />
          <span v-else class="flex h-20 w-20 shrink-0 items-center justify-center rounded-[8px] bg-[#00332E] font-hanken text-[24px] font-bold text-white" aria-hidden="true">{{ initialsOf(proName) }}</span>
          <div class="min-w-0 flex-1">
            <p class="flex flex-wrap items-baseline justify-between gap-2">
              <span class="font-syne text-[18px] font-bold text-[#002323]">{{ proName }}</span>
              <span v-if="booking.declined_at" class="font-hanken text-[12px] font-semibold text-[#46464B]">Declined {{ slotLabel(new Date(booking.declined_at)) }}</span>
              <span v-else-if="booking.expired_at" class="font-hanken text-[12px] font-semibold text-[#46464B]" data-test="declined-expired">Expired {{ slotLabel(new Date(booking.expired_at)) }}</span>
            </p>
            <div v-if="reasonTitle || booking.decline_message" class="mt-3 rounded-[6px] bg-white p-4">
              <p v-if="reasonTitle" :class="kicker">Reason: {{ reasonTitle }}</p>
              <p v-if="booking.decline_message" class="mt-1 whitespace-pre-line font-hanken text-[14px] italic leading-[21px] text-noun-ink">“{{ booking.decline_message }}”</p>
            </div>
            <p v-if="booking.pro?.venue" class="mt-3 flex items-start gap-1.5 font-hanken text-[13px] text-[#46464B]"><MapPin class="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {{ booking.pro.venue.address }}</p>
          </div>
        </section>

        <h2 class="mt-12 font-syne text-[26px] font-bold leading-8 text-[#002323]">What would you like to do?</h2>
        <div class="mt-5 grid gap-6 md:grid-cols-2">
          <!-- Keep the refund -->
          <section class="flex flex-col rounded-[10px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            <p :class="kicker">Option 1</p>
            <h3 :class="['mt-1', h2]">Keep the refund</h3>
            <p :class="['mt-2', body]">The full amount goes back to your Noun wallet. You can spend it on Noun or withdraw it.</p>
            <div class="mt-4 rounded-[8px] bg-[#F4F3F0] p-5">
              <p :class="eyebrow">{{ refunded ? "Refunded" : "To be refunded" }}</p>
              <p class="mt-1 font-syne text-[32px] font-bold leading-10 text-[#002323]">{{ naira(refundAmount) }}</p>
              <p v-if="walletBalance !== null" class="mt-2 flex justify-between gap-3 font-hanken text-[13px] text-noun-ink"><span>Wallet balance now</span> <b>{{ naira(walletBalance) }}</b></p>
            </div>
            <div class="flex flex-1 items-end pt-5"><RouterLink :to="walletRoute" :class="[primaryButton, 'w-full']"><WalletCards class="h-4 w-4" aria-hidden="true" /> View my Noun wallet</RouterLink></div>
          </section>

          <!-- Book again -->
          <section class="flex flex-col rounded-[10px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            <p :class="kicker">Option 2</p>
            <h3 :class="['mt-1', h2]">Book another time or another pro</h3>
            <p :class="['mt-2', body]">Pay from your wallet, without entering your card again.</p>
            <fieldset v-if="slots.length" class="mt-4 rounded-[8px] bg-[#F4F3F0] p-5">
              <legend class="sr-only">Another time with {{ proFirst }}</legend>
              <p :class="eyebrow" aria-hidden="true">Another time with {{ proFirst }}</p>
              <div class="mt-3 grid gap-2 sm:grid-cols-2">
                <label v-for="slot in slots" :key="slot" class="cursor-pointer rounded-[6px] border-2 bg-white px-4 py-3 font-hanken text-[14px] font-semibold text-noun-ink focus-within:ring-2 focus-within:ring-noun-teal" :class="chosen === slot ? 'border-[#00332E]' : 'border-transparent'">
                  <input v-model="chosen" type="radio" name="another-time" :value="slot" class="sr-only" /> {{ slotLabel(new Date(slot)) }}
                </label>
              </div>
              <button type="button" :class="[ctaButton, 'mt-4 w-full']" :disabled="!chosen || busy || !refunded" data-test="declined-rebook" @click="rebook">
                <Loader2 v-if="busy" class="h-4 w-4 animate-spin" aria-hidden="true" /> Request this time · {{ naira(booking.amount) }}
              </button>
              <p v-if="!refunded" class="mt-2 font-hanken text-[12px] text-[#46464B]">You can book again once the refund reaches your wallet.</p>
            </fieldset>
            <p v-else :class="['mt-4', body]">{{ proFirst }} has no other open times right now.</p>
            <div class="flex flex-1 items-end pt-5"><RouterLink :to="{ name: 'servi' }" :class="[mutedButton, 'w-full']"><Search class="h-4 w-4" aria-hidden="true" /> Find another pro</RouterLink></div>
          </section>
        </div>

        <section class="mt-8 flex flex-col gap-5 rounded-[10px] bg-[#00332E] p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p class="flex items-center gap-2 font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-white/70"><ShieldCheck class="h-4 w-4" aria-hidden="true" /> Noun escrow</p>
            <h2 class="mt-2 font-syne text-[22px] font-bold">Something not right?</h2>
            <p class="mt-1 max-w-[520px] font-hanken text-[14px] leading-[21px] text-white/80">If the refund doesn’t show in your wallet, send us your booking number and we’ll look into it.</p>
          </div>
          <a :href="`mailto:${company.supportEmail}?subject=${encodeURIComponent(`Booking ${booking.reference}`)}`" class="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-[6px] bg-white px-6 font-hanken text-[14px] font-bold text-[#00332E]"><Headset class="h-4 w-4" aria-hidden="true" /> Contact support</a>
        </section>

        <section v-if="booking.refund" class="mt-8" aria-labelledby="refund-record">
          <h2 id="refund-record" :class="eyebrow">Refund record</h2>
          <div class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[8px] bg-white p-4 font-hanken text-[14px] text-noun-ink">
            <span class="min-w-0"><b class="block">Escrow refund: {{ booking.service.title }}</b><span class="text-[13px] text-[#46464B]">{{ booking.refund.reference ? `Reference ${booking.refund.reference}` : booking.reference }}</span></span>
            <span class="text-right"><b class="block">+ {{ naira(booking.refund.amount) }}</b><span class="text-[12px] text-[#46464B]">{{ booking.refund.credited_at ? "In your wallet" : "On its way" }}</span></span>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useHead } from "@unhead/vue";
import axios from "axios";
import { toast } from "vue3-toastify";
import { CalendarCheck, CalendarX, Headset, Loader2, Lock, MapPin, Search, ShieldCheck, WalletCards } from "lucide-vue-next";
import BookingProblemCard from "../../components/noun/booking/BookingProblemCard.vue";
import SampleBookingNotice from "../../components/noun/booking/SampleBookingNotice.vue";
import { bookingClasses } from "../../components/noun/booking/styles";
import { bookingActionMessage, useServiceBooking } from "../../composables/useServiceBooking";
import { company } from "../../config/company";
import { useAuthStore } from "../../stores/auth";
import type { Wallet } from "../../utils/types";
import { DECLINE_REASONS, DEMO_BOOKING_ID, firstNameOf, initialsOf, naira, rebookBooking, slotLabel, timeLabel } from "../../services/serviceBookings";

// Servi, what the client sees when the pro couldn't take the booking (Figma 2745:25863): the reason, the refund, and
// booking again. Left out of the design until they're true: withdrawal speed and fee, 24/7 support, and nearby pros.
const { eyebrow, kicker, h2, body, primaryButton, mutedButton, ctaButton } = bookingClasses;

const router = useRouter();
const authStore = useAuthStore();
const { demo, sample, booking, loading, problem } = useServiceBooking("declined");
const walletBalance = ref<number | null>(null);
const chosen = ref("");
const busy = ref(false);
const rebooked = ref("");

const start = computed(() => new Date(booking.value?.start_at ?? Date.now()));
const proName = computed(() => booking.value?.pro?.name ?? "Your pro");
const proFirst = computed(() => firstNameOf(booking.value?.pro?.name, "Your pro"));
/** The pro didn't answer by `respond_by`: the same refund and other times as a decline, in other words. */
const expired = computed(() => booking.value?.status === "expired");
const reasonTitle = computed(() => {
  const reason = booking.value?.decline_reason;
  return reason && reason !== "other" ? DECLINE_REASONS.find((item) => item.value === reason)?.title ?? "" : "";
});
/** Only the backend knows the money has landed; a declined booking alone doesn't prove it. */
const refunded = computed(() => Boolean(booking.value?.refund?.credited_at));
const refundAmount = computed(() => booking.value?.refund?.amount ?? booking.value?.amount ?? 0);
const slots = computed(() => (booking.value?.open_slots ?? []).filter((slot) => Date.parse(slot) > Date.now()));
const walletRoute = computed(() =>
  authStore.user?.username ? { name: "profile.wallet", params: { username: authStore.user.username } } : { name: "noun-wallet" },
);

useHead({ title: "Booking not available — Noun", meta: [{ name: "robots", content: "noindex, nofollow" }] });

watch(booking, (value) => {
  if (!value) return;
  // Any other booking belongs on its pass.
  if (value.status !== "declined" && value.status !== "expired" && !rebooked.value) {
    router.replace({ name: "service-booking.pass", params: { id: String(value.id) } });
    return;
  }
  if (!sample.value) loadWallet();
});

async function loadWallet() {
  try {
    const { data } = await axios.get<{ data: Wallet | null }>("/wallet");
    walletBalance.value = data.data ? Number(data.data.withdrawable_balance ?? 0) : null;
  } catch {
    walletBalance.value = null; // the balance is a nicety; the wallet page has it
  }
}

async function rebook() {
  if (!booking.value || !chosen.value) return;
  busy.value = true;
  try {
    if (!demo.value) {
      const updated = await rebookBooking(booking.value.id, chosen.value);
      rebooked.value = chosen.value;
      booking.value = updated;
    }
    rebooked.value = chosen.value;
  } catch (error) {
    toast.error(bookingActionMessage(error, "We couldn’t request that time. Please try again."));
  } finally {
    busy.value = false;
  }
}
</script>
