<script setup lang="ts">
const route = useRoute()
const { ids } = useShortlist()
const mobileOpen = ref(false)
const nextOccasion = ref<Occasion | null>(null)

onMounted(() => {
  nextOccasion.value = upcomingOccasions(new Date(), 1)[0] ?? null
})

// Close the mobile menu whenever the page changes
watch(() => route.fullPath, () => {
  mobileOpen.value = false
})

const forWhom = [
  ...audiences.map((audience) => ({
    label: `For ${audience.short?.toLowerCase()}`,
    to: `/blog/${audience.slug}`
  })),
  { label: 'For anyone', to: '/blog/anyone' }
]

const links = [
  { label: 'All gifts', to: '/gifts' },
  { label: 'Gift guides', to: '/guides' },
  { label: 'Gift calendar', to: '/#calendar' }
]

// Christmas from autumn until the day itself; the rest of the year, the next occasion on the calendar
const christmas = { name: 'Christmas', slug: 'christmas', query: 'christmas', line: 'Gifts for everyone on your list, picked and ready' }
const promoOccasion = ref<Occasion | null>(null)
onMounted(() => {
  const next = upcomingOccasions(new Date())
  promoOccasion.value = next.find((o) => o.slug === 'christmas' && (o.daysAway ?? 99) <= 75) ?? next[0] ?? null
})
const promo = computed(() => {
  const o = promoOccasion.value
  if (!o || o.slug === 'christmas') return christmas
  return { name: o.name, slug: o.slug, query: o.query, line: `${o.note}, picked and ready` }
})
const promoDays = computed(() => promoOccasion.value?.daysAway ?? null)

const countdown = computed(() => {
  const occasion = nextOccasion.value
  if (!occasion) return ''
  if (occasion.daysAway === 0) return `${occasion.name} is today`
  if (occasion.daysAway === 1) return `${occasion.name} is tomorrow`
  if ((occasion.daysAway ?? 0) <= 30) return `${occasion.name} is in ${occasion.daysAway} days`
  return `${occasion.name} is on ${occasion.date?.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })}`
})
</script>

<template>
  <header>
    <!-- Seasonal bar: the next big occasion and a way into its gifts -->
    <div class="bg-ink text-white">
      <div class="container-site flex min-h-[44px] items-center justify-between gap-3 py-1.5 text-[14px]">
        <p class="min-w-0 truncate">
          <span class="font-bold text-sun">{{ promo.name }}</span>
          <span v-if="promoDays !== null" class="tabular-nums">&nbsp;{{ promoDays === 0 ? 'is today' : promoDays === 1 ? 'is tomorrow' : `is in ${promoDays} days` }}</span>
          <span class="hidden sm:inline"> · {{ promo.line }}</span>
        </p>
        <NuxtLink
          :to="{ path: '/gifts', query: { occasion: promo.slug } }"
          class="shrink-0 rounded bg-sun px-3 py-1.5 text-[13px] font-bold text-ink hover:bg-sun-dark sm:text-[14px]"
        >
          Shop {{ promo.name }} gifts
        </NuxtLink>
      </div>
    </div>

    <!-- Main row -->
    <div class="container-site flex items-center gap-2 py-4 sm:gap-4 lg:gap-8">
      <NuxtLink to="/" class="flex shrink-0 items-center gap-2" aria-label="Fox & Ribbon home">
        <img src="/brand/fox-ribbon.svg" alt="Fox &amp; Ribbon" width="604" height="120" class="h-8 w-auto sm:h-10" />
      </NuxtLink>

      <div class="hidden flex-1 md:block">
        <SearchBox input-id="header-search" placeholder="Search gifts, like “espresso” or “camping”" />
      </div>

      <NuxtLink
        to="/shortlist"
        class="ml-auto flex shrink-0 items-center gap-2 rounded px-2 py-2 text-[15px] font-bold hover:bg-mist md:ml-0"
      >
        <svg class="size-5" :class="ids.length ? 'text-berry' : ''" viewBox="0 0 20 20" :fill="ids.length ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M10 17s-6.5-3.9-6.5-8.6A3.6 3.6 0 0 1 10 6.2a3.6 3.6 0 0 1 6.5 2.2C16.5 13.1 10 17 10 17Z" />
        </svg>
        <span class="sr-only sm:not-sr-only">Shortlist</span>
        <span class="min-w-[1.5em] rounded px-1.5 py-0.5 text-center text-[13px] tabular-nums" :class="ids.length ? 'bg-berry text-white' : 'bg-mist'">{{ ids.length }}</span>
      </NuxtLink>

      <button
        type="button"
        class="flex items-center gap-2 rounded border-2 border-ink px-3 py-1.5 text-[15px] font-bold md:hidden"
        :aria-expanded="mobileOpen"
        aria-controls="mobile-menu"
        @click="mobileOpen = !mobileOpen"
      >
        {{ mobileOpen ? 'Close' : 'Menu' }}
      </button>
    </div>

    <!-- Search stays in view on phones -->
    <div class="container-site pb-3 md:hidden">
      <SearchBox input-id="mobile-search" placeholder="Search gifts, guides and occasions" />
    </div>

    <!-- Department row -->
    <nav aria-label="Main" class="hidden border-y border-line md:block">
      <div class="container-site flex items-center gap-x-7 overflow-x-auto">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="shrink-0 border-b-[3px] border-transparent py-3 text-[15px] font-bold hover:border-ink"
          active-class="!border-sun"
        >
          {{ link.label }}
        </NuxtLink>
        <span class="h-5 w-px shrink-0 bg-line" aria-hidden="true"></span>
        <NuxtLink
          v-for="interest in forWhom"
          :key="interest.to"
          :to="interest.to"
          class="shrink-0 border-b-[3px] border-transparent py-3 text-[15px] font-bold hover:border-ink"
          active-class="!border-sun !text-ink"
        >
          {{ interest.label }}
        </NuxtLink>
        <NuxtLink
          v-if="countdown"
          to="/#calendar"
          class="ml-auto hidden shrink-0 items-center gap-2 py-3 pl-6 text-[14px] font-semibold text-sun-ink hover:underline lg:flex"
        >
          <span class="size-2 rounded-full bg-sun" aria-hidden="true"></span>
          {{ countdown }}
        </NuxtLink>
      </div>
    </nav>

    <!-- Mobile menu -->
    <div v-show="mobileOpen" id="mobile-menu" class="border-y border-line md:hidden">
      <div class="container-site py-4">
        <nav aria-label="Mobile">
          <NuxtLink v-for="link in links" :key="link.to" :to="link.to" class="block border-b border-line py-3 text-[17px] font-bold">
            {{ link.label }}
          </NuxtLink>
          <p class="pt-4 text-[13px] font-semibold text-muted">Shop by who it’s for</p>
          <NuxtLink v-for="interest in forWhom" :key="interest.to" :to="interest.to" class="block py-2.5 text-[16px] font-medium">
            {{ interest.label }}
          </NuxtLink>
        </nav>
      </div>
    </div>
    <div class="border-b border-line md:hidden" aria-hidden="true"></div>
  </header>
</template>
