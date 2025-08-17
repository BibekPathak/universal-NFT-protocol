use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token::{Mint, Token, TokenAccount},
};
use mpl_token_metadata::{
    accounts::MetadataAccount,
    instruction::create_metadata_account_v3,
    types::{Creator, DataV2},
};

pub mod constants;
pub mod errors;
pub mod instructions;
pub mod state;
pub mod utils;

use instructions::*;
use state::*;

declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

#[program]
pub mod universal_nft {
    use super::*;

    /// Initialize the Universal NFT program
    pub fn initialize(
        ctx: Context<Initialize>,
        current_network: u8,
        zeta_gateway: Pubkey,
    ) -> Result<()> {
        instructions::initialize::handler(ctx, current_network, zeta_gateway)
    }

    /// Mint a new NFT on Solana
    pub fn mint_nft(
        ctx: Context<MintNft>,
        name: String,
        symbol: String,
        uri: String,
        creators: Option<Vec<Creator>>,
    ) -> Result<()> {
        instructions::mint_nft::handler(ctx, name, symbol, uri, creators)
    }

    /// Transfer NFT to another chain via ZetaChain
    pub fn transfer_to_chain(
        ctx: Context<TransferToChain>,
        target_chain: u8,
        target_network: u8,
        target_address: [u8; 20],
        gas_limit: Option<u64>,
        revert_options: Option<RevertOptions>,
    ) -> Result<()> {
        instructions::transfer_to_chain::handler(ctx, target_chain, target_network, target_address, gas_limit, revert_options)
    }

    /// Handle incoming NFT from another chain
    pub fn on_call(
        ctx: Context<OnCall>,
        amount: u64,
        sender: [u8; 20],
        data: Vec<u8>,
    ) -> Result<()> {
        instructions::on_call::handler(ctx, amount, sender, data)
    }

    /// Handle revert from ZetaChain
    pub fn on_revert(
        ctx: Context<OnRevert>,
        amount: u64,
        sender: Pubkey,
        data: Vec<u8>,
    ) -> Result<()> {
        instructions::on_revert::handler(ctx, amount, sender, data)
    }

    /// Burn NFT (for cross-chain transfers)
    pub fn burn_nft(ctx: Context<BurnNft>) -> Result<()> {
        instructions::burn_nft::handler(ctx)
    }

    /// Update NFT metadata
    pub fn update_metadata(
        ctx: Context<UpdateMetadata>,
        name: Option<String>,
        symbol: Option<String>,
        uri: Option<String>,
        creators: Option<Vec<Creator>>,
    ) -> Result<()> {
        instructions::update_metadata::handler(ctx, name, symbol, uri, creators)
    }
}
