<script setup lang="ts">
const { data: guides } = await useGuides()
const { setHomeMeta } = useMetaTags()
const { open } = useQuickView()

const gifts = computed(() => collectGifts(guides.value))
const showcase = computed(() => gifts.value.slice(0, 4))

// Flat tints that colour-code the interest tiles
const tints = ['bg-sky', 'bg-mint', 'bg-blush', 'bg-sand', 'bg-lilac', 'bg-sun']

const interests = computed(() =>
  primaryCategory.subcategories
    .map((sub, index) => {
      const matches = filterGifts(gifts.value, { category: primaryCategory.slug, interest: sub.slug })
      return {
        ...sub,
        to: `/blog/${primaryCategory.slug}/${sub.slug}`,
        count: matches.length,
        image: matches[index % Math.max(matches.length, 1)]?.image ?? '',
        tint: tints[index % tints.length]
      }
    })
    .filter((interest) => interest.count > 0)
)

// Finder state. The form also works as a plain GET to /gifts without JavaScript.
const interest = ref('')
const keyword = ref('')
const matchCount = computed(
  () => filterGifts(gifts.value, { interest: interest.value || undefined, query: keyword.value }).length
)
const find = () => {
  const query: Record<string, string> = {}
  if (interest.value) query.into = interest.value
  if (keyword.value.trim()) query.q = keyword.value.trim()
  return navigateTo({ path: '/gifts', query })
}

setHomeMeta({
  title: 'Gifty & Co | Gifts for him, already picked',
  description:
    'A hand-picked catalogue of gifts for dads, husbands, boyfriends and brothers. Filter by what he’s into, save your favourites and check the price on Amazon.',
  image: guides.value[0]?.image
})
</script>

<template>
  <div>
    <!-- Finder -->
    <section class="bg-sun">
      <div class="container-site grid gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16 lg:py-16">
        <div>
          <h1 class="text-[46px] leading-[0.98] sm:text-[64px] xl:text-[80px]">Good gifts for him, already picked</h1>
          <p class="mt-5 max-w-[48ch] text-[18px] font-medium leading-relaxed sm:text-[20px]">
            A small catalogue for dads, husbands, boyfriends and brothers. Say what he’s into, save the ones you
            like, then check the price on Amazon.
          </p>

          <form action="/gifts" method="get" class="mt-8 rounded bg-white p-5 sm:p-6" @submit.prevent="find">
            <fieldset>
              <legend class="text-[15px] font-bold">What’s he into?</legend>
              <div class="mt-3 flex flex-wrap gap-2">
                <label class="chip" :class="interest === '' ? 'chip-active' : ''">
                  <input v-model="interest" type="radio" name="into" value="" class="sr-only" />
                  Anything
                </label>
                <label
                  v-for="option in interests"
                  :key="option.slug"
                  class="chip"
                  :class="interest === option.slug ? 'chip-active' : ''"
                >
                  <input v-model="interest" type="radio" name="into" :value="option.slug" class="sr-only" />
                  {{ option.label }}
                </label>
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
                  placeholder="Add a keyword, like “coffee” (optional)"
                  class="field"
                />
              </div>
              <button type="submit" class="btn-primary shrink-0 px-7 text-[16px] tabular-nums">
                Show {{ matchCount }} {{ matchCount === 1 ? 'gift' : 'gifts' }}
              </button>
            </div>
          </form>
        </div>

        <!-- Real products from the catalogue -->
        <ul v-if="showcase.length" class="grid grid-cols-2 gap-3 sm:gap-4" aria-label="A few gifts from the catalogue">
          <li v-for="(gift, index) in showcase" :key="gift.id" :class="index % 2 ? 'lg:translate-y-6' : ''">
            <button
              type="button"
              class="group relative block w-full overflow-hidden rounded bg-white pb-[100%]"
              :aria-label="`Quick view: ${gift.title}`"
              @click="open(gift.id)"
            >
              <img
                :src="sbImage(gift.image, 600)"
                alt=""
                width="300"
                height="300"
                class="absolute inset-0 size-full object-contain p-6 transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
              />
            </button>
          </li>
        </ul>
      </div>
    </section>

    <!-- Interests -->
    <section v-if="interests.length" class="container-site mt-16 lg:mt-24">
      <h2 class="section-title">Shop by what he’s into</h2>
      <ul class="mt-7 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
        <li v-for="item in interests" :key="item.slug">
          <NuxtLink :to="item.to" class="group flex h-full flex-col rounded p-4 transition-transform hover:-translate-y-1 motion-reduce:transition-none" :class="item.tint">
            <span class="font-display text-[20px] font-extrabold leading-tight">{{ item.label }}</span>
            <span class="mt-1 text-[14px] font-medium tabular-nums text-ink/70">
              {{ item.count }} {{ item.count === 1 ? 'gift' : 'gifts' }}
            </span>
            <span class="mt-auto block aspect-[4/3] pt-4">
              <img v-if="item.image" :src="sbImage(item.image, 400)" alt="" loading="lazy" class="size-full object-contain mix-blend-multiply" />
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

    <!-- Calendar -->
    <section id="calendar" class="mt-16 bg-ink py-14 text-white lg:mt-24 lg:py-20">
      <div class="container-site">
        <div class="grid gap-4 lg:grid-cols-[1fr_1.2fr] lg:items-end">
          <h2 class="section-title">Never order a gift the night before again</h2>
          <p class="max-w-[52ch] text-[17px] leading-relaxed text-white/75">
            The next occasions, with the date to order by so it arrives in time. Add a reminder and your calendar
            will nudge you.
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
      <div class="rounded bg-mist p-6 sm:p-10">
        <h2 class="section-title">How Gifty &amp; Co. works</h2>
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
            <h3 class="text-[22px] leading-tight">3. Buy on Amazon</h3>
            <p class="mt-2 text-[16px] leading-relaxed text-ink/75">
              Each gift opens on Amazon, where you see the current price and delivery date. If you buy, we earn a
              small commission at no extra cost to you.
            </p>
          </li>
        </ol>
      </div>
    </section>
  </div>
</template>
