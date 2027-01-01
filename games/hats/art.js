// Cut paper: every shape is filled with the player's own clothes and trimmed in white.
function canvas(width, height) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c
}

/** Puts a white paper edge and a soft shadow around whatever is drawn. */
function trim(art, edge = 3) {
  const white = canvas(art.width, art.height)
  const w = white.getContext('2d')
  w.drawImage(art, 0, 0)
  w.globalCompositeOperation = 'source-in'
  w.fillStyle = '#fbf3df'
  w.fillRect(0, 0, art.width, art.height)
  const out = canvas(art.width, art.height)
  const g = out.getContext('2d')
  g.save()
  g.shadowColor = 'rgba(40, 25, 15, .35)'
  g.shadowOffsetY = 3
  g.shadowBlur = 3
  g.drawImage(white, 0, 0)
  g.restore()
  for (let a = 0; a < 12; a++) g.drawImage(white, Math.cos(a / 6 * Math.PI) * edge, Math.sin(a / 6 * Math.PI) * edge)
  g.drawImage(art, 0, 0)
  return out
}

function fill(g, picture, path, x, y, w, h) {
  g.save()
  g.beginPath()
  path(g)
  g.clip()
  g.drawImage(picture, x, y, w, h)
  g.restore()
}

/** Six ways to cut a hat. Each one draws its crown and its brim into a 120 x 76 sheet, sitting on y = 62. */
const CUTS = {
  bucket: [(p) => { p.moveTo(34, 52); p.lineTo(40, 18); p.quadraticCurveTo(60, 10, 80, 18); p.lineTo(86, 52) }, (p) => { p.moveTo(34, 48); p.lineTo(86, 48); p.quadraticCurveTo(110, 58, 108, 64); p.quadraticCurveTo(60, 74, 12, 64); p.quadraticCurveTo(10, 58, 34, 48) }],
  top: [(p) => { p.moveTo(36, 58); p.lineTo(32, 8); p.quadraticCurveTo(60, 2, 88, 8); p.lineTo(84, 58) }, (p) => p.ellipse(60, 60, 46, 8, 0, 0, 7)],
  cowboy: [(p) => { p.moveTo(36, 56); p.quadraticCurveTo(36, 14, 50, 14); p.quadraticCurveTo(60, 24, 70, 14); p.quadraticCurveTo(84, 14, 84, 56) }, (p) => { p.moveTo(4, 42); p.quadraticCurveTo(20, 56, 60, 54); p.quadraticCurveTo(100, 56, 116, 42); p.quadraticCurveTo(108, 72, 60, 70); p.quadraticCurveTo(12, 72, 4, 42) }],
  crown: [(p) => { p.moveTo(28, 62); p.lineTo(22, 20); p.lineTo(42, 40); p.lineTo(60, 10); p.lineTo(78, 40); p.lineTo(98, 20); p.lineTo(92, 62) }, (p) => p.roundRect(27, 54, 66, 13, 4)],
  party: [(p) => { p.moveTo(30, 62); p.lineTo(60, 4); p.lineTo(90, 62) }, (p) => p.ellipse(60, 62, 33, 7, 0, 0, 7)],
  beanie: [(p) => { p.moveTo(28, 56); p.quadraticCurveTo(28, 14, 60, 14); p.quadraticCurveTo(92, 14, 92, 56); p.moveTo(70, 10); p.arc(60, 10, 9, 0, 7) }, (p) => p.roundRect(24, 50, 72, 17, 8)],
}
export const SHAPES = Object.keys(CUTS)

export function drawHat(fabric, shape) {
  const [crown, brim] = CUTS[shape]
  const c = canvas(120, 76)
  const g = c.getContext('2d')
  fill(g, fabric, crown, 20, 0, 80, 76)
  g.save()
  g.beginPath()
  crown(g)
  g.clip()
  g.fillStyle = 'rgba(30, 18, 12, .5)'
  g.fillRect(0, 43, 120, 8)
  g.restore()
  fill(g, fabric, brim, 4, 38, 112, 38)
  return trim(c)
}

/** A price tag cut out of card, hanging over something for sale. */
export function drawTag(name, price) {
  const c = canvas(230, 84)
  const g = c.getContext('2d')
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#33241b'
  g.beginPath()
  g.roundRect(8, 8, 214, 66, 10)
  g.fill()
  g.fillStyle = '#f5b82e'
  g.beginPath()
  g.roundRect(8, 40, 214, 34, [0, 0, 10, 10])
  g.fill()
  g.fillStyle = '#fbf3df'
  g.font = '800 20px "Trebuchet MS", "Segoe UI", sans-serif'
  g.fillText(name, 115, 25, 200)
  g.fillStyle = '#33241b'
  g.font = '800 23px "Trebuchet MS", "Segoe UI", sans-serif'
  g.fillText(price, 115, 58, 200)
  return trim(c)
}

export function drawBody(square) {
  const c = canvas(150, 180)
  const g = c.getContext('2d')
  const put = (name, path, x, y, w, h) => fill(g, square.piece(name, 128), path, x, y, w, h)
  const round = (x, y, w, h, r) => (p) => p.roundRect(x, y, w, h, r)
  const box = (name, x, y, w, h, r = 8) => put(name, round(x, y, w, h, r), x, y, w, h)
  if (square.has('extra')) box('extra', 36, 84, 78, 46, 18)
  box('trousers', 51, 126, 22, 40)
  box('trousers', 77, 126, 22, 40)
  box('shoes', 42, 158, 31, 16, 7)
  box('shoes', 77, 158, 31, 16, 7)
  g.fillStyle = square.color('head')
  for (const x of [28, 122]) {
    g.beginPath()
    g.arc(x, 122, 8, 0, 7)
    g.fill()
  }
  box('shirt', 20, 88, 20, 32, 9)
  box('shirt', 110, 88, 20, 32, 9)
  box('shirt', 46, 84, 58, 48, 12)
  put('hair', (p) => p.roundRect(32, 8, 86, 62, [42, 42, 12, 12]), 32, 2, 86, 86)
  put('head', round(40, 24, 70, 62, 24), 40, 20, 70, 68)
  return trim(c)
}

export function drawAnvil() {
  const c = canvas(92, 62)
  const g = c.getContext('2d')
  g.fillStyle = '#3c3f46'
  g.beginPath()
  g.moveTo(8, 12); g.lineTo(84, 12); g.lineTo(84, 26); g.quadraticCurveTo(58, 28, 58, 40); g.lineTo(70, 54)
  g.lineTo(22, 54); g.lineTo(34, 40); g.quadraticCurveTo(34, 26, 8, 12)
  g.fill()
  g.fillStyle = '#565a63'
  for (let i = 0; i < 60; i++) g.fillRect(12 + (i * 37) % 70, 14 + (i * 17) % 11, 2, 1)
  return trim(c)
}
