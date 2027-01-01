// Serves one file of an uploaded game.
import { pick } from '../../../src/pack.js'

const TYPES = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml',
  mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', txt: 'text/plain',
}

export async function onRequestGet({ request, params, env }) {
  const path = [params.path ?? []].flat().join('/') || 'index.html'
  if (!params.path?.length && !new URL(request.url).pathname.endsWith('/')) return Response.redirect(`${request.url}/`, 301)
  const game = await env.GAMES.get(params.id, { type: 'arrayBuffer', cacheTtl: 3600 })
  const file = game && pick(game, path)
  if (!file) return new Response('Not here', { status: 404 })
  return new Response(file, {
    headers: {
      'Content-Type': TYPES[path.split('.').pop().toLowerCase()] ?? 'application/octet-stream',
      // Someone else's code: even opened on its own, it gets no access to this site's storage or wallets.
      'Content-Security-Policy': 'sandbox allow-scripts allow-pointer-lock',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400',
    },
  })
}
