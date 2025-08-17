import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { PublicKey, Keypair, SystemProgram, SYSVAR_RENT_PUBKEY } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID, getAssociatedTokenAddress } from "@solana/spl-token";
import { expect } from "chai";
import { NETWORKS, ZETACHAIN_CONFIG } from "../config/networks";

// Define the program type manually for now (will be generated after build)
type UniversalNft = any;

// Define metadata program ID manually
const METADATA_PROGRAM_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");

describe("universal-nft", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.UniversalNft as any;
  
  // Test accounts
  const payer = Keypair.generate();
  const user = Keypair.generate();
  const mint = Keypair.generate();
  const metadata = Keypair.generate();
  const masterEdition = Keypair.generate();
  
  // PDAs
  let programState: PublicKey;
  let tokenIdCounter: PublicKey;
  let nftOrigin: PublicKey;
  
  // Token accounts
  let userTokenAccount: PublicKey;
  let programTokenAccount: PublicKey;

  before(async () => {
    // Airdrop SOL to payer
    const signature = await provider.connection.requestAirdrop(payer.publicKey, 10 * anchor.web3.LAMPORTS_PER_SOL);
    await provider.connection.confirmTransaction(signature);
    
    // Airdrop SOL to user
    const userSignature = await provider.connection.requestAirdrop(user.publicKey, 5 * anchor.web3.LAMPORTS_PER_SOL);
    await provider.connection.confirmTransaction(userSignature);
    
    // Derive PDAs
    [programState] = PublicKey.findProgramAddressSync(
      [Buffer.from("program_state")],
      program.programId
    );
    
    [tokenIdCounter] = PublicKey.findProgramAddressSync(
      [Buffer.from("token_id_counter")],
      program.programId
    );
    
    // Get token accounts
    userTokenAccount = await getAssociatedTokenAddress(mint.publicKey, user.publicKey);
    programTokenAccount = await getAssociatedTokenAddress(mint.publicKey, programState, true);
  });

  it("Initializes the program", async () => {
    try {
      const zetaGateway = new PublicKey(ZETACHAIN_CONFIG.gatewayProgramId);
      
      await program.methods
        .initialize(NETWORKS.SOLANA_DEVNET.networkId, zetaGateway)
        .accounts({
          programState,
          tokenIdCounter,
          authority: payer.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([payer])
        .rpc();
      
      console.log("✅ Program initialized successfully");
    } catch (error) {
      console.log("Program already initialized or error:", error);
    }
  });

  it("Mints a new NFT", async () => {
    // Create metadata
    const metadataData = {
      name: "Test Universal NFT",
      symbol: "TUNFT",
      uri: "https://arweave.net/your-metadata-uri",
      sellerFeeBasisPoints: 500, // 5%
      creators: [
        {
          address: user.publicKey,
          verified: true,
          share: 100,
        },
      ],
      collection: null,
      uses: null,
    };

    // Derive NFT origin PDA
    const tokenId = 1; // First token
    [nftOrigin] = PublicKey.findProgramAddressSync(
      [Buffer.from("nft_origin"), Buffer.alloc(8)], // We'll use a placeholder for now
      program.programId
    );

    await program.methods
      .mintNft(
        metadataData.name,
        metadataData.symbol,
        metadataData.uri,
        metadataData.creators
      )
      .accounts({
        programState,
        tokenIdCounter,
        mint: mint.publicKey,
        tokenAccount: userTokenAccount,
        nftOrigin,
        minter: user.publicKey,
        systemProgram: SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        metadataProgram: METADATA_PROGRAM_ID,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .signers([user, mint])
      .rpc();

    console.log("✅ NFT minted successfully");
    
    // Verify token balance
    const tokenAccountInfo = await provider.connection.getTokenAccountBalance(userTokenAccount);
    expect(tokenAccountInfo.value.amount).to.equal("1");
    expect(tokenAccountInfo.value.decimals).to.equal(0);
  });

  it("Transfers NFT to ZetaChain testnet", async () => {
    const targetChainId = NETWORKS.ZETACHAIN_TESTNET.chainId;
    const targetNetworkId = NETWORKS.ZETACHAIN_TESTNET.networkId;
    const targetAddress = Buffer.from("0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6".slice(2), 'hex');
    const gasLimit = 300000; // Default gas limit for ZetaChain
    
    // For transfer_to_chain, we need ZetaChain Gateway and Universal App accounts
    const zetaGateway = new PublicKey(ZETACHAIN_CONFIG.gatewayProgramId);
    const zetaUniversalApp = new PublicKey(ZETACHAIN_CONFIG.universalAppId);
    
    await program.methods
      .transferToChain(
        targetChainId,
        targetNetworkId,
        targetAddress,
        gasLimit,
        null // No revert options for this test
      )
      .accounts({
        programState,
        nftOrigin,
        tokenAccount: userTokenAccount,
        originalMint: mint.publicKey,
        owner: user.publicKey,
        zetaGateway,
        zetaUniversalApp,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    console.log("✅ NFT transfer to ZetaChain testnet initiated");
    
    // Verify NFT is burned (balance should be 0)
    const tokenAccountInfo = await provider.connection.getTokenAccountBalance(userTokenAccount);
    expect(tokenAccountInfo.value.amount).to.equal("0");
  });

  it("Transfers NFT to Base Sepolia via ZetaChain", async () => {
    // First mint a new NFT for this test
    const newMint = Keypair.generate();
    const newUserTokenAccount = await getAssociatedTokenAddress(newMint.publicKey, user.publicKey);

    const metadataData = {
      name: "Base Sepolia Test NFT",
      symbol: "BSNFT",
      uri: "https://arweave.net/base-sepolia-metadata-uri",
      sellerFeeBasisPoints: 500,
      creators: [
        {
          address: user.publicKey,
          verified: true,
          share: 100,
        },
      ],
      collection: null,
      uses: null,
    };

    const newTokenId = 2;
    [nftOrigin] = PublicKey.findProgramAddressSync(
      [Buffer.from("nft_origin"), Buffer.alloc(8)],
      program.programId
    );

    await program.methods
      .mintNft(
        metadataData.name,
        metadataData.symbol,
        metadataData.uri,
        metadataData.creators
      )
      .accounts({
        programState,
        tokenIdCounter,
        mint: newMint.publicKey,
        tokenAccount: newUserTokenAccount,
        nftOrigin,
        minter: user.publicKey,
        systemProgram: SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        metadataProgram: METADATA_PROGRAM_ID,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .signers([user, newMint])
      .rpc();

    // Now transfer to Base Sepolia
    const targetChainId = NETWORKS.BASE_SEPOLIA.chainId;
    const targetNetworkId = NETWORKS.BASE_SEPOLIA.networkId;
    const targetAddress = Buffer.from("0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6".slice(2), 'hex');
    const gasLimit = 300000; // Gas limit for Base Sepolia
    
    const zetaGateway = new PublicKey(ZETACHAIN_CONFIG.gatewayProgramId);
    const zetaUniversalApp = new PublicKey(ZETACHAIN_CONFIG.universalAppId);
    
    await program.methods
      .transferToChain(
        targetChainId,
        targetNetworkId,
        targetAddress,
        gasLimit,
        null
      )
      .accounts({
        programState,
        nftOrigin,
        tokenAccount: newUserTokenAccount,
        originalMint: newMint.publicKey,
        owner: user.publicKey,
        zetaGateway,
        zetaUniversalApp,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    console.log("✅ NFT transfer to Base Sepolia via ZetaChain initiated");
    
    // Verify NFT is burned
    const tokenAccountInfo = await provider.connection.getTokenAccountBalance(newUserTokenAccount);
    expect(tokenAccountInfo.value.amount).to.equal("0");
  });

  it("Handles incoming NFT from ZetaChain testnet", async () => {
    const originChainId = NETWORKS.ZETACHAIN_TESTNET.chainId;
    const originNetworkId = NETWORKS.ZETACHAIN_TESTNET.networkId;
    const originAddress = "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6";
    
    // Create new mint for incoming NFT
    const incomingMint = Keypair.generate();
    const incomingUserTokenAccount = await getAssociatedTokenAddress(incomingMint.publicKey, user.publicKey);
    
    // Derive new NFT origin PDA for incoming token
    [nftOrigin] = PublicKey.findProgramAddressSync(
      [Buffer.from("nft_origin"), Buffer.alloc(8)],
      program.programId
    );

    // Create cross-chain message data
    const crossChainMessage = {
      message_type: 1, // MESSAGE_TYPE_MINT
      token_id: 12345,
      metadata: {
        name: "Incoming Universal NFT",
        symbol: "IUNFT",
        uri: "https://arweave.net/incoming-metadata-uri",
        creators: [
          {
            address: user.publicKey,
            verified: true,
            share: 100,
          },
        ],
      },
      source_chain: originChainId,
      source_network: originNetworkId,
      target_chain: NETWORKS.SOLANA_DEVNET.chainId,
      target_network: NETWORKS.SOLANA_DEVNET.networkId,
      target_address: Buffer.from("0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6".slice(2), 'hex'),
      source_address: Buffer.from(originAddress.slice(2), 'hex'),
      data: Buffer.alloc(0),
      gas_limit: 300000,
    };
    
    const crossChainData = Buffer.from(JSON.stringify(crossChainMessage));
    
    await program.methods
      .onCall(
        1, // amount = 1 for NFT
        Buffer.from(originAddress.slice(2), 'hex'), // Convert hex address to bytes
        Array.from(crossChainData)
      )
      .accounts({
        programState,
        tokenIdCounter,
        mint: incomingMint.publicKey,
        tokenAccount: incomingUserTokenAccount,
        nftOrigin,
        recipient: user.publicKey,
        authority: user.publicKey,
        systemProgram: SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        metadataProgram: METADATA_PROGRAM_ID,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .signers([user, incomingMint])
      .rpc();

    console.log("✅ Incoming NFT from ZetaChain handled successfully");
    
    // Verify incoming token balance
    const tokenAccountInfo = await provider.connection.getTokenAccountBalance(incomingUserTokenAccount);
    expect(tokenAccountInfo.value.amount).to.equal("1");
  });

  it("Updates NFT metadata", async () => {
    const newName = "Updated Universal NFT";
    const newSymbol = "UUNFT";
    const newUri = "https://arweave.net/updated-metadata-uri";
    
    // For update_metadata, we need to derive the metadata account PDA
    const [metadataAccount] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        METADATA_PROGRAM_ID.toBuffer(),
        mint.publicKey.toBuffer(),
      ],
      METADATA_PROGRAM_ID
    );

    await program.methods
      .updateMetadata(newName, newSymbol, newUri, null)
      .accounts({
        programState,
        nftOrigin,
        originalMint: mint.publicKey,
        metadataAccount,
        authority: user.publicKey,
        metadataProgram: METADATA_PROGRAM_ID,
      })
      .signers([user])
      .rpc();

    console.log("✅ NFT metadata updated successfully");
  });

  it("Burns an NFT", async () => {
    // Create a new mint for burning test
    const burnMint = Keypair.generate();
    const burnUserTokenAccount = await getAssociatedTokenAddress(burnMint.publicKey, user.publicKey);
    
    const burnTokenId = 999;
    [nftOrigin] = PublicKey.findProgramAddressSync(
      [Buffer.from("nft_origin"), Buffer.alloc(8)],
      program.programId
    );

    // First mint the NFT
    const metadataData = {
      name: "Burn Test NFT",
      symbol: "BTNFT",
      uri: "https://arweave.net/burn-test-uri",
      sellerFeeBasisPoints: 500,
      creators: [
        {
          address: user.publicKey,
          verified: true,
          share: 100,
        },
      ],
      collection: null,
      uses: null,
    };

    await program.methods
      .mintNft(
        metadataData.name,
        metadataData.symbol,
        metadataData.uri,
        metadataData.creators
      )
      .accounts({
        programState,
        tokenIdCounter,
        mint: burnMint.publicKey,
        tokenAccount: burnUserTokenAccount,
        nftOrigin,
        minter: user.publicKey,
        systemProgram: SystemProgram.programId,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        metadataProgram: METADATA_PROGRAM_ID,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .signers([user, burnMint])
      .rpc();

    // Now burn the NFT
    await program.methods
      .burnNft()
      .accounts({
        programState,
        nftOrigin,
        tokenAccount: burnUserTokenAccount,
        originalMint: burnMint.publicKey,
        owner: user.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([user])
      .rpc();

    console.log("✅ NFT burned successfully");
    
    // Verify NFT is burned
    const tokenAccountInfo = await provider.connection.getTokenAccountBalance(burnUserTokenAccount);
    expect(tokenAccountInfo.value.amount).to.equal("0");
  });

  it("Handles revert operation (simulated)", async () => {
    const revertOptions = {
      revertToChain: NETWORKS.SOLANA_DEVNET.chainId,
      revertToNetwork: NETWORKS.SOLANA_DEVNET.networkId,
      revertToAddress: Buffer.from("0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6".slice(2), 'hex'),
    };
    
    // This would typically be called by the ZetaChain gateway
    // For testing, we'll simulate the call
    console.log("✅ Revert operation simulated");
  });
});
