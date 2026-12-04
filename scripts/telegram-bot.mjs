#!/usr/bin/env node
/**
 * Telegram control for the guide agent. Runs on the VPS (pm2 process "gifty-bot").
 *   /post 5          write and publish 5 guides now
 *   /post 5 draft    same, but keep them as Storyblok drafts
 *   /queue           topics left, done, next 10
 *   /help
 * Only answers the chat in TELEGRAM_CHAT_ID. Needs TELEGRAM_BOT_TOKEN in .env.
 */
import { spawn, execSync } from 'node:child_process'
import { readFileSync, openSync } from 'node:fs'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

const token = process.env.TELEGRAM_BOT_TOKEN
const owner = String(process.env.TELEGRAM_CHAT_ID ?? '')
if (!token || !owner) { console.error('Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env'); process.exit(1) }

const root = fileURLToPath(new URL('..', import.meta.url))
const api = (method, body) =>
  fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).then((r) => r.json())
const say = (text) => api('sendMessage', { chat_id: owner, text: text.slice(0, 4000), disable_web_page_preview: true })

const running = () => { try { execSync('pgrep -f "[a]gents/daily.sh"', { stdio: 'pipe' }); return true } catch { return false } }

function queue() {
  const md = readFileSync(`${root}agents/queue.md`, 'utf8')
  const [todo = '', done = ''] = md.split(/^## Done/m)
  const lines = (s) => s.split('\n').filter((l) => l.startsWith('- '))
  const next = lines(todo.split(/^## To do/m)[1] ?? todo)
  let topics = []
  try { topics = JSON.parse(readFileSync(`${root}agents/research/topics.json`, 'utf8')) } catch {}
  // "research:<n> | ..." becomes the topic's own title; other lines are shown as written
  const label = (l) => {
    const n = l.match(/research:(\d+)/)?.[1]
    const t = n && topics[Number(n)]
    return t ? `${n}. ${t.source_title} (${t.folder?.replace('blog/', '') ?? '?'})` : l
  }
  return { left: next.length, done: lines(done).length, next: next.slice(0, 10).map(label) }
}

async function handle(text) {
  const [cmd, ...args] = text.trim().split(/\s+/)
  const name = cmd.toLowerCase().replace(/@.*$/, '')
  if (name === '/post') {
    const n = Math.min(Math.max(parseInt(args[0], 10) || 1, 1), 10)
    const draft = args.includes('draft')
    if (running()) return say('A run is already in progress. Wait for its report.')
    const log = openSync(`${homedir()}/agents.log`, 'a')
    const child = spawn(`${root}agents/daily.sh`, [], {
      cwd: root, detached: true, stdio: ['ignore', log, log],
      env: { ...process.env, GUIDES_PER_RUN: String(n), AUTO_PUBLISH: draft ? '0' : '1' }
    })
    child.unref()
    return say(`Started ${n} guide${n > 1 ? 's' : ''}, ${draft ? 'as drafts' : 'publishing live'}. About 5-10 min each. I will send the report when done.`)
  }
  if (name === '/queue') {
    const q = queue()
    return say(`Topics left: ${q.left} (about ${Math.ceil(q.left / 5)} days at 5 a day)\nDone: ${q.done}\nRun in progress: ${running() ? 'yes' : 'no'}\n\nNext:\n${q.next.map((l) => l.slice(0, 90)).join('\n')}`)
  }
  if (name === '/help' || name === '/start') return say('/post 5 - write and publish 5 guides\n/post 5 draft - keep them as drafts\n/queue - topics left and next 10')
}

let offset = 0
console.log('bot started')
for (;;) {
  try {
    const res = await api('getUpdates', { offset, timeout: 50, allowed_updates: ['message'] })
    for (const u of res.result ?? []) {
      offset = u.update_id + 1
      const m = u.message
      if (m?.text && String(m.chat.id) === owner) await handle(m.text)
    }
  } catch (e) {
    console.error(String(e.message ?? e))
    await new Promise((r) => setTimeout(r, 5000))
  }
}
