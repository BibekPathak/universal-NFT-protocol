#!/bin/bash

set -e
set -x
set -o pipefail

# Universal NFT Program - ZetaChain Localnet Integration
# Solana-specific script for setting up the development environment

# Configuration
SOLANA_CLUSTER="localnet"
ZETA_CHAIN_ID="athens_7001-1"
PROGRAM_ID="Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check Solana installation
check_solana() {
    if ! command_exists solana; then
        print_error "Solana CLI is not installed. Please install it first."
        print_status "Visit: https://docs.solana.com/cli/install-solana-cli-tools"
        exit 1
    fi
    print_success "Solana CLI found"
}

# Function to check Anchor installation
check_anchor() {
    if ! command_exists anchor; then
        print_error "Anchor CLI is not installed. Please install it first."
        print_status "Visit: https://www.anchor-lang.com/docs/installation"
        exit 1
    fi
    print_success "Anchor CLI found"
}

# Function to check Node.js installation
check_node() {
    if ! command_exists node; then
        print_error "Node.js is not installed. Please install it first."
        print_status "Visit: https://nodejs.org/"
        exit 1
    fi
    print_success "Node.js found"
}

# Function to check Yarn installation
check_yarn() {
    if ! command_exists yarn; then
        print_warning "Yarn is not installed. Installing npm packages with npm instead."
        PACKAGE_MANAGER="npm"
    else
        print_success "Yarn found"
        PACKAGE_MANAGER="yarn"
    fi
}

# Function to setup Solana localnet
setup_solana_localnet() {
    print_status "Setting up Solana localnet..."
    
    # Kill any existing test validator
    pkill -f "solana-test-validator" || true
    
    print_status "Starting Solana localnet..."
    solana-test-validator --reset --quiet &
    SOLANA_PID=$!
    
    # Wait for validator to start
    sleep 5
    
    # Configure Solana CLI for localnet
    solana config set --url localhost
    solana config set --commitment confirmed
    
    print_success "Solana localnet setup complete (PID: $SOLANA_PID)"
}

# Function to build the Universal NFT program
build_program() {
    print_status "Building Universal NFT program..."
    
    print_status "Installing dependencies..."
    if [ "$PACKAGE_MANAGER" = "yarn" ]; then
        yarn install
    else
        npm install
    fi
    
    print_status "Building with Anchor..."
    anchor build
    
    print_success "Program built successfully"
}

# Function to deploy the program
deploy_program() {
    print_status "Deploying Universal NFT program to localnet..."
    
    # Wait for validator to be ready
    while ! solana cluster-version >/dev/null 2>&1; do
        print_status "Waiting for Solana localnet to be ready..."
        sleep 2
    done
    
    # Airdrop SOL to deployer
    solana airdrop 2 $(solana address) --url localhost
    solana airdrop 2 $(solana address) --url localhost
    
    # Deploy the program
    anchor deploy --provider.cluster localnet
    
    print_success "Program deployed successfully"
    print_status "Program ID: $PROGRAM_ID"
}

# Function to run tests
run_tests() {
    print_status "Running Universal NFT program tests..."
    
    # Wait for validator to be ready
    while ! solana cluster-version >/dev/null 2>&1; do
        print_status "Waiting for Solana localnet to be ready..."
        sleep 2
    done
    
    anchor test --provider.cluster localnet
    
    print_success "Tests completed successfully"
}

# Function to setup cross-chain testing environment
setup_cross_chain_test() {
    print_status "Setting up cross-chain testing environment..."
    
    # Create test accounts for different chains
    ETH_ADDRESS="0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6"
    BNB_ADDRESS="0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6"
    SOL_ADDRESS=$(solana address)
    
    print_status "Test accounts created:"
    print_status "Ethereum: $ETH_ADDRESS"
    print_status "BNB: $BNB_ADDRESS"
    print_status "Solana: $SOL_ADDRESS"
    
    print_success "Cross-chain testing environment setup complete"
}

# Function to demonstrate cross-chain NFT flow
demonstrate_cross_chain_flow() {
    print_status "Demonstrating cross-chain NFT flow..."
    print_status "1. Mint NFT on Solana"
    print_status "2. Transfer NFT from Solana to ZetaChain"
    print_status "3. Transfer NFT from ZetaChain to Ethereum"
    print_status "4. Transfer NFT from Ethereum to BNB"
    print_status "5. Transfer NFT from BNB to Solana via ZetaChain"
    
    print_warning "This is a demonstration. Actual cross-chain transfers require ZetaChain localnet setup."
    print_warning "For full testing, you need to integrate with ZetaChain's Solana Gateway."
    
    print_success "Cross-chain flow demonstration complete"
}

# Function to show usage
show_usage() {
    echo "Usage: $0 [OPTION]"
    echo
    echo "Options:"
    echo "  setup       Setup the complete development environment"
    echo "  build       Build the Universal NFT program"
    echo "  deploy      Deploy the program to localnet"
    echo "  test        Run tests"
    echo "  demo        Demonstrate cross-chain NFT flow"
    echo "  help        Show this help message"
    echo
    echo "Examples:"
    echo "  $0 setup    # Complete setup"
    echo "  $0 build    # Build program only"
    echo "  $0 test     # Run tests only"
}

# Function to cleanup
cleanup() {
    print_status "Cleaning up..."
    pkill -f "solana-test-validator" || true
    print_success "Cleanup complete"
}

# Trap to cleanup on exit
trap cleanup EXIT

# Main function
main() {
    case "${1:-setup}" in
        "setup")
            print_status "Setting up Universal NFT development environment..."
            check_solana
            check_anchor
            check_node
            check_yarn
            setup_solana_localnet
            build_program
            deploy_program
            setup_cross_chain_test
            print_success "Setup complete! You can now run tests with: $0 test"
            ;;
        "build")
            build_program
            ;;
        "deploy")
            setup_solana_localnet
            deploy_program
            ;;
        "test")
            setup_solana_localnet
            run_tests
            ;;
        "demo")
            setup_solana_localnet
            demonstrate_cross_chain_flow
            ;;
        "help"|"-h"|"--help")
            show_usage
            ;;
        *)
            print_error "Unknown option: $1"
            show_usage
            exit 1
            ;;
    esac
}

# Run main function
main "$@"
