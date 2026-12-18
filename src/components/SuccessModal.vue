<template>
  <NounDialog :open="open" :dismissible="false">
    <h2 class="font-syne text-[22px] font-bold text-noun-teal">{{ title }}</h2>
    <p v-if="subText" class="mt-3 font-hanken text-[15px] text-noun-body">{{ subText }}</p>
    <button
      v-if="button"
      type="button"
      class="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-noun-teal px-6 font-hanken text-[14px] font-bold text-white"
      @click="button.action()"
    >
      {{ button.text }}
    </button>
  </NounDialog>
</template>

<script setup lang="ts">
// STAND-IN for the product's shared success modal, built on this feature's own dialog shell.
import NounDialog from "./noun/projects/NounDialog.vue";

defineProps<{
  open: boolean;
  type?: string;
  title?: string;
  subText?: string;
  button?: { text: string; action: () => void };
}>();
</script>
