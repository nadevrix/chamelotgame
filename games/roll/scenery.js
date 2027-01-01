// Everything that goes past: islands, balloons, arches over the road, streaks of wind and dust.
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder'
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder'
import { Mesh } from '@babylonjs/core/Meshes/mesh'

const LENGTH = 96 // how much road the scenery covers before it comes round again
const BEHIND = 12
const GAP = 0.5

export class Scenery {
  constructor(scene) {
    const paint = (color, glow = 0.1) => {
      const m = new StandardMaterial(color, scene)
      m.diffuseColor = Color3.FromHexString(color)
      m.emissiveColor = m.diffuseColor.scale(glow)
      m.specularColor = new Color3(0.25, 0.22, 0.2)
      return m
    }
    const shape = (mesh, material, x, y, z) => {
      mesh.material = material
      mesh.position.set(x, y, z)
      return mesh
    }
    const join = (parts) => {
      const one = Mesh.MergeMeshes(parts, true, true, undefined, false, true)
      one.isVisible = false
      return one
    }

    const leaf = paint('#2fb38b')
    const island = () => {
      const parts = [
        shape(CreateCylinder('soil', { diameterTop: 5, diameterBottom: 0.8, height: 3.4, tessellation: 9 }, scene), paint('#b8553f'), 0, -2, 0),
        shape(CreateCylinder('grass', { diameterTop: 4.9, diameterBottom: 5.3, height: 0.6, tessellation: 20 }, scene), leaf, 0, 0, 0),
        shape(CreateCylinder('trunk', { diameterTop: 0.25, diameterBottom: 0.5, height: 3.4, tessellation: 10 }, scene), paint('#9a5a3c'), 0.3, 1.9, 0),
      ]
      parts[2].rotation.z = -0.14
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2
        const palm = shape(CreateSphere('leaf', { diameterX: 2.3, diameterY: 0.22, diameterZ: 0.7, segments: 8 }, scene), leaf, 0.55 + Math.cos(a), 3.45, Math.sin(a))
        palm.rotation.set(0, -a, -0.35)
        parts.push(palm)
      }
      return join(parts)
    }
    const balloon = (color) => join([
      shape(CreateSphere('air', { diameterX: 2, diameterY: 2.5, diameterZ: 2, segments: 14 }, scene), paint(color, 0.25), 0, 0, 0),
      shape(CreateBox('string', { width: 0.05, depth: 0.05, height: 3 }, scene), paint('#fff1d6'), 0, -2.7, 0),
    ])

    const kinds = [island(), balloon('#ffd34d'), balloon('#35c4b5'), island(), balloon('#ff5f7e')]
    this.things = Array.from({ length: 20 }, (_, i) => {
      const side = i % 2 ? 1 : -1
      const mesh = kinds[i % kinds.length].createInstance(`thing ${i}`)
      mesh.rotation.y = i * 1.7
      return { mesh, z: i * LENGTH / 20, x: side * (10 + (i * 7 % 11)), y: -2.5 + (i * 5 % 7) * 0.9, sway: i }
    })

    const planks = paint('#ffffff')
    planks.diffuseTexture = new Texture('/game/materials-planks.webp', scene)
    planks.diffuseTexture.uScale = 10
    this.arches = [0, 1].map((i) => {
      const arch = shape(CreateTorus('arch', { diameter: 14.5, thickness: 0.9, tessellation: 48 }, scene), planks, 0, -1.5, 0)
      arch.rotation.x = Math.PI / 2
      return { mesh: arch, z: 34 + i * LENGTH / 2 }
    })

    const white = new StandardMaterial('wind', scene)
    white.disableLighting = true
    white.emissiveColor = new Color3(1, 0.97, 0.9)
    white.alpha = 0.55
    const streak = CreateBox('streak', { width: 0.05, height: 0.05, depth: 1 }, scene)
    const puff = CreateSphere('puff', { diameter: 1, segments: 8 }, scene)
    for (const one of [streak, puff]) Object.assign(one, { material: white, isVisible: false })
    this.streaks = Array.from({ length: 22 }, (_, i) => ({ mesh: streak.createInstance(`streak ${i}`), z: -Infinity, x: 0, y: 0 }))
    this.puffs = Array.from({ length: 18 }, (_, i) => ({ mesh: puff.createInstance(`puff ${i}`), life: 0, vx: 0, vy: 0 }))
    this.next = 0
    this.owed = 0
  }

  hide() {
    for (const { mesh } of [...this.things, ...this.arches, ...this.streaks, ...this.puffs]) mesh.setEnabled(false)
  }

  blow(x, y, z, amount, force = 1) {
    for (let i = 0; i < amount; i++) {
      const one = this.puffs[this.next++ % this.puffs.length]
      one.life = 1
      one.size = (0.25 + Math.random() * 0.35) * force
      one.vx = (Math.random() - 0.5) * 3 * force
      one.vy = (0.5 + Math.random()) * force
      one.mesh.position.set(x + (Math.random() - 0.5) * 0.9, y, z)
    }
  }

  update(dt, time, ball, speed) {
    // Put back in front whatever has gone by. The position along the road never jumps in view.
    const wrap = (one) => { while (one.z < ball.z - BEHIND) one.z += LENGTH }
    for (const one of this.things) {
      wrap(one)
      one.mesh.position.set(one.x, one.y + Math.sin(time * 1.1 + one.sway) * 0.3, one.z)
    }
    for (const one of this.arches) {
      wrap(one)
      one.mesh.position.z = one.z
    }
    for (const one of this.streaks) {
      one.z -= speed * dt * 1.3
      if (one.z < ball.z - 9) {
        const side = Math.random() < 0.5 ? -1 : 1
        Object.assign(one, { z: ball.z + 20 + Math.random() * 34, x: side * (4 + Math.random() * 7), y: -0.5 + Math.random() * 6 })
      }
      one.mesh.setEnabled(speed > 1)
      one.mesh.position.set(one.x, one.y, one.z)
      one.mesh.scaling.z = speed * 0.16
    }
    this.owed += dt * speed
    if (this.owed > GAP * 4 && ball.y === 0) {
      this.owed = 0
      this.blow(ball.x, -0.75, ball.z - 0.5, 1, 0.8)
    }
    for (const one of this.puffs) {
      one.life -= dt * 2
      one.mesh.setEnabled(one.life > 0)
      one.mesh.position.x += one.vx * dt
      one.mesh.position.y += one.vy * dt
      one.mesh.scaling.setAll(Math.max(0.01, one.life) * (one.size ?? 0.3))
    }
  }
}
