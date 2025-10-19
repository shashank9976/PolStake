import { ethers } from "hardhat";

async function main() {
  const network = await ethers.provider.getNetwork();
  console.log(`Verifying contracts on ${network.name} (${network.chainId})`);

  // Contract addresses from deployment
  const contracts = {
    PlatformToken: process.env.PLATFORM_TOKEN_ADDRESS,
    Treasury: process.env.TREASURY_ADDRESS,
    StakingPool: process.env.STAKING_POOL_ADDRESS,
    BetManager: process.env.BET_MANAGER_ADDRESS,
  };

  // Verify each contract
  for (const [name, address] of Object.entries(contracts)) {
    if (!address) {
      console.log(`Skipping ${name} - no address provided`);
      continue;
    }

    try {
      console.log(`Verifying ${name} at ${address}...`);
      
      // Run hardhat verify command
      const { exec } = require('child_process');
      const command = `npx hardhat verify --network ${network.name} ${address}`;
      
      exec(command, (error, stdout, stderr) => {
        if (error) {
          console.error(`Error verifying ${name}:`, error.message);
          return;
        }
        if (stderr) {
          console.error(`Stderr for ${name}:`, stderr);
          return;
        }
        console.log(`Successfully verified ${name}`);
        console.log(stdout);
      });
      
    } catch (error) {
      console.error(`Failed to verify ${name}:`, error);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
