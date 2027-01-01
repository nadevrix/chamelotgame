// The ball is a quilt: the face in front, and the rest of the outfit sewn all around it.
const BACK = ['shirt', 'hair', 'trousers', 'shoes', 'extra']

export function paintBall(g, square) {
  const { width, height } = g.canvas
  const pieces = BACK.filter((name) => square.has(name))
  const cell = width / 8
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 8; x++) {
      g.drawImage(square.piece(pieces[(x * 2 + y * 3) % pieces.length], 128), x * cell, y * cell, cell, cell)
      g.strokeStyle = '#fff1d6'
      g.lineWidth = 3
      g.setLineDash([9, 7])
      g.strokeRect(x * cell + 4, y * cell + 4, cell - 8, cell - 8)
    }
  }
  g.setLineDash([])
  // A wide patch of skin, so the face is not squeezed where the ball curves.
  const side = height * 0.62
  const left = width / 2 - side * 0.62
  const top = (height - side) / 2
  g.save()
  g.beginPath()
  g.ellipse(width / 2, height / 2, side * 0.66, side * 0.56, 0, 0, Math.PI * 2)
  g.fillStyle = square.color('head')
  g.fill()
  g.clip()
  g.drawImage(square.piece('head', 256), left, top, side * 1.24, side)
  g.restore()
}

/** A soft dark spot, drawn under the ball so it sits on the road. */
export function paintShadow(g) {
  const { width } = g.canvas
  const soft = g.createRadialGradient(width / 2, width / 2, 0, width / 2, width / 2, width / 2)
  soft.addColorStop(0, 'rgba(70, 10, 30, .75)')
  soft.addColorStop(0.55, 'rgba(70, 10, 30, .5)')
  soft.addColorStop(1, 'rgba(70, 10, 30, 0)')
  g.clearRect(0, 0, width, width)
  g.fillStyle = soft
  g.fillRect(0, 0, width, width)
}
