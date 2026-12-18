<template>
  <!-- Test site and local builds: what this screen is waiting for. -->
  <section
    v-if="FEATURE_PREVIEWS"
    class="rounded-[8px] border border-[#F5D9A8] bg-[#FFF8EA] p-5 font-hanken text-[14px] leading-[21px] text-noun-ink"
    role="status"
    data-test="backend-notice"
  >
    <p class="flex items-start gap-3">
      <Unplug class="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
      <span class="min-w-0">
        <b class="block">{{ title }}</b>
        {{ body }}
      </span>
    </p>
    <div v-if="$slots.default" class="mt-3 flex flex-wrap gap-x-5 gap-y-2 pl-7 font-semibold text-[#00332E]"><slot /></div>
  </section>
  <p v-else-if="publicBody" class="rounded-[8px] bg-[#FFF8EA] p-5 font-hanken text-[14px] text-noun-ink" role="status">{{ publicBody }}</p>
</template>

<script setup lang="ts">
import { Unplug } from "lucide-vue-next";
import { FEATURE_PREVIEWS } from "../../../config/previews";

// Says why a built screen can't work yet. Production gets only publicBody.
withDefaults(defineProps<{ title: string; body: string; publicBody?: string }>(), { publicBody: "" });
</script>
