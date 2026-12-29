// The Mic and Camera buttons. Any element with data-av-mic or data-av-cam is kept up to date.
// Devices, volumes, push-to-talk and "join muted" all come from the launcher's Audio & video page (launcher-av.ts).
import { av } from './launcher-av.js';
import { ICON, $$, toast } from './ui.js';
import { voice } from './voice.js';

/** The table's voice room while you are seated at one. */
let seat: string | null = null;
let tried = '';
let busy = false;
let error = '';

/** Called on every table update. Joins the table's voice once by itself; after a failure the buttons try again. */
export async function seatVoice(key: string | null) {
  seat = key;
  if (!key) { tried = ''; error = ''; if (voice.key.startsWith('table:')) await voice.leave(); return renderAv(); }
  if (tried === key || voice.key === key) return;
  tried = key;
  await connect();
}

async function connect(): Promise<boolean> {
  if (!seat) return false;
  if (voice.key === seat && voice.room) return true;
  if (busy) return false;
  busy = true; error = ''; renderAv();
  try { await voice.join(seat, { mic: true, cam: true }); } catch (e: any) { error = e?.message || 'Voice is not available'; }
  busy = false; renderAv();
  return !error;
}

export const voiceError = () => error;

export function renderAv() {
  const on = !!voice.room, ptt = av.get().pushToTalk;
  const set = (sel: string, live: boolean, icon: string, text: string, label: string) => $$<HTMLButtonElement>(sel).forEach(b => {
    b.className = `av ${live ? 'on' : 'off'}`;
    const html = `${icon}<span>${text}</span>`;
    if (b.dataset.html !== html) { b.dataset.html = html; b.innerHTML = html; }
    b.setAttribute('aria-label', label); b.title = error || label;
  });
  const mic = on && voice.micOn, cam = on && voice.camOn, wait = busy ? 'Connecting' : 'Not connected';
  set('[data-av-mic]', mic, mic ? ICON.mic : ICON.micOff, !on ? (busy ? wait : 'Mic off') : ptt ? 'Hold to talk' : mic ? 'Mic on' : 'Mic off', !on ? `Microphone: ${wait.toLowerCase()}` : mic ? 'Microphone on' : 'Microphone off');
  set('[data-av-cam]', cam, cam ? ICON.cam : ICON.camOff, cam ? 'Camera on' : 'Camera off', !on ? `Camera: ${wait.toLowerCase()}` : cam ? 'Camera on' : 'Camera off');
}

export function initAv() {
  const hold = (down: boolean) => (e: Event) => {
    if (!av.get().pushToTalk || !voice.room || !(e.target as HTMLElement).closest?.('[data-av-mic]') && down) return;
    if (down || voice.micOn) void voice.setMic(down);
  };
  document.addEventListener('pointerdown', hold(true));
  document.addEventListener('pointerup', hold(false));
  document.addEventListener('pointercancel', hold(false));
  document.addEventListener('click', async e => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-av-mic],[data-av-cam],[data-av-set]');
    if (!t) return;
    if ('avSet' in t.dataset) return av.open();
    const mic = 'avMic' in t.dataset;
    const was = !!voice.room;
    if (!(await connect())) { if (error) toast(error); return; }
    if (mic) { if (!av.get().pushToTalk) await voice.setMic(was ? !voice.micOn : true); }
    else {
      const want = was ? !voice.camOn : true;
      await voice.setCamera(want);
      if (want && !voice.camOn) toast('Your browser did not allow the camera, or no camera was found.');
    }
  });
  voice.onChange(renderAv);
  av.onChange(renderAv);
}
