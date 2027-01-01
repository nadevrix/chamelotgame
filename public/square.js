/*
 * square.js: one character, every game.
 *
 *   <script src="https://.../square.js"></script>
 *
 * A character is seven pieces: head, hair, shirt, trousers, shoes, hat and extra.
 * Each piece is one square picture. Your game decides how to wrap it.
 *
 *   const square = await Square.ready()
 *   square.piece('shirt')            the picture, as a 128 x 128 canvas (any size: piece('shirt', 64))
 *   square.color('shirt')            its main colour, like '#d8452e'
 *   square.has('hat')                hat and extra can be missing
 *   square.onSkin(draw)              runs now, and again whenever the player changes clothes
 *   square.fitting                   true in the fitting room: show the character, skip the menus
 *   square.player                    { id, name }, or null for a guest
 *   square.lang                      'en' or 'es', the language the player chose
 *   square.owned('pickaxe')          how many of an item the player has
 *   square.sells({ 'pickaxe': 2 })   what your game sells and for how much, in USDC
 *   square.price('pickaxe')          what to write on the price tag, like '2.00 USDC'
 *   await square.buy('pickaxe')      opens the arcade's own window; true once it is paid
 *
 * The game runs in a closed frame. It never sees a wallet, a key or a balance.
 * Opened on its own, outside the arcade, everything works with sample clothes and free items.
 */
(function () {
  'use strict'

  // Firefox throws when a closed frame looks for gamepads, and some engines stop right there.
  const pads = navigator.getGamepads && navigator.getGamepads.bind(navigator)
  if (pads) {
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: function () {
      try { return pads() } catch (error) { return [] }
    } })
  }

  const SIZE = 128
  const PIECES = ['head', 'hair', 'shirt', 'trousers', 'shoes', 'hat', 'extra']
  const arcade = window.parent !== window ? window.parent : null
  const drawers = []
  const waiting = new Map()
  let owned = {}
  let prices = {}
  const asked = {}
  let calls = 0

  function canvas(size) {
    const c = document.createElement('canvas')
    c.width = c.height = size
    return c
  }

  // ---- The clothes everyone starts with, drawn on a 16 x 16 grid ----

  function sew(color, draw) {
    const c = canvas(SIZE)
    const g = c.getContext('2d')
    const dot = SIZE / 16
    const box = (fill, x, y, w, h) => {
      g.fillStyle = fill
      g.fillRect(x * dot, y * dot, w * dot, h * dot)
    }
    box(color, 0, 0, 16, 16)
    draw(box)
    for (let i = 0; i < 220; i++) {
      box(i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)', (i * 7.31) % 16, (i * 4.17) % 16, 0.5, 0.5)
    }
    return c
  }

  const START = {
    head: () => sew('#dc9c6f', (box) => {
      box('#3a2430', 2.5, 5, 3.5, 0.8); box('#3a2430', 10, 5, 3.5, 0.8)
      box('#fff3df', 3, 7, 3, 2.5); box('#fff3df', 10, 7, 3, 2.5)
      box('#2a1a1e', 4.2, 7, 1.6, 2.5); box('#2a1a1e', 10.4, 7, 1.6, 2.5)
      box('#c47f55', 7.3, 8.5, 1.4, 2.2)
      box('#e07f62', 1, 10.5, 2.6, 1.6); box('#e07f62', 12.4, 10.5, 2.6, 1.6)
      box('#8f3a35', 5.5, 12.4, 5, 1); box('#8f3a35', 10.2, 11.6, 0.8, 1)
    }),
    hair: () => sew('#40252e', (box) => {
      for (let x = 0; x < 16; x += 2) box(x % 4 ? '#5a3540' : '#301a22', x, 0, 0.9, 16)
    }),
    shirt: () => sew('#f0dfc0', (box) => {
      for (let y = 1; y < 16; y += 4) box('#d8452e', 0, y, 16, 2)
      box('#2b2b33', 6, 0, 4, 0.8)
    }),
    trousers: () => sew('#34557f', (box) => {
      box('#26405f', 0, 0, 16, 1.4); box('#d9a441', 7.6, 0.2, 0.9, 0.9)
      box('#26405f', 7.7, 1.4, 0.6, 14.6); box('#4d72a0', 1.5, 3, 4.5, 0.5); box('#4d72a0', 10, 3, 4.5, 0.5)
    }),
    shoes: () => sew('#f2b632', (box) => {
      box('#f5ecd9', 0, 12, 16, 4); box('#2b2b33', 0, 11.3, 16, 0.7)
      for (let y = 2; y < 10; y += 2.6) box('#f5ecd9', 4, y, 8, 0.9)
    }),
  }

  const wardrobe = {}
  const plain = () => PIECES.forEach((name) => { wardrobe[name] = START[name] ? START[name]() : null })

  async function picture(url) {
    const image = new Image()
    image.src = url
    await image.decode()
    const c = canvas(SIZE)
    c.getContext('2d').drawImage(image, 0, 0, SIZE, SIZE)
    return c
  }

  /** Puts on a whole outfit: { shirt: 'data:image/png...', hat: null, ... }. */
  let changes = 0
  async function wear(outfit) {
    const mine = ++changes
    const next = {}
    await Promise.all(PIECES.map(async (name) => {
      const url = outfit && outfit[name]
      next[name] = (url ? await picture(url).catch(() => null) : null) || (START[name] ? START[name]() : null)
    }))
    if (mine === changes) Object.assign(wardrobe, next) // otherwise they have changed again already
  }

  function check(name) {
    if (!PIECES.includes(name)) throw new Error('square.js: there is no piece called "' + name + '". Use one of: ' + PIECES.join(', '))
  }

  function tell(type, data) {
    if (arcade) arcade.postMessage(Object.assign({ square: 1, type: type }, data), '*')
  }

  const api = {
    pieces: PIECES.slice(),
    player: null,
    lang: 'en',
    fitting: new URLSearchParams(location.search).has('fitting'),

    has: function (name) {
      check(name)
      return !!wardrobe[name]
    },

    /** A fresh copy of one piece. It is empty and see-through if the player wears nothing there. */
    piece: function (name, size) {
      check(name)
      const c = canvas(size || SIZE)
      const g = c.getContext('2d')
      g.imageSmoothingEnabled = c.width < SIZE
      if (wardrobe[name]) g.drawImage(wardrobe[name], 0, 0, c.width, c.height)
      return c
    },

    color: function (name) {
      check(name)
      if (!wardrobe[name]) return '#808080'
      const data = wardrobe[name].getContext('2d').getImageData(0, 0, SIZE, SIZE).data
      const seen = new Map()
      let best = null
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue
        const key = (data[i] >> 5 << 6) | (data[i + 1] >> 5 << 3) | (data[i + 2] >> 5)
        const sum = seen.get(key) || [0, 0, 0, 0]
        sum[0] += data[i]; sum[1] += data[i + 1]; sum[2] += data[i + 2]; sum[3]++
        seen.set(key, sum)
        if (!best || sum[3] > best[3]) best = sum
      }
      if (!best) return '#808080'
      return '#' + best.slice(0, 3).map((v) => Math.round(v / best[3]).toString(16).padStart(2, '0')).join('')
    },

    onSkin: function (draw) {
      drawers.push(draw)
      draw(api)
      tell('worn')
    },

    owned: function (item) {
      return owned[item] || 0
    },

    /**
     * Your upgrades and their prices: { 'Golden pickaxe': 2, 'Air tank': { price: 0.1, once: false } }.
     * The arcade reads this when you upload the game and registers it in the contract. After that, the
     * price in the contract is the one that counts.
     */
    sells: function (items) {
      const list = Object.keys(items).map(function (name) {
        const deal = typeof items[name] === 'number' ? { price: items[name] } : items[name]
        asked[name] = Number(deal.price).toFixed(2) + ' USDC'
        return { name: name, price: Number(deal.price), once: deal.once !== false }
      })
      tell('sells', { items: list })
    },

    /** The price to show next to an item. */
    price: function (item) {
      return prices[item] || asked[item] || ''
    },

    buy: function (item) {
      if (!arcade) {
        owned[item] = (owned[item] || 0) + 1
        return Promise.resolve(true)
      }
      return new Promise((done) => {
        const call = ++calls
        waiting.set(call, done)
        tell('buy', { item: String(item), call: call })
      })
    },
  }

  let open
  const opened = new Promise((done) => { open = done })

  window.addEventListener('message', async function (event) {
    const message = event.data
    if (!arcade || event.source !== arcade || !message || message.square !== 1) return
    if (message.type === 'init') {
      api.player = message.player || null
      api.fitting = !!message.fitting
      api.lang = message.lang === 'es' ? 'es' : 'en'
      owned = message.owned || {}
      prices = message.prices || {}
      await wear(message.skin)
      open(api)
    } else if (message.type === 'skin') {
      await wear(message.skin)
      drawers.forEach((draw) => draw(api))
      tell('worn')
    } else if (message.type === 'bought') {
      owned = message.owned || owned
      const done = waiting.get(message.call)
      waiting.delete(message.call)
      if (done) done(!!message.ok)
    }
  })

  plain()
  tell('hello')
  setTimeout(() => open(api), arcade ? 3000 : 0)

  window.Square = {
    pieces: PIECES.slice(),
    ready: () => opened,
    /** For the arcade's own mirror: changes the clothes without a frame. */
    wear: async (outfit) => {
      await wear(outfit)
      drawers.forEach((draw) => draw(api))
    },
    /** The starting picture of a piece, or null for hat and extra. The editor uses it too. */
    start: (name) => (START[name] ? START[name]() : null),
  }
})()
