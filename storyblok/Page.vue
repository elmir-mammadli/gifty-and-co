<script setup lang="ts">
import type { Guide } from '~/composables/useGuides'

/** A full gift guide: intro, the list of gifts, and a sticky side rail. */
const props = defineProps<{
  blok: Record<string, any>
  guide?: Guide
}>()

const { data: guides } = await useGuides()

// Gifts are numbered by their position among gifts only, so other
// blocks in the body never throw the numbering off.
const body = computed<any[]>(() => props.blok.body ?? [])
// Pictures for the header: the guide's own products, falling back to its cover picture
const collage = computed(() => {
  const products = (props.guide?.gifts ?? []).map((gift) => gift.image).filter(Boolean)
  const cover = props.blok.image?.filename || props.guide?.image || ''
  return products.length >= 2 ? products.slice(0, 4) : [cover].filter(Boolean)
})
const gifts = computed(() => body.value.filter((item) => item.component === 'BlogItem'))
const giftOrder = (uid: string) => gifts.value.findIndex((item) => item._uid === uid)

const published = computed(() => formatGuideDate(props.guide?.date ?? props.blok.date?.replace(' ', 'T') ?? null))

const meta = computed(() =>
  [
    props.blok.author ? `By ${props.blok.author}` : '',
    published.value,
    props.blok.readTime ? `${props.blok.readTime} min read` : '',
    gifts.value.length ? `${gifts.value.length} ${gifts.value.length === 1 ? 'gift' : 'gifts'}` : ''
  ].filter(Boolean)
)

const breadcrumbs = computed(() => {
  const items: Array<{ label: string; to?: string }> = [{ label: 'Home', to: '/' }]
  const category = findCategory(props.guide?.category)
  if (category) {
    items.push({ label: category.title, to: `/blog/${category.slug}` })
    if (props.guide?.subcategory) {
      items.push({
        label: subcategoryLabel(category.slug, props.guide.subcategory),
        to: `/blog/${category.slug}/${props.guide.subcategory}`
      })
    }
  } else {
    items.push({ label: 'Gift guides', to: '/guides' })
  }
  return items
})

// Prefer guides from the same section, then fill up with the newest
const related = computed(() => {
  const others = guides.value.filter((item) => item.id !== props.guide?.id)
  const same = others.filter(
    (item) => props.guide?.category && item.category === props.guide.category
  )
  const rest = others.filter((item) => !same.includes(item))
  return [...same, ...rest].slice(0, 5)
})

const copied = ref(false)
const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div v-editable="blok">
    <header class="bg-sun">
      <div class="container-site grid gap-8 py-8 lg:grid-cols-[1fr_300px] lg:items-center lg:gap-16 lg:py-12">
        <div>
          <Breadcrumbs :items="breadcrumbs" />
          <h1 class="mt-4 max-w-[20ch] text-[38px] leading-none sm:text-[52px] lg:text-[64px]">{{ blok.header }}</h1>
          <p v-if="blok.perex" class="mt-5 max-w-[60ch] text-[18px] font-medium leading-relaxed sm:text-[20px]">{{ blok.perex }}</p>
          <div class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] font-medium">
            <span v-for="part in meta" :key="part" class="tabular-nums">{{ part }}</span>
            <button type="button" class="font-bold underline decoration-2 underline-offset-4" @click="copyLink">
              <span aria-live="polite">{{ copied ? 'Link copied' : 'Copy link' }}</span>
            </button>
          </div>
        </div>
        <GuideCollage v-if="collage.length" :images="collage" class="hidden lg:grid" />
      </div>
    </header>

    <div class="container-site mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
      <div class="min-w-0">
        <template v-for="item in body" :key="item._uid">
          <StoryblokComponent
            v-if="item.component === 'BlogItem'"
            :blok="item"
            :order="giftOrder(item._uid)"
          />
          <StoryblokComponent v-else :blok="item" />
        </template>

        <p v-if="!gifts.length" class="rounded bg-mist p-6 text-[17px]">
          We’re still adding gifts to this guide. Check back soon.
        </p>

        <p class="mt-8 border-t border-line pt-5 text-[14px] leading-relaxed text-muted">
          The buttons in this guide are Amazon affiliate links. If you buy through them, we earn a small commission
          at no extra cost to you.
        </p>
      </div>

      <aside class="lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto">
        <nav v-if="gifts.length > 1" aria-labelledby="toc-heading" class="mb-10 rounded bg-mist p-5">
          <h2 id="toc-heading" class="text-[20px] leading-tight">In this guide</h2>
          <ol class="mt-3 space-y-1">
            <li v-for="(gift, index) in gifts" :key="gift._uid">
              <a :href="`#gift-${index + 1}`" class="flex gap-2 py-1.5 text-[15px] font-medium leading-snug hover:underline">
                <span class="tabular-nums text-muted">{{ index + 1 }}.</span>
                <span class="line-clamp-2">{{ gift.header }}</span>
              </a>
            </li>
          </ol>
        </nav>

        <section v-if="related.length" aria-labelledby="related-heading">
          <h2 id="related-heading" class="text-[20px] leading-tight">More gift guides</h2>
          <ul class="mt-2">
            <li v-for="item in related" :key="item.id" class="border-b border-line py-3.5 last:border-b-0">
              <GuideCard :guide="item" />
            </li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>
