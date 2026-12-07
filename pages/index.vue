<script setup lang="ts">
const { data: guides } = await useGuides()
const { setHomeMeta } = useMetaTags()

const gifts = computed(() => collectGifts(guides.value))

// Hero picture: cutouts placed by hand, the gift box in front
const heroPieces = [
  { src: '/images/occasions/christmas.png', place: 'left-[30%] top-0 w-[40%]' },
  { src: '/images/occasions/mother.png', place: 'left-0 top-[8%] w-[38%]' },
  { src: '/images/occasions/valentine.png', place: 'right-0 top-[6%] w-[40%]' },
  { src: '/images/departments/outdoor-sports-gear.png', place: 'left-0 top-[38%] w-[30%]' },
  { src: '/images/occasions/new-year.png', place: 'right-0 top-[36%] w-[30%]' },
  { src: '/images/departments/birthday.png', place: 'left-[20%] top-[30%] w-[60%]' },
  { src: '/images/departments/tech-and-gadgets.png', place: 'bottom-[6%] left-[2%] w-[36%]' },
  { src: '/images/departments/food-drink.png', place: 'bottom-[2%] right-0 w-[38%]' },
  { src: '/images/departments/entertainment-and-media.png', place: 'bottom-0 left-[32%] w-[34%]' }
]

// One brand colour per audience, in logo order
const colours = ['bg-sky', 'bg-sun', 'bg-berry text-white', 'bg-leaf']
const tints = ['bg-sky-tint', 'bg-sun-tint', 'bg-berry-tint', 'bg-leaf-tint']

const audienceTiles = computed(() =>
  audiences.map((audience, index) => ({
    ...audience,
    to: `/blog/${audience.slug}`,
    count: filterGifts(gifts.value, { category: audience.slug }).length,
    colour: colours[index % colours.length]
  }))
)

// Departments that have a picture in /images/departments. A tile needs one to be shown.
const pictured = new Set([
  'birthday',
  'tech-and-gadgets',
  'grooming-personal-care',
  'outdoor-sports-gear',
  'home-hobbies',
  'entertainment-and-media',
  'food-drink'
])

// Interest tiles for the audience that holds the most gifts
const lead = computed(() => [...audienceTiles.value].sort((a, b) => b.count - a.count)[0])
const interests = computed(() =>
  lead.value.subcategories
    .filter((sub) => pictured.has(sub.slug))
    .map((sub, index) => ({
      ...sub,
      to: `/blog/${lead.value.slug}/${sub.slug}`,
      count: filterGifts(gifts.value, { category: lead.value.slug, interest: sub.slug }).length,
      image: `/images/departments/${sub.slug}.png`,
      tint: tints[index % tints.length]
    }))
)

// Finder state. The form also works as a plain GET to /gifts without JavaScript.
const audience = ref('')
const interest = ref('')
const keyword = ref('')
const showAllInterests = ref(false)
watch(audience, () => {
  interest.value = ''
  showAllInterests.value = false
})

// With an audience chosen, offer its departments; otherwise the ones that already hold gifts
const interestOptions = computed(() => {
  const chosen = findCategory(audience.value)
  if (chosen) return chosen.subcategories.slice(0, 8)
  const seen = new Map<string, Subcategory>()
  for (const gift of gifts.value) for (const entry of gift.interests) seen.set(entry.slug, { slug: entry.slug, label: entry.label })
  return [...seen.values()]
})

// A short row of interests; the rest behind "More" so the finder stays compact
const INTEREST_LIMIT = 7
const visibleInterests = computed(() => {
  const all = interestOptions.value
  if (showAllInterests.value || all.length <= INTEREST_LIMIT + 1) return all
  const shown = all.slice(0, INTEREST_LIMIT)
  const picked = all.find((option) => option.slug === interest.value)
  if (picked && !shown.includes(picked)) shown.push(picked)
  return shown
})
const hiddenInterestCount = computed(() => interestOptions.value.length - visibleInterests.value.length)

const matchCount = computed(
  () =>
    filterGifts(gifts.value, {
      category: audience.value || undefined,
      interest: interest.value || undefined,
      query: keyword.value
    }).length
)
const find = () => {
  const query: Record<string, string> = {}
  if (audience.value) query.for = audience.value
  if (interest.value) query.into = interest.value
  if (keyword.value.trim()) query.q = keyword.value.trim()
  return navigateTo({ path: '/gifts', query })
}

setHomeMeta({
  title: 'Fox & Ribbon | Good gifts, already picked',
  description:
    'A hand-picked catalogue of gifts for him, her, kids and pets. Say who it’s for and what they’re into, and save your favourites.',
  image: guides.value[0]?.image
})
</script>

<template>
  <div>
    <!-- Finder -->
    <section class="bg-sun">
      <div class="container-site grid gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16 lg:py-16">
        <div class="min-w-0">
          <h1 class="text-[46px] leading-[0.98] sm:text-[64px] xl:text-[80px]">Good gifts, already picked</h1>
          <p class="mt-5 max-w-[48ch] text-[18px] font-medium leading-relaxed sm:text-[20px]">
            Hand-picked gifts for everyone you buy for, pets included. Say who it’s for and what they’re into,
            then save the ones you like.
          </p>

          <form action="/gifts" method="get" class="mt-8 rounded bg-white p-5 sm:p-6" @submit.prevent="find">
            <fieldset class="min-w-0">
              <legend class="text-[15px] font-bold">Who’s it for?</legend>
              <div class="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                <label class="chip" :class="audience === '' ? 'chip-active' : ''">
                  <input v-model="audience" type="radio" name="for" value="" class="sr-only" />
                  Anyone
                </label>
                <label
                  v-for="option in audiences"
                  :key="option.slug"
                  class="chip"
                  :class="audience === option.slug ? 'chip-active' : ''"
                >
                  <input v-model="audience" type="radio" name="for" :value="option.slug" class="sr-only" />
                  {{ option.short }}
                </label>
              </div>
            </fieldset>

            <fieldset class="mt-5 min-w-0">
              <legend class="text-[15px] font-bold">What are they into?</legend>
              <div class="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                <label class="chip" :class="interest === '' ? 'chip-active' : ''">
                  <input v-model="interest" type="radio" name="into" value="" class="sr-only" />
                  Anything
                </label>
                <label
                  v-for="option in visibleInterests"
                  :key="option.slug"
                  class="chip"
                  :class="interest === option.slug ? 'chip-active' : ''"
                >
                  <input v-model="interest" type="radio" name="into" :value="option.slug" class="sr-only" />
                  {{ option.label }}
                </label>
                <button
                  v-if="hiddenInterestCount > 0"
                  type="button"
                  class="chip border-dashed"
                  :aria-label="`Show ${hiddenInterestCount} more interests`"
                  @click="showAllInterests = true"
                >
                  +{{ hiddenInterestCount }} more
                </button>
              </div>
            </fieldset>

            <div class="mt-5 flex flex-col gap-3 sm:flex-row">
              <div class="flex-1">
                <label for="finder-keyword" class="sr-only">Keyword</label>
                <input
                  id="finder-keyword"
                  v-model="keyword"
                  type="search"
                  name="q"
                  autocomplete="off"
                  placeholder="Keyword, like “coffee”"
                  class="field"
                />
              </div>
              <button type="submit" class="btn-primary shrink-0 px-7 text-[16px] tabular-nums">
                {{ matchCount ? `Show ${matchCount} ${matchCount === 1 ? 'gift' : 'gifts'}` : 'Show gifts' }}
              </button>
            </div>
          </form>
        </div>

        <!-- One picture made of gift cutouts, layered back to front -->
        <div class="relative mx-auto aspect-[5/4] w-full max-w-[640px] lg:aspect-square" aria-hidden="true">
          <img
            v-for="piece in heroPieces"
            :key="piece.src"
            :src="piece.src"
            alt=""
            width="720"
            height="542"
            class="absolute h-auto"
            :class="piece.place"
          />
        </div>
      </div>
    </section>

    <OccasionStrip />

    <!-- Audiences -->
    <section class="container-site mt-12 lg:mt-16">
      <h2 class="section-title">Shop by who it’s for</h2>
      <ul class="mt-7 grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <li v-for="item in audienceTiles" :key="item.slug" class="flex flex-col rounded p-6" :class="item.colour">
          <h3 class="text-[34px] leading-none">
            <NuxtLink :to="item.to" class="hover:underline">For {{ item.short?.toLowerCase() }}</NuxtLink>
          </h3>
          <p class="mt-3 text-[15px] font-medium leading-snug">{{ item.blurb }}</p>
          <ul class="mt-5 space-y-1.5 text-[15px] font-semibold">
            <li v-for="sub in item.subcategories.slice(0, 5)" :key="sub.slug">
              <NuxtLink :to="`${item.to}/${sub.slug}`" class="underline-offset-4 hover:underline">
                {{ sub.label }}
              </NuxtLink>
            </li>
          </ul>
          <NuxtLink :to="item.to" class="mt-auto pt-6 text-[15px] font-bold tabular-nums">
            {{ item.count ? `See ${item.count} ${item.count === 1 ? 'gift' : 'gifts'}` : 'Guides on the way' }}
            <span aria-hidden="true">→</span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <!-- Interests -->
    <section v-if="interests.length" class="container-site mt-16 lg:mt-24">
      <h2 class="section-title">Ideas for {{ lead.short?.toLowerCase() }} by interest</h2>
      <ul class="mt-7 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-7">
        <li v-for="item in interests" :key="item.slug">
          <NuxtLink :to="item.to" class="group flex h-full flex-col rounded p-4 transition-transform hover:-translate-y-1 motion-reduce:transition-none" :class="item.tint">
            <span class="font-display text-[20px] font-extrabold leading-tight">{{ item.label }}</span>
            <span class="mt-1 text-[14px] font-medium tabular-nums text-ink/70">
              {{ item.count ? `${item.count} ${item.count === 1 ? 'gift' : 'gifts'}` : 'Guides on the way' }}
            </span>
            <span class="mt-auto block aspect-[4/3] pt-4">
              <img :src="item.image" alt="" width="720" height="542" loading="lazy" class="size-full object-contain transition-transform group-hover:scale-105 motion-reduce:transition-none" />
            </span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <!-- Catalogue preview -->
    <section v-if="gifts.length" class="container-site mt-16 lg:mt-24">
      <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 class="section-title">In the catalogue now</h2>
        <NuxtLink to="/gifts" class="text-link text-[16px] font-bold">See all {{ gifts.length }} gifts</NuxtLink>
      </div>
      <GiftGrid :gifts="gifts.slice(0, 10)" dense class="mt-7" />
    </section>

    <RecentlyViewed :gifts="gifts" class="container-site mt-16 lg:mt-24" />

    <!-- Calendar -->
    <section id="calendar" class="mt-16 bg-sky-tint py-14 lg:mt-24 lg:py-20">
      <div class="container-site">
        <div class="grid gap-4 lg:grid-cols-[1fr_1.2fr] lg:items-end">
          <h2 class="section-title">Never order a gift the night before again</h2>
          <p class="max-w-[52ch] text-[17px] leading-relaxed text-ink/75">
            The next occasions, with the date to order by so it arrives in time. Pick one to see the gifts and guides
            for it.
          </p>
        </div>
        <GiftCalendar class="mt-9" />
      </div>
    </section>

    <!-- Guides -->
    <section v-if="guides.length" class="container-site mt-16 lg:mt-24">
      <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 class="section-title">Gift guides</h2>
        <NuxtLink to="/guides" class="text-link text-[16px] font-bold">All {{ guides.length }} guides</NuxtLink>
      </div>
      <ul class="mt-7 grid gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="guide in guides.slice(0, 9)" :key="guide.id" class="border-b border-line py-4">
          <GuideCard :guide="guide" />
        </li>
      </ul>
    </section>

    <!-- How it works -->
    <section class="container-site mt-16 lg:mt-24">
      <div class="rounded bg-leaf-tint p-6 sm:p-10">
        <h2 class="section-title">How Fox &amp; Ribbon works</h2>
        <ol class="mt-8 grid gap-8 md:grid-cols-3">
          <li>
            <h3 class="text-[22px] leading-tight">1. Narrow it down</h3>
            <p class="mt-2 text-[16px] leading-relaxed text-ink/75">
              Pick an interest or type a keyword. The catalogue is short on purpose, so you compare a handful of
              gifts, not thousands.
            </p>
          </li>
          <li>
            <h3 class="text-[22px] leading-tight">2. Save what you like</h3>
            <p class="mt-2 text-[16px] leading-relaxed text-ink/75">
              Tap the heart to build a shortlist. It stays in this browser, with no account, and you can copy it
              to send to someone.
            </p>
          </li>
          <li>
            <h3 class="text-[22px] leading-tight">3. Buy from the shop</h3>
            <p class="mt-2 text-[16px] leading-relaxed text-ink/75">
              Each gift opens at the shop that sells it, where you see the current price and delivery date. If you buy, we earn a
              small commission at no extra cost to you.
            </p>
          </li>
        </ol>
      </div>
    </section>
  </div>
</template>
