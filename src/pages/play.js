import { bank } from '../bank.js'
import { h } from '../dom.js'
import { gameFrame } from '../frame.js'
import { askToBuy } from '../purse.js'
import { say, t } from '../text.js'

export function playPage(page, game) {
  const words = t()
  const open = gameFrame(game, { owned: () => bank.owned(game), buy: (item) => askToBuy(game, item) })
  const table = h('div.table', {}, open.frame)
  page.append(h('section.playing', {},
    h('div.strip', {},
      h('a.bark', { href: '#/', text: `← ${words.back}` }),
      h('strong', { text: game.name }), game.engine ? h('span.engine', { text: say(game.engine) }) : '',
      h('span.gap'),
      h('a.bark', { href: '#/dress', text: words.change }),
      h('button.bark', { text: words.full, onclick: () => table.requestFullscreen?.() })),
    table))
  open.frame.onload = () => open.frame.focus()
  return open.close
}
