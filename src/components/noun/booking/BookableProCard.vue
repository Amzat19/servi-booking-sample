<template>
  <article
    class="flex flex-col overflow-hidden rounded-[8px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
  >
    <div class="relative h-[224px] shrink-0 overflow-hidden bg-noun-subtle">
      <img
        v-if="image && !failed"
        :src="image"
        :alt="imageAlt"
        :class="['absolute inset-0 h-full w-full object-cover', imagePosition ?? 'object-center']"
        loading="lazy"
        @error="failed = true"
      />
      <span
        class="absolute left-[12px] top-[12px] max-w-[calc(100%-24px)] truncate rounded-[2px] bg-noun-teal px-[8px] py-[2px] font-syne text-[12px] font-bold uppercase leading-[14px] tracking-[0.72px] text-white"
      >
        {{ badge }}
      </span>
      <span
        class="absolute bottom-[12px] right-[12px] flex items-center gap-[4px] rounded-[2px] bg-white/90 px-[8px] py-[2px] backdrop-blur-[8px]"
        :aria-label="`Rated ${rating} from ${reviews} reviews`"
      >
        <svg class="h-[11px] w-[12px] shrink-0" viewBox="2 2 20 19" aria-hidden="true">
          <!-- Material "star" glyph -->
          <path
            fill="url(#noun-cta-gradient)"
            d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
          />
        </svg>
        <span
          class="font-hanken text-[11px] font-bold leading-[14px] tracking-[0.88px] text-noun-teal"
          aria-hidden="true"
          >{{ rating }} ({{ reviews }})</span
        >
      </span>
    </div>

    <div class="flex flex-1 flex-col justify-between gap-[16px] p-[16px]">
      <div class="flex flex-col">
        <p class="flex items-center gap-[4px]">
          <MapPin class="h-[12px] w-[12px] shrink-0 text-[#404848]" :stroke-width="2.5" aria-hidden="true" />
          <span class="line-clamp-2 font-hanken text-[15px] leading-[23px] text-[#404848] wrap-anywhere">{{ location }}</span>
        </p>
        <h3
          class="pt-[4px] font-syne text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-noun-teal"
        >
          {{ name }}
        </h3>
        <!-- Figma clips the blurb to its two-line box. -->
        <p
          class="mt-[4px] line-clamp-2 font-hanken text-[13px] leading-[19px] tracking-[0.06px] text-[#404848]"
        >
          {{ description }}
        </p>
      </div>

      <div
        class="flex items-center justify-between gap-[12px] rounded-[4px] bg-[#F4F3F0] px-[12px] pb-[12px] pt-[8px]"
      >
        <p class="flex min-w-0 flex-col">
          <span
            class="font-hanken text-[11px] font-bold leading-[14px] tracking-[0.88px] text-[#404848]"
          >
            {{ priceLabel }}
          </span>
          <span
            class="font-syne text-[20px] font-bold leading-[26px] tracking-[-0.2px] text-noun-teal"
          >
            {{ price }}
          </span>
        </p>
        <!-- A button: the page picks this pro's service and scrolls to the booking panel (Servi). -->
        <button
          type="button"
          class="shrink-0 rounded-[2px] bg-noun-teal px-[16px] py-[8px] text-center font-hanken text-[11px] font-bold leading-[14px] tracking-[0.88px] text-white transition-colors hover:bg-[#004848]"
          :aria-label="`Book ${name}`"
          @click="emit('book')"
        >
          Book
        </button>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { MapPin } from "lucide-vue-next";

const props = defineProps<{
  badge: string;
  name: string;
  location: string;
  description: string;
  rating: string;
  reviews: string;
  priceLabel: string;
  price: string;
  image?: string;
  imageAlt: string;
  /** Tailwind object-position class for photos that need reframing. */
  imagePosition?: string;
}>();

const emit = defineEmits<{ book: [] }>();

const failed = ref(false);
watch(
  () => props.image,
  () => {
    failed.value = false;
  },
);
</script>
