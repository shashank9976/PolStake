import { ethers } from "hardhat";

async function main() {
  console.log("Starting deployment to Polygon Mumbai testnet...");

  // Use the provided private key directly
  const privateKey = "0x2bfdefa22cc7f9410dad41d14372b4d43d49486e469c1bc117996a849061c134";
  
  // Create a provider for Mumbai testnet
  const provider = new ethers.JsonRpcProvider("https://matic-mumbai.chainstacklabs.com");
  const wallet = new ethers.Wallet(privateKey, provider);
  
  console.log("Deploying contracts with account:", wallet.address);
  console.log("Account balance:", ethers.formatEther(await provider.getBalance(wallet.address)), "MATIC");

  // Check if account has enough MATIC for deployment
  const balance = await provider.getBalance(wallet.address);
  if (balance < ethers.parseEther("0.1")) {
    console.log("⚠️  Warning: Low balance. You may need to get MATIC from Mumbai faucet:");
    console.log("https://faucet.polygon.technology/");
    console.log("Current balance:", ethers.formatEther(balance), "MATIC");
  }

  // Deploy PlatformToken
  console.log("\n📄 Deploying PlatformToken...");
  const PlatformToken = await ethers.getContractFactory("PlatformToken");
  const token = await PlatformToken.connect(wallet).deploy();
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log("✅ PlatformToken deployed to:", tokenAddress);

  // Deploy Treasury
  console.log("\n💰 Deploying Treasury...");
  const Treasury = await ethers.getContractFactory("Treasury");
  const treasury = await Treasury.connect(wallet).deploy(tokenAddress, wallet.address);
  await treasury.waitForDeployment();
  const treasuryAddress = await treasury.getAddress();
  console.log("✅ Treasury deployed to:", treasuryAddress);

  // Deploy StakingPool
  console.log("\n🏦 Deploying StakingPool...");
  const StakingPool = await ethers.getContractFactory("StakingPool");
  const stakingPool = await StakingPool.connect(wallet).deploy(
    tokenAddress,
    "Stake Pool Token",
    "SPT"
  );
  await stakingPool.waitForDeployment();
  const stakingPoolAddress = await stakingPool.getAddress();
  console.log("✅ StakingPool deployed to:", stakingPoolAddress);

  // Deploy BetManager
  console.log("\n🎲 Deploying BetManager...");
  const BetManager = await ethers.getContractFactory("BetManager");
  
  // VRF Configuration for Mumbai testnet
  const VRF_COORDINATOR = "0x7a1BaC17Ccc5b313516C5E16fb24f76569aD4de9";
  const KEY_HASH = "0x4b09e658ed251bcafeebbc69400383d49f344ace09b9576fe248bb02c1fe7f7f";
  const SUBSCRIPTION_ID = 1; // You'll need to create this at https://vrf.chain.link/

  const betManager = await BetManager.connect(wallet).deploy(
    VRF_COORDINATOR,
    KEY_HASH,
    SUBSCRIPTION_ID,
    tokenAddress
  );
  await betManager.waitForDeployment();
  const betManagerAddress = await betManager.getAddress();
  console.log("✅ BetManager deployed to:", betManagerAddress);

  // Set up contract relationships
  console.log("\n🔗 Setting up contract relationships...");
  
  // Set authorized contracts in Treasury
  const setAuthTx = await treasury.connect(wallet).setAuthorizedContracts(betManagerAddress, stakingPoolAddress);
  await setAuthTx.wait();
  console.log("✅ Treasury authorized contracts set");

  // Fund the contracts with initial tokens
  console.log("\n💸 Funding contracts...");
  
  // Mint tokens to treasury for initial liquidity
  const initialLiquidity = ethers.parseEther("10000"); // 10,000 tokens
  const mintTreasuryTx = await token.connect(wallet).mint(treasuryAddress, initialLiquidity);
  await mintTreasuryTx.wait();
  console.log("✅ Treasury funded with", ethers.formatEther(initialLiquidity), "tokens");

  // Mint tokens to staking pool for rewards
  const stakingRewards = ethers.parseEther("5000"); // 5,000 tokens
  const mintStakingTx = await token.connect(wallet).mint(stakingPoolAddress, stakingRewards);
  await mintStakingTx.wait();
  console.log("✅ StakingPool funded with", ethers.formatEther(stakingRewards), "tokens");

  console.log("\n🎉 === Deployment Summary ===");
  console.log("Network: Polygon Mumbai Testnet");
  console.log("Deployer:", wallet.address);
  console.log("PlatformToken:", tokenAddress);
  console.log("Treasury:", treasuryAddress);
  console.log("StakingPool:", stakingPoolAddress);
  console.log("BetManager:", betManagerAddress);
  console.log("\n✅ Deployment completed successfully!");

  console.log("\n📋 Contract addresses for frontend:");
  console.log("const CONTRACT_ADDRESSES = {");
  console.log(`  PlatformToken: '${tokenAddress}',`);
  console.log(`  Treasury: '${treasuryAddress}',`);
  console.log(`  StakingPool: '${stakingPoolAddress}',`);
  console.log(`  BetManager: '${betManagerAddress}',`);
  console.log("};");

  console.log("\n⚠️  Important Next Steps:");
  console.log("1. Create a Chainlink VRF subscription at https://vrf.chain.link/");
  console.log("2. Add the BetManager address as a consumer in your VRF subscription");
  console.log("3. Fund the VRF subscription with LINK tokens");
  console.log("4. Update the VRF_SUBSCRIPTION_ID in your environment");
  console.log("5. Verify contracts on Polygonscan");
  console.log("6. Update frontend with these contract addresses");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
