import { Client, type Room } from 'colyseus.js';
import type { BotLevel, GameView, SeenEvent, TableSettings } from '@rippers/rules';
import { getToken } from './auth.js';
import { SERVER_WS } from './config.js';

const client = new Client(SERVER_WS);
const authed = () => { client.auth.token = getToken(); return client; };

export interface SeatInfo { id: string; name: string; bot: boolean; level: string | null; connected: boolean; autopilot: boolean; host: boolean }
export interface TableInfo {
  roomId: string; matchId: string; status: 'waiting' | 'playing' | 'over'; hostId: string; settings: TableSettings; ladder: string | null;
  summary: string[]; skill: BotLevel; spectators: number; pace: number; answerMs: number; firstId: string; seats: SeatInfo[];
  you: number | null; spectator: boolean; view: GameView | null;
  /** The events since the last message, starting at number `from`. */
  from: number; events: SeenEvent[];
}
export interface ChatLine { at: number; id: string; name: string; text: string; spectator?: boolean; sys?: boolean }
export interface RoomListing { roomId: string; clients: number; metadata: any }

const KEY = 'rr-reconnect';
export const remember = (room: Room) => sessionStorage.setItem(KEY, room.reconnectionToken);
export const forget = () => sessionStorage.removeItem(KEY);

export const net = {
  joinLobby: () => authed().joinOrCreate('lobby'),
  /** Opens a waiting room. Nothing starts until the host presses Deal. */
  createTable: (settings: Partial<TableSettings>): Promise<Room> => authed().create('table', { settings, botLevel: 'none' }),
  joinTable: (roomId: string, spectate = false): Promise<Room> => authed().joinById(roomId, { spectate }),
  async resume(): Promise<Room | null> {
    const t = sessionStorage.getItem(KEY);
    if (!t) return null;
    try { return await authed().reconnect(t); } catch { forget(); return null; }
  },
};
