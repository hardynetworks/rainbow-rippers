import { placeOf, type GameState, type LadderId, type Rules } from '@rippers/rules';

/** One finished match, as sent to the launcher. Schema documented in docs/launcher-sync.md. */
export interface MatchResult {
  schema: 1;
  matchId: string;
  game: string;
  ranked: boolean;
  ladder: LadderId | null;
  tableName: string;
  rules: Rules;
  startedAt: string;
  endedAt: string;
  endReason: string;
  rounds: number;
  seed: number;
  seats: SeatResult[];
}

export interface SeatResult {
  seat: number;
  /** Launcher player id, or null for a bot seat. */
  playerId: string | null;
  displayName: string;
  bot: boolean;
  botLevel: number | null;
  /** 1 = most sets. Equal counts share a place, so a tie means a shared win. */
  place: number;
  /** Finished sets. Higher is better. */
  finalCash: number;
  finalScore: number;
  timedOutTurns: number;
  /** The player left or dropped and auto-play finished the game for them. */
  leftEarly: boolean;
  /** What the launcher's manifest shows. Never rename a key. */
  stats: { won: number; sets: number; taken: number; lucky: number; bestHaul: number; asks: number; hits: number };
}

export interface SeatMeta { left: boolean; timedOut: number }

export function buildResult(opts: { matchId: string; game: string; tableName: string; state: GameState; seats: SeatMeta[] }): MatchResult {
  const { state: s } = opts;
  if (s.phase !== 'over') throw new Error('Game is not over');
  return {
    schema: 1, matchId: opts.matchId, game: opts.game, ranked: s.ladder !== null, ladder: s.ladder, tableName: opts.tableName, rules: s.rules,
    startedAt: new Date(s.startedAt).toISOString(), endedAt: new Date(s.endedAt ?? Date.now()).toISOString(),
    endReason: s.endReason, rounds: 1, seed: s.seed,
    seats: s.players.map((p, seat) => {
      const place = placeOf(s, seat), m = opts.seats[seat];
      return {
        seat, playerId: p.bot ? null : p.id, displayName: p.name, bot: p.bot, botLevel: p.bot ? p.level : null,
        place, finalCash: p.sets.length, finalScore: p.sets.length, timedOutTurns: m?.timedOut ?? 0, leftEarly: m?.left ?? false,
        stats: { won: place === 1 ? 1 : 0, sets: p.sets.length, taken: p.stats.taken, lucky: p.stats.lucky, bestHaul: p.stats.bestHaul, asks: p.stats.asks, hits: p.stats.hits },
      };
    }),
  };
}
