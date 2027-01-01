// The player as a small 3D person: seven square pictures wrapped around rounded boxes.
// Free to copy into any three.js game. Rooftops and the arcade's own mirror both use it.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Order of the sides in a three.js box: right, left, top, bottom, front, back.
const all = (name) => Array(6).fill(name)
const HEAD = ['skin', 'skin', 'hair', 'skin', 'head', 'hair']

export function person(square) {
  const materials = new Map()

  // 'skin' is not a piece: it is the plain colour of the head, for ears and hands.
  function picture(name) {
    if (name !== 'skin') return square.piece(name, 128)
    const flat = document.createElement('canvas')
    flat.width = flat.height = 8
    const g = flat.getContext('2d')
    g.fillStyle = square.color('head')
    g.fillRect(0, 0, 8, 8)
    return flat
  }

  function material(name) {
    if (!materials.has(name)) {
      const map = new THREE.CanvasTexture(picture(name))
      map.colorSpace = THREE.SRGBColorSpace
      materials.set(name, new THREE.MeshLambertMaterial({ map }))
    }
    return materials.get(name)
  }

  function piece(w, h, d, sides, x, y, z, parent) {
    const shape = new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.24)
    const mesh = new THREE.Mesh(shape, sides.map(material))
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }

  // A limb hangs from its joint, so turning the group swings it.
  function limb(x, y, parts) {
    const joint = new THREE.Group()
    joint.position.set(x, y, 0)
    for (const [w, h, d, name, down, forward] of parts) piece(w, h, d, all(name), 0, down, forward, joint)
    body.add(joint)
    return joint
  }

  const body = new THREE.Group()
  const top = new THREE.Group()
  body.add(top)
  piece(0.62, 0.68, 0.36, all('shirt'), 0, 1.0, 0, top)
  const extra = piece(0.46, 0.5, 0.24, all('extra'), 0, 1.05, -0.3, top)

  const head = new THREE.Group()
  head.position.y = 1.36
  top.add(head)
  piece(0.78, 0.72, 0.72, HEAD, 0, 0.34, 0, head)
  const hair = piece(0.86, 0.42, 0.62, all('hair'), 0, 0.56, -0.12, head)
  const hat = new THREE.Group()
  head.add(hat)
  piece(0.72, 0.34, 0.7, all('hat'), 0, 0.88, -0.02, hat)
  piece(1.08, 0.08, 1.06, all('hat'), 0, 0.72, 0, hat)

  const arm = [[0.2, 0.42, 0.22, 'shirt', -0.18, 0], [0.18, 0.18, 0.2, 'skin', -0.46, 0]]
  const leg = [[0.26, 0.46, 0.28, 'trousers', -0.2, 0], [0.28, 0.18, 0.42, 'shoes', -0.5, 0.06]]
  const arms = [limb(-0.42, 1.24, arm), limb(0.42, 1.24, arm)]
  const legs = [limb(-0.16, 0.62, leg), limb(0.16, 0.62, leg)]

  square.onSkin(() => {
    for (const [name, m] of materials) {
      m.map.dispose()
      m.map.image = picture(name)
      m.map.needsUpdate = true
    }
    hat.visible = square.has('hat')
    hair.scale.y = hat.visible ? 0.7 : 1
    extra.visible = square.has('extra')
  })

  return {
    body,
    /** time in steps, how wide the stride is, and whether the feet are off the ground. */
    pose(time, stride, flying) {
      const swing = flying ? 0.9 : Math.sin(time * 11) * stride
      legs[0].rotation.x = swing
      legs[1].rotation.x = flying ? -0.5 : -swing
      arms[0].rotation.x = flying ? -2.5 : -swing * 1.1
      arms[1].rotation.x = flying ? -2.2 : swing * 1.1
      top.position.y = flying ? 0.04 : Math.abs(Math.cos(time * 11)) * 0.06 * stride
      top.rotation.x = stride > 0.9 ? 0.14 : 0
      head.rotation.y = stride < 0.5 ? Math.sin(time * 1.7) * 0.15 : 0
    },
  }
}
