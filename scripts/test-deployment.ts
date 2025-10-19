import { ethers } from "hardhat";

async function main() {
  console.log("Testing deployed contracts on Polygon Amoy...");

  // Contract addresses
  const addresses = {
    PlatformToken: "0xD9579b23036371F79c31C2a265b61a2B898a855C",
    Treasury: "0x862E734e71abf51fAd70f1DD24a210cc2DD4E271",
    StakingPool: "0x76A7E3cfB2FD5Af02AA423Fecb97A2B7b7dabe62",
    BetManager: "0xCBe88062d58D6DF451C69A105B87211A41D54380",
  };

  // Get contract instances
  const PlatformToken = await ethers.getContractFactory("PlatformToken");
  const Treasury = await ethers.getContractFactory("Treasury");
  const StakingPool = await ethers.getContractFactory("StakingPool");
  const BetManager = await ethers.getContractFactory("BetManager");

  const token = PlatformToken.attach(addresses.PlatformToken);
  const treasury = Treasury.attach(addresses.Treasury);
  const stakingPool = StakingPool.attach(addresses.StakingPool);
  const betManager = BetManager.attach(addresses.BetManager);

  console.log("\n=== Contract Verification ===");

  // Test PlatformToken
  try {
    const name = await token.name();
    const symbol = await token.symbol();
    const totalSupply = await token.totalSupply();
    console.log(`✅ PlatformToken: ${name} (${symbol}) - Total Supply: ${ethers.formatEther(totalSupply)}`);
  } catch (error) {
    console.log(`❌ PlatformToken error:`, error.message);
  }

  // Test Treasury
  try {
    const config = await treasury.getTreasuryConfig();
    const state = await treasury.getTreasuryState();
    console.log(`✅ Treasury: House Edge ${config.houseEdge/100}%, Reserve: ${ethers.formatEther(state.currentReserve)} MATIC`);
  } catch (error) {
    console.log(`❌ Treasury error:`, error.message);
  }

  // Test StakingPool
  try {
    const poolInfo = await stakingPool.getPoolInfo();
    console.log(`✅ StakingPool: Total Staked ${ethers.formatEther(poolInfo.totalStaked)} MATIC, Reward Rate ${ethers.formatEther(poolInfo.rewardRate)}/sec`);
  } catch (error) {
    console.log(`❌ StakingPool error:`, error.message);
  }

  // Test BetManager
  try {
    const gameConfig = await betManager.gameConfig();
    const stats = await betManager.getContractStats();
    console.log(`✅ BetManager: Min Bet ${ethers.formatEther(gameConfig.minBet)} MATIC, Total Bets ${stats.totalBetsCount}`);
  } catch (error) {
    console.log(`❌ BetManager error:`, error.message);
  }

  console.log("\n=== Contract Links ===");
  console.log(`PlatformToken: https://amoy.polygonscan.com/address/${addresses.PlatformToken}`);
  console.log(`Treasury: https://amoy.polygonscan.com/address/${addresses.Treasury}`);
  console.log(`StakingPool: https://amoy.polygonscan.com/address/${addresses.StakingPool}`);
  console.log(`BetManager: https://amoy.polygonscan.com/address/${addresses.BetManager}`);

  console.log("\n=== Next Steps ===");
  console.log("1. Create VRF subscription at: https://vrf.chain.link/amoy");
  console.log("2. Add BetManager as consumer to VRF subscription");
  console.log("3. Start frontend: cd frontend && npm start");
  console.log("4. Test betting and staking functionality");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
