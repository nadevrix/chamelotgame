// A game travels and is stored as one file: a small index, then every file one after another.
// The website packs, the server only slices. Used by both.
const text = new TextEncoder()

export function pack(files) {
  const index = {}
  let at = 0
  for (const [path, bytes] of Object.entries(files)) {
    index[path] = [at, bytes.length]
    at += bytes.length
  }
  const head = text.encode(JSON.stringify(index))
  const all = new Uint8Array(4 + head.length + at)
  new DataView(all.buffer).setUint32(0, head.length)
  all.set(head, 4)
  for (const [path, bytes] of Object.entries(files)) all.set(bytes, 4 + head.length + index[path][0])
  return all
}

export function readIndex(buffer) {
  const size = new DataView(buffer).getUint32(0)
  if (size > buffer.byteLength - 4) throw new Error('not a packed game')
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)))
  return { index, start: 4 + size }
}

/** One file out of the pack, or null. */
export function pick(buffer, path) {
  const { index, start } = readIndex(buffer)
  if (!Object.hasOwn(index, path)) return null
  const [at, length] = index[path]
  return new Uint8Array(buffer, start + at, length)
}
