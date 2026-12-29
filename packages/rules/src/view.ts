import { countOf, describe, type Card, type GameEvent, type GameState } from './engine.js';
import type { LadderId, Rules } from './settings.js';

/** An event as one seat may see it. Hidden cards are null: no picture and no id. */
export type SeenEvent =
  | { k: 'deal'; seat: number; card: Card | null }
  | { k: 'draw'; seat: number; card: Card | null; lucky: boolean }
  | { k: 'refill'; seat: number; cards: (Card | null)[] }
  | Exclude<GameEvent, { k: 'deal' | 'draw' | 'refill' }>;

export interface SeatView {
  id: string; name: string; bot: boolean; level: number;
  /** How many cards they hold. Never which ones. */
  cards: number;
  sets: number[]; taken: number; lucky: number;
}
export interface GameView {
  you: number | null;
  rules: Rules; ladder: LadderId | null;
  phase: GameState['phase']; turn: number; turnNo: number; first: number;
  /** `has` is only there for the player being asked: how many they must hand over. */
  pending: { seat: number; target: number; t: number; has?: number } | null;
  pile: number;
  seats: SeatView[];
  hand: Card[];
  winners: number[]; endReason: string;
  log: string[];
  /** Number of events so far. */
  seq: number;
}

const LOG = 40;

/** seat null: a spectator, who sees no hand at all. The seed stays out: it would give the whole deck away. */
export function viewFor(s: GameState, seat: number | null): GameView {
  const p = s.pending;
  return {
    you: seat, rules: s.rules, ladder: s.ladder, phase: s.phase, turn: s.turn, turnNo: s.turnNo, first: s.first,
    pending: p && { ...p, ...(p.target === seat ? { has: countOf(s.players[seat].hand, p.t) } : {}) },
    pile: s.pile.length,
    seats: s.players.map(x => ({ id: x.id, name: x.name, bot: x.bot, level: x.level, cards: x.hand.length, sets: [...x.sets], taken: x.stats.taken, lucky: x.stats.lucky })),
    hand: seat === null ? [] : s.players[seat].hand.map(c => ({ ...c })),
    winners: s.winners, endReason: s.endReason,
    log: s.events.map(e => describe(e, i => s.players[i].name)).filter(Boolean).slice(-LOG),
    seq: s.events.length,
  };
}

export function seenBy(e: GameEvent, seat: number | null): SeenEvent {
  if (e.k === 'deal') return e.seat === seat ? e : { ...e, card: null };
  if (e.k === 'draw') return e.seat === seat || e.lucky ? e : { ...e, card: null };
  if (e.k === 'refill') return e.seat === seat ? e : { ...e, cards: e.cards.map(() => null) };
  return e;
}
