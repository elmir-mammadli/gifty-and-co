<script setup lang="ts">
const { load } = useShortlist()
onMounted(load)

// One canonical address per page: no query string, so filtered views point at the main page
const route = useRoute()
const { siteUrl } = useRuntimeConfig().public
const canonical = computed(() => `https://${siteUrl}${route.path}`)
useHead({ link: [{ rel: 'canonical', href: canonical }] })

// Share card for any page that does not set its own (the home page, lists, search)
const { shareImage } = useMetaTags()
useSeoMeta({ ogSiteName: 'Fox & Ribbon', twitterCard: 'summary_large_image', ...shareImage('default.png', 'Fox & Ribbon: good gifts, already picked') })
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-sun focus:px-4 focus:py-2 focus:font-bold focus:text-ink"
    >
      Skip to content
    </a>
    <BrandStrip />
    <SiteHeader />
    <main id="main" class="flex-1">
      <slot />
    </main>
    <SiteFooter />
    <GiftDialog />
    <ToastHost />
  </div>
</template>
