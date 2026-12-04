#!/usr/bin/env node
/** Adds one "research:<n>" line per topic in agents/research/topics.json to agents/queue.md (To do). */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const topics = JSON.parse(readFileSync('agents/research/topics.json', 'utf8'))
const queue = existsSync('agents/queue.md') ? readFileSync('agents/queue.md', 'utf8') : readFileSync('agents/queue.seed.md', 'utf8')
const have = new Set([...queue.matchAll(/research:(\d+)/g)].map((m) => Number(m[1])))
const lines = topics.map((_, n) => n).filter((n) => !have.has(n)).map((n) => `- research:${n} | folder: choose from agents/folders.md`)
const [todo, done] = queue.split('## Done')
writeFileSync('agents/queue.md', `${todo.trimEnd()}\n${lines.join('\n')}\n\n## Done${done ?? '\n'}`)
console.log(`Added ${lines.length} research lines; ${topics.length} topics in total.`)
