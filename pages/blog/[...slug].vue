<script setup lang="ts">
/**
 * One resolver for everything under /blog:
 *   /blog/<category>                  -> list of guides for a recipient
 *   /blog/<category>/<subcategory>    -> list of guides for a section
 *   any path that matches a story     -> the guide itself
 */
const route = useRoute()
const { getStory } = useStoryblokCache()
const { setBlogMeta, setCategoryMeta } = useMetaTags()
const { data: guides } = await useGuides()

const segments = (Array.isArray(route.params.slug) ? route.params.slug : [route.params.slug]).filter(Boolean)
const fullSlug = `blog/${segments.join('/')}`

const guide = guides.value.find((item) => item.slug === fullSlug)
const category = findCategory(segments[0])
const subcategorySlug = segments[1]
const isListing = !guide && Boolean(category) && segments.length <= 2

if (!guide && !isListing) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

// Guide
const story = guide
  ? await getStory(fullSlug, {}, 3600 * 1000).catch(() => null)
  : null

if (guide && !story) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

// Listing: the gifts and guides filed under this section
const listedGuides = computed(() => {
  if (category?.slug === 'trending' && !subcategorySlug) {
    // Guides marked trending; until there are some, the newest guides
    const flagged = guides.value.filter((item) => item.trending)
    if (flagged.length) return flagged
    return [...guides.value].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')).slice(0, 12)
  }
  return guides.value.filter((item) => item.slug.startsWith(`${fullSlug}/`))
})
const listed = listedGuides
const listedGifts = computed(() => collectGifts(listedGuides.value))
const sectionLabel = subcategorySlug ? subcategoryLabel(category?.slug, subcategorySlug) : ''
const listingTitle = subcategorySlug ? `${sectionLabel} gifts for ${category?.label.toLowerCase()}` : category?.title ?? ''

const filters = computed(() =>
  category?.subcategories.length
    ? [
        { label: 'Everything', to: `/blog/${category.slug}`, active: !subcategorySlug },
        ...category.subcategories.map((sub) => ({
          label: sub.label,
          to: `/blog/${category.slug}/${sub.slug}`,
          active: sub.slug === subcategorySlug
        }))
      ]
    : []
)

const breadcrumbs = computed(() => [
  { label: 'Home', to: '/' },
  ...(subcategorySlug
    ? [{ label: category!.title, to: `/blog/${category!.slug}` }, { label: sectionLabel }]
    : [{ label: category?.title ?? '' }])
])

if (story) {
  setBlogMeta({
    title: story.name,
    description: story.content?.description || story.content?.perex,
    image: story.content?.image,
    author: story.content?.author,
    publishDate: story.first_published_at ?? undefined,
    fullSlug: story.full_slug,
    category: segments[0]
  })
} else if (category) {
  setCategoryMeta({
    name: subcategorySlug ? `${sectionLabel} for ${category.label}` : category.label,
    description: subcategorySlug
      ? `Browse our selection of ${sectionLabel} gift ideas for ${category.label.toLowerCase()}. Find the perfect presents for your loved ones.`
      : `${category.title}: ${category.blurb.toLowerCase()}.`,
    image: listed.value[0]?.image ? { filename: listed.value[0].image } : undefined
  })
}
</script>

<template>
  <StoryblokComponent v-if="story" :blok="story.content" :guide="guide" />

  <div v-else>
    <header class="bg-mist">
      <div class="container-site py-8 lg:py-12">
        <Breadcrumbs :items="breadcrumbs" />
        <h1 class="mt-4 max-w-[18ch] text-[40px] leading-none sm:text-[56px] lg:text-[64px]">{{ listingTitle }}</h1>
        <p v-if="!subcategorySlug && category" class="mt-4 max-w-[52ch] text-[18px] leading-relaxed text-ink/75">
          {{ category.blurb }}
        </p>
      </div>
    </header>

    <div class="container-site">
      <nav v-if="filters.length" aria-label="Sections" class="sticky top-0 z-20 -mx-4 border-b border-line bg-white px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <ul class="flex items-center gap-2 overflow-x-auto">
          <li v-for="filter in filters" :key="filter.to" class="shrink-0">
            <NuxtLink :to="filter.to" class="chip" :class="filter.active ? 'chip-active' : ''" :aria-current="filter.active ? 'page' : undefined">
              {{ filter.label }}
            </NuxtLink>
          </li>
        </ul>
      </nav>

      <template v-if="listedGifts.length">
        <p class="mt-5 text-[15px] text-muted tabular-nums">
          {{ listedGifts.length }} {{ listedGifts.length === 1 ? 'gift' : 'gifts' }}
        </p>
        <GiftGrid :gifts="listedGifts" :eager-count="5" dense class="mt-5" />
      </template>

      <div v-else class="mt-8 max-w-[60ch] rounded bg-mist p-6">
        <h2 class="text-[24px] leading-tight">We’re still picking gifts for this section</h2>
        <p class="mt-2 text-[16px] leading-relaxed text-ink/75">Until then, the full catalogue is the best place to look.</p>
        <NuxtLink to="/gifts" class="btn-primary mt-5">See all gifts</NuxtLink>
      </div>

      <section v-if="listedGuides.length" class="mt-16">
        <h2 class="section-title">Guides in this section</h2>
        <ul class="mt-6 grid gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          <li v-for="item in listedGuides" :key="item.id" class="border-b border-line py-4">
            <GuideCard :guide="item" />
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
