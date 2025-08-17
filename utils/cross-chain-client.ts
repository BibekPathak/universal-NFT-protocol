import { Connection, PublicKey, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import { Program, AnchorProvider, web3 } from '@coral-xyz/anchor';
import { NETWORKS, ZETACHAIN_CONFIG, getGasLimitForChain } from '../config/networks';
import { ethers } from 'ethers';

export interface CrossChainTransferParams {
  sourceChain: number;
  sourceNetwork: number;
  targetChain: number;
  targetNetwork: number;
  targetAddress: string;
  tokenId: number;
  metadata: {
    name: string;
    symbol: string;
    uri: string;
    creators?: any[];
  };
  gasLimit?: number;
  revertOptions?: {
    revertAddress: string;
    abortAddress: string;
    callOnRevert: boolean;
    revertMessage: string;
    onRevertGasLimit: number;
    revertChain: number;
    revertNetwork: number;
  };
}

export class CrossChainClient {
  private solanaConnection: Connection;
  private solanaProvider: AnchorProvider;
  private program: Program;
  private zetaProvider?: ethers.providers.JsonRpcProvider;

  constructor(
    solanaConnection: Connection,
    solanaProvider: AnchorProvider,
    program: Program,
    zetaRpcUrl?: string
  ) {
    this.solanaConnection = solanaConnection;
    this.solanaProvider = solanaProvider;
    this.program = program;
    
    if (zetaRpcUrl) {
      this.zetaProvider = new ethers.providers.JsonRpcProvider(zetaRpcUrl);
    }
  }

  /**
   * Transfer NFT from Solana to another chain via ZetaChain
   */
  async transferToChain(params: CrossChainTransferParams): Promise<string> {
    const {
      targetChain,
      targetNetwork,
      targetAddress,
      tokenId,
      metadata,
      gasLimit,
      revertOptions
    } = params;

    // Validate parameters
    this.validateTransferParams(params);

    // Get gas limit
    const finalGasLimit = gasLimit || getGasLimitForChain(targetChain);

    // Convert target address to bytes
    const targetAddressBytes = this.hexToBytes(targetAddress);

    // Get program state and NFT origin accounts
    const [programState] = PublicKey.findProgramAddressSync(
      [Buffer.from('program_state')],
      this.program.programId
    );

    const [nftOrigin] = PublicKey.findProgramAddressSync(
      [Buffer.from('nft_origin'), Buffer.alloc(8)],
      this.program.programId
    );

    // Get ZetaChain gateway and universal app addresses
    const zetaGateway = new PublicKey(ZETACHAIN_CONFIG.gatewayProgramId);
    const zetaUniversalApp = new PublicKey(ZETACHAIN_CONFIG.universalAppId);

    // Create transfer transaction
    const tx = await this.program.methods
      .transferToChain(
        targetChain,
        targetNetwork,
        targetAddressBytes,
        finalGasLimit,
        revertOptions
      )
      .accounts({
        programState,
        nftOrigin,
        tokenAccount: new PublicKey(''), // Will be filled by the program
        originalMint: new PublicKey(''), // Will be filled by the program
        owner: this.solanaProvider.wallet.publicKey,
        zetaGateway,
        zetaUniversalApp,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
        systemProgram: web3.SystemProgram.programId,
      })
      .transaction();

    // Send and confirm transaction
    const signature = await sendAndConfirmTransaction(
      this.solanaConnection,
      tx,
      [this.solanaProvider.wallet as any]
    );

    return signature;
  }

  /**
   * Handle incoming NFT from another chain
   */
  async handleIncomingNft(
    amount: number,
    sender: string,
    data: Buffer,
    recipient: PublicKey
  ): Promise<string> {
    // Validate parameters
    if (amount !== 1) {
      throw new Error('Amount must be 1 for NFTs');
    }

    if (!sender || sender === '0x0000000000000000000000000000000000000000') {
      throw new Error('Invalid sender address');
    }

    // Get program accounts
    const [programState] = PublicKey.findProgramAddressSync(
      [Buffer.from('program_state')],
      this.program.programId
    );

    const [tokenIdCounter] = PublicKey.findProgramAddressSync(
      [Buffer.from('token_id_counter')],
      this.program.programId
    );

    // Create new mint for incoming NFT
    const mint = web3.Keypair.generate();
    const [nftOrigin] = PublicKey.findProgramAddressSync(
      [Buffer.from('nft_origin'), Buffer.alloc(8)],
      this.program.programId
    );

    // Convert sender address to bytes
    const senderBytes = this.hexToBytes(sender);

    // Create incoming NFT transaction
    const tx = await this.program.methods
      .onCall(amount, senderBytes, Array.from(data))
      .accounts({
        programState,
        tokenIdCounter,
        mint: mint.publicKey,
        tokenAccount: new PublicKey(''), // Will be filled by the program
        nftOrigin,
        recipient,
        authority: this.solanaProvider.wallet.publicKey,
        systemProgram: web3.SystemProgram.programId,
        tokenProgram: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
        associatedTokenProgram: new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'),
        metadataProgram: new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s'),
        rent: web3.SYSVAR_RENT_PUBKEY,
      })
      .signers([mint])
      .transaction();

    // Send and confirm transaction
    const signature = await sendAndConfirmTransaction(
      this.solanaConnection,
      tx,
      [this.solanaProvider.wallet as any, mint]
    );

    return signature;
  }

  /**
   * Initialize the Universal NFT program
   */
  async initializeProgram(
    currentNetwork: number,
    zetaGateway: PublicKey
  ): Promise<string> {
    // Get program accounts
    const [programState] = PublicKey.findProgramAddressSync(
      [Buffer.from('program_state')],
      this.program.programId
    );

    const [tokenIdCounter] = PublicKey.findProgramAddressSync(
      [Buffer.from('token_id_counter')],
      this.program.programId
    );

    // Create initialization transaction
    const tx = await this.program.methods
      .initialize(currentNetwork, zetaGateway)
      .accounts({
        programState,
        tokenIdCounter,
        authority: this.solanaProvider.wallet.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .transaction();

    // Send and confirm transaction
    const signature = await sendAndConfirmTransaction(
      this.solanaConnection,
      tx,
      [this.solanaProvider.wallet as any]
    );

    return signature;
  }

  /**
   * Validate transfer parameters
   */
  private validateTransferParams(params: CrossChainTransferParams): void {
    const { sourceChain, sourceNetwork, targetChain, targetNetwork, targetAddress } = params;

    // Validate chains
    if (!this.isValidChainId(sourceChain)) {
      throw new Error(`Invalid source chain ID: ${sourceChain}`);
    }

    if (!this.isValidChainId(targetChain)) {
      throw new Error(`Invalid target chain ID: ${targetChain}`);
    }

    // Validate networks
    if (!this.isValidNetworkId(sourceNetwork)) {
      throw new Error(`Invalid source network ID: ${sourceNetwork}`);
    }

    if (!this.isValidNetworkId(targetNetwork)) {
      throw new Error(`Invalid target network ID: ${targetNetwork}`);
    }

    // Validate target address
    if (!this.isValidAddress(targetAddress)) {
      throw new Error(`Invalid target address: ${targetAddress}`);
    }

    // Validate metadata
    if (!params.metadata.name || params.metadata.name.length > 32) {
      throw new Error('Invalid metadata name');
    }

    if (!params.metadata.symbol || params.metadata.symbol.length > 10) {
      throw new Error('Invalid metadata symbol');
    }

    if (!params.metadata.uri || params.metadata.uri.length > 200) {
      throw new Error('Invalid metadata URI');
    }
  }

  /**
   * Convert hex string to bytes
   */
  private hexToBytes(hex: string): number[] {
    if (hex.startsWith('0x')) {
      hex = hex.slice(2);
    }
    
    const bytes = new Array(20);
    for (let i = 0; i < 20; i++) {
      bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
    }
    return bytes;
  }

  /**
   * Validate chain ID
   */
  private isValidChainId(chainId: number): boolean {
    return Object.values(NETWORKS).some(network => network.chainId === chainId);
  }

  /**
   * Validate network ID
   */
  private isValidNetworkId(networkId: number): boolean {
    return Object.values(NETWORKS).some(network => network.networkId === networkId);
  }

  /**
   * Validate Ethereum-style address
   */
  private isValidAddress(address: string): boolean {
    try {
      return ethers.utils.isAddress(address);
    } catch {
      return false;
    }
  }
}
