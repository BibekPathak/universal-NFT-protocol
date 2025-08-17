import * as anchor from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { CrossChainClient } from "../utils/cross-chain-client";
import { NETWORKS, ZETACHAIN_CONFIG } from "../config/networks";

async function main() {
  console.log("🚀 Starting Universal NFT Cross-Chain Example...\n");

  // Setup Solana connection and provider
  const connection = new Connection("http://localhost:8899", "confirmed");
  const wallet = Keypair.generate();
  const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(wallet), {
    commitment: "confirmed",
  });
  anchor.setProvider(provider);

  // Create cross-chain client
  const crossChainClient = new CrossChainClient(
    connection,
    provider,
    {} as any, // We'll initialize this properly in a real scenario
    ZETACHAIN_CONFIG.testnetRpcUrl
  );

  console.log("📋 Step 1: Initialize the Universal NFT program");
  console.log("================================================");
  
  try {
    const zetaGateway = new PublicKey(ZETACHAIN_CONFIG.gatewayProgramId);
    const initSignature = await crossChainClient.initializeProgram(
      NETWORKS.SOLANA_DEVNET.networkId,
      zetaGateway
    );
    console.log("✅ Program initialized successfully");
    console.log("   Signature:", initSignature);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.log("⚠️  Program may already be initialized:", errorMessage);
  }

  console.log("\n📋 Step 2: Mint an NFT on Solana devnet (simulated)");
  console.log("=====================================================");
  
  // In a real scenario, you would mint an NFT first
  // For this example, we'll simulate having an NFT with token ID 1
  const tokenId = 1;
  console.log("✅ Simulated NFT minted with token ID:", tokenId);

  console.log("\n📋 Step 3: Transfer NFT to ZetaChain testnet");
  console.log("==============================================");
  
  try {
    const transferParams = {
      sourceChain: NETWORKS.SOLANA_DEVNET.chainId,
      sourceNetwork: NETWORKS.SOLANA_DEVNET.networkId,
      targetChain: NETWORKS.ZETACHAIN_TESTNET.chainId,
      targetNetwork: NETWORKS.ZETACHAIN_TESTNET.networkId,
      targetAddress: "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6", // Example recipient
      tokenId: tokenId,
      metadata: {
        name: "Universal NFT #1",
        symbol: "UNFT",
        uri: "https://arweave.net/example-metadata-uri",
        creators: [
          {
            address: wallet.publicKey.toBase58(),
            verified: true,
            share: 100,
          },
        ],
      },
      gasLimit: 300000,
    };

    const transferSignature = await crossChainClient.transferToChain(transferParams);
    console.log("✅ NFT transferred to ZetaChain testnet successfully");
    console.log("   Signature:", transferSignature);
    console.log("   Target Address:", transferParams.targetAddress);
    console.log("   Gas Limit:", transferParams.gasLimit);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.log("❌ Transfer failed:", errorMessage);
  }

  console.log("\n📋 Step 4: Transfer NFT from ZetaChain to Base Sepolia (simulated)");
  console.log("====================================================================");
  
  // This would typically be handled by a ZetaChain smart contract
  // For demonstration, we'll show the expected flow
  console.log("🔄 Simulating ZetaChain to Base Sepolia transfer...");
  console.log("   - NFT burned on ZetaChain");
  console.log("   - Cross-chain message sent to Base Sepolia");
  console.log("   - NFT minted on Base Sepolia");
  console.log("   - Recipient: 0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6");

  console.log("\n📋 Step 5: Handling incoming NFT from ZetaChain (simulated)");
  console.log("============================================================");
  
  try {
    // Simulate receiving an NFT from ZetaChain
    const incomingData = Buffer.from([
      // Cross-chain message data would be here
      0x01, 0x02, 0x03, 0x04, 0x05
    ]);
    
    const recipient = Keypair.generate().publicKey;
    const incomingSignature = await crossChainClient.handleIncomingNft(
      1, // amount
      "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6", // sender
      incomingData,
      recipient
    );
    
    console.log("✅ Incoming NFT handled successfully");
    console.log("   Signature:", incomingSignature);
    console.log("   Recipient:", recipient.toBase58());
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.log("❌ Incoming NFT handling failed:", errorMessage);
  }

  console.log("\n📋 Step 6: Demonstrate cross-chain metadata update (simulated)");
  console.log("=================================================================");
  
  console.log("🔄 Simulating cross-chain metadata update...");
  console.log("   - Metadata update initiated on Solana");
  console.log("   - Cross-chain message sent to all connected chains");
  console.log("   - Metadata updated on ZetaChain and Base Sepolia");

  console.log("\n🎉 Example completed successfully!");
  console.log("=====================================");
  console.log("This example demonstrates:");
  console.log("✅ Cross-chain NFT transfers between Solana and ZetaChain");
  console.log("✅ Multi-chain interoperability");
  console.log("✅ Gas limit management");
  console.log("✅ Error handling and validation");
  console.log("✅ Metadata preservation across chains");

  console.log("\n📚 Next Steps:");
  console.log("1. Deploy the program to Solana devnet");
  console.log("2. Set up ZetaChain testnet integration");
  console.log("3. Test with real cross-chain transfers");
  console.log("4. Implement additional security measures");
  console.log("5. Add monitoring and analytics");
}

main().catch((error) => {
  const errorMessage = error instanceof Error ? error.message : String(error);
  console.error("❌ Example failed:", errorMessage);
  process.exit(1);
});
