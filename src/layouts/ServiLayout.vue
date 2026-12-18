<template>
  <nav v-if="SERVI_OPEN && authStore.loggedIn" class="border-b border-noun-border/60 bg-noun-bg px-4 sm:px-8 lg:px-16" aria-label="Servi">
    <ul class="mx-auto flex max-w-[1152px] gap-1 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <li v-for="tab in tabs" :key="tab.label">
        <RouterLink
          :to="{ name: tab.name }"
          class="flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-[6px] px-4 font-hanken text-[14px] font-semibold transition-colors"
          :class="tab.on.includes(String(route.name)) ? 'bg-[#00332E] text-white' : 'text-[#46464B] hover:bg-noun-subtle'"
          :aria-current="tab.on.includes(String(route.name)) ? 'page' : undefined"
        >
          <component :is="tab.icon" class="h-4 w-4 shrink-0" aria-hidden="true" /> {{ tab.label }}
        </RouterLink>
      </li>
    </ul>
  </nav>
  <RouterView />
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import { CalendarCheck, CalendarClock, Search, Settings2 } from "lucide-vue-next";
import { SERVI_OPEN } from "../config/previews";
import { useAuthStore } from "../stores/auth";

// Servi's own tabs, so every screen of a booking can be reached by clicking: the client's two first, then the pro's two.
const route = useRoute();
const authStore = useAuthStore();

const tabs = [
  { label: "Book a pro", name: "servi", icon: Search, on: ["servi"] },
  { label: "My bookings", name: "servi.bookings", icon: CalendarCheck, on: ["servi.bookings", "service-booking.pass", "service-booking.declined"] },
  { label: "My appointments", name: "service-bookings", icon: CalendarClock, on: ["service-bookings", "service-booking"] },
  { label: "My availability", name: "services.availability", icon: Settings2, on: ["services.availability"] },
];
</script>
