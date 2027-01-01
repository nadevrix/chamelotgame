// Receives a packed game and keeps it. Its address comes from its content, so the same game is stored once.
import { pick } from '../../src/pack.js'

const MAX = 20 * 1024 * 1024

export async function onRequestPost({ request, env }) {
  if (Number(request.headers.get('content-length')) > MAX) return Response.json({ error: 'too big' }, { status: 413 })
  const body = await request.arrayBuffer()
  if (body.byteLength > MAX) return Response.json({ error: 'too big' }, { status: 413 })
  try {
    if (!pick(body, 'index.html')) throw new Error('no index.html')
  } catch {
    return Response.json({ error: 'not a game' }, { status: 400 })
  }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', body))
  const id = [...hash.slice(0, 10)].map((b) => b.toString(16).padStart(2, '0')).join('')
  await env.GAMES.put(id, body)
  return Response.json({ url: `/u/${id}/` })
}
