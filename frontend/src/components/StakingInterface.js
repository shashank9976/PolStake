import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
  Chip,
  Divider,
  LinearProgress
} from '@mui/material';
import { ethers } from 'ethers';

// Animation variants
const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: {
      duration: 0.5,
      ease: 'easeOut'
    }
  },
  hover: {
    scale: 1.02,
    transition: {
      duration: 0.2
    }
  }
};

const buttonVariants = {
  hover: { 
    scale: 1.05,
    boxShadow: '0 8px 25px rgba(124, 58, 237, 0.3)'
  },
  tap: { scale: 0.95 }
};

const chipVariants = {
  hover: { 
    scale: 1.1,
    rotate: 5
  }
};

const StakingInterface = ({ account, contracts }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [stakeAmount, setStakeAmount] = useState('');
  const [unstakeAmount, setUnstakeAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [poolInfo, setPoolInfo] = useState(null);
  const [userStake, setUserStake] = useState(null);
  const [pendingRewards, setPendingRewards] = useState(0);

  useEffect(() => {
    if (contracts.stakingPool) {
      loadStakingData();
    }
  }, [contracts.stakingPool]);

  const loadStakingData = async () => {
    try {
      const pool = await contracts.stakingPool.getPoolInfo();
      const user = await contracts.stakingPool.getUserStake(account);
      const rewards = await contracts.stakingPool.getPendingRewards(account);
      
      setPoolInfo({
        minStakeAmount: ethers.formatEther(pool.minStakeAmount),
        maxStakeAmount: ethers.formatEther(pool.maxStakeAmount),
        unstakingPeriod: pool.unstakingPeriod,
        rewardRate: pool.rewardRate,
        totalStaked: ethers.formatEther(pool.totalStaked),
        totalRewards: ethers.formatEther(pool.totalRewards),
      });
      
      setUserStake({
        amount: ethers.formatEther(user.amount),
        rewardDebt: ethers.formatEther(user.rewardDebt),
        unstakeRequestTime: user.unstakeRequestTime,
        unstakeAmount: ethers.formatEther(user.unstakeAmount),
        hasUnstakeRequest: user.hasUnstakeRequest,
      });
      
      setPendingRewards(ethers.formatEther(rewards));
    } catch (error) {
      console.error('Error loading staking data:', error);
      setError('Failed to load staking data');
    }
  };

  const stake = async () => {
    if (!stakeAmount || !contracts.stakingPool) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const amount = ethers.parseEther(stakeAmount);
      const tx = await contracts.stakingPool.stake(amount);
      await tx.wait();
      
      setSuccess(`Staked ${stakeAmount} MATIC successfully!`);
      setStakeAmount('');
      await loadStakingData();
    } catch (error) {
      console.error('Error staking:', error);
      setError(error.message || 'Failed to stake');
    } finally {
      setLoading(false);
    }
  };

  const requestUnstake = async () => {
    if (!unstakeAmount || !contracts.stakingPool) return;

    setLoading(true);
    setError(null);

    try {
      const amount = ethers.parseEther(unstakeAmount);
      const tx = await contracts.stakingPool.requestUnstake(amount);
      await tx.wait();
      
      setSuccess(`Unstake request submitted for ${unstakeAmount} MATIC`);
      setUnstakeAmount('');
      await loadStakingData();
    } catch (error) {
      console.error('Error requesting unstake:', error);
      setError(error.message || 'Failed to request unstake');
    } finally {
      setLoading(false);
    }
  };

  const unstake = async () => {
    if (!contracts.stakingPool) return;

    setLoading(true);
    setError(null);

    try {
      const tx = await contracts.stakingPool.unstake();
      await tx.wait();
      
      setSuccess('Unstaked successfully!');
      await loadStakingData();
    } catch (error) {
      console.error('Error unstaking:', error);
      setError(error.message || 'Failed to unstake');
    } finally {
      setLoading(false);
    }
  };

  const claimRewards = async () => {
    if (!contracts.stakingPool) return;

    setLoading(true);
    setError(null);

    try {
      const tx = await contracts.stakingPool.claimRewards();
      await tx.wait();
      
      setSuccess('Rewards claimed successfully!');
      await loadStakingData();
    } catch (error) {
      console.error('Error claiming rewards:', error);
      setError(error.message || 'Failed to claim rewards');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const isStakeValid = () => {
    if (!poolInfo || !stakeAmount) return false;
    
    const amount = parseFloat(stakeAmount);
    return amount >= parseFloat(poolInfo.minStakeAmount) && 
           amount <= parseFloat(poolInfo.maxStakeAmount);
  };

  const isUnstakeValid = () => {
    if (!userStake || !unstakeAmount) return false;
    
    const amount = parseFloat(unstakeAmount);
    return amount > 0 && amount <= parseFloat(userStake.amount);
  };

  const canUnstake = () => {
    if (!userStake || !userStake.hasUnstakeRequest) return false;
    
    const unstakeTime = userStake.unstakeRequestTime;
    const currentTime = Math.floor(Date.now() / 1000);
    const unstakingPeriod = poolInfo ? poolInfo.unstakingPeriod : 0;
    
    return currentTime >= (unstakeTime + unstakingPeriod);
  };

  const renderStakeTab = () => (
    <Box>
      <Typography variant="h6" gutterBottom>
        Stake POL
      </Typography>

      <Box sx={{ mb: 3 }}>
        <Typography gutterBottom>
          Stake Amount (POL)
        </Typography>
        <TextField
          fullWidth
          type="number"
          value={stakeAmount}
          onChange={(e) => setStakeAmount(e.target.value)}
          placeholder="Enter amount to stake"
          helperText={
            poolInfo && `Min: ${poolInfo.minStakeAmount} POL, Max: ${poolInfo.maxStakeAmount} POL`
          }
        />
      </Box>

      <Button
        fullWidth
        variant="contained"
        size="large"
        onClick={stake}
        disabled={!isStakeValid() || loading}
        sx={{ mb: 2 }}
      >
        {loading ? <CircularProgress size={24} /> : 'Stake POL'}
      </Button>

      <Divider sx={{ my: 2 }} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="body2">
          Pending Rewards: {pendingRewards} POL
        </Typography>
        <Button
          variant="outlined"
          onClick={claimRewards}
          disabled={parseFloat(pendingRewards) === 0 || loading}
        >
          Claim Rewards
        </Button>
      </Box>
    </Box>
  );

  const renderUnstakeTab = () => (
    <Box>
      <Typography variant="h6" gutterBottom>
        Unstake POL
      </Typography>

      {userStake && userStake.hasUnstakeRequest ? (
        <Box>
          <Alert severity="info" sx={{ mb: 2 }}>
            You have a pending unstake request for {userStake.unstakeAmount} POL
          </Alert>

          {canUnstake() ? (
            <Button
              fullWidth
              variant="contained"
              size="large"
              onClick={unstake}
              disabled={loading}
              sx={{ mb: 2 }}
            >
              {loading ? <CircularProgress size={24} /> : 'Complete Unstake'}
            </Button>
          ) : (
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Unstaking period not yet completed
              </Typography>
              <LinearProgress 
                variant="determinate" 
                value={((Date.now() / 1000 - userStake.unstakeRequestTime) / poolInfo.unstakingPeriod) * 100}
              />
            </Box>
          )}
        </Box>
      ) : (
        <Box>
          <Box sx={{ mb: 3 }}>
            <Typography gutterBottom>
              Unstake Amount (POL)
            </Typography>
            <TextField
              fullWidth
              type="number"
              value={unstakeAmount}
              onChange={(e) => setUnstakeAmount(e.target.value)}
              placeholder="Enter amount to unstake"
              helperText={`Available: ${userStake ? userStake.amount : '0'} POL`}
            />
          </Box>

          <Button
            fullWidth
            variant="contained"
            size="large"
            onClick={requestUnstake}
            disabled={!isUnstakeValid() || loading}
            sx={{ mb: 2 }}
          >
            {loading ? <CircularProgress size={24} /> : 'Request Unstake'}
          </Button>
        </Box>
      )}
    </Box>
  );

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Staking Pool
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 3 }}>
                <Tab label="Stake" />
                <Tab label="Unstake" />
              </Tabs>

              {activeTab === 0 ? renderStakeTab() : renderUnstakeTab()}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Your Staking Info
              </Typography>

              {userStake && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    Staked Amount
                  </Typography>
                  <Typography variant="h6">
                    {userStake.amount} MATIC
                  </Typography>
                </Box>
              )}

              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Pending Rewards
                </Typography>
                <Typography variant="h6">
                  {pendingRewards} MATIC
                </Typography>
              </Box>

              {poolInfo && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Pool Statistics
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Chip 
                      label={`Total Staked: ${poolInfo.totalStaked} MATIC`} 
                      color="primary" 
                      variant="outlined" 
                      size="small"
                    />
                    <Chip 
                      label={`Reward Rate: ${ethers.formatEther(poolInfo.rewardRate)} MATIC/sec`} 
                      color="secondary" 
                      variant="outlined" 
                      size="small"
                    />
                    <Chip 
                      label={`Unstaking Period: ${poolInfo.unstakingPeriod / 86400} days`} 
                      color="info" 
                      variant="outlined" 
                      size="small"
                    />
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default StakingInterface;
