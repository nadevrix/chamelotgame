import assert from 'node:assert/strict'
import { test } from 'node:test'
import { onRequestPost } from '../functions/api/games.js'
import { onRequestGet } from '../functions/u/[id]/[[path]].js'
import { pack, pick } from '../src/pack.js'

const bytes = (text) => new TextEncoder().encode(text)
const shelf = new Map()
const env = { GAMES: { put: async (id, body) => { shelf.set(id, body) }, get: async (id) => shelf.get(id) ?? null } }
const upload = (body) => onRequestPost({ env, request: new Request('https://x.test/api/games', { method: 'POST', body }) })
const visit = (url, ...path) => onRequestGet({ env, request: new Request(`https://x.test${url}`), params: { id: url.split('/')[2], path } })

test('files come out of a pack as they went in', () => {
  const buffer = pack({ 'index.html': bytes('<p>ñ</p>'), 'img/a.png': new Uint8Array([1, 2, 3]) }).buffer
  assert.equal(new TextDecoder().decode(pick(buffer, 'index.html')), '<p>ñ</p>')
  assert.deepEqual([...pick(buffer, 'img/a.png')], [1, 2, 3])
  assert.equal(pick(buffer, 'nothing.js'), null)
  assert.equal(pick(buffer, 'constructor'), null)
})

test('an uploaded game is served, and never with access to the store', async () => {
  const { url } = await (await upload(pack({ 'index.html': bytes('<p>hi</p>'), 'a.js': bytes('1') }))).json()
  assert.match(url, /^\/u\/[0-9a-f]{64}\/$/)
  const page = await visit(url)
  assert.equal(await page.text(), '<p>hi</p>')
  const policy = page.headers.get('Content-Security-Policy')
  assert.match(policy, /^sandbox /)
  assert.doesNotMatch(policy, /allow-same-origin/)
  assert.match(policy, /default-src https:\/\/x\.test\/u\/[0-9a-f]{64}\/ https:\/\/x\.test\/square\.js https:\/\/chamelotgame\.pages\.dev\/square\.js 'unsafe-inline'/)
  assert.equal((await visit(url, 'a.js')).headers.get('Content-Type'), 'text/javascript')
  assert.equal((await visit(url, 'b.js')).status, 404)
})

test('something that is not a game is turned away', async () => {
  assert.equal((await upload(bytes('hello there'))).status, 400)
  assert.equal((await upload(pack({ 'readme.txt': bytes('no game') }))).status, 400)
})
