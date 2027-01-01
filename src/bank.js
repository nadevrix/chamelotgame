// Balance, purchases and saved clothes of the current player. Every one of them lives on Stellar.
import chain from './chain.json'
import { PIECES, PREMIUM } from './catalog.js'
import { NAME } from './name.js'
import { current, signer } from './session.js'
import { pictureOf, put, toSquare, wearing } from './wardrobe.js'

const network = () => import('./stellar.js')
const key = (what) => `${what}:${chain.contract}:${current()?.address}`
const read = (what) => JSON.parse(localStorage.getItem(key(what)) ?? 'null')
/** The contract's number for each thing a game sells. */
const numbers = (game) => (game.chain ?? chain.games[game.id])?.items ?? {}
const write = (what, value) => localStorage.setItem(key(what), JSON.stringify(value))

export const bank = {
  /** USDC, or null when there is no player or the account cannot hold USDC yet. */
  async balance() {
    return current() ? (await network()).balance(current().address) : null
  },

  /** Free test money for a wallet that has none. */
  async topUp() {
    if (current().kind === 'passkey') await (await import('./passkey.js')).topUp(current().address)
    else await (await network()).setUp(current().address, await signer())
    dispatchEvent(new Event('money'))
  },

  /** What the player owns in a game. Asks the contract, but never keeps a game waiting for long. */
  async owned(game) {
    if (!current()) return {}
    const items = numbers(game)
    const ask = async () => {
      const { owned } = await network()
      const counts = await Promise.all(Object.entries(items).map(async ([code, id]) => [code, Number(await owned(current().address, id))]))
      const all = Object.fromEntries(counts.filter(([, n]) => n > 0))
      write(`owned-${game.id}`, all)
      return all
    }
    const known = () => read(`owned-${game.id}`) ?? {}
    return Promise.race([ask().catch(known), new Promise((done) => setTimeout(() => done(known()), 1800))])
  },

  /** Pays for an item and returns the hash of the payment. */
  async buy(game, code) {
    const { buy } = await network()
    const hash = await buy(current().address, await signer(), numbers(game)[code])
    const owned = read(`owned-${game.id}`) ?? {}
    write(`owned-${game.id}`, { ...owned, [code]: (owned[code] ?? 0) + 1 })
    write('receipts', [{ hash, game: game.name, item: game.items[code].name, when: Date.now() }, ...(read('receipts') ?? [])].slice(0, 20))
    dispatchEvent(new Event('money'))
    return hash
  },

  /** Textures the player has bought, by id. */
  async textures() {
    if (!current()) return {}
    const known = read('textures') ?? {}
    const { owned } = await network()
    const counts = await Promise.all(PREMIUM.map(async ({ id }) => [id, known[id] || Number(await owned(current().address, chain.textures[id])) > 0]))
    const all = Object.fromEntries(counts.filter(([, has]) => has))
    write('textures', all)
    return all
  },

  async buyTexture(texture) {
    const { buy } = await network()
    const hash = await buy(current().address, await signer(), chain.textures[texture.id])
    write('textures', { ...read('textures'), [texture.id]: true })
    write('receipts', [{ hash, game: NAME, item: texture.name, when: Date.now() }, ...(read('receipts') ?? [])].slice(0, 20))
    dispatchEvent(new Event('money'))
    return hash
  },

  receipts: () => read('receipts') ?? [],

  async sendGame(game, onStep) {
    return (await network()).sendGame(current().address, await signer(), game, onStep)
  },

  /** Saves the outfit in the contract, so any game or site can read it. Only sends what changed. */
  async saveOutfit() {
    const saved = read('saved') ?? {}
    const now = Object.fromEntries(PIECES.map((piece) => [piece, wearing(piece)]))
    const changed = PIECES.filter((piece) => (saved[piece] ?? null) !== now[piece])
    if (!changed.length) return read('saved-hash')
    const pieces = await Promise.all(changed.map(async (piece) => {
      if (!now[piece]) return [PIECES.indexOf(piece), null]
      const picture = await toSquare(pictureOf(piece))
      return [PIECES.indexOf(piece), new Uint8Array(await (await fetch(picture)).arrayBuffer())]
    }))
    const { wear } = await network()
    const hash = await wear(current().address, await signer(), pieces)
    write('saved', now)
    write('saved-hash', hash)
    return hash
  },

  /** Brings back the clothes saved from another device. */
  async loadOutfit() {
    const { skinOf } = await network()
    const skin = await skinOf(current().address)
    if (!skin.length) return
    const pictures = Object.fromEntries(skin.map(([piece, bytes]) => [PIECES[piece], `data:image/webp;base64,${btoa(String.fromCharCode(...bytes))}`]))
    put(pictures)
    write('saved', pictures)
  },
}
