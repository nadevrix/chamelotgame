// The shop front: the games are right there, one tap away.
import { bank } from '../bank.js'
import { GAMES } from '../catalog.js'
import { h } from '../dom.js'
import { hunt } from '../hunt.js'
import { askToBuy, contractLink, usd } from '../purse.js'
import { moreGames } from '../shelf.js'
import { say, t } from '../text.js'

const COVERS = ['knit', 'hibiscus', 'circuit', 'watermelon', 'camo'].map((name) => `/textures/${name}.webp`)

export function homePage(page) {
  const words = t()
  const poster = (game) => h('a.poster', { href: `#/play/${game.id}` },
    h('img', { src: `/art/poster-${game.id}.webp`, alt: game.name, width: 480, height: 720 }),
    h('span.about', { text: say(game.about) }), h('span.go', { text: words.playGame }))

  const tags = GAMES.flatMap((game) => Object.entries(game.items).filter(([, item]) => item.once).map(([code, item]) => {
    const price = h('b', { text: `${usd(item.price)} USDC` })
    const tag = h('button.tag', { onclick: async () => { if (!tag.disabled && await askToBuy(game, code)) own() } },
      h('img', { src: `/game/item-${code}.webp`, alt: '', loading: 'lazy', width: 118, height: 118 }),
      h('small', { text: game.name }), h('strong', { text: say(item.name) }), h('span', { text: say(item.does) }), price)
    const own = () => { tag.disabled = true; price.textContent = words.yours }
    bank.owned(game).then((owned) => { if (owned[code]) own() })
    return tag
  }))

  const fly = h('i.fly', { 'aria-hidden': 'true' })
  const tongue = h('i.lick', { 'aria-hidden': 'true' })
  const night = h('footer.night', {}, tongue, fly, h('img.face', { src: '/art/face.webp', alt: '', loading: 'lazy' }),
    h('p', { text: words.foot }),
    h('nav', {}, h('a', { href: '#/create', text: words.sell }), h('a', { href: contractLink, target: '_blank', rel: 'noopener', text: words.contract })),
    h('small', { text: words.testMoney }))

  page.append(
    h('section.front', {},
      h('div.say', {},
        h('h1', {}, ...words.title.map((line) => h('span', { text: line }))),
        h('p', { text: words.lead }),
        h('a.scale.big', { href: '#/dress', text: words.dressUp })),
      h('img.leon', { src: '/art/chameleon.webp', alt: '' }),
      h('div.posters', {}, ...GAMES.map(poster))),

    h('section.same', {},
      h('h2', { text: words.same }), h('p', { text: words.sameLead }),
      h('div.five', {}, ...GAMES.map((game) => h('a', { href: `#/play/${game.id}` },
        h('img', { src: `/art/you-${game.id}.webp`, alt: game.name, loading: 'lazy', width: 420, height: 520 }), h('span', { text: game.name }))))),

    h('section.theirs', { hidden: true }, h('h2', { text: words.theirs }), h('div.covers')),
    h('section.skip', {}, h('h2', { text: words.skip }), h('p', { text: words.skipLead }), h('div.tags', {}, ...tags)),
    night)

  const theirs = page.querySelector('.theirs')
  moreGames().then((games) => {
    if (!games.length) return
    theirs.hidden = false
    theirs.querySelector('.covers').append(...games.map((game, i) => h('a.cover', { href: `#/play/${game.id}`, style: `background-image:url("${COVERS[i % COVERS.length]}")` }, h('strong', { text: game.name }))))
  })

  return hunt(night, fly, tongue)
}
