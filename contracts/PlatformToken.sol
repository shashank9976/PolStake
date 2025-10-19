// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title PlatformToken
 * @dev ERC20 token for the stake-gambling platform
 * @notice Platform token with minting, burning, and pausing capabilities
 */
contract PlatformToken is ERC20, ERC20Burnable, ERC20Pausable, Ownable, ReentrancyGuard {
    // Token configuration
    uint256 public constant MAX_SUPPLY = 100_000_000 * 10**18; // 100 million tokens
    uint256 public constant INITIAL_SUPPLY = 10_000_000 * 10**18; // 10 million initial supply
    
    // Minting configuration
    uint256 public maxMintAmount = 1_000_000 * 10**18; // 1 million max mint per transaction
    uint256 public totalMinted = 0;
    
    // Staking rewards
    mapping(address => uint256) public stakingRewards;
    uint256 public totalStakingRewards = 0;
    
    // Events
    event TokensMinted(address indexed to, uint256 amount, uint256 timestamp);
    event TokensBurned(address indexed from, uint256 amount, uint256 timestamp);
    event StakingRewardsAdded(address indexed staker, uint256 amount, uint256 timestamp);
    event MaxMintAmountUpdated(uint256 newAmount, uint256 timestamp);
    event TokensTransferred(address indexed from, address indexed to, uint256 amount, uint256 timestamp);

    // Errors
    error ExceedsMaxSupply();
    error ExceedsMaxMintAmount();
    error InvalidAmount();
    error TransferFailed();

    constructor() ERC20("StakePlatform Token", "SPT") {
        // Mint initial supply to owner
        _mint(owner(), INITIAL_SUPPLY);
        totalMinted = INITIAL_SUPPLY;
    }

    /**
     * @dev Mint new tokens (only owner)
     * @param to Address to mint tokens to
     * @param amount Amount of tokens to mint
     */
    function mint(address to, uint256 amount) external onlyOwner whenNotPaused {
        if (amount == 0) {
            revert InvalidAmount();
        }
        
        if (amount > maxMintAmount) {
            revert ExceedsMaxMintAmount();
        }
        
        if (totalSupply() + amount > MAX_SUPPLY) {
            revert ExceedsMaxSupply();
        }

        _mint(to, amount);
        totalMinted += amount;

        emit TokensMinted(to, amount, block.timestamp);
    }

    /**
     * @dev Batch mint tokens to multiple addresses
     * @param recipients Array of recipient addresses
     * @param amounts Array of amounts to mint
     */
    function batchMint(
        address[] calldata recipients,
        uint256[] calldata amounts
    ) external onlyOwner whenNotPaused {
        if (recipients.length != amounts.length) {
            revert InvalidAmount();
        }

        uint256 totalAmount = 0;
        for (uint256 i = 0; i < amounts.length; i++) {
            totalAmount += amounts[i];
        }

        if (totalSupply() + totalAmount > MAX_SUPPLY) {
            revert ExceedsMaxSupply();
        }

        for (uint256 i = 0; i < recipients.length; i++) {
            if (amounts[i] > 0) {
                _mint(recipients[i], amounts[i]);
                emit TokensMinted(recipients[i], amounts[i], block.timestamp);
            }
        }

        totalMinted += totalAmount;
    }

    /**
     * @dev Add staking rewards to an address
     * @param staker Address of the staker
     * @param amount Amount of rewards to add
     */
    function addStakingRewards(address staker, uint256 amount) external onlyOwner {
        if (amount == 0) {
            revert InvalidAmount();
        }

        stakingRewards[staker] += amount;
        totalStakingRewards += amount;

        emit StakingRewardsAdded(staker, amount, block.timestamp);
    }

    /**
     * @dev Claim staking rewards
     * @param amount Amount of rewards to claim
     */
    function claimStakingRewards(uint256 amount) external nonReentrant {
        if (amount == 0 || amount > stakingRewards[msg.sender]) {
            revert InvalidAmount();
        }

        stakingRewards[msg.sender] -= amount;
        totalStakingRewards -= amount;

        _transfer(address(this), msg.sender, amount);

        emit TokensTransferred(address(this), msg.sender, amount, block.timestamp);
    }

    /**
     * @dev Update maximum mint amount per transaction (only owner)
     * @param newAmount New maximum mint amount
     */
    function updateMaxMintAmount(uint256 newAmount) external onlyOwner {
        if (newAmount == 0) {
            revert InvalidAmount();
        }

        maxMintAmount = newAmount;

        emit MaxMintAmountUpdated(newAmount, block.timestamp);
    }

    /**
     * @dev Pause token transfers (only owner)
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Unpause token transfers (only owner)
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @dev Emergency withdraw tokens (only owner)
     * @param amount Amount of tokens to withdraw
     */
    function emergencyWithdraw(uint256 amount) external onlyOwner {
        if (amount > balanceOf(address(this))) {
            revert InvalidAmount();
        }

        _transfer(address(this), owner(), amount);

        emit TokensTransferred(address(this), owner(), amount, block.timestamp);
    }

    /**
     * @dev Get staking rewards for an address
     * @param staker Address of the staker
     * @return Amount of pending staking rewards
     */
    function getStakingRewards(address staker) external view returns (uint256) {
        return stakingRewards[staker];
    }

    /**
     * @dev Get token statistics
     * @return totalSupplyAmount Current total supply
     * @return totalMintedAmount Total amount minted
     * @return totalStakingRewardsAmount Total staking rewards
     * @return maxSupplyAmount Maximum supply
     */
    function getTokenStats() external view returns (
        uint256 totalSupplyAmount,
        uint256 totalMintedAmount,
        uint256 totalStakingRewardsAmount,
        uint256 maxSupplyAmount
    ) {
        return (
            totalSupply(),
            totalMinted,
            totalStakingRewards,
            MAX_SUPPLY
        );
    }

    /**
     * @dev Override _beforeTokenTransfer to include pausable functionality
     */
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override(ERC20, ERC20Pausable) {
        super._beforeTokenTransfer(from, to, amount);
    }

    /**
     * @dev Override _afterTokenTransfer for additional functionality
     */
    function _afterTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override {
        super._afterTokenTransfer(from, to, amount);
        
        // Emit transfer event for tracking
        if (from != address(0) && to != address(0)) {
            emit TokensTransferred(from, to, amount, block.timestamp);
        }
    }
}
