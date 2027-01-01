// The shop front: the games are right there, one tap away.
import { bank } from '../bank.js'
import { GAMES } from '../catalog.js'
import { h } from '../dom.js'
import { hang } from '../hang.js'
import { askToBuy, contractLink, usd } from '../purse.js'
import { liveScene, playPosters, rise } from '../scene.js'
import { moreGames } from '../shelf.js'
import { say, t } from '../text.js'

const CODE = 'https://github.com/nadevrix/chamelotgame'
const LOOKS = ['', '-hibiscus', '-circuit', '-studs']
const SWATCHES = ['tartan', 'hibiscus', 'circuit', 'studs']
const COVERS = ['knit', 'camo', 'corduroy', 'denim'].map((name) => `/textures/${name}.webp`)

const ropes = () => [h('i.rope', { 'aria-hidden': 'true' }), h('i.rope', { 'aria-hidden': 'true' })]

function poster(game, words) {
  const film = h('video', { src: `/art/play-${game.id}.mp4`, muted: true, loop: true, playsinline: true, preload: 'none', 'aria-hidden': 'true' })
  return h('a.poster', { href: `#/play/${game.id}` }, ...ropes(),
    h('span.board', {},
      h('img', { src: `/art/poster-${game.id}.webp`, alt: game.name, width: 480, height: 720 }), film,
      h('span.about', {}, h('strong', { text: game.name }), h('span', { text: say(game.about) }), h('b.scale', { text: words.playGame }))))
}

/** One character in every game. The outfit changes by itself until somebody picks one. */
function sameInAll(words) {
  let look = 0
  const panels = GAMES.map((game, i) => h('a', { href: `#/play/${game.id}`, style: `--i:${i}` },
    h('span.glassy', {}, h('img', { src: `/art/you-${game.id}.webp`, alt: game.name, width: 420, height: 520 })), h('strong', { text: game.name })))
  const picks = SWATCHES.map((name, i) => h('button', { 'aria-pressed': String(i === 0), onclick: () => { clearInterval(clock); change(i) } },
    h('i', { style: `background-image:url("/textures/${name}.webp")` }), words.looks[i]))
  function change(next) {
    if (next === look) return
    look = next
    picks.forEach((pick, i) => pick.setAttribute('aria-pressed', String(i === look)))
    panels.forEach((panel, i) => {
      const box = panel.firstChild
      const image = h('img.fresh', { src: `/art/you-${GAMES[i].id}${LOOKS[look]}.webp`, alt: GAMES[i].name, width: 420, height: 520 })
      image.decode().catch(() => {}).then(() => {
        box.append(image)
        image.onanimationend = () => { while (box.firstChild !== image) box.firstChild.remove() }
      })
    })
  }
  const section = h('section.same', {}, h('h2', { text: words.same }), h('p', { text: words.sameLead }),
    h('div.looks', { role: 'group', 'aria-label': words.try }, ...picks), h('div.five', {}, ...panels))
  const clock = setInterval(() => {
    const box = section.getBoundingClientRect()
    if (!document.hidden && box.top < innerHeight * 0.6 && box.bottom > 120) change((look + 1) % LOOKS.length)
  }, 3600)
  return [section, () => clearInterval(clock)]
}

function goods(words) {
  return GAMES.flatMap((game) => Object.entries(game.items).filter(([, item]) => item.once).map(([code, item]) => {
    const price = h('b.scale', { text: `${usd(item.price)} USDC` })
    const good = h('button.good', { onclick: async () => { if (!good.disabled && await askToBuy(game, code)) own() } },
      h('img', { src: `/game/item-${code}.webp`, alt: '', loading: 'lazy', width: 200, height: 200 }),
      h('small', { text: game.name }), h('strong', { text: say(item.name) }), h('span', { text: say(item.does) }), price)
    const own = () => { good.disabled = true; price.textContent = words.yours }
    bank.owned(game).then((owned) => { if (owned[code]) own() })
    return good
  }))
}

export function homePage(page) {
  const words = t()
  const posters = GAMES.map((game) => poster(game, words))
  const front = h('section.front', {},
    h('div.sky'), h('canvas.dust', { 'aria-hidden': 'true' }),
    h('div.say', {},
      h('h1', {}, ...words.title.map((line) => h('span', { text: line }))),
      h('p', { text: words.lead }),
      h('div.row', {}, h('a.scale.big', { href: `#/play/${GAMES[0].id}`, text: words.playNow }), h('a.bark.big', { href: '#/dress', text: words.dressUp }))),
    h('div.limb', { 'aria-hidden': 'true' }, h('img.leon', { src: '/art/walker.webp', alt: '' }), h('img.branch', { src: '/art/branch.webp', alt: '' })),
    h('div.posters', {}, ...posters),
    h('i.lick', { 'aria-hidden': 'true' }), h('img.fly', { src: '/art/fly.webp', alt: '', 'aria-hidden': 'true' }),
    h('img.leaves.left', { src: '/art/leaves-left.webp', alt: '' }), h('img.leaves.right', { src: '/art/leaves-right.webp', alt: '' }))

  const [same, stopSame] = sameInAll(words)
  const yours = h('a.cover.empty', { href: '#/create' }, ...ropes(), h('span.board', {}, h('strong', { text: words.yourGame })))
  const covers = h('div.covers', {}, yours)
  const publish = h('section.publish', {},
    h('img.branch', { src: '/art/branch.webp', alt: '', loading: 'lazy' }), covers,
    h('div.pitch', {}, h('h2', { text: words.publish }), h('p', { text: words.publishLead }), h('a.scale.big', { href: '#/create', text: words.publishGo })))
  const skip = h('section.skip', {}, h('h2', { text: words.skip }), h('p', { text: words.skipLead }), h('div.goods', {}, ...goods(words)))

  page.append(front, same, skip, publish,
    h('footer.night', {}, h('p', { text: words.foot }),
      h('nav', {}, h('a', { href: '#/create', text: words.sell }), h('a', { href: contractLink, target: '_blank', rel: 'noopener', text: words.contract }), h('a', { href: CODE, target: '_blank', rel: 'noopener', text: words.code }))))

  let gone = false
  const stops = [liveScene(front), playPosters(posters), hang(posters), stopSame, rise(page.querySelectorAll('section:not(.front) > :is(h2, p), .looks, .five a, .good, .pitch'))]
  moreGames().catch(() => []).then((games) => {
    if (gone) return
    yours.before(...games.slice(0, 3).map((game, i) => h('a.cover', { href: `#/play/${game.id}` }, ...ropes(),
      h('span.board', { style: `background-image:url("${COVERS[i % COVERS.length]}")` }, h('strong', { text: game.name })))))
    stops.push(hang([...covers.children]))
  })
  return () => { gone = true; for (const stop of stops) stop() }
}
