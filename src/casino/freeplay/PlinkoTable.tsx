import React, { useState } from 'react';
import { PlinkoEngine, type PlinkoResult } from '../plinko/PlinkoEngine';
import { randomHash } from './random';
import type { TableBankProps } from './BlackjackTable';

// Play-chip Plinko table for the Free-Play Floor. Reuses PlinkoEngine
// (same 8-row board, same slot multipliers) but the drop hash is local
// browser randomness, NOT an on-chain outcome — no wallet, no MTX, no real
// bets. Plinko has no on-chain settlement yet, so this table practices the
// mechanics only.

const MULTIPLIERS = [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6];

export default function PlinkoTable({ bankroll, charge, credit, record }: TableBankProps) {
  const [betAmount, setBetAmount] = useState(PlinkoEngine.BET_AMOUNT);
  const [result, setResult] = useState<PlinkoResult | null>(null);
  const [notice, setNotice] = useState('');

  function getSlotColor(multiplier: number): string {
    if (multiplier >= 5) return 'bg-purple-600';
    if (multiplier >= 2) return 'bg-blue-600';
    if (multiplier >= 1) return 'bg-green-600';
    return 'bg-red-600';
  }

  function drop() {
    const betError = PlinkoEngine.validateBet(betAmount);
    if (betError) {
      // Engine messages say "MTX" — this floor only ever handles play credits.
      setNotice(betError.replace(/ MTX/g, ' play credits'));
      return;
    }
    if (!charge(betAmount)) {
      setNotice('Not enough play credits for that drop — lower it, or reset the bankroll above.');
      return;
    }
    setNotice('');
    const dropResult = PlinkoEngine.dropBall(randomHash(), betAmount);
    setResult(dropResult);
    if (dropResult.payout > 0) credit(dropResult.payout);
    record('plinko', dropResult.payout - betAmount);
  }

  return (
    <div className="bg-gradient-to-b from-green-950 via-[#0a2e1f] to-black border border-green-500/40 rounded-xl p-4 sm:p-6">
      <div className="flex items-baseline justify-between flex-wrap gap-2 mb-1">
        <h3 className="text-2xl font-bold text-green-400">Plinko</h3>
        <p className="text-xs text-gray-400">Minimum bet: {PlinkoEngine.BET_AMOUNT} play credit</p>
      </div>
      <p className="text-xs text-yellow-200/80 mb-4">
        Practice only — play chips, no MTX, no wallet, no real bets. Drops here
        use local randomness, not an on-chain draw, and pay out play credits
        that have no value.
      </p>

      {/* Plinko Board Visualization */}
      <div className="bg-black p-6 rounded-lg mb-6">
        <div className="text-center mb-4">
          <div className="inline-block bg-yellow-500 rounded-full w-8 h-8 animate-pulse"></div>
        </div>
        <div className="mb-4 space-y-2">
          {Array.from({ length: PlinkoEngine.ROWS }, (_, row) => (
            <div key={row} className="flex justify-center gap-8" style={{ paddingLeft: `${(PlinkoEngine.ROWS - row) * 16}px` }}>
              {Array.from({ length: row + 2 }, (_, i) => (
                <div key={i} className="w-2 h-2 bg-gray-500 rounded-full"></div>
              ))}
            </div>
          ))}
        </div>
        <div className="flex justify-center gap-1">
          {MULTIPLIERS.map((mult, i) => (
            <div
              key={i}
              className={`${getSlotColor(mult)} ${result?.finalSlot === i ? 'ring-4 ring-yellow-400 animate-pulse' : ''} text-white text-xs font-bold px-2 py-3 rounded text-center min-w-[50px]`}
            >
              {mult}x
            </div>
          ))}
        </div>
      </div>

      {result && (
        <div className={`text-center mb-4 p-4 rounded ${result.payout >= betAmount ? 'bg-green-900' : 'bg-red-900'}`}>
          {result.payout >= betAmount ? (
            <>
              <p className="text-2xl font-bold text-green-300">
                {result.multiplier >= 5 ? '🎉 BIG WIN! 🎉' : '✅ WIN!'}
              </p>
              <p className="text-xl text-green-200">
                {result.multiplier}x multiplier → {result.payout.toFixed(2)} credits
              </p>
            </>
          ) : (
            <>
              <p className="text-xl font-semibold text-red-300">{result.multiplier}x multiplier</p>
              <p className="text-lg text-red-200">Payout: {result.payout.toFixed(2)} credits</p>
            </>
          )}
        </div>
      )}

      <div className="bg-gray-800 p-4 rounded-lg mb-4">
        <label className="block text-gray-300 mb-2">Bet Amount (play credits)</label>
        <input
          type="number"
          min={PlinkoEngine.BET_AMOUNT}
          step={1}
          value={betAmount}
          onChange={(e) => setBetAmount(Math.max(PlinkoEngine.BET_AMOUNT, Number(e.target.value) || PlinkoEngine.BET_AMOUNT))}
          className="w-full bg-gray-700 text-white px-4 py-2 rounded border border-gray-600"
        />
      </div>

      {notice && (
        <div className="bg-red-900 text-red-200 p-3 rounded mb-4 text-center">{notice}</div>
      )}

      <button
        onClick={drop}
        disabled={bankroll < PlinkoEngine.BET_AMOUNT}
        className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white font-bold py-4 px-6 rounded-lg text-xl transition-colors"
      >
        🎯 DROP BALL ({betAmount} credits)
      </button>

      <div className="mt-6 p-4 bg-gray-800 rounded">
        <h3 className="text-lg font-semibold text-green-400 mb-2">How to Play</h3>
        <ul className="text-sm text-gray-300 space-y-1 list-disc list-inside">
          <li>Drop a ball from the top</li>
          <li>Ball bounces off pegs randomly</li>
          <li>Land in a slot to get that multiplier</li>
          <li>Purple slots (5.6x) are the jackpots!</li>
        </ul>
      </div>
    </div>
  );
}
