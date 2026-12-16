import { GAS_FEE, GAS_WANTED, type Network } from './config'

// The subset of the Adena wallet API that Shiplog uses.
interface AdenaResponse<T = unknown> {
  code: number
  status: 'success' | 'failure'
  type: string
  message: string
  data: T
}
interface AdenaAccount {
  address: string
  chainId: string
  coins: string
}
interface AdenaTx {
  hash: string
  height: string
}
interface Adena {
  AddEstablish(name: string): Promise<AdenaResponse>
  GetAccount(): Promise<AdenaResponse<AdenaAccount>>
  SwitchNetwork(chainId: string): Promise<AdenaResponse>
  AddNetwork(n: { chainId: string; chainName: string; rpcUrl: string }): Promise<AdenaResponse>
  DoContract(tx: {
    messages: { type: string; value: Record<string, unknown> }[]
    gasFee: number
    gasWanted: number
    memo?: string
  }): Promise<AdenaResponse<AdenaTx>>
  On?(event: 'changedAccount' | 'changedNetwork', cb: (v: unknown) => void): void
}

declare global {
  interface Window {
    adena?: Adena
  }
}

export class WalletError extends Error {}

export function hasAdena(): boolean {
  return typeof window !== 'undefined' && !!window.adena
}

function wallet(): Adena {
  if (!window.adena) throw new WalletError('Install the Adena wallet to continue')
  return window.adena
}

export async function connect(net: Network): Promise<string> {
  const a = wallet()
  const est = await a.AddEstablish('Shiplog')
  if (est.status === 'failure' && est.type !== 'ALREADY_CONNECTED') {
    throw new WalletError(est.message || 'Connection rejected')
  }
  await ensureNetwork(net)
  const acc = await a.GetAccount()
  if (acc.status !== 'success') throw new WalletError(acc.message || 'Could not read the account')
  return acc.data.address
}

export async function currentAccount(): Promise<{ address: string; chainId: string } | null> {
  if (!window.adena) return null
  try {
    const acc = await window.adena.GetAccount()
    return acc.status === 'success' ? { address: acc.data.address, chainId: acc.data.chainId } : null
  } catch {
    return null
  }
}

// ensureNetwork makes sure Adena is unlocked, connected to Shiplog and on the
// right chain. It judges by re-reading the account, not by the status of each
// request: Adena reports "failure" for harmless cases such as switching to the
// network it is already on.
async function ensureNetwork(net: Network) {
  const a = wallet()
  let acc = await a.GetAccount()
  if (acc.status !== 'success') {
    // Locked wallet or a lapsed connection: re-establish, which prompts Adena.
    const est = await a.AddEstablish('Shiplog')
    if (est.status === 'failure' && est.type !== 'ALREADY_CONNECTED') {
      throw new WalletError(/reject/i.test(`${est.type} ${est.message}`) ? 'Connection declined in Adena' : 'Open Adena, unlock it and try again')
    }
    acc = await a.GetAccount()
    if (acc.status !== 'success') throw new WalletError('Open Adena, unlock it and try again')
  }
  if (acc.data.chainId === net.chainId) return

  let sw = await a.SwitchNetwork(net.chainId)
  if (sw.status === 'failure' && /unadded|not.?exist|not.?found/i.test(`${sw.type} ${sw.message}`)) {
    await a.AddNetwork({ chainId: net.chainId, chainName: `Gno.land ${net.label}`, rpcUrl: net.rpc })
    sw = await a.SwitchNetwork(net.chainId)
  }
  const after = await a.GetAccount()
  if (after.status === 'success' && after.data.chainId === net.chainId) return
  if (sw.status === 'failure' && /reject/i.test(`${sw.type} ${sw.message}`)) {
    throw new WalletError(`Network switch declined. Approve it in Adena to use ${net.label}.`)
  }
  const on = after.status === 'success' ? after.data.chainId : acc.data.chainId
  throw new WalletError(`Adena is on ${on}. Switch it to ${net.label} (${net.chainId}) and try again.`)
}

export function onWalletChange(cb: () => void) {
  window.adena?.On?.('changedAccount', cb)
  window.adena?.On?.('changedNetwork', cb)
}

// call sends one MsgCall to the Shiplog realm. send is in ugnot.
export async function call(
  net: Network,
  caller: string,
  func: string,
  args: (string | number)[],
  send = 0,
): Promise<AdenaTx> {
  await ensureNetwork(net)
  const res = await wallet().DoContract({
    messages: [
      {
        type: '/vm.m_call',
        value: {
          caller,
          send: send > 0 ? `${send}ugnot` : '',
          pkg_path: net.realm,
          func,
          args: args.map(String),
        },
      },
    ],
    gasFee: GAS_FEE,
    gasWanted: GAS_WANTED,
  })
  if (res.status !== 'success') {
    throw new WalletError(friendly(res.message || res.type))
  }
  return res.data
}

function friendly(msg: string): string {
  const m = /shiplog: ([^\n"]+)/.exec(msg)
  if (m) return m[1].charAt(0).toUpperCase() + m[1].slice(1)
  if (/reject/i.test(msg)) return 'Transaction rejected in Adena'
  if (/insufficient/i.test(msg)) return 'Not enough GNOT for this transaction'
  return msg
}
