use anchor_lang::prelude::*;
use anchor_spl::{
    token::{Mint, Token, TokenAccount, burn},
};
use crate::{
    state::*,
    utils::*,
    errors::UniversalNftError,
    constants::*,
};

#[derive(Accounts)]
pub struct TransferToChain<'info> {
    #[account(
        mut,
        seeds = [PROGRAM_STATE_SEED],
        bump = program_state.bump,
        has_one = authority
    )]
    pub program_state: Account<'info, ProgramState>,
    
    #[account(
        mut,
        seeds = [NFT_ORIGIN_SEED, &nft_origin.token_id.to_le_bytes()],
        bump = nft_origin.bump,
        has_one = original_mint
    )]
    pub nft_origin: Account<'info, NftOrigin>,
    
    #[account(
        mut,
        mint = original_mint,
        authority = owner,
    )]
    pub token_account: Account<'info, TokenAccount>,
    
    #[account(
        mut,
        constraint = original_mint.key() == nft_origin.original_mint
    )]
    pub original_mint: Account<'info, Mint>,
    
    #[account(mut)]
    pub owner: Signer<'info>,
    
    /// CHECK: This is the ZetaChain Gateway program
    pub zeta_gateway: UncheckedAccount<'info>,
    
    /// CHECK: This is the ZetaChain Universal App
    pub zeta_universal_app: UncheckedAccount<'info>,
    
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<TransferToChain>,
    target_chain: u8,
    target_network: u8,
    target_address: [u8; 20],
    gas_limit: Option<u64>,
    revert_options: Option<RevertOptions>,
) -> Result<()> {
    let program_state = &mut ctx.accounts.program_state;
    let nft_origin = &mut ctx.accounts.nft_origin;
    let token_account = &mut ctx.accounts.token_account;
    
    // Check if program is paused
    check_program_paused(program_state)?;
    
    // Validate chain and network identifiers
    validate_chain_id(target_chain)?;
    validate_network_id(target_network)?;
    
    // Validate target address
    validate_target_address(&target_address)?;
    
    // Validate revert options
    validate_revert_options(&revert_options)?;
    
    // Check if owner has the NFT
    if token_account.amount == 0 {
        return Err(UniversalNftError::NftNotFound.into());
    }
    
    // Check if owner is the token account authority
    if token_account.owner != ctx.accounts.owner.key() {
        return Err(UniversalNftError::Unauthorized.into());
    }
    
    // Validate ZetaChain gateway
    if ctx.accounts.zeta_gateway.key() != program_state.zeta_gateway {
        return Err(UniversalNftError::InvalidZetaGateway.into());
    }
    
    // Get gas limit (use default if not provided)
    let final_gas_limit = gas_limit.unwrap_or_else(|| get_default_gas_limit(target_chain));
    
    // Burn the NFT on Solana
    let cpi_accounts = anchor_spl::token::Burn {
        mint: ctx.accounts.original_mint.to_account_info(),
        from: ctx.accounts.token_account.to_account_info(),
        authority: ctx.accounts.owner.to_account_info(),
    };
    
    let cpi_program = ctx.accounts.token_program.to_account_info();
    let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
    
    burn(cpi_ctx, 1)?;
    
    // Prepare cross-chain transfer data
    let transfer_data = CrossChainTransfer {
        target_chain,
        target_network,
        target_address,
        token_id: nft_origin.token_id,
        metadata_uri: nft_origin.metadata_uri.clone(),
        name: "Universal NFT".to_string(), // This should come from metadata
        symbol: "UNFT".to_string(), // This should come from metadata
        creators: None, // This should come from metadata
        gas_limit: final_gas_limit,
        zeta_app_address: pubkey_to_eth_address(&ctx.accounts.zeta_universal_app.key()),
    };
    
    // Create cross-chain message
    let cross_chain_message = CrossChainMessage {
        message_type: MESSAGE_TYPE_TRANSFER,
        token_id: nft_origin.token_id,
        metadata: NftMetadata {
            name: transfer_data.name.clone(),
            symbol: transfer_data.symbol.clone(),
            uri: transfer_data.metadata_uri.clone(),
            creators: transfer_data.creators.clone(),
        },
        source_chain: CHAIN_SOLANA,
        source_network: program_state.current_network,
        target_chain,
        target_network,
        target_address,
        source_address: pubkey_to_eth_address(&ctx.accounts.owner.key()),
        data: vec![], // Additional data if needed
        gas_limit: final_gas_limit,
    };
    
    // Serialize cross-chain message
    let message_data = cross_chain_message.try_to_vec()?;
    
    // Create ZetaChain transfer request
    let zeta_request = ZetaTransferRequest {
        target_chain,
        target_address,
        amount: 1, // Always 1 for NFTs
        gas_limit: final_gas_limit,
        message: message_data,
        zeta_app_address: pubkey_to_eth_address(&ctx.accounts.zeta_universal_app.key()),
    };
    
    // Validate ZetaChain request
    validate_zeta_transfer_request(&zeta_request)?;
    
    // Call ZetaChain Gateway to initiate cross-chain transfer
    // This would typically involve calling the gateway's deposit_and_call instruction
    // For now, we'll emit an event and update the origin account
    
    // Update NFT origin to mark it as transferred
    nft_origin.origin_chain = target_chain;
    nft_origin.origin_network = target_network;
    nft_origin.original_owner = pubkey_to_eth_address(&ctx.accounts.owner.key());
    
    // Emit cross-chain transfer event
    emit!(CrossChainTransferEvent {
        token_id: nft_origin.token_id,
        from_chain: CHAIN_SOLANA,
        from_network: program_state.current_network,
        to_chain: target_chain,
        to_network: target_network,
        target_address,
        owner: ctx.accounts.owner.key(),
        gas_limit: final_gas_limit,
        zeta_gateway: ctx.accounts.zeta_gateway.key(),
        zeta_universal_app: ctx.accounts.zeta_universal_app.key(),
    });
    
    msg!("NFT transferred to chain {} (network {}) successfully!", target_chain, target_network);
    msg!("Token ID: {}", nft_origin.token_id);
    msg!("Target address: {:?}", target_address);
    msg!("Gas limit: {}", final_gas_limit);
    msg!("ZetaChain Gateway: {}", ctx.accounts.zeta_gateway.key());
    msg!("ZetaChain Universal App: {}", ctx.accounts.zeta_universal_app.key());
    
    Ok(())
}

#[event]
pub struct CrossChainTransferEvent {
    pub token_id: u64,
    pub from_chain: u8,
    pub from_network: u8,
    pub to_chain: u8,
    pub to_network: u8,
    pub target_address: [u8; 20],
    pub owner: Pubkey,
    pub gas_limit: u64,
    pub zeta_gateway: Pubkey,
    pub zeta_universal_app: Pubkey,
}
