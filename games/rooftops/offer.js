// Something for sale, standing in the world with its price over it. Touch it or tap it to ask.
import * as THREE from 'three'

const glow = new THREE.MeshBasicMaterial({ color: '#35e0d0', transparent: true, opacity: 0.85, toneMapped: false })
const beam = new THREE.MeshBasicMaterial({ color: '#35e0d0', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
const base = new THREE.MeshStandardMaterial({ color: '#6b2a55', roughness: 0.4 })

function sprite(map, width, height) {
  const one = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false, depthWrite: false, fog: false }))
  one.scale.set(width, height, 1)
  return one
}

function label(name, price) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 224 })
  const g = canvas.getContext('2d')
  g.textAlign = 'center'
  g.lineJoin = 'round'
  g.font = "900 72px 'Trebuchet MS', system-ui, sans-serif"
  g.lineWidth = 16
  g.strokeStyle = '#141d2b'
  g.strokeText(name, 320, 76, 620)
  g.fillStyle = '#fff0cf'
  g.fillText(name, 320, 76, 620)
  g.font = "900 78px 'Trebuchet MS', system-ui, sans-serif"
  const wide = Math.min(620, g.measureText(price).width + 70)
  g.fillStyle = '#141d2b'
  g.beginPath()
  g.roundRect(320 - wide / 2 - 8, 104, wide + 16, 116, 34)
  g.fill()
  g.fillStyle = '#ffc53d'
  g.beginPath()
  g.roundRect(320 - wide / 2, 112, wide, 100, 28)
  g.fill()
  g.fillStyle = '#3a1c02'
  g.fillText(price, 320, 189, wide - 40)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return sprite(map, 2.9, 1.02)
}

/** `high` is how far over the ground the thing floats; `size` how big it is. */
export function offer(square, { code, name, high, size }) {
  const g = new THREE.Group()
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 0.22, 28), base)
  stand.position.y = 0.11
  stand.receiveShadow = true
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.05, 8, 40), glow)
  halo.rotation.x = Math.PI / 2
  halo.position.y = 0.24
  const light = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.55, 0.6, high, 28, 1, true), beam)
  light.position.y = high / 2 + 0.2
  const map = new THREE.TextureLoader().load(`/game/item-${code}.webp`)
  map.colorSpace = THREE.SRGBColorSpace
  const thing = sprite(map, size, size)
  const tag = label(name, square.price(code))
  g.add(stand, halo, light, thing, tag)
  g.userData = {
    code, high,
    move(time) {
      thing.position.y = high + Math.sin(time * 2.4) * 0.1
      thing.material.rotation = Math.sin(time * 1.7) * 0.09
      tag.position.y = high + size * 0.5 + 0.62 + Math.sin(time * 2.4) * 0.1
      halo.scale.setScalar(1 + Math.sin(time * 4) * 0.05)
    },
  }
  return g
}
