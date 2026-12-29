import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client, type Room } from 'colyseus.js';
import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { config } from '../src/config.js';

let port = 0;
let shutdown: () => Promise<void>;
let launcherHits: any[] = [];

beforeAll(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rippers-'));
  // A fake launcher that records results.
  const fake = createServer((req, res) => {
    let body = '';
    req.on('data', c => (body += c));
    req.on('end', () => {
      launcherHits.push({ url: req.url, headers: req.headers, body: JSON.parse(body || '{}') });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ratings: [] }));
    });
  });
  await new Promise<void>(r => fake.listen(0, r));
  Object.assign(config, { devAuth: true, dataDir: dir, botSpeed: 0, answerMs: 4000 });
  Object.assign(config.launcher, { apiUrl: `http://127.0.0.1:${(fake.address() as any).port}`, resultSecret: 'test-secret' });
  const { Outbox } = await import('../src/outbox.js');
  const ob = await import('../src/outbox.js');
  // rebind the shared outbox to the test settings
  Object.assign((ob.outbox as any).opts, { dataDir: dir, apiUrl: config.launcher.apiUrl, secret: 'test-secret' });
  (ob.outbox as any).dir = path.join(dir, 'outbox');
  await ob.outbox.start(200);
  void Outbox;
  const { createApp } = await import('../src/app.js');
  const { gameServer } = createApp();
  port = 30000 + Math.floor(Math.random() * 20000);
  await gameServer.listen(port);
  shutdown = async () => { ob.outbox.stop(); await gameServer.gracefullyShutdown(false); fake.close(); };
});

afterAll(async () => { await shutdown?.(); });

function client(name: string) {
  const c = new Client(`ws://127.0.0.1:${port}`);
  c.auth.token = `dev:${name}`;
  return c;
}

/** Plays whatever is asked of this seat: a random legal ask, or the answer. Also checks nothing hidden arrives. */
function autoplay(room: Room, leaks: string[] = []) {
  let mine = 0;
  room.onMessage('table', (t: any) => {
    const v = t.view, me = t.you;
    for (const e of t.events) {
      if ((e.k === 'deal' || (e.k === 'draw' && !e.lucky)) && e.seat !== me && e.card !== null) leaks.push(JSON.stringify(e));
      if (e.k === 'refill' && e.seat !== me && e.cards.some((c: any) => c !== null)) leaks.push(JSON.stringify(e));
    }
    if (t.from !== mine) leaks.push(`gap: had ${mine}, got ${t.from}`);
    if (v) mine = v.seq;
    if (v && 'seed' in v) leaks.push('seed');
    if (!v || t.status !== 'playing' || me === null) return;
    if (v.phase === 'answer' && v.pending.target === me) room.send('act', { type: 'answer' });
    if (v.phase === 'ask' && v.turn === me) {
      const foes = v.seats.map((s: any, i: number) => i).filter((i: number) => i !== me && v.seats[i].cards);
      const pick = (a: any[]) => a[Math.floor(Math.random() * a.length)];
      room.send('act', { type: 'ask', target: pick(foes), t: pick(v.hand).t });
    }
  });
}

const quiet = (r: Room, ...types: string[]) => types.forEach(t => r.onMessage(t, () => {}));
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

describe('table room', () => {
  it('rejects players without a token', async () => {
    const c = new Client(`ws://127.0.0.1:${port}`);
    await expect(c.create('table', {})).rejects.toBeTruthy();
  });

  it('plays a full ranked game between two people with no bots, hides cards, and reports the result', async () => {
    const a = await client('Ana').create('table', { settings: { ranked: true, name: 'Ranked test', players: 4, end: 'playout' }, botLevel: 2 });
    const errors: string[] = [], leaks: string[] = [];
    a.onMessage('error', (e: string) => errors.push(e));
    quiet(a, 'chat', 'chatHistory', 'ratings');
    let lastA: any = null;
    a.onMessage('table', (t: any) => (lastA = t));
    await wait(150);
    expect(lastA.settings.end).toBe('official'); // ranked always plays the official ending
    a.send('addBot', {});
    a.send('start'); // only one person: refused
    await wait(150);
    expect(errors.some(e => /people only/.test(e))).toBe(true);
    expect(errors.some(e => /at least 2 people/.test(e))).toBe(true);
    expect(lastA.status).toBe('waiting');
    expect(lastA.seats).toHaveLength(1);

    const b = await client('Ben').joinById(a.roomId);
    const spec = await client('Cy').joinById(a.roomId, { spectate: true });
    b.onMessage('error', (e: string) => errors.push(e));
    quiet(b, 'chat', 'chatHistory', 'ratings', 'result');
    quiet(spec, 'chat', 'chatHistory', 'result', 'ratings');
    const specViews: any[] = [];
    spec.onMessage('table', (t: any) => specViews.push(t));
    autoplay(a, leaks);
    autoplay(b, leaks);
    const done = new Promise<any>(res => a.onMessage('result', res));
    await wait(200);
    expect(lastA.status).toBe('waiting'); // nothing starts on its own
    expect(lastA.hostId).toBe('dev-ana');
    b.send('start'); // not host: ignored
    await wait(100);
    expect(errors).toContain('Only the host can do that');
    a.send('start');
    const result = await done;
    await wait(100);
    expect(leaks).toEqual([]);
    const seen = specViews.filter(t => t.view);
    expect(seen.length).toBeGreaterThan(5);
    expect(seen.every(t => t.spectator && t.view.hand.length === 0)).toBe(true);
    expect(seen.flatMap(t => t.events).filter((e: any) => e.k === 'deal').every((e: any) => e.card === null)).toBe(true);
    expect(result.ranked).toBe(true);
    expect(result.ladder).toBe('classic');
    expect(result.seats).toHaveLength(2);
    expect(result.seats.some((s: any) => s.bot)).toBe(false);
    for (const s of result.seats) { expect(s.finalCash).toBe(s.stats.sets); expect(s.stats.won).toBe(s.place === 1 ? 1 : 0); }
    expect(Math.max(...result.seats.map((s: any) => s.stats.sets))).toBe(result.seats.find((s: any) => s.place === 1).stats.sets);
    // outbox delivered it, signed, with an idempotency key and the game id
    for (let i = 0; i < 50 && !launcherHits.length; i++) await wait(100);
    const hit = launcherHits.find(h => h.url === '/v1/matches');
    expect(hit.body.matchId).toBe(result.matchId);
    expect(hit.headers['idempotency-key']).toBe(result.matchId);
    expect(hit.headers['x-game-id']).toBe('rainbow-rippers');
    expect(hit.headers['x-game-signature']).toMatch(/^t=\d+,v1=[0-9a-f]{64}$/);
    // rematch goes back to the waiting room; the host must press Start again
    a.send('rematch');
    await wait(200);
    expect(lastA.status).toBe('waiting');
    await Promise.all([a.leave(), b.leave(), spec.leave()]);
  }, 30000);

  it('casual tables fill empty seats with bots only when the host starts, and the marked player goes first', async () => {
    const a = await client('Dee').create('table', { settings: { name: 'Casual', players: 6, end: 'playout' }, botLevel: 'mix' });
    quiet(a, 'chat', 'chatHistory', 'ratings', 'error');
    let last: any = null, first: any = null;
    const leaks: string[] = [];
    a.onMessage('table', (t: any) => { last = t; if (t.view && !first) first = t; });
    autoplay(a, leaks);
    const done = new Promise<any>(res => a.onMessage('result', res));
    await wait(200);
    expect(last.status).toBe('waiting');
    expect(last.seats).toHaveLength(1);
    a.send('first', { playerId: 'dev-dee' });
    a.send('start');
    const result = await done;
    expect(first.view.first).toBe(0);
    expect(result.ranked).toBe(false);
    expect(result.seats).toHaveLength(6);
    expect(result.seats.filter((s: any) => s.bot)).toHaveLength(5);
    expect(result.seats.reduce((n: number, s: any) => n + s.stats.sets, 0)).toBe(13);
    expect(leaks).toEqual([]);
    await a.leave();
  }, 30000);

  it('answers for a player who does not tap in time, and plays on for one who leaves', async () => {
    config.answerMs = 60;
    const a = await client('Eve').create('table', { settings: { name: 'Slow', players: 2 }, botLevel: 'none' });
    const b = await client('Fay').joinById(a.roomId);
    quiet(a, 'chat', 'chatHistory', 'ratings', 'error'); quiet(b, 'chat', 'chatHistory', 'ratings', 'error', 'result');
    let last: any = null, answered = 0;
    b.onMessage('table', () => {}); // Fay never moves
    a.onMessage('table', (t: any) => {
      last = t; const v = t.view;
      if (v?.phase === 'ask' && v.turn === t.you && t.status === 'playing') { answered++; a.send('act', { type: 'ask', target: 1 - t.you, t: v.hand[0].t }); }
      if (v?.phase === 'answer' && v.pending.target === t.you) a.send('act', { type: 'answer' });
    });
    const done = new Promise<any>(res => a.onMessage('result', res));
    a.send('first', { playerId: 'dev-eve' });
    await wait(80);
    a.send('start');
    await wait(500);
    expect(answered).toBeGreaterThan(0);
    expect(last.view.phase).toBe('ask'); // Fay's answers came by themselves, and now it is her turn
    expect(last.view.turn).toBe(1);
    await b.leave();
    const result = await done;
    const fay = result.seats.find((s: any) => s.displayName === 'Fay');
    expect(fay.leftEarly).toBe(true);
    expect(fay.timedOutTurns).toBeGreaterThan(0);
    config.answerMs = 4000;
    await a.leave();
  }, 30000);

  it('voice tokens are refused to non-seated players', async () => {
    const res = await fetch(`http://127.0.0.1:${port}/api/voice-token`, { method: 'POST', headers: { authorization: 'Bearer dev:Zed', 'content-type': 'application/json' }, body: JSON.stringify({ room: 'table:nope' }) });
    expect([403, 503]).toContain(res.status);
  });
});
