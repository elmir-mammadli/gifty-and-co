#!/usr/bin/env node
/**
 * Checker agent step: verifies a drafted guide before it can be published.
 *   node scripts/check-guide.mjs agents/drafts/<file>.json
 * On success writes the verified copy (with product pictures) to agents/ready/.
 * Exits 1 and lists every problem otherwise.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

const file = process.argv[2]
if (!file) throw new Error('Usage: check-guide.mjs <draft.json>')
const guide = JSON.parse(readFileSync(file, 'utf8'))
const problems = []
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36'
const banned = /\b(ultimate|perfect|best ever|game[- ]changer|must[- ]have|unleash|elevate)\b/i

for (const key of ['folder', 'header', 'perex', 'readTime', 'items']) if (!guide[key]) problems.push(`missing ${key}`)
if (!/^blog\/(men|women|kids|pets|anyone|trending)(\/[a-z0-9-]+)?$/.test(guide.folder ?? '')) problems.push(`odd folder: ${guide.folder}`)
const items = guide.items ?? []
if (items.length < 5 || items.length > 12) problems.push(`needs 5 to 12 items, has ${items.length}`)

const text = [guide.header, guide.perex, ...items.flatMap((i) => [i.title, i.perex])].join(' ')
if (/\$\s?\d|\bUSD\b|\bprice[ds]?\b|\bcheap\b/i.test(text)) problems.push('mentions a price')
if (banned.test(text)) problems.push(`banned word: ${text.match(banned)[0]}`)
if (/—/.test(text)) problems.push('uses an em dash')

const seen = new Set()
for (const [n, item] of items.entries()) {
  const label = `item ${n + 1} (${item.title})`
  const asin = item.url?.match(/^https:\/\/www\.amazon\.com\/dp\/([A-Z0-9]{10})$/)?.[1]
  if (!asin) { problems.push(`${label}: link must be https://www.amazon.com/dp/<ASIN>`); continue }
  if (seen.has(asin)) problems.push(`${label}: duplicate product`)
  seen.add(asin)
  if (!item.perex || item.perex.length < 60) problems.push(`${label}: description too short`)
  try {
    const res = await fetch(item.url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, redirect: 'follow' })
    const html = await res.text()
    if (res.status !== 200 || /captcha|Robot Check/i.test(html)) { problems.push(`${label}: could not load listing (${res.status})`); continue }
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? ''
    const words = item.title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3)
    const hits = words.filter((w) => title.toLowerCase().includes(w)).length
    if (words.length && hits / words.length < 0.4) problems.push(`${label}: listing title "${title.slice(0, 70)}" does not match`)
    if (!/id="add-to-cart-button"|id="buy-now-button"/.test(html)) problems.push(`${label}: no Add to Cart button (out of stock or unavailable)`)
    item.image = html.match(/"hiRes":"(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+)"/)?.[1]
      ?? html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? ''
    if (!item.image) problems.push(`${label}: no picture found`)
  } catch (err) {
    problems.push(`${label}: ${err.message}`)
  }
  await new Promise((r) => setTimeout(r, 2000))
}

if (problems.length) {
  console.error(`FAILED ${basename(file)}:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
const out = file.replace('/drafts/', '/ready/')
writeFileSync(out, JSON.stringify(guide, null, 2))
console.log(`OK ${basename(file)} -> ${out} (${items.length} items verified)`)
