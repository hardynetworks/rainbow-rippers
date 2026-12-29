import { countOf, random, typesIn, type Action, type GameState } from './engine.js';

export type BotLevel = 0 | 1 | 2;
export const BOT_LEVELS = ['Easy', 'Normal', 'Hard'] as const;

/**
 * A move for a bot (or for someone who left). Uses only its own hand and what the whole table has seen.
 * Easy asks at random, Normal often forgets, Hard remembers every ask.
 */
export function botAction(s: GameState, seat: number, level: BotLevel): Action | null {
  if (s.phase === 'over') return null;
  if (s.phase === 'answer') return s.pending!.target === seat ? { type: 'answer' } : null;
  if (s.turn !== seat) return null;
  const me = s.players[seat];
  let best: { v: number; target: number; t: number } | null = null;
  s.players.forEach((foe, target) => {
    if (target === seat || !foe.hand.length) return;
    for (const t of typesIn(me.hand)) {
      const k = s.known[target][t];
      let v = random(s) * (level === 2 ? 1 : 2) + (level ? countOf(me.hand, t) * 0.8 : 0) + foe.hand.length * 0.05;
      if (level && (level === 2 || random(s) < 0.55)) { if (k > 0) v += 10 + k; else if (k === 0) v -= 3; }
      if (!best || v > best.v) best = { v, target, t };
    }
  });
  const b = best as { target: number; t: number } | null;
  return b && { type: 'ask', target: b.target, t: b.t };
}
