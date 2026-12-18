<template>
  <BackendNotice
    v-if="FEATURE_PREVIEWS"
    title="Sample booking: nothing here is real"
    body="No booking is made and no money moves. Real bookings start working once they’re connected to the server."
  >
    <template v-if="$slots.default" #default><slot /></template>
  </BackendNotice>
</template>

<script setup lang="ts">
import BackendNotice from "../states/BackendNotice.vue";
import { FEATURE_PREVIEWS } from "../../../config/previews";

// Above every Servi booking screen that's showing the design's example.
</script>
