<template>
  <section class="rounded-[10px] border border-[#E3E2DD] bg-white p-5 sm:p-7">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="font-syne text-[20px] font-bold text-[#002323]">Weekly opening hours</h2>
        <p class="mt-1 font-hanken text-[13px] text-[#46464B]">Customers can only book inside these hours.</p>
      </div>
      <button type="button" class="font-hanken text-[12px] font-bold text-[#00332E] hover:underline" @click="copyMonday">Copy Monday to all days</button>
    </div>

    <ul class="mt-4 divide-y divide-[#E3E2DD]">
      <li v-for="(day, index) in hours" :key="day.day" class="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
        <button
          type="button"
          role="switch"
          :aria-checked="day.open"
          :aria-label="`Open on ${title(day.day)}`"
          class="relative h-6 w-11 shrink-0 rounded-full transition-colors"
          :class="day.open ? 'bg-[#00332E]' : 'bg-[#D9D8D3]'"
          @click="update(index, { open: !day.open })"
        >
          <span class="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all" :class="day.open ? 'left-[22px]' : 'left-0.5'" />
        </button>
        <span class="w-24 font-hanken text-[14px] font-semibold" :class="day.open ? 'text-noun-ink' : 'text-[#9A9A94]'">{{ title(day.day) }}</span>

        <template v-if="day.open">
          <span class="flex items-center gap-2">
            <input
              :value="day.start"
              type="time"
              :aria-label="`${title(day.day)} opens at`"
              :class="timeInput"
              @change="update(index, { start: ($event.target as HTMLInputElement).value })"
            />
            <span class="font-hanken text-[13px] text-[#46464B]">to</span>
            <input
              :value="day.end"
              type="time"
              :aria-label="`${title(day.day)} closes at`"
              :class="timeInput"
              @change="update(index, { end: ($event.target as HTMLInputElement).value })"
            />
          </span>
          <span class="ml-auto">
            <span v-if="day.break" class="inline-flex items-center gap-1 rounded-full bg-[#E6F0EC] py-1 pl-3 pr-1 font-hanken text-[12px] font-semibold text-[#002323]">
              <button
                type="button"
                class="hover:underline"
                :aria-expanded="editingBreak === index"
                :aria-label="`Change the ${title(day.day)} break, ${day.break.start} to ${day.break.end}`"
                @click="editingBreak = editingBreak === index ? null : index"
              >
                Break {{ day.break.start }} – {{ day.break.end }}
              </button>
              <button
                type="button"
                class="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white"
                :aria-label="`Remove the ${title(day.day)} break`"
                @click="removeBreak(index)"
              >
                <X class="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
            <button v-else type="button" class="font-hanken text-[12px] font-bold text-[#00332E] hover:underline" @click="addBreak(index)">
              + Add break
            </button>
          </span>
          <span v-if="day.break && editingBreak === index" class="flex w-full items-center justify-end gap-2">
            <span class="font-hanken text-[12px] text-[#46464B]">Break from</span>
            <input
              :value="day.break.start"
              type="time"
              :aria-label="`${title(day.day)} break starts`"
              :class="timeInput"
              @change="update(index, { break: { ...day.break!, start: ($event.target as HTMLInputElement).value } })"
            />
            <span class="font-hanken text-[12px] text-[#46464B]">to</span>
            <input
              :value="day.break.end"
              type="time"
              :aria-label="`${title(day.day)} break ends`"
              :class="timeInput"
              @change="update(index, { break: { ...day.break!, end: ($event.target as HTMLInputElement).value } })"
            />
          </span>
          <p v-if="problem(day)" class="w-full font-hanken text-[12px] text-noun-accent" role="alert">{{ problem(day) }}</p>
        </template>
        <span v-else class="font-hanken text-[13px] text-[#9A9A94]">Closed all day</span>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { X } from "lucide-vue-next";
import { hoursProblem, type DayHours } from "../../../services/serviceAvailability";

// The "Weekly opening hours" card (Figma 3400:38780).
const props = defineProps<{ hours: DayHours[] }>();
const emit = defineEmits<{ "update:hours": [value: DayHours[]] }>();

const timeInput =
  "h-10 w-[104px] rounded-[6px] border-0 bg-[#F4F3F0] px-3 font-hanken text-[13px] text-noun-ink focus:ring-2 focus:ring-noun-teal";

function title(day: string) {
  return day[0].toUpperCase() + day.slice(1);
}

function update(index: number, change: Partial<DayHours>) {
  emit(
    "update:hours",
    props.hours.map((day, position) => (position === index ? { ...day, ...change } : day)),
  );
}

function copyMonday() {
  const monday = props.hours[0];
  emit(
    "update:hours",
    props.hours.map((day) => ({ ...day, open: monday.open, start: monday.start, end: monday.end, break: monday.break ? { ...monday.break } : null })),
  );
}

const problem = hoursProblem;

/** The day whose break times are open for editing. */
const editingBreak = ref<number | null>(null);

function addBreak(index: number) {
  update(index, { break: { start: "13:00", end: "14:00" } });
  editingBreak.value = index;
}

function removeBreak(index: number) {
  update(index, { break: null });
  if (editingBreak.value === index) editingBreak.value = null;
}
</script>
