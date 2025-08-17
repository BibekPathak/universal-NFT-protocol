use anchor_lang::prelude::*;
use anchor_spl::token::Mint;
use mpl_token_metadata::{
    accounts::MetadataAccount,
    instruction::update_metadata_account_v2,
    types::Creator,
};
use crate::{
    state::*,
    utils::*,
    errors::UniversalNftError,
    constants::*,
};

#[derive(Accounts)]
pub struct UpdateMetadata<'info> {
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
        constraint = original_mint.key() == nft_origin.original_mint
    )]
    pub original_mint: Account<'info, Mint>,
    
    /// CHECK: This is the metadata account for the NFT
    #[account(mut)]
    pub metadata_account: UncheckedAccount<'info>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub metadata_program: Program<'info, mpl_token_metadata::program::Metadata>,
}

pub fn handler(
    ctx: Context<UpdateMetadata>,
    name: Option<String>,
    symbol: Option<String>,
    uri: Option<String>,
    creators: Option<Vec<Creator>>,
) -> Result<()> {
    let program_state = &mut ctx.accounts.program_state;
    let nft_origin = &mut ctx.accounts.nft_origin;
    
    // Check if program is paused
    check_program_paused(program_state)?;
    
    // Validate metadata if provided
    if let Some(ref name_val) = name {
        if name_val.len() > MAX_NAME_LENGTH {
            return Err(UniversalNftError::NameTooLong.into());
        }
    }
    
    if let Some(ref symbol_val) = symbol {
        if symbol_val.len() > MAX_SYMBOL_LENGTH {
            return Err(UniversalNftError::SymbolTooLong.into());
        }
    }
    
    if let Some(ref uri_val) = uri {
        if uri_val.len() > MAX_URI_LENGTH {
            return Err(UniversalNftError::UriTooLong.into());
        }
    }
    
    if let Some(ref creators_val) = creators {
        validate_creators(&Some(creators_val.clone()))?;
    }
    
    // Update metadata account using Metaplex instruction
    let update_metadata_ix = update_metadata_account_v2(
        ctx.accounts.metadata_program.key(),
        ctx.accounts.metadata_account.key(),
        ctx.accounts.authority.key(),
        None,
        name.clone(),
        symbol.clone(),
        uri.clone(),
        creators.clone(),
        None,
        true,
    );
    
    let accounts = vec![
        ctx.accounts.metadata_program.to_account_info(),
        ctx.accounts.metadata_account.to_account_info(),
        ctx.accounts.authority.to_account_info(),
    ];
    
    let cpi_ctx = CpiContext::new(
        ctx.accounts.metadata_program.to_account_info(),
        accounts,
        update_metadata_ix.data,
    );
    
    cpi_ctx.invoke()?;
    
    // Update NFT origin metadata URI if provided
    if let Some(ref uri_val) = uri {
        nft_origin.metadata_uri = uri_val.clone();
    }
    
    // Emit metadata update event
    emit!(MetadataUpdateEvent {
        token_id: nft_origin.token_id,
        mint: ctx.accounts.original_mint.key(),
        name,
        symbol,
        uri,
        updated_by: ctx.accounts.authority.key(),
    });
    
    msg!("NFT metadata updated successfully!");
    msg!("Token ID: {}", nft_origin.token_id);
    msg!("Mint: {}", ctx.accounts.original_mint.key());
    
    Ok(())
}

#[event]
pub struct MetadataUpdateEvent {
    pub token_id: u64,
    pub mint: Pubkey,
    pub name: Option<String>,
    pub symbol: Option<String>,
    pub uri: Option<String>,
    pub updated_by: Pubkey,
}
