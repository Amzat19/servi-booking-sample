<template>
  <div class="min-h-screen bg-noun-bg">
    <header class="border-b border-noun-border bg-white px-4 sm:px-8 lg:px-16">
      <div class="mx-auto flex max-w-[1152px] items-center justify-between gap-4 py-4">
        <RouterLink :to="{ name: 'servi' }" class="font-syne text-[20px] font-bold text-noun-teal">Servi</RouterLink>
        <p class="font-hanken text-[13px] text-noun-body">
          Signed in as <b>{{ authStore.user?.display_name }}</b>, client and pro at once, so you can walk both sides.
        </p>
      </div>
    </header>
    <RouterView />
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from "./stores/auth";

const authStore = useAuthStore();
</script>
