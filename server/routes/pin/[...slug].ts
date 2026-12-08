import { productImage } from '../../../utils/productImages'
import { renderPinCard, pictureAsDataUri } from '../../utils/ogCard'

/**
 * /pin/<story path>.png?v=1|2|3  ->  1000x1500 Pinterest pin for that guide.
 * Each layout uses a different run of the guide's products, so repeat pins of one guide look different.
 */
const labels: Record<string, string> = { men: 'Gifts for him', women: 'Gifts for her', kids: 'Gifts for kids', pets: 'For pet lovers', anyone: 'Gift ideas' }
const counts: Record<number, number> = { 1: 4, 2: 6, 3: 4 }

const pinFor = defineCachedFunction(
  async (path: string, variant: number, site: string, token: string) => {
    if (!/^[a-z0-9\-/]+$/.test(path)) throw createError({ statusCode: 404 })
    const story = await $fetch<any>(`https://api.storyblok.com/v1/cdn/stories/blog/${path}`, {
      query: { version: 'published', token }
    }).catch(() => null)
    if (!story?.story) throw createError({ statusCode: 404 })
    const content = story.story.content ?? {}
    const title = content.header || story.story.name
    const items = (content.body ?? []).filter((blok: any) => blok.component === 'BlogItem')
    const all = items.map((blok: any) => blok.img?.filename || productImage(blok.button?.url || blok.button?.cached_url || '')).filter(Boolean) as string[]
    // Variant 1 starts at the first product, 2 a third of the way in, 3 two thirds in
    const start = Math.floor(((variant - 1) * all.length) / 3)
    const wanted = [...all.slice(start), ...all.slice(0, start)].slice(0, counts[variant] + 3)
    const loaded = ((await Promise.all(wanted.map(pictureAsDataUri))).filter(Boolean) as string[]).slice(0, counts[variant])
    const count = items.length
    const label = [labels[path.split('/')[0]], count >= 5 ? `${count} ideas` : ''].filter(Boolean).join(' · ')
    return (await renderPinCard({ title, label, images: loaded, site, variant })).toString('base64')
  },
  { name: 'pin-card-v2', maxAge: 60 * 60 * 24 * 7, swr: true, getKey: (path: string, variant: number) => `${path}:${variant}` }
)

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const path = decodeURIComponent(getRouterParam(event, 'slug') ?? '').replace(/\.png$/, '')
  const variant = Math.min(3, Math.max(1, Number(getQuery(event).v) || 1))
  const png = await pinFor(path, variant, config.public.siteUrl as string, config.storyblokToken as string)
  setHeader(event, 'Content-Type', 'image/png')
  setHeader(event, 'Cache-Control', 'public, max-age=604800')
  return Buffer.from(png, 'base64')
})
