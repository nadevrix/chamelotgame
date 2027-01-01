// Roll: your whole outfit, sewn into a ball, on a road with holes in it. Engine: Babylon.js.
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { TargetCamera } from '@babylonjs/core/Cameras/targetCamera'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder'
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import '@babylonjs/core/Meshes/instancedMesh'
import { paintBall, paintShadow } from './art.js'
import { Offer } from './offer.js'
import { Road, bevelled, LANE, ROW, TOP } from './road.js'
import { Scenery } from './scenery.js'

const TEXT = {
  en: { start: 'Slide, or use the arrows. Mind the holes.', go: 'Roll', again: 'Roll again', got: 'You rolled', best: 'Best', patch: 'Patch kit', far: 'Rocket: +300 m' },
  es: { start: 'Desliza el dedo o usa las flechas. Cuidado con los huecos.', go: 'Rodar', again: 'Otra vez', got: 'Rodaste', best: 'Récord', patch: 'Kit de parches', far: 'Cohete: +300 m' },
}
const RADIUS = 0.95
const FACE = -Math.PI / 2 // turns the face towards the camera
const EDGE = LANE * 2.5
const HEAD_START = 300
const ROCKET = { x: LANE * 1.6, z: ROW * 2.2 }
const HAZE = '#f9a684'

const square = await Square.ready()
const text = TEXT[square.lang]
const canvas = document.getElementById('view')
const meters = document.getElementById('meters')
const panel = document.getElementById('panel')

// The canvas is see-through: the sky is the background of the page.
const engine = new Engine(canvas, true, { audioEngine: false, alpha: true })
engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio, 1.75))
const scene = new Scene(engine)
scene.clearColor = new Color4(0, 0, 0, 0)
scene.fogMode = Scene.FOGMODE_LINEAR
scene.fogColor = Color3.FromHexString(HAZE)
scene.fogStart = 40
scene.fogEnd = 92
const sky = new HemisphericLight('sky', new Vector3(0.2, 1, -0.3), scene)
sky.intensity = 0.8
sky.groundColor = Color3.FromHexString('#b0496a')
const sun = new DirectionalLight('sun', new Vector3(-0.7, -1, 0.6), scene)
sun.intensity = 0.85
sun.diffuse = Color3.FromHexString('#fff0d0')
const camera = new TargetCamera('camera', new Vector3(0, 6, -9), scene)

function textured(name, width, height) {
  const texture = new DynamicTexture(name, { width, height }, scene, true)
  const material = new StandardMaterial(name, scene)
  material.diffuseTexture = texture
  material.specularColor = new Color3(0.3, 0.27, 0.22)
  material.specularPower = 40
  return { texture, material }
}

const cloth = textured('cloth', 1024, 512)
const ball = CreateSphere('ball', { diameter: RADIUS * 2, segments: 40 }, scene)
ball.material = cloth.material

// The hat stays on top however much the ball spins. Nobody knows how.
const felt = textured('felt', 128, 128)
const hat = new TransformNode('hat', scene)
const crown = CreateCylinder('crown', { diameterTop: 0.85, diameterBottom: 1, height: 0.62, tessellation: 28 }, scene)
const brim = CreateCylinder('brim', { diameter: 1.65, height: 0.09, tessellation: 28 }, scene)
crown.position.y = 0.3
for (const part of [crown, brim]) {
  part.material = felt.material
  part.parent = hat
}

const spot = textured('shadow', 128, 128)
paintShadow(spot.texture.getContext())
spot.texture.update()
spot.texture.hasAlpha = true
Object.assign(spot.material, { useAlphaFromDiffuseTexture: true, specularColor: Color3.Black() })
const shadow = CreateGround('shadow', { width: 2.7, height: 2.7 }, scene)
shadow.material = spot.material

square.onSkin(() => {
  paintBall(cloth.texture.getContext(), square)
  cloth.texture.update(false) // a sphere reads its picture from the top down
  felt.texture.getContext().drawImage(square.piece('hat', 128), 0, 0)
  felt.texture.update()
  hat.setEnabled(square.has('hat'))
})

const glaze = new Texture('/game/materials-tile.webp', scene)
const tiles = ['#ffffff', '#ffb199'].map((color) => {
  const tile = bevelled(scene)
  tile.material = new StandardMaterial(color, scene)
  tile.material.diffuseTexture = glaze
  tile.material.diffuseColor = Color3.FromHexString(color)
  tile.material.specularColor = new Color3(0.35, 0.33, 0.3)
  tile.material.backFaceCulling = false
  return tile
})
const road = new Road(tiles)
const scenery = new Scenery(scene)

// The whole game is free. These two only save time.
const kit = new Offer(scene, square, 'patch', text.patch, 2.5)
const rocket = new Offer(scene, square, 'far', text.far, 2.9)

const state = { running: false, asking: false, refused: new Set(), z: 0, x: 0, aim: 0, y: 0, vy: 0, speed: 10, from: 0, patched: false }
let best = 0

const facing = Quaternion.RotationAxis(new Vector3(0, 1, 0), FACE)
function reset(ahead = 0) {
  road.reset(ahead)
  scenery.things.forEach((one, i) => { one.z = i * 4.8 })
  scenery.arches.forEach((one, i) => { one.z = 34 + i * 48 })
  ball.rotationQuaternion = facing.clone()
  state.refused.clear()
  Object.assign(state, { z: 0, x: 0, aim: 0, y: 0, vy: 0, speed: 10 + ahead / 80, from: ahead, patched: false })
}

function start(ahead = 0) {
  reset(ahead)
  state.running = true
  panel.hidden = true
}

/** On the rocket: the same run, 300 metres further on, starting from the air. */
function launch() {
  start(HEAD_START)
  state.vy = 21
  state.refused.add('far')
  scenery.blow(0, -0.4, 0, 18, 2.6)
}

/** Stops the world and lets the arcade ask. Whatever the answer, it is not asked twice in a run. */
async function ask(offer) {
  if (state.asking) return
  state.asking = true
  const paid = await square.buy(offer.code)
  state.asking = false
  finger = null
  if (paid && offer === rocket) return launch()
  if (paid) scenery.blow(state.x, 0, state.z, 14, 1.8)
  if (state.running) state.refused.add(offer.code)
}

const distance = () => Math.floor(state.from + state.z)

function end() {
  state.running = false
  best = Math.max(best, distance())
  show(`${text.got} ${distance()} m. ${text.best}: ${best} m.`, text.again)
  reset()
}

function show(line, label) {
  const play = Object.assign(document.createElement('button'), { textContent: label, onclick: () => start() })
  panel.replaceChildren(Object.assign(document.createElement('p'), { textContent: line }), play)
  panel.hidden = false
}

const keys = new Set()
addEventListener('keydown', (e) => {
  keys.add(e.code)
  if (state.running || state.asking || e.target.closest?.('button')) return
  if (e.code === 'Space') start()
  if (e.code === 'KeyR') ask(rocket)
})
addEventListener('keyup', (e) => keys.delete(e.code))
let finger = null
addEventListener('pointerdown', (e) => {
  if (e.target.closest?.('button') || state.asking) return
  const offer = [rocket, kit].find((one) => one.under(e.clientX, e.clientY))
  if (offer) ask(offer)
  else finger = { x: e.clientX, aim: state.aim }
})
addEventListener('pointermove', (e) => { if (finger) state.aim = finger.aim + (e.clientX - finger.x) / Math.min(innerWidth, 520) * 15 })
addEventListener('pointerup', () => { finger = null })

function move(dt) {
  state.speed = Math.min(25, state.speed + dt * 0.2)
  const side = (keys.has('ArrowRight') || keys.has('KeyD')) - (keys.has('ArrowLeft') || keys.has('KeyA'))
  state.aim = Math.max(-EDGE, Math.min(EDGE, state.aim + side * dt * 13))
  const before = state.x
  state.x += (state.aim - state.x) * Math.min(1, dt * 11)
  state.z += state.speed * dt
  roll(state.speed * dt, state.x - before)

  const ground = road.solid(state.x, state.z)
  state.vy -= 32 * dt
  state.y += state.vy * dt
  if (ground && state.y <= 0 && state.y > -0.7) {
    if (state.vy < -8) scenery.blow(state.x, -0.7, state.z, 8, 1.6)
    state.y = 0
    state.vy = 0
  }
  if (state.y < -1 && square.owned('patch') && !state.patched) {
    state.patched = true
    state.vy = 15
  }
  for (const offer of [rocket, kit]) if (offer.touches(state)) ask(offer)
  if (state.y < -9) end()
}

function roll(forward, aside) {
  const turn = Quaternion.RotationAxis(new Vector3(1, 0, 0), forward / RADIUS)
    .multiply(Quaternion.RotationAxis(new Vector3(0, 0, 1), -aside / RADIUS))
  ball.rotationQuaternion = turn.multiply(ball.rotationQuaternion).normalize()
}

/** What is for sale right now, and where. */
function stock(time) {
  rocket.place(state.refused.has('far') || state.z > ROCKET.z + 1.5 ? null : ROCKET, time)
  const next = road.kits.find((one) => one.z > state.z - 4)
  kit.place(square.owned('patch') || state.refused.has('patch') ? null : next, time)
}

// Close to the face while waiting; further back, and wider, the faster it rolls.
const eye = { side: 1.5, up: 1.2, back: 5.6, fov: 0.8 }
function look(dt) {
  const tall = innerWidth < innerHeight
  const goal = state.running
    ? { side: 0, up: 4.9, back: 7.6 + state.speed * 0.05, fov: 0.78 + state.speed * 0.011 }
    : { side: tall ? 1.15 : 1.9, up: 1.5, back: tall ? 12 : 6.4, fov: 0.8 }
  for (const key in eye) eye[key] += (goal[key] - eye[key]) * Math.min(1, dt * 3.5)
  camera.fov = eye.fov * (tall && state.running ? 1.25 : 1)
  const rise = Math.max(0, state.y)
  camera.position.set(state.x * 0.6 + eye.side, eye.up + rise * 0.6, state.z - eye.back)
  const low = state.running ? 0.4 : tall ? -0.2 : -0.1
  camera.setTarget(new Vector3(state.x * 0.72 + eye.side, low + rise * 0.7, state.z + (state.running ? 5 : 2)))
  camera.rotation.z = (state.aim - state.x) * -0.012
  document.body.style.backgroundPosition = `${50 + state.x * 1.2}% 45%`
}

let clock = 0
engine.runRenderLoop(() => {
  const dt = Math.min(0.05, engine.getDeltaTime() / 1000)
  clock += dt
  if (square.fitting) {
    ball.rotationQuaternion = Quaternion.RotationAxis(new Vector3(0, 1, 0), Math.sin(clock * 0.8) * 1.1).multiply(facing)
    camera.position.set(0, 0.9, innerWidth < innerHeight ? -5.8 : -4.1)
    camera.setTarget(new Vector3(0, 0.25, 0))
  } else {
    if (state.running && !state.asking) move(dt)
    if (!state.running) ball.rotationQuaternion = Quaternion.RotationAxis(new Vector3(0, 1, 0), Math.sin(clock) * 0.35).multiply(facing)
    road.update(state.z)
    stock(clock)
    scenery.update(dt, clock, state, state.running && !state.asking ? state.speed : 0)
    look(dt)
    meters.textContent = `${distance()} m`
  }
  ball.position.set(state.x, state.y, state.z)
  const bump = state.running ? Math.abs(Math.sin(state.z * 1.6)) * 0.05 : 0
  hat.position.set(state.x, state.y + RADIUS - 0.02 + bump, state.z)
  hat.rotation.set(state.running ? -0.16 : 0, 0, Math.sin(clock * 9) * (state.running ? 0.05 : 0) + (state.aim - state.x) * 0.1)
  shadow.position.set(state.x, TOP + 0.02, state.z)
  shadow.setEnabled(!square.fitting && state.y > -0.1 && road.solid(state.x, state.z))
  shadow.scaling.setAll(1 / (1 + Math.max(0, state.y) * 0.25))
  scene.render()
})
addEventListener('resize', () => engine.resize())

reset()
if (square.fitting) {
  road.hide()
  scenery.hide()
  kit.place(null)
  rocket.place(null)
} else show(text.start, text.go)
