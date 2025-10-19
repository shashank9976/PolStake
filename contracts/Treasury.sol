// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title Treasury
 * @dev Manages house profits, fees, and bankroll for the platform
 * @notice Central treasury for managing platform finances and distributions
 */
contract Treasury is ReentrancyGuard, Pausable, Ownable {
    using SafeERC20 for IERC20;

    // Treasury configuration
    struct TreasuryConfig {
        uint256 houseEdgeRate; // House edge in basis points
        uint256 stakerRewardRate; // Percentage of profits to stakers
        uint256 platformFeeRate; // Platform fee in basis points
        uint256 minReserveRatio; // Minimum reserve ratio (reserve/totalDeposits)
        uint256 maxWithdrawalAmount; // Maximum withdrawal per transaction
    }

    // Treasury state
    struct TreasuryState {
        uint256 totalDeposits;
        uint256 totalWithdrawals;
        uint256 totalHouseProfits;
        uint256 totalStakerRewards;
        uint256 totalPlatformFees;
        uint256 currentReserve;
        uint256 lastUpdateTime;
    }

    // State variables
    TreasuryConfig public config;
    TreasuryState public state;
    
    IERC20 public immutable token; // Platform token
    address public betManager; // BetManager contract address
    address public stakingPool; // StakingPool contract address
    address public platformWallet; // Platform fee recipient
    
    // Daily limits for withdrawals
    mapping(uint256 => uint256) public dailyWithdrawals; // day => amount
    uint256 public constant DAILY_WITHDRAWAL_LIMIT = 100 ether;
    
    // Events
    event DepositsReceived(uint256 amount, uint256 timestamp);
    event WithdrawalsProcessed(uint256 amount, uint256 timestamp);
    event HouseProfitsAdded(uint256 amount, uint256 timestamp);
    event StakerRewardsDistributed(uint256 amount, uint256 timestamp);
    event PlatformFeesCollected(uint256 amount, uint256 timestamp);
    event TreasuryConfigUpdated(
        uint256 houseEdgeRate,
        uint256 stakerRewardRate,
        uint256 platformFeeRate,
        uint256 minReserveRatio,
        uint256 maxWithdrawalAmount
    );
    event EmergencyWithdraw(uint256 amount, uint256 timestamp);

    // Errors
    error UnauthorizedCaller();
    error InsufficientReserve();
    error ExceedsDailyLimit();
    error ExceedsMaxWithdrawal();
    error InvalidConfiguration();
    error TransferFailed();
    error InvalidAmount();

    modifier onlyAuthorized() {
        if (msg.sender != betManager && msg.sender != stakingPool && msg.sender != owner()) {
            revert UnauthorizedCaller();
        }
        _;
    }

    constructor(
        address _token,
        address _platformWallet
    ) {
        token = IERC20(_token);
        platformWallet = _platformWallet;
        
        // Initialize treasury configuration
        config = TreasuryConfig({
            houseEdgeRate: 200, // 2% house edge
            stakerRewardRate: 50, // 50% of profits to stakers
            platformFeeRate: 10, // 0.1% platform fee
            minReserveRatio: 1000, // 10% minimum reserve
            maxWithdrawalAmount: 10 ether // 10 MATIC max per withdrawal
        });
        
        state = TreasuryState({
            totalDeposits: 0,
            totalWithdrawals: 0,
            totalHouseProfits: 0,
            totalStakerRewards: 0,
            totalPlatformFees: 0,
            currentReserve: 0,
            lastUpdateTime: block.timestamp
        });
    }

    /**
     * @dev Set authorized contracts (only owner)
     * @param _betManager BetManager contract address
     * @param _stakingPool StakingPool contract address
     */
    function setAuthorizedContracts(
        address _betManager,
        address _stakingPool
    ) external onlyOwner {
        betManager = _betManager;
        stakingPool = _stakingPool;
    }

    /**
     * @dev Process deposits from betting
     * @param amount Deposit amount
     */
    function processDeposits(uint256 amount) external onlyAuthorized {
        if (amount == 0) {
            revert InvalidAmount();
        }

        state.totalDeposits += amount;
        state.currentReserve += amount;
        state.lastUpdateTime = block.timestamp;

        emit DepositsReceived(amount, block.timestamp);
    }

    /**
     * @dev Process withdrawals for payouts
     * @param amount Withdrawal amount
     * @param recipient Recipient address
     */
    function processWithdrawals(uint256 amount, address recipient) external onlyAuthorized {
        if (amount == 0) {
            revert InvalidAmount();
        }
        
        if (amount > config.maxWithdrawalAmount) {
            revert ExceedsMaxWithdrawal();
        }

        // Check daily withdrawal limit
        uint256 today = block.timestamp / 1 days;
        if (dailyWithdrawals[today] + amount > DAILY_WITHDRAWAL_LIMIT) {
            revert ExceedsDailyLimit();
        }

        // Check reserve requirements
        uint256 requiredReserve = (state.totalDeposits * config.minReserveRatio) / 10000;
        if (state.currentReserve - amount < requiredReserve) {
            revert InsufficientReserve();
        }

        state.totalWithdrawals += amount;
        state.currentReserve -= amount;
        dailyWithdrawals[today] += amount;
        state.lastUpdateTime = block.timestamp;

        token.safeTransfer(recipient, amount);

        emit WithdrawalsProcessed(amount, block.timestamp);
    }

    /**
     * @dev Add house profits from betting
     * @param amount Profit amount
     */
    function addHouseProfits(uint256 amount) external onlyAuthorized {
        if (amount == 0) {
            revert InvalidAmount();
        }

        state.totalHouseProfits += amount;
        state.currentReserve += amount;
        state.lastUpdateTime = block.timestamp;

        emit HouseProfitsAdded(amount, block.timestamp);
    }

    /**
     * @dev Distribute rewards to stakers
     * @param amount Reward amount
     */
    function distributeStakerRewards(uint256 amount) external onlyAuthorized {
        if (amount == 0) {
            revert InvalidAmount();
        }
        
        if (amount > state.currentReserve) {
            revert InsufficientReserve();
        }

        state.totalStakerRewards += amount;
        state.currentReserve -= amount;
        state.lastUpdateTime = block.timestamp;

        // Transfer to staking pool for distribution
        token.safeTransfer(stakingPool, amount);

        emit StakerRewardsDistributed(amount, block.timestamp);
    }

    /**
     * @dev Collect platform fees
     * @param amount Fee amount
     */
    function collectPlatformFees(uint256 amount) external onlyAuthorized {
        if (amount == 0) {
            revert InvalidAmount();
        }
        
        if (amount > state.currentReserve) {
            revert InsufficientReserve();
        }

        state.totalPlatformFees += amount;
        state.currentReserve -= amount;
        state.lastUpdateTime = block.timestamp;

        token.safeTransfer(platformWallet, amount);

        emit PlatformFeesCollected(amount, block.timestamp);
    }

    /**
     * @dev Calculate and distribute profits automatically
     * @param totalBetAmount Total bet amount for the period
     * @param totalPayouts Total payouts for the period
     */
    function calculateAndDistributeProfits(
        uint256 totalBetAmount,
        uint256 totalPayouts
    ) external onlyAuthorized {
        if (totalBetAmount == 0) {
            return;
        }

        // Calculate house edge profit
        uint256 houseEdgeProfit = (totalBetAmount * config.houseEdgeRate) / 10000;
        
        // Calculate platform fee
        uint256 platformFee = (totalBetAmount * config.platformFeeRate) / 10000;
        
        // Calculate net profit (house edge - platform fee)
        uint256 netProfit = houseEdgeProfit - platformFee;
        
        // Calculate staker rewards (percentage of net profit)
        uint256 stakerReward = (netProfit * config.stakerRewardRate) / 100;

        // Add profits to treasury
        state.totalHouseProfits += houseEdgeProfit;
        state.currentReserve += houseEdgeProfit;
        state.lastUpdateTime = block.timestamp;
        emit HouseProfitsAdded(houseEdgeProfit, block.timestamp);
        
        // Collect platform fees
        state.totalPlatformFees += platformFee;
        state.currentReserve -= platformFee;
        state.lastUpdateTime = block.timestamp;
        token.safeTransfer(platformWallet, platformFee);
        emit PlatformFeesCollected(platformFee, block.timestamp);
        
        // Distribute staker rewards
        if (stakerReward > 0) {
            state.totalStakerRewards += stakerReward;
            state.currentReserve -= stakerReward;
            state.lastUpdateTime = block.timestamp;
            token.safeTransfer(stakingPool, stakerReward);
            emit StakerRewardsDistributed(stakerReward, block.timestamp);
        }
    }

    /**
     * @dev Update treasury configuration (only owner)
     */
    function updateTreasuryConfig(
        uint256 _houseEdgeRate,
        uint256 _stakerRewardRate,
        uint256 _platformFeeRate,
        uint256 _minReserveRatio,
        uint256 _maxWithdrawalAmount
    ) external onlyOwner {
        if (_houseEdgeRate > 1000 || _stakerRewardRate > 100 || _platformFeeRate > 1000) {
            revert InvalidConfiguration();
        }

        config.houseEdgeRate = _houseEdgeRate;
        config.stakerRewardRate = _stakerRewardRate;
        config.platformFeeRate = _platformFeeRate;
        config.minReserveRatio = _minReserveRatio;
        config.maxWithdrawalAmount = _maxWithdrawalAmount;

        emit TreasuryConfigUpdated(
            _houseEdgeRate,
            _stakerRewardRate,
            _platformFeeRate,
            _minReserveRatio,
            _maxWithdrawalAmount
        );
    }

    /**
     * @dev Emergency withdraw (only owner)
     * @param amount Amount to withdraw
     */
    function emergencyWithdraw(uint256 amount) external onlyOwner {
        if (amount > state.currentReserve) {
            revert InsufficientReserve();
        }

        state.currentReserve -= amount;
        state.lastUpdateTime = block.timestamp;

        token.safeTransfer(owner(), amount);

        emit EmergencyWithdraw(amount, block.timestamp);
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
     * @dev Get treasury state
     * @return Current treasury state
     */
    function getTreasuryState() external view returns (TreasuryState memory) {
        return state;
    }

    /**
     * @dev Get treasury configuration
     * @return Current treasury configuration
     */
    function getTreasuryConfig() external view returns (TreasuryConfig memory) {
        return config;
    }

    /**
     * @dev Get daily withdrawal amount for a specific day
     * @param day Day timestamp (block.timestamp / 1 days)
     * @return Amount withdrawn on that day
     */
    function getDailyWithdrawal(uint256 day) external view returns (uint256) {
        return dailyWithdrawals[day];
    }

    /**
     * @dev Check if withdrawal is allowed
     * @param amount Amount to withdraw
     * @return Whether withdrawal is allowed
     */
    function isWithdrawalAllowed(uint256 amount) external view returns (bool) {
        if (amount > config.maxWithdrawalAmount) {
            return false;
        }

        uint256 today = block.timestamp / 1 days;
        if (dailyWithdrawals[today] + amount > DAILY_WITHDRAWAL_LIMIT) {
            return false;
        }

        uint256 requiredReserve = (state.totalDeposits * config.minReserveRatio) / 10000;
        if (state.currentReserve - amount < requiredReserve) {
            return false;
        }

        return true;
    }
}
