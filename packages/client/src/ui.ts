export const $ = <T extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector(s) as T;
export const $$ = <T extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll(s)] as T[];
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

const svg = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>';
const CAM = '<rect x="3" y="6" width="12" height="12" rx="3"/><path d="M15 11l6-4v10l-6-4"/>';
export const ICON = {
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  mic: svg(MIC), micOff: svg(MIC + '<path d="M4 3l16 18"/>'),
  cam: svg(CAM), camOff: svg(CAM + '<path d="M3 3l18 18"/>'),
  gear: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>'),
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.7 2.4c-.8.4-1.2.9-1.2 1.8M12 17v.01"/>'),
  chat: svg('<path d="M4 5h16v11H9l-5 4z"/>'),
  more: svg('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'),
};

let toastT = 0;
export function toast(msg: string, ms = 3200) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = window.setTimeout(() => (t.hidden = true), ms);
}

let done: ((v: string) => void) | null = null;
/** Show a pop-up. Resolves with the data-v of the button pressed, or 'closed'. `setup` can wire extra controls. */
export function ask(body: string, setup?: (box: HTMLElement) => void): Promise<string> {
  closeModal('replaced');
  return new Promise(res => {
    const m = $('#modal');
    m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${body}</div>`;
    m.hidden = false;
    const box = m.firstElementChild as HTMLElement;
    const back = document.activeElement as HTMLElement | null;
    done = v => { done = null; m.hidden = true; m.innerHTML = ''; back?.focus?.({ preventScroll: true }); res(v); };
    box.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-v]');
      if (b && !b.disabled) done?.(b.dataset.v!);
    });
    setup?.(box);
    ($('button,select,input', box) as HTMLElement | null)?.focus({ preventScroll: true });
  });
}
export const closeModal = (v = 'closed') => done?.(v);
export function initModal() {
  $('#modal').addEventListener('click', e => { if ((e.target as HTMLElement).id === 'modal') closeModal(); });
  addEventListener('keydown', e => {
    if (!done) return;
    if (e.key === 'Escape') closeModal();
    if (e.key !== 'Tab') return;
    // keep the keyboard inside the pop-up
    const els = $$('button:not(:disabled),select,input,a[href]', $('#modal'));
    const first = els[0], last = els[els.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  });
}
