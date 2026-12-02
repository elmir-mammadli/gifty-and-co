import type { Guide } from '~/composables/useGuides'

/** One product, merged across every guide that recommends it. */
export interface Gift {
  id: string
  /** Other ids this product is known by (the same item linked with a different Amazon code) */
  aliases: string[]
  title: string
  image: string
  /** HTML from the CMS */
  description: string
  /** Amazon affiliate link */
  url: string
  interests: Array<{ category: string; slug: string; label: string }>
  guides: Array<{ title: string; path: string }>
}

/** Stable id: the Amazon product code when the link has one, otherwise the title. */
export function giftId(url: string | undefined, title: string) {
  const asin = url?.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1]
  if (asin) return asin.toUpperCase()
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
}

/** Flatten guides into a de-duplicated product catalogue, newest guide first. */
export function collectGifts(guides: Guide[]): Gift[] {
  const byId = new Map<string, Gift>()
  const byTitle = new Map<string, Gift>()
  const normalise = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

  for (const guide of guides) {
    for (const item of guide.gifts) {
      if (!item.url) continue
      const id = giftId(item.url, item.title)
      // The same product can be linked under two Amazon codes; treat a matching name as the same gift
      let gift = byId.get(id) ?? byTitle.get(normalise(item.title))
      if (!gift) {
        gift = { id, aliases: [], title: item.title, image: item.image, description: item.description, url: item.url, interests: [], guides: [] }
        byTitle.set(normalise(item.title), gift)
      } else if (gift.id !== id && !gift.aliases.includes(id)) {
        gift.aliases.push(id)
      }
      byId.set(id, gift)
      if (!gift.guides.some((entry) => entry.path === guide.path || entry.title === guide.title)) {
        gift.guides.push({ title: guide.title, path: guide.path })
      }
      if (guide.category && guide.subcategory) {
        const exists = gift.interests.some(
          (entry) => entry.category === guide.category && entry.slug === guide.subcategory
        )
        if (!exists) {
          gift.interests.push({
            category: guide.category,
            slug: guide.subcategory,
            label: subcategoryLabel(guide.category, guide.subcategory)
          })
        }
      }
    }
  }

  return [...new Set(byId.values())]
}

/** Look a gift up by its id or any of its aliases. */
export function findGift(gifts: Gift[], id: string | null | undefined) {
  if (!id) return null
  return gifts.find((gift) => gift.id === id || gift.aliases.includes(id)) ?? null
}

export interface GiftFilters {
  category?: string
  interest?: string
  query?: string
}

export function filterGifts(gifts: Gift[], { category, interest, query }: GiftFilters) {
  const terms = (query ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  return gifts.filter((gift) => {
    if (category && !gift.interests.some((entry) => entry.category === category)) return false
    if (interest && !gift.interests.some((entry) => entry.slug === interest && (!category || entry.category === category))) return false
    if (!terms.length) return true
    const haystack = [gift.title, gift.description, ...gift.interests.map((entry) => entry.label), ...gift.guides.map((entry) => entry.title)]
      .join(' ')
      .toLowerCase()
    return terms.every((term) => haystack.includes(term))
  })
}

/** Link that opens Pinterest's "save pin" page for a gift or guide. */
export function pinterestUrl(pageUrl: string, image: string, description: string) {
  const params = new URLSearchParams({ url: pageUrl, media: image, description })
  return `https://www.pinterest.com/pin/create/button/?${params.toString()}`
}
