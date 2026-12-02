export interface Subcategory {
  label: string
  /** Storyblok folder slug under blog/<category>/ */
  slug: string
}

export interface Category {
  slug: string
  label: string
  title: string
  blurb: string
  subcategories: Subcategory[]
}

/**
 * Site taxonomy. Slugs mirror the Storyblok folder structure
 * (blog/<category>/<subcategory>/<guide>).
 */
export const categories: Category[] = [
  {
    slug: 'men',
    label: 'Men',
    title: 'Gifts for men',
    blurb: 'For dads, husbands, brothers and the friend who says he needs nothing',
    subcategories: [
      { label: 'Birthday', slug: 'birthday' },
      { label: 'Tech & Gadgets', slug: 'tech-and-gadgets' },
      { label: 'Grooming & Personal Care', slug: 'grooming-personal-care' },
      { label: 'Outdoor & Sports Gear', slug: 'outdoor-sports-gear' },
      { label: 'Home & Hobbies', slug: 'home-hobbies' },
      { label: 'Entertainment & Media', slug: 'entertainment-and-media' }
    ]
  },
  {
    slug: 'women',
    label: 'Women',
    title: 'Gifts for women',
    blurb: 'For mums, wives, sisters and friends, from small treats to big gestures',
    subcategories: [
      { label: 'Beauty & Personal Care', slug: 'beauty-personal-care' },
      { label: 'Wellness & Relaxation', slug: 'wellness-relaxation' },
      { label: 'Home & Living', slug: 'home-living' },
      { label: 'Crafts & DIY', slug: 'crafts-diy' },
      { label: 'Tech & Gadgets', slug: 'tech-and-gadgets-women' }
    ]
  },
  {
    slug: 'kids',
    label: 'Kids',
    title: 'Gifts for kids',
    blurb: 'Toys, books and projects that outlast the wrapping paper',
    subcategories: [
      { label: 'Toys & Games', slug: 'toys-games' },
      { label: 'Outdoor Play', slug: 'outdoor-play' },
      { label: 'Tech for Kids', slug: 'tech-for-kids' },
      { label: 'Art & Creativity', slug: 'art-creativity' },
      { label: 'Books & Learning', slug: 'books-educational-materials' }
    ]
  },
  {
    slug: 'trending',
    label: 'Trending',
    title: 'Trending gifts',
    blurb: 'Gift ideas that are popular right now',
    subcategories: []
  }
]

/**
 * The audience the site leads with. Navigation, the homepage finder and
 * the interest tiles are built from this category. The others stay
 * reachable and show up in filters as soon as they hold gifts.
 */
export const primaryCategory = categories[0]

export const findCategory = (slug?: string | null) =>
  categories.find((category) => category.slug === slug)

const prettify = (slug: string) =>
  slug.replace(/-and-/g, ' & ').replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

export const categoryLabel = (slug?: string | null) =>
  slug ? (findCategory(slug)?.label ?? prettify(slug)) : ''

export const subcategoryLabel = (category?: string | null, slug?: string | null) => {
  if (!slug) return ''
  const match = findCategory(category)?.subcategories.find((sub) => sub.slug === slug)
  return match?.label ?? prettify(slug)
}
