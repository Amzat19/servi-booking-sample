<template>
  <!--
    Servi (team decision, Nov 2026): CY's Book a Pro design (Figma 2740:22847), on real data.
    Every pro and package is a published service; "Send booking request" sends the pro a hiring
    request (the same one "Hire Service" sends). Live time slots and paying at booking have no
    API yet, so the page asks for a preferred time instead and says payment follows acceptance.
    Where previews are on, it has the design's slots and payment instead, and makes a sample booking.
  -->
  <div class="bg-noun-bg pb-12 lg:pb-24">
    <!-- Trust strip -->
    <section class="px-4 pb-6 pt-6 sm:px-8 lg:px-16 lg:pt-8">
      <div
        class="mx-auto flex max-w-[1152px] flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[8px] bg-[#F4F3F0] px-4 py-3"
      >
        <p class="flex flex-wrap items-center gap-x-2">
          <span class="h-2 w-2 shrink-0 rounded-[12px] bg-noun-cta" aria-hidden="true" />
          <span class="font-syne text-[12px] font-bold uppercase leading-[14px] tracking-[0.6px] text-[#002323]">
            Servi
          </span>
          <span class="font-hanken text-[15px] leading-[23px] text-[#404848]">· Book a verified pro's service</span>
        </p>
        <ul class="flex flex-wrap items-center gap-x-6 gap-y-1">
          <li v-for="item in trust" :key="item.label" class="flex items-center gap-1">
            <component
              :is="item.icon"
              :color="item.accent ? 'url(#noun-cta-gradient)' : undefined"
              :class="['h-[14px] w-[14px] shrink-0', !item.accent && 'text-[#002323]']"
              :stroke-width="2.5"
              aria-hidden="true"
            />
            <span class="font-hanken text-[15px] leading-[23px] text-[#404848]">{{ item.label }}</span>
          </li>
        </ul>
      </div>
    </section>

    <!-- Editorial hero + search -->
    <section class="px-4 py-8 sm:px-8 lg:px-16">
      <div class="mx-auto max-w-[1152px]">
        <div class="flex max-w-[896px] flex-col gap-4">
          <span class="inline-flex items-center gap-2 self-start rounded-[12px] bg-noun-accent/10 px-3 py-1">
            <Zap color="url(#noun-cta-gradient)" class="h-[13px] w-[13px] shrink-0" :stroke-width="2.5" aria-hidden="true" />
            <span class="bg-noun-cta bg-clip-text font-syne text-[12px] font-bold uppercase leading-[14px] tracking-[1.2px] text-transparent">
              Servi by Noun
            </span>
          </span>

          <h1
            class="bg-noun-cta bg-clip-text font-syne text-[36px] font-bold leading-[42px] tracking-[-0.9px] text-transparent sm:text-[48px] sm:leading-[54px] sm:tracking-[-1.2px] lg:text-[68px] lg:leading-[74px] lg:tracking-[-1.7px]"
          >
            <span class="text-noun-teal">Book Verified Pros. </span>
            <br class="hidden lg:inline" />
            <span class="text-noun-teal">Pay Upfront.</span> Skip Every
            <br class="hidden lg:inline" />Queue.
          </h1>

          <p class="max-w-[672px] font-hanken text-[16px] leading-[26px] tracking-[-0.09px] text-[#404848] sm:text-[18px] sm:leading-[29px]">
            Book a service from a verified pro, at the time that suits you. Your payment is held in
            Noun escrow and only released when the work is done.
          </p>

          <div class="pt-4">
            <form
              class="flex flex-col gap-2 rounded-[8px] bg-white p-2 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-2px_rgba(0,0,0,0.1)] md:flex-row md:items-center"
              role="search"
              aria-label="Find a service"
              @submit.prevent="applySearch"
            >
              <label for="servi-search-service" :class="fieldClass">
                <Search class="h-[17px] w-[17px] shrink-0 text-noun-teal" :stroke-width="2.25" aria-hidden="true" />
                <span class="flex min-w-0 flex-1 flex-col">
                  <span :class="fieldLabelClass">Service or Pro</span>
                  <input
                    id="servi-search-service"
                    v-model="searchService"
                    type="search"
                    placeholder="e.g. photography, logo design"
                    :class="fieldValueClass"
                    data-test="servi-search"
                  />
                </span>
              </label>
              <label for="servi-search-area" :class="fieldClass">
                <MapPin class="h-[17px] w-[15px] shrink-0 text-noun-teal" :stroke-width="2.25" aria-hidden="true" />
                <span class="flex min-w-0 flex-1 flex-col">
                  <span :class="fieldLabelClass">City or Area</span>
                  <input id="servi-search-area" v-model="searchArea" type="text" placeholder="Anywhere" :class="fieldValueClass" />
                </span>
              </label>
              <button
                type="submit"
                class="flex h-[42px] shrink-0 items-center justify-center gap-2 rounded-[4px] bg-noun-teal px-6 font-hanken text-[14px] font-semibold leading-[18px] tracking-[0.14px] text-white transition-colors hover:bg-[#004848]"
              >
                <Search class="h-[14px] w-[14px] shrink-0" :stroke-width="2.75" aria-hidden="true" />
                Find a Pro
              </button>
            </form>
          </div>

          <dl class="grid max-w-[576px] grid-cols-3 gap-4 pt-4">
            <div v-for="stat in heroStats" :key="stat.label" class="flex flex-col">
              <dt class="order-2 font-hanken text-[13px] leading-[19px] tracking-[0.06px] text-[#404848]">{{ stat.label }}</dt>
              <dd class="order-1 font-syne text-[20px] font-bold leading-[26px] tracking-[-0.2px]">
                <span :class="stat.accent ? 'bg-noun-cta bg-clip-text text-transparent' : 'text-noun-teal'">{{ stat.value }}</span>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>

    <!-- Category pills: the skills on the services listed -->
    <section v-if="categories.length > 1" class="py-4 pl-4 sm:pl-8 lg:px-16">
      <div class="mx-auto max-w-[1152px]">
        <div class="overflow-x-auto pr-4 [scrollbar-width:none] sm:pr-8 lg:-mr-16 lg:pr-16 [&::-webkit-scrollbar]:hidden">
          <div class="flex w-max gap-2" role="group" aria-label="Filter services by skill">
            <button
              v-for="pill in categories"
              :key="pill"
              type="button"
              class="flex shrink-0 items-center gap-1 rounded-[12px] px-4 py-2 font-hanken text-[11px] font-bold uppercase leading-[14px] tracking-[0.55px] transition-colors"
              :class="activeCategory === pill ? 'bg-[#002323] text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]' : 'bg-noun-divider text-noun-ink-soft hover:bg-noun-border'"
              :aria-pressed="activeCategory === pill"
              aria-controls="bookable-pros"
              @click="activeCategory = pill"
            >
              <LayoutGrid v-if="pill === ALL" class="h-3 w-3 shrink-0" :stroke-width="2.5" aria-hidden="true" />
              {{ pill }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Booking engine -->
    <section id="book-slot" class="scroll-mt-20 px-4 py-8 sm:px-8 lg:px-16">
      <div class="mx-auto max-w-[1152px]">
        <div v-if="feed.status.value === 'loading'" class="h-[420px] animate-pulse rounded-[8px] bg-white" role="status">
          <span class="sr-only">Loading services…</span>
        </div>
        <div
          v-else-if="feed.status.value === 'error'"
          role="alert"
          class="flex flex-col items-center gap-3 rounded-[8px] bg-white px-6 py-12 text-center"
        >
          <p class="font-syne text-[20px] font-bold text-noun-teal">We couldn't load services right now</p>
          <p class="font-hanken text-[15px] text-[#404848]">Check your connection and try again.</p>
          <button type="button" class="rounded-[4px] bg-noun-teal px-6 py-3 font-hanken text-[14px] font-bold text-white" @click="feed.reload">
            Try again
          </button>
          <RouterLink v-if="sampleMode" :to="{ name: 'service-booking.pass', params: { id: DEMO_BOOKING_ID } }" class="font-hanken text-[14px] font-bold text-noun-teal underline">
            See a sample booking instead
          </RouterLink>
        </div>
        <p
          v-else-if="!selected && shown.length"
          class="rounded-[8px] bg-white px-6 py-8 text-center font-hanken text-[15px] leading-[23px] text-[#404848] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
          data-test="servi-pick-prompt"
        >
          Pick a pro below to see their open times and book.
          <a href="#bookable-pros" class="font-bold text-noun-teal underline-offset-2 hover:underline">See pros</a>
        </p>
        <div v-else-if="!selected" class="flex flex-col items-center gap-3 rounded-[8px] bg-white px-6 py-12 text-center" data-test="servi-empty">
          <p class="font-syne text-[20px] font-bold text-noun-teal">
            {{ keyword || area ? "No services match your search" : "No services listed yet" }}
          </p>
          <p class="font-hanken text-[15px] text-[#404848]">Try another word or area, or list a service of your own.</p>
          <div class="flex flex-wrap justify-center gap-2">
            <button v-if="keyword || area" type="button" class="rounded-[4px] bg-noun-subtle px-5 py-3 font-hanken text-[14px] font-bold text-noun-teal" @click="clearSearch">
              Clear search
            </button>
            <RouterLink :to="{ name: 'services.new' }" class="rounded-[4px] bg-noun-teal px-5 py-3 font-hanken text-[14px] font-bold text-white">
              Post a Service
            </RouterLink>
          </div>
        </div>

        <BackendNotice
          v-if="sampleMode && showBooking"
          class="mb-6"
          title="Booking and paying here are a sample"
          body="The pros and prices are real, but the server can’t take bookings yet. The times come from sample hours, no money moves, and the pro isn’t told. The booking stays in this browser so you can follow it through on both sides."
        >
          <RouterLink :to="{ name: 'services.availability' }" class="underline">Change the sample hours</RouterLink>
        </BackendNotice>

        <div v-if="selected && showBooking" class="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_363px] xl:gap-8" data-test="servi-booking">
          <div class="flex flex-col gap-8 rounded-[8px] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.05)] sm:p-8">
            <!-- Pro lockup -->
            <div class="flex flex-col gap-4 rounded-[8px] bg-[#F4F3F0]/50 px-4 pb-6 pt-4 md:flex-row md:items-center md:justify-between">
              <div class="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div class="relative h-24 w-24 shrink-0 overflow-hidden rounded-[8px] bg-noun-subtle shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                  <img
                    v-if="selected.thumbnail || owner?.avatar"
                    :src="selected.thumbnail || owner?.avatar"
                    :alt="selected.title"
                    class="h-full w-full object-cover"
                  />
                  <span v-if="owner?.isVerified" class="absolute bottom-0 right-0 flex rounded-[4px_0_0_0] bg-noun-teal px-1 pb-[11px] pt-[6px]" title="Noun team" aria-label="Noun team" role="img">
                    <BadgeCheck class="h-[13px] w-[13px] text-white" :stroke-width="2.5" aria-hidden="true" />
                  </span>
                </div>
                <div class="flex min-w-0 flex-col">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded-[2px] bg-[#BAECEB] px-2 py-[2px] font-syne text-[12px] font-bold uppercase leading-[14px] tracking-[0.72px] text-[#002020] wrap-anywhere">
                      {{ selected.skills?.[0]?.name || "Service" }}
                    </span>
                    <!-- An approved buyer or host verification, not the staff tick (Festus, 29 Nov 2026). -->
                    <span
                      v-if="owner?.identity_verified"
                      class="rounded-[2px] bg-noun-divider px-2 py-[2px] font-hanken text-[11px] font-bold leading-[14px] tracking-[0.88px] text-[#404848]"
                    >
                      Verified Pro
                    </span>
                  </div>
                  <h2 class="pt-1 font-syne text-[28px] font-bold leading-[34px] tracking-[-0.42px] text-noun-teal" data-test="servi-pro-name">
                    {{ owner?.display_name }}
                    <IdVerifiedBadge v-if="owner?.identity_verified" compact icon-class="h-5 w-5" />
                  </h2>
                  <p class="flex items-center gap-1">
                    <Store color="url(#noun-cta-gradient)" class="h-[13px] w-[13px] shrink-0" :stroke-width="2.5" aria-hidden="true" />
                    <span class="font-hanken text-[13px] leading-[19px] tracking-[0.06px] text-[#404848] wrap-anywhere">
                      {{ selected.title }}<template v-if="ownerLocation"> · {{ ownerLocation }}</template>
                    </span>
                  </p>
                  <p class="flex flex-wrap items-center gap-x-3 pt-1">
                    <span class="font-hanken text-[15px] font-bold leading-[23px] text-noun-teal">
                      {{ ratingLabel }}
                    </span>
                    <span class="font-hanken text-[15px] leading-[23px] text-[#404848]">
                      · {{ owner?.rating?.reviews_count ?? 0 }} review{{ owner?.rating?.reviews_count === 1 ? "" : "s" }}
                    </span>
                  </p>
                </div>
              </div>
              <RouterLink
                :to="serviceRoute(selected)"
                class="shrink-0 self-start rounded-[4px] bg-white px-4 py-2 font-hanken text-[13px] font-bold text-noun-teal shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-noun-subtle md:self-center"
              >
                See full service
              </RouterLink>
            </div>

            <!-- Step 1: package -->
            <div class="flex min-w-0 flex-col gap-3" role="group" aria-labelledby="book-step-package">
              <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <h3 id="book-step-package" :class="stepTitleClass">1. Choose how to book</h3>
                <span class="font-hanken text-[11px] font-bold uppercase leading-[14px] tracking-[0.88px] text-[#404848]">Prices set by the pro</span>
              </div>
              <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
                <button
                  v-for="(pkg, i) in packages"
                  :key="pkg.key"
                  type="button"
                  class="relative flex flex-col justify-between rounded-[8px] bg-[#F4F3F0] p-4 text-left transition-[background-color,box-shadow]"
                  :class="selectedPackage === i ? 'shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-2 ring-noun-teal' : 'hover:bg-noun-subtle'"
                  :aria-pressed="selectedPackage === i"
                  @click="selectedPackage = i"
                >
                  <span class="flex flex-col">
                    <span
                      class="w-fit pr-6 font-syne text-[12px] font-bold uppercase leading-[14px] tracking-[0.72px]"
                      :class="i === 0 ? 'bg-noun-cta bg-clip-text text-transparent' : 'text-[#404848]'"
                    >
                      {{ pkg.label }}
                    </span>
                    <span class="pt-1 font-syne text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-noun-teal">{{ pkg.title }}</span>
                    <span class="pt-2 font-hanken text-[13px] leading-[19px] tracking-[0.06px] text-[#404848]">{{ pkg.description }}</span>
                  </span>
                  <span class="flex items-baseline justify-between gap-2 pt-6">
                    <span class="font-syne text-[28px] font-bold leading-[34px] tracking-[-0.42px] text-noun-teal">{{ formatNaira(pkg.price) }}</span>
                    <span class="shrink-0 font-hanken text-[11px] font-bold leading-[14px] tracking-[0.88px] text-[#404848]">{{ pkg.unit }}</span>
                  </span>
                </button>
              </div>
            </div>

            <!-- Step 2: when -->
            <div class="flex min-w-0 flex-col gap-3 pt-3" role="group" aria-labelledby="book-step-time">
              <div class="flex flex-col gap-[0.5px]">
                <h3 id="book-step-time" :class="stepTitleClass">2. When do you need it?</h3>
                <p class="font-hanken text-[13px] leading-[19px] tracking-[0.06px] text-[#404848]">
                  {{ bookable ? "Pick an open time. The pro confirms it when they accept." : "The pro confirms the time when they accept your request." }}
                </p>
              </div>
              <SlotPicker v-if="bookable" v-model="slot" :days="slotDays" :loading="slotsLoading" :error="slotsError" @retry="loadSlots" />
              <!-- QA, 1 Dec 2026: the sample times read as the pro's own. They're one sample week for every pro. -->
              <p
                v-if="sampleMode"
                class="flex items-start gap-2 rounded-[4px] bg-[#FFF4E5] px-3 py-2 font-hanken text-[13px] leading-[19px] text-[#7A4B00]"
                data-test="servi-sample-hours"
              >
                <Info class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Sample hours, not {{ owner?.first_name || owner?.display_name || "this pro" }}’s real times. Every pro shows the same sample week
                  until pros’ hours are saved on the server.<template v-if="sampleLength"> Times are spaced for this service’s {{ sampleLength }}.</template>
                </span>
              </p>
              <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label class="flex flex-col gap-1">
                  <span :class="fieldLabelClass">Date</span>
                  <input v-model="preferredDate" type="date" :min="today" class="rounded-[4px] border-0 bg-[#F4F3F0] px-3 py-2 font-hanken text-[14px] font-semibold text-noun-ink-soft focus:ring-2 focus:ring-noun-teal" data-test="servi-date" />
                </label>
                <label class="flex flex-col gap-1">
                  <span :class="fieldLabelClass">Time</span>
                  <input v-model="preferredTime" type="time" class="rounded-[4px] border-0 bg-[#F4F3F0] px-3 py-2 font-hanken text-[14px] font-semibold text-noun-ink-soft focus:ring-2 focus:ring-noun-teal" data-test="servi-time" />
                </label>
              </div>
            </div>

            <!-- How it works -->
            <div class="flex flex-col gap-3 rounded-[8px] bg-[#F4F3F0] p-4">
              <p class="w-fit bg-noun-cta bg-clip-text font-syne text-[12px] font-bold uppercase leading-[14px] tracking-[0.6px] text-transparent">The Noun Guarantee</p>
              <h3 :class="stepTitleClass">How booking on Servi works</h3>
              <ol class="grid grid-cols-1 gap-4 pt-2 md:grid-cols-3">
                <li v-for="(point, i) in guarantees" :key="point.title" class="flex flex-col gap-1">
                  <span class="flex items-center gap-1">
                    <span class="bg-noun-cta bg-clip-text font-syne text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-transparent" aria-hidden="true">0{{ i + 1 }}</span>
                    <component :is="point.icon" color="url(#noun-cta-gradient)" class="h-[15px] w-[15px] shrink-0" :stroke-width="2.5" aria-hidden="true" />
                  </span>
                  <span class="font-hanken text-[14px] font-bold leading-[18px] tracking-[0.14px] text-noun-ink-soft">{{ point.title }}</span>
                  <span class="font-hanken text-[13px] leading-[19px] tracking-[0.06px] text-[#404848]">{{ point.body }}</span>
                </li>
              </ol>
            </div>
          </div>

          <!-- Booking pass -->
          <aside class="flex flex-col gap-4 xl:sticky xl:top-24" aria-label="Booking summary">
            <div class="flex flex-col gap-4 rounded-[8px] bg-white p-6 shadow-[0_10px_15px_-3px_rgba(0,0,0,0.1),0_4px_6px_-4px_rgba(0,0,0,0.1)]">
              <div class="flex items-center justify-between gap-4 pb-3">
                <div class="flex flex-col">
                  <span class="w-fit bg-noun-cta bg-clip-text font-syne text-[12px] font-bold uppercase leading-[14px] tracking-[0.72px] text-transparent">Live Summary</span>
                  <h3 :class="stepTitleClass">{{ bookable ? "Your Booking" : "Your Booking Request" }}</h3>
                </div>
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-noun-subtle">
                  <ReceiptText class="h-[17px] w-[17px] text-noun-teal" :stroke-width="2.25" aria-hidden="true" />
                </span>
              </div>

              <dl class="flex flex-col gap-2 rounded-[4px] bg-[#F4F3F0] p-3" aria-live="polite">
                <div class="flex items-center justify-between gap-3">
                  <dt :class="passLabelClass">Pro</dt>
                  <dd :class="[passValueClass, 'min-w-0 truncate']">{{ owner?.display_name }}</dd>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <dt :class="passLabelClass">Service</dt>
                  <dd :class="[passValueClass, 'min-w-0 truncate']" :title="selected.title">{{ selected.title }}</dd>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <dt :class="passLabelClass">Date &amp; Time</dt>
                  <dd :class="[passValueClass, whenLabel ? 'bg-noun-cta bg-clip-text text-transparent' : 'font-normal text-[#707978]']" data-test="servi-when">
                    {{ whenLabel || (bookable ? "Pick a time" : "Pick a date") }}
                  </dd>
                </div>
                <div v-if="ownerLocation" class="flex items-center justify-between gap-3">
                  <dt :class="passLabelClass">Location</dt>
                  <dd class="text-right font-hanken text-[13px] leading-[19px] tracking-[0.06px] text-noun-ink-soft wrap-anywhere">{{ ownerLocation }}</dd>
                </div>
              </dl>

              <label class="flex flex-col gap-1">
                <span :class="fieldLabelClass">Anything the pro should know?</span>
                <textarea
                  v-model="note"
                  rows="3"
                  maxlength="1000"
                  placeholder="Where, what you need, anything to prepare"
                  class="rounded-[4px] border-0 bg-[#F4F3F0] px-3 py-2 font-hanken text-[14px] text-noun-ink-soft focus:ring-2 focus:ring-noun-teal"
                  data-test="servi-note"
                />
              </label>

              <dl class="flex flex-col gap-2 pt-2">
                <div class="flex items-center justify-between gap-3">
                  <dt :class="passLabelClass">Service Rate</dt>
                  <dd :class="passAmountClass">{{ activePackage ? `${formatNaira(activePackage.price)} ${activePackage.unit}` : "N/A" }}</dd>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <dt :class="[passLabelClass, 'flex items-center gap-1']">
                    Escrow Protection
                    <BadgeCheck color="url(#noun-cta-gradient)" class="h-[13px] w-[13px] shrink-0" :stroke-width="2.5" aria-hidden="true" />
                  </dt>
                  <dd :class="[passAmountClass, 'bg-noun-cta bg-clip-text text-transparent']">Included</dd>
                </div>
                <div class="mt-2 flex items-center justify-between gap-3 rounded-[4px] bg-[#F4F3F0] p-3">
                  <dt :class="stepTitleClass">{{ bookable ? "Total due" : "From" }}</dt>
                  <dd class="font-syne text-[28px] font-bold leading-[34px] tracking-[-0.42px] text-noun-teal" aria-live="polite">
                    {{ activePackage ? formatNaira(activePackage.price) : "N/A" }}
                  </dd>
                </div>
              </dl>

              <template v-if="bookable">
                <fieldset class="flex min-w-0 flex-col gap-2">
                  <legend :class="[fieldLabelClass, 'mb-2']">Pay with</legend>
                  <div class="grid grid-cols-3 gap-1">
                    <label
                      v-for="option in payMethods"
                      :key="option.value"
                      class="flex cursor-pointer flex-col items-center gap-1 rounded-[4px] px-1 py-3 text-center font-hanken text-[12px] focus-within:ring-2 focus-within:ring-noun-orange"
                      :class="payMethod === option.value ? 'bg-noun-teal text-white' : 'bg-[#F4F3F0] text-noun-ink-soft hover:bg-noun-subtle'"
                    >
                      <input v-model="payMethod" type="radio" name="servi-payment" :value="option.value" class="sr-only" />
                      <component :is="option.icon" class="h-4 w-4" aria-hidden="true" /> {{ option.label }}
                    </label>
                  </div>
                </fieldset>
                <div v-if="transferShown" class="rounded-[4px] bg-[#F4F3F0] p-3 font-hanken text-[13px] text-noun-ink-soft" data-test="servi-transfer">
                  Transfer exactly <b>{{ formatNaira(activePackage?.price ?? 0) }}</b> to<br />
                  <b>Sample only · Sample Bank · 0000000000</b>
                </div>
                <button
                  type="button"
                  class="flex items-center justify-center gap-2 rounded-[4px] bg-noun-cta px-2 py-4 text-center font-hanken text-[14px] font-bold leading-[18px] tracking-[0.14px] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  :disabled="isOwnService || !activePackage || paying"
                  data-test="servi-pay"
                  @click="bookAndPay"
                >
                  <Loader2 v-if="paying" class="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                  <Lock v-else class="h-4 w-4 shrink-0" aria-hidden="true" /> {{ payLabel }}
                </button>
                <p v-if="formError" role="alert" class="text-center font-hanken text-[13px] text-noun-accent" data-test="servi-error">{{ formError }}</p>
                <p class="text-center font-hanken text-[11px] leading-[18px] text-[#404848]">
                  {{
                    sampleMode
                      ? "Sample payment. Held in Noun escrow until the work is done."
                      : "Held in Noun escrow until you approve the work. If the pro can’t take it, you get it all back."
                  }}
                </p>
                <button
                  v-if="sampleMode"
                  type="button"
                  class="font-hanken text-[13px] font-semibold text-noun-teal underline disabled:opacity-60"
                  :disabled="sending || isOwnService"
                  data-test="servi-send"
                  @click="sendRequest"
                >
                  {{ sending ? "Sending request…" : "Send the pro a real request in Messages instead" }}
                </button>
              </template>

              <button
                v-if="!bookable"
                type="button"
                class="flex items-center justify-center gap-2 rounded-[4px] bg-noun-cta px-2 py-4 text-center font-hanken text-[14px] font-bold leading-[18px] tracking-[0.14px] text-white shadow-[0_4px_6px_-1px_rgba(0,0,0,0.1),0_2px_4px_-2px_rgba(0,0,0,0.1)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="sending || isOwnService"
                data-test="servi-send"
                @click="sendRequest"
              >
                <Zap class="h-[17px] w-[13px] shrink-0" :stroke-width="2.5" aria-hidden="true" />
                <span>{{ sending ? "Sending request…" : isOwnService ? "This is your own service" : "Send booking request" }}</span>
              </button>
              <p v-if="!bookable && formError" role="alert" class="text-center font-hanken text-[13px] text-noun-accent">{{ formError }}</p>

              <p v-if="!bookable" class="flex items-center justify-center gap-2">
                <ShieldCheck class="h-[12px] w-[12px] shrink-0 text-noun-teal" :stroke-width="2.5" aria-hidden="true" />
                <span class="max-w-[260px] text-center font-hanken text-[11px] leading-[18px] text-[#404848]">
                  No payment yet. Once the pro accepts, you pay into Noun escrow and it's released when the work is done.
                </span>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>

    <!-- More bookable pros -->
    <section class="bg-[#F4F3F0] px-4 py-12 sm:px-8 lg:px-16 lg:py-[72px]">
      <div class="mx-auto flex max-w-[1152px] flex-col gap-8">
        <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div class="flex flex-col pt-[5px]">
            <p class="w-fit bg-noun-cta bg-clip-text font-syne text-[12px] font-bold uppercase leading-[14px] tracking-[0.72px] text-transparent">On Servi</p>
            <h2 class="pt-2 font-syne text-[30px] font-bold leading-[38px] tracking-[-0.6px] text-noun-teal sm:text-[40px] sm:leading-[48px] sm:tracking-[-0.8px]">
              {{ selected ? "Book More Pros" : "Book a Pro" }}
            </h2>
            <p class="font-hanken text-[15px] leading-[23px] text-[#404848]">{{ countLabel }}</p>
          </div>
          <RouterLink
            :to="{ name: 'services.new' }"
            class="shrink-0 self-start rounded-[4px] bg-white px-4 py-3 font-hanken text-[14px] font-bold leading-[18px] tracking-[0.14px] text-noun-teal shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-colors hover:bg-noun-subtle lg:self-auto"
          >
            Offer a Service
          </RouterLink>
        </div>

        <div id="bookable-pros" aria-live="polite">
          <div v-if="others.length" class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8" data-test="servi-grid">
            <BookableProCard v-for="card in others" :key="card.key" v-bind="card.props" @book="choose(card.service)" />
          </div>
          <p
            v-else-if="feed.status.value === 'ready'"
            class="rounded-[8px] bg-white px-6 py-10 text-center font-hanken text-[15px] leading-[23px] text-[#404848] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
          >
            {{ activeCategory === ALL ? "No other services here yet." : `No other ${activeCategory.toLowerCase()} services yet.` }}
            <button v-if="activeCategory !== ALL" type="button" class="font-bold text-noun-teal underline-offset-2 hover:underline" @click="activeCategory = ALL">
              Show all services
            </button>
          </p>
          <div class="mt-8 flex flex-col items-center gap-2">
            <button
              v-if="feed.hasMore.value"
              type="button"
              class="rounded-[4px] bg-white px-8 py-3 font-hanken text-[14px] font-bold text-[#002323] shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-noun-subtle disabled:opacity-60"
              :disabled="feed.loadingMore.value"
              @click="feed.loadMore"
            >
              {{ feed.loadingMore.value ? "Loading more services…" : "Show more services" }}
            </button>
            <p v-if="feed.loadMoreFailed.value" role="alert" class="font-hanken text-[13px] text-noun-accent">
              We couldn't load more services. Please try again.
            </p>
          </div>
        </div>
      </div>
    </section>

    <SuccessModal
      v-if="sent"
      :open="!!sent"
      type="congrats"
      :title="`Request sent to ${sent.name}`"
      sub-text="They'll reply in Messages. Once they accept, you'll pay into Noun escrow to confirm the booking."
      :button="{ text: 'Open Messages', action: openMessages }"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch, type Component } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useHead } from "@unhead/vue";
import axios, { AxiosError } from "axios";
import { toast } from "vue3-toastify";
import {
  BadgeCheck,
  CalendarCheck,
  CreditCard,
  Landmark,
  Info,
  LayoutGrid,
  Loader2,
  Lock,
  MapPin,
  MessageSquare,
  ReceiptText,
  Search,
  ShieldCheck,
  Store,
  Wallet,
  Zap,
} from "lucide-vue-next";
import { displayServiceDuration } from "../../utils/serviceDuration";
import IdVerifiedBadge from "../../components/badges/IdVerifiedBadge.vue";
import BookableProCard from "../../components/noun/booking/BookableProCard.vue";
import SlotPicker from "../../components/noun/booking/SlotPicker.vue";
import BackendNotice from "../../components/noun/states/BackendNotice.vue";
import SuccessModal from "../../components/SuccessModal.vue";
import { FEATURE_PREVIEWS } from "../../config/previews";
import {
  bookingsKnownMissing,
  createSampleBooking,
  noteBookingsMissing,
  sampleBookings,
  sampleSlotDays,
  savedSampleAvailability,
  serviceMinutes,
} from "../../services/sampleBookings";
import { isoDate, sampleAvailability } from "../../services/serviceAvailability";
import {
  confirmBookingPayment,
  createBooking,
  DEMO_BOOKING_ID,
  getOpenSlots,
  type PaymentMethod,
  type SlotDay,
} from "../../services/serviceBookings";
import { openAlatPayWidget } from "../../utils/alatpay";
import { routeState } from "../../utils/missingRoute";
import { useNounFeed } from "../../composables/useNounFeed";
import { fetchServices } from "../../services/noun/publicApi";
import { formatNaira, formatRating, plainText, serviceRoute, NA } from "../../services/noun/cards";
import { useAuthStore } from "../../stores/auth";
import { goToChatApp } from "../../utils/common";
import type { Service } from "../../utils/types";

const stepTitleClass = "font-syne text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-noun-teal";
const fieldClass = "flex min-w-0 flex-1 cursor-text items-center gap-2 rounded-[4px] bg-[#F4F3F0] px-3 py-2";
const fieldLabelClass = "font-hanken text-[11px] font-bold uppercase leading-[14px] tracking-[0.88px] text-[#404848]";
const fieldValueClass =
  "block h-[18px] w-full truncate border-0 bg-transparent p-0 font-hanken text-[14px] font-semibold leading-[18px] tracking-[0.14px] text-noun-ink-soft placeholder:font-normal placeholder:text-[#707978] focus:outline-none focus:ring-0";
const passLabelClass = "shrink-0 font-hanken text-[13px] leading-[19px] tracking-[0.06px] text-[#404848]";
const passValueClass = "text-right font-hanken text-[14px] font-bold leading-[18px] tracking-[0.14px] text-noun-ink-soft";
const passAmountClass = "text-right font-hanken text-[13px] font-bold leading-[19px] tracking-[0.06px] text-noun-ink-soft";

type IconItem = { label: string; icon: Component; accent?: boolean };
const trust: ReadonlyArray<IconItem> = [
  { label: "Escrow Protection", icon: ShieldCheck },
  { label: "Verified Pros", icon: BadgeCheck, accent: true },
  { label: "Pay in Naira", icon: Wallet },
];
const heroStats = [
  { value: "Verified", label: "Pros" },
  { value: "Escrow", label: "Protection", accent: true },
  { value: "Naira", label: "Pay in ₦" },
];
const guarantees = computed(() =>
  bookable.value
    ? [
        {
          icon: CalendarCheck,
          title: "Pick an open time",
          // Only the server's times are the pro's own; the sample's are one week for every pro (QA, 2 Dec 2026).
          body: sampleMode.value
            ? "Pick a time from the sample hours. The pro has a set time to accept, or you're refunded."
            : "You see the pro's real open times. They have a set time to accept, or you're refunded.",
        },
        { icon: Lock, title: "Pay into escrow", body: "You pay when you book. The money is held by Noun, not the pro, until the work is done." },
        { icon: ShieldCheck, title: "Released when you approve", body: "The pro is paid only after you approve the work. If something goes wrong, report it." },
      ]
    : [
        { icon: MessageSquare, title: "Request the time you want", body: "Your request goes straight to the pro, with the date, time and details you give." },
        { icon: Lock, title: "Pay into escrow", body: "Once the pro accepts, you pay into Noun escrow. The pro sees it's secured before they start." },
        { icon: CalendarCheck, title: "Released when it's done", body: "The money is released to the pro only after the work is done." },
      ],
);

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

// --- Search: ?q= words (sent to the API) and ?area= (narrowed here) -------------------
const keyword = computed(() => (typeof route.query.q === "string" ? route.query.q.trim() : ""));
const area = computed(() => (typeof route.query.area === "string" ? route.query.area.trim() : ""));
const searchService = ref(keyword.value);
const searchArea = ref(area.value);
watch(keyword, (v) => (searchService.value = v));
watch(area, (v) => (searchArea.value = v));

function applySearch() {
  router.push({
    query: { q: searchService.value.trim() || undefined, area: searchArea.value.trim() || undefined },
    hash: "#book-slot",
  });
}
function clearSearch() {
  router.push({ query: {} });
}

const feed = useNounFeed(
  (signal, page) => fetchServices({ keyword: keyword.value || undefined, page, perPage: 12, signal }),
  [keyword],
);

const locationOf = (s: Service) => String((s.owner as { location?: string } | undefined)?.location ?? "").trim();

// A pro's own services aren't offered back to them: they can't book themselves (QA, 28 Nov).
const isMine = (s: Service) => authStore.loggedIn && s.owner?.id === authStore.user?.id;
const inArea = computed(() =>
  feed.items.value.filter((s) => !isMine(s) && (!area.value || locationOf(s).toLowerCase().includes(area.value.toLowerCase()))),
);

// --- Category pills: the skills on what's listed ----------------------------------------
const ALL = "All Services";
const categories = computed(() => {
  const names = new Set<string>();
  for (const s of inArea.value) for (const skill of s.skills ?? []) if (skill?.name) names.add(skill.name);
  return [ALL, ...[...names].slice(0, 8)];
});
const activeCategory = ref(ALL);
watch(categories, (list) => {
  if (!list.includes(activeCategory.value)) activeCategory.value = ALL;
});
const shown = computed(() =>
  activeCategory.value === ALL ? inArea.value : inArea.value.filter((s) => s.skills?.some((k) => k.name === activeCategory.value)),
);

// --- The service being booked: ?service=<id>. Nobody is picked until the visitor chooses a pro (QA, 28 Nov): in the design,
// the booking panel is what follows a search and a choice, not the first thing Servi shows. ---------------
const selected = computed<Service | null>(() => {
  const wanted = String(route.query.service ?? "");
  return wanted ? shown.value.find((s) => String(s.id) === wanted) ?? null : null;
});
const showBooking = computed(() => feed.status.value === "ready" && selected.value !== null);
const owner = computed(() => selected.value?.owner);
const ownerLocation = computed(() => (selected.value ? locationOf(selected.value) : ""));
const ratingLabel = computed(() => {
  const r = formatRating(owner.value?.rating?.rate);
  return r === NA ? "New on Noun" : `★ ${r}`;
});
const isOwnService = computed(() => !!owner.value && owner.value.id === authStore.user?.id);

function choose(s: Service) {
  router.replace({ query: { ...route.query, service: String(s.id) }, hash: "#book-slot" });
  document.getElementById("book-slot")?.scrollIntoView({ behavior: "smooth" });
}

type Package = { key: string; label: string; title: string; description: string; price: number; unit: string };
const packages = computed<Package[]>(() => {
  const s = selected.value;
  if (!s) return [];
  const list: Package[] = [];
  // A service is offered the way its creative priced it: a fixed price, or by the hour. "By the hour" used to be
  // offered on every service at a rate worked out from its fixed price.
  if (s.type === "hourly") {
    const rate = Number(s.hourly_rate) || Number(s.price);
    if (rate > 0) {
      list.push({
        key: "hourly",
        label: "By the hour",
        title: "Book by the hour",
        description: "Pay for the hours you need. Tell the pro how long in your request.",
        price: rate,
        unit: "/ hour",
      });
    }
  } else if (Number(s.price) > 0) {
    list.push({
      key: "fixed",
      label: "Fixed price",
      title: s.title,
      description: plainText(s.description, 110),
      price: Number(s.price),
      unit: s.duration ? `· ${displayServiceDuration(s.duration)}` : "",
    });
  }
  return list;
});
const selectedPackage = ref(0);
watch(selected, () => (selectedPackage.value = 0));
const activePackage = computed(() => packages.value[selectedPackage.value] ?? packages.value[0]);

// --- Book and pay ------------------------------------------------------------------------------------------------
// live: the API has bookings (POST /service-bookings and the rest), so the slots, payment and booking are real.
// sample: the test site before then. The same screens, on sample hours and a pretend payment kept in this browser.
// request: neither (production without the API): the old chat request to the pro.
const mode = ref<"live" | "sample" | "request">(FEATURE_PREVIEWS ? "sample" : "request");
const sampleMode = computed(() => mode.value === "sample");
const bookable = computed(() => mode.value !== "request");
onMounted(async () => {
  if (bookingsKnownMissing()) return;
  const state = await routeState("/service-bookings/0");
  if (state === "missing") noteBookingsMissing();
  mode.value = state === "there" ? "live" : FEATURE_PREVIEWS ? "sample" : "request";
});

const sampleHours = savedSampleAvailability() ?? sampleAvailability();
const slot = ref("");
const payMethod = ref<PaymentMethod>("transfer");
const transferShown = ref(false);
const paying = ref(false);

// The open times: the server's, or the sample hours less what's been booked in this browser.
const slotDays = ref<SlotDay[]>([]);
const slotsLoading = ref(false);
const slotsError = ref("");
async function loadSlots() {
  const s = selected.value;
  slotsError.value = "";
  if (!s || !bookable.value) return (slotDays.value = []);
  if (sampleMode.value) return (slotDays.value = sampleSlotDays(sampleHours, takenSlots.value, 14, serviceMinutes(s.duration)));
  slotsLoading.value = true;
  const asked = s.id;
  try {
    const days = await getOpenSlots(s.id ?? "", isoDate(new Date()), 14);
    if (selected.value?.id === asked) slotDays.value = days;
  } catch {
    if (selected.value?.id === asked) slotsError.value = "We couldn’t load this pro’s open times.";
  } finally {
    if (selected.value?.id === asked) slotsLoading.value = false;
  }
}
const payMethods = [
  { value: "transfer" as const, label: "Bank transfer", icon: Landmark },
  { value: "card" as const, label: "Debit card", icon: CreditCard },
  { value: "wallet" as const, label: "Noun wallet", icon: Wallet },
];
/** Times already booked with this pro in this browser. */
const takenSlots = computed(() =>
  sampleBookings()
    .filter((item) => item.pro?.id === owner.value?.id && !["declined", "cancelled", "expired"].includes(item.status))
    .map((item) => ({ start_at: item.start_at, duration_minutes: item.duration_minutes })),
);
/** The service's own length, as the sample spaces its times: "3 hours". Empty when the service doesn't say. */
const sampleLength = computed(() => (selected.value && serviceMinutes(selected.value.duration) ? displayServiceDuration(selected.value.duration).toLowerCase() : ""));
watch([() => selected.value?.id, mode], loadSlots, { immediate: true });
const payLabel = computed(() => {
  if (isOwnService.value) return "This is your own service";
  if (paying.value) return "Booking your time…";
  const amount = formatNaira(activePackage.value?.price ?? 0);
  // A real transfer goes through ALATPay's window, which shows the account to pay into.
  if (payMethod.value === "transfer") return sampleMode.value ? (transferShown.value ? `I’ve sent ${amount}` : "Get account details") : `Pay ${amount} by transfer`;
  if (payMethod.value === "wallet") return `Pay ${amount} from my wallet`;
  return `Confirm and pay ${amount}`;
});
watch(payMethod, () => (transferShown.value = false));
watch(selected, (now, before) => {
  if (now?.id === before?.id) return;
  slot.value = "";
  transferShown.value = false;
  formError.value = "";
});

function bookAndPay() {
  formError.value = "";
  const s = selected.value;
  const pkg = activePackage.value;
  if (!s?.owner || !pkg) return;
  if (!authStore.loggedIn) {
    router.push({ name: "login", query: { return_url: route.fullPath } });
    return;
  }
  if (!slot.value) {
    formError.value = "Pick a time first.";
    return;
  }
  if (Date.parse(slot.value) <= Date.now()) {
    slot.value = "";
    formError.value = "That time has passed. Pick another.";
    return;
  }
  if (sampleMode.value) return bookSample(s, Number(pkg.price));
  bookLive(s);
}

const toPass = (id: string | number) => router.push({ name: "service-booking.pass", params: { id: String(id) } });

/** What went wrong with a booking, said on the page. A slot that was just taken is cleared and the times reloaded. */
function bookingFailed(error: unknown) {
  const status = error instanceof AxiosError ? error.response?.status : undefined;
  if (status === 401) {
    router.push({ name: "login", query: { return_url: route.fullPath } });
    return;
  }
  if (status === 409) {
    slot.value = "";
    loadSlots();
  }
  formError.value = (error instanceof AxiosError && error.response?.data?.message) || "We couldn’t book that time. Please try again.";
}

function bookSample(s: Service, amount: number) {
  if (payMethod.value === "transfer" && !transferShown.value) {
    transferShown.value = true;
    return;
  }
  const user = authStore.user;
  try {
    const booking = createSampleBooking({
      service: { id: s.id ?? undefined, title: s.title },
      pro: {
        id: s.owner!.id,
        name: s.owner!.display_name || "A pro on Noun",
        username: s.owner!.username,
        avatar: s.owner!.avatar || null,
        headline: s.skills?.[0]?.name ?? null,
        verified: Boolean(owner.value?.isVerified),
        rating: Number(s.owner!.rating?.rate) || null,
        venue: ownerLocation.value ? { address: ownerLocation.value } : null,
      },
      client: { name: user?.display_name || [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "You", username: user?.username, avatar: user?.avatar || null },
      start_at: slot.value,
      duration_minutes: serviceMinutes(s.duration) ?? sampleHours.rules.min_duration,
      amount,
      note: note.value.trim(),
      payment_method: payMethod.value,
    });
    toPass(booking.id);
  } catch (error) {
    bookingFailed(error);
  }
}

/**
 * The real booking: POST /service-bookings holds the slot. A wallet payment is done at once. A card or transfer opens ALATPay;
 * once it reports the payment, the server is asked to confirm it. Closing the window leaves the booking waiting for payment,
 * and its pass has "Finish paying".
 */
async function bookLive(s: Service) {
  paying.value = true;
  let windowOpen = false;
  try {
    const { booking, checkout } = await createBooking({
      service_id: s.id ?? "",
      start_at: slot.value,
      note: note.value.trim(),
      payment_method: payMethod.value,
    });
    if (!checkout || booking.status !== "awaiting_payment") return toPass(booking.id);
    const user = authStore.user;
    windowOpen = true;
    await openAlatPayWidget({
      amount: Number(checkout.amount),
      reference: checkout.reference,
      user: { email: user?.email ?? "", phone: user?.phone ?? "", first_name: user?.first_name ?? "", last_name: user?.last_name ?? "" },
      onSuccess: async (transactionId) => {
        try {
          await confirmBookingPayment(booking.id, { reference: checkout.reference, transaction_id: transactionId });
        } catch {
          // The pass says the payment is still being checked; ALATPay's callback to the server settles it either way.
        }
        paying.value = false;
        toPass(booking.id);
      },
      onClose: () => {
        paying.value = false;
        toPass(booking.id);
      },
    });
  } catch (error) {
    windowOpen = false;
    bookingFailed(error);
  } finally {
    if (!windowOpen) paying.value = false;
  }
}

// --- When ----------------------------------------------------------------------------------
const today = new Date().toISOString().slice(0, 10);
const preferredDate = ref("");
const preferredTime = ref("");
const whenLabel = computed(() => {
  if (bookable.value && !slot.value) return "";
  if (!bookable.value && !preferredDate.value) return "";
  const d = bookable.value ? new Date(slot.value) : new Date(`${preferredDate.value}T${preferredTime.value || "12:00"}`);
  const day = d.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" });
  return bookable.value || preferredTime.value ? `${day} · ${d.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })}` : day;
});

// --- Others on Servi --------------------------------------------------------------------
const others = computed(() =>
  shown.value
    .filter((s) => s.id !== selected.value?.id)
    .map((s) => ({
      key: String(s.id ?? s.slug),
      service: s,
      props: {
        badge: s.skills?.[0]?.name ?? "Service",
        name: s.owner?.display_name ?? "A pro on Noun",
        location: locationOf(s) || "Location not given",
        description: `${s.title}. ${plainText(s.description, 90)}`,
        rating: formatRating(s.owner?.rating?.rate) === NA ? "New" : formatRating(s.owner?.rating?.rate),
        reviews: String(s.owner?.rating?.reviews_count ?? 0),
        priceLabel: s.type === "hourly" ? "Hourly rate" : "Fixed price",
        price: formatNaira(s.type === "hourly" ? Number(s.hourly_rate) || s.price : s.price),
        image: s.thumbnail || s.owner?.avatar || undefined,
        imageAlt: s.title,
      },
    })),
);
const countLabel = computed(() => {
  const total = feed.meta.value?.total ?? feed.items.value.length;
  return `${total.toLocaleString("en-NG")} service${total === 1 ? "" : "s"} from verified pros`;
});

// --- Send the request ------------------------------------------------------------------------
const note = ref("");
const sending = ref(false);
const formError = ref("");
const sent = ref<{ name: string; conversationId: string | number } | null>(null);

async function sendRequest() {
  formError.value = "";
  const s = selected.value;
  if (!s || !s.owner) return;
  if (!authStore.loggedIn) {
    router.push({ name: "login", query: { return_url: route.fullPath } });
    return;
  }
  if (!whenLabel.value) {
    formError.value = sampleMode.value ? "Pick a time first." : "Pick the date you need it.";
    return;
  }
  const lines = [
    `Booking request on Servi: ${s.title}`,
    activePackage.value ? `Package: ${activePackage.value.label} (${formatNaira(activePackage.value.price)} ${activePackage.value.unit})` : "",
    `When: ${whenLabel.value}`,
    note.value.trim() ? `Details: ${note.value.trim()}` : "",
  ].filter(Boolean);

  sending.value = true;
  try {
    const convo = await axios.post<{ id: string | number }>("/conversations", { receiver_id: s.owner.id });
    const form = new FormData();
    form.append("message", lines.join("\n"));
    form.append("type", "hiring");
    form.append("receiver_id", String(s.owner.id));
    if (s.id != null) form.append("service_id", String(s.id));
    await axios.post("/messages", form);
    sent.value = { name: s.owner.first_name || s.owner.display_name, conversationId: convo.data.id };
    note.value = "";
  } catch (error) {
    toast.error(
      (error instanceof AxiosError && error.response?.data?.message) || "We couldn't send your request. Please try again.",
    );
  } finally {
    sending.value = false;
  }
}

// Straight into the conversation with the pro, as the service page does.
function openMessages() {
  const conversationId = sent.value?.conversationId;
  sent.value = null;
  if (conversationId != null) router.push({ name: "inbox", params: { conversation_id: String(conversationId) } });
  else goToChatApp(router);
}

useHead({
  title: "Servi — Book verified pros | Noun",
  meta: [
    {
      name: "description",
      content: "Book a service from a verified pro on Noun. Payment is held in escrow until the work is done.",
    },
  ],
});
</script>
