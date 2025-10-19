import React from 'react';
import { motion } from 'framer-motion';
import {
  Card,
  CardContent,
  Typography,
  Button,
  CircularProgress,
  Alert
} from '@mui/material';

const WalletConnection = ({ onConnect, loading }) => {
  const buttonVariants = {
    hover: { 
      scale: 1.05,
      boxShadow: '0 8px 25px rgba(124, 58, 237, 0.3)'
    },
    tap: { scale: 0.95 }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <Card sx={{ 
        maxWidth: 400, 
        mx: 'auto',
        background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1), rgba(245, 158, 11, 0.1))',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(124, 58, 237, 0.2)',
        borderRadius: 3
      }}>
        <CardContent sx={{ textAlign: 'center', py: 4 }}>
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <Typography variant="h5" gutterBottom sx={{
              background: 'linear-gradient(45deg, #7c3aed, #f59e0b)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              fontWeight: 'bold'
            }}>
              🔗 Connect Your Wallet
            </Typography>
          </motion.div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Connect your MetaMask or compatible Web3 wallet to start using the platform
            </Typography>
          </motion.div>

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4, type: 'spring', stiffness: 200 }}
            whileHover={buttonVariants.hover}
            whileTap={buttonVariants.tap}
          >
            <Button
              variant="contained"
              size="large"
              fullWidth
              onClick={onConnect}
              disabled={loading}
              sx={{
                background: 'linear-gradient(45deg, #7c3aed, #f59e0b)',
                color: 'white',
                fontWeight: 'bold',
                py: 1.5,
                borderRadius: 2,
                mb: 2
              }}
            >
              {loading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  style={{ display: 'flex', alignItems: 'center' }}
                >
                  <CircularProgress size={20} sx={{ mr: 1 }} />
                  Connecting...
                </motion.div>
              ) : (
                'Connect Wallet'
              )}
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <Alert 
              severity="info" 
              sx={{ 
                mt: 2,
                background: 'linear-gradient(45deg, #3b82f6, #1d4ed8)',
                color: 'white',
                borderRadius: 2
              }}
            >
              Make sure you're connected to Polygon Amoy testnet for testing
            </Alert>
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default WalletConnection;
