import { describe, expect, it } from 'vitest';
import {
  COPIES, N_TYPES, TYPES, actor, apply, botAction, countOf, createGame, handSize, ladderFor, placeOf, sanitizeTable, seenBy, viewFor,
  type BotLevel, type Card, type GameState,
} from '../src/index.js';

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, bot: true, level: i % 3 }));
const game = (n: number, seed: number, end: 'official' | 'playout' = 'official', first: number | null = 0) => createGame({ players: seats(n), rules: { end }, seed, first });
const total = (s: GameState) => s.pile.length + s.players.reduce((a, p) => a + p.hand.length + p.sets.length * COPIES, 0);
/** A table with exact hands. Everything else goes in the pile, with `top` drawn first. */
function rig(hands: number[][], top: number[] = [], end: 'official' | 'playout' = 'official'): GameState {
  const s = game(Math.max(2, hands.length), 1, end);
  const all: Card[] = Array.from({ length: 52 }, (_, id) => ({ id, t: Math.floor(id / 4) }));
  const take = (t: number) => all.splice(all.findIndex(c => c.t === t), 1)[0];
  s.players.forEach((p, i) => { p.hand = hands[i].map(take); p.sets = []; });
  const first = top.map(take);
  s.pile = [...all, ...first.reverse()];
  s.known = s.players.map(() => ({}));
  s.events = []; s.turn = 0; s.phase = 'ask'; s.pending = null;
  return s;
}
const ask = (s: GameState, seat: number, target: number, t: number) => { expect(apply(s, seat, { type: 'ask', target, t }).ok).toBe(true); expect(apply(s, target, { type: 'answer' }).ok).toBe(true); };

describe('setup', () => {
  it('has 13 pictures with their own names', () => { expect(TYPES).toHaveLength(N_TYPES); expect(new Set(TYPES.map(t => t.name)).size).toBe(13); });
  it('deals 7 cards to 2 or 3 players and 5 to 4, 5 or 6', () => {
    for (let n = 2; n <= 6; n++) {
      const s = game(n, n);
      expect(handSize(n)).toBe(n <= 3 ? 7 : 5);
      const dealt = s.events.filter(e => e.k === 'deal');
      expect(dealt).toHaveLength(n * handSize(n));
      expect(new Set([...s.pile, ...s.players.flatMap(p => p.hand)].map(c => c.id)).size).toBe(52 - 4 * s.players.reduce((a, p) => a + p.sets.length, 0));
      expect(total(s)).toBe(52);
    }
    expect(() => game(1, 1)).toThrow(); expect(() => game(7, 1)).toThrow();
  });
  it('starts with the seat the host picked, or a random one', () => {
    expect(game(4, 5, 'official', 2).turn).toBe(2);
    expect(new Set(Array.from({ length: 40 }, (_, i) => game(4, i, 'official', null).turn)).size).toBe(4);
  });
  it('replays exactly from a seed', () => { expect(game(4, 99)).toMatchObject({ pile: game(4, 99).pile }); });
});

describe('asking', () => {
  it('hands over every match and goes again', () => {
    const s = rig([[0, 1], [0, 0, 2]]);
    ask(s, 0, 1, 0);
    expect(countOf(s.players[0].hand, 0)).toBe(3); expect(countOf(s.players[1].hand, 0)).toBe(0);
    expect(s.turn).toBe(0); expect(s.phase).toBe('ask'); expect(s.players[0].stats.taken).toBe(2);
  });
  it('go fish: draws one card and passes the turn', () => {
    const s = rig([[0, 1], [2, 3], [4, 5]], [6]);
    ask(s, 0, 1, 0);
    expect(s.players[0].hand).toHaveLength(3); expect(s.turn).toBe(1);
  });
  it('fishing up the card you asked for goes again', () => {
    const s = rig([[0, 1], [2, 3]], [0]);
    ask(s, 0, 1, 0);
    expect(s.turn).toBe(0); expect(s.players[0].stats.lucky).toBe(1);
  });
  it('fishing up some other card you hold does not', () => {
    const s = rig([[0, 1], [2, 3]], [1]);
    ask(s, 0, 1, 0);
    expect(s.turn).toBe(1);
  });
  it('lays four of a picture down and refills an empty hand with five', () => {
    const s = rig([[0, 0, 0], [0, 2]], [5, 6, 7, 8, 9]);
    ask(s, 0, 1, 0);
    expect(s.players[0].sets).toEqual([0]); expect(s.players[0].hand).toHaveLength(5); expect(s.turn).toBe(0);
  });
  it('refills the player who gave away their last card', () => {
    const s = rig([[0, 1], [0]], [5, 6, 7, 8, 9]);
    ask(s, 0, 1, 0);
    expect(s.players[1].hand).toHaveLength(5);
  });
  it('refuses illegal moves', () => {
    const s = rig([[0, 1], [2], [3]]);
    const no = (seat: number, a: any) => expect(apply(s, seat, a).ok).toBe(false);
    no(1, { type: 'ask', target: 0, t: 2 }); no(0, { type: 'ask', target: 0, t: 0 }); no(0, { type: 'ask', target: 1, t: 2 });
    no(0, { type: 'ask', target: 9, t: 0 }); no(0, { type: 'answer' }); no(0, null); no(0, { type: 'ask', target: 1, t: '0' });
    expect(apply(s, 0, { type: 'ask', target: 1, t: 0 }).ok).toBe(true);
    expect(actor(s)).toBe(1);
    no(0, { type: 'ask', target: 1, t: 0 }); no(2, { type: 'answer' });
  });
});

describe('ending', () => {
  it('official: over the moment the pile is empty, and ties share the win', () => {
    const s = rig([[0, 1], [2, 3]]);
    s.players[0].sets = [9]; s.players[1].sets = [10]; s.pile = s.pile.filter(c => c.t === 5).slice(0, 1);
    ask(s, 0, 1, 0);
    expect(s.phase).toBe('over'); expect(s.winners).toEqual([0, 1]);
    expect(placeOf(s, 0)).toBe(1); expect(placeOf(s, 1)).toBe(1); expect(s.endReason).toMatch(/share the win/);
  });
  it('playout: goes on without a pile until all 13 sets are down', () => {
    const s = rig([[0, 1], [2, 3]], [], 'playout');
    s.pile = [];
    ask(s, 0, 1, 0);
    expect(s.phase).toBe('ask'); expect(s.turn).toBe(1);
  });
});

describe('hidden cards', () => {
  it('never shows another hand, the pile order or the seed', () => {
    for (let n = 2; n <= 6; n++) for (let seed = 0; seed < 20; seed++) {
      const s = game(n, seed); let guard = 0;
      while (s.phase !== 'over' && guard++ < 2000) {
        for (const seat of guard % 7 ? [] : [null, ...s.players.keys()]) {
          const v = viewFor(s, seat), text = JSON.stringify(v);
          expect(text).not.toContain('seed'); expect(text).not.toContain('known'); expect(typeof v.pile).toBe('number');
          v.seats.forEach(x => expect(typeof x.cards).toBe('number'));
          expect(v.hand).toEqual(seat === null ? [] : s.players[seat].hand);
          if (v.pending && v.pending.target !== seat) expect('has' in v.pending).toBe(false);
        }
        const i = actor(s); apply(s, i, botAction(s, i, s.players[i].level as BotLevel)!);
      }
      for (const e of s.events) for (const seat of [null, ...s.players.keys()]) {
        const seen: any = seenBy(e, seat);
        const hidden = 'seat' in e && e.seat !== seat && (e.k === 'deal' || e.k === 'refill' || (e.k === 'draw' && !e.lucky));
        if (hidden && !(seen.card === null || seen.cards?.every((c: any) => c === null))) throw new Error(`${e.k} shows a card`);
      }
    }
  });
});

describe('full bot games', () => {
  for (const end of ['official', 'playout'] as const) it(`600 ${end} games finish with every card accounted for`, () => {
    for (let k = 0; k < 600; k++) {
      const n = 2 + (k % 5), s = game(n, k * 7 + 1, end, null); let guard = 0;
      while (s.phase !== 'over') {
        const i = actor(s), a = botAction(s, i, s.players[i].level as BotLevel);
        // Plain checks: expect() on every card of 1,200 games takes far too long.
        if (!a || !apply(s, i, a).ok) throw new Error(`game ${k}: a bot had no legal move`);
        if (total(s) !== 52) throw new Error(`game ${k}: lost a card`);
        for (const p of s.players) {
          for (let t = 0; t < 13; t++) if (countOf(p.hand, t) > 3) throw new Error(`game ${k}: a full set was left in a hand`);
          if (s.pile.length && !p.hand.length) throw new Error(`game ${k}: an empty hand was not refilled`);
        }
        if (++guard > 5000) throw new Error('game never ends');
      }
      const down = s.players.reduce((a, p) => a + p.sets.length, 0);
      if (end === 'playout') expect(down).toBe(13); else expect(s.pile.length === 0 || down === 13).toBe(true);
      expect(s.winners.length).toBeGreaterThan(0);
    }
  });
  it('Hard beats Easy most of the time', () => {
    let hard = 0, easy = 0;
    for (let k = 0; k < 400; k++) {
      const s = createGame({ players: seats(4).map((p, i) => ({ ...p, level: i % 2 ? 2 : 0 })), rules: { end: 'playout' }, seed: k, first: k % 4 });
      while (s.phase !== 'over') { const i = actor(s); apply(s, i, botAction(s, i, s.players[i].level as BotLevel)!); }
      s.winners.forEach(i => (i % 2 ? hard++ : easy++));
    }
    expect(hard).toBeGreaterThan(easy * 1.5);
  });
});

describe('table settings', () => {
  it('keeps ranked tables official and cleans up bad input', () => {
    expect(sanitizeTable({ ranked: true, end: 'playout', pace: 'fast', players: 99, name: '  ' })).toEqual({ name: 'Rainbow table', players: 6, ranked: true, end: 'official', pace: 'normal' });
    expect(ladderFor(sanitizeTable({ ranked: true }))).toBe('classic');
    expect(ladderFor(sanitizeTable({ ranked: false }))).toBeNull();
    expect(sanitizeTable({ players: Number.NaN, end: 'x' as any }).players).toBe(4);
  });
});
