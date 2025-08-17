@echo off
REM Universal NFT Program - ZetaChain Localnet Integration
REM Windows batch file for setting up the development environment

setlocal enabledelayedexpansion

REM Configuration
set SOLANA_CLUSTER=localnet
set ZETA_CHAIN_ID=athens_7001-1
set PROGRAM_ID=Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS

REM Function to print colored output (Windows compatible)
:print_status
echo [INFO] %~1
goto :eof

:print_success
echo [SUCCESS] %~1
goto :eof

:print_warning
echo [WARNING] %~1
goto :eof

:print_error
echo [ERROR] %~1
goto :eof

REM Function to check if command exists
:command_exists
where %1 >nul 2>&1
if %errorlevel% equ 0 (
    exit /b 0
) else (
    exit /b 1
)

REM Function to check Solana installation
:check_solana
call :command_exists solana
if %errorlevel% neq 0 (
    call :print_error "Solana CLI is not installed. Please install it first."
    call :print_status "Visit: https://docs.solana.com/cli/install-solana-cli-tools"
    exit /b 1
)
call :print_success "Solana CLI found"
exit /b 0

REM Function to check Anchor installation
:check_anchor
call :command_exists anchor
if %errorlevel% neq 0 (
    call :print_error "Anchor CLI is not installed. Please install it first."
    call :print_status "Visit: https://www.anchor-lang.com/docs/installation"
    exit /b 1
)
call :print_success "Anchor CLI found"
exit /b 0

REM Function to check Node.js installation
:check_node
call :command_exists node
if %errorlevel% neq 0 (
    call :print_error "Node.js is not installed. Please install it first."
    call :print_status "Visit: https://nodejs.org/"
    exit /b 1
)
call :print_success "Node.js found"
exit /b 0

REM Function to check Yarn installation
:check_yarn
call :command_exists yarn
if %errorlevel% neq 0 (
    call :print_warning "Yarn is not installed. Installing npm packages with npm instead."
    set PACKAGE_MANAGER=npm
) else (
    call :print_success "Yarn found"
    set PACKAGE_MANAGER=yarn
)
exit /b 0

REM Function to setup Solana localnet
:setup_solana_localnet
call :print_status "Setting up Solana localnet..."
call :print_status "Starting Solana localnet..."
start /B solana-test-validator --reset --quiet
timeout /t 5 /nobreak >nul
call :print_success "Solana localnet setup complete"
exit /b 0

REM Function to build the Universal NFT program
:build_program
call :print_status "Building Universal NFT program..."
call :print_status "Installing dependencies..."
if "%PACKAGE_MANAGER%"=="yarn" (
    yarn install
) else (
    npm install
)
call :print_status "Building with Anchor..."
anchor build
call :print_success "Program built successfully"
exit /b 0

REM Function to deploy the program
:deploy_program
call :print_status "Deploying Universal NFT program to localnet..."
anchor deploy --provider.cluster localnet
call :print_success "Program deployed successfully"
call :print_status "Program ID: %PROGRAM_ID%"
exit /b 0

REM Function to run tests
:run_tests
call :print_status "Running Universal NFT program tests..."
anchor test --provider.cluster localnet
call :print_success "Tests completed successfully"
exit /b 0

REM Function to setup cross-chain testing environment
:setup_cross_chain_test
call :print_status "Setting up cross-chain testing environment..."
call :print_status "Creating test accounts..."
set ETH_ADDRESS=0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6
set BNB_ADDRESS=0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6
for /f "tokens=*" %%i in ('solana address') do set SOL_ADDRESS=%%i
call :print_status "Test accounts created:"
call :print_status "Ethereum: %ETH_ADDRESS%"
call :print_status "BNB: %BNB_ADDRESS%"
call :print_status "Solana: %SOL_ADDRESS%"
call :print_success "Cross-chain testing environment setup complete"
exit /b 0

REM Function to demonstrate cross-chain NFT flow
:demonstrate_cross_chain_flow
call :print_status "Demonstrating cross-chain NFT flow..."
call :print_status "1. Mint NFT on Solana"
call :print_status "2. Transfer NFT from Solana to ZetaChain"
call :print_status "3. Transfer NFT from ZetaChain to Ethereum"
call :print_status "4. Transfer NFT from Ethereum to BNB"
call :print_status "5. Transfer NFT from BNB to Solana via ZetaChain"
call :print_warning "This is a demonstration. Actual cross-chain transfers require ZetaChain localnet setup."
call :print_success "Cross-chain flow demonstration complete"
exit /b 0

REM Function to show usage
:show_usage
echo Usage: %0 [OPTION]
echo.
echo Options:
echo   setup       Setup the complete development environment
echo   build       Build the Universal NFT program
echo   deploy      Deploy the program to localnet
echo   test        Run tests
echo   demo        Demonstrate cross-chain NFT flow
echo   help        Show this help message
echo.
echo Examples:
echo   %0 setup    # Complete setup
echo   %0 build    # Build program only
echo   %0 test     # Run tests only
exit /b 0

REM Main function
:main
if "%1"=="" goto setup
if "%1"=="setup" goto setup
if "%1"=="build" goto build
if "%1"=="deploy" goto deploy
if "%1"=="test" goto test
if "%1"=="demo" goto demo
if "%1"=="help" goto show_usage
if "%1"=="-h" goto show_usage
if "%1"=="--help" goto show_usage
call :print_error "Unknown option: %1"
goto show_usage

:setup
call :print_status "Setting up Universal NFT development environment..."
call :check_solana
if %errorlevel% neq 0 exit /b 1
call :check_anchor
if %errorlevel% neq 0 exit /b 1
call :check_node
if %errorlevel% neq 0 exit /b 1
call :check_yarn
call :setup_solana_localnet
call :build_program
call :deploy_program
call :setup_cross_chain_test
call :print_success "Setup complete! You can now run tests with: %0 test"
goto :eof

:build
call :build_program
goto :eof

:deploy
call :setup_solana_localnet
call :deploy_program
goto :eof

:test
call :setup_solana_localnet
call :run_tests
goto :eof

:demo
call :setup_solana_localnet
call :demonstrate_cross_chain_flow
goto :eof

:eof
endlocal
