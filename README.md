# Servi bookings

Book a professional's time, pay into escrow, and manage the booking on both sides: the client who books, and the pro who accepts,
checks the client in and gets paid.

This is a self-contained extract of the **Servi** booking feature I built for [TheGigs.co](https://thegigs.co), a Nigerian
marketplace for freelance work and services. It is shared with the company's permission. The production app is a much larger
private Vue 3 + TypeScript codebase. This repository holds only the booking feature, plus a small shell so it runs on its own.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest
npm run build      # type-check with vue-tsc, then a production build
```

No backend or environment variables are needed. See [Running without a backend](#running-without-a-backend).

### A walkthrough

You are signed in as one demo person who is both a client and a pro, so you can follow one booking through both sides.

1. **Book a pro** (`/servi`): pick a pro, an open time and a payment method, then pay. Payment is pretend.
2. **Appointment pass** (`/servi/bookings/:id`): the client's view. It shows a countdown for the pro to answer, after which the
   booking expires and is refunded.
3. **My appointments** (`/servi/appointments`): the pro's day. Accept the booking, or open it to suggest a new time or decline
   with a refund.
4. Check the client in with their PIN (the sample PIN is shown on screen), then **Mark as done**.
5. Back on the pass, the client **approves and releases** the escrowed payment.
6. **My availability** (`/servi/availability`): weekly hours, breaks, blocked dates and booking rules such as capacity, buffer,
   minimum notice and how far ahead people can book. The times offered on step 1 come from these settings.

## What's in here

```
src/
  services/
    serviceAvailability.ts   availability model, validation, slot generation
    serviceBookings.ts       booking model, status machine, API calls, what each side may do
    sampleBookings.ts        an in-browser stand-in for the booking API (see below)
  composables/
    useServiceBooking.ts     load a booking from the route; map API failures to UI states
    useNounFeed.ts           paginated list loading with request cancellation and "back" restore
  pages/noun/                Servi (book), BookingPass, BookingDeclined, ServiceBookings, ManageBooking, ServiceAvailability
  components/noun/
    availability/            WeeklyHours, BlockedCalendar, BlockPeriodPanel, BookingRules, SlotPreview
    booking/                 SlotPicker, CancelBookingDialog, ReportBookingDialog, notices and cards
  utils/missingRoute.ts      tells "this API route doesn't exist yet" apart from "this record doesn't exist"
```

## Design decisions worth talking about

**Building the UI before the API existed.** The booking screens were designed and built before the backend had booking routes.
Rather than hard-code fake data into the pages, I wrote every screen against the real API contract (`serviceBookings.ts`). I
then added one switch: when the API answers that a route doesn't exist, the page falls back to sample bookings kept in the
browser. The backend is Laravel, and it answers both "no such route" and "no such record" with a 404. `missingRoute.ts` tells
the two apart by the error message, so a booking that really is missing still shows "not found" instead of quietly switching
to samples.

**A sample backend that enforces the same rules.** `sampleBookings.ts` is not a mock that returns whatever the UI wants. It
runs the same state machine the server is meant to: `pending → confirmed → in_progress → completed → released`, with side
branches for `time_suggested`, `declined`, `cancelled` and `expired`. It refuses illegal transitions with the status codes the
API would use: 409 for a booking that has moved on or a slot that was just taken, and 422 for a wrong PIN. Expiry is worked out
when bookings are read, the way the server's scheduled job would do it. The pages therefore get exercised against realistic
failures, and switching to the real API changes no screen code.

**The server decides what is allowed.** Each booking can carry a `can` object saying what the signed-in person may do
(cancel, report, check in and so on). The screens ask `allowed()` instead of re-deriving business rules, so a change to
cancellation policy needs no frontend release. When the server hasn't said, `allowedFallback` allows only the plain cases and
leaves undecided ones (such as cancelling a confirmed booking) switched off.

**Slot generation.** `slotsFor` turns weekly hours, a lunch break, blocked periods (whole days or part days), slot interval,
buffer, minimum notice and the service's own length into bookable start times. A 3-hour service is only offered where 3 hours
fit before the break or closing, and a slot counts as taken when it *overlaps* an existing booking, not only when it starts
at the same minute.

**Requests that can't race.** `useNounFeed` aborts the in-flight request when a filter changes, so a slow earlier response
can never overwrite a newer one. It also restores how far a list had been paged and scrolled when the visitor comes back.
`useServiceBooking` ignores a response if the route's booking id changed while it was loading.

## Running without a backend

`src/mock/api.ts` stands in for the backend as it was when this was built: public service listings exist (five made-up pros),
and every booking route answers Laravel's `404 "The route api/… could not be found."`. The app takes the same sample-booking
path it took on the product's test site. The onscreen notices were written for that test site, which listed real pros, so
where they say "the pros and prices are real", here they are made up. Set `VITE_API_URL` to send requests to a real API
instead.

## What is mine and what isn't

Everything under `services/` (apart from `services/noun/`), `composables/`, `pages/noun/`, `components/noun/` and `layouts/`, plus
`utils/missingRoute.ts` and both test files, is my code, copied from the production repository unchanged. `config/previews.ts` is
also mine, with one change: sample mode is on by default here, because the walkthrough is the point of the extract.

These were added or replaced so the extract runs on its own, and are not part of what I'm presenting:

| File | What it is |
|---|---|
| `main.ts`, `App.vue`, `router/`, `pages/placeholder/` | a minimal app shell; links to other parts of the product open a "not part of this sample" page |
| `mock/` | the mock API and made-up pros described above |
| `stores/auth.ts` | a fixed demo user in place of the product's auth store |
| `utils/alatpay.ts`, `utils/common.ts`, `config/company.ts`, `components/badges/IdVerifiedBadge.vue`, `components/SuccessModal.vue` | small stand-ins for shared code (payment provider, chat, company details, shared UI) |
| `utils/serviceDuration.ts` | a teammate's helper, trimmed to the two functions this feature calls |
| `utils/types.ts`, `services/noun/cards.ts`, `services/noun/publicApi.ts` | trimmed to the parts this feature uses |

## Stack

Vue 3 (`<script setup>`, Composition API), TypeScript (strict), Vue Router, Pinia, Axios, Tailwind CSS, Headless UI, Vite and
Vitest with Vue Test Utils.
