#!/usr/bin/env node
/**
 * Pins gift guides to Pinterest, a few at a time.
 *   node --env-file=.env scripts/pinterest.mjs            # post the next PINS_PER_RUN pins (default 4)
 *   DRY_RUN=1 node --env-file=.env scripts/pinterest.mjs  # show what would be pinned, post nothing
 *
 * Each guide gets up to three pins, each with its own picture (/pin/<guide>.png?v=1..3), at least
 * 14 days apart. New guides go first; in the weeks before Christmas, Christmas guides go before those.
 * Pins link to the guide on our site, never straight to a shop.
 *
 * .env: STORYBLOK_TOKEN, NUXT_PUBLIC_SITE_ORIGIN, PINTEREST_ACCESS_TOKEN
 *   optional: PINTEREST_REFRESH_TOKEN + PINTEREST_APP_ID + PINTEREST_APP_SECRET (renews the 30-day token by itself)
 *             PINTEREST_SANDBOX=1 + PINTEREST_SANDBOX_TOKEN (apps with Trial access may only create pins in the sandbox)
 * State: ~/.fox-pinterest.json (what was pinned) and ~/.fox-pinterest-token.json (renewed tokens).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { execFileSync } from 'node:child_process'

const env = process.env
const DRY = env.DRY_RUN === '1'
const PER_RUN = Math.max(1, Math.min(10, Number(env.PINS_PER_RUN) || 4))
const ORIGIN = (env.NUXT_PUBLIC_SITE_ORIGIN || 'https://foxandribbon.com').replace(/\/$/, '')
const API = env.PINTEREST_SANDBOX === '1' ? 'https://api-sandbox.pinterest.com/v5' : 'https://api.pinterest.com/v5'
const STATE = `${homedir()}/.fox-pinterest${env.PINTEREST_SANDBOX === '1' ? '-sandbox' : ''}.json`
const TOKENS = `${homedir()}/.fox-pinterest-token.json`
const DAY = 86_400_000
const REPIN_AFTER = 14 * DAY
const MAX_VARIANTS = 3

const notify = (text) => {
  if (DRY) return console.log(`\n[telegram]\n${text}`)
  try { execFileSync('node', ['--env-file=.env', 'scripts/notify.mjs', text], { stdio: 'ignore' }) } catch {}
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { pins: {} }
const save = () => writeFileSync(STATE, JSON.stringify(state, null, 2))

// ---------- Pinterest access ----------
// The sandbox needs its own token (developers.pinterest.com → app → Generate token with "Sandbox" selected)
let token =
  env.PINTEREST_SANDBOX === '1'
    ? env.PINTEREST_SANDBOX_TOKEN
    : existsSync(TOKENS) ? JSON.parse(readFileSync(TOKENS, 'utf8')).access_token : env.PINTEREST_ACCESS_TOKEN

async function renewToken() {
  const refresh = (existsSync(TOKENS) && JSON.parse(readFileSync(TOKENS, 'utf8')).refresh_token) || env.PINTEREST_REFRESH_TOKEN
  if (!refresh || !env.PINTEREST_APP_ID || !env.PINTEREST_APP_SECRET) return false
  const res = await fetch('https://api.pinterest.com/v5/oauth/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.PINTEREST_APP_ID}:${env.PINTEREST_APP_SECRET}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh })
  })
  if (!res.ok) return false
  const data = await res.json()
  token = data.access_token
  writeFileSync(TOKENS, JSON.stringify({ access_token: data.access_token, refresh_token: data.refresh_token || refresh }), { mode: 0o600 })
  return true
}

async function pinterest(method, path, body, retried = false) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  })
  if (res.status === 401 && !retried && (await renewToken())) return pinterest(method, path, body, true)
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300)
    throw new Error(`Pinterest ${method} ${path} said ${res.status}: ${detail}`)
  }
  return res.json()
}

// ---------- Guides ----------
const hidden = new Set(
  [...readFileSync('utils/hiddenGuides.ts', 'utf8').matchAll(/'(blog\/[^']+)'/g)].map((match) => match[1])
)

async function guides() {
  const list = []
  for (let page = 1; page <= 50; page++) {
    const url = `https://api.storyblok.com/v1/cdn/stories?token=${env.STORYBLOK_TOKEN}&starts_with=blog/&per_page=100&page=${page}&version=published`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Storyblok said ${res.status}`)
    const data = await res.json()
    for (const story of data.stories) {
      if (hidden.has(story.full_slug)) continue
      const items = (story.content?.body ?? []).filter((blok) => blok.component === 'BlogItem')
      if (items.length < 5) continue
      list.push({
        slug: story.full_slug,
        title: story.content?.header || story.name,
        perex: (story.content?.perex || '').replace(/<[^>]+>/g, '').trim(),
        count: items.length,
        published: Date.parse(story.first_published_at || story.published_at || story.created_at) || 0
      })
    }
    if (data.stories.length < 100) break
  }
  return list
}

// ---------- Boards: named the way people search ----------
const BOARDS = {
  christmas: ['Christmas Gift Ideas', 'Christmas gift ideas for everyone on your list: him, her, kids, pets and the people who have everything.'],
  valentine: ['Valentine’s Day Gift Ideas', 'Valentine’s Day gifts for him, for her and for couples, picked so they get used.'],
  men: ['Gifts for Him', 'Gift ideas for men: dads, husbands, boyfriends, brothers and the guy who says he wants nothing.'],
  women: ['Gifts for Her', 'Gift ideas for women: moms, wives, girlfriends, sisters, grandmas and best friends.'],
  kids: ['Gifts for Kids', 'Gift ideas for kids and teens by age and interest, from toddlers to teenagers.'],
  pets: ['Gifts for Pet and Animal Lovers', 'Gifts for dog lovers, cat lovers and anyone who stops for every animal.'],
  couples: ['Gifts for Couples', 'Gifts for couples, newlyweds and parents to share.'],
  food: ['Gifts for Foodies', 'Gift ideas for people who cook, bake, grill and snack.'],
  work: ['Gifts for Coworkers and Boss', 'Office gifts for coworkers, bosses and teams.'],
  anyone: ['Gift Ideas for Anyone', 'Gift ideas for birthdays, holidays and every occasion in between.']
}

function boardKey(guide) {
  const text = guide.title.toLowerCase()
  if (/christmas|xmas|stocking|santa|advent/.test(text)) return 'christmas'
  if (/valentine/.test(text)) return 'valentine'
  const [, audience, section] = guide.slug.split('/')
  if (audience !== 'anyone') return BOARDS[audience] ? audience : 'anyone'
  if (section === 'couples' || section === 'wedding' || section === 'anniversary') return 'couples'
  if (section === 'food-drink') return 'food'
  if (section === 'co-workers') return 'work'
  return 'anyone'
}

let boardIds = null
async function boardId(key) {
  if (!boardIds) {
    boardIds = {}
    let bookmark
    do {
      const data = await pinterest('GET', `/boards?page_size=250${bookmark ? `&bookmark=${bookmark}` : ''}`)
      for (const board of data.items) boardIds[board.name] = board.id
      bookmark = data.bookmark
    } while (bookmark)
  }
  const [realName, description] = BOARDS[key]
  // The sandbox checks names against the real account, so demo boards get their own name
  const name = env.PINTEREST_SANDBOX === '1' ? `${realName} (demo)` : realName
  if (!boardIds[name]) {
    const board = await pinterest('POST', '/boards', { name, description, privacy: 'PUBLIC' })
    boardIds[name] = board.id
  }
  return boardIds[name]
}

// ---------- What to pin next ----------
function nextPins(all) {
  const now = Date.now()
  const christmasSeason = (() => {
    const d = new Date()
    return d.getUTCMonth() === 10 || (d.getUTCMonth() === 11 && d.getUTCDate() <= 22)
  })()
  const isChristmas = (guide) => /christmas|xmas|stocking|santa|advent/i.test(guide.title)
  const candidates = []
  for (const guide of all) {
    const done = state.pins[guide.slug] ?? []
    if (done.length >= MAX_VARIANTS) continue
    const last = Math.max(0, ...done.map((pin) => pin.at))
    if (done.length && now - last < REPIN_AFTER) continue
    candidates.push({ guide, variant: done.length + 1 })
  }
  // Never pinned before first, then seasonal, then newest guide
  candidates.sort(
    (a, b) =>
      a.variant - b.variant ||
      (christmasSeason ? Number(isChristmas(b.guide)) - Number(isChristmas(a.guide)) : 0) ||
      b.guide.published - a.guide.published
  )
  // Spread a run across boards, so one board doesn't get every pin of the day
  const picked = []
  const used = new Map()
  for (const candidate of candidates) {
    const key = boardKey(candidate.guide)
    if ((used.get(key) ?? 0) >= 2 && candidates.length > PER_RUN * 2) continue
    used.set(key, (used.get(key) ?? 0) + 1)
    picked.push(candidate)
    if (picked.length >= PER_RUN) break
  }
  return picked
}

const clip = (text, max) => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`)

function pinText(guide, variant) {
  const intro = guide.perex || `${guide.count} gift ideas, picked so they get used.`
  const endings = [
    `See all ${guide.count} picks at Fox & Ribbon.`,
    `${guide.count} ideas, each with why it works. Save this for later.`,
    `Tap through for all ${guide.count} gifts and why we picked them.`
  ]
  return {
    title: clip(guide.title, 100),
    description: clip(`${intro} ${endings[(variant - 1) % endings.length]}`, 500),
    alt: clip(`${guide.title}: a collage of gift ideas from the guide`, 500)
  }
}

// ---------- Run ----------
if (!DRY && !token) {
  // Scheduled before the Pinterest app exists: wait quietly until the token is in .env
  console.log(`${new Date().toISOString()} no PINTEREST_ACCESS_TOKEN in .env yet, nothing pinned`)
  process.exit(0)
}

const all = await guides()
const plan = nextPins(all)
if (!plan.length) {
  console.log('Nothing to pin right now')
  process.exit(0)
}

const posted = []
const failed = []
for (const [index, { guide, variant }] of plan.entries()) {
  const path = guide.slug.replace(/^blog\//, '')
  const image = `${ORIGIN}/pin/${path}.png?v=${variant}`
  const link = `${ORIGIN}/${guide.slug}?utm_source=pinterest&utm_medium=social&utm_campaign=pin-v${variant}`
  const text = pinText(guide, variant)
  const board = BOARDS[boardKey(guide)][0]

  if (DRY) {
    console.log(`\n#${index + 1} ${board}  (pin ${variant} of ${MAX_VARIANTS})\n  ${text.title}\n  ${text.description}\n  image: ${image}\n  link:  ${link}`)
    continue
  }
  try {
    // Make sure the picture renders before Pinterest fetches it
    const check = await fetch(image, { signal: AbortSignal.timeout(60_000) })
    if (!check.ok || !String(check.headers.get('content-type')).startsWith('image/png')) throw new Error(`pin image returned ${check.status}`)
    const pin = await pinterest('POST', '/pins', {
      board_id: await boardId(boardKey(guide)),
      title: text.title,
      description: text.description,
      alt_text: text.alt,
      link,
      media_source: { source_type: 'image_url', url: image }
    })
    state.pins[guide.slug] = [...(state.pins[guide.slug] ?? []), { variant, id: pin.id, board, at: Date.now() }]
    save()
    posted.push(`• ${text.title}\n  ${board} · pin ${variant} · https://www.pinterest.com/pin/${pin.id}/`)
  } catch (error) {
    failed.push(`• ${text.title}: ${error.message}`)
    if (/ 401| 403/.test(error.message)) break
  }
  // A few minutes between pins, like a person would
  if (index < plan.length - 1) await sleep((90 + Math.random() * 150) * 1000)
}

if (!DRY && !posted.length && failed.some((line) => line.includes('Trial access'))) {
  // Waiting for Pinterest to approve Standard access: say so in the log, don't alert twice a day
  console.log(`${new Date().toISOString()} app still has Trial access, pins can't be created yet`)
  process.exit(0)
}

if (!DRY) {
  const pinned = Object.values(state.pins).flat().length
  const lines = [`Fox & Ribbon: pinned ${posted.length} to Pinterest (${pinned} pins so far)`]
  if (posted.length) lines.push('', ...posted)
  if (failed.length) lines.push('', `Failed (${failed.length}):`, ...failed)
  notify(lines.join('\n'))
  console.log(lines.join('\n'))
  if (failed.length && !posted.length) process.exit(1)
}
