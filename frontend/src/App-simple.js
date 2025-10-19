import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Button,
  Card,
  CardContent,
  Alert
} from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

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

function App() {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const connectWallet = async () => {
    setLoading(true);
    setError(null);

    try {
      if (window.ethereum) {
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.listAccounts();
        
        setAccount(accounts[0].address);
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

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ flexGrow: 1 }}>
        <AppBar position="static">
          <Toolbar>
            <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
              Polygon Stake Platform
            </Typography>
            {account ? (
              <Typography variant="body2">
                {account.slice(0, 6)}...{account.slice(-4)}
              </Typography>
            ) : (
              <Button color="inherit" onClick={connectWallet} disabled={loading}>
                {loading ? 'Connecting...' : 'Connect Wallet'}
              </Button>
            )}
          </Toolbar>
        </AppBar>

        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Card>
            <CardContent>
              <Typography variant="h5" gutterBottom>
                Welcome to Polygon Stake Platform
              </Typography>
              <Typography variant="body1" paragraph>
                This is a decentralized stake-gambling platform built on Polygon with provable fairness using Chainlink VRF.
              </Typography>
              
              {account ? (
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Connected Account: {account}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Make sure you're connected to Polygon Amoy testnet (Chain ID: 80002)
                  </Typography>
                </Box>
              ) : (
                <Box>
                  <Typography variant="body1" paragraph>
                    Connect your MetaMask wallet to start using the platform.
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    You'll need to be on Polygon Amoy testnet to interact with the contracts.
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Container>
      </Box>
    </ThemeProvider>
  );
}

export default App;
