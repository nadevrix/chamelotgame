#!/usr/bin/env bash
# Puts the contract on the Stellar test network, stocks it with the five games, and writes
# src/chain.json for the website. Needs the Stellar CLI (30 or newer).
#   tools/deploy.sh https://chamelotgame.pages.dev
set -euo pipefail
cd "$(dirname "$0")/.."
SITE=${1:-http://localhost:5200}
NET=testnet
ISSUER=GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5 # Circle's own test USDC
FEE_BPS=500

# One account runs the arcade and another one makes the games, so a sale really goes two ways.
for who in arcade creator; do
  stellar keys address "chamelotgame-$who" >/dev/null 2>&1 || stellar keys generate "chamelotgame-$who" --network $NET --fund >/dev/null
  stellar tx new change-trust --source "chamelotgame-$who" --line "USDC:$ISSUER" --network $NET >/dev/null
done
ARCADE=$(stellar keys address chamelotgame-arcade)
CREATOR=$(stellar keys address chamelotgame-creator)
TOKEN=$(stellar contract id asset --asset "USDC:$ISSUER" --network $NET)

(cd contract && stellar contract build >/dev/null)
CONTRACT=$(stellar contract deploy --wasm contract/target/wasm32v1-none/release/square.wasm \
  --source chamelotgame-arcade --network $NET -- --admin "$ARCADE" --token "$TOKEN" --fee_bps $FEE_BPS)
echo "contract $CONTRACT" >&2

call() { # account, function, arguments
  local who=$1; shift
  stellar contract invoke --id "$CONTRACT" --source "chamelotgame-$who" --network $NET --send yes -- "$@" 2>/dev/null
}

# The games and prices live in one place: src/catalog.js.
LIST=$(node --input-type=module -e "
  import { GAMES } from './src/catalog.js'
  for (const g of GAMES) {
    console.log(['game', g.id, g.name, '$SITE' + g.url].join('|'))
    for (const [code, item] of Object.entries(g.items)) console.log(['item', code, item.name.en, Math.round(item.price * 1e7), !!item.once].join('|'))
  }")
IDS=''
while IFS='|' read -r what a b c d; do
  if [ "$what" = game ]; then
    GAME=$(call creator add_game --owner "$CREATOR" --name "$b" --url "$c")
    call arcade review_game --game "$GAME" --approved true >/dev/null
    IDS+="$a|game|$GAME"$'\n'; NOW=$a
    echo "game $GAME $b" >&2
  else
    ITEM=$(call creator list_item --seller "$CREATOR" --game "$GAME" --name "$b" --price "$c" $([ "$d" = true ] && echo --once))
    IDS+="$NOW|$a|$ITEM"$'\n'
    echo "  item $ITEM $b" >&2
  fi
done <<<"$LIST"

IDS=$IDS node -e "
  const games = {}
  for (const line of process.env.IDS.trim().split('\n')) {
    const [game, what, id] = line.split('|')
    games[game] ??= { items: {} }
    if (what === 'game') games[game].id = Number(id)
    else games[game].items[what] = Number(id)
  }
  require('fs').writeFileSync('src/chain.json', JSON.stringify({
    network: 'testnet', contract: '$CONTRACT', token: '$TOKEN', usdcIssuer: '$ISSUER', arcade: '$ARCADE', creator: '$CREATOR', games,
  }, null, 2) + '\n')"
cat src/chain.json
