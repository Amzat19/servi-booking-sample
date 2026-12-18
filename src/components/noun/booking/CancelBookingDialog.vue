<template>
  <NounDialog :open="open" width="max-w-[520px]" :dismissible="!busy" @close="close">
    <div class="text-left" data-test="cancel-dialog">
      <h2 class="font-syne text-[22px] font-bold leading-[28px] text-noun-ink">
        {{ kind === "decline_time" ? `Turn down ${suggestedLabel}?` : "Cancel this booking?" }}
      </h2>
      <p class="mt-3 font-hanken text-[14px] leading-[21px] text-[#46464B]">
        <template v-if="kind === 'decline_time'">
          {{ proFirst }} can’t do your original time, so turning this one down cancels the booking. {{ refundLine }}
        </template>
        <template v-else>{{ proFirst }} will be told. {{ refundLine }}</template>
      </p>

      <fieldset v-if="kind === 'cancel'" class="mt-5 flex flex-col gap-2">
        <legend class="mb-2 font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-noun-ink">Why are you cancelling?</legend>
        <label
          v-for="option in CANCEL_REASONS"
          :key="option.value"
          class="flex cursor-pointer items-center gap-3 rounded-[6px] border border-noun-border px-4 py-3 font-hanken text-[14px] text-noun-ink has-[:checked]:border-[#00332E] has-[:checked]:bg-[#E6F0EC]"
        >
          <input v-model="reason" type="radio" name="cancel-reason" :value="option.value" class="text-[#00332E] focus:ring-noun-teal" />
          {{ option.title }}
        </label>
      </fieldset>

      <label class="mt-4 block">
        <span class="font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-noun-ink">Message for {{ proFirst }} (optional)</span>
        <textarea
          v-model="message"
          rows="3"
          maxlength="250"
          class="mt-2 w-full rounded-[6px] border-0 bg-[#F4F3F0] px-4 py-3 font-hanken text-[14px] text-noun-ink focus:ring-2 focus:ring-noun-teal"
        />
      </label>

      <p v-if="error" class="mt-3 font-hanken text-[13px] text-noun-accent" role="alert">{{ error }}</p>

      <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" :class="mutedButton" :disabled="busy" @click="close">Keep the booking</button>
        <button type="button" :class="ctaButton" :disabled="busy || (kind === 'cancel' && !reason)" data-test="cancel-confirm" @click="confirm">
          <Loader2 v-if="busy" class="h-4 w-4 animate-spin" aria-hidden="true" />
          {{ kind === "decline_time" ? "Turn it down" : "Cancel booking" }}
        </button>
      </div>
    </div>
  </NounDialog>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Loader2 } from "lucide-vue-next";
import NounDialog from "../projects/NounDialog.vue";
import { bookingClasses } from "./styles";
import { bookingActionMessage } from "../../../composables/useServiceBooking";
import {
  cancelBooking,
  CANCEL_REASONS,
  declineSuggestion,
  firstNameOf,
  naira,
  slotLabel,
  type CancelReason,
  type ServiceBooking,
} from "../../../services/serviceBookings";

// The client cancels a booking, or turns down the time the pro suggested. What happens to the money is the server's rule
// (question 2 in the backend doc); the page says only what it knows: a booking not yet paid for has nothing to refund.
const props = defineProps<{ open: boolean; booking: ServiceBooking; kind: "cancel" | "decline_time" }>();
const emit = defineEmits<{ close: []; done: [booking: ServiceBooking] }>();
const { mutedButton, ctaButton } = bookingClasses;

const reason = ref<CancelReason | "">("");
const message = ref("");
const busy = ref(false);
const error = ref("");

const proFirst = computed(() => firstNameOf(props.booking.pro?.name, "Your pro"));
const suggestedLabel = computed(() => (props.booking.suggested_start_at ? slotLabel(new Date(props.booking.suggested_start_at)) : "the new time"));
const refundLine = computed(() =>
  props.booking.status === "awaiting_payment"
    ? "You haven’t paid yet, so nothing is charged."
    : `Your ${naira(props.booking.amount)} goes back to your Noun wallet.`,
);

async function confirm() {
  error.value = "";
  busy.value = true;
  try {
    const updated =
      props.kind === "decline_time"
        ? await declineSuggestion(props.booking.id)
        : await cancelBooking(props.booking.id, { reason: reason.value as CancelReason, message: message.value.trim() });
    emit("done", updated);
    reset();
  } catch (err) {
    error.value = bookingActionMessage(err, "We couldn’t cancel the booking. Please try again.");
  } finally {
    busy.value = false;
  }
}

function reset() {
  reason.value = "";
  message.value = "";
  error.value = "";
}

function close() {
  if (busy.value) return;
  emit("close");
  reset();
}
</script>
