// The player's money and account, the doors to sign in, and the window that asks before spending.
import { bank } from './bank.js'
import chain from './chain.json'
import { h } from './dom.js'
import { current, enterAsGuest, enterWithPasskey, enterWithWallet, leave, walletList } from './session.js'
import { say, t } from './text.js'

const FEE = 0.05
export const usd = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })
// Freighter changed its name in 2026. Most people still look for the old one.
const NAMES = { Varial: 'Freighter (Varial)', Freighter: 'Freighter (Varial)' }
const short = (address) => `${address.slice(0, 4)}…${address.slice(-4)}`
const onChain = (hash) => `https://stellar.expert/explorer/testnet/tx/${hash}`

/** Opens a window and closes it again. `build` gets a function that closes it with an answer. */
function sheet(kind, build) {
  return new Promise((done) => {
    let answer = false
    const dialog = h(`dialog.sheet.${kind}`)
    dialog.append(...build((value) => { answer = value; dialog.close() }, dialog))
    dialog.onclose = () => { dialog.remove(); done(answer) }
    document.body.append(dialog)
    dialog.showModal()
  })
}

/** Runs something slow behind a button, and says so if it fails. */
async function busy(button, note, wait, job) {
  const words = t()
  button.disabled = true
  note.textContent = wait
  try {
    await job()
    return true
  } catch (error) {
    console.warn(error)
    note.textContent = words.broken
    button.disabled = false
    return false
  }
}

/** The button at the top: connect a wallet, or see the one that is connected. */
export function purse() {
  const words = t()
  const player = current()
  if (!player) return h('button.enter.scale', { text: words.enter, onclick: () => askToEnter() })
  const amount = h('b', { text: '…' })
  const draw = async () => {
    const money = await bank.balance().catch(() => undefined)
    amount.textContent = money === undefined ? '–' : usd(money ?? 0)
  }
  draw()
  return h('button.purse', { title: words.account, onclick: () => account() },
    h('i.coin', { 'aria-hidden': 'true' }), h('span', {}, amount, ' USDC'), h('small', { text: short(player.address) }))
}

/** Clothes saved on Stellar win over the ones this browser starts with. */
const bringClothes = () => bank.loadOutfit().catch(console.warn)

/** Connect a wallet, or make one. Resolves to true once the player is in. */
export function askToEnter(why) {
  const words = t()
  return sheet('doors', (close) => {
    const note = h('p.note', { role: 'status' })
    const own = h('div.wallets', {}, h('p.note', { text: words.loading }))
    walletList().then((found) => own.replaceChildren(...found.map((w) => {
      const name = NAMES[w.name] ?? w.name
      const face = [h('img', { src: w.icon, alt: '', width: 34, height: 34 }), h('strong', { text: name })]
      if (!w.isAvailable) return h('a.wallet.missing', { href: w.url, target: '_blank', rel: 'noopener' }, ...face, h('small', { text: words.install }))
      return h('button.wallet', {
        onclick: async (e) => {
          if (!await busy(e.currentTarget, note, words.askWallet, () => enterWithWallet(w.id, name))) return
          bringClothes()
          close(true)
        },
      }, ...face, h('small', { text: words.connect }))
    }))).catch(() => own.replaceChildren(h('p.note', { text: words.noWallets })))

    const make = (title, lead, enter) => {
      const row = h('button.wallet.make', {}, h('span', {}, h('strong', { text: title }), h('small', { text: lead })))
      row.onclick = async () => { if (await busy(row, note, words.making, enter)) close(true) }
      return row
    }
    const again = h('button.quiet', { text: words.again })
    again.onclick = async () => { if (await busy(again, note, words.loading, () => enterWithPasskey(false))) { bringClothes(); close(true) } }
    return [
      h('h2', { tabIndex: -1, autofocus: true, text: words.enterTitle }), h('p', { text: why ?? words.enterLead }), own,
      h('h3', { text: words.noWallet }),
      h('div.wallets', {}, make(words.finger, words.fingerLead, () => enterWithPasskey(true)), make(words.guest, words.guestLead, enterAsGuest)),
      note, h('div.others', {}, again, h('button.quiet', { text: words.later, onclick: () => close(false) })),
    ]
  })
}

function account() {
  const words = t()
  const player = current()
  return sheet('account', (close) => {
    const note = h('p.note', { role: 'status' })
    const more = h('button.bark', { text: words.topUp })
    more.onclick = async () => { if (await busy(more, note, player.kind === 'wallet' ? words.askWallet : words.adding, () => bank.topUp())) { note.textContent = words.done; more.disabled = false; drawMoney() } }
    const money = h('b', { text: '…' })
    const drawMoney = () => bank.balance().then((n) => { money.textContent = `${usd(n ?? 0)} USDC` }, () => { money.textContent = '–' })
    drawMoney()
    const copy = h('button.quiet', { text: words.copy, onclick: async () => { await navigator.clipboard.writeText(player.address); copy.textContent = words.copied } })
    const receipts = bank.receipts()
    return [
      h('h2', { text: words.account }),
      h('dl', {},
        h('dt', { text: words.kind }), h('dd', { text: player.name ?? words.is[player.kind] }),
        h('dt', { text: words.address }), h('dd', {}, h('a', { href: `https://stellar.expert/explorer/testnet/${player.kind === 'passkey' ? 'contract' : 'account'}/${player.address}`, target: '_blank', rel: 'noopener', title: player.address, text: short(player.address) }), copy),
        h('dt', { text: words.balance }), h('dd', {}, money)),
      h('h3', { text: words.bought }),
      receipts.length
        ? h('ul.receipts', {}, ...receipts.map((r) => h('li', {}, `${say(r.item)} · ${r.game} `, h('a', { href: onChain(r.hash), target: '_blank', rel: 'noopener', text: words.proof }))))
        : h('p', { text: words.nothing }),
      note,
      h('div.row', {}, more, h('button.bark', { text: words.signOut, onclick: () => { leave(); close(true) } }), h('button.quiet', { text: words.close, onclick: () => close(true) })),
    ]
  })
}

/** Shows an upgrade of a game and who gets paid. Resolves to true only once the sale is done. */
export const askToBuy = (game, code) => till({
  game: game.name, item: game.items[code], why: t().enterToBuy, promise: t().buyFree,
  toCreator: 1 - FEE, buy: () => bank.buy(game, code),
})

/** The same for a texture of ours, which pays only the arcade. */
export const askToBuyTexture = (texture) => till({
  game: t().pieces[texture.piece], item: { ...texture, once: true }, why: t().enterForTexture, promise: t().everyGame,
  toCreator: 0, buy: () => bank.buyTexture(texture),
})

async function till({ game, item, why, promise, toCreator, buy }) {
  if (!current() && !await askToEnter(why)) return false
  const words = t()
  return sheet('till', (close, dialog) => {
    const note = h('p.note', { text: promise, role: 'status' })
    const pay = h('button.scale', { text: `${words.buyYes} ${usd(item.price)} USDC`, disabled: true })
    // The player may be hammering the jump key when this opens: no button has the focus, and paying needs a fresh press.
    setTimeout(() => { pay.disabled = false }, 700)
    const no = h('button.bark', { text: words.cancel, onclick: () => close(false) })
    const row = h('div.row', {}, pay, no)
    pay.onclick = async () => {
      let hash = null
      no.disabled = true
      const ok = await busy(pay, note, current().kind === 'wallet' ? words.askWallet : words.buying, async () => {
        if ((await bank.balance() ?? 0) < item.price) await bank.topUp()
        hash = await buy()
      })
      no.disabled = false
      if (!ok) return
      dialog.oncancel = (e) => { e.preventDefault(); close(true) }
      note.replaceChildren(words.paid, ' ', h('a', { href: onChain(hash), target: '_blank', rel: 'noopener', text: words.proof }))
      row.replaceChildren(h('button.scale', { text: words.goOn, onclick: () => close(true) }))
    }
    const line = (name, amount) => [h('dt', { text: name }), h('dd', { text: amount })]
    return [
      item.url ? h('i.cut', { style: `background-image:url("${item.url}")` }) : '',
      h('small', { text: game }), h('h2', { tabIndex: -1, autofocus: true, text: say(item.name) }), h('p', { text: item.once ? words.buyOnce : words.buyAgain }),
      h('dl', {},
        ...line(words.from, short(current().address)),
        ...(toCreator ? line(words.creator, usd(item.price * toCreator)) : []),
        ...line(words.arcade, usd(item.price * (1 - toCreator)))),
      note, row,
    ]
  })
}

export const contractLink = `https://stellar.expert/explorer/testnet/contract/${chain.contract}`
