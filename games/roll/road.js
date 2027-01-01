// A road five tiles wide with holes in it. One winding path through it is always whole.
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { Mesh } from '@babylonjs/core/Meshes/mesh'

export const LANE = 2.1
export const ROW = 2.6
export const TOP = -0.95 // the tiles sit just under the ball
const LANES = 5
const SEEN = 34 // an even number, so the two colours stay a chequerboard
const THICK = 0.6
const KIT_EVERY = 90
const KIT_ROW = 12

/** A tile with its edges cut, so they catch the light. */
export function bevelled(scene) {
  const [w, d, h, b] = [LANE * 0.485, ROW * 0.485, THICK / 2, 0.16]
  const data = new VertexData()
  Object.assign(data, { positions: [], normals: [], uvs: [], indices: [] })
  const face = (corners, normal) => {
    const at = data.positions.length / 3
    for (const [x, y, z] of corners) {
      data.positions.push(x, y, z)
      data.normals.push(...normal)
      data.uvs.push(x / w / 2 + 0.5, z / d / 2 + 0.5)
    }
    data.indices.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  const around = (x, y, z) => [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]]
  const inner = around(w - b, h, d - b)
  const outer = around(w, h - b, d)
  const under = around(w, -h, d)
  face(inner, [0, 1, 0])
  for (const [i, [x, z]] of [[0, -1], [1, 0], [0, 1], [-1, 0]].entries()) {
    const j = (i + 1) % 4
    face([inner[i], inner[j], outer[j], outer[i]], [x * 0.7, 0.7, z * 0.7])
    face([outer[i], outer[j], under[j], under[i]], [x, 0, z])
  }
  const tile = new Mesh('tile', scene)
  data.applyToMesh(tile)
  tile.isVisible = false
  return tile
}

export class Road {
  /** `tiles` are the two kinds of tile the road is laid with. */
  constructor(tiles) {
    this.rows = Array.from({ length: SEEN }, (_, i) => Array.from({ length: LANES }, (_, lane) => tiles[(i + lane) % 2].createInstance(`tile ${i} ${lane}`)))
    this.reset(0)
  }

  reset(ahead) {
    this.plan = []
    this.kits = [] // where the patch kits are
    this.safe = 2
    this.ahead = ahead
  }

  hide() {
    this.rows.flat().forEach((tile) => tile.setEnabled(false))
  }

  /** Which lanes are whole in row `n`. Rows are decided in order, so the path never breaks. */
  row(n) {
    while (this.plan.length <= n) this.plan.push(this.lay(this.plan.length))
    return this.plan[n]
  }

  lay(at) {
    if (at < 7) return [1, 1, 1, 1, 1]
    const before = this.safe
    if (at % 3 === 0) this.safe = Math.max(0, Math.min(LANES - 1, this.safe + Math.floor(Math.random() * 3) - 1))
    const holes = Math.min(0.72, 0.18 + (at * ROW + this.ahead) * 0.0009)
    const row = Array.from({ length: LANES }, (_, lane) => (lane === this.safe || lane === before || Math.random() > holes ? 1 : 0))
    // A patch kit waits in the outer lane furthest from the safe path, so nobody has to touch it.
    const step = at % KIT_EVERY - KIT_ROW
    if (step === -1) this.kits.push({ z: (at + 1) * ROW, x: (this.safe < 2 ? 2 : -2) * LANE })
    if (Math.abs(step) <= 1) row[this.kits.at(-1).x > 0 ? LANES - 1 : 0] = 1
    return row
  }

  solid(x, z) {
    const lane = Math.round(x / LANE) + 2
    const n = Math.round(z / ROW)
    return n < 0 || (lane >= 0 && lane < LANES && !!this.row(n)[lane])
  }

  update(z) {
    const first = Math.max(0, Math.floor(z / ROW) - 4)
    for (let i = 0; i < SEEN; i++) {
      const n = first + i
      const row = this.row(n)
      const far = Math.max(0, i - SEEN + 7)
      this.rows[n % SEEN].forEach((tile, lane) => {
        tile.setEnabled(!!row[lane])
        tile.position.set((lane - 2) * LANE, TOP - THICK / 2 - far * far * 0.3, n * ROW)
      })
    }
  }
}
