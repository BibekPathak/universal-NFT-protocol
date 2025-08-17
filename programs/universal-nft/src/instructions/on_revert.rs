use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token::{Mint, Token, TokenAccount},
};
use crate::{
    state::*,
    utils::*,
    errors::UniversalNftError,
    constants::*,
};

#[derive(Accounts)]
pub struct OnRevert<'info> {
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
    )]
    pub nft_origin: Account<'info, NftOrigin>,
    
    #[account(
        mut,
        mint = original_mint,
        authority = revert_recipient,
    )]
    pub token_account: Account<'info, TokenAccount>,
    
    #[account(
        mut,
        constraint = original_mint.key() == nft_origin.original_mint
    )]
    pub original_mint: Account<'info, Mint>,
    
    #[account(mut)]
    pub revert_recipient: Signer<'info>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<OnRevert>,
    amount: u64,
    sender: Pubkey,
    data: Vec<u8>,
) -> Result<()> {
    let program_state = &mut ctx.accounts.program_state;
    let nft_origin = &mut ctx.accounts.nft_origin;
    
    // Check if program is paused
    check_program_paused(program_state)?;
    
    // Validate amount (should be 1 for NFTs)
    if amount != 1 {
        return Err(UniversalNftError::InvalidAmount.into());
    }
    
    // Validate sender (should be the original sender)
    if sender != ctx.accounts.revert_recipient.key() {
        return Err(UniversalNftError::InvalidSender.into());
    }
    
    // Check if NFT origin exists
    if nft_origin.token_id == 0 {
        return Err(UniversalNftError::NftNotFound.into());
    }
    
    // Mint NFT back to the revert recipient
    let cpi_accounts = anchor_spl::token::MintTo {
        mint: ctx.accounts.original_mint.to_account_info(),
        to: ctx.accounts.token_account.to_account_info(),
        authority: ctx.accounts.program_state.to_account_info(),
    };
    
    let cpi_program = ctx.accounts.token_program.to_account_info();
    let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
    
    anchor_spl::token::mint_to(cpi_ctx, 1)?;
    
    // Update NFT origin to mark it as back on Solana
    nft_origin.origin_chain = CHAIN_SOLANA;
    
    // Emit revert event
    emit!(RevertEvent {
        token_id: nft_origin.token_id,
        from_chain: nft_origin.origin_chain,
        recipient: ctx.accounts.revert_recipient.key(),
        revert_message: data,
    });
    
    msg!("NFT reverted successfully!");
    msg!("Token ID: {}", nft_origin.token_id);
    msg!("Recipient: {}", ctx.accounts.revert_recipient.key());
    
    Ok(())
}

#[event]
pub struct RevertEvent {
    pub token_id: u64,
    pub from_chain: u8,
    pub recipient: Pubkey,
    pub revert_message: Vec<u8>,
}
