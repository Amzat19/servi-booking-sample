<template>
  <section class="rounded-[10px] border border-[#E3E2DD] bg-white p-5 sm:p-7">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 class="font-syne text-[20px] font-bold text-[#002323]">Blocked dates</h2>
        <p class="mt-1 font-hanken text-[13px] text-[#46464B]">Tap a day to block or unblock it. Customers can’t book blocked days.</p>
      </div>
      <div class="flex items-center gap-2">
        <button type="button" :class="navButton" aria-label="Previous month" :disabled="!canGoBack" @click="shiftMonth(-1)">
          <ChevronLeft class="h-4 w-4" aria-hidden="true" />
        </button>
        <span class="min-w-[130px] text-center font-hanken text-[14px] font-semibold text-noun-ink" aria-live="polite">{{ monthLabel }}</span>
        <button type="button" :class="navButton" aria-label="Next month" @click="shiftMonth(1)">
          <ChevronRight class="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div class="mt-5 grid grid-cols-7 gap-1.5 sm:gap-2" role="grid" :aria-label="monthLabel">
      <span v-for="name in ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']" :key="name" class="pb-1 text-center font-hanken text-[11px] text-[#46464B]" role="columnheader">
        {{ name }}
      </span>
      <template v-for="cell in cells" :key="cell.key">
        <span v-if="!cell.date" aria-hidden="true" />
        <button
          v-else
          type="button"
          class="flex min-h-[52px] flex-col items-start rounded-[6px] border p-1.5 text-left transition-colors sm:min-h-[58px] sm:p-2"
          :class="cellClass(cell)"
          :disabled="cell.past"
          :aria-pressed="cell.blocked"
          :aria-label="cellLabel(cell)"
          @click="emit('toggle-day', cell.date!)"
        >
          <span class="font-hanken text-[13px] font-semibold">{{ cell.day }}</span>
          <span class="mt-auto hidden font-hanken text-[10px] leading-3 sm:block">
            <template v-if="cell.today && !cell.blocked">Today</template>
            <template v-else-if="cell.blocked">Blocked</template>
            <template v-else-if="cell.closed">Closed</template>
            <template v-else-if="cell.booked"><span class="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-noun-emerald align-middle" />{{ cell.booked }} booked</template>
          </span>
        </button>
      </template>
    </div>

    <ul class="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-hanken text-[12px] text-[#46464B]">
      <li class="flex items-center gap-2"><span class="h-3 w-3 rounded-[3px] bg-[#FDDCD6]" aria-hidden="true" /> Blocked</li>
      <li class="flex items-center gap-2"><span class="h-3 w-3 rounded-[3px] bg-noun-emerald" aria-hidden="true" /> Has bookings</li>
      <li class="flex items-center gap-2"><span class="h-3 w-3 rounded-[3px] bg-[#EFEEEB]" aria-hidden="true" /> Closed (weekly hours)</li>
      <li class="flex items-center gap-2"><span class="h-3 w-3 rounded-[3px] border border-[#D9D8D3] bg-white" aria-hidden="true" /> Available</li>
    </ul>

    <div class="mt-5 border-t border-[#E3E2DD] pt-5">
      <h3 class="font-hanken text-[14px] font-semibold text-noun-ink">Quick block</h3>
      <p class="mt-0.5 font-hanken text-[12px] text-[#46464B]">One tap to close common periods. You can undo any time.</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button v-for="option in quickBlocks" :key="option.label" type="button" :class="chipButton" @click="emit('quick-block', option.period)">
          {{ option.label }}
        </button>
      </div>
    </div>

    <dl class="mt-5 grid grid-cols-2 gap-4 rounded-[6px] bg-[#F4F3F0] p-4 sm:grid-cols-4">
      <div>
        <dd class="font-syne text-[20px] font-bold text-noun-ink">{{ stats.workingDaysLeft }}</dd>
        <dt class="font-hanken text-[11px] text-[#46464B]">Working days left</dt>
      </div>
      <div>
        <dd class="font-syne text-[20px] font-bold text-noun-ink">{{ stats.daysBlocked }}</dd>
        <dt class="font-hanken text-[11px] text-[#46464B]">Days blocked</dt>
      </div>
      <div>
        <dd class="font-syne text-[20px] font-bold text-noun-ink">{{ stats.bookings ?? "–" }}</dd>
        <dt class="font-hanken text-[11px] text-[#46464B]">Bookings this month</dt>
      </div>
      <div>
        <dd class="font-syne text-[20px] font-bold" :class="stats.needRescheduling ? 'text-noun-orange' : 'text-noun-ink'">{{ stats.needRescheduling ?? "–" }}</dd>
        <dt class="font-hanken text-[11px] text-[#46464B]">Need rescheduling</dt>
      </div>
    </dl>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ChevronLeft, ChevronRight } from "lucide-vue-next";
import { isoDate, periodsOn, weekdayOf, type Availability, type BlockedPeriod } from "../../../services/serviceAvailability";

// The "Blocked dates" card (Figma 3400:38780): a month you can tap days on, quick blocks and this month's numbers.
const props = defineProps<{
  availability: Availability;
  /** First day of the month on show. */
  month: Date;
  /** Bookings per day (YYYY-MM-DD → count); empty until the API sends them. */
  bookings: Record<string, number>;
}>();
const emit = defineEmits<{
  "update:month": [value: Date];
  "toggle-day": [day: string];
  "quick-block": [period: BlockedPeriod];
}>();

const navButton =
  "flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#E3E2DD] bg-white text-noun-ink hover:border-[#00332E] disabled:opacity-40";
const chipButton =
  "rounded-[6px] border border-[#D9D8D3] bg-white px-4 py-2 font-hanken text-[13px] font-semibold text-[#002323] hover:border-[#00332E]";

const today = isoDate(new Date());
const monthLabel = computed(() => props.month.toLocaleDateString("en-GB", { month: "long", year: "numeric" }));
const canGoBack = computed(() => {
  const now = new Date();
  return props.month.getFullYear() > now.getFullYear() || props.month.getMonth() > now.getMonth();
});

function shiftMonth(by: number) {
  emit("update:month", new Date(props.month.getFullYear(), props.month.getMonth() + by, 1));
}

interface Cell {
  key: string;
  date?: string;
  day?: number;
  past?: boolean;
  today?: boolean;
  blocked?: boolean;
  closed?: boolean;
  booked?: number;
}

const cells = computed<Cell[]>(() => {
  const first = props.month;
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const list: Cell[] = Array.from({ length: offset }, (_, index) => ({ key: `pad-${index}` }));
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(first.getFullYear(), first.getMonth(), day);
    const iso = isoDate(date);
    const hours = props.availability.weekly_hours.find((item) => item.day === weekdayOf(date));
    list.push({
      key: iso,
      date: iso,
      day,
      past: iso < today,
      today: iso === today,
      blocked: periodsOn(iso, props.availability.blocked_periods).length > 0,
      closed: !hours?.open,
      booked: props.bookings[iso] ?? 0,
    });
  }
  return list;
});

function cellClass(cell: Cell) {
  if (cell.past) return "border-transparent bg-transparent text-[#B4B3AE] cursor-default";
  if (cell.blocked) return "border-[#FDDCD6] bg-[#FDDCD6] text-[#B22200] hover:border-[#B22200]";
  if (cell.today) return "border-[#00332E] bg-[#00332E] text-white";
  if (cell.closed) return "border-[#EFEEEB] bg-[#EFEEEB] text-[#9A9A94] hover:border-[#C9C8C3]";
  return "border-[#E3E2DD] bg-white text-noun-ink hover:border-[#00332E]";
}

function cellLabel(cell: Cell) {
  const date = new Date(`${cell.date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const state = cell.blocked ? "blocked, tap to unblock" : cell.closed ? "closed by your weekly hours, tap to block" : "available, tap to block";
  const booked = cell.booked ? `, ${cell.booked} booked` : "";
  return `${date}: ${state}${booked}`;
}

// Quick blocks, from today
const quickBlocks = computed(() => {
  const now = new Date();
  const day = (offset: number) => isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
  const toSaturday = (6 - now.getDay() + 7) % 7;
  const saturday = now.getDay() === 0 ? -1 : toSaturday;
  const sunday = now.getDay() === 0 ? 0 : saturday + 1;
  const period = (start: string, end: string, reason: string): BlockedPeriod => ({ start_date: start, end_date: end, all_day: true, reason });
  return [
    { label: "Rest of today", period: period(day(0), day(0), "Rest of today") },
    { label: "This weekend", period: period(day(Math.max(saturday, 0)), day(sunday), "Weekend off") },
    { label: "Next 7 days", period: period(day(0), day(6), "Next 7 days") },
  ];
});

const stats = computed(() => {
  const month = props.month;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  let workingDaysLeft = 0;
  let daysBlocked = 0;
  let bookings = 0;
  let needRescheduling = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(month.getFullYear(), month.getMonth(), day);
    const iso = isoDate(date);
    const blocked = periodsOn(iso, props.availability.blocked_periods).some((period) => period.all_day);
    const open = props.availability.weekly_hours.find((item) => item.day === weekdayOf(date))?.open;
    const booked = props.bookings[iso] ?? 0;
    bookings += booked;
    if (blocked) {
      daysBlocked += 1;
      if (iso >= today) needRescheduling += booked;
    } else if (open && iso >= today) {
      workingDaysLeft += 1;
    }
  }
  const known = Object.keys(props.bookings).length > 0;
  return { workingDaysLeft, daysBlocked, bookings: known ? bookings : null, needRescheduling: known ? needRescheduling : null };
});
</script>
