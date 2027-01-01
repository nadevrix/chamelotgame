// The player's money and account, the doors to sign in, and the window that asks before spending.
import { bank } from './bank.js'
import chain from './chain.json'
import { h } from './dom.js'
import { current, enterAsGuest, enterWithPasskey, enterWithWallet, leave, walletList } from './session.js'
import { say, t } from './text.js'

const FEE = 0.05
export const usd = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })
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
  return h('button.purse', { title: words.testMoney, onclick: () => account() }, h('i.coin', { 'aria-hidden': 'true' }), amount, ' USDC')
}

/** Clothes saved on Stellar win over the ones this browser starts with. */
const bringClothes = () => bank.loadOutfit().catch(console.warn)

/** The doors. Resolves to true once the player is in. */
export function askToEnter(why) {
  const words = t()
  return sheet('doors', (close) => {
    const note = h('p.note', { role: 'status' })
    const own = h('div.wallets')
    const finger = h('button.scale.big', { text: words.finger })
    finger.onclick = async () => { if (await busy(finger, note, words.making, () => enterWithPasskey(true))) close(true) }
    const again = h('button.quiet', { text: words.again })
    again.onclick = async () => { if (await busy(again, note, words.loading, () => enterWithPasskey(false))) { bringClothes(); close(true) } }
    const guest = h('button.quiet', { text: words.guest })
    guest.onclick = async () => { if (await busy(guest, note, words.making, enterAsGuest)) close(true) }
    const wallet = h('button.bark.big', { text: words.wallet })
    wallet.onclick = async () => {
      let found = []
      if (!await busy(wallet, note, words.loading, async () => { found = await walletList() })) return
      note.textContent = ''
      own.replaceChildren(...found.map((w) => h('button.wallet', {
        disabled: !w.isAvailable,
        onclick: async (e) => {
          if (!await busy(e.currentTarget, note, words.askWallet, () => enterWithWallet(w.id))) return
          bringClothes()
          close(true)
        },
      }, h('img', { src: w.icon, alt: '', width: 28, height: 28 }), w.name, w.isAvailable ? '' : h('small', { text: words.notHere }))))
    }
    return [
      h('h2', { text: words.enterTitle }), h('p', { text: why ?? words.enterLead }),
      h('div.pair', {}, finger, h('small', { text: words.fingerLead }), wallet, h('small', { text: words.walletLead })),
      own, note, h('div.others', {}, again, guest, h('button.quiet', { text: words.later, onclick: () => close(false) })),
    ]
  })
}

function account() {
  const words = t()
  const player = current()
  return sheet('account', (close) => {
    const note = h('p.note', { role: 'status' })
    const more = h('button.bark', { text: words.topUp })
    more.onclick = async () => { if (await busy(more, note, words.making, () => bank.topUp())) { note.textContent = words.done; more.disabled = false } }
    const receipts = bank.receipts()
    return [
      h('h2', { text: words.account }),
      h('p', {}, `${words.is[player.kind]} `, h('a', { href: `https://stellar.expert/explorer/testnet/${player.kind === 'passkey' ? 'contract' : 'account'}/${player.address}`, target: '_blank', rel: 'noopener', text: short(player.address) })),
      h('h3', { text: words.bought }),
      receipts.length
        ? h('ul.receipts', {}, ...receipts.map((r) => h('li', {}, `${say(r.item)} · ${r.game} `, h('a', { href: onChain(r.hash), target: '_blank', rel: 'noopener', text: words.proof }))))
        : h('p', { text: words.nothing }),
      note,
      h('div.row', {}, more, h('button.bark', { text: words.signOut, onclick: () => { leave(); close(true) } }), h('button.quiet', { text: words.close, onclick: () => close(true) })),
    ]
  })
}

/** Shows what is for sale and who gets paid. Resolves to true only once the sale is done. */
export async function askToBuy(game, code) {
  if (!current() && !await askToEnter(t().enterToBuy)) return false
  const words = t()
  const item = game.items[code]
  return sheet('till', (close, dialog) => {
    const note = h('p.note', { text: words.buyFree, role: 'status' })
    const pay = h('button.scale', { text: `${words.buyYes} ${usd(item.price)} USDC`, disabled: true })
    // The player may be hammering the jump key when this opens: no button has the focus, and paying needs a fresh press.
    setTimeout(() => { pay.disabled = false }, 700)
    const no = h('button.bark', { text: words.cancel, onclick: () => close(false) })
    const row = h('div.row', {}, pay, no)
    pay.onclick = async () => {
      let hash = null
      no.disabled = true
      const ok = await busy(pay, note, words.buying, async () => {
        if ((await bank.balance() ?? 0) < item.price) await bank.topUp()
        hash = await bank.buy(game, code)
      })
      no.disabled = false
      if (!ok) return
      dialog.oncancel = (e) => { e.preventDefault(); close(true) }
      note.replaceChildren(words.paid, ' ', h('a', { href: onChain(hash), target: '_blank', rel: 'noopener', text: words.proof }))
      row.replaceChildren(h('button.scale', { text: words.goOn, onclick: () => close(true) }))
    }
    return [
      h('small', { text: game.name }), h('h2', { tabIndex: -1, autofocus: true, text: say(item.name) }), h('p', { text: item.once ? words.buyOnce : words.buyAgain }),
      h('dl', {},
        h('dt', { text: words.creator }), h('dd', { text: usd(item.price * (1 - FEE)) }),
        h('dt', { text: words.arcade }), h('dd', { text: usd(item.price * FEE) })),
      note, row,
    ]
  })
}

export const contractLink = `https://stellar.expert/explorer/testnet/contract/${chain.contract}`
