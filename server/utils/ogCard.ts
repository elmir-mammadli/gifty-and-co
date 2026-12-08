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
      h('img', { position: 'absolute', left: 64, top: 46 }, undefined, { src: dataUri(logo), width: 300, height: 60 }),
      h(
        'div',
        { position: 'absolute', left: 64, top: 150, width: 500, height: 340, flexDirection: 'column', justifyContent: 'center' },
        [
          card.label
            ? h('div', { fontSize: 26, fontWeight: 600, color: '#A24A08', marginBottom: 18 }, card.label)
            : h('div', {}),
          h('div', { fontFamily: 'Bricolage', fontSize: size, lineHeight: 1.04, color: '#141414' }, card.title)
        ]
      ),
      h('div', { position: 'absolute', left: 64, bottom: 92, width: 72, height: 8, background: '#F2852B' }),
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

/** A tall Pinterest pin (1000 x 1500). Three layouts, so one guide can be pinned several times without repeating itself. */
export interface PinCard {
  title: string
  label?: string
  images: string[]
  site: string
  /** 1, 2 or 3 */
  variant: number
}

const PW = 1000
const PH = 1500

const tile = (src: string | undefined, left: number, top: number, size: number, rotate = 0): Node =>
  h(
    'div',
    {
      position: 'absolute', left, top, width: size, height: size, boxSizing: 'border-box',
      background: '#FFFFFF', borderRadius: 18, alignItems: 'center', justifyContent: 'center',
      padding: Math.round(size * 0.07), transform: rotate ? `rotate(${rotate}deg)` : undefined,
      boxShadow: '0 6px 24px rgba(42,26,36,0.12)'
    },
    src ? h('img', { objectFit: 'contain' }, undefined, { src, width: Math.round(size * 0.86) - 1, height: Math.round(size * 0.86) - 1 }) : undefined
  )

export async function renderPinCard(card: PinCard): Promise<Buffer> {
  const [display, text, logo] = await Promise.all([asset('bricolage-800.woff'), asset('hanken-600.woff'), asset('logo.png')])
  const pics = card.images
  const pic = (i: number) => (pics.length ? pics[i % pics.length] : undefined)
  const titleSize = card.title.length <= 40 ? 84 : card.title.length <= 70 ? 70 : 60
  const brand = (left: number, top: number) => h('img', { position: 'absolute', left, top }, undefined, { src: dataUri(logo), width: 260, height: 52 })
  const titleBlock = (top: number, color: string, labelColor: string, height: number) =>
    h('div', { position: 'absolute', left: 70, top, width: PW - 140, height, flexDirection: 'column', justifyContent: 'center' }, [
      card.label ? h('div', { fontSize: 34, fontWeight: 600, color: labelColor, marginBottom: 20 }, card.label) : h('div', {}),
      h('div', { fontFamily: 'Bricolage', fontSize: titleSize, lineHeight: 1.02, color }, card.title)
    ])
  const footer = (color: string) => h('div', { position: 'absolute', left: 70, bottom: 56, fontSize: 34, fontWeight: 600, color }, card.site)

  let children: Node[]
  if (card.variant === 2) {
    // Six products on cream at the top, the title on orange below
    const size = 270
    const xs = [70, 365, 660]
    children = [
      h('div', { position: 'absolute', left: 0, top: 0, width: PW, height: PH, background: '#FAF3EC' }),
      ...[0, 1, 2, 3, 4, 5].map((i) => tile(pic(i), xs[i % 3], i < 3 ? 70 : 370, size, i % 2 ? 2 : -2)),
      h('div', { position: 'absolute', left: 0, top: 700, width: PW, height: PH - 700, background: '#F2852B' }),
      titleBlock(760, '#2A1A24', '#2A1A24', 520),
      brand(70, 1340),
      h('div', { position: 'absolute', right: 70, bottom: 64, fontSize: 30, fontWeight: 600, color: '#2A1A24' }, card.site)
    ]
  } else if (card.variant === 3) {
    // One big product with three small ones, the title on plum ink
    children = [
      h('div', { position: 'absolute', left: 0, top: 0, width: PW, height: PH, background: '#2A1A24' }),
      tile(pic(0), 70, 110, 560, -2),
      tile(pic(1), 660, 110, 270, 3),
      tile(pic(2), 660, 400, 270, -3),
      tile(pic(3), 400, 640, 250, 3),
      titleBlock(900, '#FFFFFF', '#FFC857', 420),
      h('div', { position: 'absolute', left: 70, bottom: 120, width: 90, height: 10, background: '#F2852B' }),
      footer('#FFFFFF')
    ]
  } else {
    // Title on white at the top, a 2 x 2 grid of products below
    const size = 340
    children = [
      h('div', { position: 'absolute', left: 0, top: 0, width: PW, height: PH, background: '#FFFFFF' }),
      brand(70, 64),
      titleBlock(150, '#2A1A24', '#A24A08', 450),
      h('div', { position: 'absolute', left: 0, top: 620, width: PW, height: PH - 620, background: '#FFEAD3' }),
      tile(pic(0), 120, 660, size, -2),
      tile(pic(1), 540, 660, size, 2),
      tile(pic(2), 120, 1035, size, 2),
      tile(pic(3), 540, 1035, size, -2),
      h('div', { position: 'absolute', left: 0, bottom: 0, width: PW, height: 90, background: '#F2852B', alignItems: 'center', justifyContent: 'center', fontSize: 34, fontWeight: 600, color: '#2A1A24' }, card.site)
    ]
  }

  const svg = await satori(h('div', { width: PW, height: PH, position: 'relative', fontFamily: 'Hanken' }, children) as any, {
    width: PW,
    height: PH,
    fonts: [
      { name: 'Bricolage', data: display, weight: 800, style: 'normal' },
      { name: 'Hanken', data: text, weight: 600, style: 'normal' }
    ]
  })
  return new Resvg(svg, { fitTo: { mode: 'width', value: PW } }).render().asPng()
}
