import React, { useState } from 'react';
import { RouletteEngine, type BetType, type RouletteBet, type RouletteResult } from '../roulette/RouletteEngine';
import { randomHash } from './random';
import type { TableBankProps } from './BlackjackTable';

// Play-chip Roulette table for the Free-Play Floor. Reuses RouletteEngine
// (same wheel, same payouts) but the spin hash is local browser randomness,
// NOT an on-chain outcome — no wallet, no MTX, no real bets. Roulette has
// no on-chain settlement yet, so this table practices the mechanics only.

const BET_TYPES: Array<{ value: BetType; label: string }> = [
  { value: 'red', label: 'Red (1:1)' },
  { value: 'black', label: 'Black (1:1)' },
  { value: 'even', label: 'Even (1:1)' },
  { value: 'odd', label: 'Odd (1:1)' },
  { value: 'low', label: 'Low (1-18) (1:1)' },
  { value: 'high', label: 'High (19-36) (1:1)' },
  { value: 'number', label: 'Specific Number (35:1)' },
];

export default function RouletteTable({ bankroll, charge, credit, record }: TableBankProps) {
  const [betAmount, setBetAmount] = useState(5);
  const [betType, setBetType] = useState<BetType>('red');
  const [betNumber, setBetNumber] = useState(0);
  const [result, setResult] = useState<RouletteResult | null>(null);
  const [notice, setNotice] = useState('');

  function getColorClass(color: 'red' | 'black' | 'green') {
    if (color === 'red') return 'bg-red-600';
    if (color === 'black') return 'bg-gray-900';
    return 'bg-green-600';
  }

  function spin() {
    const bet: RouletteBet = {
      type: betType,
      value: betType === 'number' ? betNumber : undefined,
      amount: betAmount,
    };
    const betError = RouletteEngine.validateBet(bet);
    if (betError) {
      // Engine messages say "MTX" — this floor only ever handles play credits.
      setNotice(betError.replace(/ MTX/g, ' play credits'));
      return;
    }
    if (!charge(betAmount)) {
      setNotice('Not enough play credits for that bet — lower it, or reset the bankroll above.');
      return;
    }
    setNotice('');
    const spinResult = RouletteEngine.spin(randomHash(), bet);
    setResult(spinResult);
    if (spinResult.payout > 0) credit(spinResult.payout);
    record('roulette', spinResult.payout - betAmount);
  }

  return (
    <div className="bg-gradient-to-b from-green-950 via-[#0a2e1f] to-black border border-green-500/40 rounded-xl p-4 sm:p-6">
      <div className="flex items-baseline justify-between flex-wrap gap-2 mb-1">
        <h3 className="text-2xl font-bold text-green-400">Roulette</h3>
        <p className="text-xs text-gray-400">Minimum bet: {RouletteEngine.MIN_BET} play credit</p>
      </div>
      <p className="text-xs text-yellow-200/80 mb-4">
        Practice only — play chips, no MTX, no wallet, no real bets. Spins here
        use local randomness, not an on-chain draw, and pay out play credits
        that have no value.
      </p>

      {result && (
        <div className="mb-6">
          <div className="flex justify-center items-center gap-4 mb-4">
            <div className={`${getColorClass(result.color)} text-white text-6xl font-bold rounded-full w-32 h-32 flex items-center justify-center shadow-2xl`}>
              {result.number}
            </div>
          </div>
          <div className={`text-center p-4 rounded ${result.win ? 'bg-green-900' : 'bg-red-900'}`}>
            {result.win ? (
              <>
                <p className="text-2xl font-bold text-green-300">🎉 YOU WIN! 🎉</p>
                <p className="text-xl text-green-200">Payout: {result.payout} credits</p>
              </>
            ) : (
              <p className="text-xl font-semibold text-red-300">No win this time. Try again!</p>
            )}
          </div>
        </div>
      )}

      <div className="bg-gray-800 p-4 rounded-lg mb-4">
        <h3 className="text-lg font-semibold text-green-400 mb-3">Place Your Bet</h3>
        <div className="mb-4">
          <label className="block text-gray-300 mb-2">Bet Amount (play credits)</label>
          <input
            type="number"
            min={RouletteEngine.MIN_BET}
            value={betAmount}
            onChange={(e) => setBetAmount(Math.max(RouletteEngine.MIN_BET, Number(e.target.value) || RouletteEngine.MIN_BET))}
            className="w-full bg-gray-700 text-white px-4 py-2 rounded border border-gray-600"
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-300 mb-2">Bet Type</label>
          <select
            value={betType}
            onChange={(e) => setBetType(e.target.value as BetType)}
            className="w-full bg-gray-700 text-white px-4 py-2 rounded border border-gray-600"
          >
            {BET_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        {betType === 'number' && (
          <div className="mb-4">
            <label className="block text-gray-300 mb-2">Choose Number (0-36)</label>
            <input
              type="number"
              min={0}
              max={36}
              value={betNumber}
              onChange={(e) => setBetNumber(Math.min(36, Math.max(0, Number(e.target.value) || 0)))}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded border border-gray-600"
            />
          </div>
        )}
      </div>

      {notice && (
        <div className="bg-red-900 text-red-200 p-3 rounded mb-4 text-center">{notice}</div>
      )}

      <button
        onClick={spin}
        disabled={bankroll < RouletteEngine.MIN_BET}
        className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white font-bold py-4 px-6 rounded-lg text-xl transition-colors"
      >
        🎡 SPIN ({betAmount} credits)
      </button>

      <div className="mt-6 p-4 bg-gray-800 rounded">
        <h3 className="text-lg font-semibold text-green-400 mb-2">Payouts</h3>
        <div className="text-sm text-gray-300 space-y-1">
          <div>Specific Number → 35:1</div>
          <div>Red/Black → 1:1</div>
          <div>Even/Odd → 1:1</div>
          <div>Low/High → 1:1</div>
        </div>
      </div>
    </div>
  );
}
