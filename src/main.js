import '@fontsource/shrikhand'
import '@fontsource-variable/onest'
import { askAge } from './age.js'
import { h } from './dom.js'
import { NAME } from './name.js'
import { createPage } from './pages/create.js'
import { dressPage } from './pages/dress.js'
import { homePage } from './pages/home.js'
import { playPage } from './pages/play.js'
import { purse } from './purse.js'
import { findGame } from './shelf.js'
import { lang, setLang, t } from './text.js'

const bar = document.getElementById('bar')
const page = document.getElementById('page')
let leave = null

function drawBar(where) {
  const words = t()
  const link = (to, text) => h('a', { href: `#/${to}`, 'aria-current': where === to ? 'page' : null, text })
  bar.replaceChildren(
    h('a.brand', { href: '#/' }, h('img', { src: '/art/icon.webp', alt: '', width: 40, height: 40 }), NAME),
    h('nav', {}, link('', words.play), link('dress', words.dress), link('create', words.create)),
    h('div.side', {}, purse(),
      h('button.tongue', { 'aria-label': lang() === 'en' ? 'Ver en español' : 'View in English', text: lang() === 'en' ? 'ES' : 'EN', onclick: () => setLang(lang() === 'en' ? 'es' : 'en') })))
}

async function route() {
  leave?.()
  leave = null
  const [where = '', id] = location.hash.replace(/^#\/?/, '').split('/')
  const visit = location.href
  const game = where === 'play' ? await findGame(id) : null
  if (visit !== location.href) return // they have already gone somewhere else
  drawBar(game ? 'play' : where)
  document.body.dataset.page = game ? 'play' : where || 'home'
  page.replaceChildren()
  scrollTo(0, 0)
  if (game) leave = playPage(page, game)
  else if (where === 'dress') leave = dressPage(page)
  else if (where === 'create') leave = createPage(page)
  else leave = homePage(page)
}

/** Money or player changed: only the bar needs to know, so a running game is left alone. */
function redrawBar() {
  const { page: where } = document.body.dataset
  drawBar(where === 'home' ? '' : where)
}

document.documentElement.lang = lang()
addEventListener('hashchange', route)
addEventListener('lang', route)
addEventListener('player', redrawBar)
addEventListener('money', redrawBar)
route()
askAge()
