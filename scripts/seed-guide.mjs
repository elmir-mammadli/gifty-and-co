#!/usr/bin/env node
/**
 * Create one drafted guide from content-drafts/men-guides.md as a Storyblok DRAFT.
 *
 *   node scripts/seed-guide.mjs --guide 2 --dry-run      # print what would be sent
 *   STORYBLOK_PAT=... node scripts/seed-guide.mjs --guide 2
 *
 * The token is read from the environment only. Nothing is published.
 */
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import axios from 'axios'

const SPACE_ID = '277350'
const args = process.argv.slice(2)
const guideNo = Number(args[args.indexOf('--guide') + 1] || 2)
const dryRun = args.includes('--dry-run')

const md = readFileSync(new URL('../content-drafts/men-guides.md', import.meta.url), 'utf8')
const section = md.split(/\n---\n/).find((part) => part.trim().startsWith(`## ${guideNo}.`))
if (!section) throw new Error(`Guide ${guideNo} not found`)

const field = (label) => section.match(new RegExp(`^- ${label}: (.+)$`, 'm'))?.[1].trim()
const folder = field('Storyblok folder').replace(/`/g, '')
const header = field('Header')
const perex = field('Perex')
const readTime = parseInt(field('Read time'), 10) || 3

const items = [...section.matchAll(/^\d+\. \*\*(.+?)\*\* — (.+?) `(https:\/\/[^`]+)`\s*$/gm)].map((m) => ({
  component: 'BlogItem',
  _uid: randomUUID(),
  header: m[1],
  perex: m[2],
  img: { filename: '', alt: m[1] },
  button: { linktype: 'url', url: m[3], target: '_blank' },
}))
if (!items.length) throw new Error('No items with real links found')

const slug = header.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 80)
const content = {
  component: 'Page',
  header,
  perex,
  image: { filename: '' },
  category: folder.split('/')[1],
  trending: false,
  readTime,
  date: new Date().toISOString().slice(0, 10),
  body: items
}

console.log(`${header}\n  folder ${folder}\n  slug   ${slug}\n  items  ${items.length}`)
items.forEach((i, n) => console.log(`   ${n + 1}. ${i.header} -> ${i.button.url}`))
if (dryRun) process.exit(0)

const pat = process.env.STORYBLOK_PAT
if (!pat) {
  console.error('\nSet STORYBLOK_PAT in your shell first (a new token, not the old one).')
  process.exit(1)
}
process.on('unhandledRejection', (err) => {
  const status = err?.response?.status
  console.error(status === 401
    ? '\nStoryblok said 401 Unauthorized. STORYBLOK_PAT must be a personal access token (Account settings > Personal access tokens), not a space access token.'
    : `\nFailed: ${status ?? ''} ${err?.response?.data ? JSON.stringify(err.response.data) : err?.message}`)
  process.exit(1)
})
const api = axios.create({ baseURL: `https://mapi.storyblok.com/v1/spaces/${SPACE_ID}`, headers: { Authorization: pat } })
const { data } = await api.get('/stories/', { params: { with_slug: folder, per_page: 1 } })
const parent = data.stories?.find((s) => s.full_slug === folder || s.full_slug === `${folder}/`)
if (!parent) throw new Error(`Folder not found: ${folder}`)
const created = await api.post('/stories/', { story: { name: header, slug, parent_id: parent.id, content }, publish: 0 })
console.log(`\nDraft created: https://app.storyblok.com/#/me/spaces/${SPACE_ID}/stories/0/0/${created.data.story.id}`)
