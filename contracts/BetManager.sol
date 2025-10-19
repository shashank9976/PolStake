// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@chainlink/contracts/src/v0.8/vrf/VRFConsumerBaseV2.sol";
import "@chainlink/contracts/src/v0.8/interfaces/VRFCoordinatorV2Interface.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title BetManager
 * @dev Manages betting functionality with Chainlink VRF for provable randomness
 * @notice This contract handles bet placement, randomness requests, and bet settlement
 */
contract BetManager is VRFConsumerBaseV2, ReentrancyGuard, Pausable, Ownable {
    using SafeERC20 for IERC20;

    // Chainlink VRF configuration
    VRFCoordinatorV2Interface public immutable COORDINATOR;
    uint64 public immutable subscriptionId;
    bytes32 public immutable keyHash;
    uint32 public constant CALLBACK_GAS_LIMIT = 200_000;
    uint16 public constant REQUEST_CONFIRMATIONS = 3;
    uint32 public constant NUM_WORDS = 1;

    // Bet structure
    struct Bet {
        address player;
        uint256 amount;
        uint8 choice; // 0-99 for percentage-based betting
        bool settled;
        uint256 timestamp;
        uint256 payout;
    }

    // Game configuration
    struct GameConfig {
        uint256 minBet;
        uint256 maxBet;
        uint256 houseEdge; // in basis points (100 = 1%)
        uint256 maxPayout; // maximum payout per bet
    }

    // State variables
    mapping(uint256 => Bet) public bets; // requestId => Bet
    mapping(address => uint256) public pendingWinnings;
    mapping(address => uint256) public totalBets;
    mapping(address => uint256) public totalWinnings;
    
    GameConfig public gameConfig;
    IERC20 public token; // Platform token (MATIC or custom ERC20)
    
    uint256 public totalBetsPlaced;
    uint256 public totalVolume;
    uint256 public totalPayouts;
    
    // Events
    event BetPlaced(
        address indexed player,
        uint256 indexed requestId,
        uint256 amount,
        uint8 choice,
        uint256 timestamp
    );
    
    event BetSettled(
        address indexed player,
        uint256 indexed requestId,
        uint256 outcome,
        bool won,
        uint256 payout
    );
    
    event WinningsWithdrawn(
        address indexed player,
        uint256 amount
    );
    
    event GameConfigUpdated(
        uint256 minBet,
        uint256 maxBet,
        uint256 houseEdge,
        uint256 maxPayout
    );

    // Errors
    error InvalidBetAmount();
    error InvalidChoice();
    error BetAlreadySettled();
    error InsufficientBalance();
    error TransferFailed();
    error InvalidConfiguration();

    constructor(
        address _vrfCoordinator,
        bytes32 _keyHash,
        uint64 _subscriptionId,
        address _token
    ) VRFConsumerBaseV2(_vrfCoordinator) {
        COORDINATOR = VRFCoordinatorV2Interface(_vrfCoordinator);
        keyHash = _keyHash;
        subscriptionId = _subscriptionId;
        token = IERC20(_token);
        
        // Initialize game configuration
        gameConfig = GameConfig({
            minBet: 0.001 ether, // 0.001 MATIC minimum
            maxBet: 10 ether,    // 10 MATIC maximum
            houseEdge: 200,      // 2% house edge
            maxPayout: 100 ether // 100 MATIC max payout
        });
    }

    /**
     * @dev Place a bet with a choice (0-99)
     * @param choice The player's choice (0-99)
     */
    function placeBet(uint8 choice) external payable whenNotPaused nonReentrant {
        if (msg.value < gameConfig.minBet || msg.value > gameConfig.maxBet) {
            revert InvalidBetAmount();
        }
        
        if (choice > 99) {
            revert InvalidChoice();
        }

        // Request randomness from Chainlink VRF
        uint256 requestId = COORDINATOR.requestRandomWords(
            keyHash,
            subscriptionId,
            REQUEST_CONFIRMATIONS,
            CALLBACK_GAS_LIMIT,
            NUM_WORDS
        );

        // Store bet information
        bets[requestId] = Bet({
            player: msg.sender,
            amount: msg.value,
            choice: choice,
            settled: false,
            timestamp: block.timestamp,
            payout: 0
        });

        // Update statistics
        totalBetsPlaced++;
        totalVolume += msg.value;
        totalBets[msg.sender]++;

        emit BetPlaced(msg.sender, requestId, msg.value, choice, block.timestamp);
    }

    /**
     * @dev Callback function called by VRF Coordinator
     * @param requestId The request ID from VRF
     * @param randomWords Array of random words
     */
    function fulfillRandomWords(
        uint256 requestId,
        uint256[] memory randomWords
    ) internal override {
        Bet storage bet = bets[requestId];
        
        if (bet.settled) {
            revert BetAlreadySettled();
        }

        // Generate outcome (0-99)
        uint256 outcome = randomWords[0] % 100;
        
        // Check if player won (simplified: player wins if their choice matches outcome)
        bool won = (bet.choice == outcome);
        uint256 payout = 0;

        if (won) {
            // Calculate payout: bet amount * (100 - houseEdge) / houseEdge
            // This gives approximately 98% return for 2% house edge
            payout = (bet.amount * (10000 - gameConfig.houseEdge)) / 10000;
            
            // Apply maximum payout limit
            if (payout > gameConfig.maxPayout) {
                payout = gameConfig.maxPayout;
            }
            
            // Store winnings for withdrawal
            pendingWinnings[bet.player] += payout;
            totalWinnings[bet.player] += payout;
            totalPayouts += payout;
        }

        // Update bet status
        bet.settled = true;
        bet.payout = payout;

        emit BetSettled(bet.player, requestId, outcome, won, payout);
    }

    /**
     * @dev Withdraw pending winnings
     */
    function withdrawWinnings() external nonReentrant {
        uint256 amount = pendingWinnings[msg.sender];
        if (amount == 0) {
            revert InsufficientBalance();
        }

        pendingWinnings[msg.sender] = 0;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        if (!success) {
            revert TransferFailed();
        }

        emit WinningsWithdrawn(msg.sender, amount);
    }

    /**
     * @dev Update game configuration (only owner)
     * @param _minBet New minimum bet amount
     * @param _maxBet New maximum bet amount
     * @param _houseEdge New house edge in basis points
     * @param _maxPayout New maximum payout amount
     */
    function updateGameConfig(
        uint256 _minBet,
        uint256 _maxBet,
        uint256 _houseEdge,
        uint256 _maxPayout
    ) external onlyOwner {
        if (_minBet >= _maxBet || _houseEdge > 1000 || _maxPayout == 0) {
            revert InvalidConfiguration();
        }

        gameConfig = GameConfig({
            minBet: _minBet,
            maxBet: _maxBet,
            houseEdge: _houseEdge,
            maxPayout: _maxPayout
        });

        emit GameConfigUpdated(_minBet, _maxBet, _houseEdge, _maxPayout);
    }

    /**
     * @dev Pause the contract (only owner)
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Unpause the contract (only owner)
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @dev Emergency withdraw (only owner)
     */
    function emergencyWithdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        (bool success, ) = payable(owner()).call{value: balance}("");
        if (!success) {
            revert TransferFailed();
        }
    }

    /**
     * @dev Get bet details by request ID
     * @param requestId The VRF request ID
     * @return bet The bet structure
     */
    function getBet(uint256 requestId) external view returns (Bet memory) {
        return bets[requestId];
    }

    /**
     * @dev Get player statistics
     * @param player The player address
     * @return totalBetsCount Total number of bets placed
     * @return totalWinningsAmount Total winnings amount
     * @return pendingAmount Pending winnings amount
     */
    function getPlayerStats(address player) external view returns (
        uint256 totalBetsCount,
        uint256 totalWinningsAmount,
        uint256 pendingAmount
    ) {
        return (
            totalBets[player],
            totalWinnings[player],
            pendingWinnings[player]
        );
    }

    /**
     * @dev Get contract statistics
     * @return totalBetsCount Total bets placed
     * @return totalVolumeAmount Total volume
     * @return totalPayoutsAmount Total payouts
     * @return contractBalance Current contract balance
     */
    function getContractStats() external view returns (
        uint256 totalBetsCount,
        uint256 totalVolumeAmount,
        uint256 totalPayoutsAmount,
        uint256 contractBalance
    ) {
        return (
            totalBetsPlaced,
            totalVolume,
            totalPayouts,
            address(this).balance
        );
    }
}
