import './style.css';
import { devLogin, readLaunchToken, type Me } from './auth.js';
import { initAv } from './av-buttons.js';
import { DEV_LOGIN } from './config.js';
import { DEV } from './device.js';
import { av } from './launcher-av.js';
import { bridge } from './launcher-bridge.js';
import { loadSettings } from './launcher.js';
import { applySound, connectLobby, initLobby } from './lobby.js';
import { phoneMenu } from './phone-menu.js';
import { app } from './state.js';
import { inTable, initTable, tryResume } from './table.js';
import { $, initModal } from './ui.js';

function route() {
  // The table has its own address so the phone's back button goes to the lobby, not out of the game.
  const table = location.hash === '#table' && inTable();
  if (!table && location.hash === '#table') history.replaceState(null, '', '#lobby');
  $('#lobby').hidden = table;
  $('#table').hidden = !table;
  $('#toTable').hidden = !inTable() || table;
  phoneMenu.set(table);
  if (!table) $('#play').classList.remove('open');
}

async function signIn(): Promise<Me> {
  const me = readLaunchToken();
  if (me) return me;
  const box = $('#login');
  box.hidden = false;
  if (!DEV_LOGIN) return new Promise(() => {}); // the box says to open the game from the launcher
  $('#devLogin').hidden = false;
  $('#loginMsg').textContent = 'This is a test build, so a name is enough.';
  return new Promise(ok => {
    $('#devLogin').addEventListener('submit', async e => {
      e.preventDefault();
      const n = $<HTMLInputElement>('#devName').value.trim();
      if (!n) return;
      try { const m = await devLogin(n); box.hidden = true; ok(m); } catch (err: any) { $('#loginMsg').textContent = err.message; }
    });
  });
}

async function boot() {
  document.body.classList.toggle('phone', DEV.kind === 'phone');
  document.body.classList.toggle('framed', bridge.inLauncher);
  initModal();
  addEventListener('auth-expired', () => { $('#login').hidden = false; $('#loginMsg').textContent = 'Your sign-in ran out. Open the game from the launcher again.'; });
  app.me = await signIn();
  try { app.settings = await loadSettings(); } catch { app.offline = true; }
  av.useAccount(app.settings.shared);
  av.onChange(applySound);
  applySound();
  initAv(); initTable(); initLobby();
  addEventListener('hashchange', route);
  route();
  if (await tryResume()) location.hash = 'table';
  void connectLobby();
  if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {});
}
void boot();
