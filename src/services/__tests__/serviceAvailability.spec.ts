import { describe, expect, it } from "vitest";
import { formatPeriod, sampleAvailability, slotsFor } from "../serviceAvailability";

describe("service availability", () => {
  it("offers a slot every appointment + clean-up, skipping the lunch break (the design's Tuesday)", () => {
    const availability = sampleAvailability();
    // Tuesday 17 Nov 2026, 09:00–19:00, break 13:00–14:00, 30 min + 10 min clean-up.
    const slots = slotsFor(new Date(2026, 10, 17), availability);
    expect(slots.slice(0, 6)).toEqual(["9:00", "9:40", "10:20", "11:00", "11:40", "12:20"]);
    expect(slots).not.toContain("13:00");
    expect(slots).toContain("14:20");
  });

  it("offers nothing on a closed day or an all-day block", () => {
    const availability = sampleAvailability();
    expect(slotsFor(new Date(2026, 10, 22), availability)).toEqual([]); // Sunday, closed
    expect(slotsFor(new Date(2026, 10, 20), availability)).toEqual([]); // blocked 20–22 Nov
  });

  it("writes periods the way the design does", () => {
    expect(formatPeriod({ start_date: "2026-11-20", end_date: "2026-11-22", all_day: true, reason: "" })).toBe("20 – 22 Nov");
    expect(formatPeriod({ start_date: "2026-11-27", end_date: "2026-11-27", all_day: true, reason: "" })).toBe("27 Nov");
    expect(formatPeriod({ start_date: "2026-11-30", end_date: "2026-12-02", all_day: true, reason: "" })).toBe("30 Nov – 2 Dec");
  });
});
