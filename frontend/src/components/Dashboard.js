import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  LinearProgress,
  Alert,
  CircularProgress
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

const statCardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({ 
    opacity: 1, 
    y: 0,
    transition: {
      delay: i * 0.1,
      duration: 0.5,
      ease: 'easeOut'
    }
  })
};

const chipVariants = {
  hover: { 
    scale: 1.1,
    rotate: 5
  }
};

const Dashboard = ({ account, contracts }) => {
  const [stats, setStats] = useState(null);
  const [playerStats, setPlayerStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (contracts.betManager) {
      loadDashboardData();
    }
  }, [contracts.betManager]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load contract statistics
      const contractStats = await contracts.betManager.getContractStats();
      
      // Load player statistics
      const player = await contracts.betManager.getPlayerStats(account);
      
      setStats({
        totalBets: contractStats.totalBetsCount.toString(),
        totalVolume: ethers.formatEther(contractStats.totalVolumeAmount),
        totalPayouts: ethers.formatEther(contractStats.totalPayoutsAmount),
        contractBalance: ethers.formatEther(contractStats.contractBalance),
      });
      
      setPlayerStats({
        totalBets: player.totalBetsCount.toString(),
        totalWinnings: ethers.formatEther(player.totalWinningsAmount),
        pendingWinnings: ethers.formatEther(player.pendingAmount),
      });
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error">
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Dashboard
      </Typography>

      <Grid container spacing={3}>
        {/* Platform Statistics */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Platform Statistics
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="primary">
                      {stats?.totalBets || '0'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Bets
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="primary">
                      {stats?.totalVolume || '0'} POL
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Volume
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="secondary">
                      {stats?.totalPayouts || '0'} POL
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Payouts
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={12} sm={6} md={3}>
                  <Box textAlign="center">
                    <Typography variant="h4" color="info.main">
                      {stats?.contractBalance || '0'} POL
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Contract Balance
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Player Statistics */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Your Statistics
              </Typography>
              
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Total Bets Placed
                </Typography>
                <Typography variant="h5">
                  {playerStats?.totalBets || '0'}
                </Typography>
              </Box>
              
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Total Winnings
                </Typography>
                <Typography variant="h5" color="success.main">
                  {playerStats?.totalWinnings || '0'} POL
                </Typography>
              </Box>
              
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Pending Winnings
                </Typography>
                <Typography variant="h5" color="warning.main">
                  {playerStats?.pendingWinnings || '0'} POL
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Chip 
                  label="Place a Bet" 
                  color="primary" 
                  variant="outlined"
                  clickable
                  onClick={() => {/* Navigate to betting tab */}}
                />
                
                <Chip 
                  label="Stake POL" 
                  color="secondary" 
                  variant="outlined"
                  clickable
                  onClick={() => {/* Navigate to staking tab */}}
                />
                
                <Chip 
                  label="View Recent Bets" 
                  color="info" 
                  variant="outlined"
                  clickable
                  onClick={() => {/* Show recent bets */}}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Platform Health */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Platform Health
              </Typography>
              
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">
                    Contract Balance
                  </Typography>
                  <Typography variant="body2">
                    {stats?.contractBalance || '0'} MATIC
                  </Typography>
                </Box>
                <LinearProgress 
                  variant="determinate" 
                  value={Math.min((parseFloat(stats?.contractBalance || 0) / 100) * 100, 100)}
                  sx={{ height: 8, borderRadius: 4 }}
                />
              </Box>
              
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
                <Chip label="VRF Active" color="success" size="small" />
                <Chip label="Contracts Deployed" color="success" size="small" />
                <Chip label="Testnet Ready" color="info" size="small" />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
