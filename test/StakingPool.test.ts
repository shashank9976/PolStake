import { expect } from "chai";
import { ethers } from "hardhat";
import { Contract, Signer } from "ethers";
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";

describe("StakingPool", function () {
  let stakingPool: Contract;
  let token: Contract;
  let owner: Signer;
  let staker1: Signer;
  let staker2: Signer;

  async function deployStakingPoolFixture() {
    // Deploy platform token
    const PlatformToken = await ethers.getContractFactory("PlatformToken");
    const token = await PlatformToken.deploy();

    // Deploy StakingPool
    const StakingPool = await ethers.getContractFactory("StakingPool");
    const stakingPool = await StakingPool.deploy(
      await token.getAddress(),
      "Stake Pool Token",
      "SPT"
    );

    const [ownerSigner, staker1Signer, staker2Signer] = await ethers.getSigners();
    const owner = ownerSigner;
    const staker1 = staker1Signer;
    const staker2 = staker2Signer;

    // Mint tokens to stakers
    const mintAmount = ethers.parseEther("1000");
    await token.mint(await staker1.getAddress(), mintAmount);
    await token.mint(await staker2.getAddress(), mintAmount);

    return { stakingPool, token, owner, staker1, staker2 };
  }

  beforeEach(async function () {
    const fixture = await loadFixture(deployStakingPoolFixture);
    stakingPool = fixture.stakingPool;
    token = fixture.token;
    owner = fixture.owner;
    staker1 = fixture.staker1;
    staker2 = fixture.staker2;
  });

  describe("Deployment", function () {
    it("Should set the correct initial values", async function () {
      expect(await stakingPool.owner()).to.equal(await owner.getAddress());
      expect(await stakingPool.stakingToken()).to.equal(await token.getAddress());
      expect(await stakingPool.name()).to.equal("Stake Pool Token");
      expect(await stakingPool.symbol()).to.equal("SPT");
    });

    it("Should have correct initial pool configuration", async function () {
      const config = await stakingPool.getPoolInfo();
      expect(config.minStakeAmount).to.equal(ethers.parseEther("1"));
      expect(config.maxStakeAmount).to.equal(ethers.parseEther("1000"));
      expect(config.unstakingPeriod).to.equal(7 * 24 * 60 * 60); // 7 days
      expect(config.rewardRate).to.equal(ethers.parseEther("0.001"));
    });
  });

  describe("Staking", function () {
    it("Should allow valid staking", async function () {
      const stakeAmount = ethers.parseEther("10");
      
      await token.connect(staker1).approve(await stakingPool.getAddress(), stakeAmount);
      await stakingPool.connect(staker1).stake(stakeAmount);

      const userStake = await stakingPool.getUserStake(await staker1.getAddress());
      expect(userStake.amount).to.equal(stakeAmount);
      expect(await stakingPool.balanceOf(await staker1.getAddress())).to.equal(stakeAmount);
    });

    it("Should reject staking below minimum", async function () {
      const stakeAmount = ethers.parseEther("0.5"); // Below 1 MATIC minimum
      
      await token.connect(staker1).approve(await stakingPool.getAddress(), stakeAmount);
      
      await expect(stakingPool.connect(staker1).stake(stakeAmount))
        .to.be.revertedWithCustomError(stakingPool, "InvalidAmount");
    });

    it("Should reject staking above maximum", async function () {
      const stakeAmount = ethers.parseEther("1500"); // Above 1000 MATIC maximum
      
      await token.connect(staker1).approve(await stakingPool.getAddress(), stakeAmount);
      
      await expect(stakingPool.connect(staker1).stake(stakeAmount))
        .to.be.revertedWithCustomError(stakingPool, "ExceedsMaxStake");
    });

    it("Should update pool statistics correctly", async function () {
      const stakeAmount = ethers.parseEther("10");
      
      await token.connect(staker1).approve(await stakingPool.getAddress(), stakeAmount);
      await stakingPool.connect(staker1).stake(stakeAmount);

      const poolInfo = await stakingPool.getPoolInfo();
      expect(poolInfo.totalStaked).to.equal(stakeAmount);
    });
  });

  describe("Unstaking", function () {
    beforeEach(async function () {
      const stakeAmount = ethers.parseEther("10");
      await token.connect(staker1).approve(await stakingPool.getAddress(), stakeAmount);
      await stakingPool.connect(staker1).stake(stakeAmount);
    });

    it("Should allow unstake request", async function () {
      const unstakeAmount = ethers.parseEther("5");
      
      await stakingPool.connect(staker1).requestUnstake(unstakeAmount);

      const userStake = await stakingPool.getUserStake(await staker1.getAddress());
      expect(userStake.hasUnstakeRequest).to.be.true;
      expect(userStake.unstakeAmount).to.equal(unstakeAmount);
    });

    it("Should reject unstake request above staked amount", async function () {
      const unstakeAmount = ethers.parseEther("15"); // Above staked amount
      
      await expect(stakingPool.connect(staker1).requestUnstake(unstakeAmount))
        .to.be.revertedWithCustomError(stakingPool, "InvalidAmount");
    });

    it("Should allow unstaking after period", async function () {
      const unstakeAmount = ethers.parseEther("5");
      
      // Request unstake
      await stakingPool.connect(staker1).requestUnstake(unstakeAmount);
      
      // Fast forward time by unstaking period
      await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60 + 1]);
      await ethers.provider.send("evm_mine", []);
      
      // Complete unstake
      const initialBalance = await token.balanceOf(await staker1.getAddress());
      await stakingPool.connect(staker1).unstake();
      const finalBalance = await token.balanceOf(await staker1.getAddress());
      
      expect(finalBalance - initialBalance).to.equal(unstakeAmount);
    });

    it("Should reject unstaking before period", async function () {
      const unstakeAmount = ethers.parseEther("5");
      
      await stakingPool.connect(staker1).requestUnstake(unstakeAmount);
      
      await expect(stakingPool.connect(staker1).unstake())
        .to.be.revertedWithCustomError(stakingPool, "UnstakingPeriodNotMet");
    });
  });

  describe("Rewards", function () {
    beforeEach(async function () {
      const stakeAmount = ethers.parseEther("10");
      await token.connect(staker1).approve(await stakingPool.getAddress(), stakeAmount);
      await stakingPool.connect(staker1).stake(stakeAmount);
    });

    it("Should calculate pending rewards correctly", async function () {
      // Fast forward time to accumulate rewards
      await ethers.provider.send("evm_increaseTime", [3600]); // 1 hour
      await ethers.provider.send("evm_mine", []);
      
      const pendingRewards = await stakingPool.getPendingRewards(await staker1.getAddress());
      expect(pendingRewards).to.be.gt(0);
    });

    it("Should allow claiming rewards", async function () {
      // Add rewards to the pool
      const rewardAmount = ethers.parseEther("100");
      await token.approve(await stakingPool.getAddress(), rewardAmount);
      await stakingPool.addRewards(rewardAmount);
      
      // Fast forward time to accumulate rewards
      await ethers.provider.send("evm_increaseTime", [3600]);
      await ethers.provider.send("evm_mine", []);
      
      const initialBalance = await token.balanceOf(await staker1.getAddress());
      await stakingPool.connect(staker1).claimRewards();
      const finalBalance = await token.balanceOf(await staker1.getAddress());
      
      expect(finalBalance).to.be.gt(initialBalance);
    });
  });

  describe("Administration", function () {
    it("Should allow owner to update pool config", async function () {
      const newMinStake = ethers.parseEther("2");
      const newMaxStake = ethers.parseEther("2000");
      const newUnstakingPeriod = 14 * 24 * 60 * 60; // 14 days
      const newRewardRate = ethers.parseEther("0.002");

      await stakingPool.updatePoolConfig(
        newMinStake,
        newMaxStake,
        newUnstakingPeriod,
        newRewardRate
      );

      const config = await stakingPool.getPoolInfo();
      expect(config.minStakeAmount).to.equal(newMinStake);
      expect(config.maxStakeAmount).to.equal(newMaxStake);
      expect(config.unstakingPeriod).to.equal(newUnstakingPeriod);
      expect(config.rewardRate).to.equal(newRewardRate);
    });

    it("Should reject invalid configuration", async function () {
      const invalidMinStake = ethers.parseEther("10");
      const invalidMaxStake = ethers.parseEther("5"); // Less than minStake

      await expect(stakingPool.updatePoolConfig(
        invalidMinStake,
        invalidMaxStake,
        7 * 24 * 60 * 60,
        ethers.parseEther("0.001")
      )).to.be.revertedWithCustomError(stakingPool, "InvalidConfiguration");
    });

    it("Should allow owner to pause/unpause", async function () {
      await stakingPool.pause();
      expect(await stakingPool.paused()).to.be.true;

      await stakingPool.unpause();
      expect(await stakingPool.paused()).to.be.false;
    });

    it("Should prevent staking when paused", async function () {
      await stakingPool.pause();

      const stakeAmount = ethers.parseEther("10");
      await token.connect(staker1).approve(await stakingPool.getAddress(), stakeAmount);

      await expect(stakingPool.connect(staker1).stake(stakeAmount))
        .to.be.revertedWith("Pausable: paused");
    });
  });
});
