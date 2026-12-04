<script setup lang="ts">
const { data: guides } = await useGuides()
const { ids, ready, clear } = useShortlist()
const { show } = useNotice()

const gifts = computed(() => collectGifts(guides.value))
// Keep the order in which gifts were saved
const saved = computed(() => ids.value.map((id) => findGift(gifts.value, id)).filter((gift) => !!gift))

const tag = useRuntimeConfig().public.associateTag
const copied = ref(false)
const copyList = async () => {
  const text = saved.value.map((gift, index) => `${index + 1}. ${gift.title}\n${affiliateUrl(gift.url, tag)}`).join('\n\n')
  try {
    await navigator.clipboard.writeText(text)
    show({ message: 'List copied. Paste it into a message to share it.' })
    copied.value = true
    setTimeout(() => (copied.value = false), 2500)
  } catch {
    copied.value = false
  }
}

useSeoMeta({ title: 'Your shortlist | Fox & Ribbon', robots: 'noindex, follow' })
</script>

<template>
  <div class="container-site pb-8 pt-8">
    <Breadcrumbs :items="[{ label: 'Home', to: '/' }, { label: 'Your shortlist' }]" />
    <h1 class="mt-4 text-[40px] leading-none sm:text-[56px]">Your shortlist</h1>
    <p class="mt-4 max-w-[56ch] text-[18px] leading-relaxed text-ink/75">
      Saved in this browser only. Nothing is sent to us and there is no account.
    </p>

    <template v-if="saved.length">
      <div class="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" class="btn-primary" @click="copyList">
          {{ copied ? 'Copied' : 'Copy list to share' }}
        </button>
        <button type="button" class="btn-quiet" @click="clear">Clear shortlist</button>
        <p class="text-[15px] text-muted tabular-nums">{{ saved.length }} {{ saved.length === 1 ? 'gift' : 'gifts' }} saved</p>
      </div>
      <GiftGrid :gifts="saved" dense class="mt-8" />
    </template>

    <div v-else-if="ready" class="mt-8 max-w-[60ch] rounded bg-berry-tint p-6">
      <h2 class="text-[24px] leading-tight">Nothing saved yet</h2>
      <p class="mt-2 text-[16px] leading-relaxed text-ink/75">
        Tap the heart on any gift to keep it here while you decide.
      </p>
      <NuxtLink to="/gifts" class="btn-primary mt-5">Browse gifts</NuxtLink>
    </div>
  </div>
</template>
