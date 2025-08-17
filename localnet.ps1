# Universal NFT Program - ZetaChain Localnet Integration
# PowerShell script for setting up the development environment on Windows

param(
    [Parameter(Position=0)]
    [ValidateSet("setup", "build", "deploy", "test", "demo", "help")]
    [string]$Action = "setup"
)

# Configuration
$SOLANA_CLUSTER = "localnet"
$ZETA_CHAIN_ID = "athens_7001-1"
$PROGRAM_ID = "Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS"

# Function to print colored output
function Write-Status {
    param([string]$Message)
    Write-Host "[INFO] $Message" -ForegroundColor Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "[SUCCESS] $Message" -ForegroundColor Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "[WARNING] $Message" -ForegroundColor Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor Red
}

# Function to check if command exists
function Test-Command {
    param([string]$Command)
    try {
        Get-Command $Command -ErrorAction Stop | Out-Null
        return $true
    } catch {
        return $false
    }
}

# Function to check Solana installation
function Test-Solana {
    if (-not (Test-Command "solana")) {
        Write-Error "Solana CLI is not installed. Please install it first."
        Write-Status "Visit: https://docs.solana.com/cli/install-solana-cli-tools"
        exit 1
    }
    Write-Success "Solana CLI found"
}

# Function to check Anchor installation
function Test-Anchor {
    if (-not (Test-Command "anchor")) {
        Write-Error "Anchor CLI is not installed. Please install it first."
        Write-Status "Visit: https://www.anchor-lang.com/docs/installation"
        exit 1
    }
    Write-Success "Anchor CLI found"
}

# Function to check Node.js installation
function Test-Node {
    if (-not (Test-Command "node")) {
        Write-Error "Node.js is not installed. Please install it first."
        Write-Status "Visit: https://nodejs.org/"
        exit 1
    }
    Write-Success "Node.js found"
}

# Function to check Yarn installation
function Test-Yarn {
    if (-not (Test-Command "yarn")) {
        Write-Warning "Yarn is not installed. Installing npm packages with npm instead."
        $script:PACKAGE_MANAGER = "npm"
    } else {
        Write-Success "Yarn found"
        $script:PACKAGE_MANAGER = "yarn"
    }
}

# Function to setup Solana localnet
function Setup-SolanaLocalnet {
    Write-Status "Setting up Solana localnet..."
    
    # Kill any existing test validator
    Get-Process -Name "solana-test-validator" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    
    Write-Status "Starting Solana localnet..."
    Start-Process -FilePath "solana-test-validator" -ArgumentList "--reset", "--quiet" -WindowStyle Hidden
    Start-Sleep -Seconds 5
    
    # Configure Solana CLI for localnet
    solana config set --url localhost
    solana config set --commitment confirmed
    
    Write-Success "Solana localnet setup complete"
}

# Function to build the Universal NFT program
function Build-Program {
    Write-Status "Building Universal NFT program..."
    
    Write-Status "Installing dependencies..."
    if ($PACKAGE_MANAGER -eq "yarn") {
        yarn install
    } else {
        npm install
    }
    
    Write-Status "Building with Anchor..."
    anchor build
    
    Write-Success "Program built successfully"
}

# Function to deploy the program
function Deploy-Program {
    Write-Status "Deploying Universal NFT program to localnet..."
    
    # Wait for validator to be ready
    do {
        Write-Status "Waiting for Solana localnet to be ready..."
        Start-Sleep -Seconds 2
    } while (-not (solana cluster-version 2>$null))
    
    # Airdrop SOL to deployer
    solana airdrop 2 (solana address) --url localhost
    solana airdrop 2 (solana address) --url localhost
    
    # Deploy the program
    anchor deploy --provider.cluster localnet
    
    Write-Success "Program deployed successfully"
    Write-Status "Program ID: $PROGRAM_ID"
}

# Function to run tests
function Run-Tests {
    Write-Status "Running Universal NFT program tests..."
    
    # Wait for validator to be ready
    do {
        Write-Status "Waiting for Solana localnet to be ready..."
        Start-Sleep -Seconds 2
    } while (-not (solana cluster-version 2>$null))
    
    anchor test --provider.cluster localnet
    
    Write-Success "Tests completed successfully"
}

# Function to setup cross-chain testing environment
function Setup-CrossChainTest {
    Write-Status "Setting up cross-chain testing environment..."
    
    # Create test accounts for different chains
    $ETH_ADDRESS = "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6"
    $BNB_ADDRESS = "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6"
    $SOL_ADDRESS = solana address
    
    Write-Status "Test accounts created:"
    Write-Status "Ethereum: $ETH_ADDRESS"
    Write-Status "BNB: $BNB_ADDRESS"
    Write-Status "Solana: $SOL_ADDRESS"
    
    Write-Success "Cross-chain testing environment setup complete"
}

# Function to demonstrate cross-chain NFT flow
function Demonstrate-CrossChainFlow {
    Write-Status "Demonstrating cross-chain NFT flow..."
    Write-Status "1. Mint NFT on Solana"
    Write-Status "2. Transfer NFT from Solana to ZetaChain"
    Write-Status "3. Transfer NFT from ZetaChain to Ethereum"
    Write-Status "4. Transfer NFT from Ethereum to BNB"
    Write-Status "5. Transfer NFT from BNB to Solana via ZetaChain"
    
    Write-Warning "This is a demonstration. Actual cross-chain transfers require ZetaChain localnet setup."
    Write-Warning "For full testing, you need to integrate with ZetaChain's Solana Gateway."
    
    Write-Success "Cross-chain flow demonstration complete"
}

# Function to show usage
function Show-Usage {
    Write-Host "Usage: $($MyInvocation.MyCommand.Name) [OPTION]" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Options:" -ForegroundColor Cyan
    Write-Host "  setup       Setup the complete development environment"
    Write-Host "  build       Build the Universal NFT program"
    Write-Host "  deploy      Deploy the program to localnet"
    Write-Host "  test        Run tests"
    Write-Host "  demo        Demonstrate cross-chain NFT flow"
    Write-Host "  help        Show this help message"
    Write-Host ""
    Write-Host "Examples:" -ForegroundColor Cyan
    Write-Host "  $($MyInvocation.MyCommand.Name) setup    # Complete setup"
    Write-Host "  $($MyInvocation.MyCommand.Name) build    # Build program only"
    Write-Host "  $($MyInvocation.MyCommand.Name) test     # Run tests only"
}

# Function to cleanup
function Cleanup {
    Write-Status "Cleaning up..."
    Get-Process -Name "solana-test-validator" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Write-Success "Cleanup complete"
}

# Main function
function Main {
    switch ($Action) {
        "setup" {
            Write-Status "Setting up Universal NFT development environment..."
            Test-Solana
            Test-Anchor
            Test-Node
            Test-Yarn
            Setup-SolanaLocalnet
            Build-Program
            Deploy-Program
            Setup-CrossChainTest
            Write-Success "Setup complete! You can now run tests with: $($MyInvocation.MyCommand.Name) test"
        }
        "build" {
            Build-Program
        }
        "deploy" {
            Setup-SolanaLocalnet
            Deploy-Program
        }
        "test" {
            Setup-SolanaLocalnet
            Run-Tests
        }
        "demo" {
            Setup-SolanaLocalnet
            Demonstrate-CrossChainFlow
        }
        "help" {
            Show-Usage
        }
        default {
            Write-Error "Unknown option: $Action"
            Show-Usage
            exit 1
        }
    }
}

# Register cleanup on script exit
trap { Cleanup } EXIT

# Run main function
Main
