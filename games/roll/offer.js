// Something for sale, floating over the road with its price. Roll into it or tap it to ask.
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder'
import { TOP } from './road.js'

const FINGER = 80 // how close a tap must be, in pixels

export class Offer {
  constructor(scene, square, code, name, size) {
    this.scene = scene
    this.code = code
    const texture = new DynamicTexture(code, { width: 640, height: 900 }, scene, true)
    texture.hasAlpha = true
    const face = new StandardMaterial(code, scene)
    Object.assign(face, { diffuseTexture: texture, emissiveTexture: texture, useAlphaFromDiffuseTexture: true, disableLighting: true, backFaceCulling: false, fogEnabled: false })
    this.card = CreatePlane(code, { width: size, height: size * 900 / 640 }, scene)
    this.card.material = face
    this.card.billboardMode = Mesh.BILLBOARDMODE_ALL
    this.size = size

    const light = new StandardMaterial(`${code} light`, scene)
    Object.assign(light, { disableLighting: true, emissiveColor: Color3.FromHexString('#35e0d0'), alpha: 0.75 })
    this.pad = CreateCylinder('pad', { diameter: 1.7, height: 0.08, tessellation: 32 }, scene)
    this.pad.material = light

    const draw = (picture) => {
      const g = texture.getContext()
      g.clearRect(0, 0, 640, 900)
      g.textAlign = 'center'
      g.lineJoin = 'round'
      g.font = '900 64px Verdana, system-ui, sans-serif'
      g.lineWidth = 18
      g.strokeStyle = '#8e2b3c'
      g.strokeText(name, 320, 80, 610)
      g.fillStyle = '#fff6e0'
      g.fillText(name, 320, 80, 610)
      g.fillStyle = '#8e2b3c'
      g.beginPath()
      g.roundRect(70, 110, 500, 128, 64)
      g.fill()
      g.fillStyle = '#ffd34d'
      g.beginPath()
      g.roundRect(82, 120, 476, 104, 52)
      g.fill()
      g.fillStyle = '#5a1526'
      g.fillText(square.price(code), 320, 195, 430)
      if (picture) g.drawImage(picture, 20, 262, 600, 600)
      texture.update()
    }
    draw()
    const picture = Object.assign(new Image(), { crossOrigin: 'anonymous', src: `/game/item-${code}.webp` })
    picture.onload = () => draw(picture)
  }

  /** Puts it on the road, or takes it away with `null`. */
  place(at, time) {
    for (const mesh of [this.card, this.pad]) mesh.setEnabled(!!at)
    if (!at) return
    this.card.position.set(at.x, TOP + this.size * 0.78 + Math.sin(time * 2.4) * 0.12, at.z)
    this.pad.position.set(at.x, TOP + 0.05, at.z)
  }

  touches(ball) {
    return this.pad.isEnabled() && ball.y === 0 && Math.abs(ball.x - this.pad.position.x) < 1.1 && Math.abs(ball.z - this.pad.position.z) < 1.1
  }

  /** Whether a tap at these pixels lands on it. */
  under(px, py) {
    if (!this.pad.isEnabled()) return false
    const spot = Vector3.Project(this.card.position, Matrix.Identity(), this.scene.getTransformMatrix(), this.scene.activeCamera.viewport.toGlobal(innerWidth, innerHeight))
    return spot.z < 1 && Math.hypot(spot.x - px, spot.y - py) < FINGER
  }
}
