// An account opened with a fingerprint, a face or the device's PIN. There is no seed phrase: the key stays
// inside the device, and the account itself is a smart contract on Stellar (OpenZeppelin's, through Smart Account Kit).
//
// Someone has to pay the network's fees. On the test network a throwaway account, filled by Friendbot, does it from
// this browser. It can pay fees but it cannot touch the player's money. On the real network that would be a relayer.
import { IndexedDBStorage, SmartAccountKit } from 'smart-account-kit'
import { contract, Networks } from '@stellar/stellar-sdk'
import { NAME } from './name.js'
import { giveUSDC, newKey, RPC, setUp, signWith, submitFor } from './stellar.js'

const ACCOUNT = 'c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1' // stellar-accounts v0.8.0
const VERIFIER = 'CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F'
const WELCOME = 5 // USDC

let payer = null
/** The account that pays the fees, ready to use. */
function feePayer() {
  payer ??= (async () => {
    const key = JSON.parse(localStorage.getItem('fee-payer') ?? 'null') ?? newKey()
    localStorage.setItem('fee-payer', JSON.stringify(key))
    await setUp(key.address, signWith(key.secret))
    return key
  })().catch((error) => { payer = null; throw error })
  return payer
}

const kit = new SmartAccountKit({
  rpcUrl: RPC, networkPassphrase: Networks.TESTNET, accountWasmHash: ACCOUNT, webauthnVerifierAddress: VERIFIER,
  rpName: NAME, storage: new IndexedDBStorage(), relayerUrl: `${location.origin}/fees`,
})
// The kit hands over calls that the player already signed. Sending them from here saves running a relayer.
kit.relayer.send = async (func, auth) => {
  try {
    return { success: true, hash: await submitFor(await feePayer(), func, auth), status: 'confirmed' }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

function check(result) {
  if (!result?.success) throw new Error(result?.error?.message ?? 'the account did not answer')
  return result.hash
}

export async function open() {
  feePayer().catch(() => {}) // starts now, while the player is looking at their fingerprint prompt
  const { contractId, submitResult } = await kit.createWallet(NAME, `${NAME} player`, { autoSubmit: true })
  check(submitResult)
  await topUp(contractId)
  return contractId
}

/** Finds the account of a passkey made before, maybe on another device. */
export async function comeBack() {
  const found = await kit.connectWallet({ fresh: true })
  if (!found) throw new Error('no account for that passkey')
  return found.contractId
}

export const topUp = async (address) => giveUSDC(await feePayer(), address, WELCOME)

/** Signs a contract call with the passkey and sends it. Returns the transaction hash. */
export async function submit(address, operation, id) {
  if (kit.contractId !== address) await kit.connectWallet({ contractId: address })
  const payerKey = await feePayer()
  const call = await contract.AssembledTransaction.buildWithOp(operation, {
    contractId: id, method: '', networkPassphrase: Networks.TESTNET, rpcUrl: RPC, publicKey: payerKey.address, parseResultXdr: (value) => value,
  })
  return check(await kit.signAndSubmit(call))
}
