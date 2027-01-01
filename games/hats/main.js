// Hats: wear all of them at once. Engine: KAPLAY.
import kaplay from 'kaplay'
import { drawAnvil, drawBody, drawHat, drawTag, SHAPES } from './art.js'

const TEXT = {
  en: { title: 'HATS', start: 'Catch them on your head. Move gently: the tower leans. Mind the anvils.', go: 'Put them on', again: 'Again', got: 'hats at once', best: 'Best', glue: 'Hat glue: leans less', pile: 'Ten hats, right now' },
  es: { title: 'HATS', start: 'Atrápalos con la cabeza. Muévete suave: la torre se inclina. Cuidado con los yunques.', go: 'A ponérselos', again: 'Otra vez', got: 'gorros a la vez', best: 'Récord', glue: 'Pegamento: se inclina menos', pile: 'Diez gorros, ahora mismo' },
}
const LIVES = 3
const STEP = 23 // height each hat adds
const BODY = 168
const PILE = 10
const LINGER = { resting: 0.5, playing: 0.9 } // seconds standing next to something before it offers itself
const CONFETTI = ['#d8402c', '#f5b82e', '#2b74c4', '#e86aa0', '#fbf3df']

// The whole game is free. These two only save time. They sit on the grass with their price on.
const OFFERS = [{ code: 'glue', at: 0.13 }, { code: 'pile', at: 0.87 }]

const square = await Square.ready()
const text = TEXT[square.lang]
const count = document.getElementById('count')
const panel = document.getElementById('panel')

const k = kaplay({ global: false, background: '#5dbfa8', pixelDensity: Math.min(devicePixelRatio, 2), loadingScreen: false, debug: false })
k.loadSprite('paper', '/game/paper.webp')
k.loadSprite('anvil', drawAnvil().toDataURL())
for (const { code } of OFFERS) {
  k.loadSprite(code, `/game/item-${code}.webp`)
  k.loadSprite(`tag ${code}`, drawTag(text[code], square.price(code)).toDataURL())
}

const FABRICS = ['hat', 'shirt', 'trousers', 'shoes', 'hair', 'extra']
let hats = []
square.onSkin(() => {
  const fabrics = FABRICS.filter((name) => square.has(name))
  // Every fabric gets two cuts, and no two fabrics share the same pair.
  hats = fabrics.flatMap((name, i) => [SHAPES[i % 6], SHAPES[(i * 2 + 1) % 6]].map((shape) => {
    const sprite = `hat ${name} ${shape}`
    k.loadSprite(sprite, drawHat(square.piece(name, 128), shape).toDataURL())
    return sprite
  }))
  k.loadSprite('body', drawBody(square).toDataURL())
})

const any = () => hats[Math.floor(Math.random() * hats.length)]
const state = { running: false, asking: false, x: k.width() / 2, speed: 0, lean: 0, pile: [], falling: [], bits: [], lives: LIVES, next: 0, time: 0, most: 0, bump: 0 }
let best = 0

function start(head = 0) {
  Object.assign(state, { running: true, speed: 0, lean: 0, falling: [], lives: LIVES, next: 0.3, time: 0, most: 0 })
  state.pile = Array.from({ length: head }, any)
  panel.hidden = true
}

function end() {
  state.running = false
  state.falling = []
  show(String(state.most), `${state.most} ${text.got}. ${text.best}: ${best}.`, text.again)
}

function show(title, line, label) {
  const make = (tag, words) => Object.assign(document.createElement(tag), { textContent: words })
  const heading = make('h1', '')
  heading.style.setProperty('--letters', Math.max(3, title.length))
  heading.append(...[...title].map((letter) => make('span', letter)))
  const go = make('button', label)
  go.onclick = () => start()
  panel.replaceChildren(heading, make('p', line), go)
  panel.hidden = false
}

// ---- Where things are ----

const size = () => Math.min(1.35, k.height() / 560, k.width() / 330, (k.height() * 0.7) / (BODY + state.pile.length * STEP))
const floor = () => k.height() * 0.93

/** Where hat number `i` is. The higher it is, the further it swings. */
function spot(i, s = size()) {
  return k.vec2(state.x + state.lean * Math.pow(i, 1.35) * s, floor() - (BODY - 20 + i * STEP) * s)
}

// ---- Things for sale ----

const onSale = () => OFFERS.filter(({ code }) => code !== 'glue' || !square.owned('glue'))
const shelf = () => k.clamp(k.width() / 760, 0.62, 1) // how big the things for sale are
const placeOf = ({ at }) => Math.max(112 * shelf(), Math.min(k.width() - 112 * shelf(), at * k.width()))

/** Everything stops while the arcade asks. A "no" counts for the whole run, unless they tap the thing again. */
async function offer(thing) {
  if (state.asking) return
  state.asking = true
  const bought = await square.buy(thing.code)
  state.asking = false
  keys.clear()
  thing.refused = true
  if (!bought) return
  party(placeOf(thing), floor() - 60, 40)
  if (thing.code !== 'pile') return
  if (!state.running) start()
  state.pile.push(...Array.from({ length: PILE }, any))
}

function browse(dt) {
  for (const thing of onSale()) {
    thing.near = Math.abs(placeOf(thing) - state.x) < 62 * shelf()
    thing.waited = thing.near ? (thing.waited ?? 0) + dt : 0
    if (!thing.near && !state.running) thing.refused = false
    if (!thing.refused && thing.waited > LINGER[state.running ? 'playing' : 'resting']) offer(thing)
  }
}

// ---- Playing ----

const keys = new Set()
let pointer = null
const follow = (e) => { if (!e.target.closest?.('button')) pointer = e.clientX }
addEventListener('pointermove', follow)
addEventListener('pointerdown', (e) => {
  follow(e)
  if (e.target.closest?.('button')) return
  const touched = onSale().find((thing) => Math.abs(placeOf(thing) - e.clientX) < 90 * shelf() && e.clientY > floor() - 230 * shelf())
  if (touched) offer(touched)
})
addEventListener('keydown', (e) => {
  keys.add(e.code)
  if (e.code.startsWith('Arrow')) pointer = null
})
addEventListener('keyup', (e) => keys.delete(e.code))

function party(x, y, many, colors = CONFETTI) {
  for (let i = 0; i < many; i++) state.bits.push({ x, y, vx: (Math.random() - 0.5) * 460, vy: -120 - Math.random() * 330, turn: Math.random() * 360, left: 0.9, color: k.Color.fromHex(colors[i % colors.length]) })
}

function walk(dt) {
  const before = state.x
  const side = keys.has('ArrowRight') - keys.has('ArrowLeft')
  if (side) state.x += side * 430 * dt
  else if (pointer !== null) state.x += (pointer - state.x) * Math.min(1, dt * 7)
  state.x = Math.max(40, Math.min(k.width() - 40, state.x))
  state.speed = (state.x - before) / Math.max(dt, 0.001)
  const soft = square.owned('glue') ? 0.5 : 1
  state.lean += (-state.speed * 0.0042 * soft + Math.sin(state.time * 1.9) * 0.16 * soft - state.lean) * Math.min(1, dt * 4)
}

function update(dt) {
  state.next -= dt
  if (state.next <= 0) {
    state.next = Math.max(0.42, 1.15 - state.time * 0.009)
    const bad = state.time > 8 && Math.random() < 0.2
    state.falling.push({
      x: 50 + Math.random() * (k.width() - 100), y: -40, bad, art: bad ? 'anvil' : any(),
      speed: (bad ? 330 : 190) + state.time * 2.4, drift: bad ? 0 : Math.random() * 60 - 30, turn: Math.random() * 6,
    })
  }

  const top = spot(state.pile.length)
  for (const thing of state.falling) {
    const was = thing.y
    thing.y += thing.speed * dt
    thing.x += Math.sin(state.time * 2 + thing.turn) * thing.drift * dt
    const reach = (thing.bad ? 44 : 58) * Math.max(0.55, size())
    if (was <= top.y + 8 && thing.y >= top.y - 12 && Math.abs(thing.x - top.x) < reach) {
      thing.gone = true
      if (thing.bad) {
        topple(5)
        if (state.pile.length === 0) state.lives--
      } else {
        state.pile.push(thing.art)
        state.bump = 1
        party(top.x, top.y, state.pile.length % 10 ? 7 : 50)
      }
      break
    }
    if (thing.y > floor()) {
      thing.gone = true
      if (!thing.bad) state.lives--
      party(thing.x, floor(), 8, ['#fbf3df', '#d9cbb0'])
    }
  }
  state.falling = state.falling.filter((thing) => !thing.gone)

  // Lean too far and the top comes off.
  if (Math.abs(spot(state.pile.length).x - state.x) > 105 * size() + 20) topple(3)
  state.most = Math.max(state.most, state.pile.length)
  best = Math.max(best, state.most)
  if (state.lives <= 0) end()
}

/** Loses the top hats, and throws them in the air. */
function topple(many) {
  const from = spot(state.pile.length)
  for (const art of state.pile.splice(-many)) state.bits.push({ x: from.x, y: from.y, vx: (Math.random() - 0.5) * 620, vy: -260 - Math.random() * 200, turn: 0, left: 1.4, art })
  k.shake(7)
}

// ---- Drawing: every cut-out drops a soft shadow on the paper behind it ----

function cut(sprite, pos, options) {
  k.drawSprite({ sprite, pos: pos.add(7, 9), ...options, color: k.rgb(0, 30, 20), opacity: 0.2 })
  k.drawSprite({ sprite, pos, ...options })
}

function drawBackdrop() {
  const [w, h] = [1536, 1024]
  const scale = Math.max(k.width() / w, k.height() / h)
  k.drawSprite({ sprite: 'paper', pos: k.vec2(k.width() / 2, k.height()), anchor: 'bot', scale })
}

function drawOffer(thing) {
  const s = shelf()
  const x = placeOf(thing)
  const hop = Math.abs(Math.sin(state.time * 2.4 + thing.at * 5)) * 7
  cut(thing.code, k.vec2(x, floor() + 8), { anchor: 'bot', scale: s * (thing.near ? 0.66 : 0.58) })
  cut(`tag ${thing.code}`, k.vec2(x, floor() - 158 * s - hop), { anchor: 'bot', scale: s * 0.94, angle: Math.sin(state.time * 1.7 + thing.at) * 2.5 })
}

function drawPlayer(s, ground) {
  const walking = Math.min(1, Math.abs(state.speed) / 160)
  const hop = walking * 7 * Math.abs(Math.sin(state.time * 14))
  const squash = 1 - state.bump * 0.07
  const at = (i) => (square.fitting ? k.vec2(state.x + state.lean * Math.pow(i, 1.35) * s, ground - (BODY - 20 + i * STEP) * s) : spot(i, s)).add(0, -hop + state.bump * 9 * s)
  cut('body', k.vec2(state.x, ground - hop), { anchor: 'bot', scale: k.vec2(s * (2 - squash), s * squash), angle: k.clamp(state.speed * 0.012, -9, 9) })
  state.pile.forEach((art, i) => cut(art, at(i), { anchor: 'bot', scale: s, angle: state.lean * i * 0.5 }))
}

let shown = ''
k.onDraw(() => {
  const dt = Math.min(0.05, k.dt())
  if (!state.asking) state.time += dt
  drawBackdrop()
  if (square.fitting) {
    const s = Math.min(k.height() / 330, k.width() / 190)
    Object.assign(state, { x: k.width() / 2, lean: Math.sin(state.time * 1.6) * 2.4, pile: hats.slice(0, 4) })
    return drawPlayer(s, k.height() / 2 + 130 * s)
  }

  if (!state.asking) {
    walk(dt)
    browse(dt)
    if (state.running) update(dt)
    state.bump = Math.max(0, state.bump - dt * 5)
    for (const b of state.bits) Object.assign(b, { x: b.x + b.vx * dt, y: b.y + b.vy * dt, vy: b.vy + 900 * dt, turn: b.turn + b.vx * dt, left: b.left - dt })
    state.bits = state.bits.filter((b) => b.left > 0)
  }
  onSale().forEach(drawOffer)
  drawPlayer(size(), floor())
  for (const thing of state.falling) cut(thing.art, k.vec2(thing.x, thing.y), { anchor: 'center', angle: thing.bad ? 0 : Math.sin(state.time * 3 + thing.turn) * 16 })
  for (const b of state.bits) {
    if (b.art) cut(b.art, k.vec2(b.x, b.y), { anchor: 'center', angle: b.turn })
    else k.drawRect({ pos: k.vec2(b.x, b.y), width: 11, height: 7, angle: b.turn, color: b.color, anchor: 'center', opacity: Math.min(1, b.left * 3) })
  }

  const now = state.running ? `${state.pile.length} <i>${'♥'.repeat(Math.max(0, state.lives))}</i>` : ''
  if (now !== shown) count.innerHTML = shown = now
})

if (!square.fitting) show(text.title, text.start, text.go)
