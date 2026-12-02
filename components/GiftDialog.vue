<script setup lang="ts">
import type { Guide } from '~/composables/useGuides'

/** Quick view: a closer look at one gift without leaving the page. */
const route = useRoute()
const { giftId, close } = useQuickView()
const { data: guides } = useNuxtData<Guide[]>('guides')
const siteUrl = `https://${useRuntimeConfig().public.siteUrl}`

const dialog = ref<HTMLDialogElement | null>(null)
const gift = computed(() => collectGifts(guides.value ?? []).find((item) => item.id === giftId.value) ?? null)

watch(gift, async (value) => {
  await nextTick()
  if (value && !dialog.value?.open) dialog.value?.showModal()
  if (!value && dialog.value?.open) dialog.value.close()
})

watch(() => route.fullPath, close)

// A click that lands on the dialog element itself is a click on the backdrop
const onBackdrop = (event: MouseEvent) => {
  if (event.target === dialog.value) close()
}
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[min(920px,calc(100vw-24px))] max-w-none rounded bg-white p-0 text-ink"
    aria-labelledby="quick-view-title"
    @close="close"
    @click="onBackdrop"
  >
    <div v-if="gift" class="grid max-h-[calc(100vh-48px)] overflow-y-auto md:grid-cols-2">
      <div class="flex aspect-square items-center justify-center bg-mist p-8 md:aspect-auto md:min-h-[460px]">
        <img :src="sbImage(gift.image, 900)" :alt="gift.title" class="max-h-[420px] max-w-full object-contain mix-blend-multiply" />
      </div>

      <div class="relative p-6 sm:p-8">
        <button type="button" class="absolute right-3 top-3 flex size-10 items-center justify-center rounded hover:bg-mist" aria-label="Close" @click="close">
          <svg class="size-5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="m3 3 10 10M13 3 3 13" />
          </svg>
        </button>

        <p v-if="gift.interests.length" class="pr-10 text-[13px] font-semibold text-muted">
          {{ gift.interests.map((entry) => entry.label).join(', ') }}
        </p>
        <h2 id="quick-view-title" class="mt-1 pr-10 text-[26px] leading-[1.1] sm:text-[30px]">{{ gift.title }}</h2>
        <div class="gift-copy mt-4 text-[16px] leading-relaxed text-ink/85" v-html="gift.description" />

        <div class="mt-6 flex flex-wrap gap-3">
          <AmazonButton :href="gift.url" />
          <SaveButton :id="gift.id" :title="gift.title" labelled />
        </div>
        <p class="mt-3 text-[13px] text-muted">Affiliate link. We earn a commission if you buy, at no extra cost to you.</p>

        <div class="mt-6 border-t border-line pt-4 text-[15px]">
          <p class="font-bold">Recommended in</p>
          <ul class="mt-1.5 space-y-1">
            <li v-for="entry in gift.guides.slice(0, 3)" :key="entry.path">
              <NuxtLink :to="entry.path" class="text-link">{{ entry.title }}</NuxtLink>
            </li>
          </ul>
          <a
            :href="pinterestUrl(siteUrl + gift.guides[0]?.path, gift.image, gift.title)"
            target="_blank"
            rel="noopener"
            class="mt-4 inline-block text-[14px] font-bold text-link"
          >
            Save to Pinterest
          </a>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style>
.gift-copy p + p {
  margin-top: 0.75em;
}
.gift-copy a {
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
