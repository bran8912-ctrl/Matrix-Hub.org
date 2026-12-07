import React, { useState } from 'react';
import { SlotsEngine, type SlotsResult } from '../slots/SlotsEngine';
import { randomWord } from './random';
import type { TableBankProps } from './BlackjackTable';

// Play-chip Slots table for the Free-Play Floor. Reuses the real
// SlotsEngine maths (same 20-stop strip, same paytable, same 95.45% RTP
// figure) but the spin word is local browser randomness, NOT a VRF word —
// there is no wallet, no MTX, and no on-chain settlement anywhere on this
// floor. The real Slots game is testnet-only on Amoy with mock VRF and is
// not live on Polygon mainnet; this table practices the mechanics only.

const PAYTABLE: Array<{ label: string; multiplier: number }> = [
  { label: 'SEVEN · SEVEN · SEVEN', multiplier: 100 },
  { label: 'BAR · BAR · BAR', multiplier: 100 },
  { label: 'BELL · BELL · BELL', multiplier: 40 },
  { label: 'PLUM · PLUM · PLUM', multiplier: 25 },
  { label: 'LEMON · LEMON · LEMON', multiplier: 15 },
  { label: 'CHERRY · CHERRY · CHERRY', multiplier: 12 },
];

const SPIN_COST = SlotsEngine.BET_AMOUNT; // 1 play credit per spin

export default function SlotsTable({ bankroll, charge, credit, record }: TableBankProps) {
  const [result, setResult] = useState<SlotsResult | null>(null);
  const [notice, setNotice] = useState('');
  const [spins, setSpins] = useState(0);

  function spin() {
    if (!charge(SPIN_COST)) {
      setNotice('Not enough play credits for a spin — lower nothing, just reset the bankroll above.');
      return;
    }
    setNotice('');
    // Local random word through the engine's own derivation — same reels
    // math as the Amoy build, decided here by the browser, not by VRF.
    const spinResult = SlotsEngine.resultFromWord(randomWord(), SPIN_COST);
    setResult(spinResult);
    setSpins((s) => s + 1);
    if (spinResult.payout > 0) credit(spinResult.payout);
    record('slots', spinResult.payout - SPIN_COST);
  }

  const reelEmojis = result
    ? result.symbols.map((symbol) => SlotsEngine.symbolEmoji(symbol))
    : ['❓', '❓', '❓'];

  return (
    <div className="bg-gradient-to-b from-green-950 via-[#0a2e1f] to-black border border-green-500/40 rounded-xl p-4 sm:p-6">
      <div className="flex items-baseline justify-between flex-wrap gap-2 mb-1">
        <h3 className="text-2xl font-bold text-green-400">Slots</h3>
        <p className="text-xs text-gray-400">
          1 credit per spin · RTP 95.45% (same paytable as the Amoy testnet build)
        </p>
      </div>
      <p className="text-xs text-yellow-200/80 mb-4">
        Practice only — play chips, no MTX, no wallet, no real bets. Spins here
        use local randomness, not the on-chain VRF draw, and pay out play
        credits that have no value.
      </p>
      <p className="text-xs text-gray-400 mb-4">
        The real Slots game is testnet-only on Amoy with mock VRF — it is not
        live on Polygon mainnet. This table practices the mechanics only.
      </p>

      {/* Reels */}
      <div className="bg-black p-8 rounded-lg mb-4 flex justify-center items-center gap-4">
        {reelEmojis.map((emoji, i) => (
          <div key={i} className="text-6xl">{emoji}</div>
        ))}
      </div>
      {result && (
        <p className="text-center text-gray-400 text-sm -mt-2 mb-4">
          {result.symbols.map((symbol) => SlotsEngine.symbolName(symbol)).join(' · ')}
          {` — stops ${result.reels.join(', ')}`}
        </p>
      )}

      {result && (
        <div className={`text-center mb-4 p-4 rounded ${result.win ? 'bg-green-900' : 'bg-red-900'}`}>
          {result.win ? (
            <>
              <p className="text-2xl font-bold text-green-300">YOU WIN</p>
              <p className="text-xl text-green-200">
                {result.multiplier}x — payout {result.payout} credits
              </p>
            </>
          ) : (
            <p className="text-xl font-semibold text-red-300">No winning line. Spin again?</p>
          )}
        </div>
      )}

      {notice && (
        <div className="bg-red-900 text-red-200 p-3 rounded mb-4 text-center">{notice}</div>
      )}

      <button
        onClick={spin}
        disabled={bankroll < SPIN_COST}
        className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white font-bold py-4 px-6 rounded-lg text-xl transition-colors"
      >
        🎰 SPIN (1 credit)
      </button>
      <p className="text-center text-sm text-gray-400 mt-2">{spins} practice spins this session</p>

      {/* Payout Table (multipliers of the 1-credit spin) */}
      <div className="mt-6 p-4 bg-gray-800 rounded">
        <h3 className="text-lg font-semibold text-green-400 mb-2">Payouts (x your spin)</h3>
        <div className="text-sm text-gray-300 space-y-1">
          {PAYTABLE.map((row) => (
            <div key={row.label} className="flex justify-between">
              <span>{row.label}</span>
              <span>{row.multiplier}x</span>
            </div>
          ))}
          <div className="flex justify-between">
            <span>🍒 🍒 <span className="text-gray-500">CHERRY · CHERRY on reels 1–2 only</span></span>
            <span>1x (stake back)</span>
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-gray-800 rounded">
        <h3 className="text-lg font-semibold text-green-400 mb-2">How to Play</h3>
        <ul className="text-sm text-gray-300 space-y-1 list-disc list-inside">
          <li>One spin costs exactly 1 play credit.</li>
          <li>Three of a kind pays per the table; two CHERRY pays stake back only on reels 1–2.</li>
          <li>The strip is 20 stops: SEVEN x1, BAR x2, BELL x3, PLUM x4, LEMON x4, CHERRY x6.</li>
        </ul>
      </div>
    </div>
  );
}
