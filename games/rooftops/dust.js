// Little puffs for feet, landings, second jumps and cannons.
import * as THREE from 'three'

const MANY = 36

export class Dust {
  constructor(scene) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
    const g = canvas.getContext('2d')
    const soft = g.createRadialGradient(32, 32, 2, 32, 32, 30)
    soft.addColorStop(0, 'rgba(255,255,255,.95)')
    soft.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = soft
    g.fillRect(0, 0, 64, 64)
    const map = new THREE.CanvasTexture(canvas)
    this.puffs = Array.from({ length: MANY }, () => {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false }))
      puff.visible = false
      scene.add(puff)
      return { puff, life: 0, vx: 0, vy: 0, size: 1 }
    })
    this.next = 0
  }

  blow(x, y, amount, color = '#e8c9a0', force = 1) {
    for (let i = 0; i < amount; i++) {
      const one = this.puffs[this.next++ % MANY]
      one.life = 1
      one.vx = (Math.random() - 0.5) * 5 * force
      one.vy = (0.4 + Math.random() * 1.6) * force
      one.size = 0.35 + Math.random() * 0.55 * force
      one.puff.material.color.set(color)
      one.puff.position.set(x + (Math.random() - 0.5) * 0.4, y + 0.12, (Math.random() - 0.5) * 1.2)
    }
  }

  update(dt) {
    for (const one of this.puffs) {
      one.life -= dt * 1.9
      one.puff.visible = one.life > 0
      if (!one.puff.visible) continue
      one.puff.position.x += one.vx * dt
      one.puff.position.y += one.vy * dt
      one.puff.scale.setScalar(one.size * (1.9 - one.life))
      one.puff.material.opacity = one.life * 0.7
    }
  }
}
