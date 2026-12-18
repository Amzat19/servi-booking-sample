<template>
  <span class="inline-flex items-center gap-1 font-hanken text-[12px] font-semibold text-noun-emerald-deep" title="ID verified">
    <ShieldCheck :class="iconClass" aria-hidden="true" />
    <span v-if="!compact">ID verified</span>
    <span v-else class="sr-only">ID verified</span>
  </span>
</template>

<script setup lang="ts">
// STAND-IN for the product's shared badge.
import { ShieldCheck } from "lucide-vue-next";

withDefaults(defineProps<{ compact?: boolean; iconClass?: string }>(), { compact: false, iconClass: "h-4 w-4" });
</script>
