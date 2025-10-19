# Deployment Guide for Polygon Mumbai Testnet

## Your Wallet Information
- **Address**: `0x30235BF34504352F28b6867d2A7549982B05bC4f`
- **Private Key**: `0x2bfdefa22cc7f9410dad41d14372b4d43d49486e469c1bc117996a849061c134`

## Prerequisites

### 1. Get Mumbai MATIC Tokens
You need Mumbai testnet MATIC to deploy contracts. Get free testnet tokens from:
- **Polygon Faucet**: https://faucet.polygon.technology/
- **Alchemy Faucet**: https://mumbaifaucet.com/

Enter your address: `0x30235BF34504352F28b6867d2A7549982B05bC4f`

### 2. Create Chainlink VRF Subscription
1. Visit: https://vrf.chain.link/mumbai
2. Connect your wallet (MetaMask)
3. Create a new subscription
4. Fund it with testnet LINK tokens (get from https://faucets.chain.link/mumbai)
5. Note your Subscription ID

## Deployment Options

### Option 1: Deploy via Hardhat (Recommended if RPC works)

1. **Set environment variable**:
```powershell
$env:PRIVATE_KEY="0x2bfdefa22cc7f9410dad41d14372b4d43d49486e469c1bc117996a849061c134"
```

2. **Try different RPC endpoints** (one at a time in `hardhat.config.ts`):
```typescript
// Option 1: Alchemy (requires API key)
url: "https://polygon-mumbai.g.alchemy.com/v2/YOUR_API_KEY"

// Option 2: Infura (requires API key)
url: "https://polygon-mumbai.infura.io/v3/YOUR_API_KEY"

// Option 3: Public endpoint
url: "https://rpc-mumbai.maticvigil.com"

// Option 4: Chainstack
url: "https://matic-mumbai.chainstacklabs.com"
```

3. **Deploy**:
```powershell
npx hardhat run scripts/deploy-mumbai.ts --network mumbai
```

### Option 2: Deploy via Remix IDE (If RPC issues persist)

If you're having network connectivity issues, use Remix IDE:

1. **Go to Remix**: https://remix.ethereum.org/

2. **Upload Contracts**:
   - Click "File Explorer" icon
   - Create new files and paste the contract code:
     - `PlatformToken.sol`
     - `Treasury.sol`
     - `StakingPool.sol`
     - `BetManager.sol`

3. **Compile Contracts**:
   - Click "Solidity Compiler" icon
   - Select compiler version `0.8.19`
   - Click "Compile"

4. **Connect MetaMask**:
   - Click "Deploy & Run Transactions" icon
   - Environment: Select "Injected Provider - MetaMask"
   - Make sure MetaMask is on Mumbai testnet
   - Your address should show: `0x30235BF34504352F28b6867d2A7549982B05bC4f`

5. **Deploy in Order**:

   **A. Deploy PlatformToken**:
   - Select `PlatformToken` contract
   - Click "Deploy"
   - Copy deployed address

   **B. Deploy Treasury**:
   - Select `Treasury` contract
   - Constructor parameters:
     - `_token`: [PlatformToken address]
     - `_platformWallet`: `0x30235BF34504352F28b6867d2A7549982B05bC4f`
   - Click "Deploy"
   - Copy deployed address

   **C. Deploy StakingPool**:
   - Select `StakingPool` contract
   - Constructor parameters:
     - `_stakingToken`: [PlatformToken address]
     - `_name`: "Stake Pool Token"
     - `_symbol`: "SPT"
   - Click "Deploy"
   - Copy deployed address

   **D. Deploy BetManager**:
   - Select `BetManager` contract
   - Constructor parameters:
     - `_vrfCoordinator`: `0x7a1BaC17Ccc5b313516C5E16fb24f76569aD4de9`
     - `_keyHash`: `0x4b09e658ed251bcafeebbc69400383d49f344ace09b9576fe248bb02c1fe7f7f`
     - `_subscriptionId`: [Your VRF Subscription ID]
     - `_token`: [PlatformToken address]
   - Click "Deploy"
   - Copy deployed address

6. **Setup Contracts**:

   **A. Authorize contracts in Treasury**:
   - In Treasury contract, call `setAuthorizedContracts`:
     - `_betManager`: [BetManager address]
     - `_stakingPool`: [StakingPool address]
   
   **B. Mint initial tokens**:
   - In PlatformToken, call `mint`:
     - `to`: [Treasury address]
     - `amount`: `10000000000000000000000` (10,000 tokens)
   - Call `mint` again:
     - `to`: [StakingPool address]
     - `amount`: `5000000000000000000000` (5,000 tokens)

   **C. Add BetManager to VRF subscription**:
   - Go to https://vrf.chain.link/mumbai
   - Open your subscription
   - Click "Add Consumer"
   - Enter BetManager address

## Mumbai Testnet Configuration

### Network Details
- **Network Name**: Polygon Mumbai
- **RPC URL**: `https://rpc-mumbai.maticvigil.com`
- **Chain ID**: `80001`
- **Currency Symbol**: MATIC
- **Block Explorer**: https://mumbai.polygonscan.com/

### Add Mumbai to MetaMask
1. Open MetaMask
2. Click network dropdown
3. Click "Add Network"
4. Enter the network details above
5. Click "Save"

## Verification on PolygonScan

After deployment, verify your contracts:

```bash
npx hardhat verify --network mumbai <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

Example:
```bash
npx hardhat verify --network mumbai 0x... "Stake Pool Token" "SPT"
```

## Post-Deployment Checklist

- [ ] All 4 contracts deployed successfully
- [ ] Contract addresses saved
- [ ] Treasury authorized with BetManager and StakingPool
- [ ] Initial tokens minted to Treasury and StakingPool
- [ ] BetManager added as VRF consumer
- [ ] Contracts verified on Mumbai PolygonScan
- [ ] Test placing a bet
- [ ] Test staking

## Contract Addresses Template

Once deployed, save your addresses here:

```
PlatformToken: 0x...
Treasury: 0x...
StakingPool: 0x...
BetManager: 0x...
```

## Troubleshooting

### "Insufficient funds" error
- Get more Mumbai MATIC from faucets

### "VRF subscription not found"
- Create subscription at https://vrf.chain.link/mumbai
- Fund with testnet LINK

### "Network timeout" errors
- Try different RPC endpoint
- Use Remix IDE instead
- Check internet connection

### "Invalid nonce" error
- Reset MetaMask account: Settings > Advanced > Reset Account

## Support Resources

- **Polygon Documentation**: https://docs.polygon.technology/
- **Chainlink VRF**: https://docs.chain.link/vrf/v2/introduction
- **Mumbai Faucet**: https://faucet.polygon.technology/
- **LINK Faucet**: https://faucets.chain.link/mumbai
- **PolygonScan Mumbai**: https://mumbai.polygonscan.com/

## Security Warning

⚠️ **IMPORTANT**: The private key in this guide is exposed in the deployment script. After deployment:
1. Transfer contract ownership to a new, secure wallet
2. Never use this wallet for mainnet
3. Only use for testnet purposes

