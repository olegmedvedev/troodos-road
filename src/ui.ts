// HUD, banners, comic bubbles and menus, drawn in screen pixels on top of the world.
import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { INK, type Art, type ArtSet } from './art';
import { CLIMB, clamp, height, hpK, lapPos, type Game } from './game';
import { t } from './i18n';

export type State = 'menu' | 'play' | 'pause' | 'crash' | 'over';
/** primary: the one thing the screen is for; drawn big and yellow, the rest stay small and dark. */
export interface ButtonDef { label: string; act: () => void; primary?: boolean }
export interface Button extends ButtonDef { x: number; y: number; w: number; h: number }
export interface Pop { x: number; y: number; s: string; color: number; life: number }
export interface Bubble { x: number; y: number; s: string; age: number }
export interface Banner { s: string; sub: string; t: number; warn: boolean }
/** A rule explained in play: comic caption box with a picture of what it is about. */
export interface Tip { text: string; icon: Art; age: number }
/** Screen edges taken by the notch, status bar and gesture bar; nothing interactive goes there. */
export interface Insets { top: number; right: number; bottom: number; left: number }
export const TIP_SECONDS = 3.6, PAUSE_Y = 76;
export interface UiModel {
  state: State; game: Game; zoom: number; now: number; newBest: boolean; menuLines: string[]; overLines: string[];
  pops: Pop[]; bubbles: Bubble[]; banner: Banner | null; tip: Tip | null; hudPop: number; scorePop: number; flash: number; buttons: Button[];
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
const YELLOW = 0xffd23a, WHITE = 0xffffff;
const ease = (v: number) => v * v;

export function layoutButtons(state: State, vw: number, vh: number, ins: Insets, defs: ButtonDef[]): Button[] {
  const land = vw > vh, out: Button[] = [];
  const main = defs.find(b => b.primary), rest = defs.filter(b => !b.primary);
  let below = 0;
  if (main) {
    const w = Math.min(vw * 0.78, 340), h = land ? 52 : 62;
    const cy = vh * (state === 'pause' ? (land ? 0.36 : 0.34) : state === 'over' ? (land ? 0.79 : 0.66) : (land ? 0.6 : 0.52));
    out.push({ ...main, x: (vw - w) / 2, y: cy - h / 2, w, h });
    below = cy + h / 2 + 16;
  }
  const cols = !land ? 1 : state === 'pause' ? 2 : 3, step = 44;
  const w = land ? Math.min(vw * 0.26, 210) : Math.min(vw * 0.56, 220), x = (vw - cols * w - (cols - 1) * 10) / 2;
  const rows = Math.ceil(rest.length / cols);
  const y0 = state === 'pause' ? below : vh - ins.bottom - rows * step - 8; // settings sit at the bottom edge, out of the way
  rest.forEach((b, i) => out.push({ ...b, x: x + (i % cols) * (w + 10), y: y0 + Math.floor(i / cols) * step, w, h: 36 }));
  return out;
}

interface Label { text: Text; base: number; str: string; color: number; used: boolean }

export class Ui {
  readonly root = new Container();
  private vw = 0; private vh = 0; private ins: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  private hudG = new Graphics(); private hudT = new Container();
  private menuG = new Graphics(); private menuT = new Container();
  private bubbleLayer = new Container();
  private tipBox = new Container(); private tipG = new Graphics(); private tipIcon = new Sprite();
  private tipText = new Text({ text: '', style: { fontFamily: FONT, fontWeight: '800', fontSize: 16, fill: INK, wordWrap: true, wordWrapWidth: 200, lineHeight: 20 } });
  private tipKey = ''; private tipH = 0;
  private labels = new Map<string, Label>();
  private sprites = new Map<string, Sprite>();

  constructor(private art: ArtSet) {
    this.tipBox.addChild(this.tipG, this.tipIcon, this.tipText);
    this.root.addChild(this.hudG, this.bubbleLayer, this.hudT, this.tipBox, this.menuG, this.menuT);
  }

  resize(vw: number, vh: number, ins: Insets) {
    this.vw = vw; this.vh = vh; this.ins = ins;
    // font sizes depend on the screen, so labels are rebuilt at their new native size
    for (const l of this.labels.values()) l.text.destroy();
    this.labels.clear();
  }

  /** One retained Text per id; a frame only touches what actually changed, since re-rasterising text is slow. */
  private txt(layer: Container, id: string, s: string, x: number, y: number, size: number, color = WHITE, ax = 0.5, alpha = 1, rot = 0, maxW = this.vw - 20) {
    let l = this.labels.get(id);
    if (!l) {
      const base = Math.max(8, Math.round(size));
      const text = new Text({ text: s, style: { fontFamily: FONT, fontWeight: '900', fontSize: base, fill: color, stroke: { color: INK, width: Math.max(3, base / 5), join: 'round' } } });
      l = { text, base, str: s, color, used: true };
      this.labels.set(id, l); layer.addChild(text);
    }
    if (l.str !== s) { l.text.text = s; l.str = s; }
    if (l.color !== color) { l.text.style.fill = color; l.color = color; }
    l.used = true;
    let scale = size / l.base;
    l.text.scale.set(1);
    if (l.text.width * scale > maxW) scale = maxW / l.text.width; // long translations shrink instead of clipping
    l.text.scale.set(scale); l.text.anchor.set(ax, 0.5); l.text.position.set(x, y);
    l.text.alpha = alpha; l.text.rotation = rot; l.text.visible = true;
    return l.text;
  }
  private sprite(layer: Container, id: string, art: Art, x: number, y: number, scale = 1, alpha = 1, rot = 0) {
    let s = this.sprites.get(id);
    if (!s) { s = new Sprite(art.tex); s.anchor.set(art.ax, art.ay); this.sprites.set(id, s); layer.addChild(s); }
    s.position.set(x, y); s.scale.set(scale); s.alpha = alpha; s.rotation = rot; s.visible = true;
  }

  private drawTip(tip: Tip | null, land: boolean) {
    this.tipBox.visible = !!tip;
    if (!tip) return;
    // portrait: a band right under the HUD, the farthest stretch of road; landscape: beside the road
    const w = land ? Math.min(this.vw * 0.3, 250) : Math.min(this.vw - 24, 350);
    const key = tip.text + w;
    if (key !== this.tipKey) { // re-wrapping text is slow, do it only when the caption changes
      this.tipKey = key;
      this.tipText.style.wordWrapWidth = w - 76; this.tipText.text = tip.text;
      const h = this.tipH = Math.max(56, this.tipText.height + 18);
      this.tipG.clear()
        .roundRect(5, 6, w, h, 10).fill({ color: INK, alpha: 0.55 })
        .roundRect(0, 0, w, h, 10).fill(0xfff3c2).stroke({ width: 4, color: INK })
        .circle(32, h / 2, 21).fill(0xffffff).stroke({ width: 3, color: INK });
      this.tipIcon.texture = tip.icon.tex; this.tipIcon.anchor.set(0.5);
      this.tipIcon.scale.set(32 / Math.max(tip.icon.tex.width, tip.icon.tex.height));
      this.tipIcon.position.set(32, h / 2);
      this.tipText.position.set(62, (h - this.tipText.height) / 2);
      this.tipBox.pivot.set(w / 2, h / 2);
    }
    const k = Math.min(1, tip.age / 0.15);
    this.tipBox.scale.set(1 + 0.25 * Math.sin(k * Math.PI)); // pops in with overshoot
    this.tipBox.alpha = clamp((TIP_SECONDS - tip.age) * 3, 0, 1);
    this.tipBox.rotation = -0.02;
    if (land) this.tipBox.position.set(this.ins.left + 16 + w / 2, this.vh * 0.5);
    else this.tipBox.position.set(this.vw / 2, this.ins.top + PAUSE_Y + 26 + this.tipH / 2);
  }

  draw(m: UiModel) {
    const { vw, vh } = this, g = m.game, time = m.now / 1000, land = vw > vh;
    const T = this.ins.top, L = this.ins.left, R = this.ins.right;
    for (const l of this.labels.values()) { l.used = false; }
    for (const s of this.sprites.values()) s.visible = false;
    const hud = this.hudG.clear(), menu = this.menuG.clear();
    const playing = m.state === 'play' || m.state === 'crash';

    hud.roundRect(3, 3, vw - 6, vh - 6, 10).stroke({ width: 6, color: INK }); // comic panel frame
    if (m.flash > 0) hud.rect(0, 0, vw, vh).fill({ color: WHITE, alpha: m.flash });

    m.bubbles.forEach((b, i) => {
      // pops in with overshoot, then fades
      const k = Math.min(1, b.age / 0.12), pop = 1 + 0.35 * Math.sin(k * Math.PI), alpha = clamp((0.8 - b.age) * 4, 0, 1);
      const x = clamp(b.x, 110, vw - 110), y = clamp(b.y, 120, vh - 80);
      this.sprite(this.bubbleLayer, 'burst' + i, this.art.burst, x, y, 0.85 * pop, alpha, -0.12);
      this.txt(this.hudT, 'bubble' + i, b.s, x, y, 34 * pop, 0xe8392b, 0.5, alpha, -0.12);
    });
    m.pops.forEach((p, i) => this.txt(this.hudT, 'pop' + i, p.s, clamp(p.x, 80, vw - 80), p.y, 20, p.color, 0.5, clamp(p.life * 2, 0, 1)));

    if (m.state !== 'menu') { // the menu has no run to report on
      hud.roundRect(8 + L, 19 + T, 88, 36, 18).roundRect(vw - 104 - R, 19 + T, 96, 36, 18).fill({ color: INK, alpha: 0.6 }).stroke({ width: 2.5, color: INK });
      this.sprite(this.hudT, 'orange', this.art.orange, 27 + L, 37 + T, 0.95 * (1 + 0.35 * ease(m.hudPop)));
      this.txt(this.hudT, 'oranges', String(g.oranges), 46 + L, 38 + T, 22 * (1 + 0.25 * ease(m.hudPop)), WHITE, 0);
      // the heart fills up as oranges approach the price of a spare life
      const ready = g.oranges >= g.lifeCost;
      this.sprite(this.hudT, 'heart', this.art.heart, 24 + L, 72 + T, ready ? 0.9 + 0.08 * Math.sin(time * 6) : 0.75, ready ? 1 : 0.5);
      hud.roundRect(40 + L, 68 + T, 54, 9, 4).fill(INK).roundRect(42 + L, 70 + T, 50 * Math.min(1, g.oranges / g.lifeCost), 5, 2).fill(ready ? 0xff4d4d : 0xffa3a3);
      this.txt(this.hudT, 'score', String(g.score), vw - 18 - R, 38 + T, 22 * (1 + 0.25 * ease(m.scorePop)), WHITE, 1);
      if (g.mult > 1) this.txt(this.hudT, 'mult', '×' + g.mult, vw - 78 - R, 72 + T, 20, YELLOW, 1, 1, -0.1);
      // five pips: how many oranges in a row are left until the next multiplier step
      const pips = g.mult >= 5 ? 5 : g.streak % 5;
      for (let i = 0; i < 5; i++) hud.circle(vw - 66 - R + i * 12, 72 + T, 4).fill(i < pips ? YELLOW : INK).stroke({ width: 1.5, color: INK });
      this.txt(this.hudT, 'alt', (lapPos(g.dist) < CLIMB ? '▲ ' : '▼ ') + t('metres', { n: g.altitude }), vw / 2, 30 + T, 17);
      hud.roundRect(vw / 2 - 46, 42 + T, 92, 7, 3).fill(INK).roundRect(vw / 2 - 44, 44 + T, 88 * height(g.dist) / CLIMB, 3, 1).fill(YELLOW);
    }

    const tip = m.state === 'play' ? m.tip : null;
    this.drawTip(tip, land);
    if (m.state === 'play') {
      hud.circle(vw / 2, PAUSE_Y + T, 20).fill({ color: INK, alpha: 0.6 }).rect(vw / 2 - 7, PAUSE_Y + T - 8, 5, 16).rect(vw / 2 + 2, PAUSE_Y + T - 8, 5, 16).fill(WHITE);
      if (!tip && hpK(g.dist + 800) > 0 && hpK(g.dist + 250) < 0.5 && Math.floor(m.now / 250) % 2) this.txt(this.hudT, 'warn', t('hairpin'), vw / 2, PAUSE_Y + T + 42, Math.min(vw * 0.05, 22), YELLOW);
      if (g.needHint(450)) {
        // above the car, not at the bottom edge where the thumb rests; the arrow says it without words
        this.txt(this.hudT, 'hint', t('hint'), vw / 2, vh * (land ? 0.3 : 0.42), 24 + Math.sin(time * 10) * 2, YELLOW);
        const dir = -g.lane, cx = g.laneX(g.dist, g.lanePos) * m.zoom + dir * (34 + Math.sin(time * 10) * 5), cy = g.carY * m.zoom - 4;
        hud.poly([-18, -8, 2, -8, 2, -18, 22, 0, 2, 18, 2, 8, -18, 8].map((v, i) => i % 2 ? cy + v : cx + v * dir)).fill(YELLOW).stroke({ width: 3, color: INK, join: 'round' });
      }
    }
    if (m.banner && playing && !tip) { // a tip owns the top of the screen while it is up
      const b = m.banner, alpha = clamp(b.t * 2, 0, 1), k = 1 + 0.4 * ease(clamp((b.t - 2.3) / 0.3, 0, 1));
      const by = land ? vh * 0.4 : T + vh * 0.2; // lower in landscape, clear of the pause button and warnings
      this.txt(this.hudT, 'banner', b.s, vw / 2, by, Math.min(vw * 0.075, 32) * k, b.warn ? 0xff6b4a : YELLOW, 0.5, alpha, -0.05);
      if (b.sub) this.txt(this.hudT, 'bannerSub', b.sub, vw / 2, by + 36, Math.min(vw * 0.046, 18), WHITE, 0.5, alpha);
    }

    if (m.state === 'menu' || m.state === 'over' || m.state === 'pause') {
      menu.rect(0, 0, vw, vh).fill({ color: 0x0c0c14, alpha: 0.62 });
      const big = Math.min(vw * 0.09, 42, vh * 0.1), small = Math.min(vw * 0.042, 19, vh * 0.045);
      const at = (p: number, l: number) => vh * (land ? l : p); // y position: portrait, landscape
      const lines = (id: string, arr: string[], y0: number) => arr.forEach((s, i) => this.txt(this.menuT, id + i, s, vw / 2, y0 + i * small * (land ? 1.5 : 1.8), small));
      if (m.state === 'menu') {
        // no rules here: they are taught one at a time while driving
        this.txt(this.menuT, 'title', t('title'), vw / 2, at(0.24, 0.2), big * 1.15, 0xffb347, 0.5, 1, -0.04);
        m.menuLines.forEach((s, i) => this.txt(this.menuT, 'menuLine' + i, s, vw / 2, at(0.36, 0.36) + i * small * 1.7, small * (i ? 0.95 : 1.15), i ? WHITE : YELLOW));
      } else if (m.state === 'over') {
        this.txt(this.menuT, 'crash', t('crash'), vw / 2, at(0.14, 0.11), big, 0xff6b4a, 0.5, 1, -0.04);
        this.txt(this.menuT, 'final', t('score', { n: g.score }), vw / 2, at(0.23, 0.23), small * 1.5, m.newBest ? YELLOW : WHITE);
        lines('stat', m.overLines, at(0.31, 0.34));
      } else this.txt(this.menuT, 'paused', t('pause'), vw / 2, at(0.2, 0.16), big, WHITE, 0.5, 1, -0.04);
      m.buttons.forEach((b, i) => {
        if (b.primary) {
          const k = 1 + 0.03 * Math.sin(time * 4), w = b.w * k, h = b.h * k, x = b.x - (w - b.w) / 2, y = b.y - (h - b.h) / 2; // breathes to draw the eye
          menu.roundRect(x + 4, y + 6, w, h, h / 2).fill({ color: INK, alpha: 0.7 });
          menu.roundRect(x, y, w, h, h / 2).fill(YELLOW).stroke({ width: 4, color: INK });
          this.txt(this.menuT, 'btn' + i, b.label, b.x + b.w / 2, b.y + b.h / 2, small * 1.5 * k, WHITE, 0.5, 1, 0, b.w - 28);
        } else {
          menu.roundRect(b.x, b.y, b.w, b.h, 18).fill({ color: INK, alpha: 0.75 }).stroke({ width: 2, color: WHITE, alpha: 0.45 });
          this.txt(this.menuT, 'btn' + i, b.label, b.x + b.w / 2, b.y + b.h / 2, small * 0.85, WHITE, 0.5, 1, 0, b.w - 18);
        }
      });
    }
    for (const l of this.labels.values()) if (!l.used) l.text.visible = false;
  }
}
