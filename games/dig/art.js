// What Dig draws by itself, one big pixel at a time. The miner is made of the player's clothes.
export const TILE = 64
export const FRAMES = { dirt: 0, clay: 1, rock: 2, deep: 3, emerald: 4, diamond: 5, gold: 6, bubble: 7 }

function canvas(width, height) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c
}

/** Draws rows of letters as pixels, with a colour for each letter. Spaces stay empty. */
function pixels(g, colors, rows, x = 0, y = 0) {
  rows.forEach((row, j) => [...row].forEach((letter, i) => {
    if (!colors[letter]) return
    g.fillStyle = colors[letter]
    g.fillRect(x + i, y + j, 1, 1)
  }))
}

/** A flat little miner, 44 x 52, pasted together from the player's pieces and outlined in dark. */
export function drawMiner(square) {
  const flat = canvas(44, 52)
  const g = flat.getContext('2d')
  const put = (name, x, y, w, h) => g.drawImage(square.piece(name), x + 2, y + 3, w, h)
  if (square.has('extra')) put('extra', 5, 23, 30, 13)
  put('trousers', 11, 35, 8, 9)
  put('trousers', 21, 35, 8, 9)
  put('shoes', 9, 43, 10, 5)
  put('shoes', 21, 43, 10, 5)
  put('shirt', 10, 24, 20, 12)
  put('shirt', 5, 25, 6, 7)
  put('shirt', 29, 25, 6, 7)
  g.fillStyle = square.color('head')
  g.fillRect(7, 35, 6, 4)
  g.fillRect(31, 35, 6, 4)
  put('hair', 6, 5, 28, 15)
  put('head', 9, 8, 22, 17)
  if (square.has('hat')) {
    put('hat', 10, 0, 20, 7)
    put('hat', 4, 6, 32, 3)
  }
  const shade = canvas(44, 52)
  const s = shade.getContext('2d')
  s.drawImage(flat, 0, 0)
  s.globalCompositeOperation = 'source-in'
  s.fillStyle = '#1a0e0a'
  s.fillRect(0, 0, 44, 52)
  const out = canvas(44, 52)
  const o = out.getContext('2d')
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) o.drawImage(shade, x, y)
  o.drawImage(flat, 0, 0)
  return out
}

/** Morning over the mine: bands of colour, a low sun, clouds and two rows of hills. */
export function drawSky() {
  const [w, high] = [336, 128]
  const c = canvas(w, high)
  const g = c.getContext('2d')
  const bands = ['#2f7f9e', '#3f93ab', '#58a9b3', '#7cbfb6', '#a8d2b2', '#d6dfa8', '#f4dd9a', '#f8cf86']
  bands.forEach((color, i) => { g.fillStyle = color; g.fillRect(0, i * 14, w, 30) })
  const disc = (x, y, r, color) => {
    g.fillStyle = color
    for (let j = -r; j <= r; j++) { const half = Math.floor(Math.sqrt(r * r - j * j)); g.fillRect(x - half, y + j, half * 2 + 1, 1) }
  }
  disc(238, 78, 15, '#fbe3a0')
  disc(238, 78, 11, '#fff6d2')
  for (const [x, y, size] of [[44, 26, 1], [128, 14, 0.8], [188, 38, 0.7], [292, 24, 1.1]]) {
    for (const [dx, dy, r] of [[0, 0, 9], [-12, 4, 6], [12, 3, 7], [22, 6, 4]]) disc(Math.round(x + dx * size), Math.round(y + dy * size), Math.round(r * size), '#fdf6e0')
  }
  const hills = (base, tall, wave, color) => {
    g.fillStyle = color
    for (let x = 0; x < w; x += 2) { const y = Math.round(base - Math.abs(Math.sin(x / wave + base)) * tall); g.fillRect(x, y, 2, high - y) }
  }
  hills(114, 26, 31, '#6aa583')
  hills(124, 20, 19, '#3f8160')
  return c
}

/** Grass for the top of the first row. */
export function drawGrass() {
  const c = canvas(64, 20)
  const g = c.getContext('2d')
  const greens = ['#3c7a35', '#5aa33f', '#86c64e']
  for (let x = 0; x < 64; x += 2) {
    const blade = 3 + (x * 7) % 5
    g.fillStyle = greens[(x / 2) % 3]
    g.fillRect(x, 7 - blade, 2, blade + 6 + (x * 5) % 6)
  }
  g.fillStyle = '#86c64e'
  g.fillRect(0, 7, 64, 2)
  return c
}

/** A stone step for showing something off. */
export function drawPedestal() {
  const c = canvas(32, 18)
  pixels(c.getContext('2d'), { l: '#d9d6e2', m: '#9c98aa', d: '#6d6878', k: '#1a0e0a' }, [
    '  kkkkkkkkkkkkkkkkkkkkkkkkkkkk  ', ' kllllllllllllllllllllllllllllk ', ' kmmmmmmmmmmmmmmmmmmmmmmmmmmmmk ', '  kkddddddddddddddddddddddddkk  ',
    ...Array(9).fill('    klmmmmmmmmmdmmmmmmmmmdk     '), '  kkkkkkkkkkkkkkkkkkkkkkkkkkkk  ', ' kllllllllllllllllllllllllllllk ', ' kmmmmmmmmmmmmmmmmmmmmmmmmmmmdk ', ' kddddddddddddddddddddddddddddk ', ' kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk ',
  ])
  return c
}

/** A mole with a stall, for the galleries underground. */
export function drawStall() {
  const c = canvas(40, 40)
  const g = c.getContext('2d')
  const box = (color, x, y, w, high) => { g.fillStyle = color; g.fillRect(x, y, w, high) }
  box('#1a0e0a', 2, 8, 3, 32)
  box('#1a0e0a', 35, 8, 3, 32)
  for (let i = 0; i < 10; i++) {
    box(i % 2 ? '#fbeed2' : '#d8452e', i * 4, 2, 4, 9)
    box(i % 2 ? '#dccba6' : '#a92f1d', i * 4, 11, 4, 2)
  }
  pixels(g, { b: '#5d4a52', n: '#e88aa8', w: '#fffaf0', k: '#1a0e0a', g: '#ffc24a' }, [
    '   bbbbbb   ', '  bbbbbbbb  ', ' bggggbgggg ', ' bgwkgbgwkg ', ' bggggbgggg ', ' bbbbnnbbbb ', ' bbbbnnbbbb ', '  bwbbbbwb  ', ' bbbbbbbbbb ', 'bbbbbbbbbbbb',
  ], 6, 16)
  box('#1a0e0a', 0, 26, 40, 14)
  box('#8a5632', 1, 27, 38, 12)
  box('#b8734a', 1, 27, 38, 3)
  for (let x = 9; x < 39; x += 10) box('#5d351d', x, 30, 1, 9)
  return c
}

export const LAMP = 40 // how far the lamp reaches, in pixels of the picture below

/** Night with a hole in it: what the lamp on the miner's head does not reach. */
export function drawDark() {
  const c = canvas(256, 256)
  const g = c.getContext('2d')
  const ring = g.createRadialGradient(128, 128, 8, 128, 128, LAMP)
  ring.addColorStop(0, 'rgba(14, 6, 12, 0)')
  ring.addColorStop(0.45, 'rgba(14, 6, 12, .3)')
  ring.addColorStop(1, 'rgba(14, 6, 12, 1)')
  g.fillStyle = ring
  g.fillRect(0, 0, 256, 256)
  return c
}
