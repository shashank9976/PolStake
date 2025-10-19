import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Button,
  Card,
  CardContent,
  Alert,
  Tabs,
  Tab,
  CircularProgress,
  Fade,
  Slide,
  Zoom
} from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

import BettingInterface from './components/BettingInterface';
import StakingInterface from './components/StakingInterface';
import Dashboard from './components/Dashboard';
import WalletConnection from './components/WalletConnection';
import { CONTRACT_ADDRESSES } from './config/contracts';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#7c3aed',
    },
    secondary: {
      main: '#f59e0b',
    },
    background: {
      default: '#0f0f23',
      paper: '#1a1a2e',
    },
  },
});

// Animation variants
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -20 }
};

const pageTransition = {
  type: 'tween',
  ease: 'anticipate',
  duration: 0.4
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: { 
    opacity: 1, 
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

function App() {
  const [activeTab, setActiveTab] = useState(0);
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [contracts, setContracts] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Initialize Web3
  useEffect(() => {
    const initWeb3 = async () => {
      if (window.ethereum) {
        try {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const accounts = await provider.listAccounts();
          
          if (accounts.length > 0) {
            setAccount(accounts[0].address);
            setProvider(provider);
            await initializeContracts(provider);
          }
        } catch (error) {
          console.error('Error initializing Web3:', error);
          setError('Failed to connect to wallet');
        }
      }
    };

    initWeb3();
  }, []);

  const initializeContracts = async (provider) => {
    try {
      const signer = await provider.getSigner();
      
      // Basic contract setup - we'll add ABIs later
      setContracts({
        provider,
        signer,
        addresses: CONTRACT_ADDRESSES
      });
    } catch (error) {
      console.error('Error initializing contracts:', error);
      setError('Failed to initialize contracts');
    }
  };

  const connectWallet = async () => {
    setLoading(true);
    setError(null);

    try {
      if (window.ethereum) {
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.listAccounts();
        
        setAccount(accounts[0].address);
        setProvider(provider);
        await initializeContracts(provider);
      } else {
        setError('Please install MetaMask or another Web3 wallet');
      }
    } catch (error) {
      console.error('Error connecting wallet:', error);
      setError('Failed to connect wallet');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const renderTabContent = () => {
    if (!account) {
      return (
        <motion.div
          initial="hidden"
          animate="visible"
          variants={cardVariants}
          style={{ minHeight: '400px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
        >
          <WalletConnection onConnect={connectWallet} loading={loading} />
        </motion.div>
      );
    }

    return (
      <motion.div
        key={activeTab}
        initial="initial"
        animate="in"
        exit="out"
        variants={pageVariants}
        transition={pageTransition}
      >
        <AnimatePresence mode="wait">
          {activeTab === 0 && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <Dashboard account={account} contracts={contracts} />
            </motion.div>
          )}
          {activeTab === 1 && (
            <motion.div
              key="betting"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <BettingInterface account={account} contracts={contracts} />
            </motion.div>
          )}
          {activeTab === 2 && (
            <motion.div
              key="staking"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <StakingInterface account={account} contracts={contracts} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        style={{ flexGrow: 1 }}
      >
        <AppBar position="static" elevation={0}>
          <Toolbar>
            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
                🎰 Polygon Stake Platform
              </Typography>
            </motion.div>
            <motion.div
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              {account ? (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.4, type: 'spring', stiffness: 200 }}
                >
                  <Typography variant="body2" sx={{ 
                    background: 'linear-gradient(45deg, #7c3aed, #f59e0b)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontWeight: 'bold'
                  }}>
                    {account.slice(0, 6)}...{account.slice(-4)}
                  </Typography>
                </motion.div>
              ) : (
                <motion.div
                  whileHover={buttonVariants.hover}
                  whileTap={buttonVariants.tap}
                >
                  <Button 
                    color="inherit" 
                    onClick={connectWallet} 
                    disabled={loading}
                    sx={{
                      background: loading ? 'rgba(124, 58, 237, 0.1)' : 'linear-gradient(45deg, #7c3aed, #f59e0b)',
                      color: 'white',
                      fontWeight: 'bold',
                      px: 3,
                      py: 1
                    }}
                  >
                    {loading ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      >
                        <CircularProgress size={20} color="inherit" />
                      </motion.div>
                    ) : (
                      'Connect Wallet'
                    )}
                  </Button>
                </motion.div>
              )}
            </motion.div>
          </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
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
          </AnimatePresence>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={cardVariants}
            whileHover="hover"
          >
            <Card sx={{ 
              background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1), rgba(245, 158, 11, 0.1))',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(124, 58, 237, 0.2)',
              borderRadius: 3
            }}>
              <CardContent>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <Tabs 
                      value={activeTab} 
                      onChange={handleTabChange}
                      sx={{
                        '& .MuiTab-root': {
                          fontWeight: 'bold',
                          textTransform: 'none',
                          fontSize: '1rem'
                        },
                        '& .Mui-selected': {
                          background: 'linear-gradient(45deg, #7c3aed, #f59e0b)',
                          backgroundClip: 'text',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent'
                        }
                      }}
                    >
                      <Tab label="📊 Dashboard" />
                      <Tab label="🎲 Betting" />
                      <Tab label="💰 Staking" />
                    </Tabs>
                  </Box>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  <Box sx={{ mt: 3 }}>
                    {renderTabContent()}
                  </Box>
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        </Container>
      </motion.div>
    </ThemeProvider>
  );
}

export default App;
