use anchor_lang::prelude::*;

#[error_code]
pub enum UniversalNftError {
    #[msg("Invalid chain identifier")]
    InvalidChainId,
    
    #[msg("Invalid network identifier")]
    InvalidNetworkId,
    
    #[msg("Invalid target address")]
    InvalidTargetAddress,
    
    #[msg("NFT not found")]
    NftNotFound,
    
    #[msg("Insufficient balance")]
    InsufficientBalance,
    
    #[msg("Invalid metadata")]
    InvalidMetadata,
    
    #[msg("Metadata too long")]
    MetadataTooLong,
    
    #[msg("Invalid creator")]
    InvalidCreator,
    
    #[msg("Unauthorized operation")]
    Unauthorized,
    
    #[msg("Invalid token ID")]
    InvalidTokenId,
    
    #[msg("Cross-chain transfer failed")]
    CrossChainTransferFailed,
    
    #[msg("Invalid revert options")]
    InvalidRevertOptions,
    
    #[msg("Program not initialized")]
    ProgramNotInitialized,
    
    #[msg("Invalid PDA derivation")]
    InvalidPdaDerivation,
    
    #[msg("Token account mismatch")]
    TokenAccountMismatch,
    
    #[msg("Mint account mismatch")]
    MintAccountMismatch,
    
    #[msg("Metadata account mismatch")]
    MetadataAccountMismatch,
    
    #[msg("Invalid amount")]
    InvalidAmount,
    
    #[msg("Invalid sender")]
    InvalidSender,
    
    #[msg("Invalid data")]
    InvalidData,
    
    #[msg("Operation not supported")]
    OperationNotSupported,
    
    #[msg("Fee too low")]
    FeeTooLow,
    
    #[msg("Maximum creators exceeded")]
    MaxCreatorsExceeded,
    
    #[msg("Invalid URI")]
    InvalidUri,
    
    #[msg("Invalid name")]
    InvalidName,
    
    #[msg("Invalid symbol")]
    InvalidSymbol,
    
    #[msg("Name too long")]
    NameTooLong,
    
    #[msg("Symbol too long")]
    SymbolTooLong,
    
    #[msg("URI too long")]
    UriTooLong,
    
    #[msg("Invalid gas limit")]
    InvalidGasLimit,
    
    #[msg("Gas limit too high")]
    GasLimitTooHigh,
    
    #[msg("ZetaChain transfer failed")]
    ZetaChainTransferFailed,
    
    #[msg("Invalid ZetaChain gateway")]
    InvalidZetaGateway,
    
    #[msg("Invalid ZetaChain app address")]
    InvalidZetaAppAddress,
    
    #[msg("Cross-chain message too large")]
    CrossChainMessageTooLarge,
    
    #[msg("Invalid cross-chain message")]
    InvalidCrossChainMessage,
    
    #[msg("Revert operation failed")]
    RevertOperationFailed,
    
    #[msg("Invalid revert chain")]
    InvalidRevertChain,
    
    #[msg("Invalid revert network")]
    InvalidRevertNetwork,
}
