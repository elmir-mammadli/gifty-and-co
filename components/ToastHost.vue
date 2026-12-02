<script setup lang="ts">
const { toast, dismiss } = useNotice()
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4" role="status" aria-live="polite">
    <Transition
      enter-active-class="transition duration-200 motion-reduce:transition-none"
      enter-from-class="translate-y-3 opacity-0"
      leave-active-class="transition duration-150 motion-reduce:transition-none"
      leave-to-class="translate-y-3 opacity-0"
    >
      <div
        v-if="toast"
        class="pointer-events-auto flex items-center gap-3 rounded bg-ink py-3 pl-4 pr-3 text-[15px] font-semibold text-white shadow-[0_6px_20px_rgba(20,20,20,0.25)]"
      >
      <!-- deslop-keep: true circle behind the confirmation check -->
        <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-leaf text-ink">
          <svg class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true">
            <path d="m3 8.5 3.2 3.2L13 4.8" />
          </svg>
        </span>
        {{ toast.message }}
        <NuxtLink
          v-if="toast.action"
          :to="toast.action.to"
          class="rounded px-2 py-1 font-bold text-sun underline decoration-2 underline-offset-4"
          @click="dismiss"
        >
          {{ toast.action.label }}
        </NuxtLink>
      </div>
    </Transition>
  </div>
</template>
