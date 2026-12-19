import { isLang, type Lang } from './i18n';

const KEY = 'troodos';
export const save: { best: number; sound: boolean; fx: boolean; lang: Lang | null; tips: Record<string, number>; far: number; runs: number } = { best: 0, sound: true, fx: true, lang: null, tips: {}, far: 0, runs: 0 };
/** False when the browser refuses storage; the menu then tells the player scores won't be kept. */
export let canPersist = true;

function storageBlocked(e: unknown) {
  // Storage can be legitimately unavailable (private mode, blocked cookies, full quota): the game
  // stays playable and the menu shows a notice. Anything else is a real bug and propagates.
  if (e instanceof DOMException) { canPersist = false; return; }
  throw e;
}

export function load() {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { storageBlocked(e); }
  if (!raw) return;
  let data: unknown;
  try { data = JSON.parse(raw); } catch (e) {
    // a corrupted save is dropped and overwritten on the next persist; the player starts from defaults
    if (e instanceof SyntaxError) return;
    throw e;
  }
  if (typeof data !== 'object' || data === null) return;
  const d = data as Record<string, unknown>;
  if (typeof d.best === 'number') save.best = d.best;
  if (typeof d.far === 'number') save.far = d.far;
  if (typeof d.runs === 'number') save.runs = d.runs;
  if (typeof d.sound === 'boolean') save.sound = d.sound;
  if (typeof d.fx === 'boolean') save.fx = d.fx;
  if (isLang(d.lang)) save.lang = d.lang;
  if (typeof d.tips === 'object' && d.tips !== null)
    for (const [id, n] of Object.entries(d.tips)) if (typeof n === 'number') save.tips[id] = n;
}

export function persist() {
  if (!canPersist) return;
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { storageBlocked(e); }
}
