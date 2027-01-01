// Runs a game in a closed frame and answers its questions. This is the other half of square.js.
import { h } from './dom.js'
import { lang } from './text.js'
import { dressed, followOutfit } from './wardrobe.js'

/**
 * The frame has no origin of its own, so a game cannot read this page, its storage or a wallet.
 * All it can do is ask: what is the player wearing, what do they own, may I sell them this.
 */
export function gameFrame(game, { fitting = false, player = null, owned = () => ({}), buy = async () => false, onDrawn, onSells } = {}) {
  const frame = h('iframe', {
    src: game.url + (fitting ? `${game.url.includes('?') ? '&' : '?'}fitting` : ''),
    title: game.name, sandbox: 'allow-scripts allow-pointer-lock', allow: 'autoplay *; fullscreen *; gamepad *',
  })
  // The address was reviewed, and only that address. A game that walks off to another page is shut.
  let loads = 0
  frame.addEventListener('load', () => { if (++loads > 1) frame.remove() })
  let asking = false
  let quietUntil = 0
  const tell = (type, data) => frame.contentWindow?.postMessage({ square: 1, type, ...data }, '*')

  async function listen(event) {
    if (event.source !== frame.contentWindow || event.data?.square !== 1) return
    const { type, item, call } = event.data
    if (type === 'hello') {
      const prices = Object.fromEntries(Object.entries(game.items ?? {}).map(([code, item]) => [code, `${item.price.toFixed(2)} USDC`]))
      tell('init', { skin: await dressed(), owned: await owned(), prices, player, fitting, lang: lang() })
    }
    if (type === 'worn') onDrawn?.()
    if (type === 'sells' && Array.isArray(event.data.items)) {
      onSells?.(event.data.items.map((item) => ({ name: String(item?.name).slice(0, 40), price: Number(item?.price), once: item?.once !== false })).filter((item) => item.price > 0).slice(0, 10))
    }
    if (type === 'buy') {
      let ok = false
      if (!fitting && !asking && Object.hasOwn(game.items ?? {}, item) && Date.now() > quietUntil) {
        asking = true // one question at a time
        try { ok = !!await buy(item) } finally { asking = false }
        if (!ok) quietUntil = Date.now() + 2000 // a no is a no: a game cannot ask again right away
      }
      tell('bought', { call, ok, owned: await owned() })
    }
  }
  const outfit = followOutfit((skin) => tell('skin', { skin }))
  addEventListener('message', listen)

  return {
    frame,
    close() {
      removeEventListener('message', listen)
      outfit.stop()
      frame.remove()
    },
  }
}
