<template>
  <section class="rounded-[10px] border border-[#E3E2DD] bg-white p-5 sm:p-7">
    <h2 class="font-syne text-[20px] font-bold text-[#002323]">Booking rules</h2>
    <p class="mt-1 font-hanken text-[13px] text-[#46464B]">Control how customers book your time. These apply to all your services.</p>

    <div class="mt-4 divide-y divide-[#E3E2DD]">
      <div :class="row">
        <div>
          <p :class="rowTitle">Customers at the same time</p>
          <p :class="rowHelp">How many people you can serve at once, e.g. chairs or staff on shift.</p>
        </div>
        <div class="flex h-11 items-center overflow-hidden rounded-[6px] border border-[#E3E2DD]">
          <button type="button" :class="stepButton" :disabled="rules.capacity <= 1" aria-label="Fewer customers at once" @click="set('capacity', rules.capacity - 1)">
            <Minus class="h-4 w-4" aria-hidden="true" />
          </button>
          <span class="w-12 text-center font-hanken text-[15px] font-bold text-noun-ink" aria-live="polite">{{ rules.capacity }}</span>
          <button type="button" :class="stepButton" :disabled="rules.capacity >= 20" aria-label="More customers at once" @click="set('capacity', rules.capacity + 1)">
            <Plus class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <label :class="row">
        <span>
          <span :class="['block', rowTitle]">Shortest appointment</span>
          <span :class="['block', rowHelp]">The shortest booking a customer can make.</span>
        </span>
        <select :value="rules.min_duration" :class="select" @change="set('min_duration', Number(($event.target as HTMLSelectElement).value))">
          <option v-for="value in [15, 30, 45, 60, 90, 120]" :key="value" :value="value">{{ durationLabel(value) }}</option>
        </select>
      </label>

      <div :class="row">
        <div>
          <p :class="rowTitle">Start times every</p>
          <p :class="rowHelp">How often booking times are offered on your calendar.</p>
        </div>
        <Segmented :options="[15, 30, 60]" :value="rules.slot_interval" :label="(v) => (v === 60 ? '1 hour' : `${v} min`)" name="Start times every" @change="set('slot_interval', $event)" />
      </div>

      <div :class="row">
        <div>
          <p :class="rowTitle">Clean-up time between customers</p>
          <p :class="rowHelp">Time to clean up and get ready for the next person.</p>
        </div>
        <Segmented :options="[0, 5, 10, 15]" :value="rules.buffer" :label="(v) => (v === 0 ? 'None' : `${v} min`)" name="Clean-up time" @change="set('buffer', $event)" />
      </div>

      <label :class="row">
        <span>
          <span :class="['block', rowTitle]">Minimum notice</span>
          <span :class="['block', rowHelp]">How soon before a slot a customer can still book it.</span>
        </span>
        <select :value="rules.min_notice_hours" :class="select" @change="set('min_notice_hours', Number(($event.target as HTMLSelectElement).value))">
          <option v-for="value in [0, 1, 2, 4, 12, 24, 48]" :key="value" :value="value">
            {{ value === 0 ? "No notice needed" : value === 1 ? "1 hour before" : `${value} hours before` }}
          </option>
        </select>
      </label>

      <label :class="row">
        <span>
          <span :class="['block', rowTitle]">Book up to</span>
          <span :class="['block', rowHelp]">How far ahead customers can book.</span>
        </span>
        <select :value="rules.max_days_ahead" :class="select" @change="set('max_days_ahead', Number(($event.target as HTMLSelectElement).value))">
          <option v-for="value in [7, 14, 30, 60, 90]" :key="value" :value="value">{{ value }} days ahead</option>
        </select>
      </label>
    </div>
  </section>
</template>

<script setup lang="ts">
import { defineComponent, h } from "vue";
import { Minus, Plus } from "lucide-vue-next";
import type { BookingRules } from "../../../services/serviceAvailability";

// The "Booking rules" card (Figma 3400:38780).
const props = defineProps<{ rules: BookingRules }>();
const emit = defineEmits<{ "update:rules": [value: BookingRules] }>();

const row = "flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between";
const rowTitle = "font-hanken text-[14px] font-semibold text-noun-ink";
const rowHelp = "mt-0.5 font-hanken text-[12px] text-[#46464B]";
const select =
  "h-11 w-full rounded-[6px] border-0 bg-[#F4F3F0] px-3 font-hanken text-[14px] text-noun-ink focus:ring-2 focus:ring-noun-teal sm:w-[220px]";
const stepButton = "flex h-11 w-11 items-center justify-center text-noun-ink hover:bg-[#F4F3F0] disabled:opacity-40";

function set<K extends keyof BookingRules>(key: K, value: BookingRules[K]) {
  emit("update:rules", { ...props.rules, [key]: value });
}

function durationLabel(value: number) {
  if (value < 60) return `${value} minutes`;
  return value === 60 ? "1 hour" : `${value / 60} hours`;
}

/** A row of mutually exclusive buttons ("15 min | 30 min | 1 hour"). */
const Segmented = defineComponent({
  props: {
    options: { type: Array as () => number[], required: true },
    value: { type: Number, required: true },
    label: { type: Function as unknown as () => (value: number) => string, required: true },
    name: { type: String, required: true },
  },
  emits: ["change"],
  setup(segmentProps, { emit: emitChange }) {
    return () =>
      h(
        "div",
        { class: "flex rounded-[8px] bg-[#F4F3F0] p-1", role: "radiogroup", "aria-label": segmentProps.name },
        segmentProps.options.map((option) =>
          h(
            "button",
            {
              type: "button",
              role: "radio",
              "aria-checked": option === segmentProps.value,
              class: [
                "rounded-[6px] px-4 py-2 font-hanken text-[13px] transition-colors",
                option === segmentProps.value ? "bg-white font-bold text-[#002323] shadow-[0_1px_2px_rgba(0,0,0,0.08)]" : "text-[#46464B] hover:text-noun-ink",
              ],
              onClick: () => emitChange("change", option),
            },
            segmentProps.label(option),
          ),
        ),
      );
  },
});
</script>
