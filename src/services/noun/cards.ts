import type { RouteLocationRaw } from "vue-router";
import type { Service } from "../../utils/types";

// The formatting helpers the booking pages share with the product's listing cards (trimmed from a larger module).

export const NA = "N/A";

const naira = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

export function formatNaira(amount: unknown): string {
  const n = Number(amount);
  return Number.isFinite(n) && n > 0 ? `₦${naira.format(n)}` : NA;
}

/** "4.8" for a real rating; N/A when there is none yet. */
export function formatRating(rate: unknown): string {
  const n = Number(rate);
  return Number.isFinite(n) && n > 0 ? n.toFixed(1) : NA;
}

/** Rich-text descriptions as one plain line of text. */
export function plainText(html: string | null | undefined, max = 180): string {
  if (!html) return NA;
  const text = html
    .replace(/<img[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "’")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return NA;
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export const serviceRoute = (s: Service): RouteLocationRaw => ({
  name: "service",
  params: { username: s.owner?.username, slug: s.slug },
});
