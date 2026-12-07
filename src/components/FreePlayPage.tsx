import React, { useRef, useState } from 'react';
import BlackjackTable from '../casino/freeplay/BlackjackTable';
import VideoPokerTable from '../casino/freeplay/VideoPokerTable';
import SlotsTable from '../casino/freeplay/SlotsTable';
import RouletteTable from '../casino/freeplay/RouletteTable';
import MinesTable from '../casino/freeplay/MinesTable';
import PlinkoTable from '../casino/freeplay/PlinkoTable';
import type { FreePlayGame } from '../casino/freeplay/BlackjackTable';

// Free-Play Floor shell: one shared play-credit bankroll and one session
// stats strip across all six practice tables. Play credits have no value —
// no wallet is connected and no MTX is involved anywhere on this floor.
// Composition lives in this client module (never as .astro render props)
// so all tables ship in the client bundle — the Dice blank-page lesson.

const STARTING_BANKROLL = 1000;

type Tab = FreePlayGame;

interface GameStats {
  rounds: number;
  net: number;
}

const TAB_LABELS: Array<{ id: Tab; hash: string; label: string }> = [
  { id: 'blackjack', hash: 'blackjack', label: '🃏 Blackjack' },
  { id: 'poker', hash: 'video-poker', label: '🎴 Video Poker' },
  { id: 'slots', hash: 'slots', label: '🎰 Slots' },
  { id: 'roulette', hash: 'roulette', label: '🎡 Roulette' },
  { id: 'mines', hash: 'mines', label: '💣 Mines' },
  { id: 'plinko', hash: 'plinko', label: '🎯 Plinko' },
];

const STAT_LABELS: Record<Tab, string> = {
  blackjack: 'Blackjack',
  poker: 'Video Poker',
  slots: 'Slots',
  roulette: 'Roulette',
  mines: 'Mines',
  plinko: 'Plinko',
};

function emptyStats(): Record<Tab, GameStats> {
  return {
    blackjack: { rounds: 0, net: 0 },
    poker: { rounds: 0, net: 0 },
    slots: { rounds: 0, net: 0 },
    roulette: { rounds: 0, net: 0 },
    mines: { rounds: 0, net: 0 },
    plinko: { rounds: 0, net: 0 },
  };
}

function initialTab(): Tab {
  if (typeof window !== 'undefined') {
    const hash = window.location.hash.toLowerCase();
    for (const t of TAB_LABELS) {
      if (hash.includes(t.hash)) return t.id;
    }
  }
  return 'blackjack';
}

export default function FreePlayPage() {
  const [bankroll, setBankroll] = useState(STARTING_BANKROLL);
  const bankrollRef = useRef(STARTING_BANKROLL);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [stats, setStats] = useState<Record<Tab, GameStats>>(emptyStats);

  const charge = (amount: number): boolean => {
    if (amount > bankrollRef.current) return false;
    bankrollRef.current -= amount;
    setBankroll(bankrollRef.current);
    return true;
  };

  const credit = (amount: number): void => {
    bankrollRef.current += amount;
    setBankroll(bankrollRef.current);
  };

  const record = (game: Tab, net: number): void => {
    setStats((s) => ({
      ...s,
      [game]: { rounds: s[game].rounds + 1, net: s[game].net + net },
    }));
  };

  const reset = (): void => {
    bankrollRef.current = STARTING_BANKROLL;
    setBankroll(STARTING_BANKROLL);
    setStats(emptyStats());
  };

  const selectTab = (t: Tab): void => {
    setTab(t);
    if (typeof window !== 'undefined') {
      const hash = TAB_LABELS.find((x) => x.id === t)?.hash ?? t;
      window.history.replaceState(null, '', `#${hash}`);
    }
  };

  const fmtNet = (n: number) => (n > 0 ? `+${n}` : `${n}`);

  const tableProps = { bankroll, charge, credit, record };

  return (
    <div>
      {/* Bankroll + session stats */}
      <div className="bg-gray-800 border border-green-500/40 rounded-lg p-4 mb-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        <div>
          <span className="text-gray-400 text-sm block">Play bankroll</span>
          <span className="text-2xl font-bold text-yellow-300">
            {bankroll.toLocaleString()} credits
          </span>
        </div>
        {TAB_LABELS.map((t) => (
          <div key={t.id} className="text-sm text-gray-300">
            <span className="text-gray-400">{STAT_LABELS[t.id]}:</span>{' '}
            {stats[t.id].rounds} rounds · net {fmtNet(stats[t.id].net)}
          </div>
        ))}
        <button
          onClick={reset}
          className="ml-auto px-4 py-2 bg-gray-900 hover:bg-black text-green-300 border border-green-500/50 text-sm font-bold rounded-lg"
        >
          Reset to 1,000
        </button>
        {bankroll < 5 && (
          <p className="w-full text-sm text-yellow-200">
            Out of play credits? Reset the bankroll — it&apos;s free,
            that&apos;s the point of the floor.
          </p>
        )}
      </div>

      {/* Table tabs — every table is practice only: play chips, no MTX,
          no wallet, no real bets. */}
      <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Free-play tables">
        {TAB_LABELS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => selectTab(t.id)}
            className={`px-5 py-2.5 rounded-lg font-bold border ${
              tab === t.id
                ? 'bg-green-500 text-black border-green-500'
                : 'bg-gray-800 text-gray-200 border-white/20 hover:bg-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'blackjack' && <BlackjackTable {...tableProps} />}
      {tab === 'poker' && <VideoPokerTable {...tableProps} />}
      {tab === 'slots' && <SlotsTable {...tableProps} />}
      {tab === 'roulette' && <RouletteTable {...tableProps} />}
      {tab === 'mines' && <MinesTable {...tableProps} />}
      {tab === 'plinko' && <PlinkoTable {...tableProps} />}
    </div>
  );
}
