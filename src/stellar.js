// Talking to the Stellar test network: paying, reading the contract, and setting up a player's account.
// Nothing here runs until the player needs it, so the games open without waiting for it.
import {
  Account, Address, Asset, BASE_FEE, Horizon, Keypair, Networks, Operation, TransactionBuilder, nativeToScVal, rpc, scValToNative, xdr,
} from '@stellar/stellar-sdk'
import chain from './chain.json'

const NETWORK = Networks.TESTNET
export const RPC = 'https://soroban-testnet.stellar.org'
const soroban = new rpc.Server(RPC)
const horizon = new Horizon.Server('https://horizon-testnet.stellar.org')
const USDC = new Asset('USDC', chain.usdcIssuer)
const UNIT = 1e7
const START_MONEY = '5'

export const explorer = (kind, id) => `https://stellar.expert/explorer/testnet/${kind}/${id}`

export function newKey() {
  const pair = Keypair.random()
  return { address: pair.publicKey(), secret: pair.secret() }
}

export const signWith = (secret) => async (envelope) => {
  const tx = TransactionBuilder.fromXDR(envelope, NETWORK)
  tx.sign(Keypair.fromSecret(secret))
  return tx.toXDR()
}

// ---- Money ----

/** USDC in an account, or null if it cannot hold any yet. */
export async function balance(address) {
  if (address.startsWith('C')) return Number(await read('balance', [who(address)], chain.token)) / UNIT
  const account = await horizon.loadAccount(address).catch(() => null)
  const line = account?.balances.find((b) => b.asset_code === 'USDC' && b.asset_issuer === chain.usdcIssuer)
  return line ? Number(line.balance) : null
}

/**
 * Gets an account ready to play on the test network: free test XLM from Friendbot, and five test
 * USDC (Circle's own) bought with it on Stellar's exchange. Both steps travel in one transaction.
 */
export async function setUp(address, sign, least = 1) {
  let account = await horizon.loadAccount(address).catch(() => null)
  if (!account) {
    const answer = await fetch(`https://friendbot.stellar.org?addr=${address}`)
    if (!answer.ok) throw new Error('Friendbot did not answer')
    account = await horizon.loadAccount(address)
  }
  const has = account.balances.find((b) => b.asset_code === 'USDC' && b.asset_issuer === chain.usdcIssuer)
  if (Number(has?.balance) >= least) return
  const tx = new TransactionBuilder(account, { fee: String(BASE_FEE * 100), networkPassphrase: NETWORK })
  if (!has) tx.addOperation(Operation.changeTrust({ asset: USDC }))
  tx.addOperation(Operation.pathPaymentStrictReceive({
    sendAsset: Asset.native(), sendMax: '400', destination: address, destAsset: USDC, destAmount: START_MONEY, path: [],
  }))
  const signed = await sign(tx.setTimeout(120).build().toXDR())
  await horizon.submitTransaction(TransactionBuilder.fromXDR(signed, NETWORK))
}

// ---- Contract ----

const call = (name, args, contract = chain.contract) => Operation.invokeContractFunction({ contract, function: name, args })

async function read(name, args, contract) {
  const nobody = new Account(chain.arcade, '0')
  const tx = new TransactionBuilder(nobody, { fee: BASE_FEE, networkPassphrase: NETWORK }).addOperation(call(name, args, contract)).setTimeout(60).build()
  const answer = await soroban.simulateTransaction(tx)
  if (rpc.Api.isSimulationError(answer)) throw new Error(answer.error)
  return scValToNative(answer.result.retval)
}

/** Signs a contract call, sends it and waits until the network has it. Returns the transaction hash. */
async function write(address, sign, name, args) {
  if (address.startsWith('C')) return (await import('./passkey.js')).submit(address, call(name, args), chain.contract)
  return send(address, sign, call(name, args))
}

async function send(address, sign, operation) {
  const account = await soroban.getAccount(address)
  const draft = new TransactionBuilder(account, { fee: String(BASE_FEE * 10), networkPassphrase: NETWORK }).addOperation(operation).setTimeout(120).build()
  const ready = await soroban.prepareTransaction(draft)
  const signed = TransactionBuilder.fromXDR(await sign(ready.toXDR()), NETWORK)
  const sent = await soroban.sendTransaction(signed)
  if (sent.status === 'ERROR') throw new Error(`the network said no: ${sent.status}`)
  const done = await soroban.pollTransaction(sent.hash, { attempts: 30, sleepStrategy: () => 1000 })
  if (done.status !== 'SUCCESS') throw new Error(`the transaction ended as ${done.status}`)
  return sent.hash
}

/** Sends a call that someone else already signed, and pays its fee. */
export const submitFor = (payer, func, auth) => send(payer.address, signWith(payer.secret), Operation.invokeHostFunction({
  func: xdr.HostFunction.fromXDR(func, 'base64'), auth: auth.map((entry) => xdr.SorobanAuthorizationEntry.fromXDR(entry, 'base64')),
}))

/** Passes test USDC from a play-money account to another one. */
export async function giveUSDC(from, to, amount) {
  const sign = signWith(from.secret)
  await setUp(from.address, sign, amount)
  return send(from.address, sign, call('transfer', [who(from.address), who(to), nativeToScVal(BigInt(amount * UNIT), { type: 'i128' })], chain.token))
}

const who = (address) => new Address(address).toScVal()
const u32 = (n) => nativeToScVal(n, { type: 'u32' })

export const buy = (address, sign, item) => write(address, sign, 'buy', [who(address), u32(item)])
export const owned = (address, item) => read('owned', [who(address), u32(item)])
export const priceOf = async (item) => Number((await read('item', [u32(item)])).price) / UNIT

/** Saves clothes on the network. `pieces` is [[number of the piece, bytes or null], ...]. */
export const wear = (address, sign, pieces) => write(address, sign, 'wear', [who(address),
  xdr.ScVal.scvVec(pieces.map(([piece, bytes]) => xdr.ScVal.scvVec([u32(piece), bytes ? xdr.ScVal.scvBytes(bytes) : xdr.ScVal.scvVoid()])))])

/** What an address is wearing, as [[number of the piece, bytes], ...]. */
export async function skinOf(address) {
  const skin = await read('skin_of', [who(address)])
  const entries = skin instanceof Map ? [...skin] : Object.entries(skin)
  return entries.map(([piece, bytes]) => [Number(piece), new Uint8Array(bytes)])
}

// ---- Creators ----

/** Approved games with a number above `last`, each with what it sells. */
export async function gamesAfter(last) {
  const [games, items] = await read('counts', [])
  if (games <= last) return []
  const numbers = (from, to) => Array.from({ length: to - from }, (_, i) => from + i + 1)
  const all = await Promise.all(numbers(last, games).map(async (id) => ({ id, ...await read('game', [u32(id)]), items: [] })))
  const approved = all.filter((game) => game.approved)
  if (!approved.length) return []
  for (const item of await Promise.all(numbers(0, items).map(async (id) => ({ ...await read('item', [u32(id)]), id })))) {
    const [kind, game] = item.kind
    if (kind === 'InGame') approved.find((g) => g.id === game)?.items.push({ id: item.id, name: item.name, price: Number(item.price) / UNIT, once: item.once })
  }
  return approved
}

/** Registers a game and what it sells. One signature each. Returns the game's number. */
export async function sendGame(address, sign, { name, url, items }, onStep) {
  const hash = await write(address, sign, 'add_game', [who(address), nativeToScVal(name), nativeToScVal(url)])
  const game = scValToNative((await soroban.getTransaction(hash)).returnValue)
  for (const [i, item] of items.entries()) {
    onStep?.(i + 1, items.length)
    await write(address, sign, 'list_item', [who(address), u32(game), nativeToScVal(item.name), nativeToScVal(BigInt(Math.round(item.price * UNIT)), { type: 'i128' }), nativeToScVal(item.once)])
  }
  return { game, hash }
}
