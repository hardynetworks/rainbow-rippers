// On phones the game shows its own bar and menu, so the launcher puts its floating buttons away
// (Game-Launcher docs/LAUNCHER_SYNC.md, "phone-menu"). An older launcher never answers, and nothing changes.
import { DEV } from './device.js';
import { bridge } from './launcher-bridge.js';

const post = (m: object) => { if (bridge.inLauncher) parent.postMessage({ fgl: 1, ...m }, '*'); };
export const phoneMenu = {
  /** The launcher has put its own buttons away, so the game's menu must offer them. */
  on: false,
  /** Only at the table: the lobby keeps the launcher's buttons. */
  set(want: boolean) { if (DEV.kind === 'phone') post({ type: 'phone-menu', on: want }); },
  open(what: 'friends' | 'menu') { post({ type: 'open', what }); },
};
addEventListener('message', e => { if (bridge.inLauncher && e.source === parent && e.data?.fgl === 1 && e.data.type === 'phone-menu') phoneMenu.on = e.data.ok === true; });
