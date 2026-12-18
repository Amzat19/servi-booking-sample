// Servi bookings: the pro's day, the client's pass and the declined page, on the design's example and on a real booking.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import axios, { AxiosError, type AxiosResponse } from "axios";
import ServiceBookings from "../ServiceBookings.vue";
import BookingPass from "../BookingPass.vue";
import BookingDeclined from "../BookingDeclined.vue";
import { noteBookingsMissing } from "../../../services/sampleBookings";
import { demoBooking } from "../../../services/serviceBookings";

const replace = vi.fn();
const params = { id: "demo" };
vi.mock("vue-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("vue-router")>()),
  useRoute: () => ({ params, query: {} }),
  useRouter: () => ({ push: vi.fn(), replace }),
}));
vi.mock("@unhead/vue", () => ({ useHead: vi.fn() }));
vi.mock("vue3-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("axios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("axios")>();
  return { ...actual, default: { ...actual.default, get: vi.fn(), post: vi.fn() } };
});

const get = (axios as unknown as { get: ReturnType<typeof vi.fn> }).get;
const post = (axios as unknown as { post: ReturnType<typeof vi.fn> }).post;

function failure(status: number, message: string) {
  return new AxiosError(message, undefined, undefined, undefined, { status, data: { message } } as AxiosResponse);
}
const noRoute = () => failure(404, "The route api/service-bookings could not be found.");

function show(page: typeof ServiceBookings | typeof BookingPass | typeof BookingDeclined) {
  return mount(page as typeof ServiceBookings, { global: { stubs: { RouterLink: { template: "<a><slot /></a>" } } } });
}
const button = (found: { element: Element }) => found.element as HTMLButtonElement;

beforeEach(() => {
  setActivePinia(createPinia());
  get.mockReset();
  post.mockReset();
  replace.mockReset();
  params.id = "demo";
  noteBookingsMissing(false);
});

describe("the pro's day", () => {
  it("shows a labelled sample when the server has no booking routes, and sends nothing", async () => {
    get.mockRejectedValue(noRoute());
    const page = show(ServiceBookings);
    await flushPromises();
    expect(page.get("[data-test=backend-notice]").text()).toContain("Sample booking");
    expect(page.findAll("[data-test=appointment]")).toHaveLength(4);
    // The finished booking has been paid out.
    expect(page.get("[data-test=day-escrow]").text()).toBe("₦25,500");
    await page.get("[data-test=accept-booking]").trigger("click");
    await flushPromises();
    expect(page.find("[data-test=new-booking]").exists()).toBe(false);
    expect(post).not.toHaveBeenCalled();
  });

  it("shows no sample for an ordinary failure", async () => {
    get.mockRejectedValue(failure(500, "Server error"));
    const page = show(ServiceBookings);
    await flushPromises();
    expect(page.text()).toContain("We couldn’t load your appointments");
    expect(page.findAll("[data-test=appointment]")).toHaveLength(0);
  });

  it("accepts a real booking through the API, and leaves refunded money out of the day's escrow", async () => {
    const booking = { ...demoBooking(), id: 7, amount: 7500 };
    get.mockResolvedValue({ data: { data: [booking, { ...booking, id: 8, status: "declined", amount: 4000 }] } });
    post.mockResolvedValue({ data: { data: { ...booking, status: "confirmed" } } });
    const page = show(ServiceBookings);
    await flushPromises();
    expect(page.find("[data-test=backend-notice]").exists()).toBe(false);
    expect(page.get("[data-test=day-escrow]").text()).toBe("₦7,500");
    await page.get("[data-test=accept-booking]").trigger("click");
    await flushPromises();
    expect(post).toHaveBeenCalledWith("/service-bookings/7/accept", undefined);
    expect(page.find("[data-test=new-booking]").exists()).toBe(false);
  });

  it("says so when the PIN is wrong, and keeps the client waiting", async () => {
    get.mockResolvedValue({ data: { data: [{ ...demoBooking(), id: 7, status: "confirmed" }] } });
    post.mockRejectedValue(failure(422, "The pin is invalid."));
    const page = show(ServiceBookings);
    await flushPromises();
    await page.get("[data-test=check-in-pin]").setValue("1111");
    await page.get("form").trigger("submit");
    await flushPromises();
    expect(post).toHaveBeenCalledWith("/service-bookings/7/check-in", { pin: "1111" });
    expect(page.get("[role=alert]").text()).toContain("That PIN doesn’t match");
    expect(page.get("[data-test=appointment]").text()).toContain("Confirmed");
  });
});

describe("the client's pass", () => {
  it("shows the PIN and a countdown on an accepted booking", async () => {
    const page = show(BookingPass);
    await flushPromises();
    expect(page.get("[data-test=pass-pin]").text().replace(/\s/g, "")).toContain("4829");
    expect(page.find("[data-test=pass-countdown]").exists()).toBe(true);
    expect(get).not.toHaveBeenCalled();
  });

  it("has no PIN before the pro accepts", async () => {
    params.id = "7";
    get.mockResolvedValue({ data: { data: { ...demoBooking("pending"), id: 7, pin: "4829" } } });
    const page = show(BookingPass);
    await flushPromises();
    expect(page.get("[data-test=pass-banner]").text()).toContain("Waiting for Tunde");
    expect(page.find("[data-test=pass-pin]").exists()).toBe(false);
  });

  it("releases the money only after the client ticks that they're happy", async () => {
    params.id = "7";
    const done = { ...demoBooking(), id: 7, status: "completed" };
    get.mockResolvedValue({ data: { data: done } });
    post.mockResolvedValue({ data: { data: { ...done, released_at: new Date().toISOString() } } });
    const page = show(BookingPass);
    await flushPromises();
    expect(button(page.get("[data-test=pass-release]")).disabled).toBe(true);
    await page.get("input[type=checkbox]").setValue(true);
    await page.get("[data-test=pass-release]").trigger("click");
    await flushPromises();
    expect(post).toHaveBeenCalledWith("/service-bookings/7/release", undefined);
    expect(page.get("[data-test=pass-banner]").text()).toContain("has been paid");
  });

  it("sends a declined booking to its own page, and explains a missing server route", async () => {
    params.id = "7";
    get.mockResolvedValueOnce({ data: { data: { ...demoBooking("declined"), id: 7 } } });
    show(BookingPass);
    await flushPromises();
    expect(replace).toHaveBeenCalledWith({ name: "service-booking.declined", params: { id: "7" } });

    get.mockRejectedValueOnce(noRoute());
    const page = show(BookingPass);
    await flushPromises();
    expect(page.get("[data-test=backend-notice]").text()).toContain("Not connected to the server yet");
  });
});

describe("the declined page", () => {
  it("shows the reason and the refund, and asks for another time", async () => {
    const page = show(BookingDeclined);
    await flushPromises();
    expect(page.get("[data-test=declined-title]").text().replace(/\s/g, " ")).toContain("Tunde couldn’t accept your 3:00 PM booking");
    expect(page.text()).toContain("₦7,500 refunded");
    expect(button(page.get("[data-test=declined-rebook]")).disabled).toBe(true);
    await page.get("input[type=radio]").setValue(true);
    await page.get("[data-test=declined-rebook]").trigger("click");
    await flushPromises();
    expect(page.text()).toContain("New time requested");
    expect(post).not.toHaveBeenCalled();
  });

  it("doesn't say the money is back until the server does", async () => {
    params.id = "7";
    get.mockImplementation((url: string) =>
      url === "/wallet" ? Promise.resolve({ data: { data: null } }) : Promise.resolve({ data: { data: { ...demoBooking("declined"), id: 7, refund: null } } }),
    );
    const page = show(BookingDeclined);
    await flushPromises();
    expect(page.text()).toContain("₦7,500 refund on its way");
    expect(page.text()).not.toContain("is back in your Noun wallet");
    await page.get("input[type=radio]").setValue(true);
    expect(button(page.get("[data-test=declined-rebook]")).disabled).toBe(true);
  });
});
