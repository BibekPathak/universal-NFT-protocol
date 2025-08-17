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
pub struct OnCall<'info> {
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
        payer = authority,
        mint::decimals = 0,
        mint::authority = program_state.key(),
        mint::freeze_authority = program_state.key(),
    )]
    pub mint: Account<'info, Mint>,
    
    #[account(
        init_if_needed,
        payer = authority,
        associated_token::mint = mint,
        associated_token::authority = recipient,
    )]
    pub token_account: Account<'info, TokenAccount>,
    
    #[account(
        init,
        payer = authority,
        space = NftOrigin::LEN,
        seeds = [NFT_ORIGIN_SEED, &token_id.to_le_bytes()],
        bump
    )]
    pub nft_origin: Account<'info, NftOrigin>,
    
    /// CHECK: This is the recipient address from the cross-chain message
    #[account(mut)]
    pub recipient: UncheckedAccount<'info>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub metadata_program: Program<'info, mpl_token_metadata::program::Metadata>,
    pub rent: Sysvar<'info, Rent>,
}

pub fn handler(
    ctx: Context<OnCall>,
    amount: u64,
    sender: [u8; 20],
    data: Vec<u8>,
) -> Result<()> {
    let program_state = &mut ctx.accounts.program_state;
    let token_id_counter = &mut ctx.accounts.token_id_counter;
    let nft_origin = &mut ctx.accounts.nft_origin;
    
    // Check if program is paused
    check_program_paused(program_state)?;
    
    // Validate amount (should be 1 for NFTs)
    if amount != 1 {
        return Err(UniversalNftError::InvalidAmount.into());
    }
    
    // Validate sender (should be ZetaChain universal app)
    if sender.iter().all(|&b| b == 0) {
        return Err(UniversalNftError::InvalidSender.into());
    }
    
    // Parse cross-chain message data
    let cross_chain_message: CrossChainMessage = CrossChainMessage::try_from_slice(&data)
        .map_err(|_| UniversalNftError::InvalidCrossChainMessage)?;
    
    // Validate message type
    if cross_chain_message.message_type != MESSAGE_TYPE_MINT && 
       cross_chain_message.message_type != MESSAGE_TYPE_TRANSFER {
        return Err(UniversalNftError::InvalidCrossChainMessage.into());
    }
    
    // Extract token ID from the message
    let token_id = cross_chain_message.token_id;
    
    // Validate source chain (should be from ZetaChain or another supported chain)
    validate_chain_id(cross_chain_message.source_chain)?;
    validate_network_id(cross_chain_message.source_network)?;
    
    // Validate metadata
    let metadata = &cross_chain_message.metadata;
    validate_metadata_length(&metadata.name, &metadata.symbol, &metadata.uri)?;
    validate_creators(&metadata.creators)?;
    
    // Validate gas limit
    if cross_chain_message.gas_limit == 0 {
        return Err(UniversalNftError::InvalidGasLimit.into());
    }
    
    // Validate gas limit
    if cross_chain_message.gas_limit == 0 {
        return Err(UniversalNftError::InvalidGasLimit.into());
    }
    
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
    
    let creators_data = metadata.creators.clone().unwrap_or_default();
    let data_v2 = DataV2 {
        name: metadata.name.clone(),
        symbol: metadata.symbol.clone(),
        uri: metadata.uri.clone(),
        seller_fee_basis_points: 0,
        creators: Some(creators_data),
        collection: None,
        uses: None,
    };
    
    let create_metadata_ix = create_metadata_account_v3(
        ctx.accounts.metadata_program.key(),
        metadata_account.key(),
        ctx.accounts.mint.key(),
        ctx.accounts.authority.key(),
        ctx.accounts.authority.key(),
        ctx.accounts.authority.key(),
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
        ctx.accounts.authority.to_account_info(),
        ctx.accounts.authority.to_account_info(),
        ctx.accounts.authority.to_account_info(),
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
    nft_origin.origin_chain = cross_chain_message.source_chain;
    nft_origin.origin_network = cross_chain_message.source_network;
    nft_origin.metadata_uri = metadata.uri.clone();
    nft_origin.original_owner = cross_chain_message.source_address;
    nft_origin.bump = ctx.bumps.nft_origin;
    
    // Update program state
    program_state.total_nfts += 1;
    token_id_counter.current_id += 1;
    
    // Emit incoming NFT event
    emit!(IncomingNftEvent {
        token_id,
        from_chain: cross_chain_message.source_chain,
        from_network: cross_chain_message.source_network,
        recipient: ctx.accounts.recipient.key(),
        metadata_uri: metadata.uri,
        message_type: cross_chain_message.message_type,
        gas_limit: cross_chain_message.gas_limit,
        source_address: cross_chain_message.source_address,
    });
    
    msg!("Incoming NFT processed successfully!");
    msg!("Token ID: {}", token_id);
    msg!("From chain: {} (network: {})", cross_chain_message.source_chain, cross_chain_message.source_network);
    msg!("Recipient: {}", ctx.accounts.recipient.key());
    msg!("Message type: {}", cross_chain_message.message_type);
    msg!("Gas limit: {}", cross_chain_message.gas_limit);
    
    Ok(())
}

#[event]
pub struct IncomingNftEvent {
    pub token_id: u64,
    pub from_chain: u8,
    pub from_network: u8,
    pub recipient: Pubkey,
    pub metadata_uri: String,
    pub message_type: u8,
    pub gas_limit: u64,
    pub source_address: [u8; 20],
}
