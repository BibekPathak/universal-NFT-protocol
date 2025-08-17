import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair, SystemProgram, SYSVAR_RENT_PUBKEY } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID, getAssociatedTokenAddress } from "@solana/spl-token";

// Define the program type manually for now (will be generated after build)
type UniversalNft = any;

// Define metadata program ID manually
const METADATA_PROGRAM_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");

/**
 * Basic usage example for the Universal NFT Program
 * This example demonstrates the complete lifecycle of an NFT:
 * 1. Initialize the program
 * 2. Mint an NFT
 * 3. Transfer it to another chain
 * 4. Handle incoming NFT from another chain
 */

export class UniversalNftExample {
  private program: any;
  private provider: anchor.AnchorProvider;
  
  // Program accounts
  private programStatePda: PublicKey;
  private tokenIdCounterPda: PublicKey;
  
  // User accounts
  private authority: Keypair;
  private user: Keypair;
  
  constructor(program: any, provider: anchor.AnchorProvider) {
    this.program = program;
    this.provider = provider;
    
    // Generate keypairs for testing
    this.authority = Keypair.generate();
    this.user = Keypair.generate();
    
    // Derive PDAs
    [this.programStatePda] = PublicKey.findProgramAddressSync(
      [Buffer.from("program_state")],
      program.programId
    );
    
    [this.tokenIdCounterPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("token_id_counter")],
      program.programId
    );
  }
  
  /**
   * Initialize the program
   */
  async initialize(): Promise<void> {
    console.log("🚀 Initializing Universal NFT Program...");
    
    try {
      // Airdrop SOL to authority
      const signature = await this.provider.connection.requestAirdrop(
        this.authority.publicKey,
        2 * anchor.web3.LAMPORTS_PER_SOL
      );
      await this.provider.connection.confirmTransaction(signature);
      
      // Initialize program
      await this.program.methods
        .initialize()
        .accounts({
          programState: this.programStatePda,
          tokenIdCounter: this.tokenIdCounterPda,
          authority: this.authority.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([this.authority])
        .rpc();
      
      console.log("✅ Program initialized successfully!");
      console.log("   Authority:", this.authority.publicKey.toString());
      console.log("   Program State:", this.programStatePda.toString());
      
    } catch (error) {
      console.error("❌ Failed to initialize program:", error);
      throw error;
    }
  }
  
  /**
   * Mint a new NFT
   */
  async mintNft(
    name: string,
    symbol: string,
    uri: string
  ): Promise<{ mint: PublicKey; tokenAccount: PublicKey; nftOrigin: PublicKey }> {
    console.log(`🎨 Minting NFT: ${name} (${symbol})`);
    
    try {
      // Generate mint keypair
      const mint = Keypair.generate();
      
      // Derive token account
      const tokenAccount = await getAssociatedTokenAddress(mint.publicKey, this.user.publicKey);
      
      // Derive NFT origin PDA (placeholder token ID)
      const [nftOrigin] = PublicKey.findProgramAddressSync(
        [Buffer.from("nft_origin"), Buffer.alloc(8)],
        this.program.programId
      );
      
      // Airdrop SOL to user
      const signature = await this.provider.connection.requestAirdrop(
        this.user.publicKey,
        1 * anchor.web3.LAMPORTS_PER_SOL
      );
      await this.provider.connection.confirmTransaction(signature);
      
      // Mint NFT
      await this.program.methods
        .mintNft(name, symbol, uri, null)
        .accounts({
          programState: this.programStatePda,
          tokenIdCounter: this.tokenIdCounterPda,
          mint: mint.publicKey,
          tokenAccount: tokenAccount,
          nftOrigin: nftOrigin,
          minter: this.user.publicKey,
          systemProgram: SystemProgram.programId,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          metadataProgram: METADATA_PROGRAM_ID,
          rent: SYSVAR_RENT_PUBKEY,
        })
        .signers([this.user, mint])
        .rpc();
      
      console.log("✅ NFT minted successfully!");
      console.log("   Mint:", mint.publicKey.toString());
      console.log("   Token Account:", tokenAccount.toString());
      console.log("   Owner:", this.user.publicKey.toString());
      
      return { mint: mint.publicKey, tokenAccount, nftOrigin };
      
    } catch (error) {
      console.error("❌ Failed to mint NFT:", error);
      throw error;
    }
  }
  
  /**
   * Transfer NFT to another chain
   */
  async transferToChain(
    mint: PublicKey,
    tokenAccount: PublicKey,
    nftOrigin: PublicKey,
    targetChain: number,
    targetAddress: Uint8Array
  ): Promise<void> {
    console.log(`🌐 Transferring NFT to chain ${targetChain}...`);
    
    try {
      await this.program.methods
        .transferToChain(targetChain, targetAddress, null)
        .accounts({
          programState: this.programStatePda,
          nftOrigin: nftOrigin,
          tokenAccount: tokenAccount,
          originalMint: mint,
          owner: this.user.publicKey,
          zetaGateway: PublicKey.default, // Placeholder
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([this.user])
        .rpc();
      
      console.log("✅ NFT transferred successfully!");
      console.log("   Target Chain:", targetChain);
      console.log("   Target Address:", Buffer.from(targetAddress).toString('hex'));
      
    } catch (error) {
      console.error("❌ Failed to transfer NFT:", error);
      throw error;
    }
  }
  
  /**
   * Handle incoming NFT from another chain
   */
  async handleIncomingNft(
    recipient: PublicKey,
    tokenId: number,
    metadata: { name: string; symbol: string; uri: string }
  ): Promise<{ mint: PublicKey; tokenAccount: PublicKey }> {
    console.log(`📥 Processing incoming NFT: ${metadata.name}`);
    
    try {
      // Generate new mint for incoming NFT
      const mint = Keypair.generate();
      
      // Derive token account
      const tokenAccount = await getAssociatedTokenAddress(mint.publicKey, recipient);
      
      // Create cross-chain message data
      const crossChainMessage = {
        messageType: 1, // MINT
        tokenId: tokenId,
        metadata: metadata,
        targetChain: 3, // Solana
        targetAddress: new Uint8Array(20).fill(0),
        data: Buffer.alloc(0),
      };
      
      const messageData = Buffer.from(JSON.stringify(crossChainMessage));
      
      // Process incoming NFT
      await this.program.methods
        .onCall(
          1, // amount = 1 for NFT
          new Uint8Array(20).fill(1), // Sender (ZetaChain)
          messageData
        )
        .accounts({
          programState: this.programStatePda,
          tokenIdCounter: this.tokenIdCounterPda,
          mint: mint.publicKey,
          tokenAccount: tokenAccount,
          nftOrigin: PublicKey.default, // This should be derived properly in real usage
          recipient: recipient,
          authority: this.authority.publicKey,
          systemProgram: SystemProgram.programId,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          metadataProgram: METADATA_PROGRAM_ID,
          rent: SYSVAR_RENT_PUBKEY,
        })
        .signers([this.authority, mint])
        .rpc();
      
      console.log("✅ Incoming NFT processed successfully!");
      console.log("   Mint:", mint.publicKey.toString());
      console.log("   Recipient:", recipient.toString());
      
      return { mint: mint.publicKey, tokenAccount };
      
    } catch (error) {
      console.error("❌ Failed to process incoming NFT:", error);
      throw error;
    }
  }
  
  /**
   * Update NFT metadata
   */
  async updateMetadata(
    mint: PublicKey,
    nftOrigin: PublicKey,
    newName?: string,
    newSymbol?: string,
    newUri?: string
  ): Promise<void> {
    console.log("🔄 Updating NFT metadata...");
    
    try {
      // Derive metadata account
      const [metadataAccount] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("metadata"),
          METADATA_PROGRAM_ID.toBuffer(),
          mint.toBuffer(),
        ],
        METADATA_PROGRAM_ID
      );
      
      await this.program.methods
        .updateMetadata(newName, newSymbol, newUri, null)
        .accounts({
          programState: this.programStatePda,
          nftOrigin: nftOrigin,
          originalMint: mint,
          metadataAccount: metadataAccount,
          authority: this.authority.publicKey,
          metadataProgram: METADATA_PROGRAM_ID,
        })
        .signers([this.authority])
        .rpc();
      
      console.log("✅ Metadata updated successfully!");
      if (newName) console.log("   New Name:", newName);
      if (newSymbol) console.log("   New Symbol:", newSymbol);
      if (newUri) console.log("   New URI:", newUri);
      
    } catch (error) {
      console.error("❌ Failed to update metadata:", error);
      throw error;
    }
  }
  
  /**
   * Run complete example workflow
   */
  async runCompleteExample(): Promise<void> {
    console.log("🎬 Starting Universal NFT Program Example...\n");
    
    try {
      // 1. Initialize program
      await this.initialize();
      console.log("");
      
      // 2. Mint NFT
      const { mint, tokenAccount, nftOrigin } = await this.mintNft(
        "Universal NFT #1",
        "UNFT",
        "https://example.com/metadata1.json"
      );
      console.log("");
      
      // 3. Transfer to Ethereum
      await this.transferToChain(
        mint,
        tokenAccount,
        nftOrigin,
        1, // Ethereum
        new Uint8Array(20).fill(1)
      );
      console.log("");
      
      // 4. Handle incoming NFT from BNB
      await this.handleIncomingNft(
        this.user.publicKey,
        12345,
        {
          name: "Cross-Chain NFT",
          symbol: "CCNFT",
          uri: "https://example.com/cross-chain.json"
        }
      );
      console.log("");
      
      // 5. Update metadata
      await this.updateMetadata(
        mint,
        nftOrigin,
        "Updated Universal NFT",
        "UUNFT",
        "https://example.com/updated-metadata.json"
      );
      console.log("");
      
      console.log("🎉 Complete example workflow finished successfully!");
      
    } catch (error) {
      console.error("💥 Example workflow failed:", error);
      throw error;
    }
  }
}

// Example usage
async function main() {
  // This would be set up in your actual application
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  
  const program = anchor.workspace.UniversalNft as any;
  
  const example = new UniversalNftExample(program, provider);
  await example.runCompleteExample();
}

// Run if this file is executed directly
if (require.main === module) {
  main().catch(console.error);
}
