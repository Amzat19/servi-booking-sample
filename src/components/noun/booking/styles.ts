// Shared Tailwind class strings for the Servi booking screens, so they stay in step with Manage booking.
export const bookingClasses = {
  card: "rounded-[10px] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)] sm:p-7",
  eyebrow: "font-hanken text-[11px] font-bold uppercase leading-[14px] tracking-[0.88px] text-[#46464B]",
  kicker: "font-hanken text-[11px] font-bold uppercase leading-[14px] tracking-[0.88px] text-noun-orange",
  h2: "font-syne text-[20px] font-bold leading-[26px] text-[#002323]",
  body: "font-hanken text-[14px] leading-[21px] text-[#46464B]",
  primaryButton:
    "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[6px] bg-[#00332E] px-6 py-2 font-hanken text-[14px] font-bold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50",
  mutedButton:
    "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[6px] bg-[#EFEEEB] px-5 py-2 font-hanken text-[14px] font-bold text-[#002323] hover:bg-[#E3E2DD] disabled:cursor-not-allowed disabled:opacity-50",
  ctaButton:
    "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[6px] bg-noun-cta px-6 py-2 font-hanken text-[14px] font-bold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50",
} as const;
