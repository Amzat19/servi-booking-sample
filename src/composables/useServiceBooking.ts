import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { AxiosError } from "axios";
import { getBooking, isDemoBooking, type BookingStatus, type ServiceBooking } from "../services/serviceBookings";
import { isSampleBooking } from "../services/sampleBookings";
import { isMissingRoute } from "../utils/missingRoute";

export type BookingProblem = "not-connected" | "not-found" | "not-yours" | "failed";

export function bookingProblemFor(error: unknown): BookingProblem {
  if (isMissingRoute(error)) return "not-connected";
  const status = error instanceof AxiosError ? error.response?.status : undefined;
  return status === 404 ? "not-found" : status === 403 ? "not-yours" : "failed";
}

/** What to say when a booking action fails. The API's own words, unless it has no such route (those name the route). */
export function bookingActionMessage(error: unknown, fallback: string) {
  if (isMissingRoute(error)) return "Bookings aren’t connected to the server yet, so this can’t be saved.";
  return (error instanceof AxiosError && error.response?.data?.message) || fallback;
}

/** The booking in the address. Loads again when only the id changes, since the page itself is reused. */
export function useServiceBooking(demoStatus: BookingStatus) {
  const route = useRoute();
  const id = computed(() => String(route.params.id ?? ""));
  /** The design's example, which changes on screen only. */
  const demo = computed(() => isDemoBooking(id.value));
  /** Anything that isn't a real booking. */
  const sample = computed(() => demo.value || isSampleBooking(id.value));
  const booking = ref<ServiceBooking | null>(null);
  const loading = ref(true);
  const problem = ref<BookingProblem | null>(null);

  async function load() {
    const asked = id.value;
    if (!asked) return;
    loading.value = true;
    booking.value = null;
    problem.value = null;
    try {
      const found = await getBooking(asked, demoStatus);
      if (asked === id.value) booking.value = found;
    } catch (error) {
      if (asked === id.value) problem.value = bookingProblemFor(error);
    } finally {
      if (asked === id.value) loading.value = false;
    }
  }

  onMounted(load);
  watch(id, load);

  return { id, demo, sample, booking, loading, problem, load };
}

/** The time now, ticking every second. */
export function useNow() {
  const now = ref(Date.now());
  let timer: ReturnType<typeof setInterval> | undefined;
  onMounted(() => (timer = setInterval(() => (now.value = Date.now()), 1000)));
  onBeforeUnmount(() => clearInterval(timer));
  return now;
}
