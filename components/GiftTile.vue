<script setup lang="ts">
import type { Gift } from '~/utils/gifts'

/** One product in a grid: picture, name, save, and the link to Amazon. */
const props = withDefaults(defineProps<{ gift: Gift; eager?: boolean }>(), { eager: false })
const { open } = useQuickView()
</script>

<template>
  <article class="group relative flex h-full flex-col">
    <button
      type="button"
      class="relative block w-full shrink-0 overflow-hidden rounded bg-mist pb-[100%]"
      :aria-label="`Quick view: ${gift.title}`"
      @click="open(gift.id)"
    >
      <img
        v-if="gift.image"
        :src="sbImage(gift.image, 600)"
        alt=""
        width="300"
        height="300"
        :loading="eager ? 'eager' : 'lazy'"
        decoding="async"
        class="absolute inset-0 size-full object-contain p-5 mix-blend-multiply transition-transform sm:p-7 duration-300 group-hover:scale-105 motion-reduce:transition-none"
      />
    </button>

    <SaveButton :id="gift.id" :title="gift.title" class="absolute right-2 top-2" />

    <p v-if="gift.interests[0]" class="mt-3 text-[13px] font-semibold text-muted">{{ gift.interests[0].label }}</p>
    <h3 class="mt-0.5 font-sans text-[16px] font-bold leading-snug" :class="gift.interests[0] ? '' : 'mt-3'">
      <button type="button" class="line-clamp-2 text-left hover:underline" @click="open(gift.id)">{{ gift.title }}</button>
    </h3>
    <div class="mt-auto pt-2.5">
      <AmazonButton :href="gift.url" variant="text" />
    </div>
  </article>
</template>
