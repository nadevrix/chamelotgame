// The wardrobe: you on top, you inside a real game below, and the wall of textures beside them.
import { bank } from '../bank.js'
import { GAMES, PIECES, wall } from '../catalog.js'
import { h } from '../dom.js'
import { gameFrame } from '../frame.js'
import { mirror } from '../mirror.js'
import { paint } from '../paint.js'
import { askToEnter } from '../purse.js'
import { current } from '../session.js'
import { say, t } from '../text.js'
import { pictureOf, put, surprise, toSquare, undress, wearing } from '../wardrobe.js'

const STAY = 5200 // how long each game stays on show
let piece = 'shirt'

export function dressPage(page) {
  const words = t()
  const glass = h('div.glass')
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
  const show = showcase()
  page.append(h('section.dress', {},
    h('header.head', {}, h('h1', { text: words.wardrobe }), h('p', { text: words.wardrobeLead })),
    h('div.you', {},
      h('figure.mirror', {}, glass, h('figcaption', { text: words.drag })),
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
    const { own, also } = wall(piece)
    hooks.replaceChildren(plain, ...own.map(hang), h('p.also', { text: words.others }), ...also.map(hang))
  }
  draw()
  addEventListener('outfit', draw)
  const closeMirror = mirror(glass)
  return () => {
    removeEventListener('outfit', draw)
    closeMirror()
    show.close()
  }
}

/** One game after another, each of them really running. The next one loads before the last one leaves. */
function showcase() {
  const words = t()
  const stage = h('div.stage')
  const name = h('strong')
  const engine = h('span.engine')
  const dots = h('div.dots')
  let now = null
  let timer = 0
  let index = -1

  function go(to) {
    clearTimeout(timer)
    index = (to + GAMES.length) % GAMES.length
    const game = GAMES[index]
    const mine = index
    let drawn = false
    const next = gameFrame(game, { fitting: true, onDrawn: () => {
      if (drawn) return
      drawn = true
      setTimeout(() => arrive(next, game, mine), 260)
    } })
    next.frame.tabIndex = -1
    waiting?.close()
    waiting = next
    stage.append(next.frame)
  }
  let waiting = null

  function arrive(next, game, mine) {
    if (waiting !== next) return
    waiting = null
    next.frame.classList.add('on')
    const last = now
    now = next
    setTimeout(() => last?.close(), 320)
    name.textContent = game.name
    engine.textContent = say(game.engine)
    dots.replaceChildren(...GAMES.map((g, i) => h('button', { 'aria-label': g.name, 'aria-current': String(i === mine), onclick: () => go(i) })))
    timer = setTimeout(() => go(mine + 1), STAY)
  }
  go(0)

  return {
    element: h('figure.ingame', {},
      h('figcaption', {}, h('span', {}, `${words.inGame} `, name), engine),
      stage, h('div.under', {}, h('small', { text: words.live }), dots)),
    close() {
      clearTimeout(timer)
      waiting?.close()
      now?.close()
    },
  }
}
