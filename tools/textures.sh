#!/usr/bin/env bash
# Puts the arcade's premium textures up for sale in the contract, and writes their numbers in src/chain.json.
# Textures that already have a number are left alone. Needs the Stellar CLI (30 or newer).
set -euo pipefail
cd "$(dirname "$0")/.."
chain() { node -p "JSON.parse(require('fs').readFileSync('src/chain.json')).$1"; }
CONTRACT=$(chain contract)
ARCADE=$(chain arcade)
node --input-type=module -e "
  import { PIECES, PREMIUM } from './src/catalog.js'
  for (const x of PREMIUM) console.log([x.id, PIECES.indexOf(x.piece), x.name.en, Math.round(x.price * 1e7), 'public' + x.small].join('|'))" |
while IFS='|' read -r id piece name price file; do
  [ "$(chain "textures?.['$id']")" = undefined ] || continue
  ITEM=$(stellar contract invoke --id "$CONTRACT" --source chamelotgame-arcade --network testnet --send yes -- \
    list_texture --seller "$ARCADE" --piece "$piece" --name "$name" --price "$price" --art "$(od -An -v -tx1 "$file" | tr -d ' \n')" 2>/dev/null </dev/null)
  ID=$id ITEM=$ITEM node -e "
    const fs = require('fs'), all = JSON.parse(fs.readFileSync('src/chain.json'))
    all.textures = { ...all.textures, [process.env.ID]: Number(process.env.ITEM) }
    fs.writeFileSync('src/chain.json', JSON.stringify(all, null, 2) + '\n')"
  echo "texture $ITEM $name" >&2
done
