import type { Me } from './auth.js';
import { DEV } from './device.js';
import { DEFAULTS, saveSettings, type GameSettings, type Settings } from './launcher.js';

/** One color per seat, the same on everyone's screen. */
export const SEAT = ['#ff3d8b', '#3ec5ff', '#5be37d', '#ff9f1c', '#b48cff', '#ffe14d'];

export const app = {
  me: null as Me | null,
  settings: structuredClone(DEFAULTS) as Settings,
  /** The launcher could not be reached: changes last until the page closes. */
  offline: false,
};
export const tier = () => (app.settings.game.graphics === 'auto' ? DEV.tier : app.settings.game.graphics);

let timer = 0;
let pending: Partial<GameSettings> = {};
/** Change one of this game's settings right away, then save it to the launcher a moment later. */
export function setGame<K extends keyof GameSettings>(key: K, value: GameSettings[K]) {
  app.settings.game[key] = value;
  pending[key] = value;
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    const game = pending;
    pending = {};
    if (!app.offline) void saveSettings({ game }).catch(() => {});
  }, 600);
}
