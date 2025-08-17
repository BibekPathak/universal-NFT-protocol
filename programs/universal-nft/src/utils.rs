use anchor_lang::prelude::*;
use crate::{constants::*, errors::UniversalNftError, state::*};

/// Derive program state PDA
pub fn derive_program_state_pda() -> (Pubkey, u8) {
    Pubkey::find_program_address(
        &[PROGRAM_STATE_SEED],
        &crate::ID,
    )
}

/// Derive token ID counter PDA
pub fn derive_token_id_counter_pda() -> (Pubkey, u8) {
    Pubkey::find_program_address(
        &[TOKEN_ID_COUNTER_SEED],
        &crate::ID,
    )
}

/// Derive NFT origin PDA
pub fn derive_nft_origin_pda(token_id: u64) -> (Pubkey, u8) {
    let token_id_bytes = token_id.to_le_bytes();
    Pubkey::find_program_address(
        &[NFT_ORIGIN_SEED, &token_id_bytes],
        &crate::ID,
    )
}

/// Validate chain identifier
pub fn validate_chain_id(chain_id: u8) -> Result<()> {
    match chain_id {
        CHAIN_ETHEREUM | CHAIN_BNB | CHAIN_SOLANA | CHAIN_ZETACHAIN | 
        CHAIN_BASE_SEPOLIA | CHAIN_POLYGON | CHAIN_ARBITRUM => Ok(()),
        _ => Err(UniversalNftError::InvalidChainId.into()),
    }
}

/// Validate network identifier
pub fn validate_network_id(network_id: u8) -> Result<()> {
    match network_id {
        NETWORK_SOLANA_DEVNET | NETWORK_SOLANA_MAINNET | 
        NETWORK_ZETACHAIN_TESTNET | NETWORK_ZETACHAIN_MAINNET => Ok(()),
        _ => Err(UniversalNftError::InvalidNetworkId.into()),
    }
}

/// Validate target address
pub fn validate_target_address(address: &[u8; 20]) -> Result<()> {
    if address.iter().all(|&b| b == 0) {
        return Err(UniversalNftError::InvalidTargetAddress.into());
    }
    Ok(())
}

/// Validate metadata length
pub fn validate_metadata_length(name: &str, symbol: &str, uri: &str) -> Result<()> {
    if name.len() > MAX_NAME_LENGTH {
        return Err(UniversalNftError::NameTooLong.into());
    }
    if symbol.len() > MAX_SYMBOL_LENGTH {
        return Err(UniversalNftError::SymbolTooLong.into());
    }
    if uri.len() > MAX_URI_LENGTH {
        return Err(UniversalNftError::UriTooLong.into());
    }
    Ok(())
}

/// Validate creators
pub fn validate_creators(creators: &Option<Vec<Creator>>) -> Result<()> {
    if let Some(creators_vec) = creators {
        if creators_vec.len() > MAX_CREATORS {
            return Err(UniversalNftError::MaxCreatorsExceeded.into());
        }
        
        for creator in creators_vec {
            if creator.address.len() != 32 {
                return Err(UniversalNftError::InvalidCreator.into());
            }
        }
    }
    Ok(())
}

/// Generate unique token ID
pub fn generate_token_id(mint: &Pubkey, block_number: u64, counter: u64) -> u64 {
    let mut hasher = anchor_lang::solana_program::hash::Hasher::default();
    hasher.hash(mint.as_ref());
    hasher.hash(&block_number.to_le_bytes());
    hasher.hash(&counter.to_le_bytes());
    
    let hash = hasher.result();
    let mut bytes = [0u8; 8];
    bytes.copy_from_slice(&hash.to_bytes()[..8]);
    u64::from_le_bytes(bytes)
}

/// Convert Solana pubkey to Ethereum-style address
pub fn pubkey_to_eth_address(pubkey: &Pubkey) -> [u8; 20] {
    let mut address = [0u8; 20];
    let pubkey_bytes = pubkey.to_bytes();
    address.copy_from_slice(&pubkey_bytes[..20]);
    address
}

/// Convert Ethereum-style address to Solana pubkey
pub fn eth_address_to_pubkey(address: &[u8; 20]) -> Result<Pubkey> {
    if address.len() != 20 {
        return Err(UniversalNftError::InvalidTargetAddress.into());
    }
    
    let mut pubkey_bytes = [0u8; 32];
    pubkey_bytes[..20].copy_from_slice(address);
    
    Ok(Pubkey::new_from_array(pubkey_bytes))
}

/// Validate revert options
pub fn validate_revert_options(revert_options: &Option<RevertOptions>) -> Result<()> {
    if let Some(options) = revert_options {
        if options.revert_message.len() > 1000 {
            return Err(UniversalNftError::InvalidRevertOptions.into());
        }
        
        if options.on_revert_gas_limit == 0 {
            return Err(UniversalNftError::InvalidRevertOptions.into());
        }
        
        // Validate revert chain and network
        validate_chain_id(options.revert_chain)?;
        validate_network_id(options.revert_network)?;
    }
    Ok(())
}

/// Check if program is paused
pub fn check_program_paused(program_state: &ProgramState) -> Result<()> {
    if program_state.is_paused {
        return Err(UniversalNftError::OperationNotSupported.into());
    }
    Ok(())
}

/// Validate cross-chain transfer data
pub fn validate_cross_chain_transfer(transfer: &CrossChainTransfer) -> Result<()> {
    validate_chain_id(transfer.target_chain)?;
    validate_network_id(transfer.target_network)?;
    validate_target_address(&transfer.target_address)?;
    validate_metadata_length(&transfer.name, &transfer.symbol, &transfer.metadata_uri)?;
    validate_creators(&transfer.creators)?;
    
    if transfer.gas_limit == 0 {
        return Err(UniversalNftError::InvalidGasLimit.into());
    }
    
    if transfer.gas_limit > DEFAULT_GAS_LIMIT {
        return Err(UniversalNftError::GasLimitTooHigh.into());
    }
    
    Ok(())
}

/// Validate ZetaChain transfer request
pub fn validate_zeta_transfer_request(request: &ZetaTransferRequest) -> Result<()> {
    validate_chain_id(request.target_chain)?;
    validate_target_address(&request.target_address)?;
    
    if request.amount != 1 {
        return Err(UniversalNftError::InvalidAmount.into());
    }
    
    if request.gas_limit == 0 {
        return Err(UniversalNftError::InvalidGasLimit.into());
    }
    
    if request.gas_limit > DEFAULT_GAS_LIMIT {
        return Err(UniversalNftError::GasLimitTooHigh.into());
    }
    
    Ok(())
}

/// Check if transfer is to ZetaChain
pub fn is_zeta_chain_transfer(target_chain: u8) -> bool {
    target_chain == CHAIN_ZETACHAIN
}

/// Check if transfer is from ZetaChain
pub fn is_zeta_chain_source(source_chain: u8) -> bool {
    source_chain == CHAIN_ZETACHAIN
}

/// Get default gas limit for chain
pub fn get_default_gas_limit(target_chain: u8) -> u64 {
    match target_chain {
        CHAIN_ZETACHAIN => DEFAULT_GAS_LIMIT,
        CHAIN_ETHEREUM | CHAIN_BASE_SEPOLIA => 300_000,
        CHAIN_POLYGON => 200_000,
        CHAIN_ARBITRUM => 500_000,
        _ => DEFAULT_GAS_LIMIT,
    }
}
