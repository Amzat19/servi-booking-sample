import { afterEach } from "vitest";

// HeadlessUI's Dialog (used by any ModalFrame-based component) renders
// outside the mounted wrapper's own DOM subtree, so leftover markup from a
// prior test's still-"open" modal would otherwise sit in document.body and
// get matched by the next test's document.querySelector calls instead of
// the current wrapper's own modal. Global so every spec file gets this for
// free rather than each one having to remember to add it locally.
afterEach(() => {
  document.body.innerHTML = "";
});
