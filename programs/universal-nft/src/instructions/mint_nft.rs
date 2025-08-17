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
use crate::{
    state::*,
    utils::*,
    errors::UniversalNftError,
    constants::*,
};

#[derive(Accounts)]
pub struct MintNft<'info> {
    #[account(
        mut,
        seeds = [PROGRAM_STATE_SEED],
        bump = program_state.bump,
        has_one = authority
    )]
    pub program_state: Account<'info, ProgramState>,
    
    #[account(
        mut,
        seeds = [TOKEN_ID_COUNTER_SEED],
        bump = token_id_counter.bump
    )]
    pub token_id_counter: Account<'info, TokenIdCounter>,
    
    #[account(
        init,
        payer = minter,
        mint::decimals = 0,
        mint::authority = program_state.key(),
        mint::freeze_authority = program_state.key(),
    )]
    pub mint: Account<'info, Mint>,
    
    #[account(
        init_if_needed,
        payer = minter,
        associated_token::mint = mint,
        associated_token::authority = minter,
    )]
    pub token_account: Account<'info, TokenAccount>,
    
    #[account(
        init,
        payer = minter,
        space = NftOrigin::LEN,
        seeds = [NFT_ORIGIN_SEED, &token_id_counter.current_id.to_le_bytes()],
        bump
    )]
    pub nft_origin: Account<'info, NftOrigin>,
    
    #[account(mut)]
    pub minter: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub metadata_program: Program<'info, mpl_token_metadata::program::Metadata>,
    pub rent: Sysvar<'info, Rent>,
}

pub fn handler(
    ctx: Context<MintNft>,
    name: String,
    symbol: String,
    uri: String,
    creators: Option<Vec<Creator>>,
) -> Result<()> {
    let program_state = &mut ctx.accounts.program_state;
    let token_id_counter = &mut ctx.accounts.token_id_counter;
    let nft_origin = &mut ctx.accounts.nft_origin;
    
    // Check if program is paused
    check_program_paused(program_state)?;
    
    // Validate metadata
    validate_metadata_length(&name, &symbol, &uri)?;
    validate_creators(&creators)?;
    
    // Generate unique token ID
    let token_id = generate_token_id(
        &ctx.accounts.mint.key(),
        Clock::get()?.slot,
        token_id_counter.current_id,
    );
    
    // Mint NFT token
    let cpi_accounts = anchor_spl::token::MintTo {
        mint: ctx.accounts.mint.to_account_info(),
        to: ctx.accounts.token_account.to_account_info(),
        authority: ctx.accounts.program_state.to_account_info(),
    };
    
    let cpi_program = ctx.accounts.token_program.to_account_info();
    let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
    
    anchor_spl::token::mint_to(cpi_ctx, 1)?;
    
    // Create metadata account
    let metadata_account = MetadataAccount::new(&ctx.accounts.mint.key());
    
    let creators_data = creators.clone().unwrap_or_default();
    let data_v2 = DataV2 {
        name,
        symbol,
        uri,
        seller_fee_basis_points: 0,
        creators: Some(creators_data),
        collection: None,
        uses: None,
    };
    
    let create_metadata_ix = create_metadata_account_v3(
        ctx.accounts.metadata_program.key(),
        metadata_account.key(),
        ctx.accounts.mint.key(),
        ctx.accounts.minter.key(),
        ctx.accounts.minter.key(),
        ctx.accounts.minter.key(),
        data_v2.name.clone(),
        data_v2.symbol.clone(),
        data_v2.uri.clone(),
        Some(creators_data),
        data_v2.seller_fee_basis_points,
        true,
        true,
        None,
        None,
        None,
    );
    
    let accounts = vec![
        ctx.accounts.metadata_program.to_account_info(),
        metadata_account.to_account_info(),
        ctx.accounts.mint.to_account_info(),
        ctx.accounts.minter.to_account_info(),
        ctx.accounts.minter.to_account_info(),
        ctx.accounts.minter.to_account_info(),
        ctx.accounts.system_program.to_account_info(),
        ctx.accounts.rent.to_account_info(),
    ];
    
    let cpi_ctx = CpiContext::new(
        ctx.accounts.metadata_program.to_account_info(),
        accounts,
        create_metadata_ix.data,
    );
    
    cpi_ctx.invoke()?;
    
    // Update NFT origin account
    nft_origin.original_mint = ctx.accounts.mint.key();
    nft_origin.token_id = token_id;
    nft_origin.origin_chain = CHAIN_SOLANA;
    nft_origin.metadata_uri = uri;
    nft_origin.bump = ctx.bumps.nft_origin;
    
    // Update program state
    program_state.total_nfts += 1;
    token_id_counter.current_id += 1;
    
    msg!("NFT minted successfully!");
    msg!("Mint: {}", ctx.accounts.mint.key());
    msg!("Token ID: {}", token_id);
    msg!("Owner: {}", ctx.accounts.minter.key());
    
    Ok(())
}
