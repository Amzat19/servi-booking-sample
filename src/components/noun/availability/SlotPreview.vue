<template>
  <section class="rounded-[10px] border border-[#E3E2DD] bg-white p-5 sm:p-7">
    <h2 class="font-syne text-[20px] font-bold text-[#002323]">What customers will see</h2>
    <p class="mt-1 font-hanken text-[13px] text-[#46464B]">Live preview of your booking page · {{ dayLabel }}</p>

    <ul v-if="slots.length" class="mt-5 grid grid-cols-3 gap-2">
      <li
        v-for="slot in slots"
        :key="slot"
        class="flex h-11 items-center justify-center rounded-[6px] border border-[#00332E] font-hanken text-[14px] font-semibold text-[#002323]"
      >
        {{ slot }}
      </li>
    </ul>
    <p v-else class="mt-5 rounded-[6px] bg-[#F4F3F0] p-4 font-hanken text-[13px] text-[#46464B]">
      No open days in the next two weeks. Open a day in your weekly hours, or unblock some dates.
    </p>

    <p v-if="slots.length" class="mt-4 flex gap-3 rounded-[6px] bg-[#E6F0EC] p-4 font-hanken text-[12px] leading-[18px] text-[#002323]">
      <Info class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {{ explanation }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Info } from "lucide-vue-next";
import { slotsFor, weekdayOf, type Availability } from "../../../services/serviceAvailability";

// The "What customers will see" card (Figma 3400:38780): the start times on the next open day.
const props = defineProps<{ availability: Availability }>();

/** The next day (from tomorrow) that has at least one slot, within two weeks. */
const previewDay = computed(() => {
  const now = new Date();
  for (let offset = 1; offset <= 14; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    if (slotsFor(date, props.availability).length) return date;
  }
  return null;
});

const slots = computed(() => (previewDay.value ? slotsFor(previewDay.value, props.availability) : []));
const dayLabel = computed(() =>
  previewDay.value ? previewDay.value.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "no open days soon",
);

const explanation = computed(() => {
  const { min_duration, buffer, slot_interval, capacity } = props.availability.rules;
  const step = Math.max(slot_interval, min_duration + buffer);
  const parts = [
    buffer ? `${min_duration}-min appointment + ${buffer} min clean-up = a new slot every ${step} min.` : `A new slot every ${step} min.`,
  ];
  const hours = previewDay.value ? props.availability.weekly_hours.find((item) => item.day === weekdayOf(previewDay.value!)) : null;
  if (hours?.break) parts.push(`The break (${hours.break.start}–${hours.break.end}) is hidden.`);
  if (capacity > 1) parts.push(`Each time takes up to ${capacity} customers.`);
  return parts.join(" ");
});
</script>
