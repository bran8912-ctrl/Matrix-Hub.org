import React, { useState } from 'react';
import { MinesEngine, type MinesGameState, type MinesResult } from '../mines/MinesEngine';
import { randomHash } from './random';
import type { TableBankProps } from './BlackjackTable';

// Play-chip Mines table for the Free-Play Floor. Reuses MinesEngine (same
// 5x5 grid, same multiplier curve) but the board is local browser
// randomness — no wallet, no MTX, no real bets. Mines has NO on-chain
// settlement (G-05): the real-money page is deliberately disabled, and
// this practice board never touches a bet or a transfer. It exists so the
// mechanics can be learned with play chips that have no value.

export default function MinesTable({ bankroll, charge, credit, record }: TableBankProps) {
  const [betAmount, setBetAmount] = useState(MinesEngine.BET_AMOUNT);
  const [numMines, setNumMines] = useState(5);
  const [gameState, setGameState] = useState<MinesGameState | null>(null);
  const [lastResult, setLastResult] = useState<MinesResult | null>(null);
  const [notice, setNotice] = useState('');
  const [settled, setSettled] = useState(false);

  function startNewGame() {
    const betError = MinesEngine.validateBet(betAmount, numMines);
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
    setLastResult(null);
    setSettled(false);
    // Local random board — decided by the browser, not by any chain.
    setGameState(MinesEngine.initGame(randomHash(), numMines));
  }

  function revealCell(cellIndex: number) {
    if (!gameState || gameState.gameOver) return;
    try {
      const result = MinesEngine.revealCell(gameState, cellIndex, betAmount);
      setLastResult(result);
      // Engine mutates state in place; copy so React re-renders.
      setGameState({ ...gameState });
      if (result.gameOver) {
        setSettled(true);
        if (result.won && result.payout > 0) credit(result.payout);
        record('mines', (result.won ? result.payout : 0) - betAmount);
      }
    } catch (e: unknown) {
      setNotice(e instanceof Error ? e.message : 'An error occurred');
    }
  }

  function cashOut() {
    if (!gameState || gameState.gameOver) return;
    try {
      const payout = MinesEngine.cashOut(gameState, betAmount);
      setLastResult({
        cellIndex: -1,
        isMine: false,
        gameOver: true,
        won: true,
        currentMultiplier: gameState.currentMultiplier,
        payout,
      });
      setGameState({ ...gameState });
      setSettled(true);
      if (payout > 0) credit(payout);
      record('mines', payout - betAmount);
    } catch (e: unknown) {
      setNotice(e instanceof Error ? e.message : 'An error occurred');
    }
  }

  function renderCell(index: number) {
    if (!gameState) return null;
    const isRevealed = gameState.revealedCells[index];
    const isMine = gameState.minePositions.has(index);
    const showMine = isRevealed && isMine;
    const showSafe = isRevealed && !isMine;
    const canClick = !gameState.gameOver && !isRevealed;
    return (
      <button
        key={index}
        onClick={() => revealCell(index)}
        disabled={!canClick}
        className={`
          w-16 h-16 rounded border-2 font-bold text-xl transition-all
          ${showMine ? 'bg-red-600 border-red-700' : ''}
          ${showSafe ? 'bg-green-600 border-green-700' : ''}
          ${!isRevealed ? 'bg-gray-700 border-gray-600 hover:bg-gray-600' : ''}
          ${canClick ? 'cursor-pointer' : 'cursor-not-allowed'}
        `}
      >
        {showMine && '💣'}
        {showSafe && '💎'}
      </button>
    );
  }

  const inGame = gameState !== null && !gameState.gameOver;

  return (
    <div className="bg-gradient-to-b from-green-950 via-[#0a2e1f] to-black border border-green-500/40 rounded-xl p-4 sm:p-6">
      <div className="flex items-baseline justify-between flex-wrap gap-2 mb-1">
        <h3 className="text-2xl font-bold text-green-400">Mines</h3>
        <p className="text-xs text-gray-400">Minimum bet: {MinesEngine.BET_AMOUNT} play credit</p>
      </div>
      <p className="text-xs text-yellow-200/80 mb-4">
        Practice only — play chips, no MTX, no wallet, no real bets. The board
        here uses local randomness, and play credits have no value.
      </p>
      <p className="text-xs text-gray-400 mb-4">
        Mines has no on-chain settlement yet, so the real-money table stays
        disabled — this practice board is the only way to play it here.
      </p>

      {gameState && (
        <div className="bg-gray-800 p-4 rounded-lg mb-4 text-center">
          <div className="text-2xl font-bold text-green-400 mb-2">
            {gameState.currentMultiplier.toFixed(2)}x
          </div>
          <div className="text-sm text-gray-300">
            Potential payout: {(betAmount * gameState.currentMultiplier).toFixed(2)} credits
          </div>
        </div>
      )}

      {lastResult?.gameOver && settled && (
        <div className={`text-center mb-4 p-4 rounded ${lastResult.won ? 'bg-green-900' : 'bg-red-900'}`}>
          {lastResult.won ? (
            <>
              <p className="text-2xl font-bold text-green-300">🎉 CASHED OUT! 🎉</p>
              <p className="text-xl text-green-200">
                Won {lastResult.payout.toFixed(2)} credits at {lastResult.currentMultiplier.toFixed(2)}x
              </p>
            </>
          ) : (
            <>
              <p className="text-2xl font-bold text-red-300">💥 BOOM!</p>
              <p className="text-xl text-red-200">Hit a mine! Better luck next time.</p>
            </>
          )}
        </div>
      )}

      {gameState ? (
        <div className="mb-4">
          <div className="grid grid-cols-5 gap-2 justify-center mb-4">
            {Array.from({ length: MinesEngine.GRID_SIZE }, (_, i) => renderCell(i))}
          </div>
          {inGame && (
            <button
              onClick={cashOut}
              className="w-full bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 px-6 rounded-lg text-lg transition-colors"
            >
              💰 CASH OUT ({(betAmount * gameState.currentMultiplier).toFixed(2)} credits)
            </button>
          )}
        </div>
      ) : (
        <div className="bg-gray-800 p-8 rounded-lg mb-4">
          <div className="grid grid-cols-5 gap-2 mb-4">
            {Array.from({ length: 25 }, (_, i) => (
              <div key={i} className="w-16 h-16 bg-gray-700 rounded border-2 border-gray-600"></div>
            ))}
          </div>
        </div>
      )}

      {(!gameState || gameState.gameOver) && (
        <div className="bg-gray-800 p-4 rounded-lg mb-4 space-y-4">
          <div>
            <label className="block text-gray-300 mb-2">Bet Amount (play credits)</label>
            <input
              type="number"
              min={MinesEngine.BET_AMOUNT}
              step={1}
              value={betAmount}
              onChange={(e) => setBetAmount(Math.max(MinesEngine.BET_AMOUNT, Number(e.target.value) || MinesEngine.BET_AMOUNT))}
              className="w-full bg-gray-700 text-white px-4 py-2 rounded border border-gray-600"
            />
          </div>
          <div>
            <label className="block text-gray-300 mb-2">Number of Mines: {numMines}</label>
            <input
              type="range"
              min={MinesEngine.MIN_MINES}
              max={MinesEngine.MAX_MINES}
              value={numMines}
              onChange={(e) => setNumMines(Number(e.target.value))}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>Low Risk</span>
              <span>High Risk</span>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="bg-red-900 text-red-200 p-3 rounded mb-4 text-center">{notice}</div>
      )}

      {(!gameState || gameState.gameOver) && (
        <button
          onClick={startNewGame}
          disabled={bankroll < MinesEngine.BET_AMOUNT}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white font-bold py-4 px-6 rounded-lg text-xl transition-colors"
        >
          💣 START GAME ({betAmount} credits, {numMines} mines)
        </button>
      )}

      <div className="mt-6 p-4 bg-gray-800 rounded">
        <h3 className="text-lg font-semibold text-green-400 mb-2">How to Play</h3>
        <ul className="text-sm text-gray-300 space-y-1 list-disc list-inside">
          <li>Choose bet amount and number of mines</li>
          <li>Click cells to reveal safe gems (💎)</li>
          <li>Avoid mines (💣)!</li>
          <li>Each safe reveal increases your multiplier</li>
          <li>Cash out anytime to claim your winnings</li>
          <li>More mines = higher risk = bigger multipliers</li>
        </ul>
      </div>
    </div>
  );
}
