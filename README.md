# Polygon Stake Platform

A decentralized stake-gambling platform built on Polygon with provable fairness using Chainlink VRF. Users can place bets with verifiable randomness and stake tokens to earn yield from house profits.

## 🚀 Features

- **Provably Fair Betting**: Uses Chainlink VRF for verifiable randomness
- **Staking Pool**: Users can stake MATIC to earn yield from house profits
- **Treasury Management**: Automated house edge and fee distribution
- **Platform Token**: ERC-20 token for rewards and governance
- **Modern UI**: React frontend with Material-UI components
- **Security**: Comprehensive testing and security best practices

## 🏗️ Architecture

### Smart Contracts

1. **BetManager**: Handles betting logic and VRF integration
2. **StakingPool**: Manages liquidity provider staking and rewards
3. **Treasury**: Manages house profits and fee distribution
4. **PlatformToken**: ERC-20 token for platform rewards

### Frontend

- React application with Web3 integration
- Material-UI for modern, responsive design
- Wallet connection (MetaMask, WalletConnect)
- Real-time contract interaction

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- MetaMask or compatible Web3 wallet
- Polygon Mumbai testnet MATIC (for testing)
- Chainlink VRF subscription

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd polygon-stake-platform
```

### 2. Install Dependencies

```bash
# Install smart contract dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 3. Environment Setup

Create a `.env` file in the root directory:

```bash
cp env.example .env
```

Edit `.env` with your configuration:

```env
# Private key for deployment (NEVER commit this file)
PRIVATE_KEY=your_private_key_here

# RPC URLs
MUMBAI_RPC_URL=https://rpc-mumbai.maticvigil.com
POLYGON_RPC_URL=https://polygon-rpc.com

# API Keys
POLYGONSCAN_API_KEY=your_polygonscan_api_key

# Chainlink VRF Configuration
VRF_COORDINATOR_MUMBAI=0x7a1BaC17Ccc5b313516C5E16fb24f76569aD4de9
VRF_COORDINATOR_POLYGON=0xAE975071Be8F8eE67addBC1A82488F1C24858067
KEY_HASH_MUMBAI=0x4b09e658ed251bcafeebbc69400383d49f344ace09b9576fe248bb02c1fe7f7f
KEY_HASH_POLYGON=0xcc294a196eeeb44da2888d17c0625cc88d70d9760a69d58d853ba6581a9ab0cd

# Chainlink VRF Subscription ID (create at https://vrf.chain.link/)
VRF_SUBSCRIPTION_ID=your_subscription_id
```

### 4. Chainlink VRF Setup

1. Visit [Chainlink VRF](https://vrf.chain.link/)
2. Create a new subscription
3. Add your wallet address as a consumer
4. Fund the subscription with LINK tokens
5. Update `VRF_SUBSCRIPTION_ID` in your `.env` file

## 🧪 Testing

Run the test suite:

```bash
# Compile contracts
npm run compile

# Run tests
npm test

# Run tests with coverage
npm run coverage
```

## 🚀 Deployment

### Deploy to Mumbai Testnet

```bash
# Deploy contracts
npm run deploy:mumbai

# Verify contracts on Polygonscan
npx hardhat verify --network mumbai <contract-address> <constructor-args>
```

### Deploy to Polygon Mainnet

```bash
# Deploy contracts
npm run deploy:polygon

# Verify contracts on Polygonscan
npx hardhat verify --network polygon <contract-address> <constructor-args>
```

## 🎮 Frontend Setup

### 1. Update Contract Addresses

After deployment, update the contract addresses in `frontend/src/App.js`:

```javascript
const CONTRACT_ADDRESSES = {
  PlatformToken: '0x...', // Your deployed address
  Treasury: '0x...',
  StakingPool: '0x...',
  BetManager: '0x...',
};
```

### 2. Add Contract ABIs

Add the contract ABIs to the frontend:

```bash
# Copy ABI files from artifacts
cp artifacts/contracts/BetManager.sol/BetManager.json frontend/src/abis/
cp artifacts/contracts/StakingPool.sol/StakingPool.json frontend/src/abis/
cp artifacts/contracts/PlatformToken.sol/PlatformToken.json frontend/src/abis/
```

### 3. Start the Frontend

```bash
cd frontend
npm start
```

The application will be available at `http://localhost:3000`.

## 🔧 Configuration

### Game Configuration

The betting game can be configured through the `BetManager` contract:

- **Min Bet**: Minimum bet amount (default: 0.001 MATIC)
- **Max Bet**: Maximum bet amount (default: 10 MATIC)
- **House Edge**: House edge percentage (default: 2%)
- **Max Payout**: Maximum payout per bet (default: 100 MATIC)

### Staking Configuration

The staking pool can be configured through the `StakingPool` contract:

- **Min Stake**: Minimum stake amount (default: 1 MATIC)
- **Max Stake**: Maximum stake amount (default: 1000 MATIC)
- **Unstaking Period**: Time delay before unstaking (default: 7 days)
- **Reward Rate**: Rewards per second per staked token

## 🔒 Security Considerations

### Smart Contract Security

- All contracts use OpenZeppelin libraries for security
- ReentrancyGuard prevents reentrancy attacks
- Pausable functionality for emergency stops
- Access control with role-based permissions
- Comprehensive input validation

### VRF Security

- Uses Chainlink VRF for provable randomness
- Request ID mapping prevents manipulation
- Safe block confirmations for randomness
- No additional inputs after randomness request

### Economic Security

- Reserve ratio requirements
- Daily withdrawal limits
- Maximum bet limits based on pool size
- House edge calculations

## 📊 Monitoring

### Contract Events

Monitor these events for platform activity:

- `BetPlaced`: New bet placed
- `BetSettled`: Bet outcome determined
- `Staked`: New stake added
- `Unstaked`: Stake withdrawn
- `RewardsClaimed`: Rewards claimed

### Key Metrics

- Total volume traded
- Number of active users
- Staking pool TVL
- House profit/loss
- VRF request success rate

## 🚨 Legal Disclaimer

**IMPORTANT**: This is a demonstration project for educational purposes. Gambling regulations vary by jurisdiction. Before deploying to mainnet or offering real money gambling services:

1. Consult with legal counsel
2. Ensure compliance with local gambling laws
3. Implement proper KYC/AML procedures
4. Consider regulatory requirements
5. Implement responsible gambling measures

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Resources

- [Polygon Documentation](https://docs.polygon.technology/)
- [Chainlink VRF Documentation](https://docs.chain.link/vrf/v2/)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts/)
- [Hardhat Documentation](https://hardhat.org/docs)
- [React Documentation](https://reactjs.org/docs/)

## 📞 Support

For questions or support, please open an issue on GitHub or contact the development team.

---

**Built with ❤️ on Polygon**
