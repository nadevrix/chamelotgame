// A small brush for players who want to make their own.
import { h } from './dom.js'
import { t } from './text.js'
import { pictureOf, put } from './wardrobe.js'

const SIZE = 128
const COLORS = ['#22181c', '#fbf3df', '#d8452e', '#f2b632', '#1f8a70', '#2b7bbb', '#7b3f99', '#e88aa8', '#8a5632', '#dc9c6f']

export async function paint(piece) {
  const words = t()
  const canvas = h('canvas', { width: SIZE, height: SIZE })
  const g = canvas.getContext('2d')
  let color = COLORS[2]
  let size = 8
  let last = null

  const clear = () => { g.fillStyle = COLORS[1]; g.fillRect(0, 0, SIZE, SIZE) }
  clear()
  const from = pictureOf(piece)
  if (from) {
    const image = new Image()
    image.src = from
    await image.decode()
    g.drawImage(image, 0, 0, SIZE, SIZE)
  }

  const at = (e) => {
    const box = canvas.getBoundingClientRect()
    return [(e.clientX - box.left) / box.width * SIZE, (e.clientY - box.top) / box.height * SIZE]
  }
  const stroke = (to) => {
    g.strokeStyle = color
    g.lineWidth = size
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(...(last ?? to))
    g.lineTo(to[0] + 0.01, to[1])
    g.stroke()
    last = to
  }
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); last = null; stroke(at(e)) }
  canvas.onpointermove = (e) => { if (e.buttons) stroke(at(e)) }

  const pots = h('div.pots')
  const fill = () => pots.replaceChildren(
    ...COLORS.map((c) => h('button', { style: `background:${c}`, 'aria-label': c, 'aria-pressed': String(c === color), onclick: () => { color = c; fill() } })),
    h('input', { type: 'color', value: color, 'aria-label': '+', oninput: (e) => { color = e.target.value } }))
  fill()

  const dialog = h('dialog.sheet.painter', {},
    h('h2', { text: `${words.paintTitle} ${words.pieces[piece].toLowerCase()}` }), canvas, pots,
    h('label', {}, words.size, h('input', { type: 'range', min: '2', max: '32', value: '8', oninput: (e) => { size = Number(e.target.value) } })),
    h('div.row', {},
      h('button.scale', { text: words.wearIt, onclick: () => { put({ [piece]: canvas.toDataURL('image/webp', 0.9) }); dialog.close() } }),
      h('button.bark', { text: words.clear, onclick: clear }),
      h('button.bark', { text: words.cancel, onclick: () => dialog.close() })))
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}
