# Responsible Play & Safety Controls

## Built-In Controls (verified in code)
- Max bet limits — BUILT: `minBet`/`maxBet` in `CasinoCore.sol`
  (governance-only `setBetLimits`; deploy defaults 1 / 1,000 MTX, Dice only)
- Emergency pause — BUILT: `setPaused` in `CasinoCore.sol`
  (governance-only; pauses new bets, settled wins remain claimable)

## Planned — not yet available
- Cooldown timers — PLANNED: no cooldown logic exists in any contract or
  frontend. Do not advertise a duration until it exists.
- Automatic scaling if reserve drops — PLANNED: no such logic exists in
  any contract.
- Self-exclusion — PLANNED: nothing in code.
- Loss limits / session limits — PLANNED: nothing in code.

## Philosophy
Matrix Hub discourages [compulsive behavior](https://en.wikipedia.org/wiki/Problem_gambling).
Games are optional, transparent, and capped.

Entertainment, not exploitation.

---

**Related Documentation:**
- [Casino Games](/Matrix-Hub.org/docs/casino-games)
- [Disclaimer](/Matrix-Hub.org/docs/disclaimer)
