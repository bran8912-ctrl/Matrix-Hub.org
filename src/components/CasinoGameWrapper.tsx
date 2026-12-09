import React, { useState, useEffect, useCallback } from 'react';
import type { Eip1193Provider } from 'ethers';
import { useAppKitProvider, useAppKitAccount, useAppKit } from '@reown/appkit/react'
import { MTX } from '../config/mtx';
import { walletConnectEnabled } from '../config/appkit';
// Shared connect path (task 136): one-tap direct connect through an
// injected browser wallet when present, AppKit modal as fallback — the
// same behaviour as the header WalletConnect bar. The import also
// guarantees AppKit is initialized before this island renders (see
// lib/initAppKit).
import { connectWallet, hasInjectedWallet, WALLET_DIRECT_HINT } from '../lib/connectWallet';
import {
  claimCasinoPayout,
  getCasinoBetStatus,
  getSlotsBetStatus,
  placeCasinoBet,
  placeSlotsCasinoBet,
  type BetResult,
  type BetStatus,
  type SlotsBetStatus,
} from '../utils/casinoBet';
import { link } from '../utils/site';
import { Casino } from '../config/casino';

// Deployed MTX token contract address and ABI
const MTX_TOKEN_ADDRESS = MTX.address;
const MTX_TOKEN_ABI = [
  // Minimal ABI for ERC-20 balanceOf
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
];

interface CasinoGameWrapperProps {
  game?: string;
  children: (props: {
    walletAddress?: string;
    mtxBalance: number;
    placeBet: (amount: number, target: number) => Promise<BetResult>;
    getBetStatus: (betId: string) => Promise<BetStatus>;
    placeSlotsBet: (amount: number) => Promise<BetResult>;
    getSlotsBetStatus: (betId: string) => Promise<SlotsBetStatus>;
    claimPayout: (betId: string) => Promise<string>;
    refreshBalance: () => void;
  }) => React.ReactNode;
}

export default function CasinoGameWrapper({ game, children }: CasinoGameWrapperProps) {
  const { address, isConnected } = useAppKitAccount()
  const { walletProvider } = useAppKitProvider('eip155')
  const { open } = useAppKit()
  
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [injectedAvailable] = useState<boolean>(() => hasInjectedWallet());

  // Shared connect action (task 136): direct one-tap connect through the
  // injected provider when a browser wallet is present (modal skipped);
  // the AppKit modal is the fallback otherwise / on failure. The outcome
  // never throws and `loading` is reset in finally, so the strip can
  // never stick on "Connecting..." — failures render inline below and
  // the game preview stays mounted either way.
  const handleConnect = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const outcome = await connectWallet({ open });
      if (outcome.status === 'error') {
        setError(outcome.message);
      }
    } finally {
      setLoading(false);
    }
  }, [open]);

  const fetchBalance = useCallback(async () => {
    // Only run client-side and when wallet is connected
    if (typeof window === 'undefined' || !isConnected || !address || !walletProvider) {
      setBalance(0)
      return
    }

    // Skip balance fetch if the MTX contract is not yet deployed
    if (!MTX.isDeployed) {
      setBalance(0)
      return
    }

    try {
      // Dynamically import ethers so the server/build step won't try to bundle it
      const { BrowserProvider, Contract, formatUnits } = await import('ethers');

      const provider = new BrowserProvider(walletProvider as unknown as Eip1193Provider)
      const token = new Contract(MTX_TOKEN_ADDRESS, MTX_TOKEN_ABI, provider)
      const rawBalance = await token.balanceOf(address)
      const decimals = await token.decimals()
      const formatted = Number(formatUnits(rawBalance, decimals))
      setBalance(formatted)
      setError('') // Clear any previous transient error on success
    } catch (err) {
      setError('Failed to fetch MTX balance.')
      console.error(err)
    }
  }, [isConnected, address, walletProvider]);

  // Fetch MTX balance when wallet is connected (runs client-side)
  useEffect(() => {
    fetchBalance()
  }, [fetchBalance])

  const handlePlaceBet = useCallback(async (amount: number, target: number): Promise<BetResult> => {
    if (!walletProvider) {
      throw new Error('Wallet not connected.');
    }
    const result = await placeCasinoBet(walletProvider as unknown as Eip1193Provider, amount, target);
    // Refresh balance after bet
    await fetchBalance();
    return result;
  }, [walletProvider, fetchBalance]);

  const handleGetBetStatus = useCallback(async (betId: string): Promise<BetStatus> => {
    if (!walletProvider) throw new Error('Wallet not connected.');
    return getCasinoBetStatus(walletProvider as unknown as Eip1193Provider, betId);
  }, [walletProvider]);

  const handlePlaceSlotsBet = useCallback(async (amount: number): Promise<BetResult> => {
    if (!walletProvider) {
      throw new Error('Wallet not connected.');
    }
    const result = await placeSlotsCasinoBet(walletProvider as unknown as Eip1193Provider, amount);
    await fetchBalance();
    return result;
  }, [walletProvider, fetchBalance]);

  const handleGetSlotsBetStatus = useCallback(async (betId: string): Promise<SlotsBetStatus> => {
    if (!walletProvider) throw new Error('Wallet not connected.');
    return getSlotsBetStatus(walletProvider as unknown as Eip1193Provider, betId);
  }, [walletProvider]);

  const handleClaimPayout = useCallback(async (betId: string): Promise<string> => {
    if (!walletProvider) throw new Error('Wallet not connected.');
    const txHash = await claimCasinoPayout(walletProvider as unknown as Eip1193Provider, betId);
    await fetchBalance();
    return txHash;
  }, [walletProvider, fetchBalance]);

  if (game !== 'dice' && game !== 'slots') {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-gray-900 rounded-lg border-2 border-yellow-500 text-center">
        <h2 className="text-2xl font-bold text-yellow-300 mb-3">Coming soon — not live</h2>
        <p className="text-gray-300">
          This game isn't live yet. Dice is the only casino game live on Polygon mainnet; Slots is Amoy testnet only and is not live on mainnet. Blackjack, Roulette, Mines and Plinko arrive only when their outcomes move on-chain.
        </p>
        <p className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2">
          <a href={link('/games/casino/dice')} className="text-green-400 underline">
            Play live Dice
          </a>
          <a href={link('/games/casino/free-play')} className="text-green-400 underline">
            Practice free
          </a>
          <a href={link('/games/casino')} className="text-green-400 underline">
            Casino overview
          </a>
        </p>
      </div>
    );
  }

  const gameLabel = game === 'slots' ? 'Slots' : 'Dice';

  if (!Casino.isFullyDeployed) {
    return (
      <div className="max-w-2xl mx-auto p-6 bg-gray-900 rounded-lg border-2 border-yellow-500 text-center">
        <h3 className="text-2xl font-bold text-yellow-300 mb-3">{gameLabel} wagers are not live</h3>
        <p className="text-gray-300">
          The VRF casino contracts have not been deployed and validated on {Casino.chainName}.
          No MTX will be transferred.
        </p>
      </div>
    );
  }

  // Wallet connect is live on the production build (Reown project ID wired
  // via astro.yml). A local build without the env var shows it disabled,
  // which is expected — not a bug. Even in that state the page must never
  // go blank (task 136): show the unavailable copy inline in the strip
  // and STILL render the game preview below it.
  if (!walletConnectEnabled) {
    return (
      <div>
        <div className="max-w-lg mx-auto p-3 bg-gray-900 rounded-lg border border-yellow-500 text-center mb-4">
          <span className="text-yellow-300 font-bold">Wallet connection is currently unavailable</span>
          <p className="text-gray-300 text-sm mt-1">
            WalletConnect is not configured yet, so no wallet can be connected right now. You can still preview the game below.
          </p>
        </div>
        {children({
          walletAddress: address,
          mtxBalance: balance,
          placeBet: handlePlaceBet,
          getBetStatus: handleGetBetStatus,
          placeSlotsBet: handlePlaceSlotsBet,
          getSlotsBetStatus: handleGetSlotsBetStatus,
          claimPayout: handleClaimPayout,
          refreshBalance: fetchBalance,
        })}
      </div>
    );
  }

  return (
    <div>
      {!isConnected || !address ? (
        <div className="max-w-lg mx-auto p-3 bg-gray-900 rounded-lg border border-green-500 text-center mb-4">
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <span className="text-green-400 font-bold">Connect your wallet to play {gameLabel}</span>
            <button
              onClick={handleConnect}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
              {loading ? 'Connecting...' : 'Connect Wallet'}
            </button>
          </div>
          {injectedAvailable && (
            <div className="mt-2 text-gray-400 text-xs">{WALLET_DIRECT_HINT}</div>
          )}
          {error && (
            <div className="mt-2 text-red-400 text-sm">{error}</div>
          )}
        </div>
      ) : (
        <div className="mb-4 p-4 bg-gray-800 rounded-lg border border-green-500">
          <div className="flex justify-between items-center">
            <div>
              <span className="text-gray-400">Wallet: </span>
              <span className="text-green-400 font-mono">{address.slice(0, 6)}...{address.slice(-4)}</span>
            </div>
            <div>
              <span className="text-gray-400">MTX Balance: </span>
              <span className="text-yellow-400 font-bold">{balance.toFixed(2)} MTX</span>
            </div>
          </div>
          {error && (
            <div className="mt-2 text-red-400 text-sm">{error}</div>
          )}
        </div>
      )}
      {children({
        walletAddress: address,
        mtxBalance: balance,
        placeBet: handlePlaceBet,
        getBetStatus: handleGetBetStatus,
        placeSlotsBet: handlePlaceSlotsBet,
        getSlotsBetStatus: handleGetSlotsBetStatus,
        claimPayout: handleClaimPayout,
        refreshBalance: fetchBalance,
      })}
    </div>
  );
}
