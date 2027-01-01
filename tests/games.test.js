import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { GAMES, PIECES, PREMIUM, TEXTURES, wall } from '../src/catalog.js'

const chain = JSON.parse(readFileSync('src/chain.json', 'utf8'))

test('everything on sale has its own number in the contract', () => {
  const numbers = GAMES.flatMap((game) => Object.keys(game.items).map((code) => chain.games[game.id].items[code]))
  assert.ok(numbers.every(Number.isInteger))
  assert.equal(new Set(numbers).size, numbers.length)
})

test('every game dresses the player, has a fitting room and only sells what the store knows', () => {
  for (const game of GAMES) {
    const code = readFileSync(`games/${game.id}/main.js`, 'utf8')
    assert.match(readFileSync(`games/${game.id}/index.html`, 'utf8'), /\/square\.js/)
    assert.match(code, /square\.onSkin\(|person\(square/, `${game.id} never draws the outfit`)
    assert.match(code, /square\.fitting/, `${game.id} has no fitting room`)
    for (const [, item] of code.matchAll(/square\.(?:buy|owned|price)\('(\w+)'\)/g)) assert.ok(item in game.items, `${game.id} uses unknown item ${item}`)
  }
})

test('what we sell fits in the contract and has a number there', () => {
  const { textures } = JSON.parse(readFileSync('src/chain.json', 'utf8'))
  for (const texture of PREMIUM) {
    assert.ok(statSync(`public${texture.small}`).size <= 12 * 1024, `${texture.id} is too heavy`)
    assert.ok(textures[texture.id] > 0, `${texture.id} is not for sale yet`)
  }
})

test('every texture and poster is there', () => {
  for (const texture of TEXTURES) assert.ok(existsSync(`public${texture.url}`), texture.url)
  for (const game of GAMES) assert.ok(existsSync(`public/art/poster-${game.id}.webp`), game.id)
  for (const piece of PIECES) assert.ok(wall(piece).own.length >= 8)
})
