import { ethers } from "hardhat";

async function main() {
  console.log("Starting deployment to Polygon Amoy testnet...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());

  // Deploy PlatformToken
  console.log("\nDeploying PlatformToken...");
  const PlatformToken = await ethers.getContractFactory("PlatformToken");
  const token = await PlatformToken.deploy();
  await token.waitForDeployment();
  console.log("PlatformToken deployed to:", await token.getAddress());

  // Deploy Treasury
  console.log("\nDeploying Treasury...");
  const Treasury = await ethers.getContractFactory("Treasury");
  const treasury = await Treasury.deploy(await token.getAddress(), deployer.address);
  await treasury.waitForDeployment();
  console.log("Treasury deployed to:", await treasury.getAddress());

  // Deploy StakingPool
  console.log("\nDeploying StakingPool...");
  const StakingPool = await ethers.getContractFactory("StakingPool");
  const stakingPool = await StakingPool.deploy(await token.getAddress(), "Stake Pool Token", "SPT");
  await stakingPool.waitForDeployment();
  console.log("StakingPool deployed to:", await stakingPool.getAddress());

  // Deploy BetManager
  console.log("\nDeploying BetManager...");
  const BetManager = await ethers.getContractFactory("BetManager");
  
  // VRF Configuration for Amoy testnet
  const VRF_COORDINATOR = "0x343300b5d84D444B2ADc9116FEF1bED02BE49Cf2";
  const KEY_HASH = "0x816bedba8a50b294e5cbd47842baf240c2385f2eaf719edbd4f250a137a8c899";
  const SUBSCRIPTION_ID = "1"; // You'll need to create this at https://vrf.chain.link/amoy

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
    deployer: deployer.address,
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

  console.log("\nDeployment info:");
  console.log(JSON.stringify(deploymentInfo, null, 2));
  
  console.log("\n=== Next Steps ===");
  console.log("1. Get Amoy MATIC from: https://faucet.polygon.technology/");
  console.log("2. Create VRF subscription at: https://vrf.chain.link/amoy");
  console.log("3. Add BetManager as consumer to VRF subscription");
  console.log("4. Verify contracts on Amoy PolygonScan");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
