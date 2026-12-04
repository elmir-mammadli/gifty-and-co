import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'

/** The brand card people see when a link is shared: product wall, white scrim, logo, title, site name. */
export interface OgCard {
  title: string
  /** Small line above the title, e.g. "Gifts for men · Tech & Gadgets" */
  label?: string
  /** Product pictures (data URIs). They fill the wall behind the text. */
  images: string[]
  site: string
}

const W = 1200
const H = 630
// Bundled files come back as a Buffer in development but a plain Uint8Array in production, so normalise
const asset = async (name: string) => Buffer.from((await useStorage('assets:server').getItemRaw(`og/${name}`)) as Uint8Array)
const dataUri = (buf: Buffer, type = 'image/png') => `data:${type};base64,${buf.toString('base64')}`

type Node = { type: string; props: Record<string, any> }
const h = (type: string, style: Record<string, any>, children?: any, extra: Record<string, any> = {}): Node => ({
  type,
  props: { style: { display: 'flex', ...style }, children, ...extra }
})

/** A picture bundled with the site (server/assets/og) as a data URI. */
export async function bundledPicture(name: string) {
  return dataUri(await asset(name))
}

/** Fetch a remote picture and return it as a data URI, or null when it cannot be used. */
export async function pictureAsDataUri(url: string): Promise<string | null> {
  try {
    const allowed = /^https:\/\/(m\.media-amazon\.com|a\.storyblok\.com)\//
    if (!allowed.test(url)) return null
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) })
    if (!res.ok) return null
    const type = res.headers.get('content-type') ?? ''
    if (!/^image\/(jpeg|png)/.test(type)) return null
    return dataUri(Buffer.from(await res.arrayBuffer()), type.split(';')[0])
  } catch {
    return null
  }
}

export async function renderOgCard(card: OgCard): Promise<Buffer> {
  const [display, text, logo] = await Promise.all([asset('bricolage-800.woff'), asset('hanken-600.woff'), asset('logo.png')])

  // A wall of 3 x 3 tiles. With few pictures we repeat them so the wall is always full.
  const pictures = card.images.length ? card.images : []
  const tiles: Node[] = []
  const xs = [585, 795, 1005]
  const ys = [-40, 170, 380, 590]
  let n = 0
  for (const y of ys) {
    for (const x of xs) {
      const src = pictures.length ? pictures[n % pictures.length] : null
      tiles.push(
        h(
          'div',
          {
            position: 'absolute', left: x, top: y, width: 180, height: 180,
            background: '#FFFFFF', border: '1px solid #E3E1DA', borderRadius: 14,
            alignItems: 'center', justifyContent: 'center', padding: 12,
            transform: `rotate(${n % 2 ? 3 : -3}deg)`
          },
          src ? h('img', { width: 154, height: 154, objectFit: 'contain' }, undefined, { src, width: 154, height: 154 }) : undefined
        )
      )
      n++
    }
  }

  const size = card.title.length <= 38 ? 66 : card.title.length <= 64 ? 56 : 48

  const tree = h(
    'div',
    { width: W, height: H, position: 'relative', background: '#F4F3EF', fontFamily: 'Hanken' },
    [
      ...tiles,
      // White scrim so text reads, while the product wall stays visible on the right
      h('div', {
        position: 'absolute', left: 0, top: 0, width: W, height: H,
        backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.97) 46%, rgba(255,255,255,0.7) 49%, rgba(255,255,255,0.1) 100%)'
      }),
      h('img', { position: 'absolute', left: 64, top: 52 }, undefined, { src: dataUri(logo), width: 330, height: 43 }),
      h(
        'div',
        { position: 'absolute', left: 64, top: 150, width: 500, height: 340, flexDirection: 'column', justifyContent: 'center' },
        [
          card.label
            ? h('div', { fontSize: 26, fontWeight: 600, color: '#7A5600', marginBottom: 18 }, card.label)
            : h('div', {}),
          h('div', { fontFamily: 'Bricolage', fontSize: size, lineHeight: 1.04, color: '#141414' }, card.title)
        ]
      ),
      h('div', { position: 'absolute', left: 64, bottom: 92, width: 72, height: 8, background: '#F2B426' }),
      h('div', { position: 'absolute', left: 64, bottom: 44, fontSize: 28, fontWeight: 600, color: '#141414' }, card.site)
    ]
  )

  const svg = await satori(tree as any, {
    width: W,
    height: H,
    fonts: [
      { name: 'Bricolage', data: display, weight: 800, style: 'normal' },
      { name: 'Hanken', data: text, weight: 600, style: 'normal' }
    ]
  })
  return new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng()
}
