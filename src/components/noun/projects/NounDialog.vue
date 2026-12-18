<template>
  <TransitionRoot as="template" :show="open" appear>
    <Dialog as="div" class="relative z-[60]" @close="dismissible && emit('close')">
      <TransitionChild
        as="template"
        enter="ease-out duration-200"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="ease-in duration-150"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-[#0B2A2A]/60 backdrop-blur-[2px]" aria-hidden="true" />
      </TransitionChild>

      <div class="fixed inset-0 overflow-y-auto">
        <div class="flex min-h-full items-center justify-center p-4">
          <TransitionChild
            as="template"
            enter="ease-out duration-200 motion-reduce:duration-0"
            enter-from="opacity-0 translate-y-3 sm:scale-95"
            enter-to="opacity-100 translate-y-0 sm:scale-100"
            leave="ease-in duration-150 motion-reduce:duration-0"
            leave-from="opacity-100 sm:scale-100"
            leave-to="opacity-0 sm:scale-95"
          >
            <DialogPanel
              class="relative w-full rounded-[16px] bg-white px-6 pb-8 pt-10 text-center shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] sm:px-12 sm:pb-10 sm:pt-12"
              :class="width"
            >
              <button
                v-if="dismissible"
                type="button"
                class="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-noun-ink-soft transition-colors hover:bg-noun-subtle sm:right-6 sm:top-6"
                aria-label="Close"
                @click="emit('close')"
              >
                <X class="h-5 w-5" aria-hidden="true" />
              </button>
              <slot />
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>

<script setup lang="ts">
import { Dialog, DialogPanel, TransitionChild, TransitionRoot } from "@headlessui/vue";
import { X } from "lucide-vue-next";

// The Noun dialog shell: dimmed teal backdrop, white 16px-radius panel and a
// close button. The Add Project flow's cover, published and autosave
// dialogs all use it.
withDefaults(
  defineProps<{
    open: boolean;
    /** Max-width class for the panel. */
    width?: string;
    /** False while something must finish (e.g. publishing) before closing. */
    dismissible?: boolean;
  }>(),
  { width: "max-w-[512px]", dismissible: true },
);

const emit = defineEmits<{ close: [] }>();
</script>
