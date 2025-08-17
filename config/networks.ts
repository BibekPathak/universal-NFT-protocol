import { PublicKey } from '@solana/web3.js';

export interface NetworkConfig {
  name: string;
  chainId: number;
  networkId: number;
  rpcUrl: string;
  explorerUrl: string;
  isTestnet: boolean;
}

export interface ZetaChainConfig {
  gatewayProgramId: string;
  universalAppId: string;
  testnetRpcUrl: string;
  mainnetRpcUrl: string;
}

export interface SolanaConfig {
  devnetRpcUrl: string;
  mainnetRpcUrl: string;
  programId: string;
}

// Network configurations
export const NETWORKS: Record<string, NetworkConfig> = {
  SOLANA_DEVNET: {
    name: 'Solana Devnet',
    chainId: 3,
    networkId: 1,
    rpcUrl: 'https://api.devnet.solana.com',
    explorerUrl: 'https://explorer.solana.com/?cluster=devnet',
    isTestnet: true,
  },
  SOLANA_MAINNET: {
    name: 'Solana Mainnet',
    chainId: 3,
    networkId: 2,
    rpcUrl: 'https://api.mainnet-beta.solana.com',
    explorerUrl: 'https://explorer.solana.com',
    isTestnet: false,
  },
  ZETACHAIN_TESTNET: {
    name: 'ZetaChain Testnet',
    chainId: 4,
    networkId: 3,
    rpcUrl: 'https://zetachain-athens.blockpi.network/v1/rpc/public',
    explorerUrl: 'https://explorer.zetachain.com',
    isTestnet: true,
  },
  ZETACHAIN_MAINNET: {
    name: 'ZetaChain Mainnet',
    chainId: 4,
    networkId: 4,
    rpcUrl: 'https://zetachain.blockpi.network/v1/rpc/public',
    explorerUrl: 'https://explorer.zetachain.com',
    isTestnet: false,
  },
  BASE_SEPOLIA: {
    name: 'Base Sepolia',
    chainId: 5,
    networkId: 1,
    rpcUrl: 'https://sepolia.base.org',
    explorerUrl: 'https://sepolia.basescan.org',
    isTestnet: true,
  },
  POLYGON: {
    name: 'Polygon',
    chainId: 6,
    networkId: 1,
    rpcUrl: 'https://polygon-rpc.com',
    explorerUrl: 'https://polygonscan.com',
    isTestnet: false,
  },
  ARBITRUM: {
    name: 'Arbitrum',
    chainId: 7,
    networkId: 1,
    rpcUrl: 'https://arb1.arbitrum.io/rpc',
    explorerUrl: 'https://arbiscan.io',
    isTestnet: false,
  },
};

// ZetaChain specific configuration
export const ZETACHAIN_CONFIG: ZetaChainConfig = {
  gatewayProgramId: 'ZetaGate1V1kqKqkqKqkqKqkqKqkqKqkqKqkqKqkq',
  universalAppId: 'ZetaUniv1V1kqKqkqKqkqKqkqKqkqKqkqKqkqKqkq',
  testnetRpcUrl: 'https://zetachain-athens.blockpi.network/v1/rpc/public',
  mainnetRpcUrl: 'https://zetachain.blockpi.network/v1/rpc/public',
};

// Solana specific configuration
export const SOLANA_CONFIG: SolanaConfig = {
  devnetRpcUrl: 'https://api.devnet.solana.com',
  mainnetRpcUrl: 'https://api.mainnet-beta.solana.com',
  programId: 'Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS',
};

// Gas limits for different chains
export const GAS_LIMITS = {
  ZETACHAIN: 300_000,
  ETHEREUM: 300_000,
  BASE_SEPOLIA: 300_000,
  POLYGON: 200_000,
  ARBITRUM: 500_000,
  BNB: 250_000,
  DEFAULT: 300_000,
};

// Fee configurations
export const FEES = {
  CROSS_CHAIN_FEE: 2_000_000, // 0.002 SOL
  METADATA_UPDATE_FEE: 100_000, // 0.0001 SOL
  ZETA_GAS_FEE: 1_000_000, // 0.001 SOL
};

// Helper functions
export function getNetworkByChainAndNetwork(chainId: number, networkId: number): NetworkConfig | null {
  for (const network of Object.values(NETWORKS)) {
    if (network.chainId === chainId && network.networkId === networkId) {
      return network;
    }
  }
  return null;
}

export function getGasLimitForChain(chainId: number): number {
  switch (chainId) {
    case 4: // ZetaChain
      return GAS_LIMITS.ZETACHAIN;
    case 1: // Ethereum
      return GAS_LIMITS.ETHEREUM;
    case 5: // Base Sepolia
      return GAS_LIMITS.BASE_SEPOLIA;
    case 6: // Polygon
      return GAS_LIMITS.POLYGON;
    case 7: // Arbitrum
      return GAS_LIMITS.ARBITRUM;
    case 2: // BNB
      return GAS_LIMITS.BNB;
    default:
      return GAS_LIMITS.DEFAULT;
  }
}

export function isValidChainId(chainId: number): boolean {
  return Object.values(NETWORKS).some(network => network.chainId === chainId);
}

export function isValidNetworkId(networkId: number): boolean {
  return Object.values(NETWORKS).some(network => network.networkId === networkId);
}
