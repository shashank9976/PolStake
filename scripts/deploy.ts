import { ethers } from "hardhat";

async function main() {
  console.log("Starting deployment...");

  // Use provided private key
  const privateKey = "0x2bfdefa22cc7f9410dad41d14372b4d43d49486e469c1bc117996a849061c134";
  
  // Create provider for Mumbai testnet
  const provider = new ethers.JsonRpcProvider("https://rpc.ankr.com/polygon_mumbai");
  const wallet = new ethers.Wallet(privateKey, provider);
  
  console.log("Deploying contracts with account:", wallet.address);
  console.log("Account balance:", (await provider.getBalance(wallet.address)).toString());

  // Deploy PlatformToken
  console.log("\nDeploying PlatformToken...");
  const PlatformToken = await ethers.getContractFactory("PlatformToken", wallet);
  const token = await PlatformToken.deploy();
  await token.waitForDeployment();
  console.log("PlatformToken deployed to:", await token.getAddress());

  // Deploy Treasury
  console.log("\nDeploying Treasury...");
  const Treasury = await ethers.getContractFactory("Treasury", wallet);
  const treasury = await Treasury.deploy(await token.getAddress(), wallet.address);
  await treasury.waitForDeployment();
  console.log("Treasury deployed to:", await treasury.getAddress());

  // Deploy StakingPool
  console.log("\nDeploying StakingPool...");
  const StakingPool = await ethers.getContractFactory("StakingPool", wallet);
  const stakingPool = await StakingPool.deploy(await token.getAddress(), "Stake Pool Token", "SPT");
  await stakingPool.waitForDeployment();
  console.log("StakingPool deployed to:", await stakingPool.getAddress());

  // Deploy BetManager
  console.log("\nDeploying BetManager...");
  const BetManager = await ethers.getContractFactory("BetManager", wallet);
  
  // VRF Configuration for Mumbai testnet
  const VRF_COORDINATOR = "0x7a1BaC17Ccc5b313516C5E16fb24f76569aD4de9";
  const KEY_HASH = "0x4b09e658ed251bcafeebbc69400383d49f344ace09b9576fe248bb02c1fe7f7f";
  const SUBSCRIPTION_ID = "1"; // Default subscription ID for testing

  const betManager = await BetManager.deploy(
    VRF_COORDINATOR,
    KEY_HASH,
    SUBSCRIPTION_ID,
    await token.getAddress()
  );
  await betManager.waitForDeployment();
  console.log("BetManager deployed to:", await betManager.getAddress());

  // Set up contract relationships
  console.log("\nSetting up contract relationships...");
  
  // Set authorized contracts in Treasury
  await treasury.setAuthorizedContracts(await betManager.getAddress(), await stakingPool.getAddress());
  console.log("Treasury authorized contracts set");

  // Fund the contracts with initial tokens
  console.log("\nFunding contracts...");
  
  // Mint tokens to treasury for initial liquidity
  const initialLiquidity = ethers.parseEther("10000"); // 10,000 tokens
  await token.mint(await treasury.getAddress(), initialLiquidity);
  console.log("Treasury funded with", ethers.formatEther(initialLiquidity), "tokens");

  // Mint tokens to staking pool for rewards
  const stakingRewards = ethers.parseEther("5000"); // 5,000 tokens
  await token.mint(await stakingPool.getAddress(), stakingRewards);
  console.log("StakingPool funded with", ethers.formatEther(stakingRewards), "tokens");

  console.log("\n=== Deployment Summary ===");
  console.log("PlatformToken:", await token.getAddress());
  console.log("Treasury:", await treasury.getAddress());
  console.log("StakingPool:", await stakingPool.getAddress());
  console.log("BetManager:", await betManager.getAddress());
  console.log("\nDeployment completed successfully!");

  // Save deployment addresses
  const deploymentInfo = {
    network: await ethers.provider.getNetwork(),
    timestamp: new Date().toISOString(),
    deployer: wallet.address,
    contracts: {
      PlatformToken: await token.getAddress(),
      Treasury: await treasury.getAddress(),
      StakingPool: await stakingPool.getAddress(),
      BetManager: await betManager.getAddress(),
    },
    vrfConfig: {
      coordinator: VRF_COORDINATOR,
      keyHash: KEY_HASH,
      subscriptionId: SUBSCRIPTION_ID,
    }
  };

  console.log("\nDeployment info saved to deployment.json");
  console.log(JSON.stringify(deploymentInfo, null, 2));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
