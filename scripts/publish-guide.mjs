#!/usr/bin/env node
/**
 * Publisher agent step: sends a verified guide to Storyblok as a DRAFT (never publishes).
 *   node --env-file=.env scripts/publish-guide.mjs agents/ready/<file>.json
 * Creates the story, or updates it if the slug already exists. Needs STORYBLOK_PAT.
 */
import { readFileSync, renameSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { basename } from 'node:path'
import axios from 'axios'

const live = process.argv.includes('--live')
const file = process.argv.find((a, i) => i > 1 && !a.startsWith('--'))
if (!file) throw new Error('Usage: publish-guide.mjs <ready.json>')
const pat = process.env.STORYBLOK_PAT
if (!pat) { console.error('Set STORYBLOK_PAT (a personal access token) in .env'); process.exit(1) }
const guide = JSON.parse(readFileSync(file, 'utf8'))
const slug = guide.header.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 80)
const api = axios.create({ baseURL: 'https://mapi.storyblok.com/v1/spaces/277350', headers: { Authorization: pat } })
const fail = (err) => { console.error(`Failed: ${err.response?.status ?? ''} ${err.response?.data ? JSON.stringify(err.response.data) : err.message}`); process.exit(1) }

const content = {
  component: 'Page',
  header: guide.header,
  perex: guide.perex,
  image: { filename: guide.items[0]?.image ?? '' },
  category: guide.folder.split('/')[1],
  trending: false,
  readTime: guide.readTime,
  date: new Date().toISOString().slice(0, 10),
  body: guide.items.map((i) => ({
    component: 'BlogItem', _uid: randomUUID(), header: i.title, perex: i.perex,
    img: { filename: i.image, alt: i.title },
    button: { linktype: 'url', url: i.url, target: '_blank' }
  }))
}

// Finds a Storyblok folder by path, creating it (and any missing parents) when needed
const folderCache = new Map()
async function ensureFolder(path) {
  if (folderCache.has(path)) return folderCache.get(path)
  const { data } = await api.get('/stories/', { params: { with_slug: path, per_page: 1 } })
  let folder = data.stories?.find((s) => s.full_slug.replace(/\/$/, '') === path && s.is_folder)
  if (!folder) {
    const parts = path.split('/')
    const name = parts.pop()
    const parent = parts.length ? await ensureFolder(parts.join('/')) : null
    const label = name.replace(/-and-/g, ' & ').replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
    const created = await api.post('/stories/', { story: { name: label, slug: name, is_folder: true, ...(parent ? { parent_id: parent.id } : {}) } })
    folder = created.data.story
    console.log(`Created folder ${path}`)
  }
  folderCache.set(path, folder)
  return folder
}

try {
  const parent = await ensureFolder(guide.folder)
  const { data: existing } = await api.get('/stories/', { params: { with_slug: `${guide.folder}/${slug}`, per_page: 1 } })
  const found = existing.stories?.[0]
  const res = found
    ? await api.put(`/stories/${found.id}`, { story: { content }, publish: live ? 1 : 0 })
    : await api.post('/stories/', { story: { name: guide.header, slug, parent_id: parent.id, content }, publish: live ? 1 : 0 })
  console.log(`${found ? 'Updated' : 'Created'} ${live ? 'and PUBLISHED' : 'draft'}: https://app.storyblok.com/#/me/spaces/277350/stories/0/0/${res.data.story.id}`)
  renameSync(file, file.replace('/ready/', '/published/'))
} catch (err) { fail(err) }
