/** 'official': over the moment the pile runs out. 'playout' (house rule): play on until all 13 sets are down. */
export type EndRule = 'official' | 'playout';
export type Pace = 'relaxed' | 'normal' | 'fast';
export type LadderId = 'classic';
export interface Rules { end: EndRule }
export interface TableSettings extends Rules { name: string; players: number; ranked: boolean; pace: Pace }

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const PACE: Record<Pace, number> = { relaxed: 1.35, normal: 1, fast: 0.6 };

export function sanitizeTable(raw: Partial<TableSettings>): TableSettings {
  const ranked = raw.ranked === true;
  const players = Math.round(Number(raw.players ?? 4));
  return {
    name: String(raw.name ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40) || 'Rainbow table',
    players: Number.isFinite(players) ? Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, players)) : 4,
    ranked,
    // Ranked tables always use the official ending at the normal speed.
    end: !ranked && raw.end === 'playout' ? 'playout' : 'official',
    pace: !ranked && (raw.pace === 'relaxed' || raw.pace === 'fast') ? raw.pace : 'normal',
  };
}
/** One ladder: the official rules between people. */
export const ladderFor = (s: TableSettings): LadderId | null => (s.ranked && s.end === 'official' ? 'classic' : null);

export function rulesSummary(s: Rules): string[] {
  return [
    '52 cards: 13 pictures, 4 of each.',
    '2 or 3 players get 7 cards. 4 to 6 players get 5.',
    'Ask one player for a picture you are holding.',
    'They hand over every match, and you go again.',
    'No match? Go fish. Draw one card, and go again only if it is the one you asked for.',
    'All four of a picture goes face up in front of you.',
    'Out of cards? Draw five.',
    s.end === 'official' ? 'The game ends when the pile runs out. Most sets wins.' : 'House rule: play until all 13 sets are down. Most sets wins.',
    'Tied for the most sets? You share the win.',
  ];
}
