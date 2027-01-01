// What the player is wearing. Each piece is the id of a texture on the wall, a picture of their own, or nothing.
import { PIECES, PREMIUM, TEXTURES, wall } from './catalog.js'

const KEY = 'outfit'
const SIZE = 128
const FIRST = { head: 'face-sly', hair: 'hair-ringlets', shirt: 'tartan', trousers: 'denim', shoes: 'raincoat', hat: 'leopard' }
const pictures = new Map()
let trial = null // a texture for sale that the player is trying on. It is never kept.
let outfit = read()

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? FIRST
  } catch {
    return {}
  }
}

export const wearing = (piece) => (trial?.piece === piece ? trial.id : outfit[piece]) ?? null

/** Puts on a texture that is for sale, only to see it. Without one, takes it off. */
export function tryOn(texture = null) {
  if (trial?.id === texture?.id) return
  trial = texture
  dispatchEvent(new Event('outfit'))
}
export const trying = () => trial

export function put(changes) {
  if (trial && trial.piece in changes) trial = null
  outfit = { ...outfit, ...changes }
  localStorage.setItem(KEY, JSON.stringify(outfit))
  dispatchEvent(new Event('outfit'))
}

/** The address of the picture on a piece: a file on the wall, or the player's own. */
export function pictureOf(piece) {
  const worn = wearing(piece)
  if (!worn) return window.Square.start(piece)?.toDataURL() ?? null
  return worn.startsWith('data:') ? worn : TEXTURES.find((x) => x.id === worn)?.url ?? null
}

/** A file exactly as it is. What is for sale has to match the contract's copy byte for byte. */
async function asData(url) {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer())
  return `data:image/webp;base64,${btoa(String.fromCharCode(...bytes))}`
}

/** Any picture, cut to a square and made small enough to travel. */
export async function toSquare(url) {
  if (pictures.has(url)) return pictures.get(url)
  const sold = PREMIUM.find((texture) => texture.url === url)
  if (sold) { pictures.set(url, await asData(sold.small)); return pictures.get(url) }
  const image = new Image()
  image.src = url
  await image.decode()
  const side = Math.min(image.naturalWidth, image.naturalHeight)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  canvas.getContext('2d').drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE)
  const small = canvas.toDataURL('image/webp', 0.86)
  pictures.set(url, small)
  return small
}

/** Calls back with the outfit now and after every change. Quick changes never arrive out of order. */
export function followOutfit(callback) {
  let turn = 0
  const tell = async () => {
    const mine = ++turn
    const outfit = await dressed()
    if (mine === turn) callback(outfit)
  }
  addEventListener('outfit', tell)
  return { now: tell, stop: () => { turn = -1; removeEventListener('outfit', tell) } }
}

/** The whole outfit as pictures, ready to hand to a game. */
export async function dressed() {
  const list = await Promise.all(PIECES.map(async (piece) => {
    const worn = wearing(piece)
    return [piece, worn ? await toSquare(worn.startsWith('data:') ? worn : pictureOf(piece)) : null]
  }))
  return Object.fromEntries(list)
}

export function surprise() {
  const any = (list) => list[Math.floor(Math.random() * list.length)].id
  put(Object.fromEntries(PIECES.map((piece) => {
    if (piece === 'extra' && Math.random() < 0.5) return [piece, null]
    return [piece, any(wall(piece).own)]
  })))
}

export const undress = () => put(Object.fromEntries(PIECES.map((piece) => [piece, null])))
