import { COPIES, N_TYPES, REFILL, TYPES, handSize } from './cards.js';
import { MAX_PLAYERS, MIN_PLAYERS, type LadderId, type Rules } from './settings.js';

export interface Card { id: number; t: number }
export interface PlayerInit { id: string; name: string; bot: boolean; level: number }
export interface Player extends PlayerInit {
  hand: Card[];
  /** Picture numbers of finished sets, in the order they went down. */
  sets: number[];
  stats: { asks: number; hits: number; taken: number; lucky: number; bestHaul: number };
}

/** Everything that happens, in order. The client plays these back one by one. Cards are hidden per seat in view.ts. */
export type GameEvent =
  | { k: 'deal'; seat: number; card: Card }
  | { k: 'ask'; seat: number; target: number; t: number }
  | { k: 'give'; seat: number; to: number; t: number; cards: Card[] }
  | { k: 'fish'; seat: number; target: number; t: number }
  | { k: 'draw'; seat: number; card: Card; lucky: boolean }
  | { k: 'set'; seat: number; t: number; cards: Card[] }
  | { k: 'refill'; seat: number; cards: Card[] }
  | { k: 'again'; seat: number }
  | { k: 'turn'; seat: number }
  | { k: 'over'; winners: number[]; best: number };

export interface GameState {
  rules: Rules;
  ladder: LadderId | null;
  seed: number;
  rng: number;
  players: Player[];
  pile: Card[];
  first: number;
  turn: number;
  /** Goes up with every ask, so the same player asking twice in a row is still a new turn. */
  turnNo: number;
  /** 'ask': the player on turn picks. 'answer': the asked player hands over or says go fish. */
  phase: 'ask' | 'answer' | 'over';
  pending: { seat: number; target: number; t: number } | null;
  winners: number[];
  endReason: string;
  events: GameEvent[];
  /**
   * What the whole table has seen, for the bots: how many of a picture a seat surely holds.
   * 0 = just said go fish or handed them all over. Missing = nobody knows.
   */
  known: Record<number, number>[];
  startedAt: number;
  endedAt: number | null;
}

export type Action = { type: 'ask'; target: number; t: number } | { type: 'answer' };
export type Result = { ok: true; events: GameEvent[] } | { ok: false; error: string };

/** mulberry32: small, seeded, and its whole state is one number. */
export function random(s: { rng: number }): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const countOf = (hand: Card[], t: number) => hand.reduce((n, c) => n + (c.t === t ? 1 : 0), 0);
export const typesIn = (hand: Card[]) => [...new Set(hand.map(c => c.t))];

export interface CreateOptions {
  players: PlayerInit[]; rules: Rules; ladder?: LadderId | null; seed?: number;
  /** Seat that starts (the youngest player). Left out: picked at random. */
  first?: number | null; now?: number;
}

export function createGame(o: CreateOptions): GameState {
  const n = o.players.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) throw new Error(`${MIN_PLAYERS} to ${MAX_PLAYERS} players`);
  const seed = o.seed ?? Math.floor(Math.random() * 2 ** 31);
  const s: GameState = {
    rules: { end: o.rules.end }, ladder: o.ladder ?? null, seed, rng: seed,
    players: o.players.map(p => ({ id: p.id, name: p.name, bot: p.bot, level: p.level, hand: [], sets: [], stats: { asks: 0, hits: 0, taken: 0, lucky: 0, bestHaul: 0 } })),
    pile: [], first: 0, turn: 0, turnNo: 0, phase: 'ask', pending: null, winners: [], endReason: '', events: [],
    known: o.players.map(() => ({})), startedAt: o.now ?? Date.now(), endedAt: null,
  };
  for (let t = 0; t < N_TYPES; t++) for (let k = 0; k < COPIES; k++) s.pile.push({ id: t * COPIES + k, t });
  for (let i = s.pile.length - 1; i > 0; i--) { const j = Math.floor(random(s) * (i + 1)); [s.pile[i], s.pile[j]] = [s.pile[j], s.pile[i]]; }
  s.first = s.turn = Number.isInteger(o.first) && o.first! >= 0 && o.first! < n ? o.first! : Math.floor(random(s) * n);
  for (let k = 0; k < handSize(n); k++) for (let i = 0; i < n; i++) {
    const seat = (s.first + i) % n, card = s.pile.pop()!;
    s.players[seat].hand.push(card);
    s.events.push({ k: 'deal', seat, card });
  }
  s.players.forEach((_, i) => { laySets(s, i); refill(s, i); });
  s.events.push({ k: 'turn', seat: s.turn });
  return s;
}

function laySets(s: GameState, seat: number) {
  const p = s.players[seat];
  for (const t of typesIn(p.hand)) if (countOf(p.hand, t) === COPIES) {
    const cards = p.hand.filter(c => c.t === t);
    p.hand = p.hand.filter(c => c.t !== t);
    p.sets.push(t);
    s.known.forEach(k => delete k[t]);
    s.events.push({ k: 'set', seat, t, cards });
  }
}

/** A hidden card came in, so a "surely none" about this seat is no longer sure. */
function forgetZeros(s: GameState, seat: number) {
  const k = s.known[seat];
  for (const t of Object.keys(k)) if (k[+t] === 0) delete k[+t];
}

/** Out of cards: draw five, or whatever is left. */
function refill(s: GameState, seat: number) {
  const p = s.players[seat];
  while (!p.hand.length && s.pile.length) {
    const cards: Card[] = [];
    while (cards.length < REFILL && s.pile.length) cards.push(s.pile.pop()!);
    p.hand.push(...cards);
    s.known[seat] = {};
    s.events.push({ k: 'refill', seat, cards });
    laySets(s, seat);
  }
}

const setsDown = (s: GameState) => s.players.reduce((n, p) => n + p.sets.length, 0);

function finish(s: GameState, now: number) {
  const best = Math.max(...s.players.map(p => p.sets.length));
  s.phase = 'over';
  s.pending = null;
  s.endedAt = now;
  s.winners = s.players.map((p, i) => (p.sets.length === best ? i : -1)).filter(i => i >= 0);
  const names = s.winners.map(i => s.players[i].name);
  s.endReason = `${setsDown(s) === N_TYPES ? 'All 13 sets are down' : 'The pile ran out'}. ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} share the win` : `${names[0]} wins`} with ${best} set${best === 1 ? '' : 's'}.`;
  s.events.push({ k: 'over', winners: s.winners, best });
}

/** The seat the game is waiting for, or -1 when it is over. */
export const actor = (s: GameState) => (s.phase === 'over' ? -1 : s.phase === 'answer' ? s.pending!.target : s.turn);

export function whyNot(s: GameState, seat: number, a: Action): string {
  if (s.phase === 'over') return 'The game is over';
  if (a?.type === 'answer') return s.phase === 'answer' && s.pending!.target === seat ? '' : 'Nobody is asking you';
  if (a?.type !== 'ask') return 'Unknown move';
  if (s.phase !== 'ask' || s.turn !== seat) return 'It is not your turn';
  const you = s.players[a.target];
  if (!you || a.target === seat) return 'Pick another player';
  if (!you.hand.length) return 'That player has no cards';
  if (!Number.isInteger(a.t) || !countOf(s.players[seat].hand, a.t)) return 'You can only ask for a picture you are holding';
  return '';
}

export function apply(s: GameState, seat: number, a: Action, now = Date.now()): Result {
  const error = whyNot(s, seat, a);
  if (error) return { ok: false, error };
  const from = s.events.length;
  if (a.type === 'ask') {
    s.turnNo++;
    s.players[seat].stats.asks++;
    s.known[seat][a.t] = Math.max(1, s.known[seat][a.t] ?? 0);
    s.pending = { seat, target: a.target, t: a.t };
    s.phase = 'answer';
    s.events.push({ k: 'ask', seat, target: a.target, t: a.t });
  } else resolve(s, now);
  return { ok: true, events: s.events.slice(from) };
}

/** The asked player answers. There is only one true answer, so nobody can bluff. */
function resolve(s: GameState, now: number) {
  const { seat, target, t } = s.pending!;
  const me = s.players[seat], you = s.players[target], got = you.hand.filter(c => c.t === t);
  let again = false;
  s.pending = null;
  s.phase = 'ask';
  if (got.length) {
    you.hand = you.hand.filter(c => c.t !== t);
    me.hand.push(...got);
    me.stats.hits++;
    me.stats.taken += got.length;
    me.stats.bestHaul = Math.max(me.stats.bestHaul, got.length);
    s.known[seat][t] = (s.known[seat][t] ?? 1) + got.length;
    s.known[target][t] = 0;
    again = true;
    s.events.push({ k: 'give', seat: target, to: seat, t, cards: got });
  } else {
    s.known[target][t] = 0;
    s.events.push({ k: 'fish', seat, target, t });
    const card = s.pile.pop();
    if (card) {
      const lucky = card.t === t;
      me.hand.push(card);
      forgetZeros(s, seat);
      if (lucky) { again = true; me.stats.lucky++; s.known[seat][t] = (s.known[seat][t] ?? 1) + 1; }
      s.events.push({ k: 'draw', seat, card, lucky });
    }
  }
  laySets(s, seat);
  // The official ending: the game stops the moment the pile is empty.
  if (s.rules.end === 'official' && !s.pile.length) return finish(s, now);
  refill(s, seat);
  refill(s, target);
  if (setsDown(s) === N_TYPES || (s.rules.end === 'official' && !s.pile.length)) return finish(s, now);
  if (again && me.hand.length) { s.events.push({ k: 'again', seat }); return; }
  const n = s.players.length;
  let i = seat;
  do i = (i + 1) % n; while (!s.players[i].hand.length && i !== seat);
  s.turn = i;
  s.events.push({ k: 'turn', seat: i });
}

/** 1 = most sets. Equal counts share a place. */
export const placeOf = (s: GameState, seat: number) => 1 + s.players.filter(p => p.sets.length > s.players[seat].sets.length).length;

/** About how long the table needs to show an event at normal speed. The server paces bots with it. */
export function eventMs(e: { k: GameEvent['k']; cards?: unknown[]; lucky?: boolean }): number {
  switch (e.k) {
    case 'deal': return 55;
    case 'ask': return 1800;
    case 'give': return 2300 + 130 * (e.cards?.length ?? 1);
    case 'fish': return 650;
    case 'draw': return e.lucky ? 2700 : 1900;
    case 'set': return 2700;
    case 'refill': return 500 + 130 * (e.cards?.length ?? 5);
    case 'again': return 300;
    case 'turn': return 250;
    case 'over': return 0;
  }
}

/** A line for the game log. Only says what the whole table saw. */
export function describe(e: { k: GameEvent['k']; seat?: number; target?: number; to?: number; t?: number; cards?: unknown[]; lucky?: boolean; winners?: number[]; best?: number }, name: (seat: number) => string, small: (seat: number) => string = name): string {
  switch (e.k) {
    case 'ask': return `${name(e.seat!)} asked ${small(e.target!)} for ${TYPES[e.t!].name}.`;
    case 'give': return `${name(e.seat!)} handed over ${e.cards!.length}.`;
    case 'draw': return e.lucky ? `${name(e.seat!)} fished up the right card!` : `${name(e.seat!)} went fishing.`;
    case 'set': return `${name(e.seat!)} finished the ${TYPES[e.t!].name}.`;
    case 'refill': return `${name(e.seat!)} ran out of cards and drew ${e.cards!.length}.`;
    case 'over': return `${e.winners!.map(name).join(' and ')} finished with the most sets: ${e.best}.`;
    default: return '';
  }
}
