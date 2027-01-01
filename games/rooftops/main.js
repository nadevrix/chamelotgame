// Rooftops: run across the city and do not look down. Engine: three.js.
import * as THREE from 'three'
import { person } from '../../kit/person3d.js'
import { City } from './city.js'
import { Dust } from './dust.js'

const TEXT = {
  en: {
    start: 'Tap or press space to jump. Hold it to fly further.',
    run: 'Run', again: 'Run again', best: 'Best', fell: 'You made it', boots: 'Air boots: jump twice', cannon: 'Cannon: 250 m ahead',
  },
  es: {
    start: 'Toca o pulsa espacio para saltar. Mantén para llegar más lejos.',
    run: 'Correr', again: 'Otra vez', best: 'Récord', fell: 'Llegaste a', boots: 'Botas: salta dos veces', cannon: 'Cañón: 250 m adelante',
  },
}
const STEP = 1 / 120
const GRAVITY = 30
const JUMP = 11.5
const HEAD_START = 250
const FINGER = 70 // how close a tap must be to something on sale, in pixels

const square = await Square.ready()
const text = TEXT[square.lang]
const meters = document.getElementById('meters')
const panel = document.getElementById('panel')

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.25
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
document.body.prepend(renderer.domElement)
const scene = new THREE.Scene()
scene.background = new THREE.Color('#17384a')
scene.fog = new THREE.Fog('#2c4a63', 30, 105)
scene.add(new THREE.HemisphereLight('#9fc4ff', '#8a4a3a', 1.5))
// A warm light from the front, and a cold edge of light from the other side.
const lamp = new THREE.DirectionalLight('#ffd199', 3.4)
lamp.castShadow = true
lamp.shadow.mapSize.set(2048, 2048)
lamp.shadow.bias = -0.0006
lamp.shadow.normalBias = 0.03
Object.assign(lamp.shadow.camera, { left: -14, right: 26, top: 14, bottom: -12, near: 1, far: 60 })
const rim = new THREE.DirectionalLight('#58a8ff', 1.6)
scene.add(lamp, lamp.target, rim, rim.target)
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200)

const runner = person(square)
runner.body.traverse((part) => { part.castShadow = true })
scene.add(runner.body)

// The whole game is free. These two only save time.
const city = new City(scene, square, {
  boots: { code: 'boots', name: text.boots, high: 3.6, size: 1.5 },
  cannon: { code: 'headstart', name: text.cannon, high: 1.25, size: 2.1 },
})
const dust = new Dust(scene)
const state = { running: false, asking: false, x: 0, y: 0, vy: 0, speed: 9, jumps: 0, held: false, from: 0, time: 0, stars: 0, shake: 0, steps: 0 }
let best = 0
let goingHome = 0

function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.fov = camera.aspect < 1 ? 68 : 50
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)
resize()

/** Back to the first roof, where the cannon is. */
function home() {
  city.reset()
  Object.assign(state, { x: 0, y: 0, vy: 0, speed: 9, jumps: 0, held: false, from: 0, stars: 0, shake: 0 })
  eye.y = 0
}

function start() {
  clearTimeout(goingHome)
  home()
  state.running = true
  panel.hidden = true
}

/** Out of the cannon: the same run, 250 metres further on. */
function fire() {
  start()
  Object.assign(state, { from: HEAD_START, speed: 9 + HEAD_START / 90, vy: 17, jumps: 2, shake: 0.9 })
  dust.blow(1.2, 0.8, 22, '#ffd08a', 2.4)
  city.remove('headstart')
}

/** Stops the world and lets the arcade ask. Whatever the answer, it is not asked twice in a run. */
async function ask(code) {
  if (state.asking) return
  state.asking = true
  const paid = await square.buy(code)
  state.asking = false
  state.held = false
  if (paid && code === 'headstart') return fire()
  if (paid) dust.blow(state.x, state.y + 0.6, 14, '#8ff0ff', 1.6)
  if (paid || state.running) city.remove(code)
}

/** What is on sale under a finger, if anything. */
function offerAt(px, py) {
  const spot = new THREE.Vector3()
  return city.offers().find((one) => {
    spot.copy(one.position).setY(one.position.y + one.userData.high).project(camera)
    return Math.hypot((spot.x + 1) / 2 * innerWidth - px, (1 - spot.y) / 2 * innerHeight - py) < FINGER
  })
}

function jump() {
  if (!state.running || state.asking) return
  const allowed = square.owned('boots') ? 2 : 1
  if (state.jumps >= allowed) return
  state.vy = JUMP
  dust.blow(state.x, state.y, 6, state.jumps ? '#8ff0ff' : '#e8c9a0')
  state.jumps++
  state.held = true
}

function distance() {
  return Math.floor(state.from + state.x)
}

function end() {
  state.running = false
  state.shake = 1
  best = Math.max(best, distance())
  show(`${text.fell} ${distance()} m · ★ ${state.stars} · ${text.best} ${best} m`, text.again)
  goingHome = setTimeout(home, 1800)
}

function show(line, label) {
  const play = Object.assign(document.createElement('button'), { textContent: label, onclick: start })
  panel.replaceChildren(Object.assign(document.createElement('p'), { textContent: line }), play)
  panel.hidden = false
}

function step(dt) {
  state.time += dt
  if (!state.running || state.asking) return
  state.speed = Math.min(20, state.speed + dt * 0.16)
  state.x += state.speed * dt
  const floor = city.floor(state.x)
  const lighter = state.held && state.vy > 0 ? 0.55 : 1
  const before = state.y
  state.vy -= GRAVITY * lighter * dt
  state.y += state.vy * dt
  if (floor !== null && before >= floor - 0.35 && state.y <= floor) {
    if (state.vy < -6) {
      dust.blow(state.x, floor, 9, '#e8c9a0', 1.5)
      state.shake = Math.min(0.5, -state.vy / 40)
    }
    state.y = floor
    state.vy = 0
    state.jumps = 0
  } else if (floor !== null && state.y < floor - 0.35) {
    return end() // ran into the side of a building
  }
  state.steps += dt * state.speed
  if (state.y === floor && state.steps > 2.4) {
    state.steps = 0
    dust.blow(state.x - 0.3, state.y, 1, '#c9b49a', 0.5)
  }
  state.stars += city.collect(state.x, state.y)
  const thing = city.touched(state.x, state.y)
  if (thing) ask(thing.userData.code)
  if (city.hits(state.x, state.y) || state.y < city.lowest - 14) end()
}

// The camera drops with the landings, and backs off as the run gets faster.
const eye = { y: 0, back: 0.8 }
function look(dt) {
  if (square.fitting) {
    camera.position.set(0, 1.45, 3.5)
    camera.lookAt(0, 1.0, 0)
    return
  }
  const portrait = camera.aspect < 1
  const playing = panel.hidden
  eye.back += ((playing ? 1 : 0.85) - eye.back) * Math.min(1, dt * 3)
  eye.y += (Math.max(state.y, city.lowest - 2) - eye.y) * Math.min(1, dt * 7)
  state.shake = Math.max(0, state.shake - dt * 2.2)
  const jolt = Math.sin(state.time * 60) * state.shake * 0.22
  const away = (6.9 + (state.speed - 9) * 0.16) * eye.back * (portrait ? 1.25 : 1)
  camera.position.set(state.x - 3.4 * eye.back, eye.y + 3.1 + jolt + Math.sin(state.time * 1.1) * 0.06, away)
  camera.lookAt(state.x + (portrait ? 1.9 : 3.7), eye.y + (playing ? 1.3 : 0.9) + jolt, -0.6)
  camera.rotateZ(Math.sin(state.time * 0.7) * 0.006)
  lamp.position.set(state.x - 9, eye.y + 17, 11)
  lamp.target.position.set(state.x + 5, eye.y, 0)
  rim.position.set(state.x + 12, eye.y + 7, -12)
  rim.target.position.set(state.x, eye.y, 0)
}

const stars = document.createElement('small')
function score() {
  stars.textContent = `★ ${state.stars}`
  meters.replaceChildren(`${distance()} m`, stars)
}

let last = performance.now()
let owed = 0
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  owed += dt
  while (owed >= STEP) {
    step(STEP)
    owed -= STEP
  }
  if (square.fitting) {
    runner.body.position.set(0, 0, 0)
    runner.body.rotation.y = Math.sin(now / 1400) * 0.9
    runner.pose(now / 1000, 0.45, false)
  } else {
    runner.body.position.set(state.x, state.y, 0)
    runner.body.rotation.y = state.running ? Math.PI / 2 : 0.45
    runner.pose(state.time * (state.running ? state.speed / 9 : 0.4), state.running ? 1 : 0.15, state.y > (city.floor(state.x) ?? -99) + 0.05)
    score()
  }
  look(dt)
  dust.update(dt)
  if (square.fitting) city.hang(0, camera)
  else city.update(state.x, state.time, camera)
  renderer.render(scene, camera)
})

addEventListener('pointerdown', (e) => {
  if (e.target.closest?.('button') || state.asking) return
  const offer = offerAt(e.clientX, e.clientY)
  offer ? ask(offer.userData.code) : jump()
})
addEventListener('pointerup', () => { state.held = false })
addEventListener('keydown', (e) => {
  if (e.code === 'KeyC' && !state.running && !state.asking) ask('headstart')
  if (e.code !== 'Space' && e.code !== 'ArrowUp') return
  if (e.target.closest?.('button') || state.asking) return
  e.preventDefault()
  if (!e.repeat) state.running ? jump() : start()
})
addEventListener('keyup', () => { state.held = false })

if (square.fitting) city.hide()
else show(text.start, text.run)
