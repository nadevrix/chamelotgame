#!/usr/bin/env bash
# Approves (or takes down) a game that someone sent in.   tools/review.sh 6 [true|false]
set -euo pipefail
cd "$(dirname "$0")/.."
CONTRACT=$(node -p "require('./src/chain.json').contract")
stellar contract invoke --id "$CONTRACT" --source chamelotgame-arcade --network testnet --send yes -- review_game --game "$1" --approved "${2:-true}"
