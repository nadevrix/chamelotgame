// Who is playing: the player's own wallet, one made here with a passkey, or a play-money one for trying the site.
// Nobody needs either of them to play; they are only for buying and for keeping clothes.

const KEY = 'player'
let player = JSON.parse(localStorage.getItem(KEY) ?? 'null')

export const current = () => player

function enter(next) {
  player = next
  if (next) localStorage.setItem(KEY, JSON.stringify(next))
  else localStorage.removeItem(KEY)
  dispatchEvent(new Event('player'))
}

export const leave = () => enter(null)

/** Makes a test account in this browser. Its key never leaves it, and it only works on the test network. */
export async function enterAsGuest() {
  const { newKey, setUp, signWith } = await import('./stellar.js')
  const key = newKey()
  await setUp(key.address, signWith(key.secret))
  enter({ kind: 'guest', ...key })
}

/** A new account with a passkey, or the one that a passkey already has. */
export async function enterWithPasskey(isNew) {
  const passkey = await import('./passkey.js')
  enter({ kind: 'passkey', address: await (isNew ? passkey.open() : passkey.comeBack()) })
}

let kit = null
async function wallets() {
  if (kit) return kit
  const [{ StellarWalletsKit }, { VarialModule }, { LobstrModule }, { xBullModule }, { AlbedoModule }] = await Promise.all([
    import('@creit.tech/stellar-wallets-kit/sdk'),
    import('@creit.tech/stellar-wallets-kit/modules/varial'),
    import('@creit.tech/stellar-wallets-kit/modules/lobstr'),
    import('@creit.tech/stellar-wallets-kit/modules/xbull'),
    import('@creit.tech/stellar-wallets-kit/modules/albedo'),
  ])
  StellarWalletsKit.init({ network: 'Test SDF Network ; September 2015', modules: [new VarialModule(), new LobstrModule(), new xBullModule(), new AlbedoModule()] })
  kit = StellarWalletsKit
  return kit
}

export const walletList = async () => (await wallets()).refreshSupportedWallets()

export async function enterWithWallet(id, name) {
  const all = await wallets()
  all.setWallet(id)
  const { address } = await all.fetchAddress()
  enter({ kind: 'wallet', wallet: id, name, address })
}

/** The function that signs for the current player. A wallet asks them; a test account just does it. */
export async function signer() {
  if (player.kind === 'passkey') return null // passkeys sign inside passkey.js
  const { signWith } = await import('./stellar.js')
  if (player.kind === 'guest') return signWith(player.secret)
  const all = await wallets()
  all.setWallet(player.wallet)
  return async (envelope) => (await all.signTransaction(envelope, { networkPassphrase: 'Test SDF Network ; September 2015', address: player.address })).signedTxXdr
}
