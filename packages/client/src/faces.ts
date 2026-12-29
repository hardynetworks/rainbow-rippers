// What a seat's camera card shows: live video, a drawn face for a bot, or the player's launcher avatar.
import { BOTS, drawPerson } from './bots.js';
import { bridge } from './launcher-bridge.js';
import type { SeatInfo } from './net.js';
import { app } from './state.js';
import { voice } from './voice.js';

export type Mood = -1 | 0 | 1;
type Ctx = CanvasRenderingContext2D;

/** Bots keep the face that goes with their name. */
export function botFace(name: string) {
  const all = Object.values(BOTS) as any[], first = name.replace(/ \d+$/, '');
  return all.find(b => b.name === first) ?? all[[...first].reduce((n, c) => n + c.charCodeAt(0), 0) % all.length];
}

const pics = new Map<string, { src: string; img: HTMLImageElement }>();
/** The launcher avatar as a picture for the canvas. Only same-site or inline pictures, so the 3D table may use it. */
function avatar(id: string, name: string): HTMLImageElement | null {
  const box = document.createElement('template');
  box.innerHTML = bridge.avatarImg(id, name, 128);
  const src = (box.content.firstChild as HTMLImageElement).getAttribute('src') ?? '';
  let p = pics.get(id);
  if (!p || p.src !== src) {
    if (!src.startsWith('data:image/') && new URL(src, location.href).origin !== location.origin) return null;
    const img = new Image();
    img.width = img.height = 256;
    img.src = src;
    pics.set(id, (p = { src, img }));
  }
  return p.img.complete && p.img.naturalWidth ? p.img : null;
}

export const isTalking = (s: SeatInfo) => !s.bot && voice.isTalking(s.id, s.id === app.me?.id);

/** Fill a box with the seat's picture. Borders and names are drawn by the caller. */
export function drawFace(x: Ctx, s: SeatInfo, color: string, X: number, Y: number, w: number, h: number, t: number, talk: boolean, mood: Mood) {
  x.save();
  x.beginPath(); x.rect(X, Y, w, h); x.clip();
  const self = s.id === app.me?.id, blocked = voice.blocked.has(s.id);
  const v = s.bot || blocked ? null : self ? voice.localVideo : (voice.videos.get(s.id) ?? null);
  if (s.bot) drawPerson(x, { ...botFace(s.name), col: color }, X, Y, w, h, t, talk, mood);
  else if (v && v.readyState >= 2 && v.videoWidth) {
    const k = Math.max(w / v.videoWidth, h / v.videoHeight), sw = w / k, sh = h / k;
    if (self) { x.translate(X * 2 + w, 0); x.scale(-1, 1); } // you see yourself like in a mirror
    x.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, X, Y, w, h);
    if (v.paused) void v.play().catch(() => {});
  } else {
    x.fillStyle = '#241838'; x.fillRect(X, Y, w, h);
    const cx = X + w / 2, cy = Y + h * 0.4, r = h * 0.25, img = blocked ? null : avatar(s.id, s.name);
    x.fillStyle = color; x.beginPath(); x.arc(cx, cy, r + h * 0.025, 0, 7); x.fill();
    if (img) { x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.drawImage(img, cx - r, cy - r, r * 2, r * 2); x.restore(); }
    x.fillStyle = '#b5a8d0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${h * 0.085}px Outfit, sans-serif`;
    x.fillText(blocked ? 'blocked' : s.autopilot ? 'left the game' : !s.connected ? 'reconnecting' : 'camera off', cx, Y + h * 0.78);
  }
  x.restore();
}
