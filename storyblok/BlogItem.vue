<script setup lang="ts">
import type { Guide } from '~/composables/useGuides'

/** One gift inside a guide. */
interface Props {
  blok: {
    _uid: string
    header: string
    img?: { filename: string; alt?: string }
    perex: string
    button?: { url?: string; cached_url?: string }
  }
  /** Position in the guide, starting at 0 */
  order: number
}
const props = defineProps<Props>()
const route = useRoute()
const siteUrl = `https://${useRuntimeConfig().public.siteUrl}`

const link = computed(() => props.blok.button?.url || props.blok.button?.cached_url || '')
const picture = computed(() => props.blok.img?.filename || productImage(link.value))
const { data: guides } = useNuxtData<Guide[]>('guides')
const id = computed(() => {
  const own = giftId(link.value, props.blok.header)
  return findGift(collectGifts(guides.value ?? []), own)?.id ?? own
})
</script>

<template>
  <article
    :id="`gift-${order + 1}`"
    v-editable="blok"
    class="grid gap-5 border-t border-line py-8 first:border-t-0 first:pt-0 sm:grid-cols-[minmax(0,260px)_1fr] sm:gap-8"
  >
    <div class="relative flex aspect-square items-center justify-center self-start rounded bg-mist p-6">
      <span class="absolute left-0 top-0 flex size-11 items-center justify-center rounded-br rounded-tl bg-sun font-display text-[20px] font-extrabold tabular-nums">
        {{ order + 1 }}
      </span>
      <img
        v-if="picture"
        :src="sbImage(picture, 520)"
        :alt="blok.header"
        width="260"
        height="260"
        loading="lazy"
        decoding="async"
        class="max-h-full max-w-full object-contain mix-blend-multiply"
      />
    </div>

    <div class="min-w-0">
      <h2 class="text-[24px] leading-[1.15] sm:text-[28px]">{{ blok.header }}</h2>
      <div class="gift-copy mt-3 text-[17px] leading-relaxed text-ink/85" v-html="blok.perex" />
      <div v-if="link" class="mt-5 flex flex-wrap items-center gap-3">
        <AmazonButton :href="link" />
        <SaveButton :id="id" :title="blok.header" labelled />
        <a
          v-if="picture"
          :href="pinterestUrl(siteUrl + route.path, picture, blok.header)"
          target="_blank"
          rel="noopener"
          class="text-link px-1 text-[14px] font-bold"
        >
          Save to Pinterest
        </a>
      </div>
    </div>
  </article>
</template>
