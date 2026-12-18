// NOTE: a shared helper written by a teammate on TheGigs.co, trimmed to the two functions this feature calls. Not my code;
// included so the extract builds.
//
// How long a service takes, stored as "<number> <unit>" ("2 Days", "30 Minutes", "1 hours").

/** The units the service form offers, as its menu labels them. */
export const SERVICE_DURATION_UNITS = ["Minutes", "Hours", "Days", "Weeks", "Months"] as const;

/** A stored duration's number and the form's label for its unit ("1 days" and "1 Day" both give { 1, "Days" }). */
export function parseServiceDuration(duration: string | null | undefined): { value: number; unit: string } | null {
  const match = /^\s*(\d+)\s+([a-z]+?)s?\s*$/i.exec(duration ?? "");
  if (!match) return null;
  const word = match[2].toLowerCase();
  const unit = word.charAt(0).toUpperCase() + word.slice(1) + "s";
  return (SERVICE_DURATION_UNITS as readonly string[]).includes(unit) ? { value: Number(match[1]), unit } : null;
}

/** A stored duration as shown to people: "1 Days" shows as "1 Day"; anything unrecognised as it is. */
export function displayServiceDuration(duration: string | null | undefined): string {
  const parsed = parseServiceDuration(duration);
  if (!parsed) return duration ?? "";
  return `${parsed.value} ${parsed.value === 1 ? parsed.unit.replace(/s$/i, "") : parsed.unit}`;
}
