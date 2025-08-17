use anchor_lang::prelude::*;

/// Program constants
pub const PROGRAM_SEED: &[u8] = b"universal_nft";
pub const NFT_ORIGIN_SEED: &[u8] = b"nft_origin";
pub const PROGRAM_STATE_SEED: &[u8] = b"program_state";
pub const TOKEN_ID_COUNTER_SEED: &[u8] = b"token_id_counter";

/// Chain identifiers for cross-chain transfers
pub const CHAIN_ETHEREUM: u8 = 1;
pub const CHAIN_BNB: u8 = 2;
pub const CHAIN_SOLANA: u8 = 3;
pub const CHAIN_ZETACHAIN: u8 = 4;
pub const CHAIN_BASE_SEPOLIA: u8 = 5;
pub const CHAIN_POLYGON: u8 = 6;
pub const CHAIN_ARBITRUM: u8 = 7;

/// Network identifiers
pub const NETWORK_SOLANA_DEVNET: u8 = 1;
pub const NETWORK_SOLANA_MAINNET: u8 = 2;
pub const NETWORK_ZETACHAIN_TESTNET: u8 = 3;
pub const NETWORK_ZETACHAIN_MAINNET: u8 = 4;

/// ZetaChain specific constants
pub const ZETA_GATEWAY_PROGRAM_ID: &str = "ZetaGate1V1kqKqkqKqkqKqkqKqkqKqkqKqkqKqkq";
pub const ZETA_UNIVERSAL_APP_ID: &str = "ZetaUniv1V1kqKqkqKqkqKqkqKqkqKqkqKqkqKqkq";

/// Maximum metadata lengths
pub const MAX_NAME_LENGTH: usize = 32;
pub const MAX_SYMBOL_LENGTH: usize = 10;
pub const MAX_URI_LENGTH: usize = 200;
pub const MAX_CREATORS: usize = 5;

/// Fee constants (in lamports)
pub const CROSS_CHAIN_FEE: u64 = 2_000_000; // 0.002 SOL
pub const METADATA_UPDATE_FEE: u64 = 100_000; // 0.0001 SOL
pub const ZETA_GAS_FEE: u64 = 1_000_000; // 0.001 SOL for ZetaChain gas

/// PDA derivation constants
pub const MAX_SEED_LENGTH: usize = 32;
pub const MAX_PDA_SEEDS: usize = 16;

/// Cross-chain message types
pub const MESSAGE_TYPE_MINT: u8 = 1;
pub const MESSAGE_TYPE_TRANSFER: u8 = 2;
pub const MESSAGE_TYPE_BURN: u8 = 3;
pub const MESSAGE_TYPE_UPDATE: u8 = 4;
pub const MESSAGE_TYPE_REVERT: u8 = 5;

/// ZetaChain gas limits
pub const DEFAULT_GAS_LIMIT: u64 = 300_000;
pub const REVERT_GAS_LIMIT: u64 = 100_000;
