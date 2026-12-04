import { productImage } from '../../../utils/productImages'
import { renderOgCard, pictureAsDataUri, bundledPicture } from '../../utils/ogCard'

/**
 * /og/<story path>.png  ->  1200x630 share card for that guide.
 * /og/default.png       ->  the card for every other page.
 */
const labels: Record<string, string> = { men: 'Gifts for men', women: 'Gifts for women', kids: 'Gifts for kids', pets: 'Gifts for pets', anyone: 'Gifts for anyone' }
const pretty = (slug: string) => slug.replace(/-and-/g, ' & ').replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

/** Cached as a base64 string: the cache stores JSON, which would mangle a raw Buffer. */
const cardFor = defineCachedFunction(
  async (path: string, site: string, token: string) => {

    let title = 'Good gifts, already picked'
    let label = 'Gift ideas for everyone'
    let pictures: string[] = []

    if (path === '_demo' && import.meta.dev) {
      // Development only: sample data so the card can be checked without a Storyblok token
      title = 'Tech gifts for him that work right out of the box'
      label = 'Gifts for men · Tech & Gadgets'
      pictures = ['61UysjAXuXL', '817xaonDF5L', '717gHLGDGzL', '71kzInVwzgL', '61XhIMYcLAL', '81wqiCi4lYL'].map(
        (id) => `https://m.media-amazon.com/images/I/${id}._AC_SL1500_.jpg`
      )
    } else if (path !== 'default' && /^[a-z0-9\-/]+$/.test(path)) {
      const story = await $fetch<any>(`https://api.storyblok.com/v1/cdn/stories/blog/${path}`, {
        query: { version: 'published', token }
      }).catch(() => null)
      if (!story?.story) throw createError({ statusCode: 404 })
      const content = story.story.content ?? {}
      title = content.header || story.story.name
      const [audience, section] = path.split('/')
      label = [labels[audience], section && path.split('/').length > 2 ? pretty(section) : ''].filter(Boolean).join(' · ')
      pictures = (content.body ?? [])
        .filter((blok: any) => blok.component === 'BlogItem')
        .map((blok: any) => blok.img?.filename || productImage(blok.button?.url || blok.button?.cached_url || ''))
        .filter(Boolean)
        .slice(0, 9)
    }

    const loaded =
      path === 'default'
        ? await Promise.all(['dept-tech-and-gadgets.png', 'dept-birthday.png', 'dept-food-drink.png'].map(bundledPicture))
        : ((await Promise.all(pictures.map(pictureAsDataUri))).filter(Boolean) as string[])
    return (await renderOgCard({ title, label, images: loaded, site })).toString('base64')
  },
  { name: 'og-card-v3', maxAge: 60 * 60 * 24, swr: true, getKey: (path: string) => path }
)

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const path = decodeURIComponent(getRouterParam(event, 'slug') ?? 'default.png').replace(/\.png$/, '')
  const png = await cardFor(path, config.public.siteUrl as string, config.storyblokToken as string)
  setHeader(event, 'Content-Type', 'image/png')
  setHeader(event, 'Cache-Control', 'public, max-age=86400')
  return Buffer.from(png, 'base64')
})
