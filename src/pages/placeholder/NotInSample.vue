<template>
  <main class="mx-auto max-w-[640px] px-6 py-24 text-center">
    <h1 class="font-syne text-[28px] font-bold text-noun-teal">Not part of this sample</h1>
    <p class="mt-4 font-hanken text-[16px] text-noun-body">
      In the full product this goes to {{ what }}. This extract only covers Servi bookings.
    </p>
    <RouterLink :to="{ name: 'servi' }" class="mt-8 inline-flex min-h-[44px] items-center rounded-[6px] bg-noun-teal px-6 font-hanken text-[14px] font-bold text-white">
      Back to Servi
    </RouterLink>
  </main>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";

const route = useRoute();
const what = computed(() => String(route.meta.what ?? "another part of the app"));
</script>
