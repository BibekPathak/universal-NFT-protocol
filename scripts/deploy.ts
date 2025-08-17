#!/usr/bin/env ts-node
import * as anchor from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { CrossChainClient } from "../utils/cross-chain-client";
import { NETWORKS, ZETACHAIN_CONFIG } from "../config/networks";
import * as fs from "fs";
import * as path from "path";

interface DeployConfig {
  rpcUrl: string;
  network: string;
  airdropAmount?: number;
}

async function deployProgram(config: DeployConfig) {
  console.log(`🚀 Deploying Universal NFT program to ${config.network}...`);

  // Setup connection
  const connection = new Connection(config.rpcUrl, "confirmed");
  
  // Load or generate wallet
  let wallet: Keypair;
  const walletPath = path.join(__dirname, `../wallets/${config.network}-wallet.json`);
  
  if (fs.existsSync(walletPath)) {
    const walletData = JSON.parse(fs.readFileSync(walletPath, 'utf8'));
    wallet = Keypair.fromSecretKey(new Uint8Array(walletData));
    console.log(`📁 Loaded existing wallet: ${wallet.publicKey.toString()}`);
  } else {
    wallet = Keypair.generate();
    const walletDir = path.dirname(walletPath);
    if (!fs.existsSync(walletDir)) {
      fs.mkdirSync(walletDir, { recursive: true });
    }
    fs.writeFileSync(walletPath, JSON.stringify(Array.from(wallet.secretKey)));
    console.log(`🆕 Generated new wallet: ${wallet.publicKey.toString()}`);
    console.log(`💾 Wallet saved to: ${walletPath}`);
  }

  // Airdrop SOL for devnet
  if (config.airdropAmount && config.network === "devnet") {
    try {
      const airdropSignature = await connection.requestAirdrop(
        wallet.publicKey,
        config.airdropAmount * anchor.web3.LAMPORTS_PER_SOL
      );
      await connection.confirmTransaction(airdropSignature);
      console.log(`✅ Airdropped ${config.airdropAmount} SOL`);
    } catch (error) {
      console.log("⚠️  Airdrop failed, wallet may already have SOL");
    }
  }

  // Create provider
  const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(wallet), {
    commitment: "confirmed",
  });
  anchor.setProvider(provider);

  // Build and deploy program
  console.log("🔨 Building program...");
  try {
    // Use anchor CLI commands instead of programmatic build
    const { execSync } = require('child_process');
    execSync('anchor build', { stdio: 'inherit' });
    console.log("✅ Program built successfully");
  } catch (error) {
    console.error("❌ Build failed:", error);
    return;
  }

  console.log("🚀 Deploying program...");
  try {
    // Use anchor CLI commands instead of programmatic deploy
    const { execSync } = require('child_process');
    const deployCommand = config.network === "localnet" 
      ? "anchor deploy" 
      : `anchor deploy --provider.cluster ${config.network}`;
    execSync(deployCommand, { stdio: 'inherit' });
    console.log("✅ Program deployed successfully");
  } catch (error) {
    console.error("❌ Deploy failed:", error);
    return;
  }

  // Get program ID from Anchor.toml
  const anchorTomlPath = path.join(__dirname, "../Anchor.toml");
  const anchorToml = fs.readFileSync(anchorTomlPath, 'utf8');
  const programIdMatch = anchorToml.match(/universal_nft = "([^"]+)"/);
  
  if (!programIdMatch) {
    console.error("❌ Could not find program ID in Anchor.toml");
    return;
  }

  const programId = programIdMatch[1];
  console.log(`📋 Program ID: ${programId}`);

  // Update program ID in lib.rs if needed
  updateProgramId(programId, config.network);

  // Initialize program
  await initializeProgram(provider, programId, config.network);

  console.log(`🎉 Deployment to ${config.network} completed successfully!`);
}

async function initializeProgram(provider: anchor.AnchorProvider, programId: string, network: string) {
  console.log("🔧 Initializing program...");
  
  try {
    // Create a mock program for initialization
    const mockProgram = {
      programId: new PublicKey(programId),
      provider: provider,
    } as any;

    const crossChainClient = new CrossChainClient(
      provider.connection,
      provider,
      mockProgram,
      ZETACHAIN_CONFIG.testnetRpcUrl
    );

    const zetaGateway = new PublicKey(ZETACHAIN_CONFIG.gatewayProgramId);
    const networkConfig = Object.values(NETWORKS).find(n => n.name.toLowerCase().includes(network));
    
    if (!networkConfig) {
      throw new Error(`Unknown network: ${network}`);
    }

    const initSignature = await crossChainClient.initializeProgram(
      networkConfig.networkId,
      zetaGateway
    );
    
    console.log("✅ Program initialized successfully");
    console.log("   Signature:", initSignature);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.log("⚠️  Program may already be initialized:", errorMessage);
  }
}

function updateProgramId(programId: string, network: string) {
  console.log("📝 Updating program ID...");
  
  // Update Anchor.toml
  const anchorTomlPath = path.join(__dirname, "../Anchor.toml");
  let anchorToml = fs.readFileSync(anchorTomlPath, 'utf8');
  
  anchorToml = anchorToml.replace(
    /universal_nft = "[^"]*"/,
    `universal_nft = "${programId}"`
  );
  
  fs.writeFileSync(anchorTomlPath, anchorToml);
  console.log("✅ Updated Anchor.toml");

  // Update lib.rs
  const libRsPath = path.join(__dirname, "../programs/universal-nft/src/lib.rs");
  let libRs = fs.readFileSync(libRsPath, 'utf8');
  
  libRs = libRs.replace(
    /declare_id!\("[^"]*"\)/,
    `declare_id!("${programId}")`
  );
  
  fs.writeFileSync(libRsPath, libRs);
  console.log("✅ Updated lib.rs");
}

async function main() {
  const args = process.argv.slice(2);
  const network = (args[0] as "localnet" | "devnet" | "mainnet") || "devnet";
  
  const configs: Record<string, DeployConfig> = {
    localnet: {
      rpcUrl: "http://localhost:8899",
      network: "localnet",
    },
    devnet: {
      rpcUrl: "https://api.devnet.solana.com",
      network: "devnet",
      airdropAmount: 10,
    },
    mainnet: {
      rpcUrl: "https://api.mainnet-beta.solana.com",
      network: "mainnet",
    },
  };

  const config = configs[network];
  
  if (!config) {
    console.error("❌ Invalid network. Use: localnet, devnet, or mainnet");
    process.exit(1);
  }

  try {
    await deployProgram(config);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("❌ Deployment failed:", errorMessage);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
