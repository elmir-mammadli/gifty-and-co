<script setup lang="ts">
/**
 * Share row for a guide. Facebook and X read the page's own 1200x630 share card (og:image);
 * Pinterest gets the tall 1000x1500 pin made for this guide, passed straight in as the pin's image.
 */
const props = defineProps<{ title: string; description?: string }>()

const route = useRoute()
const { siteUrl } = useRuntimeConfig().public
const origin = `https://${siteUrl}`
const pagePath = computed(() => route.path.replace(/\/$/, ''))

const link = (source: string) =>
  `${origin}${pagePath.value}?utm_source=${source}&utm_medium=social&utm_campaign=share`

const pinImage = computed(() => `${origin}/pin/${pagePath.value.replace(/^\/blog\//, '')}.png?v=1`)
const pinText = computed(() => [props.title, props.description].filter(Boolean).join(' – ').slice(0, 480))

const targets = computed(() => [
  {
    name: 'Facebook',
    href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link('facebook'))}`,
    path: 'M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.5V21h3Z'
  },
  {
    name: 'X',
    href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(link('x'))}&text=${encodeURIComponent(props.title)}`,
    path: 'M17.2 3.5h2.9l-6.4 7.3 7.5 9.9h-5.9l-4.6-6-5.3 6H2.5l6.8-7.8-7.2-9.4h6l4.2 5.5 4.9-5.5Zm-1 15.5h1.6L7.9 5.1H6.2L16.2 19Z'
  },
  {
    name: 'Pinterest',
    href: `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(link('pinterest'))}&media=${encodeURIComponent(pinImage.value)}&description=${encodeURIComponent(pinText.value)}`,
    path: 'M12 2.5a9.5 9.5 0 0 0-3.5 18.3c-.1-.8-.2-2 0-2.8l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.8-2.5.9 0 1.3.6 1.3 1.4 0 .9-.6 2.2-.9 3.4-.2 1 .5 1.9 1.5 1.9 1.8 0 3.2-1.9 3.2-4.7 0-2.5-1.8-4.2-4.3-4.2-2.9 0-4.6 2.2-4.6 4.4 0 .9.3 1.8.8 2.3.1.1.1.2.1.3l-.3 1.2c0 .2-.2.3-.4.2-1.3-.6-2.1-2.5-2.1-4 0-3.3 2.4-6.3 6.9-6.3 3.6 0 6.4 2.6 6.4 6 0 3.6-2.3 6.5-5.4 6.5-1.1 0-2.1-.6-2.4-1.2l-.7 2.5c-.2.9-.9 2.1-1.3 2.8A9.5 9.5 0 1 0 12 2.5Z'
  }
])

const copied = ref(false)
const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(`${origin}${pagePath.value}`)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div class="flex items-center gap-2">
    <span class="mr-1 text-[15px] font-bold">Share</span>
    <a
      v-for="target in targets"
      :key="target.name"
      :href="target.href"
      target="_blank"
      rel="noopener nofollow"
      :aria-label="`Share on ${target.name}`"
      :title="`Share on ${target.name}`"
      class="share-btn"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path :d="target.path" fill="currentColor" /></svg>
    </a>
    <button type="button" class="share-btn" :aria-label="copied ? 'Link copied' : 'Copy link'" :title="copied ? 'Link copied' : 'Copy link'" @click="copyLink">
      <svg v-if="!copied" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
        <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
      </svg>
      <svg v-else viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="m5 12 5 5 9-10" />
      </svg>
    </button>
    <span aria-live="polite" class="text-[14px] font-medium">{{ copied ? 'Link copied' : '' }}</span>
  </div>
</template>

<style scoped>
.share-btn {
  @apply inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink text-ink transition-colors hover:bg-ink hover:text-sun focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2;
}
</style>
