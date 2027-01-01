// The roofs you run on, what is standing on them, and the city behind.
import * as THREE from 'three'
import { offer } from './offer.js'
import { prop, star } from './props.js'

const DEPTH = 7
const TALL = 26
const AHEAD = 90
const BACK = -2.3 // where things stand so nobody runs into them
const SHOP_EVERY = 9 // roofs between one pair of boots and the next

const cube = new THREE.BoxGeometry(1, 1, 1)

function load(url, wrap = THREE.RepeatWrapping) {
  const map = new THREE.TextureLoader().load(url)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = wrap
  map.anisotropy = 4
  return map
}

/** A box whose textures keep their size however big the box is. `size` is metres per picture. */
function block(w, h, d, size) {
  const shape = new THREE.BoxGeometry(w, h, d)
  const uv = shape.attributes.uv
  const sides = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let i = 0; i < uv.count; i++) {
    const [across, up] = sides[Math.floor(i / 4)]
    uv.setXY(i, uv.getX(i) * across / size, uv.getY(i) * up / size)
  }
  return shape
}

/** Sixteen windows, some with somebody still awake. */
function windows() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 512 })
  const g = canvas.getContext('2d')
  for (let i = 0; i < 16; i++) {
    const x = (i % 4) * 128 + 30
    const y = Math.floor(i / 4) * 128 + 18
    const awake = Math.random() < 0.55
    g.fillStyle = '#d9b48a'
    g.fillRect(x - 6, y - 6, 80, 100)
    g.fillRect(x - 12, y + 92, 92, 10)
    g.fillStyle = awake ? ['#ffc766', '#ffe09a', '#ffab52'][i % 3] : '#1d3a4c'
    g.fillRect(x, y, 68, 88)
    if (awake && i % 3 === 0) { // curtains
      g.fillStyle = '#c9683a'
      g.fillRect(x, y, 16, 88)
      g.fillRect(x + 52, y, 16, 88)
    }
    g.fillStyle = '#d9b48a'
    g.fillRect(x + 31, y, 6, 88)
    g.fillRect(x, y + 40, 68, 6)
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  return map
}

export class City {
  /** `goods` are the two things on sale: { boots, cannon }. */
  constructor(scene, square, goods) {
    this.square = square
    this.goods = goods
    this.group = new THREE.Group()
    scene.add(this.group)
    this.brick = new THREE.MeshStandardMaterial({ map: load('/game/materials-brick.webp'), roughness: 0.9 })
    const gravel = load('/game/materials-roof.webp')
    this.floors = ['#ffd9b8', '#b5dccb', '#d9c2e6'].map((color) => new THREE.MeshStandardMaterial({ map: gravel, color, roughness: 1 }))
    this.stone = new THREE.MeshStandardMaterial({ color: '#e0bd92', roughness: 0.8 })
    this.hazard = new THREE.MeshStandardMaterial({ color: '#ff7a3c', roughness: 0.6, emissive: '#8a2500', emissiveIntensity: 0.5 })
    this.glass = new THREE.MeshBasicMaterial({ map: windows(), alphaTest: 0.5 })
    this.roofs = []

    const painted = load('/game/city.webp', THREE.MirroredRepeatWrapping)
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: painted, fog: false, toneMapped: false, depthWrite: false }))
    this.sky.renderOrder = -1
    this.group.add(this.sky)
    this.reset()
  }

  /** Only the city behind, for the fitting room. */
  hide() {
    while (this.roofs.length) this.drop()
  }

  reset() {
    while (this.roofs.length) this.drop()
    this.count = 0
    this.lowest = 0
    this.gone = new Set() // not offered again in this run
    this.add(-16, 48, 0, false)
  }

  drop() {
    const { mesh, shapes } = this.roofs.shift()
    this.group.remove(mesh)
    shapes.forEach((shape) => shape.dispose())
  }

  add(x, width, y, blocked) {
    const mesh = new THREE.Group()
    const middle = x + width / 2
    const wall = block(width, TALL, DEPTH, 4)
    const floor = block(width, 0.12, DEPTH, 5)
    const panes = new THREE.PlaneGeometry(width - 1, 10.4)
    const across = Math.max(1, Math.round((width - 1) / 2.6)) / 4
    for (let i = 0; i < 4; i++) panes.attributes.uv.setX(i, panes.attributes.uv.getX(i) * across)
    const part = (shape, material, px, py, pz, w = 1, h = 1, d = 1) => {
      const piece = new THREE.Mesh(shape, material)
      piece.position.set(px, py, pz)
      piece.scale.set(w, h, d)
      piece.castShadow = piece.receiveShadow = true
      mesh.add(piece)
      return piece
    }
    part(wall, this.brick, middle, y - TALL / 2 - 0.12, 0)
    part(floor, this.floors[this.count % 3], middle, y - 0.06, 0).castShadow = false
    part(panes, this.glass, middle, y - 6.5, DEPTH / 2 + 0.03).castShadow = false
    part(cube, this.stone, middle, y + 0.12, -DEPTH / 2, width + 0.5, 0.75, 0.36)
    part(cube, this.stone, middle, y - 0.1, DEPTH / 2, width + 0.5, 0.42, 0.4)
    for (const end of [x, x + width]) part(cube, this.stone, end, y - 0.12, 0, 0.4, 0.32, DEPTH)

    const roof = { x, end: x + width, y, mesh, shapes: [wall, floor, panes], chimney: null, stars: [], moving: [], offers: [] }
    const stand = (thing, at, z) => {
      thing.position.set(at, y, z)
      mesh.add(thing)
      if (thing.userData.move) roof.moving.push(thing.userData.move)
      return thing
    }
    const first = this.count === 0
    const boots = this.count % SHOP_EVERY === 0 && !this.gone.has('boots') && !this.square.owned('boots')
    if (first) {
      for (const at of [-11, -4.6, 12, 18.5, 26]) stand(prop(this.square), at, BACK)
      roof.offers.push(stand(offer(this.square, this.goods.cannon), 3.1, -1.5))
    } else {
      for (let at = x + 2.6; at < x + width - 2; at += 6 + Math.random() * 3) stand(prop(this.square), at, BACK)
    }
    // The boots float above the path: running under them is free, only a jump touches them.
    if (boots) roof.offers.push(stand(offer(this.square, this.goods.boots), first ? 7.6 : x + width * 0.3, 0))

    if (blocked) {
      const chimney = { x: x + width * (0.5 + Math.random() * 0.15), h: 0.95 + Math.random() * 0.4 }
      roof.chimney = chimney
      part(cube, this.brick, chimney.x, y + chimney.h / 2, 0, 0.8, chimney.h, 2.2)
      part(cube, this.hazard, chimney.x, y + chimney.h - 0.06, 0, 1, 0.18, 2.4)
    }
    this.scatter(roof)
    this.group.add(mesh)
    this.roofs.push(roof)
    this.count++
  }

  /** Stars show the way: an arc over the gap, and a row along the roof. */
  scatter(roof) {
    const from = this.roofs.at(-1)
    const put = (x, y) => {
      const one = star()
      one.position.set(x, y, 0)
      roof.mesh.add(one)
      roof.stars.push(one)
    }
    if (!from) {
      for (let i = 0; i < 4; i++) put(20 + i * 1.4, 1)
      return
    }
    for (let i = 1; i < 5; i++) {
      const t = i / 5
      put(from.end + (roof.x - from.end) * t, from.y + (roof.y - from.y) * t + 1 + Math.sin(t * Math.PI) * 1.5)
    }
    if (!roof.chimney) for (let i = 0; i < 3; i++) put(roof.x + 6 + i * 1.3, roof.y + 1)
  }

  /** Takes the stars the runner touches and returns how many there were. */
  collect(x, y) {
    let found = 0
    for (const roof of this.roofs) {
      roof.stars = roof.stars.filter((one) => {
        if (Math.abs(one.position.x - x) > 0.75 || Math.abs(one.position.y - y - 0.95) > 1.15) return true
        roof.mesh.remove(one)
        found++
        return false
      })
    }
    return found
  }

  offers() {
    return this.roofs.flatMap((roof) => roof.offers)
  }

  /** The thing on sale the runner has just touched, if any. Only what hangs over the path can be. */
  touched(x, y) {
    return this.offers().find(({ position, userData }) => position.z === 0
      && Math.abs(position.x - x) < 0.7 && Math.abs(position.y + userData.high - y - 1) < 1.45)
  }

  /** Takes things off sale: bought, or the player said no. */
  remove(code) {
    this.gone.add(code)
    for (const roof of this.roofs) {
      roof.offers = roof.offers.filter((one) => {
        if (one.userData.code !== code) return true
        roof.mesh.remove(one)
        return false
      })
    }
  }

  /** Every gap can be jumped: it is measured in time in the air, not in metres. */
  grow(x) {
    const from = this.roofs.at(-1)
    const speed = Math.min(20, 9 + x * 0.015)
    const gap = speed * (0.28 + Math.random() * 0.3)
    const width = Math.max(13, speed * (1.3 + Math.random() * 1.2))
    const y = Math.max(-9, Math.min(9, from.y + (Math.random() * 3.6 - 2.3)))
    this.add(from.end + gap, width, y, width > speed * 1.7 && Math.random() < 0.65)
  }

  update(x, time, camera) {
    while (this.roofs.at(-1).end < x + AHEAD) this.grow(this.roofs.at(-1).end)
    while (this.roofs[0].end < x - 30) this.drop()
    this.lowest = Math.min(...this.roofs.slice(0, 3).map((r) => r.y))
    for (const roof of this.roofs) {
      roof.moving.forEach((move) => move(time))
      for (const one of roof.stars) one.rotation.y = time * 3 + one.position.x
    }
    this.hang(x, camera)
  }

  /** The painted city fills the view far behind everything, and slides by very slowly. */
  hang(x, camera) {
    const far = 130
    const high = 2 * far * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.06
    const shown = Math.min(1, camera.aspect / 1.5)
    const { map } = this.sky.material
    map.repeat.set(shown, Math.min(1, 1.5 / camera.aspect))
    map.offset.set((1 - shown) * 0.62 + x * 0.00035, 1 - map.repeat.y)
    this.sky.scale.set(high * camera.aspect, high, 1)
    this.sky.quaternion.copy(camera.quaternion)
    this.sky.position.set(0, 0, -far).applyQuaternion(camera.quaternion).add(camera.position)
  }

  floor(x) {
    const roof = this.roofs.find((r) => x >= r.x - 0.25 && x <= r.end + 0.25)
    return roof ? roof.y : null
  }

  hits(x, y) {
    return this.roofs.some((r) => r.chimney && Math.abs(x - r.chimney.x) < 0.62 && y < r.y + r.chimney.h - 0.12)
  }
}
