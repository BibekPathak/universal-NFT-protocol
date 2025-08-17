use anchor_lang::prelude::*;
use anchor_spl::token::Mint;
use crate::{
    state::*,
    utils::*,
    errors::UniversalNftError,
    constants::*,
};

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = ProgramState::LEN,
        seeds = [PROGRAM_STATE_SEED],
        bump
    )]
    pub program_state: Account<'info, ProgramState>,
    
    #[account(
        init,
        payer = authority,
        space = TokenIdCounter::LEN,
        seeds = [TOKEN_ID_COUNTER_SEED],
        bump
    )]
    pub token_id_counter: Account<'info, TokenIdCounter>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<Initialize>,
    current_network: u8,
    zeta_gateway: Pubkey,
) -> Result<()> {
    let program_state = &mut ctx.accounts.program_state;
    let token_id_counter = &mut ctx.accounts.token_id_counter;
    
    // Validate network identifier
    validate_network_id(current_network)?;
    
    // Initialize program state
    program_state.authority = ctx.accounts.authority.key();
    program_state.total_nfts = 0;
    program_state.cross_chain_fee = CROSS_CHAIN_FEE;
    program_state.metadata_update_fee = METADATA_UPDATE_FEE;
    program_state.is_paused = false;
    program_state.current_network = current_network;
    program_state.zeta_gateway = zeta_gateway;
    program_state.bump = ctx.bumps.program_state;
    
    // Initialize token ID counter
    token_id_counter.current_id = 0;
    token_id_counter.bump = ctx.bumps.token_id_counter;
    
    msg!("Universal NFT Program initialized successfully");
    msg!("Authority: {}", program_state.authority);
    msg!("Current network: {}", program_state.current_network);
    msg!("ZetaChain Gateway: {}", program_state.zeta_gateway);
    msg!("Cross-chain fee: {} lamports", program_state.cross_chain_fee);
    
    Ok(())
}
