import { defineStore } from "pinia";
import { computed, ref } from "vue";
import type { User } from "../utils/types";

/**
 * STAND-IN for the product's auth store (sign-in, tokens, profile sync). The sample is always signed in as one demo person, who is
 * both the client making bookings and the pro answering them: sample bookings live in this browser, so one person can walk both
 * sides of the flow.
 */
export const DEMO_USER: User = {
  id: 1,
  username: "ada",
  display_name: "Ada Okafor",
  first_name: "Ada",
  last_name: "Okafor",
  email: "ada@example.com",
  phone: "",
};

export const useAuthStore = defineStore("auth", () => {
  const user = ref<User | null>(DEMO_USER);
  const loggedIn = computed(() => user.value !== null);
  return { user, loggedIn };
});
