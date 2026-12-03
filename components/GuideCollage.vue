<script setup lang="ts">
/** A guide's picture: up to four of its products on white tiles, so no single listing photo has to carry the page. */
const props = withDefaults(defineProps<{ images: string[]; size?: number; gap?: string }>(), { size: 300, gap: 'gap-3' })

const shown = computed(() => props.images.filter(Boolean).slice(0, 4))
const single = computed(() => shown.value.length === 1)
</script>

<template>
  <div
    v-if="shown.length"
    class="grid aspect-square w-full"
    :class="[gap, single ? 'grid-cols-1' : 'grid-cols-2']"
    aria-hidden="true"
  >
    <div
      v-for="(image, index) in shown"
      :key="image"
      class="flex items-center justify-center overflow-hidden rounded bg-white p-[8%]"
      :class="shown.length === 3 && index === 2 ? 'col-span-2' : ''"
    >
      <img
        :src="sbImage(image, Math.round(size / 2) * 2, 0, 70)"
        alt=""
        :width="Math.round(size / 2)"
        :height="Math.round(size / 2)"
        loading="lazy"
        decoding="async"
        class="max-h-full max-w-full object-contain"
      />
    </div>
  </div>
</template>
