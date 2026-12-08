#!/usr/bin/env node
/**
 * One-time: connect the Pinterest app to your Pinterest account and store the tokens on the VPS.
 *   node scripts/pinterest-connect.mjs
 *
 * Run it on your own computer (it opens your browser). It asks for the App ID and App secret key
 * (typed into the terminal, not shown), opens Pinterest's "Allow access" page, catches the answer on
 * http://localhost:8085/, swaps it for an access token (30 days) and a refresh token (1 year), and saves:
 *   VPS ~/.fox-pinterest-token.json            the tokens (scripts/pinterest.mjs renews them by itself)
 *   VPS ~/gifty-and-co/.env                    PINTEREST_APP_ID, PINTEREST_APP_SECRET
 * Before running, add http://localhost:8085/ under "Redirect URIs" in the app on developers.pinterest.com.
 */
import { createServer } from 'node:http'
import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'

const PORT = 8085
const REDIRECT = `http://localhost:${PORT}/`
const SCOPES = 'boards:read,boards:write,pins:read,pins:write,user_accounts:read'
const HOST = process.env.VPS_HOST || 'vps'

/** Ask a question in the terminal; with hidden, typing is not echoed. */
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    process.stdout.write(question)
    const stdin = process.stdin
    let value = ''
    stdin.setRawMode?.(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    const onData = (char) => {
      if (char === '\r' || char === '\n') {
        stdin.setRawMode?.(false)
        stdin.pause()
        stdin.off('data', onData)
        process.stdout.write('\n')
        resolve(value.trim())
      } else if (char === '\u0003') {
        process.exit(130)
      } else if (char === '\u007f') {
        value = value.slice(0, -1)
        if (!hidden) process.stdout.write('\b \b')
      } else {
        value += char
        process.stdout.write(hidden ? '*'.repeat(char.length) : char)
      }
    }
    stdin.on('data', onData)
  })
}

const appId = process.env.PINTEREST_APP_ID || (await ask('App ID: '))
const appSecret = process.env.PINTEREST_APP_SECRET || (await ask('App secret key (hidden): ', true))
if (!appId || !appSecret) {
  console.error('Both the App ID and the App secret key are needed.')
  process.exit(1)
}

const state = randomBytes(12).toString('hex')
const authorizeUrl =
  'https://www.pinterest.com/oauth/?' +
  new URLSearchParams({ client_id: appId, redirect_uri: REDIRECT, response_type: 'code', scope: SCOPES, state })

const code = await new Promise((resolve, reject) => {
  const server = createServer((req, res) => {
    const url = new URL(req.url, REDIRECT)
    if (url.pathname !== '/') return res.writeHead(404).end()
    const error = url.searchParams.get('error')
    const got = url.searchParams.get('code')
    const ok = !error && got && url.searchParams.get('state') === state
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(ok ? '<h1>Connected. You can close this tab and go back to the terminal.</h1>' : '<h1>Something went wrong. Check the terminal.</h1>')
    server.close()
    ok ? resolve(got) : reject(new Error(error || 'Pinterest did not send a code (or the state did not match)'))
  })
  server.listen(PORT, () => {
    console.log('\nOpening Pinterest. Click "Give access" (or "Allow"). If no browser opens, paste this link into one:\n')
    console.log(authorizeUrl + '\n')
    spawnSync('open', [authorizeUrl], { stdio: 'ignore' })
  })
  setTimeout(() => reject(new Error('No answer from Pinterest within 5 minutes')), 5 * 60_000).unref()
})

const res = await fetch('https://api.pinterest.com/v5/oauth/token', {
  method: 'POST',
  headers: {
    Authorization: `Basic ${Buffer.from(`${appId}:${appSecret}`).toString('base64')}`,
    'Content-Type': 'application/x-www-form-urlencoded'
  },
  body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT, continuous_refresh: 'true' })
})
const data = await res.json().catch(() => ({}))
if (!res.ok || !data.access_token) {
  console.error(`Pinterest refused the token swap (${res.status}): ${data.message || JSON.stringify(data).slice(0, 200)}`)
  process.exit(1)
}
console.log(`Got tokens. Scopes: ${data.scope}. Access token lasts ${Math.round((data.expires_in || 0) / 86400)} days, refresh token ${Math.round((data.refresh_token_expires_in || 0) / 86400)} days.`)

// Save on the VPS through ssh stdin, so nothing secret appears in a command line or in chat
const tokens = JSON.stringify({ access_token: data.access_token, refresh_token: data.refresh_token })
const envLines = [`PINTEREST_APP_ID=${appId}`, `PINTEREST_APP_SECRET=${appSecret}`].join('\n')
const remote = `
set -e
umask 077
read -r TOKENS
printf '%s\\n' "$TOKENS" > ~/.fox-pinterest-token.json
cd ~/gifty-and-co
cp .env .env.before-pinterest
grep -v -E '^PINTEREST_(APP_ID|APP_SECRET|ACCESS_TOKEN|REFRESH_TOKEN)=' .env.before-pinterest > .env
cat >> .env
echo saved
`
execFileSync('ssh', [HOST, remote], { input: `${tokens}\n${envLines}\n`, stdio: ['pipe', 'inherit', 'inherit'] })
console.log('\nDone. Tell Claude it is connected; it will run a first test pin.')
