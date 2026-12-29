// The game's lobby: start a table, join or watch one, talk and chat while you wait.
import type { Room } from 'colyseus.js';
import { rulesSummary } from '@rippers/rules';
import { av } from './launcher-av.js';
import { bridge } from './launcher-bridge.js';
import { loadBoard, loadStats } from './launcher.js';
import { net, type ChatLine, type RoomListing } from './net.js';
import { rankTag } from './rank-badge.js';
import { sound, setVol } from './sound.js';
import { SEAT, app, setGame, tier } from './state.js';
import { applyVideo, enter, getScene, inTable, rulesHtml } from './table.js';
import { $, ask, esc, plural, toast } from './ui.js';
import { voice } from './voice.js';

let lobby: Room | null = null;
let rooms: RoomListing[] = [];
let chat: ChatLine[] = [];
let retry = 0;
let joining = false;

export async function connectLobby() {
  if (lobby) return;
  try { lobby = await net.joinLobby(); } catch {
    $('#lobbyState').textContent = 'The game server is not answering. Trying again.';
    setTimeout(connectLobby, Math.min(30000, 2000 * 2 ** retry++));
    return;
  }
  retry = 0;
  $('#lobbyState').textContent = '';
  lobby.onMessage('rooms', (rs: RoomListing[]) => { rooms = rs; renderTables(); });
  lobby.onMessage('+', ([id, r]: [string, RoomListing]) => { const i = rooms.findIndex(x => x.roomId === id); if (i >= 0) rooms[i] = r; else rooms.push(r); renderTables(); });
  lobby.onMessage('-', (id: string) => { rooms = rooms.filter(r => r.roomId !== id); renderTables(); });
  lobby.onMessage('chat', (l: ChatLine) => { chat.push(l); chat = chat.slice(-200); renderChat(); });
  lobby.onMessage('chatHistory', (ls: ChatLine[]) => { chat = ls; renderChat(); });
  lobby.onMessage('online', (ps: { id: string; name: string }[]) => { $('#online').textContent = ps.length > 1 ? `Here now: ${ps.map(p => p.name).join(', ')}` : ''; });
  lobby.onMessage('me', () => {});
  lobby.onLeave(() => { lobby = null; $('#lobbyState').textContent = 'Lost the connection to the lobby. Reconnecting.'; setTimeout(connectLobby, 2000); });
  // Opened from a friend's invite, a Watch button or a TV: go straight there.
  const join = bridge.takeJoin(), watch = bridge.takeWatch();
  if (join) void sit(() => net.joinTable(join));
  else if (watch) void sit(() => net.joinTable(watch, true));
}

/** One join at a time: a double tap must not sit you at two tables. */
async function sit(go: () => Promise<Room>, then?: (r: Room) => void) {
  if (joining) return;
  if (inTable()) {
    const ok = await ask('<h2>Leave your table?</h2><p class="mute">You are already at a table. This takes you to another one.</p><div class="row"><button class="b lime" data-v="go">Leave and go</button><button class="b" data-v="x">Stay</button></div>');
    if (ok !== 'go') return;
  }
  joining = true;
  try { const r = await go(); await enter(r); then?.(r); } catch (e: any) { toast(e?.message || 'Could not join that table'); }
  joining = false;
}

const create = (ranked: boolean, bots = 0) => sit(
  () => net.createTable({ name: `${app.me?.name ?? 'My'}'s table`, players: 6, ranked }),
  r => { for (let i = 0; i < bots; i++) r.send('addBot', { level: 1 }); },
);

function row(r: RoomListing) {
  const m = r.metadata, people = m.seated.filter((s: any) => !s.bot).length, live = m.status === 'playing', full = people >= m.players;
  const faces = m.seated.slice(0, 6).map((s: any, i: number) => `<span class="dot" style="background:${SEAT[i]}">${esc(s.name[0])}</span>`).join('');
  const info = live ? `Playing now, ${plural(m.sets, 'set')} down` : `${m.seated.length} of ${m.players} seats taken`;
  return `<div class="tb"><span class="stack">${faces}</span><div><b>${esc(m.name)}</b><small>${m.ranked ? 'Ranked' : 'Casual'}. ${info}</small></div>${live ? `<button class="b sm" data-watch="${r.roomId}">Watch</button>` : `<button class="b lime sm" data-join="${r.roomId}" ${full ? 'disabled' : ''}>${full ? 'Full' : 'Join'}</button>`}</div>`;
}
function renderTables() {
  const on = (s: string) => rooms.filter(r => r.metadata?.status === s);
  const list = [...on('waiting'), ...on('playing')];
  $('#tables').innerHTML = list.length ? list.map(row).join('') : '<p class="mute">No tables yet. Start one and it shows up here for everyone.</p>';
}
function renderChat() {
  const f = $('#lfeed');
  f.innerHTML = chat.length ? chat.map(m => (voice.blocked.has(m.id) ? '<i>Message from a blocked player hidden.</i>' : `<div><b>${esc(m.name)}</b> ${esc(m.text)}</div>`)).join('') : '<i>Nobody has said anything yet.</i>';
  f.scrollTop = 1e6;
}
function renderVoice() {
  const on = voice.key === 'lobby' && !!voice.room;
  $('#lvoice').innerHTML = on ? voice.people.map((p, i) => `<span class="who1 ${voice.isTalking(p.id, p.id === app.me?.id) ? 'talk' : ''}"><span class="dot" style="background:${SEAT[i % 6]}"><img src="${bridge.avatar(p.id, p.name)}" alt=""></span>${esc(p.name)}</span>`).join('') : '<span class="mute">Talk with anyone else in the lobby while you wait.</span>';
  $('#lvJoin').textContent = on ? 'Leave voice' : 'Join voice';
  $('#lvTalk').hidden = !on;
  $('#lvTalk').classList.toggle('pink', on && voice.micOn);
}

/* ------------------------------------------------------------------ pop-ups */

async function ranks() {
  void ask('<h2>Rankings</h2><div id="rk"><p class="mute">Loading.</p></div><button class="b lime" data-v="x">Close</button>');
  try {
    const [rows, st] = await Promise.all([loadBoard('classic'), loadStats()]), me = st.ladders.classic, box = $('#rk');
    if (!box) return;
    box.innerHTML = `<p>${me ? `You have won ${me.wins} of ${plural(me.games, 'ranked game')}.` : 'You have not played a ranked game yet.'} Casual record: ${plural(st.casual.wins, 'win')}, ${plural(st.casual.losses, 'loss', 'losses')}.</p>
      ${rows.length ? `<table><tr><th>Player</th><th class="n">Wins</th><th class="n">Losses</th></tr>${rows.slice(0, 20).map((r, i) => `<tr class="${r.playerId === app.me?.id ? 'me' : ''}"><td>${i + 1}. ${rankTag(r.playerId)}${esc(r.displayName)}</td><td class="n">${r.wins}</td><td class="n">${r.losses}</td></tr>`).join('')}</table>` : '<p class="mute">No ranked games yet. They need at least two people.</p>'}`;
  } catch { if ($('#rk')) $('#rk').innerHTML = '<p class="mute">The launcher did not answer. Try again in a moment.</p>'; }
}

export function gameSettings() {
  const g = app.settings.game;
  const pick = (id: string, label: string, opts: string[][], v: string) => `<label class="f">${label}<select id="${id}">${opts.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
  void ask(`<h2>Game settings</h2><div class="g2">${pick('gVid', 'Camera size at the table', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']], g.videoSize)}${pick('gGfx', 'Graphics', [['auto', `Automatic (${tier()})`], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], g.graphics)}</div>
    <label class="ck"><input type="checkbox" id="gSnd" ${g.sounds ? 'checked' : ''}>Game sounds</label>
    <label class="ck"><input type="checkbox" id="gLoud" ${g.aloud ? 'checked' : ''}>Read every ask out loud, for little kids</label>
    <h3>Audio and video</h3><div id="avSum"></div><p class="mute">Your microphone, camera, volumes and push-to-talk are set once in the launcher and used by every game.</p>
    <div class="row"><button class="b" data-av-set>Audio and video settings</button><button class="b lime" data-v="x">Done</button></div>`, box => {
    av.showSummary($('#avSum', box));
    box.addEventListener('change', e => {
      const t = e.target as HTMLInputElement;
      if (t.id === 'gVid') { setGame('videoSize', t.value as any); applyVideo(); }
      else if (t.id === 'gGfx') { setGame('graphics', t.value as any); getScene()?.setQuality(tier()); }
      else if (t.id === 'gSnd') { setGame('sounds', t.checked); applySound(); }
      else if (t.id === 'gLoud') setGame('aloud', t.checked);
    });
  });
}
/** Game sounds follow the launcher's game volume. */
export function applySound() { sound.on = app.settings.game.sounds; sound.vol = av.get().gameVolume / 100; setVol(); }

export function initLobby() {
  renderTables(); renderChat(); renderVoice();
  $('#lobby').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const d = b.dataset;
    if (d.join) void sit(() => net.joinTable(d.join!));
    else if (d.watch) void sit(() => net.joinTable(d.watch!, true));
    else if (d.new === 'bots') void create(false, 3);
    else if (d.new) void create(d.new === 'ranked');
    else if ('ranks' in d) void ranks();
    else if ('opts' in d) gameSettings();
    else if ('help' in d) void ask(rulesHtml(rulesSummary({ end: 'official' })));
  });
  $('#lsay').addEventListener('submit', e => { e.preventDefault(); const i = $<HTMLInputElement>('#lmsg'); if (i.value.trim()) lobby?.send('chat', { text: i.value }); i.value = ''; });
  $('#lvJoin').addEventListener('click', async () => {
    try {
      if (voice.key === 'lobby') await voice.leave();
      else if (inTable()) toast('You are at a table, so you are using the table voice.');
      else await voice.join('lobby', { mic: false });
    } catch (e: any) { toast(e?.message || 'Voice is not available'); }
    renderVoice();
  });
  // Lobby voice is always hold-to-talk, so nobody broadcasts the whole house by accident.
  const talk = (on: boolean) => { if (voice.key === 'lobby' && voice.micOn !== on) void voice.setMic(on); };
  $('#lvTalk').addEventListener('pointerdown', () => talk(true));
  (['pointerup', 'pointerleave', 'pointercancel'] as const).forEach(k => $('#lvTalk').addEventListener(k, () => talk(false)));
  $('#lvTalk').addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); talk(true); } });
  $('#lvTalk').addEventListener('keyup', () => talk(false));
  $('#lvTalk').addEventListener('blur', () => talk(false));
  voice.onChange(renderVoice);
  bridge.onChange(renderVoice);
  addEventListener('game-settings', gameSettings);
}
