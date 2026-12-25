export type Grade = 'know' | 'partial' | 'unknown';
export type Card = { last: number; next: number; reps: number; ease: number; interval: number; status: Grade };
const DAY = 864e5;
/** Simplified SM-2 */
export function review(c: Card | undefined, g: Grade, now = Date.now()): Card {
  let { reps = 0, ease = 2.5, interval = 0 } = c ?? {};
  if (g === 'know') { interval = reps === 0 ? 1 : reps === 1 ? 6 : Math.round(interval * ease); reps++; ease = Math.min(3, ease + 0.1); }
  else if (g === 'partial') { interval = Math.max(1, Math.round(interval * 1.2)); ease = Math.max(1.3, ease - 0.15); }
  else { interval = 0; reps = 0; ease = Math.max(1.3, ease - 0.2); }
  return { last: now, next: now + (interval ? interval * DAY : 10 * 60e3), reps, ease, interval, status: g };
}
