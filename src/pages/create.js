// For people who make games: what to add, a place to try it, and the door to send it in.
import { strFromU8, unzipSync } from 'fflate'
import { bank } from '../bank.js'
import { h } from '../dom.js'
import { gameFrame } from '../frame.js'
import { pack } from '../pack.js'
import { askToEnter } from '../purse.js'
import { current } from '../session.js'
import { lang } from '../text.js'
import { dressed } from '../wardrobe.js'

const WORDS = {
  en: {
    title: 'Publish your game', lead: 'Any game that runs in a browser can be published here, made with any engine.',
    list: [['It can be finished for free', 'What you sell only saves the player time.'], ['It shows the player’s clothes', 'Draw them in the style of your game.'], ['It has a preview', 'When square.fitting is true, show only the character.']],
    add: 'Read the player’s clothes', seven: 'A character is seven square pictures. Use them as textures or as sprites.',
    sells: 'Sell an upgrade', sellsLead: 'Place it in your game with its price. When the player touches it, we ask for confirmation and take the payment. Your game receives true or false.', starter: 'Download the starter game',
    one: '1. Test it', drop: 'Drop your ZIP here, or choose it', dropLead: 'With index.html inside. Up to 20 MB.', link: 'or test the one running on your computer', go: 'Open',
    checks: ['It loads square.js', 'It draws the clothes', 'It updates when the clothes change'], wait: 'Opening…', good: 'Your game is ready to be sent.',
    noIndex: 'There is no index.html in that ZIP.', big: 'That ZIP is bigger than 20 MB.', bad: 'That did not open.',
    two: '2. Set your prices', name: 'Name of the game', item: 'Item', price: 'USDC', once: 'Permanent', more: 'Add another', same: 'Use the same names in square.buy().',
    three: '3. Send it in', send: 'Send my game', first: 'First try your ZIP and give it a name. Only ZIPs can be sent in, so nobody can change a game after its review.', signing: 'Registering it on Stellar…', step: (n, of) => `Setting price ${n} of ${of}…`,
    sent: (n) => `It is game number ${n}. It will show up here as soon as we approve it.`, fail: 'That did not work. Try again.', proof: 'See it on Stellar', enter: 'Connect the wallet that will receive your sales.',
  },
  es: {
    title: 'Publica tu juego', lead: 'Puedes publicar cualquier juego que funcione en un navegador, hecho con cualquier motor.',
    list: [['Se puede terminar gratis', 'Lo que vendes solo le ahorra tiempo al jugador.'], ['Muestra la ropa del jugador', 'Dibújala con el estilo de tu juego.'], ['Tiene vista previa', 'Cuando square.fitting es true, muestra solo al personaje.']],
    add: 'Lee la ropa del jugador', seven: 'Un personaje son siete imágenes cuadradas. Úsalas como texturas o como dibujos.',
    sells: 'Vende una mejora', sellsLead: 'Ponla en tu juego con su precio. Cuando el jugador la toca, le pedimos que confirme y cobramos. Tu juego recibe true o false.', starter: 'Descargar el juego de ejemplo',
    one: '1. Pruébalo', drop: 'Suelta tu ZIP aquí, o elígelo', dropLead: 'Con index.html adentro. Hasta 20 MB.', link: 'o prueba el que corre en tu computadora', go: 'Abrir',
    checks: ['Carga square.js', 'Dibuja la ropa', 'Se actualiza cuando la ropa cambia'], wait: 'Abriendo…', good: 'Tu juego está listo para enviarse.',
    noIndex: 'En ese ZIP no hay un index.html.', big: 'Ese ZIP pasa de 20 MB.', bad: 'No se pudo abrir.',
    two: '2. Define tus precios', name: 'Nombre del juego', item: 'Artículo', price: 'USDC', once: 'Permanente', more: 'Agregar otro', same: 'Usa los mismos nombres en square.buy().',
    three: '3. Envíalo', send: 'Enviar mi juego', first: 'Primero prueba tu ZIP y ponle nombre. Solo se envían ZIP, así nadie cambia un juego después de la revisión.', signing: 'Registrándolo en Stellar…', step: (n, of) => `Poniendo el precio ${n} de ${of}…`,
    sent: (n) => `Es el juego número ${n}. Aparecerá aquí apenas lo aprobemos.`, fail: 'No funcionó. Prueba otra vez.', proof: 'Verlo en Stellar', enter: 'Conecta la billetera que va a recibir tus ventas.',
  },
}
const MAX = 20 * 1024 * 1024

/** Opens a ZIP here in the browser. People often zip the folder itself, so a single outer folder is removed. */
function openZip(bytes) {
  let files = Object.entries(unzipSync(bytes)).filter(([path]) => !path.endsWith('/') && !path.includes('__MACOSX') && !path.endsWith('.DS_Store'))
  const folder = files[0]?.[0].split('/')[0]
  if (files.length && files.every(([path]) => path.startsWith(`${folder}/`))) files = files.map(([path, data]) => [path.slice(folder.length + 1), data])
  const game = Object.fromEntries(files)
  return game['index.html'] ? game : null
}

const titleOf = (html) => new DOMParser().parseFromString(html, 'text/html').title.slice(0, 40)

export function createPage(page) {
  const words = WORDS[lang()]
  const here = location.origin
  const code = (text) => h('pre', {}, h('code', { text }))
  const marks = words.checks.map((text) => h('li', { text }))
  const result = h('p.note', { role: 'status' })
  const stage = h('div.stage')
  const name = h('input', { type: 'text', maxlength: 40, placeholder: words.name, 'aria-label': words.name })
  const address = h('input', { type: 'url', placeholder: 'http://localhost:3000', 'aria-label': words.link })
  const file = h('input', { type: 'file', accept: '.zip,application/zip', hidden: true })
  const shop = h('div.prices')
  let open = null
  let passed = null

  function test(url) {
    open?.close()
    passed = null
    marks.forEach((mark) => mark.classList.remove('yes'))
    result.textContent = words.wait
    let drawings = 0
    open = gameFrame({ url, name: 'test', items: {} }, { fitting: true, onDrawn: async () => {
      drawings++
      marks[0].classList.add('yes')
      marks[1].classList.add('yes')
      if (drawings === 1) return open.frame.contentWindow.postMessage({ square: 1, type: 'skin', skin: await dressed() }, '*') // as the wardrobe would
      marks[2].classList.add('yes')
      result.textContent = words.good
      if (url.startsWith('/u/')) passed = new URL(url, here).href
    } })
    open.frame.classList.add('on')
    stage.replaceChildren(open.frame)
  }

  async function take(zip) {
    if (!zip) return
    if (zip.size > MAX) { result.textContent = words.big; return }
    result.textContent = words.wait
    try {
      const game = openZip(new Uint8Array(await zip.arrayBuffer()))
      if (!game) { result.textContent = words.noIndex; return }
      name.value ||= titleOf(strFromU8(game['index.html']))
      const answer = await fetch('/api/games', { method: 'POST', body: pack(game) })
      if (!answer.ok) throw new Error(`upload: ${answer.status}`)
      test((await answer.json()).url)
    } catch (error) {
      console.warn(error)
      result.textContent = words.bad
    }
  }

  const row = () => h('div.price', {},
    h('input.what', { type: 'text', maxlength: 40, placeholder: words.item, 'aria-label': words.item }),
    h('input.cost', { type: 'number', min: '0.01', step: '0.01', value: '0.30', 'aria-label': words.price }), h('span', { text: words.price }),
    h('label', {}, h('input.once', { type: 'checkbox', checked: true }), words.once))
  shop.append(row())

  const note = h('p.note', { role: 'status' })
  const send = h('button.scale', { type: 'button', text: words.send })
  send.onclick = async () => {
    if (!passed || !name.value.trim()) { note.textContent = words.first; return }
    if (!current() && !await askToEnter(words.enter)) return
    const items = [...shop.children].map((line) => ({ name: line.querySelector('.what').value.trim(), price: Number(line.querySelector('.cost').value), once: line.querySelector('.once').checked })).filter((item) => item.name && item.price > 0)
    send.disabled = true
    note.textContent = words.signing
    try {
      const { game, hash } = await bank.sendGame({ name: name.value.trim(), url: passed, items }, (n, of) => { note.textContent = words.step(n, of) })
      note.replaceChildren(words.sent(game), ' ', h('a', { href: `https://stellar.expert/explorer/testnet/tx/${hash}`, target: '_blank', rel: 'noopener', text: words.proof }))
    } catch (error) {
      console.warn(error)
      note.textContent = words.fail
    }
    send.disabled = false
  }

  const drop = h('button.drop', { type: 'button', onclick: () => file.click() }, h('strong', { text: words.drop }), h('small', { text: words.dropLead }))
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over') }
  drop.ondragleave = () => drop.classList.remove('over')
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]) }
  file.onchange = () => take(file.files[0])

  page.append(h('section.create', {},
    h('header.head', {}, h('h1', { text: words.title }), h('p', { text: words.lead })),
    h('div.sheet.sender', {},
      h('h2', { text: words.one }), drop, file,
      h('form.row', { onsubmit: (e) => { e.preventDefault(); if (/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(address.value)) test(address.value) } }, h('span', { text: words.link }), address, h('button.bark', { text: words.go })),
      stage, h('ul.checks', {}, ...marks), result,
      h('h2', { text: words.two }), name, shop,
      h('div.row', {}, h('button.bark', { type: 'button', text: words.more, onclick: () => shop.children.length < 5 && shop.append(row()) }), h('small', { text: words.same })),
      h('h2', { text: words.three }), send, note),
    h('div.sheet', {},
      h('ol.rules', {}, ...words.list.map(([title, text]) => h('li', {}, h('strong', { text: `${title}.` }), ' ', text))),
      h('h2', { text: words.add }), h('p', { text: words.seven }),
      code(`<script src="${here}/square.js"></script>\n\nconst square = await Square.ready()\n\nsquare.onSkin(() => {\n  hero.body.texture = square.piece('shirt')\n  hero.legs.color = square.color('trousers')\n  hero.hat.visible = square.has('hat')\n})\n\n// head hair shirt trousers shoes hat extra`),
      h('h2', { text: words.sells }), h('p', { text: words.sellsLead }),
      code("sign.text = square.price('Golden pickaxe')\n\npedestal.onTouch = async () => {\n  if (await square.buy('Golden pickaxe'))\n    digTwiceAsFast()\n}"),
      h('a.bark', { href: '/starter.zip', download: true, text: words.starter }))))
  return () => open?.close()
}
