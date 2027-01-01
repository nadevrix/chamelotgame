// Games from other creators. The list is the contract itself: once a game is approved there, it is here.
import chain from './chain.json'
import { GAMES } from './catalog.js'

const ours = Math.max(...Object.values(chain.games).map((game) => game.id))
let loading = null

async function load() {
  const { gamesAfter } = await import('./stellar.js')
  return (await gamesAfter(ours)).filter((game) => /^https?:\/\//.test(game.url)).map((game) => ({
    id: `g${game.id}`, name: game.name, url: game.url, chain: { id: game.id, items: Object.fromEntries(game.items.map((item) => [item.name, item.id])) },
    items: Object.fromEntries(game.items.map((item) => [item.name, { price: item.price, once: item.once, name: item.name }])),
  }))
}

export function moreGames() {
  loading ??= load().catch((error) => { loading = null; console.warn(error); return [] })
  return loading
}

export const findGame = async (id) => GAMES.find((game) => game.id === id) ?? (await moreGames()).find((game) => game.id === id)
