// Deployed contract addresses on Polygon Amoy testnet
export const CONTRACT_ADDRESSES = {
  PlatformToken: '0xD9579b23036371F79c31C2a265b61a2B898a855C',
  Treasury: '0x862E734e71abf51fAd70f1DD24a210cc2DD4E271',
  StakingPool: '0x76A7E3cfB2FD5Af02AA423Fecb97A2B7b7dabe62',
  BetManager: '0xCBe88062d58D6DF451C69A105B87211A41D54380',
};

// Network configuration
export const NETWORK_CONFIG = {
  chainId: 80002,
  chainName: 'Polygon Amoy',
  rpcUrl: 'https://rpc.ankr.com/polygon_amoy', // Alternative RPC
  blockExplorer: 'https://amoy.polygonscan.com/',
  currency: 'POL', // Updated to POL token
};

// VRF Configuration
export const VRF_CONFIG = {
  coordinator: '0x343300b5d84D444B2ADc9116FEF1bED02BE49Cf2',
  keyHash: '0x816bedba8a50b294e5cbd47842baf240c2385f2eaf719edbd4f250a137a8c899',
  subscriptionId: '1', // You need to create this at https://vrf.chain.link/amoy
};
