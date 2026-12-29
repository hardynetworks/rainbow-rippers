export type Kind = 'phone' | 'tablet' | 'desktop';
export type Tier = 'low' | 'medium' | 'high';

/** Detect phone, tablet or computer, touch or mouse, and a graphics tier. Players can override the tier in Game settings. */
export const DEV = (() => {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const touch = coarse || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  const short = Math.min(screen.width, screen.height);
  const kind: Kind = touch ? (short < 600 ? 'phone' : 'tablet') : 'desktop';
  const mem = (navigator as any).deviceMemory ?? 4, cores = navigator.hardwareConcurrency ?? 4;
  const tier: Tier = kind === 'phone' || mem <= 2 || cores <= 2 ? 'low' : kind === 'tablet' || mem <= 4 ? 'medium' : 'high';
  return { kind, input: touch ? 'touch' : 'mouse', tier } as const;
})();
