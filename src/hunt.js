// At the bottom of the page a fly follows the pointer, and the chameleon tries, and misses.
const EVERY = 4.5
const STRIKE = 0.45

export function hunt(night, fly, tongue) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  const face = night.querySelector('.face')
  const at = { x: 0, y: 0 }
  let goal = null
  let dodge = { x: 0, y: 0 }
  let clock = 0
  let strike = 0
  let running = true
  let before = performance.now()
  night.addEventListener('pointermove', (e) => {
    const box = night.getBoundingClientRect()
    goal = { x: e.clientX - box.left, y: e.clientY - box.top }
  })

  function frame(now) {
    if (!running) return
    requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - before) / 1000)
    before = now
    const box = night.getBoundingClientRect()
    if (box.top > innerHeight) return
    const last = clock
    clock += dt
    const to = goal ?? { x: box.width * (0.3 + Math.sin(clock * 0.7) * 0.18), y: box.height * (0.4 + Math.sin(clock * 1.3) * 0.12) }
    at.x += (to.x + dodge.x + Math.sin(clock * 9) * 7 - at.x) * Math.min(1, dt * 5)
    at.y += (to.y + dodge.y + Math.cos(clock * 11) * 7 - at.y) * Math.min(1, dt * 5)
    fly.style.transform = `translate(${at.x}px, ${at.y}px)`

    if (Math.floor(last / EVERY) !== Math.floor(clock / EVERY)) {
      strike = STRIKE
      dodge = { x: (Math.random() - 0.5) * 60, y: -70 }
    }
    strike = Math.max(0, strike - dt)
    if (strike === 0) dodge = { x: 0, y: 0 }
    const head = face.getBoundingClientRect()
    const mouth = { x: head.left - box.left + head.width * 0.4, y: head.top - box.top + head.height * 0.72 }
    const reach = Math.sin(strike / STRIKE * Math.PI) * 0.88 // never all the way
    const dx = at.x - mouth.x
    const dy = at.y + 60 - mouth.y
    tongue.style.width = `${Math.hypot(dx, dy) * reach}px`
    tongue.style.transform = `translate(${mouth.x}px, ${mouth.y}px) rotate(${Math.atan2(dy, dx)}rad)`
  }
  requestAnimationFrame(frame)
  return () => { running = false }
}
