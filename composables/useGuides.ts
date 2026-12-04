import type { ISbStoryData } from '@storyblok/vue'
import { productImage } from '~/utils/productImages'

/** A gift guide, reduced to what lists and cards need. */
export interface Guide {
  id: string
  title: string
  /** Storyblok full_slug, e.g. blog/men/birthday/some-guide */
  slug: string
  path: string
  image: string
  category: string | null
  subcategory: string | null
  date: string | null
  readTime: number | null
  perex: string
  trending: boolean
  /** The gifts recommended in the guide, in order */
  gifts: GuideGift[]
}

export interface GuideGift {
  uid: string
  title: string
  image: string
  description: string
  url: string
}

export function toGuide(story: ISbStoryData): Guide {
  const content = (story.content ?? {}) as Record<string, any>
  const segments = story.full_slug.split('/').filter(Boolean)
  // blog/<category>/<subcategory>/<guide> or blog/<category>/<guide> or blog/<guide>
  const category = segments.length >= 3 ? segments[1] : null
  const subcategory = segments.length >= 4 ? segments[2] : null
  const rawDate: string | null = content.date || story.first_published_at || null

  const gifts: GuideGift[] = (content.body ?? [])
    .filter((blok: any) => blok.component === 'BlogItem')
    .map((blok: any) => {
      const url = blok.button?.url || blok.button?.cached_url || ''
      return {
        uid: blok._uid,
        title: blok.header ?? '',
        image: blok.img?.filename || productImage(url),
        description: blok.perex ?? '',
        url
      }
    })

  return {
    id: story.uuid,
    title: content.header || story.name,
    slug: story.full_slug,
    path: `/${story.full_slug}`,
    image: content.image?.filename || gifts.find((gift) => gift.image)?.image || '',
    category,
    subcategory,
    date: rawDate ? rawDate.replace(' ', 'T') : null,
    readTime: Number(content.readTime) || null,
    perex: content.perex ?? '',
    trending: Boolean(content.trending) || category === 'trending',
    gifts
  }
}

/**
 * Test posts that still live in Storyblok but must not show on the site.
 * Remove a line to bring a post back. A guide listed here also returns a 404.
 */
const hiddenGuides = new Set([
  'blog/men/tech-and-gadgets/best-tech-gadgets-for-men-2024',
  'blog/men/tech-and-gadgets/best-tech-gifts-for-men-this-year',
  'blog/10-best-gift-for-men-at-her-30s',
  'blog/10-best-gift-for-men-at-his-60s',
  'blog/10-best-gift-for-men-at-his-60s-birthday-test',
  'blog/men/birthday/10-best-gift-for-men-at-his-60s-birthday-test-1',
  'blog/men/birthday/10-best-gift-for-men-at-his-60s-birthday-test-2',
  'blog/men/entertainment-and-media/entertainment-media-test-blogpost',
  'blog/men/grooming-personal-care/grooming-personal-care-test-blogpost',
  'blog/men/home-hobbies/home-hobbies-test-blogpost',
  'blog/men/outdoor-sports-gear/outdoor-sports-gear-test-blogpost',
  'blog/men/tech-and-gadgets/tech-gadgets-test-blogpost',
  'blog/men/tech-and-gadgets/tech-gadgets-test-blogpost-1',
  'blog/men/tech-and-gadgets/tech-gadgets-test-blogpost-2',
  'blog/men/tech-and-gadgets/tech-gadgets-test-blogpost-3',
  'blog/trending/best-30-gifts-for-infants-if-you-don-t-know-what-to-buy-trending'
])

/**
 * All gift guides, fetched once per request on the server and shared
 * between every component that needs them.
 */
export function useGuides() {
  const { getStories } = useStoryblokCache()

  return useAsyncData<Guide[]>(
    'guides',
    async () => {
      const stories = await getStories({ starts_with: 'blog/', per_page: 100 })
      return stories
        .filter((story) => !hiddenGuides.has(story.full_slug))
        .map(toGuide)
        .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    },
    { default: () => [] }
  )
}

export function formatGuideDate(date: string | null) {
  if (!date) return ''
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
  })
}

/** Case-insensitive match against title, intro, category and gift names. */
export function searchGuides(guides: Guide[], query: string) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return guides
  return guides.filter((guide) => {
    const haystack = [guide.title, guide.perex, guide.category, guide.subcategory, ...guide.gifts.map((gift) => gift.title)]
      .join(' ')
      .toLowerCase()
    return terms.every((term) => haystack.includes(term))
  })
}
