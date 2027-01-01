// Monday: get to five o'clock. No engine: one canvas, one typewriter font.
const TEXT = {
  en: {
    title: 'MONDAY', start: 'It is 9:00. Dodge the memos until 17:00. Coffee helps.', go: 'CLOCK IN', again: 'CLOCK IN AGAIN',
    got: 'You lasted until', won: 'Go home. You have earned it.', umbrella: ['UMBRELLA', '1 hit a day'], late: ['ARRIVE LATE', 'skip 2 hours'],
    bad: ['MEETING', 'TAXES', 'DEADLINE', 'QUICK CALL', 'REPLY ALL', 'TRAFFIC', 'RENT', 'PRINTER', 'URGENT', 'NEW PASSWORD', 'STANDUP', 'FEEDBACK'], good: 'COFFEE',
  },
  es: {
    title: 'MONDAY', start: 'Son las 9:00. Esquiva los papeles hasta las 17:00. El café ayuda.', go: 'MARCAR ENTRADA', again: 'MARCAR OTRA VEZ',
    got: 'Aguantaste hasta las', won: 'Vete a casa. Te lo ganaste.', umbrella: ['PARAGUAS', '1 golpe al día'], late: ['LLEGAR TARDE', 'salta 2 horas'],
    bad: ['REUNIÓN', 'IMPUESTOS', 'ENTREGA', 'LLAMADITA', 'TRÁFICO', 'ALQUILER', 'IMPRESORA', 'URGENTE', 'OTRA CLAVE', 'EL JEFE', 'INFORME', 'LA FILA'], good: 'CAFÉ',
  },
}
const OPENS = 9 * 60
const CLOSES = 17 * 60
const LATE = 2 * 60
const PACE = 6 // minutes of Monday for every real second
const INK = '#24201c'
const RED = '#a3281c'
const BLUE = '#205a86'
const GREEN = '#1d6b4a'
const PAPER = '#efe6cf'

// Each letter of the worker belongs to a piece, and takes its colour from that spot of the picture.
const WORKER = [
  { piece: 'hat', rows: ['   ▄█████▄   ', ' ▀▀▀▀▀▀▀▀▀▀▀ '] },
  { piece: 'hair', rows: ['  %%%%%%%%%  '] },
  { piece: 'head', rows: ['  %| o o |%  ', '  %|  ‿  |%  '] },
  { piece: 'shirt', rows: ['  /HHHHHHH\\  ', ' //HHHHHHH\\\\ ', ' o HHHHHHH o '] },
  { piece: 'trousers', rows: ['   HHH HHH   ', '   HHH HHH   '] },
  { piece: 'shoes', rows: ['  (__| |__)  '] },
]
const UMBRELLA = ["       _.-'-._       ", "   .-'    |    '-.   ", " .'  |    |    |  '. ", ' \\_/\\_/\\_/|\\_/\\_/\\_/ ', '          |          ']
const CUP = [' ) ) ', '[___]D', ' \\_/  ']

// The whole game is free. These two only save time. They stand in the office with their price on.
const OFFERS = [
  { code: 'umbrella', at: 0.12, color: RED, rows: ['    _    ', '   / )   ', '   |     ', '  /|\\    ', '  |||    ', ' [===]   ', ' [___]   '] },
  { code: 'late', at: 0.88, color: BLUE, rows: ['  (o)_(o)  ', '  / |   \\  ', ' (  o--  ) ', '  \\_____/  ', '.=========.', '|  |   |  |', '|  |   |  |'] },
]
const LINGER = { resting: 0.5, playing: 0.9 } // seconds standing next to something before it offers itself

const square = await Square.ready()
const text = TEXT[square.lang]
const canvas = document.getElementById('sheet')
const panel = document.getElementById('panel')
const g = canvas.getContext('2d')
const state = { running: false, asking: false, x: 0.5, aim: 0.5, minutes: OPENS, words: [], scraps: [], hearts: 3, next: 0, umbrella: false, shake: 0, walked: 0 }
let worker = []
let cell = { w: 10, h: 17 }
let size = 17
let big = 1 // how much larger the worker is typed than everything else
let sheet = null
let lamps = null

const font = (pixels) => `700 ${pixels}px "Courier New", Courier, monospace`

function page(draw) {
  const c = document.createElement('canvas')
  const ratio = Math.min(devicePixelRatio, 2)
  c.width = innerWidth * ratio
  c.height = innerHeight * ratio
  const p = c.getContext('2d')
  p.scale(ratio, ratio)
  p.font = font(size)
  p.textBaseline = 'top'
  draw(p)
  return c
}

function resize() {
  const ratio = Math.min(devicePixelRatio, 2)
  canvas.width = innerWidth * ratio
  canvas.height = innerHeight * ratio
  g.setTransform(ratio, 0, 0, ratio, 0, 0)
  size = Math.max(13, Math.min(21, innerWidth / 30))
  g.font = font(size)
  g.textBaseline = 'top'
  cell = { w: g.measureText('H').width, h: size * 1.02 }
  big = Math.max(1, Math.min(1.75, innerHeight / (cell.h * 27), innerWidth / (cell.w * 48)))
  const town = plan()
  sheet = page((p) => {
    drawPaper(p)
    drawTown(p, town)
  })
  lamps = page((p) => {
    p.fillStyle = '#c9821a'
    for (const house of town) for (const [x, y] of house.lit) p.fillText('#', x * cell.w, y * cell.h)
  })
}

function drawPaper(p) {
  p.fillStyle = PAPER
  p.fillRect(0, 0, innerWidth, innerHeight)
  for (let i = 0; i < innerWidth * innerHeight / 90; i++) {
    p.fillStyle = i % 2 ? 'rgba(120, 90, 50, .09)' : 'rgba(255, 255, 255, .35)'
    p.fillRect(Math.random() * innerWidth, Math.random() * innerHeight, 1 + Math.random() * 3, 1)
  }
  p.fillStyle = 'rgba(32, 90, 134, .13)'
  for (let y = cell.h * 3; y < innerHeight; y += cell.h * 2) p.fillRect(0, y, innerWidth, 1)
  p.fillStyle = 'rgba(163, 40, 28, .4)'
  p.fillRect(46, 0, 1, innerHeight)
}

/** The town outside: every building is a few columns of the page. */
function plan() {
  const columns = Math.ceil(innerWidth / cell.w)
  const floor = Math.floor(innerHeight / cell.h) - 1
  const town = []
  for (let x = -2; x < columns;) {
    const wide = 7 + Math.floor(Math.random() * 7)
    const tall = Math.floor(floor * (0.28 + Math.random() * 0.36))
    const lit = []
    for (let row = 2; row < tall; row += 2) for (let i = 2; i < wide - 1; i += 2) if (Math.random() < 0.45) lit.push([x + i, floor - tall + row])
    town.push({ x, wide, tall, top: floor - tall, lit, tower: Math.random() < 0.3 })
    x += wide + Math.floor(Math.random() * 2)
  }
  return town
}

function drawTown(p, town) {
  p.fillStyle = 'rgba(36, 32, 28, .2)'
  for (const { x, wide, tall, top, tower } of town) {
    const line = (words, row) => p.fillText(words, x * cell.w, (top + row) * cell.h)
    if (tower) ['  |', ' /^\\', ' |H|'].forEach((row, i) => line(row, i - 2))
    line(` ${'_'.repeat(wide - 2)} `, 0)
    for (let row = 1; row < tall; row++) line(`|${row % 2 ? ' '.repeat(wide - 2) : ' :'.repeat(wide).slice(0, wide - 2)}|`, row)
  }
}

square.onSkin(() => {
  worker = []
  const inks = Object.fromEntries(square.pieces.filter((name) => square.has(name)).map((name) => [name, square.piece(name, 64).getContext('2d').getImageData(0, 0, 64, 64).data]))
  for (const { piece, rows } of WORKER) {
    if (piece === 'hat' && !square.has('hat')) continue
    rows.forEach((row, y) => {
      worker.push([...row].map((letter, x) => {
        // Neighbours look at slightly different heights, so stripes and checks still show.
        const down = (y + (x % 2 ? 0.3 : 0.7)) / rows.length
        const at = (Math.floor(down * 64) * 64 + Math.floor((x + 0.5) / row.length * 64)) * 4
        const colors = piece === 'head' && letter === '%' ? inks.hair : inks[piece]
        const face = piece === 'head' && 'o‿'.includes(letter)
        return { letter, color: face ? INK : dark(colors[at], colors[at + 1], colors[at + 2]) }
      }))
    })
  }
})
addEventListener('resize', resize)
resize()

/** Ink on paper has to be readable, so pale cloth is typed in a darker shade of itself. */
function dark(r, v, b) {
  const light = (r * 0.3 + v * 0.59 + b * 0.11) / 255
  const f = light > 0.55 ? 0.55 / light : 1
  return `rgb(${r * f | 0}, ${v * f | 0}, ${b * f | 0})`
}

const clock = (m) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`

function start(at = OPENS) {
  Object.assign(state, { running: true, minutes: at, words: [], scraps: [], hearts: 3, next: 0.4, umbrella: square.owned('umbrella') > 0 })
  panel.hidden = true
}

function end(title, line) {
  state.running = false
  show(title, line, text.again)
}

function show(title, line, label) {
  const make = (tag, words, act) => Object.assign(document.createElement(tag), { textContent: words, onclick: act ?? null })
  panel.replaceChildren(make('h1', title), make('p', line), make('button', label, () => start()))
  panel.hidden = false
}

// ---- Things for sale ----

const onSale = () => OFFERS.filter(({ code }) => code !== 'umbrella' || !square.owned('umbrella'))

function boxOf({ at, rows }) {
  const wide = rows[0].length * cell.w * big
  const x = Math.max(wide / 2 + 6, Math.min(innerWidth - wide / 2 - 6, at * innerWidth))
  return { x, wide, top: ground() - rows.length * cell.h * big }
}

/** Everything stops while the arcade asks. A "no" counts for the whole day, unless they tap the thing again. */
async function offer(thing) {
  if (state.asking) return
  state.asking = true
  const bought = await square.buy(thing.code)
  state.asking = false
  keys.clear()
  thing.refused = true
  if (!bought) return
  if (thing.code === 'umbrella') state.umbrella = true
  else if (state.running) state.minutes = Math.min(CLOSES, state.minutes + LATE)
  else start(OPENS + LATE)
}

function browse(dt) {
  for (const thing of onSale()) {
    thing.near = Math.abs(boxOf(thing).x - state.x * innerWidth) < cell.w * big * 5
    thing.waited = thing.near ? (thing.waited ?? 0) + dt : 0
    if (!thing.near && !state.running) thing.refused = false
    if (!thing.refused && thing.waited > LINGER[state.running ? 'playing' : 'resting']) offer(thing)
  }
}

// ---- Moving and dodging ----

const keys = new Set()
addEventListener('keydown', (e) => keys.add(e.code))
addEventListener('keyup', (e) => keys.delete(e.code))
const aim = (e) => { if (!e.target.closest?.('button')) state.aim = e.clientX / innerWidth }
addEventListener('pointermove', aim)
addEventListener('pointerdown', (e) => {
  aim(e)
  const touched = onSale().find((thing) => Math.abs(boxOf(thing).x - e.clientX) < boxOf(thing).wide / 2 && e.clientY > boxOf(thing).top - cell.h * 4)
  if (touched && e.target === canvas) offer(touched)
})

function walk(dt) {
  const side = (keys.has('ArrowRight') || keys.has('KeyD')) - (keys.has('ArrowLeft') || keys.has('KeyA'))
  if (side) state.aim = Math.max(0, Math.min(1, state.aim + side * dt * 480 / innerWidth))
  const step = (state.aim - state.x) * Math.min(1, dt * 12)
  state.x += step
  state.walked += Math.abs(step) * innerWidth
}

/** A falling sheet: the word inside a typed frame. Coffee comes in a cup. */
function memo(day) {
  const good = Math.random() < 0.09
  const word = good ? text.good : text.bad[Math.floor(Math.random() * text.bad.length)]
  const rows = good ? [...CUP, word] : [`.${'-'.repeat(word.length + 2)}.`, `| ${word} |`, `| ${'~'.repeat(word.length)} |`, `'${'-'.repeat(word.length + 2)}'`]
  const wide = Math.max(...rows.map((row) => row.length)) * cell.w
  return { rows, good, wide, tall: rows.length * cell.h, x: Math.random() * (innerWidth - wide), y: -rows.length * cell.h, speed: 130 + day * 190 + Math.random() * 70, sway: Math.random() * 7 }
}

/** Whatever hits the worker falls apart into its letters. */
function shred(rows, x, y, color) {
  rows.forEach((row, j) => [...row].forEach((letter, i) => {
    if (letter !== ' ') state.scraps.push({ letter, color, x: x + i * cell.w, y: y + j * cell.h, vx: (Math.random() - 0.5) * 420, vy: -Math.random() * 340, left: 0.9 })
  }))
}

const tall = () => worker.length * cell.h * big
const ground = () => innerHeight - cell.h * 1.6

function update(dt) {
  state.minutes += dt * PACE
  if (state.minutes >= CLOSES) return end('17:00', text.won)
  state.shake = Math.max(0, state.shake - dt)

  const day = (state.minutes - OPENS) / (CLOSES - OPENS)
  state.next -= dt
  if (state.next <= 0) {
    state.next = (0.95 - day * 0.5) * Math.min(1.6, 620 / innerWidth + 0.35)
    state.words.push(memo(day))
  }

  const body = { x: state.x * innerWidth, top: ground() - tall() }
  const roof = state.umbrella ? cell.h * big * 3.2 : 0
  for (const w of state.words) {
    w.y += w.speed * dt
    const reach = w.wide / 2 + cell.w * big * (roof ? 7 : 3)
    if (Math.abs(w.x + w.wide / 2 - body.x) > reach || w.y + w.tall < body.top - roof + cell.h * 0.6 || w.y > ground() - cell.h) continue
    w.gone = true
    shred(w.rows, w.x, w.y, w.good ? GREEN : RED)
    if (w.good) state.hearts = Math.min(5, state.hearts + 1)
    else if (state.umbrella) {
      state.umbrella = false
      shred(UMBRELLA, body.x - UMBRELLA[0].length * cell.w / 2, body.top - roof, RED)
    } else {
      state.hearts--
      state.shake = 0.3
    }
  }
  state.words = state.words.filter((w) => !w.gone && w.y < innerHeight)
  if (state.hearts <= 0) end(clock(state.minutes), `${text.got} ${clock(state.minutes)}.`)
}

// ---- Typing it all out ----

function type(words, x, y, color) {
  g.fillStyle = color
  g.fillText(words, x, y)
}

/** Rows of letters around a middle line, each struck twice like a real key. */
function typeRows(rows, x, y, scale, color) {
  g.save()
  g.translate(x, y)
  g.scale(scale, scale)
  rows.forEach((row, j) => {
    type(row, -row.length * cell.w / 2, j * cell.h, color)
    type(row, -row.length * cell.w / 2 + 0.6, j * cell.h, color)
  })
  g.restore()
}

function drawWorker(x, y, scale, stride = 0) {
  g.save()
  g.translate(x, y)
  g.scale(scale, scale)
  worker.forEach((row, j) => row.forEach(({ letter, color }, i) => {
    if (letter === ' ') return
    const leg = j >= worker.length - 2 ? Math.sin(stride) * cell.h * 0.28 * (i < row.length / 2 ? 1 : -1) : 0
    const left = (i - row.length / 2) * cell.w
    const top = j * cell.h + Math.min(0, leg)
    type(letter, left, top, color)
    type(letter, left + 0.7, top, color)
  }))
  g.restore()
}

function drawOffer(thing, now) {
  const { x, top } = boxOf(thing)
  typeRows(thing.rows, x, top, big, thing.color)
  const lines = [...text[thing.code], ` ${square.price(thing.code)} `]
  const wide = Math.max(...lines.map((line) => line.length)) * cell.w
  const middle = Math.max(wide / 2 + 6, Math.min(innerWidth - wide / 2 - 6, x))
  const y = top - cell.h * 4.4 + Math.sin(now / 350 + thing.at * 9) * 4
  g.fillStyle = PAPER
  g.fillRect(middle - wide / 2 - 4, y - 3, wide + 8, cell.h * 2.2)
  g.fillStyle = thing.near ? INK : thing.color
  g.fillRect(middle - wide / 2 - 4, y + cell.h * 2.2, wide + 8, cell.h * 1.3)
  lines.forEach((line, row) => type(line, middle - line.length * cell.w / 2, y + cell.h * (row * 1.05 + (row === 2 ? 0.28 : 0)), row === 2 ? PAPER : INK))
}

/** Drizzle, typed in blue, a little faster than the memos. */
function drawRain(now) {
  g.fillStyle = 'rgba(32, 90, 134, .34)'
  const many = Math.round(innerWidth / 13)
  for (let i = 0; i < many; i++) {
    const x = (i * 97.3) % innerWidth
    const y = (i * 211.7 + now * (0.34 + (i % 5) * 0.05)) % (innerHeight + 40) - 20
    g.fillText(i % 3 ? "'" : '|', x, y)
  }
}

function drawDay() {
  const left = 58
  type(clock(state.minutes), left, 14, INK)
  type('♥'.repeat(Math.max(0, state.hearts)), left + cell.w * 6, 14, RED)
  const wide = Math.max(10, Math.min(40, Math.floor((innerWidth - left - 14) / cell.w) - 6))
  const done = Math.round((state.minutes - OPENS) / (CLOSES - OPENS) * (wide - 1))
  type(`9 ${'='.repeat(done)}>${'.'.repeat(wide - 1 - done)} 17`, left, 14 + cell.h * 1.2, BLUE)
}

function drawSheet(day) {
  g.drawImage(sheet, 0, 0, innerWidth, innerHeight)
  g.fillStyle = `rgba(222, 128, 48, ${day * 0.26})` // the paper warms up as the sun goes down
  g.fillRect(0, 0, innerWidth, innerHeight)
  g.globalAlpha = 0.15 + day * 0.85
  g.drawImage(lamps, 0, 0, innerWidth, innerHeight)
  g.globalAlpha = 1
}

let last = performance.now()
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (square.fitting) {
    drawSheet(0)
    const scale = Math.min(innerWidth / (cell.w * 16), innerHeight / (cell.h * (worker.length + 1.6)))
    return drawWorker(innerWidth / 2 + Math.sin(now / 500) * 6, (innerHeight - worker.length * cell.h * scale) / 2, scale, now / 160)
  }

  if (!state.asking) {
    walk(dt)
    browse(dt)
    if (state.running) update(dt)
    for (const s of state.scraps) Object.assign(s, { x: s.x + s.vx * dt, y: s.y + s.vy * dt, vy: s.vy + 1100 * dt, left: s.left - dt })
    state.scraps = state.scraps.filter((s) => s.left > 0)
  }

  drawSheet((state.minutes - OPENS) / (CLOSES - OPENS))
  drawRain(now)
  type('_'.repeat(Math.ceil(innerWidth / cell.w)), 0, ground() - cell.h * 0.9, INK)
  type('~ -  ~~  '.repeat(Math.ceil(innerWidth / cell.w / 9) + 1), -((now / 90) % (cell.w * 9)), ground() + cell.h * 0.3, BLUE)
  for (const thing of onSale()) drawOffer(thing, now)
  const x = state.x * innerWidth + (state.shake > 0 ? Math.sin(now) * 6 : 0)
  const y = ground() - tall()
  drawWorker(x, y, big, state.walked / 16)
  if (state.umbrella) typeRows(UMBRELLA, x, y - cell.h * big * 3.7, big * 0.92, RED)
  for (const w of state.words) {
    const left = w.x + Math.sin(now / 420 + w.sway) * 5
    if (!w.good) {
      g.fillStyle = '#f9dcd0'
      g.fillRect(left + cell.w * 0.5, w.y + cell.h * 0.5, w.wide - cell.w, w.tall - cell.h)
    }
    w.rows.forEach((row, j) => type(row, left, w.y + j * cell.h, w.good ? GREEN : RED))
  }
  for (const s of state.scraps) type(s.letter, s.x, s.y, s.color)
  drawDay()
}
requestAnimationFrame(frame)

if (!square.fitting) show(text.title, text.start, text.go)
