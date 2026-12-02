export interface Subcategory {
  label: string
  /** Storyblok folder slug under blog/<category>/ */
  slug: string
}

export interface Category {
  slug: string
  label: string
  title: string
  /** Short name used where the site asks who a gift is for, e.g. "Him". Missing for non-audiences. */
  short?: string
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
    short: 'Him',
    blurb: 'For dads, husbands, brothers and the friend who says he needs nothing',
    subcategories: [
      { label: 'Birthday', slug: 'birthday' },
      { label: 'Tech & Gadgets', slug: 'tech-and-gadgets' },
      { label: 'Grooming & Personal Care', slug: 'grooming-personal-care' },
      { label: 'Outdoor & Sports Gear', slug: 'outdoor-sports-gear' },
      { label: 'Home & Hobbies', slug: 'home-hobbies' },
      { label: 'Entertainment & Media', slug: 'entertainment-and-media' },
      { label: 'Food & Drink', slug: 'food-drink' },
      { label: 'Fitness & Wellness', slug: 'fitness-wellness' },
      { label: 'Cars & Tools', slug: 'cars-tools' },
      { label: 'Style & Accessories', slug: 'style-accessories' },
      { label: 'Travel', slug: 'travel' },
      { label: 'Gaming', slug: 'gaming' }
    ]
  },
  {
    slug: 'women',
    label: 'Women',
    title: 'Gifts for women',
    short: 'Her',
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
    short: 'Kids',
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
    slug: 'pets',
    label: 'Pets',
    title: 'Gifts for pets',
    short: 'Pets',
    blurb: 'For dogs, cats and the people who spoil them',
    subcategories: [
      { label: 'Toys & Chews', slug: 'toys-chews' },
      { label: 'Treats & Food', slug: 'treats-food' },
      { label: 'Beds & Comfort', slug: 'beds-comfort' },
      { label: 'Walks & Travel', slug: 'walks-travel' },
      { label: 'Pet Lovers', slug: 'pet-lovers' }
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

/** Who a gift can be for: him, her, kids and pets. The homepage, finder and navigation are built from these. */
export const audiences = categories.filter((category) => category.short)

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
