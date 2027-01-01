// For people who make games: what to add, a place to try it, and the door to send it in.
import { strFromU8, unzipSync } from 'fflate'
import { bank } from '../bank.js'
import { h } from '../dom.js'
import { gameFrame } from '../frame.js'
import { CODE, SITE } from '../name.js'
import { pack } from '../pack.js'
import { askToEnter, usd } from '../purse.js'
import { current } from '../session.js'
import { lang } from '../text.js'
import { dressed } from '../wardrobe.js'

const WORDS = {
  en: {
    title: 'Publish your game', lead: 'Upload a game that runs in a browser and receive 95% of everything it sells in your wallet.',
    needs: 'What your game needs',
    list: [['It can be finished for free', 'What you sell only saves the player time.'], ['It shows the player’s clothes', 'Draw them in the style of your game.'], ['It has a preview', 'The wardrobe opens your game to show only the character.'], ['It says what it sells', 'The name and the price of each upgrade are written in your game. You decide them.']],
    sdk: 'The SDK', sdkLead: 'Add this line to your game. It works with any engine and does not install anything.', start: 'The example game already uses it. It is one file, and the quickest way to start.', starter: 'Download the example game', guide: 'Read the SDK',
    add: 'Show the player’s clothes', seven: 'The clothes are seven square pictures, one for each part of the body. Use them as textures or as sprites. When square.fitting is true, show only the character.',
    sells: 'Sell an upgrade', sellsLead: 'Write what you sell and how much it costs. When the player touches it, we show the price and take the payment. Your game receives true if they paid.',
    one: '1. Upload your game', drop: 'Choose your ZIP', dropLead: 'Or drop it here. It needs an index.html inside and can weigh up to 20 MB.',
    checks: ['It is connected to ChamelotGame', 'It shows the clothes', 'It updates when the clothes change'], wait: 'Opening your game…', good: 'Your game works.',
    noIndex: 'There is no index.html in that ZIP.', big: 'That ZIP is bigger than 20 MB.', bad: 'That ZIP could not be opened.',
    two: '2. Check what it sells', found: 'This is what your game sells. To change a price, change it in your game and upload it again.', nothing: 'Your game does not sell anything. You can send it like this, or add upgrades with square.sells().', name: 'Name of the game', once: 'Yours forever', again: 'Lasts one game', get: 'You receive',
    three: '3. Send it for review', review: 'We play it and check that everything works. Once approved, it appears in the store.', send: 'Send my game', first: 'Upload your ZIP first and give the game a name.', signing: 'Registering it on Stellar…', step: (n, of) => `Setting price ${n} of ${of}…`,
    sent: (n) => `Sent. It is game number ${n}, and it will appear in the store once we approve it.`, fail: 'That did not work. Try again.', proof: 'See it on Stellar', enter: 'Connect the wallet that will receive your sales.',
  },
  es: {
    title: 'Publica tu juego', lead: 'Sube un juego que funcione en el navegador y recibe en tu billetera el 95 % de todo lo que venda.',
    needs: 'Qué necesita tu juego',
    list: [['Se puede terminar gratis', 'Lo que vendes solo le ahorra tiempo al jugador.'], ['Muestra la ropa del jugador', 'Dibújala con el estilo de tu juego.'], ['Tiene vista previa', 'El ropero abre tu juego para mostrar solo al personaje.'], ['Dice qué vende', 'El nombre y el precio de cada mejora van escritos en tu juego. Tú los decides.']],
    sdk: 'El SDK', sdkLead: 'Agrega esta línea a tu juego. Funciona con cualquier motor y no instala nada.', start: 'El juego de ejemplo ya lo usa. Es un solo archivo y la forma más rápida de empezar.', starter: 'Descargar el juego de ejemplo', guide: 'Leer el SDK',
    add: 'Mostrar la ropa del jugador', seven: 'La ropa son siete imágenes cuadradas, una por cada parte del cuerpo. Úsalas como texturas o como dibujos. Cuando square.fitting es true, muestra solo al personaje.',
    sells: 'Vender una mejora', sellsLead: 'Escribe qué vendes y cuánto cuesta. Cuando el jugador lo toca, mostramos el precio y cobramos. Tu juego recibe true si pagó.',
    one: '1. Sube tu juego', drop: 'Elige tu ZIP', dropLead: 'O suéltalo aquí. Necesita un index.html adentro y puede pesar hasta 20 MB.',
    checks: ['Está conectado a ChamelotGame', 'Muestra la ropa', 'Se actualiza cuando la ropa cambia'], wait: 'Abriendo tu juego…', good: 'Tu juego funciona.',
    noIndex: 'En ese ZIP no hay un index.html.', big: 'Ese ZIP pasa de 20 MB.', bad: 'No se pudo abrir ese ZIP.',
    two: '2. Revisa lo que vende', found: 'Esto es lo que vende tu juego. Para cambiar un precio, cámbialo en tu juego y súbelo otra vez.', nothing: 'Tu juego no vende nada. Puedes enviarlo así, o agregarle mejoras con square.sells().', name: 'Nombre del juego', once: 'Para siempre', again: 'Dura una partida', get: 'Tú recibes',
    three: '3. Envíalo a revisión', review: 'Lo jugamos y revisamos que todo funcione. Cuando lo aprobamos, aparece en la tienda.', send: 'Enviar mi juego', first: 'Primero sube tu ZIP y ponle nombre al juego.', signing: 'Registrándolo en Stellar…', step: (n, of) => `Poniendo el precio ${n} de ${of}…`,
    sent: (n) => `Enviado. Es el juego número ${n} y aparecerá en la tienda cuando lo aprobemos.`, fail: 'No funcionó. Prueba otra vez.', proof: 'Verlo en Stellar', enter: 'Conecta la billetera que va a recibir tus ventas.',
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
  const code = (text) => h('pre', {}, h('code', { text }))
  const marks = words.checks.map((text) => h('li', { text }))
  const result = h('p.note', { role: 'status' })
  const stage = h('div.stage')
  const trial = h('div.trial', { hidden: true }, stage, h('ul.checks', {}, ...marks))
  const name = h('input', { type: 'text', maxlength: 40, placeholder: words.name, 'aria-label': words.name })
  const file = h('input', { type: 'file', accept: '.zip,application/zip', hidden: true })
  const shop = h('ul.sells')
  const pricing = h('p')
  let items = []
  let open = null
  let passed = null

  function test(url) {
    open?.close()
    passed = null
    marks.forEach((mark) => mark.classList.remove('yes'))
    result.textContent = words.wait
    let drawings = 0
    sell([])
    open = gameFrame({ url, name: 'test', items: {} }, { fitting: true, onSells: sell, onDrawn: async () => {
      drawings++
      marks[0].classList.add('yes')
      marks[1].classList.add('yes')
      if (drawings === 1) return open.frame.contentWindow.postMessage({ square: 1, type: 'skin', skin: await dressed() }, '*') // as the wardrobe would
      marks[2].classList.add('yes')
      result.textContent = words.good
      rest.hidden = false
      passed = new URL(url, location.origin).href
    } })
    open.frame.classList.add('on')
    stage.replaceChildren(open.frame)
    trial.hidden = false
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

  /** Shows what the game said it sells. */
  function sell(list) {
    items = list
    pricing.textContent = items.length ? words.found : words.nothing
    shop.replaceChildren(...items.map((item) => h('li', {},
      h('strong', { text: item.name }), h('small', { text: item.once ? words.once : words.again }),
      h('b', { text: `${usd(item.price)} USDC` }), h('small', { text: `${words.get} ${usd(item.price * 0.95)}` }))))
  }

  const note = h('p.note', { role: 'status' })
  const send = h('button.scale', { type: 'button', text: words.send })
  send.onclick = async () => {
    if (!passed || !name.value.trim()) { note.textContent = words.first; return }
    if (!current() && !await askToEnter(words.enter)) return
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

  // The next steps only make sense once there is a game.
  const rest = h('div.trial', { hidden: true },
    h('h2', { text: words.two }), name, pricing, shop,
    h('h2', { text: words.three }), h('p', { text: words.review }), send, note)
  const drop = h('button.drop', { type: 'button', onclick: () => file.click() }, h('strong', { text: words.drop }), h('small', { text: words.dropLead }))
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over') }
  drop.ondragleave = () => drop.classList.remove('over')
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]) }
  file.onchange = () => take(file.files[0])

  page.append(h('section.create', {},
    h('header.head', {}, h('h1', { text: words.title }), h('p', { text: words.lead })),
    h('div.sheet.sender', {},
      h('h2', { text: words.one }), drop, file,
      trial, result,
      rest),
    h('div.sheet', {},
      h('h2', { text: words.needs }),
      h('ol.rules', {}, ...words.list.map(([title, text]) => h('li', {}, h('strong', { text: `${title}.` }), ' ', text))),
      h('h2', { text: words.sdk }), h('p', { text: words.sdkLead }),
      code(`<script src="${SITE}/square.js"></script>`),
      h('details', {}, h('summary', { text: words.add }), h('p', { text: words.seven }),
        code(`const square = await Square.ready()\n\nsquare.onSkin(() => {\n  hero.body.texture = square.piece('shirt')\n  hero.legs.color = square.color('trousers')\n  hero.hat.visible = square.has('hat')\n})\n\n// head hair shirt trousers shoes hat extra`)),
      h('details', {}, h('summary', { text: words.sells }), h('p', { text: words.sellsLead }),
        code("square.sells({ 'Golden pickaxe': 2, 'Air tank': 0.1 })\n\nsign.text = square.price('Golden pickaxe')\n\npedestal.onTouch = async () => {\n  if (await square.buy('Golden pickaxe'))\n    digTwiceAsFast()\n}")),
      h('p', { text: words.start }),
      h('div.row', {}, h('a.bark', { href: '/starter.zip', download: true, text: words.starter }), h('a', { href: `${CODE}/blob/main/public/square.js`, target: '_blank', rel: 'noopener', text: words.guide })))))
  return () => open?.close()
}
