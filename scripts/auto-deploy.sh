#!/usr/bin/env bash
# Deploys the site when GitHub has new code or Storyblok has newly published content.
#   */5 * * * * /home/elmir/gifty-and-co/scripts/auto-deploy.sh >> /home/elmir/auto-deploy.log 2>&1
# Needs in .env: STORYBLOK_TOKEN (and TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID for messages).
set -uo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$HOME/.local/bin:$PATH"
set -a; [ -f .env ] && . ./.env; set +a
exec 9>/tmp/gifty-auto-deploy.lock; flock -n 9 || exit 0   # one run at a time
STATE="$HOME/.gifty-deployed-cv"

notify() { node --env-file=.env scripts/notify.mjs "$1" || true; }

git fetch -q origin main || exit 0
CODE_CHANGED=0; [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ] && CODE_CHANGED=1

CV=$(curl -s -m 20 "https://api.storyblok.com/v1/cdn/spaces/me?token=$STORYBLOK_TOKEN" | python3 -c "import sys,json; print(json.load(sys.stdin)['space']['version'])" 2>/dev/null || echo "")
CONTENT_CHANGED=0; [ -n "$CV" ] && [ "$CV" != "$(cat "$STATE" 2>/dev/null)" ] && CONTENT_CHANGED=1

[ "$CODE_CHANGED" = 0 ] && [ "$CONTENT_CHANGED" = 0 ] && exit 0

WHY=""; [ "$CODE_CHANGED" = 1 ] && WHY="new code"; [ "$CONTENT_CHANGED" = 1 ] && WHY="${WHY:+$WHY + }new Storyblok content"
echo "$(date -Is) deploying ($WHY)"
CHANGES=$(node --env-file=.env scripts/deploy-diff.mjs diff 2>/dev/null || true)
if "$HOME/deploy-gifty.sh" >/tmp/auto-deploy.out 2>&1; then
  [ -n "$CV" ] && echo "$CV" > "$STATE"
  node --env-file=.env scripts/deploy-diff.mjs save 2>/dev/null || true
  notify "Fox & Ribbon: site redeployed ($WHY)${CHANGES:+

$CHANGES}"
else
  notify "Fox & Ribbon: DEPLOY FAILED ($WHY): $(tail -3 /tmp/auto-deploy.out | tr '\n' ' ')"
fi
