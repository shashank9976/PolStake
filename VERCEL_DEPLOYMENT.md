# 🚀 Vercel Deployment Guide

## Deploy Your Polygon Stake Platform to Vercel

### Method 1: Deploy via Vercel Dashboard (Recommended)

#### Step 1: Create Vercel Account
1. Go to [vercel.com](https://vercel.com)
2. Sign up with GitHub account
3. Connect your GitHub account

#### Step 2: Import Project
1. Click "New Project" in Vercel dashboard
2. Import from GitHub repository: `shashank9976/PolStake`
3. Select the repository and click "Import"

#### Step 3: Configure Build Settings
- **Framework Preset**: Create React App
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `build`
- **Install Command**: `npm install`

#### Step 4: Environment Variables (Optional)
Add these environment variables in Vercel dashboard:
- `REACT_APP_NETWORK`: `polygon-amoy`
- `REACT_APP_CHAIN_ID`: `80002`

#### Step 5: Deploy
1. Click "Deploy" button
2. Wait for deployment to complete (2-3 minutes)
3. Get your live URL!

### Method 2: Deploy via Vercel CLI

#### Step 1: Install Vercel CLI
```bash
npm install -g vercel
```

#### Step 2: Login to Vercel
```bash
vercel login
```

#### Step 3: Deploy from Frontend Directory
```bash
cd frontend
vercel
```

#### Step 4: Follow Prompts
- Set up and deploy? `Y`
- Which scope? Select your account
- Link to existing project? `N`
- Project name: `polstake-platform`
- Directory: `./`
- Override settings? `N`

### Method 3: GitHub Integration (Automatic Deployments)

#### Step 1: Connect Repository
1. In Vercel dashboard, click "New Project"
2. Import `shashank9976/PolStake` repository
3. Configure build settings as above

#### Step 2: Enable Auto-Deployments
- Every push to `main` branch will trigger automatic deployment
- Preview deployments for pull requests
- Custom domains available

### 🎯 Post-Deployment Configuration

#### 1. Custom Domain (Optional)
1. Go to Project Settings → Domains
2. Add your custom domain
3. Configure DNS records as instructed

#### 2. Environment Variables
Set these in Vercel dashboard under Settings → Environment Variables:
```
REACT_APP_NETWORK=polygon-amoy
REACT_APP_CHAIN_ID=80002
REACT_APP_RPC_URL=https://rpc.ankr.com/polygon_amoy
```

#### 3. Performance Optimization
- Vercel automatically optimizes images
- CDN distribution worldwide
- Automatic HTTPS
- Edge functions support

### 🔧 Troubleshooting

#### Build Failures
- Check Node.js version (Vercel uses 18.x by default)
- Ensure all dependencies are in package.json
- Check build logs in Vercel dashboard

#### Runtime Errors
- Verify environment variables
- Check browser console for errors
- Ensure contract addresses are correct

#### Network Issues
- Verify RPC endpoints are accessible
- Check if MetaMask can connect to Amoy testnet
- Ensure VRF subscription is properly configured

### 📱 Testing Your Deployment

1. **Visit your Vercel URL**
2. **Connect MetaMask** to Polygon Amoy testnet
3. **Test wallet connection**
4. **Verify contract interactions**
5. **Test betting and staking features**

### 🎉 Success!

Your Polygon Stake Platform is now live on Vercel with:
- ✅ Global CDN distribution
- ✅ Automatic HTTPS
- ✅ Custom domain support
- ✅ Automatic deployments
- ✅ Performance optimization

### 📊 Monitoring

- **Analytics**: Built-in Vercel Analytics
- **Performance**: Core Web Vitals tracking
- **Errors**: Real-time error monitoring
- **Deployments**: Automatic rollback on failures

### 🔄 Continuous Deployment

Every time you push to GitHub:
1. Vercel automatically builds your app
2. Runs tests and optimizations
3. Deploys to production
4. Notifies you of deployment status

Your dApp is now production-ready and accessible worldwide! 🌍
