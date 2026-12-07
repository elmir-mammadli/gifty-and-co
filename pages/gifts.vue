<script setup lang="ts">
/**
 * The catalogue: every gift, filtered by the query string (?for=, ?into=, ?occasion=, ?q=, ?sort=).
 * Filters live in one compact bar of dropdowns (a full-screen sheet on phones), so the gifts start near the top.
 */
const route = useRoute()
const { data: guides } = await useGuides()

const gifts = computed(() => collectGifts(guides.value))

const one = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
const category = computed(() => one(route.query.for))
const interest = computed(() => one(route.query.into))
const occasionSlug = computed(() => one(route.query.occasion))
const query = computed(() => one(route.query.q))
const sort = computed(() => one(route.query.sort))

const occasion = computed(() => occasionList.find((item) => item.slug === occasionSlug.value))
const searchTerms = (extra?: string) => [query.value, extra].filter(Boolean).join(' ')

const filtered = computed(() =>
  filterGifts(gifts.value, {
    category: category.value || undefined,
    interest: interest.value || undefined,
    query: searchTerms(occasion.value?.query)
  })
)

const sorts = [
  { value: '', label: 'Newest' },
  { value: 'popular', label: 'Most recommended' },
  { value: 'az', label: 'A to Z' }
]
const sortLabel = computed(() => sorts.find((item) => item.value === sort.value)?.label ?? 'Newest')

const results = computed(() => {
  if (sort.value === 'az') return [...filtered.value].sort((a, b) => a.title.localeCompare(b.title))
  if (sort.value === 'popular') return [...filtered.value].sort((a, b) => b.guides.length - a.guides.length)
  return filtered.value
})

// Each list only offers choices that still lead to gifts, with how many
const categoryOptions = computed(() => {
  const pool = filterGifts(gifts.value, { interest: interest.value || undefined, query: searchTerms(occasion.value?.query) })
  return categories
    .map((item) => ({ slug: item.slug, label: `For ${item.label.toLowerCase()}`, count: pool.filter((gift) => gift.interests.some((entry) => entry.category === item.slug)).length }))
    .filter((item) => item.count > 0)
})

const interestOptions = computed(() => {
  const seen = new Map<string, { slug: string; label: string; count: number }>()
  for (const gift of filterGifts(gifts.value, { category: category.value || undefined, query: searchTerms(occasion.value?.query) })) {
    const counted = new Set<string>()
    for (const entry of gift.interests) {
      if (category.value && entry.category !== category.value) continue
      if (counted.has(entry.slug)) continue
      counted.add(entry.slug)
      const option = seen.get(entry.slug) ?? { slug: entry.slug, label: entry.label, count: 0 }
      option.count += 1
      seen.set(entry.slug, option)
    }
  }
  return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label))
})

const occasionOptions = computed(() => {
  const pool = filterGifts(gifts.value, { category: category.value || undefined, interest: interest.value || undefined, query: query.value })
  // Soonest first; dates are only worked out in the browser, where the panels open
  const order = import.meta.client ? upcomingOccasions(new Date()).map((item) => item.slug) : occasionList.map((item) => item.slug)
  return occasionList
    .map((item) => ({ slug: item.slug, label: item.name, count: filterGifts(pool, { query: item.query }).length }))
    .filter((item) => item.count > 0)
    .sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug))
})

// Interests in A to Z groups, narrowed by the little search box in the panel
const interestSearch = ref('')
const interestGroups = computed(() => {
  const needle = interestSearch.value.trim().toLowerCase()
  const groups = new Map<string, typeof interestOptions.value>()
  for (const option of interestOptions.value) {
    if (needle && !option.label.toLowerCase().includes(needle)) continue
    const letter = option.label[0]?.toUpperCase() ?? '#'
    groups.set(letter, [...(groups.get(letter) ?? []), option])
  }
  return [...groups.entries()].map(([letter, options]) => ({ letter, options }))
})

const link = (changes: Record<string, string | undefined>) => {
  const next: Record<string, string> = {}
  const merged = { for: category.value, into: interest.value, occasion: occasionSlug.value, q: query.value, sort: sort.value, ...changes }
  for (const [key, value] of Object.entries(merged)) if (value) next[key] = value
  return { path: '/gifts', query: next }
}

// Chosen filters, shown as pills that remove themselves
const activeFilters = computed(() => {
  const pills: Array<{ label: string; to: ReturnType<typeof link> }> = []
  const chosen = categories.find((item) => item.slug === category.value)
  if (chosen) pills.push({ label: `For ${chosen.label.toLowerCase()}`, to: link({ for: undefined, into: undefined }) })
  const chosenInterest = interestOptions.value.find((item) => item.slug === interest.value)
  if (interest.value) pills.push({ label: chosenInterest?.label ?? interest.value, to: link({ into: undefined }) })
  if (occasion.value) pills.push({ label: occasion.value.name, to: link({ occasion: undefined }) })
  if (query.value) pills.push({ label: `“${query.value}”`, to: link({ q: undefined }) })
  return pills
})
const filterCount = computed(() => [category.value, interest.value, occasionSlug.value].filter(Boolean).length)

// Dropdown panels (desktop) and the filter sheet (phones)
type Panel = 'for' | 'into' | 'occasion' | 'sort'
const openPanel = ref<Panel | null>(null)
const sheetOpen = ref(false)
const bar = ref<HTMLElement | null>(null)
const toggle = (panel: Panel) => {
  openPanel.value = openPanel.value === panel ? null : panel
  interestSearch.value = ''
}
const onDocumentClick = (event: MouseEvent) => {
  if (bar.value && !bar.value.contains(event.target as Node)) openPanel.value = null
}
const onKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    openPanel.value = null
    sheetOpen.value = false
  }
}
onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKey)
})
// A choice closes the dropdown; the sheet stays open so several filters can be set in a row
watch(() => route.fullPath, () => {
  openPanel.value = null
})
watch(sheetOpen, (open) => {
  if (import.meta.client) document.documentElement.style.overflow = open ? 'hidden' : ''
})

const matchingGuides = computed(() => (query.value ? searchGuides(guides.value, query.value).slice(0, 6) : []))
const isFiltered = computed(() => Boolean(category.value || interest.value || occasionSlug.value || query.value))
const title = computed(() => {
  if (query.value) return `Gifts matching “${query.value}”`
  if (occasion.value) return `${occasion.value.name} gifts`
  return 'All gifts'
})

useSeoMeta({
  title: () => `${title.value} | Fox & Ribbon`,
  description: 'Browse every gift in the Fox & Ribbon catalogue. Filter by who it’s for, interest and occasion, and save your favourites.',
  // Filtered views should not compete with the main catalogue page
  robots: () => (isFiltered.value ? 'noindex, follow' : 'index, follow')
})
</script>

<template>
  <div class="container-site pb-8 pt-8">
    <Breadcrumbs :items="[{ label: 'Home', to: '/' }, { label: 'All gifts' }]" />
    <h1 class="mt-4 text-[40px] leading-none sm:text-[56px]">{{ title }}</h1>

    <!-- Filter bar -->
    <div ref="bar" class="sticky top-0 z-30 -mx-4 mt-6 border-b border-line bg-white px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
      <div class="flex items-center gap-2">
        <!-- Phones: one button opens every filter -->
        <button type="button" class="chip md:hidden" :class="filterCount ? 'chip-active' : ''" @click="sheetOpen = true">
          <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 5h14M6 10h8M8.5 15h3" /></svg>
          Filters<span v-if="filterCount" class="tabular-nums"> ({{ filterCount }})</span>
        </button>

        <!-- Larger screens: one dropdown per filter -->
        <div class="hidden items-center gap-2 md:flex">
          <div v-for="panel in (['for', 'into', 'occasion'] as const)" :key="panel" class="relative">
            <button
              type="button"
              class="chip"
              :class="(panel === 'for' && category) || (panel === 'into' && interest) || (panel === 'occasion' && occasionSlug) ? 'chip-active' : ''"
              :aria-expanded="openPanel === panel"
              @click="toggle(panel)"
            >
              {{ panel === 'for' ? 'Who it’s for' : panel === 'into' ? 'Interest' : 'Occasion' }}
              <svg class="size-3.5 transition-transform" :class="openPanel === panel ? 'rotate-180' : ''" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
            </button>

            <div
              v-if="openPanel === panel"
              class="absolute left-0 top-full z-40 mt-2 rounded bg-white p-2 shadow-lg ring-1 ring-line"
              :class="panel === 'into' ? 'w-[min(680px,calc(100vw-48px))]' : 'w-64'"
            >
              <!-- Who it's for -->
              <ul v-if="panel === 'for'">
                <li>
                  <NuxtLink :to="link({ for: undefined, into: undefined })" class="flex items-center justify-between rounded px-3 py-2 hover:bg-mist" :class="!category ? 'font-bold' : ''">Anyone</NuxtLink>
                </li>
                <li v-for="option in categoryOptions" :key="option.slug">
                  <NuxtLink :to="link({ for: option.slug, into: undefined })" class="flex items-center justify-between rounded px-3 py-2 hover:bg-mist" :class="category === option.slug ? 'bg-sun-tint font-bold' : ''">
                    {{ option.label }}<span class="text-[13px] text-muted tabular-nums">{{ option.count }}</span>
                  </NuxtLink>
                </li>
              </ul>

              <!-- Interest: search plus A to Z -->
              <div v-else-if="panel === 'into'">
                <div class="flex items-center gap-3 p-2">
                  <label for="interest-search" class="sr-only">Find an interest</label>
                  <input id="interest-search" v-model="interestSearch" type="search" autocomplete="off" placeholder="Find an interest" class="w-full rounded bg-mist px-3 py-2 text-[15px] focus:bg-white focus:ring-2 focus:ring-ink" />
                  <NuxtLink v-if="interest" :to="link({ into: undefined })" class="shrink-0 text-[14px] font-bold underline">Clear</NuxtLink>
                </div>
                <div class="max-h-[55vh] overflow-y-auto px-2 pb-2 sm:columns-2 lg:columns-3">
                  <div v-for="group in interestGroups" :key="group.letter" class="break-inside-avoid pb-2">
                    <p class="px-3 pt-2 text-[12px] font-bold text-muted">{{ group.letter }}</p>
                    <NuxtLink
                      v-for="option in group.options"
                      :key="option.slug"
                      :to="link({ into: option.slug })"
                      class="flex items-center justify-between gap-3 rounded px-3 py-1.5 text-[15px] hover:bg-mist"
                      :class="interest === option.slug ? 'bg-sun-tint font-bold' : ''"
                    >
                      <span class="truncate">{{ option.label }}</span><span class="text-[13px] text-muted tabular-nums">{{ option.count }}</span>
                    </NuxtLink>
                  </div>
                  <p v-if="!interestGroups.length" class="px-3 py-4 text-[15px] text-muted">No interest matches “{{ interestSearch }}”</p>
                </div>
              </div>

              <!-- Occasion, soonest first -->
              <ul v-else class="max-h-[60vh] overflow-y-auto">
                <li>
                  <NuxtLink :to="link({ occasion: undefined })" class="flex rounded px-3 py-2 hover:bg-mist" :class="!occasionSlug ? 'font-bold' : ''">Any occasion</NuxtLink>
                </li>
                <li v-for="option in occasionOptions" :key="option.slug">
                  <NuxtLink :to="link({ occasion: option.slug })" class="flex items-center justify-between rounded px-3 py-2 hover:bg-mist" :class="occasionSlug === option.slug ? 'bg-sun-tint font-bold' : ''">
                    {{ option.label }}<span class="text-[13px] text-muted tabular-nums">{{ option.count }}</span>
                  </NuxtLink>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Count and sort, on the right -->
        <p class="ml-auto hidden text-[15px] text-muted tabular-nums sm:block" aria-live="polite">
          {{ results.length }} {{ results.length === 1 ? 'gift' : 'gifts' }}
        </p>
        <div class="relative ml-auto sm:ml-3">
          <button type="button" class="chip" :aria-expanded="openPanel === 'sort'" @click="toggle('sort')">
            <span class="text-muted">Sort:</span> {{ sortLabel }}
            <svg class="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
          </button>
          <ul v-if="openPanel === 'sort'" class="absolute right-0 top-full z-40 mt-2 w-56 rounded bg-white p-2 shadow-lg ring-1 ring-line">
            <li v-for="option in sorts" :key="option.value">
              <NuxtLink :to="link({ sort: option.value || undefined })" class="flex rounded px-3 py-2 hover:bg-mist" :class="sort === option.value ? 'bg-sun-tint font-bold' : ''">{{ option.label }}</NuxtLink>
            </li>
          </ul>
        </div>
      </div>

      <!-- Chosen filters -->
      <div v-if="activeFilters.length" class="mt-3 flex flex-wrap items-center gap-2">
        <NuxtLink
          v-for="pill in activeFilters"
          :key="pill.label"
          :to="pill.to"
          class="inline-flex items-center gap-1.5 rounded bg-sun-tint px-2.5 py-1 text-[14px] font-semibold text-ink hover:bg-sun"
          :aria-label="`Remove ${pill.label}`"
        >
          {{ pill.label }}
          <svg class="size-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
        </NuxtLink>
        <NuxtLink :to="{ path: '/gifts', query: sort ? { sort } : {} }" class="text-[14px] font-bold underline">Clear all</NuxtLink>
      </div>
    </div>

    <p class="mt-5 text-[15px] text-muted tabular-nums sm:hidden" aria-live="polite">
      {{ results.length }} {{ results.length === 1 ? 'gift' : 'gifts' }}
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

    <!-- Phone filter sheet -->
    <div v-if="sheetOpen" class="fixed inset-0 z-50 flex flex-col bg-white md:hidden" role="dialog" aria-modal="true" aria-label="Filters">
      <div class="flex items-center justify-between border-b border-line px-4 py-3">
        <p class="text-[18px] font-bold">Filters</p>
        <div class="flex items-center gap-4">
          <NuxtLink v-if="filterCount" :to="{ path: '/gifts', query: { ...(query ? { q: query } : {}), ...(sort ? { sort } : {}) } }" replace class="text-[15px] font-bold underline">Clear</NuxtLink>
          <button type="button" class="rounded p-1" aria-label="Close filters" @click="sheetOpen = false">
            <svg class="size-6" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
          </button>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto px-4 pb-6">
        <section class="border-b border-line py-4">
          <h2 class="text-[16px] font-bold">Who it’s for</h2>
          <div class="mt-3 flex flex-wrap gap-2">
            <NuxtLink :to="link({ for: undefined, into: undefined })" replace class="chip" :class="!category ? 'chip-active' : ''">Anyone</NuxtLink>
            <NuxtLink v-for="option in categoryOptions" :key="option.slug" :to="link({ for: option.slug, into: undefined })" replace class="chip" :class="category === option.slug ? 'chip-active' : ''">
              {{ option.label }}
            </NuxtLink>
          </div>
        </section>

        <section class="border-b border-line py-4">
          <h2 class="text-[16px] font-bold">Occasion</h2>
          <div class="mt-3 flex flex-wrap gap-2">
            <NuxtLink :to="link({ occasion: undefined })" replace class="chip" :class="!occasionSlug ? 'chip-active' : ''">Any</NuxtLink>
            <NuxtLink v-for="option in occasionOptions" :key="option.slug" :to="link({ occasion: option.slug })" replace class="chip" :class="occasionSlug === option.slug ? 'chip-active' : ''">
              {{ option.label }}
            </NuxtLink>
          </div>
        </section>

        <section class="py-4">
          <h2 class="text-[16px] font-bold">Interest</h2>
          <label for="sheet-interest-search" class="sr-only">Find an interest</label>
          <input id="sheet-interest-search" v-model="interestSearch" type="search" autocomplete="off" placeholder="Find an interest" class="mt-3 w-full rounded bg-mist px-3 py-2.5 text-[16px] focus:bg-white focus:ring-2 focus:ring-ink" />
          <div v-for="group in interestGroups" :key="group.letter" class="mt-3">
            <p class="text-[12px] font-bold text-muted">{{ group.letter }}</p>
            <NuxtLink
              v-for="option in group.options"
              :key="option.slug"
              :to="link({ into: interest === option.slug ? undefined : option.slug })"
              replace
              class="flex items-center justify-between border-b border-line py-2.5 text-[16px]"
              :class="interest === option.slug ? 'font-bold' : ''"
            >
              <span class="flex items-center gap-2">
                <span class="flex size-5 items-center justify-center rounded border-2" :class="interest === option.slug ? 'border-ink bg-ink text-white' : 'border-ink/25'" aria-hidden="true">
                  <svg v-if="interest === option.slug" class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3"><path d="m4 10 4 4 8-8" /></svg>
                </span>
                {{ option.label }}
              </span>
              <span class="text-[14px] text-muted tabular-nums">{{ option.count }}</span>
            </NuxtLink>
          </div>
        </section>
      </div>

      <div class="border-t border-line p-4">
        <button type="button" class="btn-primary w-full text-[16px] tabular-nums" @click="sheetOpen = false">
          Show {{ results.length }} {{ results.length === 1 ? 'gift' : 'gifts' }}
        </button>
      </div>
    </div>
  </div>
</template>
