<template>
  <div class="bg-noun-bg px-4 pb-20 pt-8 sm:px-8 lg:px-16 lg:pt-10">
    <div class="mx-auto max-w-[1152px]">
      <p :class="kicker">Servi</p>
      <h1 class="mt-2 font-syne text-[32px] font-bold leading-[38px] tracking-[-0.64px] text-[#002323] sm:text-[40px] sm:leading-[46px]">My bookings</h1>
      <p class="mt-2 font-hanken text-[15px] text-[#46464B]">Pros you’ve booked, and where each booking stands.</p>

      <SampleBookingNotice v-if="sample" class="mt-6">
        <RouterLink :to="{ name: 'service-booking.pass', params: { id: DEMO_BOOKING_ID } }" class="underline">See the design’s example pass</RouterLink>
        <button v-if="bookings.length" type="button" class="underline" @click="clear">Clear my sample bookings</button>
      </SampleBookingNotice>

      <div v-if="loading" class="flex min-h-[40vh] items-center justify-center" role="status">
        <Loader2 class="h-8 w-8 animate-spin text-noun-teal" aria-hidden="true" />
        <span class="sr-only">Loading your bookings…</span>
      </div>

      <section v-else-if="problem" class="mx-auto mt-10 max-w-[560px] rounded-[10px] bg-white px-6 py-12 text-center">
        <CalendarX class="mx-auto h-8 w-8 text-[#9A9A94]" aria-hidden="true" />
        <h2 class="mt-4 font-syne text-[22px] font-bold text-[#002323]">{{ problem.title }}</h2>
        <p class="mt-2 font-hanken text-[15px] text-[#46464B]">{{ problem.body }}</p>
        <button v-if="problem.retry" type="button" :class="[primaryButton, 'mt-6']" @click="load">Try again</button>
      </section>

      <section v-else-if="!bookings.length" class="mx-auto mt-10 max-w-[560px] rounded-[10px] bg-white px-6 py-12 text-center" data-test="no-bookings">
        <CalendarCheck class="mx-auto h-8 w-8 text-[#9A9A94]" aria-hidden="true" />
        <h2 class="mt-4 font-syne text-[22px] font-bold text-[#002323]">You haven’t booked a pro yet</h2>
        <p class="mt-2 font-hanken text-[15px] text-[#46464B]">Your bookings will show here, with your check-in PIN once the pro accepts.</p>
        <RouterLink :to="{ name: 'servi' }" :class="[primaryButton, 'mt-6']">Book a pro</RouterLink>
      </section>

      <ul v-else class="mt-8 flex flex-col gap-3">
        <li v-for="item in bookings" :key="item.id">
          <RouterLink
            :to="{ name: ['declined', 'expired'].includes(item.status) ? 'service-booking.declined' : 'service-booking.pass', params: { id: String(item.id) } }"
            class="grid gap-3 rounded-[10px] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#FAFAF8] sm:grid-cols-[180px_minmax(0,1fr)_auto_auto] sm:items-center sm:gap-5"
            data-test="client-booking"
          >
            <span class="font-hanken text-[14px] font-bold text-noun-ink">{{ slotLabel(new Date(item.start_at)) }}</span>
            <span class="min-w-0">
              <span class="block font-syne text-[17px] font-bold leading-6 text-[#002323]">{{ item.service.title }}</span>
              <span class="block font-hanken text-[13px] text-[#46464B]">{{ item.pro?.name ?? "Your pro" }} · {{ item.reference }}</span>
            </span>
            <span class="justify-self-start rounded-full px-3 py-1 font-hanken text-[12px] font-bold" :class="tone(item)">{{ statusText(item) }}</span>
            <span class="flex items-center gap-2 font-syne text-[16px] font-bold text-[#002323]">{{ naira(item.amount) }} <ChevronRight class="h-4 w-4 text-[#9A9A94]" aria-hidden="true" /></span>
          </RouterLink>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useHead } from "@unhead/vue";
import { CalendarCheck, CalendarX, ChevronRight, Loader2 } from "lucide-vue-next";
import SampleBookingNotice from "../../components/noun/booking/SampleBookingNotice.vue";
import { bookingClasses } from "../../components/noun/booking/styles";
import { bookingsKnownMissing, clearSampleBookings, sampleBookings, showsSamplesFor } from "../../services/sampleBookings";
import { DEMO_BOOKING_ID, firstNameOf, getClientBookings, naira, slotLabel, type ServiceBooking } from "../../services/serviceBookings";
import { isMissingRoute } from "../../utils/missingRoute";

// Servi, the client's bookings. There's no design for this list: without it a client couldn't get back to their pass.
const { kicker, primaryButton } = bookingClasses;

const bookings = ref<ServiceBooking[]>([]);
const loading = ref(true);
const sample = ref(false);
const problem = ref<{ title: string; body: string; retry: boolean } | null>(null);

useHead({ title: "My bookings — Noun", meta: [{ name: "robots", content: "noindex, nofollow" }] });

function showSamples() {
  sample.value = true;
  bookings.value = sampleBookings();
  loading.value = false;
}

async function load() {
  loading.value = true;
  problem.value = null;
  sample.value = false;
  if (bookingsKnownMissing()) return showSamples();
  try {
    bookings.value = await getClientBookings();
  } catch (error) {
    bookings.value = [];
    if (showsSamplesFor(error)) {
      showSamples();
    } else if (isMissingRoute(error)) {
      problem.value = { title: "Bookings aren’t available yet", body: "We’re still connecting this part of Servi. Please try again later.", retry: false };
    } else {
      problem.value = { title: "We couldn’t load your bookings", body: "Please try again in a few minutes.", retry: true };
    }
  } finally {
    loading.value = false;
  }
}

onMounted(load);

function clear() {
  clearSampleBookings();
  bookings.value = [];
}

function statusText(item: ServiceBooking) {
  if (item.released_at) return "Paid out";
  if (item.report?.status === "open") return "Problem reported";
  const pro = firstNameOf(item.pro?.name, "your pro");
  return {
    awaiting_payment: "Finish paying",
    pending: `Waiting for ${pro}`,
    time_suggested: "New time suggested",
    confirmed: "Accepted",
    in_progress: "Checked in",
    completed: "Approve the work",
    declined: "Declined and refunded",
    expired: "No reply, refunded",
    cancelled: "Cancelled",
  }[item.status];
}

function tone(item: ServiceBooking) {
  if (item.report?.status === "open") return "bg-[#FFF4E5] text-[#7A4B00]";
  if (item.released_at || ["confirmed", "in_progress"].includes(item.status)) return "bg-[#E9F8EF] text-[#065F46]";
  if (["declined", "cancelled", "expired"].includes(item.status)) return "bg-[#FDEBE7] text-[#7A1800]";
  return "bg-[#FFF4E5] text-[#7A4B00]";
}
</script>
