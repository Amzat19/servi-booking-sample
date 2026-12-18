<template>
  <section class="mx-auto mt-10 max-w-[620px] rounded-[10px] bg-white px-6 py-12 text-center">
    <CalendarX class="mx-auto h-8 w-8 text-[#9A9A94]" aria-hidden="true" />
    <h1 class="mt-4 font-syne text-[22px] font-bold text-[#002323]">{{ copy.title }}</h1>
    <p class="mt-2 font-hanken text-[15px] text-[#46464B]">{{ copy.body }}</p>
    <RouterLink :to="{ name: 'servi' }" :class="[bookingClasses.primaryButton, 'mt-6']">Go to Servi</RouterLink>
    <BackendNotice
      v-if="problem === 'not-connected'"
      class="mt-8 text-left"
      title="Not connected to the server yet"
      body="This screen is built, but the server doesn’t have bookings yet, so there are no real ones to open."
    >
      <a :href="sampleHref" class="underline">See it with sample data</a>
    </BackendNotice>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { CalendarX } from "lucide-vue-next";
import BackendNotice from "../states/BackendNotice.vue";
import type { BookingProblem } from "../../../composables/useServiceBooking";
import { bookingClasses } from "./styles";

// Why a booking page has nothing to show.
const props = defineProps<{ problem: BookingProblem; sampleHref: string }>();

const copy = computed(
  () =>
    ({
      "not-connected": { title: "Bookings aren’t available yet", body: "We’re still connecting this part of Servi. Please try again later." },
      "not-found": { title: "We can’t find this booking", body: "It may have been cancelled. Check that you opened the whole link." },
      "not-yours": { title: "This booking isn’t yours", body: "Sign in with the account the booking was made with." },
      failed: { title: "We couldn’t load this booking", body: "Please refresh the page or try again in a few minutes." },
    })[props.problem],
);
</script>
