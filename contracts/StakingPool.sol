// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title StakingPool
 * @dev Liquidity pool for stakers to earn yield from house profits
 * @notice Users can stake tokens to provide liquidity and earn rewards
 */
contract StakingPool is ERC20, ReentrancyGuard, Pausable, Ownable {
    using SafeERC20 for IERC20;

    // Staking token (MATIC or platform token)
    IERC20 public immutable stakingToken;
    
    // Pool configuration
    struct PoolConfig {
        uint256 minStakeAmount;
        uint256 maxStakeAmount;
        uint256 unstakingPeriod; // Time delay before unstaking
        uint256 rewardRate; // Rewards per second per token
        uint256 totalStaked;
        uint256 totalRewards;
        uint256 lastUpdateTime;
    }

    // User staking information
    struct UserStake {
        uint256 amount;
        uint256 rewardDebt;
        uint256 unstakeRequestTime;
        uint256 unstakeAmount;
        bool hasUnstakeRequest;
    }

    // State variables
    PoolConfig public poolConfig;
    mapping(address => UserStake) public userStakes;
    mapping(address => uint256) public pendingRewards;
    
    uint256 public constant PRECISION = 1e18;
    uint256 public constant MAX_REWARD_RATE = 1e18; // Max 1 token per second per staked token
    
    // Events
    event Staked(address indexed user, uint256 amount, uint256 timestamp);
    event UnstakeRequested(address indexed user, uint256 amount, uint256 timestamp);
    event Unstaked(address indexed user, uint256 amount, uint256 timestamp);
    event RewardsClaimed(address indexed user, uint256 amount, uint256 timestamp);
    event PoolConfigUpdated(
        uint256 minStakeAmount,
        uint256 maxStakeAmount,
        uint256 unstakingPeriod,
        uint256 rewardRate
    );
    event RewardsAdded(uint256 amount, uint256 timestamp);

    // Errors
    error InvalidAmount();
    error InsufficientBalance();
    error UnstakingPeriodNotMet();
    error NoUnstakeRequest();
    error TransferFailed();
    error InvalidConfiguration();
    error ExceedsMaxStake();

    constructor(
        address _stakingToken,
        string memory _name,
        string memory _symbol
    ) ERC20(_name, _symbol) {
        stakingToken = IERC20(_stakingToken);
        
        // Initialize pool configuration
        poolConfig = PoolConfig({
            minStakeAmount: 1 ether, // 1 MATIC minimum stake
            maxStakeAmount: 1000 ether, // 1000 MATIC maximum stake
            unstakingPeriod: 7 days, // 7 days unstaking period
            rewardRate: 1e15, // 0.001 tokens per second per staked token
            totalStaked: 0,
            totalRewards: 0,
            lastUpdateTime: block.timestamp
        });
    }

    /**
     * @dev Stake tokens into the pool
     * @param amount Amount of tokens to stake
     */
    function stake(uint256 amount) external whenNotPaused nonReentrant {
        if (amount < poolConfig.minStakeAmount) {
            revert InvalidAmount();
        }
        
        if (userStakes[msg.sender].amount + amount > poolConfig.maxStakeAmount) {
            revert ExceedsMaxStake();
        }

        // Update rewards before staking
        _updateRewards(msg.sender);

        // Transfer tokens from user
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);

        // Update user stake
        userStakes[msg.sender].amount += amount;
        userStakes[msg.sender].rewardDebt = (userStakes[msg.sender].amount * _getAccumulatedRewards()) / PRECISION;

        // Update pool state
        poolConfig.totalStaked += amount;
        poolConfig.lastUpdateTime = block.timestamp;

        // Mint LP tokens (1:1 ratio with staked amount)
        _mint(msg.sender, amount);

        emit Staked(msg.sender, amount, block.timestamp);
    }

    /**
     * @dev Request to unstake tokens
     * @param amount Amount of tokens to unstake
     */
    function requestUnstake(uint256 amount) external whenNotPaused nonReentrant {
        if (amount > userStakes[msg.sender].amount || amount == 0) {
            revert InvalidAmount();
        }

        // Update rewards before requesting unstake
        _updateRewards(msg.sender);

        // Set unstake request
        userStakes[msg.sender].hasUnstakeRequest = true;
        userStakes[msg.sender].unstakeRequestTime = block.timestamp;
        userStakes[msg.sender].unstakeAmount = amount;

        emit UnstakeRequested(msg.sender, amount, block.timestamp);
    }

    /**
     * @dev Complete unstaking after the unstaking period
     */
    function unstake() external whenNotPaused nonReentrant {
        UserStake storage userStake = userStakes[msg.sender];
        
        if (!userStake.hasUnstakeRequest) {
            revert NoUnstakeRequest();
        }
        
        if (block.timestamp < userStake.unstakeRequestTime + poolConfig.unstakingPeriod) {
            revert UnstakingPeriodNotMet();
        }

        uint256 amount = userStake.unstakeAmount;
        
        // Update rewards before unstaking
        _updateRewards(msg.sender);

        // Update user stake
        userStake.amount -= amount;
        userStake.rewardDebt = (userStake.amount * _getAccumulatedRewards()) / PRECISION;
        userStake.hasUnstakeRequest = false;
        userStake.unstakeAmount = 0;

        // Update pool state
        poolConfig.totalStaked -= amount;
        poolConfig.lastUpdateTime = block.timestamp;

        // Burn LP tokens
        _burn(msg.sender, amount);

        // Transfer tokens back to user
        stakingToken.safeTransfer(msg.sender, amount);

        emit Unstaked(msg.sender, amount, block.timestamp);
    }

    /**
     * @dev Claim accumulated rewards
     */
    function claimRewards() external nonReentrant {
        _updateRewards(msg.sender);
        
        uint256 rewards = pendingRewards[msg.sender];
        if (rewards == 0) {
            revert InsufficientBalance();
        }

        pendingRewards[msg.sender] = 0;
        poolConfig.totalRewards -= rewards;

        stakingToken.safeTransfer(msg.sender, rewards);

        emit RewardsClaimed(msg.sender, rewards, block.timestamp);
    }

    /**
     * @dev Add rewards to the pool (only owner)
     * @param amount Amount of rewards to add
     */
    function addRewards(uint256 amount) external onlyOwner {
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        poolConfig.totalRewards += amount;
        poolConfig.lastUpdateTime = block.timestamp;

        emit RewardsAdded(amount, block.timestamp);
    }

    /**
     * @dev Update pool configuration (only owner)
     */
    function updatePoolConfig(
        uint256 _minStakeAmount,
        uint256 _maxStakeAmount,
        uint256 _unstakingPeriod,
        uint256 _rewardRate
    ) external onlyOwner {
        if (_minStakeAmount >= _maxStakeAmount || _rewardRate > MAX_REWARD_RATE) {
            revert InvalidConfiguration();
        }

        poolConfig.minStakeAmount = _minStakeAmount;
        poolConfig.maxStakeAmount = _maxStakeAmount;
        poolConfig.unstakingPeriod = _unstakingPeriod;
        poolConfig.rewardRate = _rewardRate;

        emit PoolConfigUpdated(_minStakeAmount, _maxStakeAmount, _unstakingPeriod, _rewardRate);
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
     * @dev Update rewards for a user
     * @param user User address
     */
    function _updateRewards(address user) internal {
        if (userStakes[user].amount > 0) {
            uint256 accumulatedRewards = _getAccumulatedRewards();
            uint256 pending = (userStakes[user].amount * accumulatedRewards) / PRECISION - userStakes[user].rewardDebt;
            
            if (pending > 0) {
                pendingRewards[user] += pending;
            }
            
            userStakes[user].rewardDebt = (userStakes[user].amount * accumulatedRewards) / PRECISION;
        }
        
        poolConfig.lastUpdateTime = block.timestamp;
    }

    /**
     * @dev Get accumulated rewards per token
     * @return Accumulated rewards per token
     */
    function _getAccumulatedRewards() internal view returns (uint256) {
        if (poolConfig.totalStaked == 0) {
            return 0;
        }
        
        uint256 timeElapsed = block.timestamp - poolConfig.lastUpdateTime;
        return (timeElapsed * poolConfig.rewardRate * PRECISION) / poolConfig.totalStaked;
    }

    /**
     * @dev Get user's pending rewards
     * @param user User address
     * @return Pending rewards amount
     */
    function getPendingRewards(address user) external view returns (uint256) {
        if (userStakes[user].amount == 0) {
            return pendingRewards[user];
        }
        
        uint256 accumulatedRewards = _getAccumulatedRewards();
        uint256 pending = (userStakes[user].amount * accumulatedRewards) / PRECISION - userStakes[user].rewardDebt;
        
        return pendingRewards[user] + pending;
    }

    /**
     * @dev Get user's staking information
     * @param user User address
     * @return User's staking details
     */
    function getUserStake(address user) external view returns (UserStake memory) {
        return userStakes[user];
    }

    /**
     * @dev Get pool information
     * @return Pool configuration and statistics
     */
    function getPoolInfo() external view returns (PoolConfig memory) {
        return poolConfig;
    }
}
