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
pub struct BurnNft<'info> {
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
    
    pub token_program: Program<'info, Token>,
}

pub fn handler(ctx: Context<BurnNft>) -> Result<()> {
    let program_state = &mut ctx.accounts.program_state;
    let nft_origin = &mut ctx.accounts.nft_origin;
    let token_account = &mut ctx.accounts.token_account;
    
    // Check if program is paused
    check_program_paused(program_state)?;
    
    // Check if owner has the NFT
    if token_account.amount == 0 {
        return Err(UniversalNftError::NftNotFound.into());
    }
    
    // Check if owner is the token account authority
    if token_account.owner != ctx.accounts.owner.key() {
        return Err(UniversalNftError::Unauthorized.into());
    }
    
    // Burn the NFT
    let cpi_accounts = anchor_spl::token::Burn {
        mint: ctx.accounts.original_mint.to_account_info(),
        from: ctx.accounts.token_account.to_account_info(),
        authority: ctx.accounts.owner.to_account_info(),
    };
    
    let cpi_program = ctx.accounts.token_program.to_account_info();
    let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
    
    burn(cpi_ctx, 1)?;
    
    // Update NFT origin to mark it as burned
    nft_origin.origin_chain = 0; // 0 indicates burned/transferred
    
    // Emit burn event
    emit!(BurnNftEvent {
        token_id: nft_origin.token_id,
        owner: ctx.accounts.owner.key(),
        mint: ctx.accounts.original_mint.key(),
    });
    
    msg!("NFT burned successfully!");
    msg!("Token ID: {}", nft_origin.token_id);
    msg!("Owner: {}", ctx.accounts.owner.key());
    msg!("Mint: {}", ctx.accounts.original_mint.key());
    
    Ok(())
}

#[event]
pub struct BurnNftEvent {
    pub token_id: u64,
    pub owner: Pubkey,
    pub mint: Pubkey,
}
