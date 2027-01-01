// Dig: how deep can you get on one tank of air? Engine: Phaser.
import * as Phaser from 'phaser'
import { drawDark, drawGrass, drawMiner, drawPedestal, drawSky, drawStall, FRAMES, LAMP, TILE } from './art.js'

const TEXT = {
  en: { title: 'DIG', how: 'Tap a side of the miner, or use the arrows, to dig.', dig: 'DIG', again: 'DIG AGAIN', out: 'Out of air at', gems: 'in gems', best: 'Best', pickaxe: 'STEEL PICKAXE', air: '+20 s OF AIR' },
  es: { title: 'DIG', how: 'Toca un lado del minero, o usa las flechas, para cavar.', dig: 'CAVAR', again: 'OTRA VEZ', out: 'Sin aire a los', gems: 'en gemas', best: 'Récord', pickaxe: 'PICO DE ACERO', air: '+20 s DE AIRE' },
}
const AIR = 40
const TANK = 20
const HARD = { dirt: 1, clay: 2, rock: 4, deep: 2, emerald: 2, gold: 2, diamond: 3, bubble: 1, open: 0 }
const WORTH = { emerald: 1, gold: 2, diamond: 5 }
const SIDES = { left: [-1, 0], right: [1, 0], down: [0, 1] }
const WALL = 6 // columns of solid rock on each side
const STALL_EVERY = 40 // metres between galleries; the first one is halfway there

const square = await Square.ready()
const text = TEXT[square.lang]
const $ = (id) => document.getElementById(id)
const pick = (list) => list[Math.floor(Math.random() * list.length)]

class Mine extends Phaser.Scene {
  preload() {
    this.load.spritesheet('tiles', '/game/dig-tiles.webp', { frameWidth: TILE })
    this.load.image('pickaxe', '/game/dig-pickaxe.webp')
    this.load.image('air', '/game/dig-air.webp')
  }

  create() {
    const drawn = { sky: drawSky(), grass: drawGrass(), pedestal: drawPedestal(), stall: drawStall(), dark: drawDark() }
    for (const [name, canvas] of Object.entries(drawn)) this.textures.addCanvas(name, canvas)
    this.textures.get('dark').setFilter(Phaser.Textures.FilterMode.LINEAR)
    let outfits = 0
    square.onSkin(() => {
      const last = this.outfit
      this.outfit = `miner ${++outfits}`
      this.textures.addCanvas(this.outfit, drawMiner(square))
      this.body?.setTexture(this.outfit)
      if (last) this.textures.remove(last)
    })
    if (square.fitting) return this.fit()

    this.cameras.main.setBackgroundColor('#1a0e0a')
    this.best = 0
    this.world = this.add.container()
    this.dark = this.add.image(0, 0, 'dark').setDepth(5)
    this.keys = this.input.keyboard.createCursorKeys()
    this.input.on('pointerdown', (p) => this.tap(p))
    this.scale.on('resize', () => this.layout())
    this.reset()
    this.show(text.title, text.how, text.dig)
  }

  /** The fitting room: only the miner, swinging in front of the soil. */
  fit() {
    const wall = this.add.tileSprite(0, 0, 10, 10, 'tiles', FRAMES.dirt).setOrigin(0).setTint(0x8a7468)
    const miner = this.addMiner()
    const place = () => {
      const { width, height } = this.scale
      const size = Math.min(width, height) / 78
      wall.setSize(width, height).setTileScale(size / 1.4)
      miner.setPosition(width / 2, height / 2).setScale(size / 1.3)
    }
    place()
    this.scale.on('resize', place)
    this.time.addEvent({ delay: 620, loop: true, callback: () => this.swing() })
  }

  addMiner() {
    this.body = this.add.image(0, TILE / 2, this.outfit).setOrigin(0.5, 1).setScale(1.3)
    this.pickaxe = this.add.image(15, 20, 'pickaxe').setOrigin(0.3, 0.92).setAngle(-12)
    this.miner = this.add.container(0, 0, [this.body, this.pickaxe])
    return this.miner
  }

  swing() {
    this.tweens.add({ targets: this.pickaxe, angle: { from: -48, to: 62 }, duration: 75, yoyo: true, onComplete: () => this.pickaxe.setAngle(-12) })
  }

  // ---- The ground ----

  reset() {
    this.tweens.killAll()
    this.world.removeAll(true)
    this.columns = this.scale.width > this.scale.height ? 11 : 7
    const middle = Math.floor(this.columns / 2)
    const wide = (this.columns + WALL * 2) * TILE
    const sky = this.add.image(-WALL * TILE, 6, 'sky').setOrigin(0, 1)
    this.world.add(sky.setScale(wide / sky.width))
    this.world.add(this.add.rectangle(-WALL * TILE, 7 - sky.displayHeight, wide, 2000, 0x2f7f9e).setOrigin(0, 1))
    this.rows = []
    this.offers = []
    this.spot = { x: middle, y: -1 } // on the grass, above the first row
    this.air = AIR
    this.worth = 0
    this.busy = false
    this.asking = false
    for (let y = 0; y < 16; y++) this.addRow()
    for (let x = -WALL; x < this.columns + WALL; x++) this.world.add(this.add.image(x * TILE, -7, 'grass').setOrigin(0))
    // The whole game is free. The pickaxe and the tanks only save time.
    if (!square.owned('pickaxe')) this.addOffer('pickaxe', middle + 2, -1, 'pedestal', 1.75)
    this.world.add(this.addMiner())
    this.holdPickaxe()
    this.layout()
  }

  kindAt(y) {
    if (y === 0) return 'dirt'
    const rock = Math.min(0.32, 0.02 + y * 0.004)
    const luck = Math.random()
    if (luck < rock) return 'rock'
    if (luck < rock + 0.04) return 'bubble'
    if (luck < rock + 0.12) return pick(y < 12 ? ['emerald'] : y < 35 ? ['emerald', 'emerald', 'gold'] : ['emerald', 'gold', 'gold', 'diamond'])
    if (luck < rock + 0.34) return 'clay'
    return Math.random() < (y - 25) / 30 ? 'deep' : 'dirt'
  }

  addRow() {
    const y = this.rows.length
    const gallery = (y + 1) % STALL_EVERY === STALL_EVERY / 2
    const shelf = this.add.container(0, y * TILE)
    const cells = []
    const put = (x, kind, tint) => {
      const tile = this.add.image((x + 0.5) * TILE, TILE / 2, 'tiles', FRAMES[kind])
      shelf.add(tile.setFlipX(Math.random() < 0.5).setTint(tint))
      return tile
    }
    for (let x = -WALL; x < this.columns + WALL; x++) {
      if (x < 0 || x >= this.columns) { put(x, 'rock', 0x6a6070); continue }
      const kind = gallery ? 'open' : this.kindAt(y)
      put(x, y > 40 ? 'deep' : 'dirt', gallery ? 0x7a6050 : 0x5a463e)
      cells.push({ kind, left: HARD[kind], tile: gallery ? null : put(x, kind, kind === 'clay' ? 0xd8a890 : 0xffffff) })
    }
    this.rows.push({ cells, shelf })
    this.world.add(shelf)
    if (gallery) this.addOffer('air', pick([1, this.columns - 2]), y, 'stall', 1.5)
    if (this.miner) this.world.bringToTop(this.miner)
  }

  // ---- Things for sale, standing in the world with their price on ----

  addOffer(code, x, y, stand, scale) {
    const thing = (code === 'air' ? this.add.image(17, -24, code) : this.add.image(0, -50, code)).setScale(code === 'air' ? 0.85 : 1.25)
    const sign = (at, words, size, color, back) => this.add.text(0, at, words, { fontFamily: 'Courier New, monospace', fontStyle: 'bold', fontSize: size, color, backgroundColor: back, padding: { x: 5, y: 2 } }).setOrigin(0.5).setResolution(3)
    const box = this.add.container((x + 0.5) * TILE, (y + 1) * TILE, [
      this.add.image(0, 2, stand).setOrigin(0.5, 1).setScale(scale), thing,
      sign(-94, text[code], 11, '#ffe6c2', '#1a0e0a'), sign(-78, square.price(code), 13, '#2a1408', '#ffc24a'),
    ])
    this.world.add(box)
    this.tweens.add({ targets: thing, y: thing.y - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    this.offers.push({ code, x, y, box, refused: false })
  }

  /** The game waits while the arcade asks. After a "no" it stays quiet until the miner walks off. */
  async ask(offer) {
    if (this.asking) return
    this.asking = true
    const bought = await square.buy(offer.code)
    this.asking = false
    this.input.keyboard.resetKeys()
    offer.refused = true
    if (!bought) return
    if (offer.code === 'air') {
      this.air += TANK
      this.pop(`+${TANK} s`, '#9ff3df')
    } else {
      this.offers = this.offers.filter((other) => other !== offer)
      offer.box.destroy()
      this.holdPickaxe()
      this.swing()
      this.pop(text.pickaxe, '#ffc24a')
    }
  }

  holdPickaxe() {
    if (square.owned('pickaxe')) this.pickaxe.clearTint()
    else this.pickaxe.setTint(0x9a7a5c)
  }

  // ---- Playing ----

  layout() {
    const { width, height } = this.scale
    this.zoom = Math.min(width / this.columns, height / 6.5) / TILE
    this.world.setScale(this.zoom)
    this.world.x = (width - this.columns * TILE * this.zoom) / 2
    this.world.y = this.lift()
    this.miner.setPosition((this.spot.x + 0.5) * TILE, (this.spot.y + 0.5) * TILE)
    this.dark.setScale(TILE * this.zoom * 4.8 / LAMP)
    this.light()
  }

  lift() {
    const line = this.spot.y < 0 ? 0.72 : Math.max(0.4, 0.72 - this.spot.y * 0.05)
    return this.scale.height * line - this.spot.y * TILE * this.zoom
  }

  light() {
    const depth = Math.max(0, this.spot.y)
    this.dark.setPosition(this.world.x + this.miner.x * this.zoom, this.world.y + this.miner.y * this.zoom)
    this.dark.setAlpha(Math.min(0.86, depth * 0.035))
  }

  tap(p) {
    const x = (p.x - this.world.x) / this.zoom
    const y = (p.y - this.world.y) / this.zoom
    const touched = this.offers.find((offer) => Math.abs(offer.box.x - x) < TILE * 0.8 && y < offer.box.y && y > offer.box.y - TILE * 1.7)
    if (touched) return this.ask(touched)
    const dx = x - this.miner.x
    const dy = y - this.miner.y
    this.dig(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : 'down')
  }

  dig(side) {
    if (this.busy || this.asking || !this.playing) return
    const [dx, dy] = SIDES[side]
    const x = this.spot.x + dx
    const y = this.spot.y + dy
    if (x < 0 || x >= this.columns) return
    if (dx) this.miner.setScale(dx, 1)
    const offer = dx && this.offers.find((o) => o.x === x && o.y === y && !o.refused)
    if (offer) return this.ask(offer)

    const cell = this.rows[y]?.cells[x]
    this.busy = true
    if (cell?.left > 0) {
      this.swing()
      cell.left -= square.owned('pickaxe') ? 2 : 1
      this.burst(cell.kind, x, y, cell.left > 0 ? 3 : 9)
      if (cell.left > 0) {
        this.cameras.main.shake(60, 0.003)
        this.tweens.add({ targets: cell.tile, scale: 0.9, duration: 50, yoyo: true })
        this.tweens.add({ targets: this.miner, x: this.miner.x + dx * 10, y: this.miner.y + dy * 10, duration: 60, yoyo: true, onComplete: () => { this.busy = false } })
        return
      }
      this.cameras.main.shake(70, 0.005)
      cell.tile.destroy()
      this.collect(cell.kind)
    }
    this.walkTo(x, y)
  }

  walkTo(x, y) {
    this.spot = { x, y }
    for (const offer of this.offers) if (Math.abs(offer.x - x) + Math.abs(offer.y - y) > 1) offer.refused = false
    while (this.rows.length < y + 12) this.addRow()
    this.rows[y - 9]?.shelf.destroy() // long gone above the screen
    this.tweens.add({ targets: this.miner, x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, duration: 90, onComplete: () => { this.busy = false } })
    this.tweens.add({ targets: this.world, y: this.lift(), duration: 170 })
  }

  collect(kind) {
    if (kind === 'bubble') {
      this.air = Math.max(this.air, Math.min(AIR, this.air + 8))
      this.pop('+8 s', '#9ff3df')
    } else if (WORTH[kind]) {
      this.worth += WORTH[kind]
      this.pop(`+${WORTH[kind]}`, '#ffe29a')
    }
  }

  burst(kind, x, y, many) {
    for (let i = 0; i < many; i++) {
      const bit = this.add.image((x + 0.5) * TILE, (y + 0.5) * TILE, 'tiles', FRAMES[kind]).setScale(0.1 + Math.random() * 0.12)
      this.world.add(bit)
      this.tweens.add({ targets: bit, x: bit.x + Phaser.Math.Between(-62, 62), duration: 420, onComplete: () => bit.destroy() })
      this.tweens.add({ targets: bit, y: { from: bit.y, to: bit.y + Phaser.Math.Between(10, 60) }, angle: Phaser.Math.Between(-200, 200), duration: 420, ease: 'Back.in' })
    }
  }

  pop(words, color) {
    const label = this.add.text(this.miner.x, this.miner.y - 34, words, { fontFamily: 'Courier New, monospace', fontStyle: 'bold', fontSize: 20, color, stroke: '#1a0e0a', strokeThickness: 5 }).setOrigin(0.5).setResolution(3)
    this.world.add(label)
    this.tweens.add({ targets: label, y: label.y - 46, alpha: { from: 1, to: 0 }, duration: 800, ease: 'Cubic.in', onComplete: () => label.destroy() })
  }

  update(_, ms) {
    if (!this.world) return
    this.light()
    if (!this.playing || this.asking) return
    for (const side of Object.keys(SIDES)) if (this.keys[side].isDown) this.dig(side)
    if (this.spot.y >= 0) this.air -= ms / 1000 // the air outside is free
    this.report()
    if (this.air <= 0) {
      this.playing = false
      const depth = this.spot.y + 1
      this.best = Math.max(this.best, depth)
      this.show(`${depth} m`, `${text.out} ${depth} m, ${this.worth} ${text.gems}. ${text.best}: ${this.best} m.`, text.again)
    }
  }

  report() {
    $('hud').hidden = false
    $('air').className = this.air < 10 ? 'low' : ''
    $('air').firstChild.style.width = `${Math.min(1, Math.max(0, this.air / AIR)) * 100}%`
    $('depth').textContent = `${this.spot.y + 1} m`
    $('gems').textContent = this.worth
  }

  show(title, line, label) {
    const make = (tag, words) => Object.assign(document.createElement(tag), { textContent: words })
    const go = make('button', label)
    go.onclick = () => {
      if (this.air <= 0) this.reset()
      this.playing = true
      $('panel').hidden = true
    }
    $('panel').replaceChildren(make('h1', title), make('p', line), go)
    $('panel').hidden = false
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  pixelArt: true,
  banner: false,
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene: Mine,
})
