// The wardrobe: you inside the real game that you choose, and the textures beside it.
import { bank } from '../bank.js'
import { GAMES, PIECES, wall } from '../catalog.js'
import { h } from '../dom.js'
import { gameFrame } from '../frame.js'
import { paint } from '../paint.js'
import { askToBuyTexture, askToEnter, usd } from '../purse.js'
import { current } from '../session.js'
import { moreGames } from '../shelf.js'
import { say, t } from '../text.js'
import { pictureOf, put, surprise, toSquare, trying, tryOn, undress, wearing } from '../wardrobe.js'

let piece = 'shirt'
let shown = GAMES[0].id // the game in the viewer

export function dressPage(page) {
  const words = t()
  const rack = h('div.rack', { role: 'tablist' })
  const hooks = h('div.wall')
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true })
  file.onchange = async () => {
    if (!file.files[0]) return
    const url = URL.createObjectURL(file.files[0])
    try {
      put({ [piece]: await toSquare(url) })
    } catch {
      file.value = ''
    }
  }

  const kept = h('p.note', { role: 'status' })
  const keep = h('button.scale', { text: words.keep })
  keep.onclick = async () => {
    if (!current() && !await askToEnter()) return
    if (trying() && !await buyIt()) tryOn()
    keep.disabled = true
    kept.textContent = words.keeping
    try {
      const hash = await bank.saveOutfit()
      kept.replaceChildren(words.kept, ' ', h('a', { href: `https://stellar.expert/explorer/testnet/tx/${hash}`, target: '_blank', rel: 'noopener', text: words.proof }))
    } catch (error) {
      console.warn(error)
      kept.textContent = words.broken
    }
    keep.disabled = false
  }
  let bought = {}
  const offer = h('div.offer', { role: 'status' })
  const learn = async () => { bought = await bank.textures().catch(() => bought); draw() }
  /** Buys what the player is trying on, and then it stays on. */
  async function buyIt() {
    const texture = trying()
    if (!await askToBuyTexture(texture)) return false
    bought = { ...bought, [texture.id]: true }
    put({ [texture.piece]: texture.id })
    return true
  }
  const show = showcase(offer)
  page.append(h('section.dress', {},
    h('header.head', {}, h('h1', { text: words.wardrobe }), h('p', { text: words.wardrobeLead })),
    h('div.you', {},
      show.element),
    h('div.closet', {}, rack, hooks,
      h('div.tools', {},
        h('button.scale', { onclick: () => surprise(), text: words.surprise }),
        h('button.bark', { onclick: () => file.click(), text: words.upload }),
        h('button.bark', { onclick: () => paint(piece), text: words.paint }),
        h('button.bark', { onclick: () => undress(), text: words.reset }),
        file),
      h('div.tools', {}, keep, kept))))

  function draw() {
    rack.replaceChildren(...PIECES.map((name) => {
      const url = pictureOf(name)
      return h('button.peg', { role: 'tab', 'aria-selected': String(name === piece), onclick: () => { piece = name; draw() } },
        h('span.swatch', { style: url ? `background-image:url("${url}")` : '' }), words.pieces[name])
    }))
    const worn = wearing(piece)
    const plain = h('button.cloth.plain', { 'aria-pressed': String(!worn), onclick: () => put({ [piece]: null }) },
      h('span.name', { text: ['hat', 'extra'].includes(piece) ? words.none : words.start }))
    const hang = (texture) => h('button.cloth', {
      'aria-pressed': String(worn === texture.id), title: say(texture.name),
      style: `background-image:url("${texture.url}")`, onclick: () => put({ [piece]: texture.id }),
    }, h('span.name', { text: say(texture.name) }))
    const { own, also, sold } = wall(piece)
    const sell = (texture) => h('button.cloth.premium', {
      'aria-pressed': String(worn === texture.id), style: `background-image:url("${texture.url}")`,
      onclick: () => (bought[texture.id] ? put({ [piece]: texture.id }) : tryOn(texture)),
    }, h('span.name', { text: say(texture.name) }), h('b', { text: bought[texture.id] ? words.yours : `${usd(texture.price)} USDC` }))
    hooks.replaceChildren(
      h('p.also', {}, h('strong', { text: words.premium }), words.premiumLead), ...sold.map(sell),
      h('p.also', {}, h('strong', { text: words.free })), plain, ...own.map(hang), ...also.map(hang))
    const on = trying()
    offer.hidden = !on
    if (on) offer.replaceChildren(h('p', {}, `${words.tryingOn} `, h('strong', { text: say(on.name) })),
      h('button.scale', { text: `${words.buyFor} ${usd(on.price)} USDC`, onclick: buyIt }), h('button.bark', { 'aria-label': words.takeOff, title: words.takeOff, text: '✕', onclick: () => tryOn() }))
  }
  draw()
  learn()
  addEventListener('outfit', draw)
  addEventListener('player', learn)
  return () => {
    removeEventListener('outfit', draw)
    removeEventListener('player', learn)
    tryOn()
    show.close()
  }
}

/** One real game at a time, the one the player chooses. The next one loads before the last one leaves. */
function showcase(offer) {
  const words = t()
  const cover = h('div.cover-up', {}, h('span')) // the poster, while the game opens
  const stage = h('div.stage', {}, cover)
  const name = h('strong')
  const engine = h('span.engine')
  const row = h('div.picks')
  const search = h('input', { type: 'search', placeholder: words.findGame, 'aria-label': words.findGame, oninput: () => list() })
  let games = GAMES
  let now = null
  let waiting = null
  let closed = false

  function open(game) {
    shown = game.id
    let drawn = false
    const next = gameFrame(game, { fitting: true, onDrawn: () => {
      if (drawn) return
      drawn = true
      setTimeout(() => arrive(next), 120)
    } })
    next.frame.tabIndex = -1
    waiting?.close()
    waiting = next
    cover.style.backgroundImage = `url("${GAMES.includes(game) ? `/art/poster-${game.id}.webp` : '/textures/knit.webp'}")`
    cover.firstChild.textContent = `${words.opening} ${game.name}…`
    cover.classList.add('on')
    stage.append(next.frame)
    name.textContent = game.name
    engine.textContent = game.engine ? say(game.engine) : ''
    list()
  }

  function arrive(next) {
    if (waiting !== next) return
    waiting = null
    next.frame.classList.add('on')
    cover.classList.remove('on')
    const last = now
    now = next
    setTimeout(() => last?.close(), 320)
  }

  const step = (by) => open(games[(games.findIndex((game) => game.id === shown) + by + games.length) % games.length])

  function list() {
    const wanted = search.value.trim().toLowerCase()
    const found = games.filter((game) => game.name.toLowerCase().includes(wanted))
    row.replaceChildren(...found.map((game) => h('button', { 'aria-pressed': String(game.id === shown), onclick: () => open(game) },
      GAMES.includes(game) ? h('img', { src: `/art/poster-${game.id}.webp`, alt: '' }) : h('i'), h('span', { text: game.name }))))
    if (!found.length) row.append(h('p', { text: words.noGame }))
  }

  open(games.find((game) => game.id === shown) ?? games[0])
  moreGames().then((more) => { if (!closed) { games = [...GAMES, ...more]; list() } })

  return {
    element: h('figure.ingame', {},
      h('figcaption', {}, h('span', {}, `${words.inGame} `, name), engine),
      h('div.view', {}, stage,
        h('button.turn.back', { 'aria-label': words.lastGame, onclick: () => step(-1), text: '‹' }),
        h('button.turn', { 'aria-label': words.nextGame, onclick: () => step(1), text: '›' }), offer),
      search, row),
    close() {
      closed = true
      waiting?.close()
      now?.close()
    },
  }
}
