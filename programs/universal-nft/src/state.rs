use anchor_lang::prelude::*;
use anchor_spl::token::Mint;
use mpl_token_metadata::types::Creator;

/// Program state account
#[account]
pub struct ProgramState {
    /// Program authority
    pub authority: Pubkey,
    /// Total NFTs minted
    pub total_nfts: u64,
    /// Cross-chain transfer fee
    pub cross_chain_fee: u64,
    /// Metadata update fee
    pub metadata_update_fee: u64,
    /// Program is paused
    pub is_paused: bool,
    /// Current network (devnet/mainnet)
    pub current_network: u8,
    /// ZetaChain gateway program ID
    pub zeta_gateway: Pubkey,
    /// Bump seed for PDA
    pub bump: u8,
}

impl ProgramState {
    pub const LEN: usize = 8 + 32 + 8 + 8 + 8 + 1 + 1 + 32 + 1;
}

/// Token ID counter account
#[account]
pub struct TokenIdCounter {
    /// Current token ID
    pub current_id: u64,
    /// Bump seed for PDA
    pub bump: u8,
}

impl TokenIdCounter {
    pub const LEN: usize = 8 + 8 + 1;
}

/// NFT Origin account - stores original mint information
#[account]
pub struct NftOrigin {
    /// Original mint public key
    pub original_mint: Pubkey,
    /// Token ID (unique across all chains)
    pub token_id: u64,
    /// Chain where NFT was originally minted
    pub origin_chain: u8,
    /// Network where NFT was originally minted
    pub origin_network: u8,
    /// Original metadata URI
    pub metadata_uri: String,
    /// Original owner address (cross-chain)
    pub original_owner: [u8; 20],
    /// Bump seed for PDA
    pub bump: u8,
}

impl NftOrigin {
    pub const LEN: usize = 8 + 32 + 8 + 1 + 1 + 200 + 20 + 1;
}

/// Cross-chain transfer data
#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct CrossChainTransfer {
    /// Target chain identifier
    pub target_chain: u8,
    /// Target network identifier
    pub target_network: u8,
    /// Target address on destination chain
    pub target_address: [u8; 20],
    /// Token ID being transferred
    pub token_id: u64,
    /// Metadata URI
    pub metadata_uri: String,
    /// NFT name
    pub name: String,
    /// NFT symbol
    pub symbol: String,
    /// Creator information
    pub creators: Option<Vec<Creator>>,
    /// Gas limit for the transfer
    pub gas_limit: u64,
    /// ZetaChain universal app address
    pub zeta_app_address: [u8; 20],
}

/// Revert options for cross-chain transfers
#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct RevertOptions {
    /// Solana address to receive tokens on revert
    pub revert_address: Pubkey,
    /// ZetaChain address to receive tokens on abort
    pub abort_address: [u8; 20],
    /// Whether to call on_revert hook
    pub call_on_revert: bool,
    /// Revert message
    pub revert_message: Vec<u8>,
    /// Gas limit for revert transaction
    pub on_revert_gas_limit: u64,
    /// Target chain for revert
    pub revert_chain: u8,
    /// Target network for revert
    pub revert_network: u8,
}

/// NFT metadata information
#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct NftMetadata {
    /// NFT name
    pub name: String,
    /// NFT symbol
    pub symbol: String,
    /// Metadata URI
    pub uri: String,
    /// Creator information
    pub creators: Option<Vec<Creator>>,
}

/// Cross-chain message data
#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct CrossChainMessage {
    /// Message type
    pub message_type: u8,
    /// Token ID
    pub token_id: u64,
    /// Metadata
    pub metadata: NftMetadata,
    /// Source chain
    pub source_chain: u8,
    /// Source network
    pub source_network: u8,
    /// Target chain
    pub target_chain: u8,
    /// Target network
    pub target_network: u8,
    /// Target address
    pub target_address: [u8; 20],
    /// Source address
    pub source_address: [u8; 20],
    /// Additional data
    pub data: Vec<u8>,
    /// Gas limit
    pub gas_limit: u64,
}

/// ZetaChain transfer request
#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct ZetaTransferRequest {
    /// Target chain
    pub target_chain: u8,
    /// Target address
    pub target_address: [u8; 20],
    /// Amount (should be 1 for NFTs)
    pub amount: u64,
    /// Gas limit
    pub gas_limit: u64,
    /// Message data
    pub message: Vec<u8>,
    /// ZetaChain universal app address
    pub zeta_app_address: [u8; 20],
}

/// Message types
pub const MESSAGE_TYPE_MINT: u8 = 1;
pub const MESSAGE_TYPE_TRANSFER: u8 = 2;
pub const MESSAGE_TYPE_BURN: u8 = 3;
pub const MESSAGE_TYPE_UPDATE: u8 = 4;
pub const MESSAGE_TYPE_REVERT: u8 = 5;
