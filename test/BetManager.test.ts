import { expect } from "chai";
import { ethers } from "hardhat";
import { Contract, Signer } from "ethers";
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";

describe("BetManager", function () {
  // Mock VRF Coordinator for testing
  let mockVRFCoordinator: Contract;
  let betManager: Contract;
  let token: Contract;
  let owner: Signer;
  let player1: Signer;
  let player2: Signer;

  const VRF_SUBSCRIPTION_ID = 1;
  const VRF_KEY_HASH = "0x4b09e658ed251bcafeebbc69400383d49f344ace09b9576fe248bb02c1fe7f7f";

  async function deployBetManagerFixture() {
    // Deploy mock VRF Coordinator
    const MockVRFCoordinator = await ethers.getContractFactory("MockVRFCoordinator");
    mockVRFCoordinator = await MockVRFCoordinator.deploy();

    // Deploy platform token
    const PlatformToken = await ethers.getContractFactory("PlatformToken");
    token = await PlatformToken.deploy();

    // Deploy BetManager
    const BetManager = await ethers.getContractFactory("BetManager");
    betManager = await BetManager.deploy(
      await mockVRFCoordinator.getAddress(),
      VRF_KEY_HASH,
      VRF_SUBSCRIPTION_ID,
      await token.getAddress()
    );

    const [ownerSigner, player1Signer, player2Signer] = await ethers.getSigners();
    owner = ownerSigner;
    player1 = player1Signer;
    player2 = player2Signer;

    return { betManager, token, mockVRFCoordinator, owner, player1, player2 };
  }

  beforeEach(async function () {
    const fixture = await loadFixture(deployBetManagerFixture);
    betManager = fixture.betManager;
    token = fixture.token;
    mockVRFCoordinator = fixture.mockVRFCoordinator;
    owner = fixture.owner;
    player1 = fixture.player1;
    player2 = fixture.player2;
  });

  describe("Deployment", function () {
    it("Should set the correct initial values", async function () {
      expect(await betManager.owner()).to.equal(await owner.getAddress());
      expect(await betManager.token()).to.equal(await token.getAddress());
      expect(await betManager.subscriptionId()).to.equal(VRF_SUBSCRIPTION_ID);
    });

    it("Should have correct initial game configuration", async function () {
      const config = await betManager.gameConfig();
      expect(config.minBet).to.equal(ethers.parseEther("0.001"));
      expect(config.maxBet).to.equal(ethers.parseEther("10"));
      expect(config.houseEdge).to.equal(200); // 2%
      expect(config.maxPayout).to.equal(ethers.parseEther("100"));
    });
  });

  describe("Betting", function () {
    it("Should allow valid bets", async function () {
      const betAmount = ethers.parseEther("0.1");
      const choice = 50;

      await expect(betManager.connect(player1).placeBet(choice, { value: betAmount }))
        .to.emit(betManager, "BetPlaced")
        .withArgs(await player1.getAddress(), 1, betAmount, choice, await betManager.provider.getBlock("latest").then(b => b.timestamp));
    });

    it("Should reject bets below minimum", async function () {
      const betAmount = ethers.parseEther("0.0001"); // Below 0.001 minimum
      const choice = 50;

      await expect(betManager.connect(player1).placeBet(choice, { value: betAmount }))
        .to.be.revertedWithCustomError(betManager, "InvalidBetAmount");
    });

    it("Should reject bets above maximum", async function () {
      const betAmount = ethers.parseEther("20"); // Above 10 maximum
      const choice = 50;

      await expect(betManager.connect(player1).placeBet(choice, { value: betAmount }))
        .to.be.revertedWithCustomError(betManager, "InvalidBetAmount");
    });

    it("Should reject invalid choices", async function () {
      const betAmount = ethers.parseEther("0.1");
      const choice = 100; // Above 99

      await expect(betManager.connect(player1).placeBet(choice, { value: betAmount }))
        .to.be.revertedWithCustomError(betManager, "InvalidChoice");
    });

    it("Should update statistics correctly", async function () {
      const betAmount = ethers.parseEther("0.1");
      const choice = 50;

      await betManager.connect(player1).placeBet(choice, { value: betAmount });

      const stats = await betManager.getContractStats();
      expect(stats.totalBetsCount).to.equal(1);
      expect(stats.totalVolumeAmount).to.equal(betAmount);

      const playerStats = await betManager.getPlayerStats(await player1.getAddress());
      expect(playerStats.totalBetsCount).to.equal(1);
    });
  });

  describe("Bet Settlement", function () {
    it("Should settle bets correctly when player wins", async function () {
      const betAmount = ethers.parseEther("1");
      const choice = 50;

      // Place bet
      await betManager.connect(player1).placeBet(choice, { value: betAmount });

      // Mock VRF response with winning number
      const requestId = 1;
      const randomWords = [50]; // Same as choice, so player wins

      await mockVRFCoordinator.fulfillRandomWords(requestId, randomWords);

      // Check bet settlement
      const bet = await betManager.getBet(requestId);
      expect(bet.settled).to.be.true;
      expect(bet.payout).to.be.gt(0);

      // Check pending winnings
      const playerStats = await betManager.getPlayerStats(await player1.getAddress());
      expect(playerStats.pendingAmount).to.be.gt(0);
    });

    it("Should settle bets correctly when player loses", async function () {
      const betAmount = ethers.parseEther("1");
      const choice = 50;

      // Place bet
      await betManager.connect(player1).placeBet(choice, { value: betAmount });

      // Mock VRF response with losing number
      const requestId = 1;
      const randomWords = [25]; // Different from choice, so player loses

      await mockVRFCoordinator.fulfillRandomWords(requestId, randomWords);

      // Check bet settlement
      const bet = await betManager.getBet(requestId);
      expect(bet.settled).to.be.true;
      expect(bet.payout).to.equal(0);

      // Check no pending winnings
      const playerStats = await betManager.getPlayerStats(await player1.getAddress());
      expect(playerStats.pendingAmount).to.equal(0);
    });

    it("Should prevent double settlement", async function () {
      const betAmount = ethers.parseEther("1");
      const choice = 50;

      await betManager.connect(player1).placeBet(choice, { value: betAmount });

      const requestId = 1;
      const randomWords = [50];

      // First settlement
      await mockVRFCoordinator.fulfillRandomWords(requestId, randomWords);

      // Second settlement should fail
      await expect(mockVRFCoordinator.fulfillRandomWords(requestId, randomWords))
        .to.be.revertedWithCustomError(betManager, "BetAlreadySettled");
    });
  });

  describe("Withdrawals", function () {
    it("Should allow withdrawal of winnings", async function () {
      const betAmount = ethers.parseEther("1");
      const choice = 50;

      // Place and win bet
      await betManager.connect(player1).placeBet(choice, { value: betAmount });
      await mockVRFCoordinator.fulfillRandomWords(1, [50]);

      const initialBalance = await ethers.provider.getBalance(await player1.getAddress());
      
      // Withdraw winnings
      await betManager.connect(player1).withdrawWinnings();

      const finalBalance = await ethers.provider.getBalance(await player1.getAddress());
      expect(finalBalance).to.be.gt(initialBalance);
    });

    it("Should reject withdrawal with no winnings", async function () {
      await expect(betManager.connect(player1).withdrawWinnings())
        .to.be.revertedWithCustomError(betManager, "InsufficientBalance");
    });
  });

  describe("Administration", function () {
    it("Should allow owner to update game config", async function () {
      const newMinBet = ethers.parseEther("0.01");
      const newMaxBet = ethers.parseEther("20");
      const newHouseEdge = 300; // 3%
      const newMaxPayout = ethers.parseEther("200");

      await betManager.updateGameConfig(newMinBet, newMaxBet, newHouseEdge, newMaxPayout);

      const config = await betManager.gameConfig();
      expect(config.minBet).to.equal(newMinBet);
      expect(config.maxBet).to.equal(newMaxBet);
      expect(config.houseEdge).to.equal(newHouseEdge);
      expect(config.maxPayout).to.equal(newMaxPayout);
    });

    it("Should reject invalid configuration", async function () {
      const invalidMinBet = ethers.parseEther("10");
      const invalidMaxBet = ethers.parseEther("5"); // Less than minBet

      await expect(betManager.updateGameConfig(invalidMinBet, invalidMaxBet, 200, ethers.parseEther("100")))
        .to.be.revertedWithCustomError(betManager, "InvalidConfiguration");
    });

    it("Should allow owner to pause/unpause", async function () {
      await betManager.pause();
      expect(await betManager.paused()).to.be.true;

      await betManager.unpause();
      expect(await betManager.paused()).to.be.false;
    });

    it("Should prevent betting when paused", async function () {
      await betManager.pause();

      const betAmount = ethers.parseEther("0.1");
      const choice = 50;

      await expect(betManager.connect(player1).placeBet(choice, { value: betAmount }))
        .to.be.revertedWith("Pausable: paused");
    });

    it("Should allow emergency withdraw", async function () {
      // Fund the contract
      await betManager.connect(player1).placeBet(50, { value: ethers.parseEther("1") });

      const initialBalance = await ethers.provider.getBalance(await owner.getAddress());
      
      await betManager.emergencyWithdraw();

      const finalBalance = await ethers.provider.getBalance(await owner.getAddress());
      expect(finalBalance).to.be.gt(initialBalance);
    });
  });
});
