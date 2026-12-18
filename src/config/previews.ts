/**
 * Features whose screens are built before the API they need. In the product this is on for local builds and the test site only, and
 * those screens say they aren't connected yet and can be walked through with sample data. Never on in production there.
 *
 * In this standalone sample the walkthrough IS the product, so it is on unless VITE_FEATURE_PREVIEWS=false.
 */
export const FEATURE_PREVIEWS = import.meta.env.DEV || import.meta.env.VITE_FEATURE_PREVIEWS !== "false";

/** Servi is open wherever previews are. */
export const SERVI_OPEN = FEATURE_PREVIEWS;
