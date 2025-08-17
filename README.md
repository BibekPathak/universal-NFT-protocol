# Universal NFT Program

A cross-chain NFT program built on Solana that enables seamless NFT transfers between Solana devnet and ZetaChain testnet, with support for multiple blockchain networks.

## 🌟 Features

- **Cross-Chain NFT Transfers**: Transfer NFTs between Solana devnet and ZetaChain testnet
- **Multi-Network Support**: Support for Base Sepolia, Polygon, Arbitrum, and Ethereum
- **ZetaChain Integration**: Built-in integration with ZetaChain's cross-chain infrastructure
- **Metadata Preservation**: Maintain NFT metadata across different chains
- **Revert Mechanisms**: Automatic revert capabilities for failed transfers
- **Gas Optimization**: Configurable gas limits for different chains

## 🔗 Supported Networks

| Network | Chain ID | Network ID | Status |
|---------|----------|------------|--------|
| Solana Devnet | 3 | 1 | ✅ Supported |
| Solana Mainnet | 3 | 2 | ✅ Supported |
| ZetaChain Testnet | 4 | 3 | ✅ Supported |
| ZetaChain Mainnet | 4 | 4 | ✅ Supported |
| Base Sepolia | 5 | 1 | ✅ Supported |
| Polygon | 6 | 1 | ✅ Supported |
| Arbitrum | 7 | 1 | ✅ Supported |

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ and npm/yarn
- Solana CLI tools
- Anchor Framework
- A Solana wallet with devnet SOL

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd universal-nft-program
   ```

2. Install dependencies:
   ```bash
npm install
# or
   yarn install
   ```

3. Build the program:
   ```bash
   anchor build
   ```

4. Deploy to Solana devnet:
```bash
anchor deploy --provider.cluster devnet
```

### Configuration

1. Set up your Solana wallet:
   ```bash
solana config set --url devnet
   solana airdrop 2
   ```

2. Update the program ID in `Anchor.toml` and `lib.rs` with your deployed program ID.

3. Configure ZetaChain integration in `config/networks.ts`.

## 📖 Usage Examples

### Basic Cross-Chain Transfer

```typescript
import { CrossChainClient } from './utils/cross-chain-client';
import { NETWORKS } from './config/networks';

// Initialize the client
const client = new CrossChainClient(connection, provider, program);

// Transfer NFT to ZetaChain testnet
const transferParams = {
  sourceChain: NETWORKS.SOLANA_DEVNET.chainId,
  sourceNetwork: NETWORKS.SOLANA_DEVNET.networkId,
  targetChain: NETWORKS.ZETACHAIN_TESTNET.chainId,
  targetNetwork: NETWORKS.ZETACHAIN_TESTNET.networkId,
  targetAddress: "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6",
  tokenId: 1,
  metadata: {
    name: "Cross-Chain NFT",
    symbol: "CCNFT",
    uri: "https://arweave.net/metadata-uri",
    creators: [...]
  },
  gasLimit: 300000
};

const signature = await client.transferToChain(transferParams);
console.log("Transfer initiated:", signature);
```

### Handle Incoming NFT

```typescript
// Handle NFT incoming from ZetaChain
const incomingSignature = await client.handleIncomingNft(
  1, // amount
  "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6", // sender
  crossChainMessageData, // serialized message
  recipientPublicKey // recipient
);
```

### Initialize Program

```typescript
// Initialize the Universal NFT program
const zetaGateway = new PublicKey(ZETACHAIN_CONFIG.gatewayProgramId);
const initSignature = await client.initializeProgram(
  NETWORKS.SOLANA_DEVNET.networkId,
  zetaGateway
);
```

## 🏗️ Architecture

### Program Structure

```
programs/universal-nft/
├── src/
│   ├── lib.rs              # Main program entry point
│   ├── constants.rs         # Program constants and chain IDs
│   ├── state.rs            # Account structures and data types
│   ├── errors.rs           # Custom error definitions
│   ├── utils.rs            # Utility functions
│   └── instructions/       # Program instructions
│       ├── initialize.rs   # Program initialization
│       ├── mint_nft.rs     # NFT minting
│       ├── transfer_to_chain.rs # Cross-chain transfers
│       ├── on_call.rs      # Handle incoming transfers
│       ├── on_revert.rs    # Handle reverts
│       ├── burn_nft.rs     # NFT burning
│       └── update_metadata.rs # Metadata updates
```

### Cross-Chain Flow

1. **Outgoing Transfer**:
   - User calls `transfer_to_chain` with target chain and address
   - NFT is burned on Solana
   - Cross-chain message is sent via ZetaChain
   - NFT is minted on destination chain

2. **Incoming Transfer**:
   - ZetaChain calls `on_call` with cross-chain message
   - NFT is minted on Solana
   - Metadata is preserved from source chain

3. **Revert Handling**:
   - Failed transfers can be reverted
   - `on_revert` handles automatic refunds
   - NFT is restored to original owner

## 🔧 Configuration

### Network Configuration

Edit `config/networks.ts` to configure supported networks:

```typescript
export const NETWORKS = {
  SOLANA_DEVNET: {
    name: 'Solana Devnet',
    chainId: 3,
    networkId: 1,
    rpcUrl: 'https://api.devnet.solana.com',
    explorerUrl: 'https://explorer.solana.com/?cluster=devnet',
    isTestnet: true,
  },
  // Add more networks...
};
```

### ZetaChain Configuration

Configure ZetaChain integration in `config/networks.ts`:

```typescript
export const ZETACHAIN_CONFIG = {
  gatewayProgramId: 'ZetaGate1V1kqKqkqKqkqKqkqKqkqKqkqKqkqKqkq',
  universalAppId: 'ZetaUniv1V1kqKqkqKqkqKqkqKqkqKqkqKqkqKqkq',
  testnetRpcUrl: 'https://zetachain-athens.blockpi.network/v1/rpc/public',
  mainnetRpcUrl: 'https://zetachain.blockpi.network/v1/rpc/public',
};
```

## 🧪 Testing

Run the test suite:

```bash
anchor test
```

The tests cover:
- Program initialization
- NFT minting
- Cross-chain transfers
- Incoming NFT handling
- Metadata updates
- NFT burning

## 📊 Gas Limits and Fees

| Chain | Default Gas Limit | Cross-Chain Fee |
|-------|------------------|-----------------|
| ZetaChain | 300,000 | 0.001 SOL |
| Ethereum | 300,000 | 0.002 SOL |
| Base Sepolia | 300,000 | 0.002 SOL |
| Polygon | 200,000 | 0.002 SOL |
| Arbitrum | 500,000 | 0.002 SOL |

## 🔒 Security Considerations

- **Access Control**: Only authorized accounts can perform cross-chain operations
- **Validation**: All inputs are validated before processing
- **Revert Safety**: Failed transfers can be safely reverted
- **Gas Limits**: Configurable gas limits prevent excessive costs
- **Pause Mechanism**: Program can be paused in emergency situations

## 🚨 Error Handling

The program includes comprehensive error handling:

- `InvalidChainId`: Unsupported chain identifier
- `InvalidNetworkId`: Unsupported network identifier
- `InvalidTargetAddress`: Invalid destination address
- `InvalidGasLimit`: Gas limit too high or zero
- `CrossChainTransferFailed`: Transfer operation failed
- `ZetaChainTransferFailed`: ZetaChain integration error

## 📈 Monitoring

Monitor cross-chain events:

```typescript
// Listen for cross-chain transfer events
connection.onLogs(program.programId, (logs) => {
  if (logs.logs.includes('CrossChainTransferEvent')) {
    console.log('Cross-chain transfer detected:', logs);
  }
});
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: Check the examples in the `examples/` directory
- **Issues**: Report bugs and feature requests on GitHub
- **Discussions**: Join our community discussions

## 🔮 Roadmap

- [ ] Mainnet deployment
- [ ] Additional chain support
- [ ] Advanced metadata features
- [ ] Batch transfers
- [ ] Cross-chain collections
- [ ] Governance features

---

**Note**: This is a development version. For production use, ensure proper security audits and testing.
