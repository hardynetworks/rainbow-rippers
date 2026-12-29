// One table: the waiting room, then the 3D game. The server is the referee. It sends what this seat may see
// (the view) and what just happened (events). The events are acted out in order, and the view has the last word.
import type { Room } from 'colyseus.js';
import { describe, handSize, type Card, type GameView, type SeenEvent } from '@rippers/rules';
import { TYPES, artUri, paintCards } from './art.js';
import { renderAv, seatVoice, voiceError } from './av-buttons.js';
import { EMBLEM } from './emblem.js';
import { drawFace, isTalking, type Mood } from './faces.js';
import { av } from './launcher-av.js';
import { bridge } from './launcher-bridge.js';
import { turnAlerts } from './launcher-turn.js';
import { forget, net, remember, type ChatLine, type TableInfo } from './net.js';
import { phoneMenu } from './phone-menu.js';
import { rankDelta, rankPic, rankTag } from './rank-badge.js';
import { play } from './sound.js';
import { SEAT, app, tier } from './state.js';
import { $, $$, ICON, ask, closeModal, esc, plural, toast } from './ui.js';
import { voice } from './voice.js';

type Scene = ReturnType<(typeof import('./scene.js'))['createScene']>;
type PickPhase = 'type' | 'who' | 'answer' | 'busy' | 'over';

/** What the screen is showing right now. It trails the server by the animations still to play. */
interface Show {
  match: string; n: number; me: number;
  got: number; queue: SeenEvent[]; running: boolean;
  phase: PickPhase; type: number; asked: string;
  cur: number; pile: number; cards: number[]; sets: number[][];
  dealing: boolean; done: boolean; log: string[];
}

let room: Room | null = null;
let T: TableInfo | null = null;
let G: Show | null = null;
let scene: Scene | null = null;
let chat: ChatLine[] = [];
let ratings: any = null;
let resultsShown = '';
let tab: 'log' | 'chat' = 'log';
let unread = 0;
let stale = false;
let testSpeed = 1; // only the automated tests change this

export const inTable = () => !!room;
export const getScene = () => scene;
const V = () => T!.view!;
const name = (i: number) => (i === G?.me ? 'You' : T!.seats[i]?.name ?? '');
const small = (i: number) => (i === G?.me ? 'you' : name(i));
const color = (i: number) => SEAT[i % SEAT.length];
const dot = (i: number) => {
  const s = T!.seats[i];
  return s.bot ? `<span class="dot" style="background:${color(i)}">${esc(s.name[0])}</span>` : `<span class="dot" style="background:${color(i)}"><img src="${bridge.avatar(s.id, s.name)}" alt=""></span>`;
};
const pic = (t: number) => `<img src="${artUri(t)}" alt="">`;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ================================================================ joining and leaving */

export async function enter(r: Room) {
  if (room && room !== r) await leave(false);
  room = r; T = null; G = null; chat = []; ratings = null; resultsShown = ''; unread = 0;
  remember(r);
  r.onMessage('table', (t: TableInfo) => { if (room === r) onTable(t); });
  r.onMessage('chat', (l: ChatLine) => { chat.push(l); chat = chat.slice(-200); onChat(l); });
  r.onMessage('chatHistory', (ls: ChatLine[]) => { chat = ls; side(); roomChat(); });
  r.onMessage('error', (m: string) => { toast(m); if (G?.phase === 'busy') { G.asked = ''; idle(); } });
  r.onMessage('notice', (m: string) => toast(m));
  r.onMessage('ratings', (m: any) => { if (T && m.matchId === T.matchId) { ratings = m; if (resultsShown === T.matchId && !$('#modal').hidden && $('#modal .results')) void results(); } });
  r.onMessage('result', () => {});
  r.onMessage('pong', () => {});
  r.onLeave(code => {
    if (room !== r) return;
    // 4000 and up are deliberate closes. Anything else is a dropped connection: the seat waits, so try to get it back.
    const dropped = code !== 4001 && code !== 1000;
    close();
    if (code === 4001) toast('The host removed you from the table.');
    if (dropped) void reconnect(r.reconnectionToken, r.roomId); else location.hash = 'lobby';
  });
  location.hash = 'table';
}

async function reconnect(token: string, roomId: string) {
  sessionStorage.setItem('rr-reconnect', token);
  prompt('Lost the connection. Getting your seat back');
  for (let i = 0; i < 8; i++) {
    await new Promise(ok => setTimeout(ok, 800 + i * 1200));
    if (room) return;
    sessionStorage.setItem('rr-reconnect', token);
    // The saved seat first. If that is gone, sitting down again at the same table also finds it.
    const r = (await net.resume()) ?? (await net.joinTable(roomId).catch(() => null));
    if (r) return enter(r);
  }
  toast('Could not get back to the table. Join it again from the lobby.');
  location.hash = 'lobby';
}

/** Forget the table on this side. */
function close() {
  room = null; T = null; G = null;
  forget();
  bridge.setTable(null);
  turnAlerts.report(null);
  clearBubbles();
  void seatVoice(null);
}

export async function leave(goLobby = true) {
  const r = room;
  close();
  closeModal();
  if (goLobby) location.hash = 'lobby';
  if (r) await r.leave(true).catch(() => {});
}

export async function tryResume() {
  const r = await net.resume();
  if (r) await enter(r);
  return !!r;
}

/* ================================================================ messages from the server */

function onTable(t: TableInfo) {
  T = t;
  reportTable();
  void seatVoice(t.spectator || t.you === null ? null : `table:${t.roomId}`);
  if (t.status === 'waiting' || !t.view) {
    G = null; ratings = null;
    turnAlerts.report(null);
    clearBubbles();
    if ($('#modal .results')) closeModal();
    return showRoom();
  }
  $('#room').hidden = true; $('#room').innerHTML = '';
  $('#play').hidden = false;
  $('#play').classList.toggle('watching', t.spectator);
  reportTurn();
  const fresh = !G || G.match !== t.matchId;
  if (document.hidden && !(fresh && t.from === 0)) stale = true; // a sleeping tab plays no animations: catch up when it wakes
  if (fresh && t.from === 0 && t.events.length && t.status === 'playing') {
    G = newShow(t);
    G.queue.push(...t.events);
    G.got = t.view.seq;
    void begin(G);
  } else if (fresh || G!.got !== t.from || (stale && !document.hidden) || G!.queue.length + t.events.length > 45) void snapshot();
  else {
    G!.queue.push(...t.events);
    G!.got = t.view.seq;
    void pump(G!);
  }
  side();
  if (G && !G.running) idle();
}

function newShow(t: TableInfo): Show {
  const n = t.view!.seats.length;
  return { match: t.matchId, n, me: t.you ?? -1, got: 0, queue: [], running: false, phase: 'busy', type: -1, asked: '', cur: t.view!.first, pile: 52, cards: Array(n).fill(0), sets: Array.from({ length: n }, () => []), dealing: true, done: false, log: [] };
}

function reportTable() {
  const t = T;
  if (!t || t.spectator || t.you === null) return bridge.setTable(null);
  const people = t.seats.filter(s => !s.bot).length;
  bridge.setTable({ id: t.roomId, name: t.settings.name, status: t.status, host: !!t.seats[t.you]?.host, openSeats: Math.max(0, t.settings.players - people) });
}

function reportTurn() {
  const t = T!, v = t.view!;
  // Handing over cards is not a turn of its own, so only real turns chime.
  turnAlerts.report(t.status === 'playing' && v.phase === 'ask' ? { key: `${v.turnNo}:${v.turn}`, isMe: v.turn === t.you, name: v.seats[v.turn].name } : null);
}

document.addEventListener('visibilitychange', () => { if (!document.hidden && stale && G) void snapshot(); });

/* ================================================================ the 3D table */

let art: Promise<any> | null = null;
let making: Promise<Scene | null> | null = null;
/** The 3D code is loaded the first time someone sits down, so the lobby opens fast. */
export function ensureScene(): Promise<Scene | null> {
  return (making ??= (async () => {
    try {
      const [m, a] = await Promise.all([import('./scene.js'), (art ??= paintCards(EMBLEM))]);
      const s = m.createScene($('#stage'), a, hooks);
      s.setQuality(tier());
      scene = s;
      applyVideo();
      return s;
    } catch (e) {
      console.error(e);
      return null;
    }
  })());
}
export const applyVideo = () => scene?.setVideo({ s: 0.8, m: 1, l: 1.2 }[app.settings.game.videoSize] ?? 1);

const alive = (g: Show) => G === g && !!T;

async function begin(g: Show) {
  g.running = true;
  closeModal('replaced');
  clearBubbles();
  if (!scene) prompt('Setting up the table');
  status();
  const s = await ensureScene();
  if (!alive(g)) return;
  prompt('');
  if (!s) return void snapshot();
  s.setSpeed(T!.pace * testSpeed);
  s.build(g.n, g.me);
  views();
  g.running = false;
  await pump(g);
}

/** Put the server's picture on the table at once, with no animation. */
async function snapshot() {
  const t = T!, v = t.view!, g = newShow(t);
  stale = false;
  G = g;
  g.got = v.seq;
  g.dealing = false;
  g.running = true;
  g.cur = v.turn; g.pile = v.pile; g.cards = v.seats.map(s => s.cards); g.sets = v.seats.map(s => [...s.sets]); g.log = [...v.log]; g.done = v.phase === 'over';
  clearBubbles();
  if (!scene) prompt('Setting up the table');
  const s = await ensureScene();
  if (!alive(g)) return;
  if (T!.view!.seq !== v.seq && !g.queue.length) return void snapshot(); // moved on while loading
  prompt('');
  if (!s) $('#stage').classList.add('flat');
  if (s) { s.setSpeed(t.pace * testSpeed); s.snapshot(g.n, g.me, v); views(); }
  g.running = false;
  status();
  await pump(g);
}

/** Act out everything waiting, one event after the other. */
async function pump(g: Show) {
  if (g.running || !alive(g)) return;
  g.running = true;
  while (g.queue.length && alive(g)) {
    // Someone is far ahead of this screen: play faster until it has caught up.
    scene?.setSpeed(T!.pace * testSpeed * (g.queue.filter(e => e.k !== 'deal').length > 14 ? 0.45 : 1));
    if (g.queue[0].k === 'deal') {
      const n = g.queue.findIndex(e => e.k !== 'deal'), deals = g.queue.splice(0, n < 0 ? g.queue.length : n) as Extract<SeenEvent, { k: 'deal' }>[];
      await deal(g, deals);
    } else await act(g, g.queue.shift()!);
  }
  if (!alive(g)) return;
  g.running = false;
  const v = V();
  if (v.seq === g.got && scene && !same(g, v)) { console.warn('The table drifted from the server. Redrawing it.'); return void snapshot(); }
  status();
  idle();
}

/** The hands on the table must match the server exactly once everything has been shown. */
function same(g: Show, v: GameView) {
  const c = scene!.counts(), key = (a: number[]) => [...a].sort((x, y) => x - y).join();
  return v.seats.every((s, i) => s.cards === g.cards[i] && s.cards === c[i][0] && s.sets.join() === g.sets[i].join() && s.sets.length === c[i][1]) && v.pile === g.pile && (g.me < 0 || key(v.hand.map(x => x.t)) === key(scene!.handTypes()));
}

const sleep = (ms: number) => (scene ? scene.wait(ms) : Promise.resolve());

async function deal(g: Show, list: Extract<SeenEvent, { k: 'deal' }>[]) {
  g.dealing = true;
  status();
  await sleep(300);
  // count along with the flying cards
  list.forEach((d, i) => void sleep(i * 55).then(() => { if (alive(g)) { g.cards[d.seat]++; g.pile--; status(false); } }));
  await scene?.deal(list);
  if (!alive(g)) return;
  g.dealing = false;
  g.log.push(`${name(g.cur)} ${g.cur === g.me ? 'go' : 'goes'} first.`);
  bubble(g.cur, 'I go first!');
  status();
}

async function act(g: Show, e: SeenEvent) {
  const s = scene, type = 't' in e ? TYPES[e.t] : null;
  const line = describe(e, name, small);
  const log = (more = '') => { if (line) g.log.push(line + more); };
  switch (e.k) {
    case 'ask':
      bubble(e.seat, `${T!.seats[e.target].name}, do you have any ${type!.name}?`, '', 2300);
      say(`${T!.seats[e.target].name}, do you have any ${type!.name}?`, e.seat);
      log(); g.cur = e.seat; status();
      void s?.aimAt(e.target);
      await sleep(1250);
      break;
    case 'give': {
      const n = e.cards.length;
      bubble(e.seat, ['', 'Aww, take it!', 'Fine, take both!', 'All three?! Take them!'][n], 'hit');
      feel(e.seat, -1); feel(e.to, 1);
      await sleep(350);
      g.cards[e.seat] -= n;
      await s?.give(e.seat, e.to, e.cards);
      if (!alive(g)) return;
      g.cards[e.to] += n; log();
      break;
    }
    case 'fish':
      bubble(e.target, 'Go fish!', 'fish', 1500);
      say('Go fish!', e.target);
      await sleep(650);
      break;
    case 'draw':
      g.pile--;
      await s?.goFish(e.seat, e.card, e.lucky);
      if (!alive(g)) return;
      g.cards[e.seat]++;
      if (e.lucky) { flash('Lucky catch!'); feel(e.seat, 1); }
      log(!e.lucky && e.card ? ` It was ${TYPES[e.card.t].one}.` : '');
      break;
    case 'set':
      g.cards[e.seat] -= 4;
      flash(`${type!.name}!`, 1700); feel(e.seat, 1, 2600); log();
      await s?.laySet(e.seat, e.t, e.cards);
      if (!alive(g)) return;
      g.sets[e.seat].push(e.t);
      break;
    case 'refill':
      log(); g.pile -= e.cards.length;
      await s?.refill(e.seat, e.cards);
      if (!alive(g)) return;
      g.cards[e.seat] += e.cards.length;
      break;
    case 'again':
      if (e.seat === g.me) flash('Go again!', 900);
      await sleep(300);
      break;
    case 'turn':
      g.cur = e.seat; status();
      await sleep(250);
      break;
    case 'over': {
      g.done = true; log(); status(); prompt(''); play('win');
      const w = e.winners;
      flash(w.length > 1 ? "It's a tie!" : w[0] === g.me ? 'You win!' : `${name(w[0])} wins!`, 2800);
      w.forEach(i => feel(i, 1, 8000));
      s?.party(w);
      await sleep(3400);
      break;
    }
  }
  if (alive(g)) status();
}

/* ================================================================ my move */

/** Everything has been shown, so it is time for whoever the server is waiting for. */
function idle() {
  const g = G;
  if (!g || g.running || g.queue.length) return;
  const v = V(), key = `${v.turnNo}:${v.phase}`;
  if (g.asked === key) return;
  g.asked = key;
  g.type = -1;
  scene?.select(-1);
  if (v.phase === 'over') { g.phase = 'over'; g.done = true; prompt(''); if (resultsShown !== g.match) void results(); return; }
  if (g.me < 0) { g.phase = 'busy'; prompt(''); return; }
  if (v.phase === 'answer') {
    g.phase = 'busy';
    if (v.pending!.target !== g.me) return prompt('');
    const p = v.pending!, n = p.has ?? 0;
    g.phase = 'answer';
    prompt(`${pic(p.t)}<span>${esc(name(p.seat))} ${p.seat === g.me ? 'want' : 'wants'} ${TYPES[p.t].name}.</span><button class="b ${n ? 'pink' : 'lime'}" data-answer>${n ? `Hand over ${n}` : 'Go fish!'}</button>`, 'ans');
    return;
  }
  if (v.turn !== g.me) { g.phase = 'busy'; return prompt(''); }
  g.phase = 'type';
  if (!bridge.inLauncher) play('turn'); // inside the launcher, the player's own turn alert plays instead
  askPrompt();
}
const askPrompt = () => prompt('<span>Your turn. Tap a card in your hand to ask for it.</span>', 'go');

function pickType(t: number) {
  const g = G;
  if (!g || (g.phase !== 'type' && g.phase !== 'who') || !V().hand.some((c: Card) => c.t === t)) return;
  play('tap');
  g.type = g.type === t ? -1 : t;
  g.phase = g.type < 0 ? 'type' : 'who';
  scene?.select(g.type);
  side();
  if (g.type < 0) return askPrompt();
  prompt(`${pic(t)}<span class="q">Ask who for ${TYPES[t].name}?</span>${V().seats.map((s, i) => (i !== g.me && s.cards ? `<button class="b who" data-ask="${i}">${dot(i)}${esc(s.name)} <small>${s.cards}</small></button>` : '')).join('')}`, 'go pick');
}
function pickSeat(i: number) {
  const g = G;
  if (!g || i === g.me) return;
  if (g.phase === 'type') return toast('Tap one of your own cards first.');
  if (g.phase !== 'who') return;
  if (!V().seats[i].cards) return toast(`${name(i)} has no cards right now.`);
  g.phase = 'busy';
  scene?.select(-1);
  prompt('');
  room?.send('act', { type: 'ask', target: i, t: g.type });
}
function answer() {
  if (G?.phase !== 'answer') return;
  G.phase = 'busy';
  prompt('');
  room?.send('act', { type: 'answer' });
}

/* ================================================================ on-screen bits */

function prompt(html: string, cls = '') { const p = $('#prompt'); p.className = cls; p.innerHTML = html; }

function status(panel = true) {
  const g = G;
  if (!g || !T) return;
  const mine = g.cur === g.me && !g.done && !g.dealing, p = $('#pTurn');
  p.textContent = g.done ? 'Game over' : g.dealing ? 'Dealing' : mine ? 'Your turn' : `${name(g.cur)}'s turn`;
  p.className = 'pill' + (mine ? ' go' : '');
  $('#pPile').textContent = g.pile ? `${plural(g.pile, 'card')} in the pond` : 'The pond is empty';
  if (panel) side();
}
let flashT = 0;
function flash(t: string, ms = 1000) { const f = $('#flash'); f.textContent = t; f.classList.add('on'); clearTimeout(flashT); flashT = window.setTimeout(() => f.classList.remove('on'), ms); }

const moods = new Map<number, { v: Mood; end: number }>();
const feel = (i: number, v: Mood, ms = 1800) => moods.set(i, { v, end: performance.now() + ms });
const bubbles = new Map<number, { el: HTMLElement; end: number }>();
const talking = { seat: -1, until: 0 };
function clearBubbles() { bubbles.forEach(b => b.el.remove()); bubbles.clear(); moods.clear(); }
function bubble(seat: number, text: string, cls = '', ms = 1700) {
  if (!T || seat < 0) return;
  bubbles.get(seat)?.el.remove();
  const el = document.createElement('div');
  el.className = cls; el.textContent = text; el.style.opacity = '0';
  $('#bubbles').append(el);
  bubbles.set(seat, { el, end: performance.now() + ms * T.pace });
  talking.seat = seat; talking.until = performance.now() + Math.min(1100, ms);
}
/** Read the ask out loud, for kids who can't read yet (Game settings). */
function say(text: string, seat: number) {
  if (!app.settings.game.aloud || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.pitch = 0.9 + (seat % 4) * 0.2; u.rate = 1.05; u.volume = av.get().gameVolume / 100;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

const roundRect = (x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const hooks = {
  sound: play,
  showVideo: () => !!T && !!G,
  drawSeat(x: CanvasRenderingContext2D, i: number, w: number, h: number, t: number) {
    const g = G, s = T?.seats[i];
    x.clearRect(0, 0, w, h);
    if (!g || !s) return;
    const now = performance.now(), self = i === g.me, cur = g.cur === i && !g.done && !g.dealing, col = color(i);
    const pickable = g.phase === 'who' && !self && V().seats[i].cards > 0;
    const talk = s.bot ? talking.seat === i && now < talking.until : isTalking(s);
    const m = moods.get(i);
    x.save();
    roundRect(x, 6, 6, w - 12, h - 12, 40); x.clip();
    x.fillStyle = '#120c22'; x.fillRect(0, 0, w, h);
    drawFace(x, s, col, 0, 0, w, h - 78, t, talk, m && m.end > now ? m.v : 0);
    x.fillStyle = 'rgba(18,12,34,.96)'; x.fillRect(0, h - 84, w, 84);
    x.textBaseline = 'middle'; x.textAlign = 'right'; x.font = '700 32px Outfit, sans-serif';
    const quiet = voice.mutedByMe.has(s.id), here = self ? !!voice.room : voice.people.some(p => p.id === s.id);
    const note = s.bot ? `${s.level} bot` : s.autopilot ? 'auto-play' : quiet ? 'muted' : !here ? 'no voice' : self ? (voice.micOn ? 'mic on' : 'mic off') : talk ? 'talking' : '';
    x.fillStyle = s.bot ? '#b5a8d0' : note === 'mic on' || note === 'talking' ? '#7dffb0' : '#ff7d9d';
    x.fillText(note, w - 30, h - 46);
    const room = w - 60 - x.measureText(note).width - 16, badge = s.bot ? null : rankPic(s.id);
    if (badge) x.drawImage(badge, 22, h - 74, 56, 56);
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = '700 46px Outfit, sans-serif';
    let label = self ? 'You' : s.name;
    while (label.length > 2 && x.measureText(label).width > room - (badge ? 54 : 0)) label = label.slice(0, -2).trimEnd() + '…';
    x.fillText(label, badge ? 84 : 30, h - 46);
    x.restore();
    if (self && g.sets[i].length) {
      x.fillStyle = '#c6ff3d'; roundRect(x, w - 190, 26, 162, 60, 30); x.fill();
      x.fillStyle = '#1b1230'; x.font = '800 36px Outfit, sans-serif'; x.textAlign = 'center'; x.fillText(plural(g.sets[i].length, 'set'), w - 109, 58);
    }
    x.lineWidth = talk ? 18 : pickable ? 12 + (reduced() ? 6 : 5 + Math.sin(now / 160) * 5) : cur ? 16 : 8;
    x.strokeStyle = talk ? '#3ddc84' : pickable || cur ? '#c6ff3d' : col;
    roundRect(x, 10, 10, w - 20, h - 20, 36); x.stroke();
  },
  plate(i: number) {
    const g = G;
    if (!g) return { key: '', cur: false, text: '' };
    const cur = g.cur === i && !g.done && !g.dealing, text = `${plural(g.cards[i], 'card')}  ·  ${plural(g.sets[i].length, 'set')}`;
    return { key: text + cur, cur, text };
  },
  drawPlate(x: CanvasRenderingContext2D, k: { cur: boolean; text: string }, w: number, h: number) {
    x.clearRect(0, 0, w, h);
    if (!k.text) return;
    x.fillStyle = k.cur ? '#c6ff3d' : '#ffffff'; roundRect(x, 4, 4, w - 8, h - 8, 40); x.fill();
    x.fillStyle = '#1b1230'; x.font = '700 42px Outfit, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k.text, w / 2, h / 2 + 2);
  },
  click(h: any) { if ('type' in h) pickType(h.type); else if ('seat' in h) { if (G?.phase === 'type' || G?.phase === 'who') pickSeat(h.seat); else void playerMenu(h.seat); } },
  frame(at: (i: number) => [number, number, number]) {
    const now = performance.now(), W = $('#stage').clientWidth;
    for (const [i, b] of bubbles) {
      if (now > b.end || !G || i >= G.n) { b.el.remove(); bubbles.delete(i); continue; }
      const [x, y0, y1] = at(i), w = b.el.offsetWidth, h = b.el.offsetHeight, under = y0 - h - 10 < 60;
      b.el.classList.toggle('dn', under);
      b.el.style.opacity = '1';
      b.el.style.transform = `translate(${Math.max(8, Math.min(W - w - 8, x - w / 2))}px,${under ? y1 + 10 : y0 - h - 10}px)`;
    }
  },
};

const VIEWS = [['seat', 'My seat'], ['top', 'Top down'], ['table', 'Whole table']];
let view = 'seat';
function views() {
  view = 'seat';
  drawViews();
}
function drawViews() {
  $('#views').innerHTML = VIEWS.map(([k, l]) => `<button data-c="${k}" class="${k === view ? 'on' : ''}">${k === 'seat' && G && G.me < 0 ? 'Front seat' : l}</button>`).join('') + `<button class="cyc" data-next aria-label="Change the view: ${VIEWS.find(v => v[0] === view)![1]}">${ICON.cam}</button>`;
}

/* ================================================================ side panel */

function side() {
  const g = G, t = T;
  if (!g || !t?.view || $('#play').hidden) return;
  const v = t.view, el = $('#side'), old = $('#tmsg') as HTMLInputElement | null, text = old?.value ?? '', typing = !!old && document.activeElement === old, top = el.scrollTop;
  const owner = new Map<number, number>();
  g.sets.forEach((ts, i) => ts.forEach(x => owner.set(x, i)));
  const settled = !g.running && !g.queue.length, hand = g.me >= 0 && settled ? [...new Set(v.hand.map(c => c.t))].sort((a, b) => a - b) : [];
  const can = g.phase === 'type' || g.phase === 'who';
  el.innerHTML = `<div class="row closeS"><button class="b sm" data-close>Close panel</button></div>
  ${t.spectator ? `<section><h3>Watching ${esc(t.settings.name)}</h3><p class="mute">You see the table and the chat, but nobody's cards, voice or camera.</p></section>`
    : `<section><h3>Voice and video ${voiceError() ? `<span class="mute">${esc(voiceError())}</span>` : ''}</h3><div class="row"><button class="av" data-av-mic></button><button class="av" data-av-cam></button><button class="b sm" data-av-set>Settings</button></div></section>`}
  <section><h3>Players</h3>${v.seats.map((s, i) => { const x = t.seats[i]; return `<div class="pr ${g.cur === i && !g.done && !g.dealing ? 'cur' : ''}">${dot(i)}<span class="nm">${rankTag(s.bot ? null : s.id)}${esc(i === g.me ? 'You' : s.name)}${x?.autopilot ? ' <small>auto-play</small>' : x && !x.connected ? ' <small>reconnecting</small>' : voice.mutedByMe.has(s.id) ? ' <small>muted</small>' : ''}</span><em>${plural(g.cards[i], 'card')}</em><strong title="Sets">${g.sets[i].length}</strong>${i === g.me || s.bot || t.spectator ? '<i class="gap"></i>' : `<button data-pm="${i}" aria-label="Options for ${esc(s.name)}">${ICON.more}</button>`}</div>`; }).join('')}</section>
  ${hand.length ? `<section class="hand"><h3>Your hand</h3><div class="track">${hand.map(x => `<button data-type="${x}" class="on ${g.type === x ? 'sel' : ''}" style="background:${(TYPES[x] as any).bg}" ${can ? '' : 'disabled'} aria-label="Ask for ${TYPES[x].name}. You hold ${v.hand.filter(c => c.t === x).length}" title="${TYPES[x].name}">${pic(x)}<b>${v.hand.filter(c => c.t === x).length}</b></button>`).join('')}</div></section>` : ''}
  <section><h3>Sets on the table <span class="mute">${owner.size} of 13</span></h3><div class="track">${TYPES.map((x, i) => `<div class="${owner.has(i) ? 'on' : ''}" style="background:${(x as any).bg};${owner.has(i) ? `border-color:${color(owner.get(i)!)}` : ''}" title="${x.name}${owner.has(i) ? ', ' + esc(name(owner.get(i)!)) : ''}">${pic(i)}</div>`).join('')}</div></section>
  <section><div class="tabs"><button data-tab="log" class="${tab === 'log' ? 'on' : ''}">Game log</button><button data-tab="chat" class="${tab === 'chat' ? 'on' : ''}">Table chat${unread && tab !== 'chat' ? ` <b class="un">${unread}</b>` : ''}</button></div>
  <div class="feed" tabindex="0" aria-label="${tab === 'log' ? 'Game log' : 'Table chat'}">${tab === 'log' ? g.log.slice(-60).map(l => `<div>${esc(l)}</div>`).join('') : chatHtml()}</div>
  ${tab === 'chat' ? `<form class="say"><input id="tmsg" maxlength="200" placeholder="Message the table" aria-label="Message the table"><button class="b">Send</button></form><div class="emo">${EMOTES.map(x => `<button data-emo="${x}">${x}</button>`).join('')}</div>` : ''}</section>
  <section class="row"><button class="b sm" data-rules>Table rules</button>${t.status === 'over' && t.seats[t.you ?? -1]?.host ? '<button class="b sm lime" data-again>Play again</button>' : ''}<button class="b sm" data-leave>${t.spectator ? 'Stop watching' : 'Leave table'}</button></section>`;
  renderAv();
  const f = $('.feed', el);
  f.scrollTop = 1e6;
  el.scrollTop = top;
  const inp = $<HTMLInputElement>('#tmsg');
  if (inp) { inp.value = text; if (typing) inp.focus({ preventScroll: true }); }
}
const EMOTES = ['Good one!', 'Pee-yew!', 'Not fair!', 'Good game'];

const chatHtml = () => chat.map(m => (m.sys ? `<i>${esc(m.text)}</i>` : voice.blocked.has(m.id) ? '<i>Message from a blocked player hidden.</i>' : `<div><b style="color:${chatColor(m)}">${esc(m.name)}</b>${m.spectator ? ' <small>watching</small>' : ''} ${esc(m.text)}</div>`)).join('');
const chatColor = (m: ChatLine) => { const i = T?.seats.findIndex(s => s.id === m.id) ?? -1; return i < 0 ? '#b5a8d0' : color(i); };

function onChat(l: ChatLine) {
  if (!l.sys && !voice.blocked.has(l.id)) {
    const i = T?.seats.findIndex(s => s.id === l.id) ?? -1;
    if (G && i >= 0) bubble(i, l.text.length > 70 ? l.text.slice(0, 68) + '…' : l.text, '', 2600);
    if (tab !== 'chat' && l.id !== app.me?.id) unread++;
  }
  side();
  roomChat();
}

/* ================================================================ waiting room */

const LEVELS = ['Easy', 'Normal', 'Hard'];
const seg = (key: string, value: string | number, opts: [string | number, string][], locked: boolean) =>
  `<div class="seg" data-seg="${key}">${opts.map(([v, l]) => `<button data-v2="${v}" class="${String(v) === String(value) ? 'on' : ''}" aria-pressed="${String(v) === String(value)}" ${locked ? 'disabled' : ''}>${l}</button>`).join('')}</div>`;

function showRoom() {
  const t = T!, el = $('#room'), n = t.seats.length, people = t.seats.filter(s => !s.bot).length, me = t.seats[t.you ?? -1], host = !!me?.host, ranked = t.settings.ranked;
  $('#play').hidden = true;
  el.hidden = false;
  void ensureScene(); // warm up the 3D table while people sit down
  const can = ranked ? people >= 2 : n >= 2, locked = !host || ranked, open = t.settings.players - n;
  const old = $<HTMLInputElement>('#rmsg'), text = old?.value ?? '', typing = !!old && document.activeElement === old, top = scrollY;
  const note = t.spectator ? 'You will watch once the host deals.' : !host ? 'Waiting for the host to deal.' : ranked ? (can ? 'Everyone in? Deal the cards.' : 'A ranked game needs at least 2 people. Invite someone, or share the table from the lobby.') : can ? 'Everyone in? Deal the cards.' : 'Add a bot or wait for someone to join.';
  el.innerHTML = `<div class="wrap"><div class="ghead"><div><h1>${esc(t.settings.name)}</h1><p class="mute">${ranked ? 'Ranked table: people only, official rules' : 'Casual table'}. ${n} of ${t.settings.players} seats taken, ${handSize(Math.max(2, n))} cards each.</p></div>
    <div class="row"><button class="b" data-leave>${t.spectator ? 'Stop watching' : 'Leave'}</button>${host ? `<button class="b lime big" data-deal ${can ? '' : 'disabled'}>Deal the cards</button>` : ''}</div></div>
  <div class="split"><section class="panel"><div class="seats">${t.seats.map((s, i) => `<div class="seat" style="border-color:${color(i)}"><canvas data-face="${i}" width="320" height="240"></canvas>
      <footer><span class="nm">${rankTag(s.bot ? null : s.id)}${esc(s.id === app.me?.id ? 'You' : s.name)}</span><span class="tagx ${s.host ? 'l' : ''}">${s.host ? 'Host' : s.bot ? s.level : 'Ready'}</span></footer>
      ${t.firstId === s.id ? '<span class="tagx first">Goes first</span>' : ''}
      ${host && s.bot ? `<button class="x" data-drop="${i}" aria-label="Remove ${esc(s.name)}">×</button>` : !s.bot && s.id !== app.me?.id && !t.spectator ? `<button class="x" data-pm="${i}" aria-label="Options for ${esc(s.name)}">⋯</button>` : ''}</div>`).join('')}
    ${Array.from({ length: Math.max(0, open) }, (_, i) => `<div class="seat open"><span class="mute">Open seat</span>${host && !ranked && !i ? '<button class="b sm" data-add>Add a bot</button>' : ''}</div>`).join('')}</div>
    <div class="invites">${bridge.invitedHtml(t.roomId, t.seats.map(s => s.id))}</div>
    <div class="row">${t.spectator ? '' : bridge.inviteButtonHtml('Invite friends', 'b')}${t.spectator ? '' : '<button class="av" data-av-mic></button><button class="av" data-av-cam></button><button class="b sm" data-av-set>Audio and video</button>'}</div>
    <p class="mute" role="status">${note}</p></section>
  <section class="panel"><h2>Table rules</h2>
    ${ranked ? '' : `<div class="f">Who goes first?<div class="seg">${t.seats.map((s, i) => `<button data-first="${i}" class="${t.firstId === s.id ? 'on' : ''}" aria-pressed="${t.firstId === s.id}" ${host ? '' : 'disabled'}>${esc(s.id === app.me?.id ? 'You' : s.name)}</button>`).join('')}</div><small class="mute">The real rule is youngest first, so tap the youngest. Nobody picked means a random start.</small></div>
    <div class="f">When does the game end?${seg('end', t.settings.end, [['official', 'Pile runs out (official)'], ['playout', 'All 13 sets are down']], locked)}</div>
    <div class="f">How sharp are the bots?${seg('skill', t.skill, LEVELS.map((l, i) => [i, l] as [number, string]), locked)}</div>
    <div class="f">Speed${seg('pace', t.settings.pace, [['relaxed', 'Relaxed'], ['normal', 'Normal'], ['fast', 'Fast']], locked)}</div>`}
    <ul class="rules">${t.summary.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section></div>
  <section class="panel"><h2>Table chat</h2><div class="feed" id="rfeed" tabindex="0" aria-label="Table chat" aria-live="polite"></div><form class="say"><input id="rmsg" maxlength="200" placeholder="Message the table" aria-label="Message the table"><button class="b">Send</button></form></section></div>`;
  renderAv(); roomChat(); paintRoom();
  const inp = $<HTMLInputElement>('#rmsg');
  inp.value = text;
  if (typing) inp.focus({ preventScroll: true });
  scrollTo(0, top);
}
function roomChat() { const f = $('#rfeed'); if (f && !$('#room').hidden) { f.innerHTML = chatHtml(); f.scrollTop = 1e6; } }

function paintRoom() {
  if (!T || $('#room').hidden) return;
  $$<HTMLCanvasElement>('[data-face]', $('#room')).forEach(c => {
    const i = +c.dataset.face!, s = T!.seats[i];
    if (!s) return;
    drawFace(c.getContext('2d')!, s, color(i), 0, 0, 320, 190, performance.now() / 1000, false, 0);
    c.parentElement!.classList.toggle('talk', isTalking(s));
  });
}

/* ================================================================ results */

async function results() {
  const t = T!, v = t.view!, g = G!;
  resultsShown = g.match;
  const order = v.seats.map((s, i) => ({ s, i, place: 1 + v.seats.filter(x => x.sets.length > s.sets.length).length })).sort((a, b) => a.place - b.place);
  const w = v.winners, host = !!t.seats[t.you ?? -1]?.host;
  const title = w.length > 1 ? (w.includes(g.me) ? 'You share the win!' : 'Shared win') : w[0] === g.me ? 'You win!' : `${esc(v.seats[w[0]].name)} wins!`;
  const change = (id: string) => { const d = rankDelta(ratings?.ratings?.find((r: any) => String(r.playerId) === id)); return d === null ? '' : `<em class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '+' : ''}${d} rank</em>`; };
  const pick = await ask(`<h2 class="results">${title}</h2>${order.map(({ s, i, place }) => `<div class="res ${w.includes(i) ? 'w' : ''}"><b>${place}</b>${dot(i)}<span>${esc(i === g.me ? 'You' : s.name)}<small>${plural(s.taken, 'card')} taken, ${plural(s.lucky, 'lucky catch', 'lucky catches')}</small></span>${s.bot ? '' : change(s.id)}<b>${s.sets.length}</b></div>`).join('')}
    <p class="mute">${esc(v.endReason)} ${t.settings.ranked ? (ratings ? 'The launcher updated your ranks.' : 'Sending the result to the launcher.') : 'Casual game: wins count, ranks do not change.'}</p>
    <div class="row">${host ? '<button class="b lime" data-v="again">Play again</button>' : ''}<button class="b" data-v="stay">Look at the table</button><button class="b" data-v="lobby">Back to lobby</button></div>${!host && !t.spectator ? '<p class="mute">The host can start another game at this table.</p>' : ''}`);
  if (pick === 'again') room?.send('rematch');
  else if (pick === 'lobby') void leave();
}

/* ================================================================ menus */

async function playerMenu(i: number) {
  const t = T, s = t?.seats[i];
  if (!t || !s || s.bot || t.spectator || s.id === app.me?.id) return;
  const host = t.seats[t.you ?? -1]?.host, waiting = t.status === 'waiting';
  const pick = await ask(`<h2>${esc(s.name)}</h2><div class="stackb"><button class="b" data-v="mute">${voice.mutedByMe.has(s.id) ? 'Unmute' : 'Mute'} for me</button><button class="b" data-v="block">${voice.blocked.has(s.id) ? 'Unblock' : 'Block'}</button><button class="b" data-v="report">Report</button>${host ? '<button class="b pink" data-v="kick">Remove from table</button>' : ''}<button class="b" data-v="x">Close</button></div><p class="mute">Mute and block only change what you hear and see.${host && !waiting ? ' If you remove someone during a game, auto-play takes over their seat.' : ''}</p>`);
  if (pick === 'mute') voice.setMuted(s.id, !voice.mutedByMe.has(s.id));
  else if (pick === 'block') { voice.setBlocked(s.id, !voice.blocked.has(s.id)); toast(voice.blocked.has(s.id) ? `You blocked ${s.name}. Their video, voice and messages are hidden.` : `You unblocked ${s.name}.`); }
  else if (pick === 'kick') room?.send('kick', { playerId: s.id });
  else if (pick === 'report') {
    const why = await ask(`<h2>Report ${esc(s.name)}</h2><p class="mute">What happened? The family admins see reports.</p><div class="stackb">${['Rude or abusive talk', 'Inappropriate video', 'Cheating or stalling'].map(x => `<button class="b" data-v="${x}">${x}</button>`).join('')}<button class="b" data-v="x">Cancel</button></div>`);
    if (!['x', 'closed', 'replaced'].includes(why)) room?.send('report', { playerId: s.id, reason: why });
  }
  side(); roomChat();
}

export const rulesHtml = (list: string[]) => `<h2>How to play</h2><ul class="rules">${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="mute">Tap a card in your hand, then tap the player you want to ask. When someone asks you, there is only one true answer, so nobody can fib.</p><button class="b lime" data-v="x">Got it</button>`;

async function tableMenu() {
  const t = T;
  if (!t) { location.hash = 'lobby'; return; }
  const on = t.status === 'playing' && !t.spectator;
  const pick = await ask(`<h2>${esc(t.settings.name)}</h2><div class="stackb"><button class="b lime" data-v="x">${t.status === 'over' ? 'Look at the table' : 'Keep playing'}</button><button class="b" data-v="rules">How to play</button><button class="b" data-v="opts">Game settings</button>${phoneMenu.on ? '<button class="b" data-v="friends">Friends</button><button class="b" data-v="menu">Launcher menu</button>' : ''}<button class="b pink" data-v="leave">${t.spectator ? 'Stop watching' : 'Leave table'}</button></div>${on ? '<p class="mute">If you leave now, auto-play finishes the game for you.</p>' : ''}`);
  if (pick === 'leave') void leave();
  else if (pick === 'rules') void ask(rulesHtml(t.summary));
  else if (pick === 'opts') dispatchEvent(new CustomEvent('game-settings'));
  else if (pick === 'friends' || pick === 'menu') phoneMenu.open(pick);
}

/* ================================================================ wiring */

export function initTable() {
  $('#bBack').innerHTML = ICON.back; $('#bGear').innerHTML = ICON.gear; $('#bHelp').innerHTML = ICON.help; $('#bPanel').innerHTML = ICON.chat;
  $('#bBack').onclick = () => void tableMenu();
  $('#bHelp').onclick = () => { if (T) void ask(rulesHtml(T.summary)); };
  $('#bPanel').onclick = () => { $('#play').classList.add('open'); ($('#side [data-close]') as HTMLElement | null)?.focus(); };
  $('#prompt').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-ask],[data-answer]');
    if (!b) return;
    if (b.dataset.ask) pickSeat(+b.dataset.ask); else answer();
  });
  $('#views').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    view = b.dataset.c ?? VIEWS[(VIEWS.findIndex(v => v[0] === view) + 1) % VIEWS.length][0];
    scene?.view(view); drawViews();
  });
  const send = (e: Event) => { e.preventDefault(); const i = $<HTMLInputElement>('input', e.target as HTMLElement); if (i.value.trim()) room?.send('chat', { text: i.value }); i.value = ''; };
  $('#side').addEventListener('submit', send);
  $('#room').addEventListener('submit', send);
  const common = (b: HTMLElement) => {
    if ('leave' in b.dataset) void leave();
    else if (b.dataset.pm) void playerMenu(+b.dataset.pm);
  };
  $('#side').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const d = b.dataset;
    common(b);
    if ('close' in d) $('#play').classList.remove('open');
    else if (d.tab) { tab = d.tab as typeof tab; if (tab === 'chat') unread = 0; side(); }
    else if (d.emo) room?.send('chat', { text: d.emo });
    else if (d.type) { pickType(+d.type); if (matchMedia('(max-width:980px)').matches) $('#play').classList.remove('open'); }
    else if ('rules' in d && T) void ask(rulesHtml(T.summary));
    else if ('again' in d) room?.send('rematch');
  });
  $('#room').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b || !T) return;
    const d = b.dataset;
    common(b);
    if ('deal' in d) room?.send('start');
    else if ('add' in d) room?.send('addBot', { level: T.skill });
    else if (d.drop) room?.send('removeSeat', { seat: +d.drop });
    else if (d.first) room?.send('first', { playerId: T.seats[+d.first]?.id });
    else if (d.v2 !== undefined) { const k = b.parentElement!.dataset.seg!; room?.send('settings', { [k]: k === 'skill' ? +d.v2 : d.v2 }); }
  });
  bridge.onChange(() => { if (T?.status === 'waiting') showRoom(); });
  let was = '';
  voice.onChange(() => { const now = [...voice.mutedByMe, '|', ...voice.blocked, '|', voiceError()].join(); if (now !== was) { was = now; side(); } });
  setInterval(paintRoom, 66);
}

/** For the automated table tests only (vite dev and mockup builds). */
if (import.meta.env.DEV || import.meta.env.MODE === 'e2e') Object.assign(window, { RR: { get G() { return G; }, get T() { return T; }, get scene() { return scene; }, set speed(v: number) { testSpeed = v; }, drop() { (room as any)?.connection.transport.ws.close(); }, pickType, pickSeat, answer } });
