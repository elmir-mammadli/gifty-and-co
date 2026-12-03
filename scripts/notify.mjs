#!/usr/bin/env node
/**
 * Send a report to Telegram.
 *   echo "text" | node --env-file=.env scripts/notify.mjs
 *   node --env-file=.env scripts/notify.mjs "text"
 * Needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env.
 */
import { readFileSync } from 'node:fs'

const token = process.env.TELEGRAM_BOT_TOKEN
const chat = process.env.TELEGRAM_CHAT_ID
const text = (process.argv[2] ?? readFileSync(0, 'utf8')).trim().slice(0, 4000)
if (!token || !chat) { console.error('Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env'); process.exit(1) }
if (!text) process.exit(0)
const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true })
})
if (!res.ok) { console.error(`Telegram said ${res.status}`); process.exit(1) }
