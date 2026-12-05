#!/usr/bin/env node
/**
 * Tells you which guides appeared or disappeared since the last successful deploy.
 *   node --env-file=.env scripts/deploy-diff.mjs diff   # prints the change summary (nothing on first run)
 *   node --env-file=.env scripts/deploy-diff.mjs save   # remembers the current guides (run after a good deploy)
 * Needs STORYBLOK_TOKEN. State lives in ~/.gifty-deployed-guides.json.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'

const mode = process.argv[2]
const STATE = `${homedir()}/.gifty-deployed-guides.json`
const NOW = '/tmp/gifty-guides-now.json'
const origin = (process.env.NUXT_PUBLIC_SITE_ORIGIN || '').replace(/\/$/, '')

async function current() {
  const guides = {}
  for (let page = 1; page <= 50; page++) {
    const url = `https://api.storyblok.com/v1/cdn/stories?token=${process.env.STORYBLOK_TOKEN}&starts_with=blog/&per_page=100&page=${page}`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Storyblok said ${res.status}`)
    const data = await res.json()
    for (const s of data.stories) guides[s.full_slug] = s.content?.header || s.name
    if (data.stories.length < 100) break
  }
  return guides
}

if (mode === 'diff') {
  const now = await current()
  writeFileSync(NOW, JSON.stringify(now))
  if (!existsSync(STATE)) process.exit(0)
  const before = JSON.parse(readFileSync(STATE, 'utf8'))
  const added = Object.keys(now).filter((slug) => !(slug in before))
  const removed = Object.keys(before).filter((slug) => !(slug in now))
  const out = []
  if (added.length) {
    out.push(`New guides (${added.length}):`)
    for (const slug of added.slice(0, 15)) out.push(`• ${now[slug]}\n  ${slug.replace(/^blog\//, '').split('/').slice(0, -1).join(' / ')}\n  ${origin}/${slug}`)
    if (added.length > 15) out.push(`…and ${added.length - 15} more`)
  }
  if (removed.length) {
    out.push(`Removed (${removed.length}):`)
    for (const slug of removed.slice(0, 10)) out.push(`• ${before[slug]}`)
  }
  console.log(out.join('\n'))
} else if (mode === 'save') {
  const now = existsSync(NOW) ? readFileSync(NOW, 'utf8') : JSON.stringify(await current())
  writeFileSync(STATE, now)
} else {
  console.error('Use: diff | save')
  process.exit(1)
}
