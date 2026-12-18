<template>
  <div class="flex min-w-0 flex-col gap-3">
    <div v-if="loading" class="flex items-center gap-2 rounded-[4px] bg-[#F4F3F0] p-4 font-hanken text-[14px] text-[#404848]" role="status" data-test="slots-loading">
      <Loader2 class="h-4 w-4 animate-spin" aria-hidden="true" /> Loading open times…
    </div>

    <div v-else-if="error" class="flex flex-wrap items-center justify-between gap-3 rounded-[4px] bg-[#FDEBE7] p-4" role="alert" data-test="slots-error">
      <span class="font-hanken text-[14px] text-[#7A1800]">{{ error }}</span>
      <button type="button" class="font-hanken text-[14px] font-bold text-noun-teal underline" @click="emit('retry')">Try again</button>
    </div>

    <template v-else>
      <div class="-mx-1 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div class="flex w-max gap-2" role="radiogroup" aria-label="Day">
          <button
            v-for="option in dayOptions"
            :key="option.iso"
            type="button"
            role="radio"
            :aria-checked="day === option.iso"
            :disabled="!option.open"
            class="flex min-h-[56px] min-w-[84px] flex-col items-center justify-center rounded-[6px] px-3 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            :class="day === option.iso ? 'bg-noun-teal text-white' : 'bg-[#F4F3F0] text-noun-ink-soft enabled:hover:bg-noun-subtle'"
            data-test="slot-day"
            @click="chooseDay(option.iso)"
          >
            <span class="font-hanken text-[14px] font-bold">{{ option.label }}</span>
            <span class="font-hanken text-[11px]">{{ option.open ? option.date : option.any ? "Full" : "Closed" }}</span>
          </button>
        </div>
      </div>

      <div v-if="slots.length" class="grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label="Time">
        <button
          v-for="slot in slots"
          :key="slot.iso"
          type="button"
          role="radio"
          :aria-checked="modelValue === slot.iso"
          :disabled="slot.taken"
          class="flex flex-col items-center justify-center rounded-[4px] p-3 transition-colors"
          :class="
            slot.taken
              ? 'cursor-not-allowed bg-noun-divider opacity-60'
              : modelValue === slot.iso
                ? 'bg-noun-teal text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                : 'bg-[#F4F3F0] text-noun-ink-soft hover:bg-noun-subtle'
          "
          data-test="slot"
          @click="emit('update:modelValue', slot.iso)"
        >
          <span class="font-hanken text-[14px] font-bold leading-[18px]" :class="slot.taken ? 'text-[#707978] line-through' : ''">{{ slot.label }}</span>
          <span class="font-hanken text-[10px] font-bold uppercase leading-[18px]">{{ slot.taken ? "Occupied" : "Open" }}</span>
        </button>
      </div>
      <p v-else class="font-hanken text-[14px] text-[#404848]" data-test="slots-empty">
        No open times in the next {{ days.length }} days. Message the pro to ask for another time.
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Loader2 } from "lucide-vue-next";
import { isoDate, parseIso } from "../../../services/serviceAvailability";
import { timeLabel, type SlotDay } from "../../../services/serviceBookings";

// A day, then one of the pro's start times on it (Figma 2740:23053 draws one day; a booking can be for any). The times come
// from the server (GET /services/{id}/slots), or from the sample hours while it has none.
const props = defineProps<{ modelValue: string; days: SlotDay[]; loading?: boolean; error?: string }>();
const emit = defineEmits<{ "update:modelValue": [value: string]; retry: [] }>();

const dayOptions = computed(() => {
  const today = isoDate(new Date());
  const tomorrow = isoDate(new Date(Date.now() + 86_400_000));
  return props.days.map((entry) => {
    const date = parseIso(entry.date);
    return {
      iso: entry.date,
      open: entry.slots.some((slot) => slot.available),
      any: entry.slots.length > 0,
      label: entry.date === today ? "Today" : entry.date === tomorrow ? "Tomorrow" : date.toLocaleDateString("en-GB", { weekday: "short" }),
      date: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    };
  });
});

const firstOpen = () => dayOptions.value.find((option) => option.open)?.iso ?? "";
const day = ref(firstOpen());
watch(dayOptions, (list) => {
  if (!list.some((option) => option.iso === day.value && option.open)) day.value = firstOpen();
});

const slots = computed(() =>
  (props.days.find((entry) => entry.date === day.value)?.slots ?? []).map((slot) => ({
    iso: slot.start_at,
    label: timeLabel(new Date(slot.start_at)),
    taken: !slot.available,
  })),
);

function chooseDay(iso: string) {
  day.value = iso;
  emit("update:modelValue", "");
}
</script>
