<template>
  <NounDialog :open="open" width="max-w-[520px]" :dismissible="!busy" @close="close">
    <div class="text-left" data-test="report-dialog">
      <h2 class="font-syne text-[22px] font-bold leading-[28px] text-noun-ink">Report a problem</h2>
      <p class="mt-3 font-hanken text-[14px] leading-[21px] text-[#46464B]">
        Noun support will look into it and contact you both.
        <template v-if="side === 'client'">{{ otherFirst }} isn’t paid while it’s being looked at.</template>
        <template v-else>The payment stays in escrow while it’s being looked at.</template>
      </p>

      <fieldset class="mt-5 flex flex-col gap-2">
        <legend class="mb-2 font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-noun-ink">What happened?</legend>
        <label
          v-for="option in reasons"
          :key="option.value"
          class="flex cursor-pointer items-center gap-3 rounded-[6px] border border-noun-border px-4 py-3 font-hanken text-[14px] text-noun-ink has-[:checked]:border-[#00332E] has-[:checked]:bg-[#E6F0EC]"
        >
          <input v-model="reason" type="radio" name="report-reason" :value="option.value" class="text-[#00332E] focus:ring-noun-teal" />
          {{ option.title }}
        </label>
      </fieldset>

      <label class="mt-4 block">
        <span class="font-hanken text-[11px] font-bold uppercase tracking-[0.88px] text-noun-ink">Tell us more</span>
        <textarea
          v-model="message"
          rows="4"
          maxlength="1000"
          class="mt-2 w-full rounded-[6px] border-0 bg-[#F4F3F0] px-4 py-3 font-hanken text-[14px] text-noun-ink focus:ring-2 focus:ring-noun-teal"
          :placeholder="side === 'client' ? 'What was agreed, and what happened instead' : 'What happened, and when'"
        />
      </label>

      <p v-if="error" class="mt-3 font-hanken text-[13px] text-noun-accent" role="alert">{{ error }}</p>

      <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" :class="mutedButton" :disabled="busy" @click="close">Not now</button>
        <button type="button" :class="primaryButton" :disabled="busy || !reason || !message.trim()" data-test="report-send" @click="send">
          <Loader2 v-if="busy" class="h-4 w-4 animate-spin" aria-hidden="true" /> Send report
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
import { firstNameOf, REPORT_REASONS, reportBooking, type ReportReason, type ServiceBooking } from "../../../services/serviceBookings";

// Either side reports a problem with a booking: a no-show, lateness, the work not as agreed. The payout waits for support.
const props = defineProps<{ open: boolean; booking: ServiceBooking; side: "client" | "pro" }>();
const emit = defineEmits<{ close: []; done: [booking: ServiceBooking] }>();
const { mutedButton, primaryButton } = bookingClasses;

const reasons = computed(() => REPORT_REASONS.filter((item) => (item.sides as readonly string[]).includes(props.side)));
const otherFirst = computed(() =>
  props.side === "client" ? firstNameOf(props.booking.pro?.name, "Your pro") : firstNameOf(props.booking.client.name, "The client"),
);

const reason = ref<ReportReason | "">("");
const message = ref("");
const busy = ref(false);
const error = ref("");

async function send() {
  error.value = "";
  busy.value = true;
  try {
    const updated = await reportBooking(props.booking.id, { reason: reason.value as ReportReason, message: message.value.trim(), by: props.side });
    emit("done", updated);
    reset();
  } catch (err) {
    error.value = bookingActionMessage(err, "We couldn’t send your report. Please try again.");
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
