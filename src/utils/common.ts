import type { Router } from "vue-router";

/** STAND-IN for the product's chat entry point: messaging isn't part of this sample. */
export function goToChatApp(router: Router) {
  router.push({ name: "chat.home" });
}
