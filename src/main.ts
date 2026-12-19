import { Application } from 'pixi.js';
import { createArt } from './art';
import * as audio from './audio';
import { BIOME, biomeAt, clamp, Game, lapOf, LIFE, TOP, type GameEvent, type Kind } from './game';
import { detectLang, getLang, nextLang, setLang, t, type Key } from './i18n';
import { canPersist, load, persist, save } from './store';
import { layoutButtons, pausePos, TIP_SECONDS, Ui, type Banner, type Bubble, type ButtonDef, type Insets, type Pop, type State, type Tip } from './ui';
import { View, type Particle } from './view';

// trauma added, hit-stop seconds, particles: one table keeps every impact proportional
const TIERS = { small: [0.15, 0, 4], medium: [0.45, 0.05, 10], large: [0.9, 0.12, 30] } as const;

load();
setLang(save.lang ?? detectLang());

const app = new Application();
await app.init({ resizeTo: window, background: 0x222222, antialias: true, autoDensity: true, resolution: Math.min(window.devicePixelRatio, 2) });
document.body.appendChild(app.canvas);

const art = createArt(app.renderer);
const view = new View(app, art), ui = new Ui(art);
app.stage.addChild(view.root, ui.root);

let state: State = 'menu', game = new Game(onEvent);
let trauma = 0, stopT = 0, flash = 0, hudPop = 0, scorePop = 0, crashT = 0, overAt = 0, newBest = false;
let banner: Banner | null = null, parts: Particle[] = [], pops: Pop[] = [], bubbles: Bubble[] = [];
let tips: (Tip & { queuedAt: number })[] = [], tipsThisRun = new Set<string>();
let killer: Kind | null = null, recordSaid = false, armed: { what: 'restart' | 'menu'; at: number } | null = null, tipsResetAt = -1e9;

// Rules are taught while driving: each tip shows in the first runs where its situation comes up.
const TIP_RUNS = 2;
const TIPS = {
  oranges: ['tipOranges', art.orange], mult: ['tipMult', art.orange], streak: ['tipStreak', art.orange], life: ['tipLife', art.heart],
  near: ['tipNear', art.player], car: ['tipCar', art.oncoming], walker: ['tipWalker', art.ram], truck: ['tipTruck', art.truck], hairpin: ['tipHairpin', art.bang],
  convoy: ['tipConvoy', art.oncoming], herd: ['tipHerd', art.ram],
} as const satisfies Record<string, readonly [Key, unknown]>;
/** Queues the tip unless the player has seen it enough; false means the caller should fall back to a short banner. */
function tip(id: keyof typeof TIPS) {
  const seen = save.tips[id] ?? 0; // absent = never shown
  if (tipsThisRun.has(id)) return true;
  if (seen >= TIP_RUNS) return false;
  tipsThisRun.add(id); save.tips[id] = seen + 1; persist();
  const [key, icon] = TIPS[id];
  tips.push({ text: t(key, key === 'tipLife' ? { n: LIFE } : {}), icon, age: 0, queuedAt: performance.now() });
  return true;
}

const vw = () => app.screen.width, vh = () => app.screen.height;
let insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
/** The game draws edge to edge; HUD and buttons are pushed inside the notch and system bars. */
function readInsets(): Insets {
  const probe = document.getElementById('safe');
  if (!probe) throw new Error('index.html lost its #safe probe element');
  const cs = getComputedStyle(probe);
  return { top: parseFloat(cs.paddingTop), right: parseFloat(cs.paddingRight), bottom: parseFloat(cs.paddingBottom), left: parseFloat(cs.paddingLeft) };
}
function resize() { insets = readInsets(); view.resize(vw(), vh(), game); ui.resize(vw(), vh(), insets); }
app.renderer.on('resize', resize);
resize();

function newGame() {
  // someone who has already met oncoming traffic a few times does not need the long gentle start again
  const veteran = save.runs >= 3 && save.far >= BIOME * 1.2;
  game = new Game(onEvent, Math.random, veteran);
  killer = null; recordSaid = false; armed = null;
  view.resize(vw(), vh(), game);
  parts = []; pops = []; bubbles = []; banner = null; newBest = false;
  tips = []; tipsThisRun = new Set();
}

const carX = () => game.laneX(game.dist, game.lanePos);
function burst(x: number, y: number, n: number, color: number, pow: number) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = pow * (0.3 + Math.random());
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.3, color });
  }
}
function feedback(tier: keyof typeof TIERS, color: number) {
  const [tr, st, n] = TIERS[tier];
  trauma = Math.min(1, trauma + tr); stopT = Math.max(stopT, st);
  burst(carX(), game.carY - 15, n, color, 120 + tr * 250);
  if (tier !== 'small' && save.fx) flash = Math.max(flash, tr * 0.5);
}
const pop = (s: string, color = 0xffffff) => pops.push({ x: carX() * view.Z, y: (game.carY - 50) * view.Z - pops.length * 22, s, color, life: 1 });
const bubble = (s: string) => bubbles.push({ x: carX() * view.Z + 70, y: (game.carY - 90) * view.Z, s, age: 0 });
const say = (s: string, sub = '', warn = false) => { banner = { s, sub, t: 2.6, warn }; };
const buzz = (ms: number) => { if (game.taps && 'vibrate' in navigator) navigator.vibrate(ms); };

function onEvent(e: GameEvent) {
  switch (e.type) {
    case 'switch': audio.sfx.switch(); break;
    case 'orange':
      hudPop = 1; feedback('small', 0xf5921e); audio.sfx.orange(e.streak);
      pop(e.multUp ? `×${e.multUp}!` : `+${e.points}`, 0xffd36b);
      // each rule is explained when the player has just met it, not before and not after it mattered
      if (game.oranges === 1) tip('oranges');
      if (game.oranges === 6) tip('life');
      if (e.multUp === 2) tip('mult');
      break;
    case 'streakLost': pop(t('streakLost'), 0xff9a8a); audio.sfx.streakLost(); tip('streak'); break;
    case 'near':
      scorePop = 1; feedback('small', 0x9fe8ff); audio.sfx.near();
      pop(t('near', { n: e.points }), 0x9fe8ff); bubble(t('whoosh')); tip('near');
      break;
    case 'save':
      hudPop = 1; feedback('medium', 0xf5921e); audio.sfx.save(); buzz(60);
      pop(t('saved', { n: e.next }), 0xffd36b); bubble(t('phew'));
      break;
    case 'crash':
      state = 'crash'; crashT = 0; killer = e.by;
      feedback('large', 0xffd36b); burst(carX(), game.carY - 15, 14, 0x555555, 200);
      audio.sfx.crash(); buzz(200); bubble(t('bam'));
      break;
    case 'biome': say(t(`biome${e.biome}` as 'biome0')); break;
    case 'summit': scorePop = 1; audio.sfx.fanfare(); say(t('summit', { n: TOP }), t('summitSub')); break;
    case 'lap': scorePop = 1; audio.sfx.fanfare(); say(t('lap', { n: e.lap }), t('lapSub')); break;
    case 'unlock':
      if (!tip(e.feature)) say(t(({ car: 'unlockCar', walker: 'unlockWalker', truck: 'unlockTruck', hairpin: 'unlockHairpin', convoy: 'unlockConvoy', herd: 'unlockHerd' } as const)[e.feature]), '', true);
      break;
  }
}

const whereIs = (d: number) => lapOf(d) > 0 ? t('lap', { n: lapOf(d) + 1 }) : d >= BIOME * 4 ? t('summit', { n: TOP }) : t(`biome${biomeAt(d)}` as 'biome0');
function menuLines() {
  if (!canPersist) return [t('noSave')];
  return save.best ? [t('best', { n: save.best }), t('farthest', { where: whereIs(save.far) })] : [];
}
function overLines() {
  const lines = [t('lapAlt', { lap: lapOf(game.dist) + 1, alt: game.altitude }), t('stats', { n: game.oranges, m: game.nearMisses })];
  if (killer) lines.push(t('killedBy', { what: t(killer === 'car' ? 'kCar' : killer === 'truck' ? 'kTruck' : 'kRam') }));
  lines.push(newBest ? t('newBest') : t('toBest', { n: save.best - game.score }));
  return lines;
}
const canRetry = () => performance.now() - overAt > 800; // a frantic dodge tap must not skip the result screen
function start() { newGame(); state = 'play'; }

function buttonDefs(): ButtonDef[] {
  const snd: ButtonDef = { label: t(save.sound ? 'soundOn' : 'soundOff'), act() { save.sound = !save.sound; persist(); audio.setSound(save.sound); } };
  const fx: ButtonDef = { label: t(save.fx ? 'fxFull' : 'fxSoft'), act() { save.fx = !save.fx; persist(); } };
  const lang: ButtonDef = { label: t('language', { name: t('langName') }), act() { save.lang = nextLang(); setLang(save.lang); persist(); } };
  const replay: ButtonDef = { label: t(performance.now() - tipsResetAt < 2500 ? 'tipsOn' : 'tipsReplay'), act() { save.tips = {}; tipsThisRun = new Set(); persist(); tipsResetAt = performance.now(); } };
  // offered only once some tip has used up its runs and will not come back on its own;
  // it stays for a moment after the tap so the "tips are back on" label can be read
  const tipsSpent = Object.values(save.tips).some(n => n >= TIP_RUNS) || performance.now() - tipsResetAt < 2500;
  const extra = tipsSpent ? [replay] : [];
  // leaving a run takes two taps: the first one only arms the button for a few seconds
  const risky = (what: 'restart' | 'menu', label: string, go: () => void): ButtonDef => {
    const hot = armed?.what === what && performance.now() - armed.at < 3000;
    return { label: hot ? t('confirm') : label, act() { if (hot) go(); else armed = { what, at: performance.now() }; } };
  };
  if (state === 'pause') {
    // resuming starts with a slow-motion beat (stopT) so the thumb can get back in place
    return [{ label: t('resume'), primary: true, act() { state = 'play'; stopT = 0.6; armed = null; } }, snd, fx, lang, ...extra,
      risky('restart', t('restart'), start), risky('menu', t('toMenu'), () => { newGame(); state = 'menu'; })];
  }
  if (state === 'menu') return [{ label: t('tapStart'), primary: true, act: start }, snd, fx, lang, ...extra];
  if (state === 'over') return [...(canRetry() ? [{ label: t('tapRetry'), primary: true, act: start }] : []), snd, fx, lang, { label: t('toMenu'), act() { newGame(); state = 'menu'; } }];
  return [];
}
const buttons = () => layoutButtons(state, vw(), vh(), insets, buttonDefs());

function tap(x: number, y: number) {
  audio.unlock(save.sound);
  for (const b of buttons()) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.act(); audio.sfx.click(); return; }
  if (state === 'play') {
    const p = pausePos(vw(), vh(), insets);
    if (Math.hypot(x - p.x, y - p.y) < 28) state = 'pause';
    else game.tap();
  } else if (state === 'menu' || (state === 'over' && canRetry())) start(); // the whole screen is the play button
}
app.canvas.addEventListener('pointerdown', e => { e.preventDefault(); tap(e.clientX, e.clientY); });
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === 'Space') tap(-1, -1);
  else if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') state = 'pause'; else if (state === 'pause') state = 'play'; }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'play') state = 'pause';
  audio.setSuspended(document.hidden);
});

app.ticker.add(ticker => {
  const now = performance.now(), real = Math.min(0.05, ticker.deltaMS / 1000);
  // feedback decays on real time so a hit-stop can't freeze the shake off-centre
  trauma = Math.max(0, trauma - real * 1.6); flash = Math.max(0, flash - real * 3);
  hudPop = Math.max(0, hudPop - real * 5); scorePop = Math.max(0, scorePop - real * 5);
  stopT = Math.max(0, stopT - real);
  // a banner waits out a tip instead of expiring unseen behind it
  if (banner && !(state === 'play' && tips.length) && (banner.t -= real) <= 0) banner = null;
  // a newcomer who has not tapped yet gets slow motion in front of the first obstacle
  // while a tip is up the game runs at about a fifth of its speed, easing in and out, so there is time to read
  const tipAge = state === 'play' && tips.length ? tips[0].age : -1;
  const tipOut = tips.length > 1 ? 1 : clamp((TIP_SECONDS - tipAge) / 0.5, 0, 1); // stay slow while another tip is waiting
  const tipSlow = tipAge < 0 ? 1 : 1 - 0.78 * Math.min(clamp(tipAge / 0.25, 0, 1), tipOut);
  const dt = stopT > 0 ? real * 0.05 : state === 'play' && game.needHint(200) ? real * 0.3 : real * tipSlow;

  if (state !== 'pause') {
    for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
    for (const q of pops) { q.y -= 50 * real; q.life -= real; }
    for (const b of bubbles) b.age += real;
    if (state === 'play' && tips.length && (tips[0].age += real) > TIP_SECONDS) {
      tips.shift();
      // a tip that waited too long no longer matches what is on screen
      while (tips.length && now - tips[0].queuedAt > 6000) tips.shift();
      if (tips.length) tips[0].age = 0.25; // the game is already slow: no second ease-in
    }
    parts = parts.filter(q => q.life > 0); pops = pops.filter(q => q.life > 0); bubbles = bubbles.filter(b => b.age < 0.8);
  }
  if (state === 'play') {
    game.update(dt);
    if (!recordSaid && save.best > 0 && game.score > save.best) { recordSaid = true; say(t('newBest')); audio.sfx.fanfare(); }
    if (Math.random() < 0.5) // dust trail
      parts.push({ x: carX() + (Math.random() - 0.5) * 16, y: game.carY + 26, vx: (Math.random() - 0.5) * 30, vy: game.speed * 0.5, life: 0.35, color: 0xffffff });
  } else if (state === 'menu') game.dist += 70 * real; // attract mode: the road drifts by
  else if (state === 'crash') {
    game.update(dt); crashT += dt;
    if (crashT > 0.9) {
      state = 'over'; overAt = now;
      // judged after the slide: the car still covers scoring distance while it spins out
      newBest = game.score > save.best;
      if (newBest) save.best = game.score;
      save.runs++; save.far = Math.max(save.far, game.dist);
      persist();
    }
  }
  audio.engine(state === 'play', game.speed);

  const sh = trauma * trauma * (save.fx ? 1 : 0.25), time = now / 1000;
  view.draw(game, now, { x: 14 * sh * (Math.sin(time * 47) + 0.5 * Math.sin(time * 31)), y: 10 * sh * (Math.sin(time * 53) + 0.5 * Math.sin(time * 29)) }, parts);
  ui.draw({
    state, game, zoom: view.Z, now, newBest, menuLines: menuLines(), overLines: state === 'over' ? overLines() : [],
    pops, bubbles, banner, tip: tips[0] ?? null, hudPop, scorePop, flash: clamp(flash, 0, 1), buttons: buttons(),
  });
});

// exposed for playtests and debugging from the console
Object.assign(window, { __troodos: { get game() { return game; }, get state() { return state; }, getLang } });
