// The moving front of the shop: light in the air, layers with depth, and a chameleon that watches a fly.
import { wake } from './leon.js'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const ROUND = 12 // seconds the fly takes to go around and rest on the chameleon's nose
const REST = 8.6
const MOTES = 46

/** Dust in the sunlight. Drawn from one soft dot. */
function dust(canvas) {
  const pen = canvas.getContext('2d')
  const dot = document.createElement('canvas')
  dot.width = dot.height = 32
  const soft = dot.getContext('2d')
  const glow = soft.createRadialGradient(16, 16, 0, 16, 16, 16)
  glow.addColorStop(0, 'rgba(255, 244, 205, 1)')
  glow.addColorStop(0.3, 'rgba(255, 224, 150, .55)')
  glow.addColorStop(1, 'rgba(255, 210, 120, 0)')
  soft.fillStyle = glow
  soft.fillRect(0, 0, 32, 32)
  const motes = Array.from({ length: MOTES }, () => ({ x: Math.random(), y: Math.random(), size: 3 + Math.random() ** 3 * 22, slow: 0.4 + Math.random(), at: Math.random() * 9 }))
  return (time, width, height) => {
    if (canvas.width !== Math.round(width) || canvas.height !== Math.round(height)) { canvas.width = width; canvas.height = height }
    pen.clearRect(0, 0, width, height)
    for (const mote of motes) {
      const x = (mote.x + time * 0.006 * mote.slow) % 1 * (width + 60) - 30 + Math.sin(time * 0.5 * mote.slow + mote.at) * 16
      const y = (1 - (mote.y + time * 0.011 * mote.slow) % 1) * (height + 60) - 30
      pen.globalAlpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(time * 1.3 * mote.slow + mote.at))
      pen.drawImage(dot, x, y, mote.size, mote.size)
    }
  }
}

export function liveScene(front) {
  const [canvas, fly, leon] = ['.dust', '.fly', '.leon'].map((name) => front.querySelector(name))
  if (still()) { fly.remove(); return () => {} }
  const draw = dust(canvas)
  const chameleon = wake(leon)
  const at = { x: 0, y: 0, face: 1 }
  const look = { x: 0, y: 0, toX: 0, toY: 0 }
  let goal = null
  let clock = 0
  let running = true
  let before = performance.now()
  front.addEventListener('pointermove', (e) => {
    const box = front.getBoundingClientRect()
    look.toX = (e.clientX - box.left) / box.width - 0.5
    look.toY = (e.clientY - box.top) / box.height - 0.5
    if (e.pointerType === 'mouse') goal = { x: e.clientX - box.left, y: e.clientY - box.top }
  })
  front.addEventListener('pointerleave', () => { goal = null; look.toX = look.toY = 0 })

  function frame(now) {
    if (!running) return
    requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - before) / 1000)
    before = now
    const box = front.getBoundingClientRect()
    if (box.bottom < 0) return
    clock += dt
    draw(clock, box.width, Math.min(box.height, 1100))
    look.x += (look.toX - look.x) * Math.min(1, dt * 3)
    look.y += (look.toY - look.y) * Math.min(1, dt * 3)
    front.style.setProperty('--x', look.x.toFixed(4))
    front.style.setProperty('--y', look.y.toFixed(4))

    const head = leon.getBoundingClientRect()
    const eye = { x: head.left - box.left + head.width * 0.122, y: head.top - box.top + head.height * 0.28 }
    const nose = { x: head.left - box.left + head.width * 0.03, y: head.top - box.top + head.height * 0.31 }
    // It keeps to the air in front of the chameleon, comes closer to the pointer, and rests on the nose when left alone.
    const chased = goal && goal.y < eye.y + head.height * 0.6
    const resting = !chased && clock % ROUND > REST
    const idle = { x: nose.x - head.width * (0.3 + Math.sin(clock * 0.6) * 0.16), y: nose.y - head.height * (0.1 + Math.sin(clock * 1.1) * 0.3) }
    const to = resting ? nose : chased ? { x: Math.min(goal.x, nose.x - 30), y: goal.y } : idle
    const shake = resting ? 0 : 9
    const x = at.x + (to.x + Math.sin(clock * 8) * shake - at.x) * Math.min(1, dt * 3.4)
    at.y += (to.y + Math.cos(clock * 10) * shake - at.y) * Math.min(1, dt * 4)
    if (resting) at.face = 1
    else if (Math.abs(x - at.x) > 0.7) at.face = x > at.x ? 1 : -1
    at.x = x
    fly.style.transform = `translate(${at.x}px, ${at.y}px) scaleX(${at.face})`

    const away = { x: at.x - eye.x, y: at.y - eye.y }
    const far = Math.max(Math.hypot(away.x, away.y), head.width * 0.12)
    chameleon?.draw(clock, dt, { x: away.x / far, y: away.y / far })
  }
  requestAnimationFrame(frame)
  return () => { running = false; chameleon?.sleep() }
}

/** Posters show the real game: the one under the pointer, or each in its turn. */
export function playPosters(posters) {
  if (still() || navigator.connection?.saveData) return () => {}
  let turn = -1
  let held = null
  const show = (poster) => {
    for (const other of posters) {
      const film = other.querySelector('video')
      if (other !== poster) { other.classList.remove('live'); film.pause() }
    }
    if (!poster) return
    const film = poster.querySelector('video')
    film.play().then(() => { if (!film.paused) poster.classList.add('live') }).catch(() => {})
  }
  const inView = (poster) => { const box = poster.getBoundingClientRect(); return box.top < innerHeight * 0.85 && box.bottom > 80 && box.left > -40 && box.right < innerWidth + 40 }
  const next = () => {
    if (held || document.hidden) return
    for (let i = 1; i <= posters.length; i++) {
      const poster = posters[(turn + i) % posters.length]
      if (inView(poster)) { turn = posters.indexOf(poster); show(poster); return }
    }
    show(null)
  }
  for (const poster of posters) {
    poster.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { held = poster; show(poster) } })
    poster.addEventListener('pointerleave', () => { held = null })
  }
  const first = setTimeout(next, 1600)
  const clock = setInterval(next, 4200)
  return () => { clearTimeout(first); clearInterval(clock) }
}

/** Things come up as they come into view. */
export function rise(elements) {
  const watch = new IntersectionObserver((seen) => {
    for (const { target, isIntersecting } of seen) if (isIntersecting) { target.classList.add('seen'); watch.unobserve(target) }
  }, { threshold: 0.15 })
  for (const element of elements) { element.classList.add('rise'); watch.observe(element) }
  return () => watch.disconnect()
}
