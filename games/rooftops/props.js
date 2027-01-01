// What people leave on their roofs. All of it stands at the back, out of the runner's way.
import * as THREE from 'three'

const cube = new THREE.BoxGeometry(1, 1, 1)
const tube = new THREE.CylinderGeometry(0.5, 0.5, 1, 18)
const cone = new THREE.ConeGeometry(0.5, 1, 18)
const solid = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...more })

const WOOD = solid('#9a5f3a')
const METAL = solid('#8fa3a8', { metalness: 0.5, roughness: 0.45 })
const DARK = solid('#2b3b45')
const TIN = solid('#c8553d', { roughness: 0.5 })
const NEON = ['#ff5d8f', '#35e0d0', '#ffc145'].map((color) => new THREE.MeshBasicMaterial({ color, toneMapped: false }))

function put(parent, shape, material, [x, y, z], [w, h, d]) {
  const mesh = new THREE.Mesh(shape, material)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function waterTank() {
  const g = new THREE.Group()
  for (const [x, z] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) put(g, cube, DARK, [x, 0.9, z], [0.14, 1.8, 0.14])
  put(g, tube, WOOD, [0, 2.8, 0], [2.3, 2, 2.3])
  for (const y of [2.1, 2.8, 3.5]) put(g, tube, DARK, [0, y, 0], [2.36, 0.08, 2.36])
  put(g, cone, TIN, [0, 4.25, 0], [2.7, 0.95, 2.7])
  return g
}

function airUnit() {
  const g = new THREE.Group()
  put(g, cube, METAL, [0, 0.6, 0], [1.7, 1.2, 1.1])
  const fan = new THREE.Group()
  fan.position.set(0, 0.62, 0.58)
  put(fan, tube, DARK, [0, 0, 0], [0.95, 0.06, 0.95]).rotation.x = Math.PI / 2
  const blades = new THREE.Group()
  blades.position.z = 0.05
  for (let i = 0; i < 3; i++) put(blades, cube, METAL, [0, 0, 0], [0.8, 0.14, 0.03]).rotation.z = i * Math.PI / 3
  fan.add(blades)
  g.add(fan)
  g.userData.move = (time) => { blades.rotation.z = time * 9 }
  return g
}

function antenna() {
  const g = new THREE.Group()
  put(g, tube, METAL, [0, 1.7, 0], [0.09, 3.4, 0.09])
  for (const [y, w] of [[3.2, 0.7], [2.8, 1.1], [2.4, 1.5]]) put(g, cube, METAL, [0, y, 0], [w, 0.06, 0.06])
  const lamp = put(g, tube, NEON[0], [0, 3.5, 0], [0.16, 0.16, 0.16])
  g.userData.move = (time) => { lamp.visible = time % 1.4 < 0.8 }
  return g
}

/** The washing is the player's own. */
function washingLine(square) {
  const g = new THREE.Group()
  for (const x of [-2.3, 2.3]) put(g, tube, WOOD, [x, 1.1, 0], [0.12, 2.2, 0.12])
  put(g, cube, DARK, [0, 2.1, 0], [4.6, 0.03, 0.03])
  const sheet = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0)
  const clothes = ['shirt', 'trousers', 'hat', 'hair'].filter((name) => square.has(name)).slice(0, 3).map((name, i) => {
    const map = new THREE.CanvasTexture(square.piece(name, 128))
    map.colorSpace = THREE.SRGBColorSpace
    return put(g, sheet, solid('#ffffff', { map, side: THREE.DoubleSide }), [-1.4 + i * 1.4, 2.1, 0], [1.05, 1.2, 1])
  })
  g.userData.move = (time) => clothes.forEach((cloth, i) => { cloth.rotation.x = Math.sin(time * 2.2 + i) * 0.22 })
  return g
}

const starShape = new THREE.Shape(Array.from({ length: 10 }, (_, i) => {
  const a = i * Math.PI / 5 + Math.PI / 2
  return new THREE.Vector2(Math.cos(a), Math.sin(a)).multiplyScalar(i % 2 ? 0.46 : 1)
}))
const outline = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3(starShape.getPoints().map((p) => new THREE.Vector3(p.x, p.y, 0)), true, 'catmullrom', 0.05), 80, 0.07, 8, true)
const ring = new THREE.TorusGeometry(1.25, 0.05, 8, 40)
let signs = 0

function neonSign() {
  const g = new THREE.Group()
  put(g, tube, DARK, [0, 1, 0], [0.12, 2, 0.12])
  const sign = put(g, outline, NEON[signs++ % 3], [0, 2.9, 0], [1, 1, 1])
  put(g, ring, NEON[signs % 3], [0, 2.9, 0], [1, 1, 1])
  g.userData.move = (time) => { sign.visible = time % 3 > 0.12 }
  return g
}

const MAKERS = [waterTank, airUnit, washingLine, neonSign, antenna, airUnit]
let next = 0

/** A different thing each time, in an order that never puts two of the same together. */
export const prop = (square) => MAKERS[next++ % MAKERS.length](square)

const gold = solid('#ffc53d', { metalness: 0.35, roughness: 0.3, emissive: '#b86a00', emissiveIntensity: 0.55 })
const starBody = new THREE.ExtrudeGeometry(starShape, { depth: 0.25, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }).center().scale(0.3, 0.3, 0.3)
export const star = () => new THREE.Mesh(starBody, gold)
