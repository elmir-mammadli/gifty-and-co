#!/usr/bin/env bash
# Runs on the VPS from cron: drafts GUIDES_PER_RUN guides, deploys, then sends a Telegram report.
# 50 a day = five runs of 10, spread over the day:
#   30 6,10,14,18,22 * * * GUIDES_PER_RUN=10 AUTO_PUBLISH=1 /home/elmir/gifty-and-co/agents/daily.sh >> /home/elmir/agents.log 2>&1
# Needs in .env: STORYBLOK_TOKEN, STORYBLOK_PAT, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
#   CLAUDE_CODE_OAUTH_TOKEN (from `claude setup-token`, so the login does not expire)
# Needs on the VPS: node 22, pnpm, the `claude` CLI logged in (or ANTHROPIC_API_KEY set).
# GUIDES_PER_RUN=5 drafts five guides per day instead of one.
# AUTO_PUBLISH=1 publishes checked guides without review; leave it 0 to keep them as drafts.
set -uo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/node/bin:$HOME/.local/bin:$PATH"
set -a; [ -f .env ] && . ./.env; set +a   # also exports CLAUDE_CODE_OAUTH_TOKEN for the claude CLI
[ -f agents/queue.md ] || cp agents/queue.seed.md agents/queue.md
# One run at a time: a cron run and a Telegram /post must not take the same topics
exec 8>/tmp/fox-daily.lock; flock -n 8 || { echo "$(date -Is) another run is active, skipped"; exit 0; }
AUTO_PUBLISH="${AUTO_PUBLISH:-0}"
notify() { node --env-file=.env scripts/notify.mjs "$1" || true; }

# The 5-minute auto-deploy also fetches; if both fetch at once one fails, so try a few times
pulled=0
for try in 1 2 3; do
  git fetch -q origin main && git merge --ff-only -q origin/main && { pulled=1; break; }
  sleep 20
done
[ "$pulled" = 1 ] || { notify "Fox & Ribbon: git pull failed, no guide today"; exit 1; }

DAY=$(date +%u)
PLANNED="$HOME/.fox-planner-ran"
if [ "$DAY" = "1" ] && [ "$(cat "$PLANNED" 2>/dev/null)" != "$(date +%F)" ]; then
  date +%F > "$PLANNED"   # the planner runs once on Monday, not once per run
  claude -p "Follow agents/planner.md exactly." --allowedTools "Read,Write,Edit,Bash,Glob,Grep" >/tmp/planner.out 2>&1 || true
fi

PUBLISH_NOTE="Create the Storyblok story as a DRAFT only."
[ "$AUTO_PUBLISH" = "1" ] && PUBLISH_NOTE="Publish with: node --env-file=.env scripts/publish-guide.mjs --live agents/ready/<slug>.json"

GUIDES="${GUIDES_PER_RUN:-1}"
REPORT=""
for i in $(seq 1 "$GUIDES"); do
ONE=$(claude -p "You are the drafter agent. Follow agents/drafter.md and agents/house-rules.md exactly. $PUBLISH_NOTE Never edit site code. Do not commit. Finish with a report of at most four lines: guide title, folder, item count, link or the reason it failed." \
  --allowedTools "Read,Write,Edit,Bash,Glob,Grep,WebSearch,WebFetch" 2>&1 | tail -8)
REPORT="$REPORT
$ONE"
done

DEPLOY="not deployed (drafts only)"
if [ "$AUTO_PUBLISH" = "1" ]; then
  if "$HOME/deploy-gifty.sh" >/tmp/deploy.out 2>&1; then DEPLOY="site redeployed"; else DEPLOY="DEPLOY FAILED: $(tail -2 /tmp/deploy.out | tr '\n' ' ')"; fi
fi

LEFT=$(awk '/^## To do/{t=1;next} /^## Done/{t=0} t && /^- /{n++} END{print n+0}' agents/queue.md)
notify "Fox & Ribbon report $(date +%F) $(date +%H:%M), $GUIDES guides
$REPORT

$DEPLOY
Guides waiting in queue: $LEFT"
