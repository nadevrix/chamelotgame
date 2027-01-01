// Boards that hang from ropes. They sway a little on their own and swing when somebody brushes past.
const PULL = 26
const DRAG = 1.5
const MOST = 0.055

export function hang(boards) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  const all = boards.map((board, i) => ({ board, turn: (i % 2 ? 1 : -1) * 0.045, speed: 0, beat: 0.8 + i * 0.13 }))
  for (const one of all) one.board.addEventListener('pointermove', (e) => { one.speed += Math.max(-30, Math.min(30, e.movementX)) * 0.006 })
  let running = true
  let before = performance.now()
  function frame(now) {
    if (!running) return
    requestAnimationFrame(frame)
    const dt = Math.min(0.04, (now - before) / 1000)
    before = now
    for (const one of all) {
      const wind = Math.sin(now / 1000 * one.beat * 1.7 + one.beat * 20) * 0.26
      one.speed += (wind - one.turn * PULL - one.speed * DRAG) * dt
      one.turn = Math.max(-MOST, Math.min(MOST, one.turn + one.speed * dt))
      one.board.style.transform = `rotate(${one.turn.toFixed(4)}rad)`
    }
  }
  requestAnimationFrame(frame)
  return () => { running = false }
}
