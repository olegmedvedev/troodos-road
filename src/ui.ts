// HUD, banners, comic bubbles and menus, drawn in screen pixels on top of the world.
import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { INK, type Art, type ArtSet } from './art';
import { CLIMB, clamp, height, hpK, lapOf, lapPos, type Game } from './game';
import { t } from './i18n';

export type State = 'menu' | 'play' | 'pause' | 'crash' | 'over';
export interface ButtonDef { label: string; act: () => void }
export interface Button extends ButtonDef { x: number; y: number; w: number; h: number }
export interface Pop { x: number; y: number; s: string; color: number; life: number }
export interface Bubble { x: number; y: number; s: string; age: number }
export interface Banner { s: string; sub: string; t: number; warn: boolean }
/** A rule explained in play: comic caption box with a picture of what it is about. */
export interface Tip { text: string; icon: Art; age: number }
export const TIP_SECONDS = 3.6;
export interface UiModel {
  state: State; game: Game; now: number; best: number; newBest: boolean; canRetry: boolean; canPersist: boolean;
  pops: Pop[]; bubbles: Bubble[]; banner: Banner | null; tip: Tip | null; hudPop: number; scorePop: number; flash: number; buttons: Button[];
}

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
const YELLOW = 0xffd23a, WHITE = 0xffffff;
const ease = (v: number) => v * v;

export function layoutButtons(state: State, vw: number, vh: number, defs: ButtonDef[]): Button[] {
  const land = vw > vh, cols = !land ? 1 : state === 'pause' ? 2 : 3;
  const w = land ? Math.min(vw * 0.28, 230) : Math.min(vw * 0.7, 280), x = (vw - cols * w - (cols - 1) * 12) / 2;
  const rows = Math.ceil(defs.length / cols);
  const y0 = state === 'pause' ? vh * (land ? 0.36 : 0.34) : vh - rows * 54 - 12;
  return defs.map((b, i) => ({ ...b, x: x + (i % cols) * (w + 12), y: y0 + Math.floor(i / cols) * 54, w, h: 44 }));
}

interface Label { text: Text; base: number; str: string; color: number; used: boolean }

export class Ui {
  readonly root = new Container();
  private vw = 0; private vh = 0;
  private hudG = new Graphics(); private hudT = new Container();
  private menuG = new Graphics(); private menuT = new Container();
  private bubbleLayer = new Container();
  private tipBox = new Container(); private tipG = new Graphics(); private tipIcon = new Sprite();
  private tipText = new Text({ text: '', style: { fontFamily: FONT, fontWeight: '800', fontSize: 17, fill: INK, wordWrap: true, wordWrapWidth: 200, lineHeight: 21 } });
  private tipKey = '';
  private labels = new Map<string, Label>();
  private sprites = new Map<string, Sprite>();

  constructor(private art: ArtSet) {
    this.tipBox.addChild(this.tipG, this.tipIcon, this.tipText);
    this.root.addChild(this.hudG, this.bubbleLayer, this.hudT, this.tipBox, this.menuG, this.menuT);
  }

  resize(vw: number, vh: number) {
    this.vw = vw; this.vh = vh;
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
    // portrait: under the HUD; landscape: beside the road, where it hides nothing
    const w = land ? Math.min(this.vw * 0.3, 250) : Math.min(this.vw - 28, 350);
    const key = tip.text + w;
    if (key !== this.tipKey) { // re-wrapping text is slow, do it only when the caption changes
      this.tipKey = key;
      this.tipText.style.wordWrapWidth = w - 78; this.tipText.text = tip.text;
      const h = Math.max(60, this.tipText.height + 22);
      this.tipG.clear()
        .roundRect(5, 6, w, h, 10).fill({ color: INK, alpha: 0.55 })
        .roundRect(0, 0, w, h, 10).fill(0xfff3c2).stroke({ width: 4, color: INK })
        .circle(34, h / 2, 23).fill(0xffffff).stroke({ width: 3, color: INK });
      this.tipIcon.texture = tip.icon.tex; this.tipIcon.anchor.set(0.5);
      this.tipIcon.scale.set(34 / Math.max(tip.icon.tex.width, tip.icon.tex.height));
      this.tipIcon.position.set(34, h / 2);
      this.tipText.position.set(66, (h - this.tipText.height) / 2);
      this.tipBox.pivot.set(w / 2, h / 2);
    }
    const k = Math.min(1, tip.age / 0.15);
    this.tipBox.scale.set(1 + 0.25 * Math.sin(k * Math.PI)); // pops in with overshoot
    this.tipBox.alpha = clamp((TIP_SECONDS - tip.age) * 3, 0, 1);
    this.tipBox.rotation = -0.025;
    this.tipBox.position.set(land ? 16 + w / 2 : this.vw / 2, land ? this.vh * 0.5 : this.vh * 0.34);
  }

  draw(m: UiModel) {
    const { vw, vh } = this, g = m.game, time = m.now / 1000, land = vw > vh;
    for (const l of this.labels.values()) { l.used = false; }
    for (const s of this.sprites.values()) s.visible = false;
    const hud = this.hudG.clear(), menu = this.menuG.clear();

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

    hud.roundRect(8, 19, 88, 36, 18).roundRect(vw - 104, 19, 96, 36, 18).fill({ color: INK, alpha: 0.6 }).stroke({ width: 2.5, color: INK });
    this.sprite(this.hudT, 'orange', this.art.orange, 27, 37, 0.95 * (1 + 0.35 * ease(m.hudPop)));
    this.txt(this.hudT, 'oranges', String(g.oranges), 46, 38, 22 * (1 + 0.25 * ease(m.hudPop)), WHITE, 0);
    if (g.oranges >= g.lifeCost) this.sprite(this.hudT, 'heart', this.art.heart, 27, 74, 1 + 0.08 * Math.sin(time * 6));
    this.txt(this.hudT, 'score', String(g.score), vw - 18, 38, 22 * (1 + 0.25 * ease(m.scorePop)), WHITE, 1);
    if (g.mult > 1) this.txt(this.hudT, 'mult', '×' + g.mult, vw - 18, 70, 22, YELLOW, 1, 1, -0.1);
    this.txt(this.hudT, 'alt', (lapPos(g.dist) < CLIMB ? '▲ ' : '▼ ') + t('metres', { n: g.altitude }), vw / 2, 30, 15);
    hud.roundRect(vw / 2 - 46, 42, 92, 7, 3).fill(INK).roundRect(vw / 2 - 44, 44, 88 * height(g.dist) / CLIMB, 3, 1).fill(YELLOW);

    if (m.state === 'play') {
      hud.circle(vw / 2, 76, 16).fill({ color: INK, alpha: 0.6 }).rect(vw / 2 - 6, 69, 4, 14).rect(vw / 2 + 2, 69, 4, 14).fill(WHITE);
      if (hpK(g.dist + 800) > 0 && hpK(g.dist + 250) < 0.5 && Math.floor(m.now / 250) % 2) this.txt(this.hudT, 'warn', t('hairpin'), vw / 2, 114, Math.min(vw * 0.05, 22), YELLOW);
      if (g.needHint(450)) this.txt(this.hudT, 'hint', t('hint'), vw / 2, vh * 0.92, 22 + Math.sin(time * 10) * 2, YELLOW);
    }
    this.drawTip(m.state === 'play' ? m.tip : null, land);
    if (m.banner && (m.state === 'play' || m.state === 'crash')) { // menus have their own text; a banner behind them is noise
      const b = m.banner, alpha = clamp(b.t * 2, 0, 1), k = 1 + 0.4 * ease(clamp((b.t - 2.3) / 0.3, 0, 1));
      const by = vh * (land ? 0.4 : 0.2); // lower in landscape, clear of the pause button and warnings
      this.txt(this.hudT, 'banner', b.s, vw / 2, by, Math.min(vw * 0.075, 32) * k, b.warn ? 0xff6b4a : YELLOW, 0.5, alpha, -0.05);
      if (b.sub) this.txt(this.hudT, 'bannerSub', b.sub, vw / 2, by + 36, Math.min(vw * 0.042, 17), WHITE, 0.5, alpha);
    }

    if (m.state === 'menu' || m.state === 'over' || m.state === 'pause') {
      menu.rect(0, 0, vw, vh).fill({ color: 0x0c0c14, alpha: 0.62 });
      const big = Math.min(vw * 0.09, 42, vh * 0.1), small = Math.min(vw * 0.042, 19, vh * 0.045);
      const at = (p: number, l: number) => vh * (land ? l : p); // y position: portrait, landscape
      const lines = (id: string, arr: string[], y0: number) => arr.forEach((s, i) => this.txt(this.menuT, id + i, s, vw / 2, y0 + i * small * (land ? 1.5 : 1.8), small));
      const pulse = small * 1.3 + Math.sin(time * 4) * 1.5;
      if (m.state === 'menu') {
        this.txt(this.menuT, 'title', t('title'), vw / 2, at(0.26, 0.2), big * 1.15, 0xffb347, 0.5, 1, -0.04);
        // no rules here: they are taught one at a time while driving
        if (m.best) this.txt(this.menuT, 'best', t('best', { n: m.best }), vw / 2, at(0.4, 0.4), small * 1.2, YELLOW);
        else if (!m.canPersist) this.txt(this.menuT, 'noSave', t('noSave'), vw / 2, at(0.4, 0.4), small * 0.85, 0xff9a8a);
        this.txt(this.menuT, 'tap', t('tapStart'), vw / 2, at(0.52, 0.58), pulse * 1.15);
      } else if (m.state === 'over') {
        this.txt(this.menuT, 'crash', t('crash'), vw / 2, at(0.17, 0.13), big, 0xff6b4a, 0.5, 1, -0.04);
        if (m.newBest) this.txt(this.menuT, 'newBest', t('newBest'), vw / 2, at(0.25, 0.23), small * 1.2 + Math.sin(time * 6) * 1.5, YELLOW);
        this.txt(this.menuT, 'final', t('score', { n: g.score }), vw / 2, at(0.32, 0.32), small * 1.4);
        lines('stat', [t('best', { n: m.best }), t('lapAlt', { lap: lapOf(g.dist) + 1, alt: g.altitude }), t('stats', { n: g.oranges, m: g.nearMisses })], at(0.4, 0.42));
        if (m.canRetry) this.txt(this.menuT, 'retry', t('tapRetry'), vw / 2, at(0.62, 0.7), pulse);
      } else this.txt(this.menuT, 'paused', t('pause'), vw / 2, at(0.24, 0.2), big, WHITE, 0.5, 1, -0.04);
      m.buttons.forEach((b, i) => {
        menu.roundRect(b.x + 3, b.y + 4, b.w, b.h, 22).fill({ color: INK, alpha: 0.6 });
        menu.roundRect(b.x, b.y, b.w, b.h, 22).fill(0xffd23a).stroke({ width: 3, color: INK });
        this.txt(this.menuT, 'btn' + i, b.label, b.x + b.w / 2, b.y + b.h / 2, small, WHITE, 0.5, 1, 0, b.w - 20);
      });
    }
    for (const l of this.labels.values()) if (!l.used) l.text.visible = false;
  }
}
