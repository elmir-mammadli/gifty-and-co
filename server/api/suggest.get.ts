import { categories } from '../../utils/categories'
import { occasionList } from '../../utils/occasions'
import { hiddenGuides } from '../../utils/hiddenGuides'
import { productImage } from '../../utils/productImages'

/**
 * /api/suggest?q=coff  ->  search-as-you-type suggestions for the header search box.
 * The index (guides, gifts, sections, occasions) is built from Storyblok and cached for 10 minutes;
 * each request only filters it, so typing stays fast however many guides there are.
 */

interface Entry {
  /** Text shown and matched */
  title: string
  /** Where it leads: a page path, or a gift id for the quick-view dialog */
  path?: string
  gift?: string
  /** Second line, e.g. "For him · Tech & Gadgets" */
  note?: string
  image?: string
  /** Lower-cased words of the title, for prefix matching */
  words: string[]
  text: string
  /** Ranks a main section above its sub-sections when both match equally */
  boost?: number
}

const normalise = (value: string) =>
  value.toLowerCase().replace(/[’']/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()

const entry = (title: string, rest: Omit<Entry, 'title' | 'words' | 'text'>, extra = ''): Entry => {
  const text = normalise(`${title} ${extra}`)
  return { title, ...rest, text, words: text.split(' ') }
}

const audienceLabel: Record<string, string> = { men: 'For him', women: 'For her', kids: 'For kids', pets: 'For pets', anyone: 'For anyone' }

const buildIndex = defineCachedFunction(
  async (token: string) => {
    const stories: any[] = []
    try {
      for (let page = 1; page <= 100; page++) {
        const data = await $fetch<any>('https://api.storyblok.com/v1/cdn/stories', {
          query: { token, version: 'published', starts_with: 'blog/', per_page: 100, page }
        })
        stories.push(...data.stories)
        if (data.stories.length < 100) break
      }
    } catch (error: any) {
      // Without Storyblok, sections and occasions still work; guides and gifts come back on the next build
      console.error('search index: Storyblok unavailable', error?.statusCode ?? error?.message)
    }

    const guides: Entry[] = []
    const gifts = new Map<string, Entry>()
    const vocabulary = new Map<string, number>()
    const count = (text: string) => {
      for (const word of normalise(text).split(' ')) {
        if (word.length >= 3 && !/^\d+$/.test(word)) vocabulary.set(word, (vocabulary.get(word) ?? 0) + 1)
      }
    }

    for (const story of stories) {
      if (hiddenGuides.has(story.full_slug)) continue
      const content = story.content ?? {}
      const [, audience, section] = story.full_slug.split('/')
      const category = categories.find((c) => c.slug === audience)
      const sub = category?.subcategories.find((s) => s.slug === section)
      const note = [audienceLabel[audience], sub?.label].filter(Boolean).join(' · ')
      const title = content.header || story.name
      guides.push(entry(title, { path: `/${story.full_slug}`, note }, `${note} ${content.perex ?? ''}`))
      count(title)

      for (const blok of content.body ?? []) {
        if (blok.component !== 'BlogItem' || !blok.header) continue
        const url = blok.button?.url || blok.button?.cached_url || ''
        const id = url.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1]?.toUpperCase()
        if (!id || gifts.has(id)) continue
        gifts.set(id, entry(blok.header, { gift: id, note: title, image: blok.img?.filename || productImage(url) || undefined }))
        count(blok.header)
      }
    }

    const sections: Entry[] = []
    for (const category of categories) {
      const label = audienceLabel[category.slug] ?? category.title
      sections.push(entry(category.title, { path: `/blog/${category.slug}`, note: 'Section', boost: 1 }, label))
      for (const sub of category.subcategories) {
        sections.push(entry(`${sub.label}`, { path: `/blog/${category.slug}/${sub.slug}`, note: label }, `${label} ${category.title}`))
      }
    }

    const occasions = occasionList.map((o) =>
      entry(`${o.name} gifts`, { path: `/gifts?q=${encodeURIComponent(o.query)}`, note: o.note }, o.query)
    )

    // The most used words, for completing a half-typed word ("coff" -> "coffee")
    const words = [...vocabulary.entries()].sort((a, b) => b[1] - a[1]).map(([word]) => word)

    return { guides, gifts: [...gifts.values()], sections, occasions, words }
  },
  { maxAge: 600, name: 'search-index-v3', getKey: () => 'all' }
)

// Words that say nothing about what someone wants
const FILLER = new Set(['gift', 'gifts', 'for', 'the', 'a', 'an', 'and', 'to', 'of', 'my', 'your', 'best', 'ideas', 'idea'])
// Everyday words people type for the words the site uses
const SAME: Record<string, string[]> = {
  dad: ['father', 'dads'], father: ['dad'], mom: ['mother', 'mum', 'moms'], mum: ['mother', 'mom'], mother: ['mom'],
  him: ['men', 'man', 'boyfriend', 'husband'], her: ['women', 'woman', 'girlfriend', 'wife'], men: ['him'], women: ['her'],
  xmas: ['christmas'], bf: ['boyfriend'], gf: ['girlfriend'], kid: ['kids', 'child'], dog: ['dogs'], cat: ['cats']
}
const matches = (item: Entry, term: string) =>
  [term, ...(SAME[term] ?? [])].some((t) => item.words.some((word) => word.startsWith(t)))

/** 3: the title starts with the query, 2: every query word starts a title word, 1: every word appears somewhere. */
function score(item: Entry, query: string, terms: string[]) {
  if (item.text.startsWith(query)) return 3
  if (terms.every((term) => matches(item, term))) return 2
  if (terms.every((term) => item.text.includes(term))) return 1
  return 0
}

function best(items: Entry[], query: string, terms: string[], limit: number) {
  return items
    .map((item) => ({ item, points: score(item, query, terms) }))
    .filter((hit) => hit.points > 0)
    .sort((a, b) => b.points - a.points || (b.item.boost ?? 0) - (a.item.boost ?? 0) || a.item.title.length - b.item.title.length)
    .slice(0, limit)
    .map(({ item }) => ({ title: item.title, path: item.path, gift: item.gift, note: item.note, image: item.image }))
}

export default defineEventHandler(async (event) => {
  const query = normalise(String(getQuery(event).q ?? '')).slice(0, 60)
  if (query.length < 2) return { completions: [], guides: [], gifts: [], sections: [], occasions: [] }

  const index = await buildIndex(useRuntimeConfig(event).storyblokToken as string)
  const typed = query.split(' ')
  const last = typed[typed.length - 1]
  const head = typed.slice(0, -1).join(' ')
  const meaningful = typed.filter((term) => !FILLER.has(term))
  const terms = meaningful.length ? meaningful : typed

  // Finish the word being typed, keeping the words before it
  const completions = index.words
    .filter((word) => word.startsWith(last) && word !== last)
    .slice(0, 3)
    .map((word) => (head ? `${head} ${word}` : word))

  setResponseHeader(event, 'Cache-Control', 'public, max-age=300')
  return {
    completions,
    sections: best(index.sections, query, terms, 2),
    occasions: best(index.occasions, query, terms, 2),
    guides: best(index.guides, query, terms, 4),
    gifts: best(index.gifts, query, terms, 4)
  }
})
