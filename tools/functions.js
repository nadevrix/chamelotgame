// Runs the Cloudflare functions inside `npm start`, with a shelf in memory instead of Cloudflare's.
import { onRequestPost } from '../functions/api/games.js'
import { onRequestGet } from '../functions/u/[id]/[[path]].js'

const shelf = new Map()
const env = { GAMES: { put: async (id, body) => { shelf.set(id, body) }, get: async (id) => shelf.get(id) ?? null } }

async function answer(req, res, next) {
  const url = new URL(req.url, `http://${req.headers.host}`)
  const game = url.pathname.match(/^\/u\/([^/]+)\/?(.*)$/)
  if (!game && !(url.pathname === '/api/games' && req.method === 'POST')) return next()
  const body = []
  for await (const chunk of req) body.push(chunk)
  const request = new Request(url, { method: req.method, headers: req.headers, ...(req.method === 'POST' ? { body: Buffer.concat(body) } : {}) })
  const response = game
    ? await onRequestGet({ request, env, params: { id: game[1], path: game[2] ? decodeURIComponent(game[2]).split('/') : undefined } })
    : await onRequestPost({ request, env })
  res.writeHead(response.status, Object.fromEntries(response.headers))
  res.end(Buffer.from(await response.arrayBuffer()))
}

export const functions = () => ({ name: 'functions', configureServer(server) { server.middlewares.use(answer) } })
