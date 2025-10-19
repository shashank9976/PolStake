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
  Slider,
  Chip,
  Divider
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

const BettingInterface = ({ account, contracts }) => {
  const [betAmount, setBetAmount] = useState('');
  const [choice, setChoice] = useState(50);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [gameConfig, setGameConfig] = useState(null);
  const [pendingWinnings, setPendingWinnings] = useState(0);

  useEffect(() => {
    loadGameData();
  }, [contracts]);

  const loadGameData = async () => {
    if (!contracts?.betManager) return;

    try {
      // Load game configuration
      const minBet = await contracts.betManager.minBet();
      const maxBet = await contracts.betManager.maxBet();
      const houseEdge = await contracts.betManager.houseEdge();
      const maxPayout = await contracts.betManager.maxPayout();

      setGameConfig({
        minBet: ethers.formatEther(minBet),
        maxBet: ethers.formatEther(maxBet),
        houseEdge: houseEdge.toString(),
        maxPayout: ethers.formatEther(maxPayout)
      });

      // Load pending winnings
      const winnings = await contracts.betManager.getPendingWinnings(account);
      setPendingWinnings(ethers.formatEther(winnings));
    } catch (error) {
      console.error('Error loading game data:', error);
    }
  };

  const placeBet = async () => {
    if (!contracts?.betManager) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const amount = ethers.parseEther(betAmount);
      const tx = await contracts.betManager.placeBet(amount, choice);
      await tx.wait();
      
      setSuccess('Bet placed successfully! Waiting for VRF result...');
      await loadGameData();
    } catch (error) {
      console.error('Error placing bet:', error);
      setError(error.message || 'Failed to place bet');
    } finally {
      setLoading(false);
    }
  };

  const withdrawWinnings = async () => {
    if (!contracts?.betManager) return;

    setLoading(true);
    setError(null);

    try {
      const tx = await contracts.betManager.withdrawWinnings();
      await tx.wait();
      
      setSuccess('Winnings withdrawn successfully!');
      await loadGameData();
    } catch (error) {
      console.error('Error withdrawing winnings:', error);
      setError(error.message || 'Failed to withdraw winnings');
    } finally {
      setLoading(false);
    }
  };

  const handleChoiceChange = (event, newValue) => {
    setChoice(newValue);
  };

  const handleAmountChange = (event) => {
    setBetAmount(event.target.value);
  };

  const isBetValid = () => {
    if (!gameConfig || !betAmount) return false;
    
    const amount = parseFloat(betAmount);
    return amount >= parseFloat(gameConfig.minBet) && 
           amount <= parseFloat(gameConfig.maxBet);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <Typography variant="h5" gutterBottom sx={{
          background: 'linear-gradient(45deg, #7c3aed, #f59e0b)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          fontWeight: 'bold'
        }}>
          🎲 Place Your Bet
        </Typography>
      </motion.div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.8 }}
            transition={{ duration: 0.3 }}
          >
            <Alert 
              severity="error" 
              sx={{ 
                mb: 2,
                background: 'linear-gradient(45deg, #ff6b6b, #ee5a24)',
                color: 'white',
                borderRadius: 2
              }}
            >
              {error}
            </Alert>
          </motion.div>
        )}

        {success && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.8 }}
            transition={{ duration: 0.3 }}
          >
            <Alert 
              severity="success" 
              sx={{ 
                mb: 2,
                background: 'linear-gradient(45deg, #4ade80, #22c55e)',
                color: 'white',
                borderRadius: 2
              }}
            >
              {success}
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            whileHover="hover"
          >
            <Card sx={{
              background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1), rgba(245, 158, 11, 0.1))',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(124, 58, 237, 0.2)',
              borderRadius: 3
            }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  🎯 Bet Configuration
                </Typography>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Box sx={{ mb: 3 }}>
                    <Typography gutterBottom>
                      Bet Amount (POL)
                    </Typography>
                    <TextField
                      fullWidth
                      type="number"
                      value={betAmount}
                      onChange={handleAmountChange}
                      placeholder="Enter bet amount"
                      helperText={
                        gameConfig && `Min: ${gameConfig.minBet} POL, Max: ${gameConfig.maxBet} POL`
                      }
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          '&:hover fieldset': {
                            borderColor: '#7c3aed',
                          },
                        }
                      }}
                    />
                  </Box>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <Box sx={{ mb: 3 }}>
                    <Typography gutterBottom>
                      Your Choice: {choice}%
                    </Typography>
                    <Slider
                      value={choice}
                      onChange={handleChoiceChange}
                      min={1}
                      max={99}
                      step={1}
                      marks={[
                        { value: 1, label: '1%' },
                        { value: 25, label: '25%' },
                        { value: 50, label: '50%' },
                        { value: 75, label: '75%' },
                        { value: 99, label: '99%' }
                      ]}
                      sx={{
                        color: '#7c3aed',
                        '& .MuiSlider-thumb': {
                          '&:hover': {
                            boxShadow: '0 0 0 8px rgba(124, 58, 237, 0.16)',
                          },
                        },
                      }}
                    />
                  </Box>
                </motion.div>

                <motion.div
                  whileHover={buttonVariants.hover}
                  whileTap={buttonVariants.tap}
                >
                  <Button
                    fullWidth
                    variant="contained"
                    size="large"
                    onClick={placeBet}
                    disabled={!isBetValid() || loading}
                    sx={{
                      background: 'linear-gradient(45deg, #7c3aed, #f59e0b)',
                      color: 'white',
                      fontWeight: 'bold',
                      py: 1.5,
                      borderRadius: 2
                    }}
                  >
                    {loading ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      >
                        <CircularProgress size={24} color="inherit" />
                      </motion.div>
                    ) : (
                      '🎲 Place Bet'
                    )}
                  </Button>
                </motion.div>

                <Divider sx={{ my: 2 }} />

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2">
                      Pending Winnings: {pendingWinnings} POL
                    </Typography>
                    <motion.div
                      whileHover={buttonVariants.hover}
                      whileTap={buttonVariants.tap}
                    >
                      <Button
                        variant="outlined"
                        onClick={withdrawWinnings}
                        disabled={parseFloat(pendingWinnings) === 0 || loading}
                        sx={{
                          borderColor: '#7c3aed',
                          color: '#7c3aed',
                          '&:hover': {
                            borderColor: '#f59e0b',
                            color: '#f59e0b',
                            backgroundColor: 'rgba(124, 58, 237, 0.1)'
                          }
                        }}
                      >
                        💰 Withdraw
                      </Button>
                    </motion.div>
                  </Box>
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        </Grid>

        <Grid item xs={12} md={6}>
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            whileHover="hover"
            transition={{ delay: 0.2 }}
          >
            <Card sx={{
              background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1), rgba(245, 158, 11, 0.1))',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(124, 58, 237, 0.2)',
              borderRadius: 3
            }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  📊 Game Information
                </Typography>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <Typography variant="body1" paragraph>
                    Choose your winning percentage and place your bet. The higher the percentage, 
                    the lower your potential payout, but the higher your chance of winning.
                  </Typography>
                </motion.div>

                {gameConfig && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    <Box sx={{ mt: 3 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Current Configuration
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        <motion.div
                          variants={chipVariants}
                          whileHover="hover"
                        >
                          <Chip 
                            label={`Min Bet: ${gameConfig.minBet} POL`} 
                            color="primary" 
                            variant="outlined"
                            sx={{ 
                              background: 'linear-gradient(45deg, #7c3aed, #f59e0b)',
                              color: 'white',
                              border: 'none'
                            }}
                          />
                        </motion.div>
                        <motion.div
                          variants={chipVariants}
                          whileHover="hover"
                        >
                          <Chip 
                            label={`Max Bet: ${gameConfig.maxBet} POL`} 
                            color="primary" 
                            variant="outlined"
                            sx={{ 
                              background: 'linear-gradient(45deg, #7c3aed, #f59e0b)',
                              color: 'white',
                              border: 'none'
                            }}
                          />
                        </motion.div>
                        <motion.div
                          variants={chipVariants}
                          whileHover="hover"
                        >
                          <Chip 
                            label={`House Edge: ${gameConfig.houseEdge / 100}%`} 
                            color="secondary" 
                            variant="outlined"
                            sx={{ 
                              background: 'linear-gradient(45deg, #f59e0b, #7c3aed)',
                              color: 'white',
                              border: 'none'
                            }}
                          />
                        </motion.div>
                        <motion.div
                          variants={chipVariants}
                          whileHover="hover"
                        >
                          <Chip 
                            label={`Max Payout: ${gameConfig.maxPayout} POL`} 
                            color="secondary" 
                            variant="outlined"
                            sx={{ 
                              background: 'linear-gradient(45deg, #f59e0b, #7c3aed)',
                              color: 'white',
                              border: 'none'
                            }}
                          />
                        </motion.div>
                      </Box>
                    </Box>
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </Grid>
      </Grid>
    </motion.div>
  );
};

export default BettingInterface;
