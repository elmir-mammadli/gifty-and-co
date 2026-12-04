<script setup lang="ts">
/** The catalogue: every gift, filtered by the query string (?for=, ?into=, ?q=). */
const route = useRoute()
const { data: guides } = await useGuides()

const gifts = computed(() => collectGifts(guides.value))

const one = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const category = computed(() => one(route.query.for))
const interest = computed(() => one(route.query.into))
const query = computed(() => one(route.query.q))

const results = computed(() =>
  filterGifts(gifts.value, {
    category: category.value || undefined,
    interest: interest.value || undefined,
    query: query.value
  })
)

// Only offer filters that lead somewhere
const interestOptions = computed(() => {
  const seen = new Map<string, { slug: string; label: string; count: number }>()
  for (const gift of filterGifts(gifts.value, { category: category.value || undefined, query: query.value })) {
    for (const entry of gift.interests) {
      const option = seen.get(entry.slug) ?? { slug: entry.slug, label: entry.label, count: 0 }
      option.count += 1
      seen.set(entry.slug, option)
    }
  }
  return [...seen.values()].sort((a, b) => b.count - a.count)
})

const categoryOptions = computed(() =>
  categories.filter((item) => gifts.value.some((gift) => gift.interests.some((entry) => entry.category === item.slug)))
)

const link = (changes: Record<string, string | undefined>) => {
  const next: Record<string, string> = {}
  const merged = { for: category.value, into: interest.value, q: query.value, ...changes }
  for (const [key, value] of Object.entries(merged)) if (value) next[key] = value
  return { path: '/gifts', query: next }
}

const matchingGuides = computed(() => (query.value ? searchGuides(guides.value, query.value).slice(0, 6) : []))
const filtered = computed(() => Boolean(category.value || interest.value || query.value))
const title = computed(() => (query.value ? `Gifts matching “${query.value}”` : 'All gifts'))

useSeoMeta({
  title: () => `${title.value} | Fox & Ribbon`,
  description: 'Browse every gift in the Fox & Ribbon catalogue. Filter by interest, save your favourites and check the price on Amazon.',
  // Filtered views should not compete with the main catalogue page
  robots: () => (filtered.value ? 'noindex, follow' : 'index, follow')
})
</script>

<template>
  <div class="container-site pb-8 pt-8">
    <Breadcrumbs :items="[{ label: 'Home', to: '/' }, { label: 'All gifts' }]" />
    <h1 class="mt-4 text-[40px] leading-none sm:text-[56px]">{{ title }}</h1>

    <!-- Filters -->
    <div class="sticky top-0 z-20 -mx-4 mt-6 border-b border-line bg-white px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
      <div class="flex items-center gap-2 overflow-x-auto">
        <template v-if="categoryOptions.length > 1">
          <NuxtLink
            v-for="item in categoryOptions"
            :key="item.slug"
            :to="link({ for: category === item.slug ? undefined : item.slug, into: undefined })"
            class="chip"
            :class="category === item.slug ? 'chip-active' : ''"
          >
            For {{ item.label.toLowerCase() }}
          </NuxtLink>
          <span class="h-6 w-px shrink-0 bg-line" aria-hidden="true"></span>
        </template>

        <NuxtLink :to="link({ into: undefined })" class="chip" :class="interest ? '' : 'chip-active'" :aria-current="interest ? undefined : 'true'">
          Everything
        </NuxtLink>
        <NuxtLink
          v-for="option in interestOptions"
          :key="option.slug"
          :to="link({ into: option.slug })"
          class="chip"
          :class="interest === option.slug ? 'chip-active' : ''"
          :aria-current="interest === option.slug ? 'true' : undefined"
        >
          {{ option.label }}
          <span class="text-[13px] font-medium tabular-nums opacity-70">{{ option.count }}</span>
        </NuxtLink>
      </div>
    </div>

    <p class="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-muted tabular-nums" aria-live="polite">
      {{ results.length }} {{ results.length === 1 ? 'gift' : 'gifts' }}
      <NuxtLink v-if="filtered" to="/gifts" class="text-link font-bold text-ink">Clear filters</NuxtLink>
    </p>

    <GiftGrid v-if="results.length" :gifts="results" :eager-count="5" dense class="mt-5" />

    <div v-else class="mt-6 max-w-[60ch] rounded bg-mist p-6">
      <h2 class="text-[24px] leading-tight">Nothing matches yet</h2>
      <p class="mt-2 text-[16px] leading-relaxed text-ink/75">
        The catalogue is small and growing. Try a broader word, or clear the filters to see everything.
      </p>
      <NuxtLink to="/gifts" class="btn-primary mt-5">See all gifts</NuxtLink>
    </div>

    <RecentlyViewed :gifts="gifts" class="mt-16" />

    <section v-if="matchingGuides.length" class="mt-16">
      <h2 class="section-title">Guides that mention “{{ query }}”</h2>
      <ul class="mt-6 grid gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="guide in matchingGuides" :key="guide.id" class="border-b border-line py-4">
          <GuideCard :guide="guide" />
        </li>
      </ul>
    </section>
  </div>
</template>
