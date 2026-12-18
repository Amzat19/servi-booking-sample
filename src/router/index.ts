import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";

const notInSample = () => import("../pages/placeholder/NotInSample.vue");

/** Routes the booking pages link to that belong to other parts of the product. Each shows a short "not part of this sample" page. */
const elsewhere: RouteRecordRaw[] = [
  { path: "/login", name: "login", component: notInSample, meta: { what: "sign-in" } },
  { path: "/chat", name: "chat.home", component: notInSample, meta: { what: "messaging with the pro" } },
  { path: "/chat/:conversation_id", name: "inbox", component: notInSample, meta: { what: "a conversation with the pro" } },
  { path: "/wallet", name: "noun-wallet", component: notInSample, meta: { what: "the wallet" } },
  { path: "/u/:username/wallet", name: "profile.wallet", component: notInSample, meta: { what: "the wallet" } },
  { path: "/u/:username", name: "profile.gigs", component: notInSample, meta: { what: "the pro's profile" } },
  { path: "/services/new", name: "services.new", component: notInSample, meta: { what: "listing a new service" } },
  { path: "/u/:username/services/:slug", name: "service", component: notInSample, meta: { what: "the service's own page" } },
];

const routes: RouteRecordRaw[] = [
  { path: "/", redirect: { name: "servi" } },
  {
    path: "/servi",
    component: () => import("../layouts/ServiLayout.vue"),
    children: [
      // Book a pro: pick a service, an open time, and pay into escrow.
      { path: "", name: "servi", component: () => import("../pages/noun/Servi.vue"), meta: { title: "Servi" } },
      // The client's bookings.
      { path: "bookings", name: "servi.bookings", component: () => import("../pages/noun/ServiBookings.vue"), meta: { title: "My bookings" } },
      // The client's appointment pass.
      { path: "bookings/:id", name: "service-booking.pass", component: () => import("../pages/noun/BookingPass.vue"), meta: { title: "Appointment pass" } },
      // The client's view when the pro couldn't take the booking.
      {
        path: "bookings/:id/declined",
        name: "service-booking.declined",
        component: () => import("../pages/noun/BookingDeclined.vue"),
        meta: { title: "Booking not available" },
      },
      // The pro's appointments for a day.
      { path: "appointments", name: "service-bookings", component: () => import("../pages/noun/ServiceBookings.vue"), meta: { title: "My appointments" } },
      // The pro: accept, suggest a new time, or decline and refund.
      { path: "appointments/:id", name: "service-booking", component: () => import("../pages/noun/ManageBooking.vue"), meta: { title: "Manage booking" } },
      // The pro's availability and booking rules.
      {
        path: "availability",
        name: "services.availability",
        component: () => import("../pages/noun/ServiceAvailability.vue"),
        meta: { title: "Availability & Booking Rules" },
      },
    ],
  },
  ...elsewhere,
  { path: "/:pathMatch(.*)*", redirect: { name: "servi" } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, saved) {
    if (saved) return saved;
    if (to.hash) return { el: to.hash, behavior: "smooth" };
    return { top: 0 };
  },
});

export default router;
