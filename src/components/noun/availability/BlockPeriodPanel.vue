<template>
  <section class="rounded-[10px] border border-[#E3E2DD] bg-white p-5 sm:p-7">
    <h2 class="font-syne text-[20px] font-bold text-[#002323]">Block a period</h2>
    <p class="mt-1 font-hanken text-[13px] text-[#46464B]">Not taking bookings? Pick the days and we’ll close them on your booking page.</p>

    <form class="mt-5" novalidate @submit.prevent="submit">
      <div class="grid grid-cols-2 gap-3">
        <label class="block">
          <span :class="label">From</span>
          <input v-model="form.start_date" type="date" :min="today" :class="input" />
        </label>
        <label class="block">
          <span :class="label">To</span>
          <input v-model="form.end_date" type="date" :min="form.start_date || today" :class="input" />
        </label>
      </div>

      <label class="mt-4 flex cursor-pointer items-start gap-3">
        <button
          type="button"
          role="switch"
          :aria-checked="form.all_day"
          class="relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors"
          :class="form.all_day ? 'bg-[#00332E]' : 'bg-[#D9D8D3]'"
          @click="form.all_day = !form.all_day"
        >
          <span class="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all" :class="form.all_day ? 'left-[22px]' : 'left-0.5'" />
        </button>
        <span>
          <span class="block font-hanken text-[14px] font-semibold text-noun-ink">Block all day</span>
          <span class="block font-hanken text-[12px] text-[#46464B]">Turn off to block only some hours</span>
        </span>
      </label>

      <div v-if="!form.all_day" class="mt-3 grid grid-cols-2 gap-3">
        <label class="block">
          <span :class="label">From time</span>
          <input v-model="form.start_time" type="time" :class="input" />
        </label>
        <label class="block">
          <span :class="label">To time</span>
          <input v-model="form.end_time" type="time" :class="input" />
        </label>
      </div>

      <label class="mt-4 block">
        <span :class="label">Reason (only you can see this)</span>
        <input v-model.trim="form.reason" maxlength="80" placeholder="e.g. Travelling for an expo" :class="input" />
      </label>

      <p v-if="bookingsInForm" class="mt-4 flex gap-3 rounded-[6px] bg-[#FFF4E5] p-4 font-hanken text-[13px] leading-5 text-[#9A4B00]" role="status">
        <Info class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        You have {{ bookingsInForm }} booking{{ bookingsInForm === 1 ? "" : "s" }} in this period. We’ll ask those customers to pick a new time, and their
        deposits stay protected in escrow.
      </p>
      <p v-if="error" class="mt-3 font-hanken text-[13px] text-noun-accent" role="alert">{{ error }}</p>

      <button type="submit" class="mt-4 h-12 w-full rounded-[6px] bg-[#00332E] font-hanken text-[14px] font-bold text-white hover:opacity-90">
        Block this period
      </button>
    </form>

    <div class="mt-6 border-t border-[#E3E2DD] pt-5">
      <h3 class="font-hanken text-[14px] font-semibold text-noun-ink">Upcoming blocked periods</h3>
      <p v-if="!upcoming.length" class="mt-2 font-hanken text-[13px] text-[#46464B]">Nothing blocked. Customers can book any open day.</p>
      <ul v-else class="mt-3 flex flex-col gap-2">
        <li v-for="item in upcoming" :key="item.index" class="flex items-center gap-3 rounded-[8px] border border-[#E3E2DD] p-3">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-[#FDDCD6] text-[#B22200]">
            <CalendarX class="h-4 w-4" aria-hidden="true" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block font-hanken text-[14px] font-semibold text-noun-ink">
              {{ formatPeriod(item.period) }}<template v-if="!item.period.all_day">, {{ item.period.start_time }}–{{ item.period.end_time }}</template>
            </span>
            <span v-if="item.period.reason" class="block truncate font-hanken text-[12px] text-[#46464B]">{{ item.period.reason }}</span>
          </span>
          <button type="button" class="font-hanken text-[13px] font-bold text-[#00332E] hover:underline" @click="emit('unblock', item.index)">
            Unblock<span class="sr-only"> {{ formatPeriod(item.period) }}</span>
          </button>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { CalendarX, Info } from "lucide-vue-next";
import { formatPeriod, isoDate, type BlockedPeriod } from "../../../services/serviceAvailability";

// The "Block a period" card and the list of upcoming blocks (Figma 3400:38780, right column).
const props = defineProps<{ periods: BlockedPeriod[]; bookings: Record<string, number> }>();
const emit = defineEmits<{ block: [period: BlockedPeriod]; unblock: [index: number] }>();

const label = "mb-1.5 block font-hanken text-[12px] font-semibold text-noun-ink";
const input =
  "h-11 w-full rounded-[6px] border-0 bg-[#F4F3F0] px-3 font-hanken text-[14px] text-noun-ink placeholder:text-[#707978] focus:ring-2 focus:ring-noun-teal";

const today = isoDate(new Date());
const form = reactive({ start_date: today, end_date: today, all_day: true, start_time: "09:00", end_time: "12:00", reason: "" });
const error = ref("");

const upcoming = computed(() =>
  props.periods
    .map((period, index) => ({ period, index }))
    .filter((item) => item.period.end_date >= today)
    .sort((a, b) => a.period.start_date.localeCompare(b.period.start_date)),
);

const bookingsInForm = computed(() => {
  if (!form.start_date || !form.end_date) return 0;
  return Object.entries(props.bookings)
    .filter(([day]) => day >= form.start_date && day <= form.end_date)
    .reduce((sum, [, count]) => sum + count, 0);
});

function submit() {
  error.value = "";
  if (!form.start_date || !form.end_date) return (error.value = "Pick the first and last day.");
  if (form.end_date < form.start_date) return (error.value = "The last day can’t be before the first.");
  if (!form.all_day && (!form.start_time || !form.end_time || form.end_time <= form.start_time)) {
    return (error.value = "Pick the hours to block; the end must be after the start.");
  }
  emit("block", {
    start_date: form.start_date,
    end_date: form.end_date,
    all_day: form.all_day,
    start_time: form.all_day ? null : form.start_time,
    end_time: form.all_day ? null : form.end_time,
    reason: form.reason,
  });
  form.reason = "";
}
</script>
