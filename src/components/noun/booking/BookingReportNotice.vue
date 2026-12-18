<template>
  <section class="rounded-[10px] border border-[#F5D9A8] bg-[#FFF8EA] p-5 sm:p-6" data-test="report-notice" role="status">
    <p class="flex items-center gap-2 font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-[#7A4B00]">
      <Flag class="h-4 w-4" aria-hidden="true" /> {{ report.status === "resolved" ? "Problem resolved" : "Problem reported" }}
    </p>
    <h2 class="mt-2 font-syne text-[18px] font-bold leading-6 text-[#002323]">{{ title }}</h2>
    <p class="mt-1 font-hanken text-[14px] leading-[21px] text-[#46464B]">
      <template v-if="report.status === 'resolved'">{{ report.outcome || "Noun support has closed this report." }}</template>
      <template v-else>
        Reported {{ when }}. Noun support will contact you both. The payment stays in escrow until it’s settled.
      </template>
    </p>
    <p v-if="report.message" class="mt-3 rounded-[6px] bg-white p-3 font-hanken text-[14px] italic text-noun-ink wrap-anywhere">“{{ report.message }}”</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Flag } from "lucide-vue-next";
import { REPORT_REASONS, slotLabel, type BookingReport } from "../../../services/serviceBookings";

// A problem reported on a booking, on both sides' pages.
const props = defineProps<{ report: BookingReport; viewer: "client" | "pro" }>();

const reasonTitle = computed(() => REPORT_REASONS.find((item) => item.value === props.report.reason)?.title ?? "A problem");
const title = computed(() =>
  props.report.by === props.viewer ? `You reported: ${reasonTitle.value.toLowerCase()}` : `${props.report.by === "client" ? "The client" : "The pro"} reported a problem`,
);
const when = computed(() => slotLabel(new Date(props.report.created_at)));
</script>
