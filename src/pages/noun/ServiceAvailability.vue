<template>
  <div class="bg-noun-bg px-4 pb-32 pt-8 sm:px-8 lg:px-16 lg:pt-10">
    <div class="mx-auto max-w-[1152px]">
      <nav class="font-hanken text-[13px] text-[#46464B]" aria-label="Breadcrumb">
        <RouterLink v-if="username" :to="{ name: 'profile.gigs', params: { username } }" class="hover:underline">My profile</RouterLink>
        <span v-if="username" aria-hidden="true"> / </span>
        <span aria-current="page">Availability &amp; Booking Rules</span>
      </nav>

      <div class="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p class="font-hanken text-[11px] font-bold uppercase leading-[14px] tracking-[0.88px] text-noun-orange">Manage your time</p>
          <h1 class="mt-2 font-syne text-[32px] font-bold leading-[38px] tracking-[-0.64px] text-[#002323] sm:text-[40px] sm:leading-[46px]">
            Availability &amp; Booking Rules
          </h1>
          <p class="mt-2 font-hanken text-[15px] text-[#46464B]">Block days you’re not taking bookings, and set how customers can book your time.</p>
        </div>
        <div class="flex gap-3">
          <RouterLink
            v-if="username"
            :to="{ name: 'profile.gigs', params: { username }, query: { tab: 'Services' } }"
            class="inline-flex h-12 items-center gap-2 rounded-[6px] border border-[#00332E] bg-white px-5 font-hanken text-[14px] font-bold text-[#00332E] hover:bg-[#F4F3F0]"
          >
            <Eye class="h-4 w-4" aria-hidden="true" /> Preview booking page
          </RouterLink>
          <button
            type="button"
            class="inline-flex h-12 items-center gap-2 rounded-[6px] bg-[#00332E] px-5 font-hanken text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-50"
            :disabled="saving || !dirty"
            @click="save"
          >
            <Loader2 v-if="saving" class="h-4 w-4 animate-spin" aria-hidden="true" /> Save changes
          </button>
        </div>
      </div>

      <p v-if="notice" class="mt-6 flex gap-3 rounded-[8px] bg-[#FFF4E5] px-5 py-4 font-hanken text-[14px] text-[#7A4B00]" role="status">
        <Info class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {{ notice }}
      </p>

      <div v-if="loading" class="flex min-h-[40vh] items-center justify-center" role="status">
        <Loader2 class="h-8 w-8 animate-spin text-noun-teal" aria-hidden="true" />
        <span class="sr-only">Loading your availability…</span>
      </div>

      <template v-else>
        <div class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <BlockedCalendar
            v-model:month="month"
            :availability="draft"
            :bookings="bookings"
            @toggle-day="toggleDay"
            @quick-block="addPeriod"
          />
          <BlockPeriodPanel :periods="draft.blocked_periods" :bookings="bookings" @block="addPeriod" @unblock="removePeriod" />
        </div>

        <div class="mt-6">
          <BookingRules v-model:rules="draft.rules" />
        </div>

        <div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <WeeklyHours v-model:hours="draft.weekly_hours" />
          <SlotPreview :availability="draft" />
        </div>
      </template>
    </div>

    <!-- Unsaved changes -->
    <div v-if="dirty && !loading" class="fixed inset-x-0 bottom-4 z-40 px-4 sm:px-8 lg:px-16">
      <div class="mx-auto flex max-w-[1152px] flex-col gap-3 rounded-[10px] bg-[#00332E] px-5 py-4 shadow-[0_10px_30px_rgba(0,0,0,0.2)] sm:flex-row sm:items-center sm:justify-between">
        <p class="font-hanken text-[14px] font-semibold text-white">You have unsaved changes to your availability.</p>
        <div class="flex gap-3">
          <button type="button" class="h-11 px-4 font-hanken text-[14px] font-semibold text-white hover:underline" :disabled="saving" @click="discard">Discard</button>
          <button
            type="button"
            class="inline-flex h-11 items-center gap-2 rounded-[6px] bg-noun-orange px-5 font-hanken text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-60"
            :disabled="saving"
            @click="save"
          >
            <Loader2 v-if="saving" class="h-4 w-4 animate-spin" aria-hidden="true" /> Save availability
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { onBeforeRouteLeave } from "vue-router";
import { useHead } from "@unhead/vue";
import { AxiosError } from "axios";
import { toast } from "vue3-toastify";
import { Eye, Info, Loader2 } from "lucide-vue-next";
import { useAuthStore } from "../../stores/auth";
import BlockedCalendar from "../../components/noun/availability/BlockedCalendar.vue";
import BlockPeriodPanel from "../../components/noun/availability/BlockPeriodPanel.vue";
import BookingRules from "../../components/noun/availability/BookingRules.vue";
import WeeklyHours from "../../components/noun/availability/WeeklyHours.vue";
import SlotPreview from "../../components/noun/availability/SlotPreview.vue";
import { FEATURE_PREVIEWS } from "../../config/previews";
import { savedSampleAvailability, saveSampleAvailability } from "../../services/sampleBookings";
import {
  defaultAvailability,
  getAvailability,
  getBookingCalendar,
  hoursProblem,
  isoDate,
  periodsOn,
  sampleAvailability,
  saveAvailability,
  type Availability,
  type BlockedPeriod,
} from "../../services/serviceAvailability";

// Availability & Booking Rules for a pro's services (Servi, Figma 3400:38780): what Cy calls "manage booking".
// Everything is edited as one draft and saved at once, like the design's "unsaved changes" bar.
const authStore = useAuthStore();
const username = computed(() => authStore.user?.username);

const saved = ref<Availability>(defaultAvailability());
const draft = ref<Availability>(defaultAvailability());
const loading = ref(true);
const saving = ref(false);
const notice = ref("");
const bookings = ref<Record<string, number>>({});
const month = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
/** No availability API yet: saving can't work, so say so instead of failing on each save. */
const apiMissing = ref(false);

const clone = (value: Availability): Availability => JSON.parse(JSON.stringify(value));
const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(saved.value));

useHead({ title: "Availability & Booking Rules — Noun", meta: [{ name: "robots", content: "noindex, nofollow" }] });

onMounted(async () => {
  try {
    const availability = await getAvailability();
    saved.value = clone(availability);
  } catch (error) {
    // 404 (no route) or 405 (the path belongs to another route): the availability API isn't there yet.
    if (error instanceof AxiosError && [404, 405].includes(error.response?.status ?? 0)) {
      apiMissing.value = true;
      // Where previews are on, the design's sample can be changed and is kept in this browser for the sample bookings; elsewhere it
      // starts from sensible defaults.
      saved.value = FEATURE_PREVIEWS ? savedSampleAvailability() ?? sampleAvailability() : defaultAvailability();
      notice.value = FEATURE_PREVIEWS
        ? "Availability isn’t on the server yet. What you save here stays in this browser, and sets the times you can pick when you book a sample on Servi."
        : "Booking availability isn’t available yet. You can look around, but changes can’t be saved for now.";
    } else {
      notice.value = "We couldn’t load your availability. Please refresh the page.";
    }
  } finally {
    draft.value = clone(saved.value);
    loading.value = false;
  }
});

watch(
  month,
  async (value) => {
    const key = `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`;
    try {
      bookings.value = { ...bookings.value, ...(await getBookingCalendar(key)) };
    } catch {
      // No booking counts yet; the calendar just doesn't show them.
    }
  },
  { immediate: true },
);

/** Tap a day: unblock it if a block covers it, otherwise block it all day. */
function toggleDay(day: string) {
  const periods = draft.value.blocked_periods;
  const covering = periodsOn(day, periods);
  if (!covering.length) {
    addPeriod({ start_date: day, end_date: day, all_day: true, reason: "" });
    return;
  }
  // Take just this day out of each period that covers it, splitting a longer one in two.
  const next: BlockedPeriod[] = [];
  for (const period of periods) {
    if (!covering.includes(period)) {
      next.push(period);
      continue;
    }
    const date = new Date(`${day}T12:00:00`);
    const before = isoDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));
    const after = isoDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1));
    if (period.start_date < day) next.push({ ...period, id: undefined, end_date: before });
    if (period.end_date > day) next.push({ ...period, id: undefined, start_date: after });
  }
  draft.value.blocked_periods = next;
}

function addPeriod(period: BlockedPeriod) {
  draft.value.blocked_periods = [...draft.value.blocked_periods, period];
}

function removePeriod(index: number) {
  draft.value.blocked_periods = draft.value.blocked_periods.filter((_, position) => position !== index);
}

function discard() {
  draft.value = clone(saved.value);
}

async function save() {
  const badDay = draft.value.weekly_hours.find((day) => hoursProblem(day));
  if (badDay) {
    toast.error(`Check ${badDay.day[0].toUpperCase() + badDay.day.slice(1)}: ${hoursProblem(badDay)}`);
    return;
  }
  if (apiMissing.value && FEATURE_PREVIEWS) {
    saveSampleAvailability(draft.value);
    saved.value = clone(draft.value);
    toast.success("Sample availability saved in this browser.");
    return;
  }
  if (apiMissing.value) {
    toast.info("Booking availability can’t be saved yet. We’ll turn it on soon.");
    return;
  }
  saving.value = true;
  try {
    const result = await saveAvailability(draft.value);
    saved.value = clone(result ?? draft.value);
    draft.value = clone(saved.value);
    toast.success("Availability saved.");
  } catch (error) {
    const message = error instanceof AxiosError ? error.response?.data?.message : undefined;
    toast.error(message || "We couldn’t save your availability. Please try again.");
  } finally {
    saving.value = false;
  }
}

// Don't lose changes by leaving.
function beforeUnload(event: BeforeUnloadEvent) {
  if (!dirty.value) return;
  event.preventDefault();
  event.returnValue = "";
}
onMounted(() => window.addEventListener("beforeunload", beforeUnload));
onBeforeUnmount(() => window.removeEventListener("beforeunload", beforeUnload));
onBeforeRouteLeave(() => (dirty.value ? window.confirm("You have unsaved changes to your availability. Leave without saving?") : true));
</script>
