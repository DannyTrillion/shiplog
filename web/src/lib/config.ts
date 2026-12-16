export type NetworkId = 'local' | 'testnet' | 'mainnet'

export interface Network {
  id: NetworkId
  label: string
  chainId: string
  rpc: string
  gnoweb: string
  realm: string // package path of the Shiplog realm
}

// The realm is deployed under the builder's address namespace on both public
// networks. Override with VITE_REALM_TESTNET / VITE_REALM_MAINNET if it moves.
const OWNER = 'g1akyma4z45flcfxh0ys037qpks5rp99txjgf9n4'

export const NETWORKS: Record<NetworkId, Network> = {
  mainnet: {
    id: 'mainnet',
    label: 'Mainnet',
    chainId: 'gnoland-1',
    rpc: 'https://rpc.gno.land:443',
    gnoweb: 'https://gno.land',
    realm: import.meta.env.VITE_REALM_MAINNET ?? `gno.land/r/${OWNER}/shiplog`,
  },
  testnet: {
    id: 'testnet',
    label: 'Testnet',
    chainId: 'onyx-1',
    rpc: 'https://rpc.onyx.testnets.gno.land:443',
    gnoweb: 'https://onyx.testnets.gno.land',
    realm: import.meta.env.VITE_REALM_TESTNET ?? `gno.land/r/${OWNER}/shiplog/v2`,
  },
  local: {
    id: 'local',
    label: 'Local',
    chainId: 'dev',
    rpc: 'http://127.0.0.1:26657',
    gnoweb: 'http://127.0.0.1:8888',
    realm: 'gno.land/r/demo/shiplog',
  },
}

const KEY = 'shiplog.network'

function isNetworkId(v: unknown): v is NetworkId {
  return v === 'local' || v === 'testnet' || v === 'mainnet'
}

// Order: ?net= in the URL, then the last choice, then the build default.
export function initialNetwork(): NetworkId {
  const fromUrl = new URLSearchParams(location.search).get('net')
  if (isNetworkId(fromUrl)) return fromUrl
  const saved = localStorage.getItem(KEY)
  if (isNetworkId(saved)) return saved
  const env = import.meta.env.VITE_NETWORK
  if (isNetworkId(env)) return env
  return location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? 'local' : 'testnet'
}

export function saveNetwork(id: NetworkId) {
  localStorage.setItem(KEY, id)
}

export const REPO_URL = 'https://github.com/DannyTrillion/shiplog'

// Gas: networks charge 1 ugnot per 1000 gas; these leave a wide margin.
export const GAS_WANTED = 50_000_000
export const GAS_FEE = 100_000
