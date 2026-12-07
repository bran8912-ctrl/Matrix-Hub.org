// The Oracle — answer engine data + pure logic.
//
// One toy page, 40 fixed lines in 4 pools of 10. No generation, no
// randomness without bounds, no backend, no wallet, no payment.
// Rules for every line: never claims to predict the future, never gives
// real money/health/life advice, never sells anything, never mentions
// the casino or an MTX purchase.
//
// The design doc (bot-core/games/three-experiences-design.md, section 3)
// supplies 8 example lines (2 per pool); the other 32 were written for
// this build in the same playful Matrix voice.

export type OraclePool = 'play' | 'learn' | 'rest' | 'courage';

export const POOL_ORDER: OraclePool[] = ['play', 'learn', 'rest', 'courage'];

export const POOLS: Record<OraclePool, string[]> = {
  play: [
    // Design examples (2):
    'The code says: play first, think later. The thinking will catch up.',
    'You already know which game. Your finger is hovering over it.',
    // Written for this build (8):
    'The machines built a thousand games. Pick one and make it yours for ten minutes.',
    'Your high score is out there. It is not going to beat itself.',
    'Somewhere in the code, a snake is waiting to be fed. Go feed it.',
    'The training program is loaded. All it needs is you.',
    'Play is how the brain defragments. Consider this maintenance.',
    'The green rain falls whether you watch or not. Might as well play in it.',
    'You have spent long enough reading fortunes. The arcade is that way.',
    'One more round never hurt anyone. The Oracle checked. Twice.',
  ],
  learn: [
    // Design examples (2):
    'The truth is patient. It will wait while you read.',
    'Ask the question behind the question — that\'s the one that matters.',
    // Written for this build (8):
    'Every expert started by asking something obvious. Ask it anyway.',
    'The code is not hiding from you. It is waiting for you to look closer.',
    'Read the fine print. Then read it again. The truth likes footnotes.',
    'Curiosity is the only cheat code that never gets patched.',
    'You do not need to understand the whole Matrix today. One corridor at a time.',
    'The manual exists. Most people never open it. Be the exception.',
    'A good question is worth ten confident guesses.',
    'Knowledge compounds. Five minutes today is a shortcut tomorrow.',
  ],
  rest: [
    // Design examples (2):
    'Even Neo had to sleep. The Matrix will keep.',
    'There is no spoon. There is, however, a very good cookie.',
    // Written for this build (8):
    'The rain will still be falling tomorrow. Go watch something that is not a screen.',
    'You are not stuck. You are buffering. Give it a minute.',
    'The red pill can wait. So can the blue one. Breathe first.',
    'Today is just a Tuesday in the simulation. It does not need a verdict.',
    'Rest is not quitting. Even the machines run maintenance cycles.',
    'The cookie is warm, the kitchen is quiet, and nothing is chasing you right now.',
    'Some days the bravest move is closing the laptop.',
    'The signal will still be here when you get back. It is very patient.',
  ],
  courage: [
    // Design examples (2):
    'You already made the choice. You\'re just asking me to agree with you.',
    'The red pill was never the hard part. The morning after was.',
    // Written for this build (8):
    'Fear is just the system running a pop-up. You can close it.',
    'The door is unlocked. It was unlocked the whole time.',
    'Nobody hands you the red pill twice. Good thing you only need it once.',
    'Do the scary thing first. The rest of the day gets easier after that.',
    'You are not waiting for permission. You are waiting for a witness. Consider me your witness.',
    'The agents only win if you stay in the hallway. Pick a direction.',
    'Courage is not the absence of doubt. It is asking anyway.',
    'Whatever you choose, choose it like you mean it. The Matrix can tell the difference.',
  ],
};

/** The combined pool, in pool order: Play 0–9, Learn 10–19, Rest 20–29, Courage 30–39. */
export const ALL_LINES: string[] = POOL_ORDER.flatMap((pool) => POOLS[pool]);

export function lineAt(globalIndex: number): string {
  return ALL_LINES[globalIndex];
}

export function poolBase(pool: OraclePool): number {
  return POOL_ORDER.indexOf(pool) * 10;
}

// ---------------------------------------------------------------------------
// Starter questions — each maps to a fixed pool (design section 3, step 2).
// ---------------------------------------------------------------------------

export interface StarterQuestion {
  question: string;
  pool: OraclePool;
}

export const STARTER_QUESTIONS: StarterQuestion[] = [
  { question: 'Should I take the red pill?', pool: 'courage' },
  { question: 'Am I the One?', pool: 'courage' },
  { question: 'Will today be a good day?', pool: 'rest' },
  { question: 'What should I play right now?', pool: 'play' },
  { question: 'Should I learn about MTX?', pool: 'learn' },
  { question: 'What am I missing?', pool: 'rest' },
];

// ---------------------------------------------------------------------------
// Keyword → pool map. Checked in this order (design section 3, Answer engine).
// Returns null when nothing matches — the caller then picks a pool at random.
// ---------------------------------------------------------------------------

export interface KeywordRule {
  words: string[];
  pool: OraclePool;
}

export const KEYWORD_RULES: KeywordRule[] = [
  { words: ['play', 'game', 'bored', 'fun'], pool: 'play' },
  { words: ['mtx', 'token', 'learn', 'what is', 'how does'], pool: 'learn' },
  { words: ['should i', 'red pill', 'blue pill', 'decide', 'choose'], pool: 'courage' },
  { words: ['tired', 'sad', 'stuck', 'today', 'good day'], pool: 'rest' },
];

export function pickPool(question: string): OraclePool | null {
  const q = question.toLowerCase();
  for (const rule of KEYWORD_RULES) {
    for (const word of rule.words) {
      if (q.includes(word)) return rule.pool;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Line picking — never the same line twice in a row.
// `excludeGlobal` is the global index (0–39) of the last line shown, or null.
// If the chosen pool would be empty after exclusion, fall back to another pool.
// ---------------------------------------------------------------------------

export function pickLineIndex(
  pool: OraclePool,
  excludeGlobal: number | null,
  random: () => number = Math.random,
): number {
  const base = poolBase(pool);
  const candidates: number[] = [];
  for (let i = 0; i < 10; i++) {
    if (base + i !== excludeGlobal) candidates.push(base + i);
  }
  if (candidates.length === 0) {
    const others = POOL_ORDER.filter((p) => p !== pool);
    const fallback = others[Math.floor(random() * others.length)];
    return pickLineIndex(fallback, excludeGlobal, random);
  }
  return candidates[Math.floor(random() * candidates.length)];
}

// ---------------------------------------------------------------------------
// Cookie of the day — deterministic: line index = day-of-year mod 40.
// Same for every visitor on the same day; changes at midnight.
// ---------------------------------------------------------------------------

export function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date.getTime() - start.getTime()) / 86400000);
}

export function cookieIndex(date: Date): number {
  return dayOfYear(date) % 40;
}

export function cookieLine(date: Date): string {
  return ALL_LINES[cookieIndex(date)];
}

// ---------------------------------------------------------------------------
// Play-nudge rotation — the five games, rotating, never the same game
// twice in a row. Display names are the names visitors see on the site
// (MatrixGaming tabs): "Bullet Time" is Bullet Dodge, "Memory Protocol"
// is the Memory Game. Slugs are the real catalog slugs in src/data/games.ts.
// ---------------------------------------------------------------------------

export interface RotationGame {
  name: string;
  slug: string;
  reason: string;
}

export const ROTATION_GAMES: RotationGame[] = [
  { name: 'Cyber Snake', slug: 'cyber-snake', reason: 'Feed the snake, dodge your tail. Ten minutes, tops.' },
  { name: 'Code Breaker', slug: 'code-breaker', reason: 'The code is kinder than it looks. Crack it.' },
  { name: 'Bullet Time', slug: 'bullet-dodge', reason: 'Dodge first, ask questions later.' },
  { name: 'Memory Protocol', slug: 'memory-game', reason: 'Your memory is sharper than you think. Prove it.' },
  { name: "Neo's Training", slug: 'neos-training', reason: 'See how fast your reflexes really are.' },
];

export function nextGameIndex(
  lastIndex: number | null,
  random: () => number = Math.random,
): number {
  if (ROTATION_GAMES.length === 1) return 0;
  let next = Math.floor(random() * ROTATION_GAMES.length);
  while (next === lastIndex) {
    next = Math.floor(random() * ROTATION_GAMES.length);
  }
  return next;
}
