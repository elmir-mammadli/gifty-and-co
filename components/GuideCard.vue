<script setup lang="ts">
import type { Guide } from '~/composables/useGuides'

/** A gift guide as a compact row: thumbnail, title, how many gifts it holds. */
const props = withDefaults(defineProps<{ guide: Guide; inverted?: boolean }>(), { inverted: false })

const section = computed(() =>
  props.guide.subcategory
    ? subcategoryLabel(props.guide.category, props.guide.subcategory)
    : categoryLabel(props.guide.category)
)

const cardImages = computed(() => {
  const products = props.guide.gifts.map((gift) => gift.image).filter(Boolean)
  return products.length >= 2 ? products.slice(0, 4) : [props.guide.image].filter(Boolean)
})

const meta = computed(() => {
  const count = props.guide.gifts.length
  return [section.value, count ? `${count} ${count === 1 ? 'gift' : 'gifts'}` : ''].filter(Boolean).join(' · ')
})
</script>

<template>
  <article class="group relative flex items-center gap-4">
    <div class="size-[84px] shrink-0 overflow-hidden rounded bg-sun-tint">
      <GuideCollage :images="cardImages" :size="84" gap="gap-[2px]" class="bg-sun-tint p-[2px]" />
    </div>
    <div class="min-w-0">
      <h3 class="font-sans text-[17px] font-bold leading-snug">
        <NuxtLink :to="guide.path" class="line-clamp-2 after:absolute after:inset-0 group-hover:underline">
          {{ guide.title }}
        </NuxtLink>
      </h3>
      <p v-if="meta" class="mt-1 text-[14px] tabular-nums" :class="inverted ? 'text-white/65' : 'text-muted'">{{ meta }}</p>
    </div>
  </article>
</template>
