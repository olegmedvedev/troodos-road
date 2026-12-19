// Comic-style art drawn in code: flat colours, thick ink outlines. Everything is rasterised
// once into textures at startup, so a frame only moves sprites around.
import { Graphics, Texture, type Renderer } from 'pixi.js';

export const INK = 0x1b1b22;
const TAU = Math.PI * 2;
const ink = (width = 3) => ({ width, color: INK, join: 'round' as const });

export interface Art { tex: Texture; ax: number; ay: number }
export type ArtSet = ReturnType<typeof createArt>;

function car(g: Graphics, color: number) {
  g.roundRect(-11, -22, 32, 58, 9).fill({ color: 0, alpha: 0.25 });
  for (const wy of [-21, 11]) g.rect(-18, wy, 6, 12).rect(12, wy, 6, 12);
  g.fill(INK);
  g.roundRect(-15, -28, 30, 56, 8).fill(color).stroke(ink());
  g.roundRect(-12, -25, 7, 50, 4).fill({ color: 0xffffff, alpha: 0.25 });
  g.roundRect(-11, -15, 22, 35, 5).fill(0x2b3d4f).stroke(ink(2));
  g.roundRect(-10, -5, 20, 15, 3).fill(color).stroke(ink(2));
  g.poly([-8, -12, -2, -12, -6, -7, -9, -7]).fill({ color: 0xffffff, alpha: 0.55 });
  g.rect(-12, -28, 7, 4).rect(5, -28, 7, 4).fill(0xfff6c9);
  g.rect(-12, 24, 7, 4).rect(5, 24, 7, 4).fill(0xff3b30);
}

function truck(g: Graphics) {
  g.roundRect(-13, -41, 36, 92, 6).fill({ color: 0, alpha: 0.25 });
  g.roundRect(-17, -22, 34, 68, 4).fill(0xc9974f).stroke(ink());
  for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) g.circle(-8 + k * 16, -12 + r * 15, 6).fill(0xf5921e).stroke(ink(1.5));
  g.roundRect(-16, -46, 32, 23, 5).fill(0xf4f4f4).stroke(ink());
  g.rect(-12, -42, 24, 8).fill(0x7fc4e0).stroke(ink(1.5));
  g.rect(-15, 42, 8, 4).rect(7, 42, 8, 4).fill(0xff3b30);
}

function ram(g: Graphics) {
  g.ellipse(4, 6, 13, 19).fill({ color: 0, alpha: 0.22 });
  g.ellipse(0, 2, 12, 18).fill(0x9a6236).stroke(ink());
  g.ellipse(0, 9, 6, 7).fill(0xe9dcbb);
  g.circle(0, -16, 7.5).fill(0x5e3a22).stroke(ink());
  for (const [w, color] of [[7.5, INK], [3.5, 0xf3e8cb]] as const) {
    g.moveTo(-8 + 6 * Math.cos(-1.2), -16 + 6 * Math.sin(-1.2)).arc(-8, -16, 6, -1.2, 2.6).stroke({ width: w, color, cap: 'round' });
    g.moveTo(8 + 6 * Math.cos(0.54), -16 + 6 * Math.sin(0.54)).arc(8, -16, 6, 0.54, 4.34).stroke({ width: w, color, cap: 'round' });
  }
}

function orange(g: Graphics) {
  g.circle(0, 0, 19).fill({ color: 0xffd35a, alpha: 0.35 });
  g.circle(0, 0, 11).fill(0xf5921e).stroke(ink());
  g.circle(-3.5, -3.5, 3.2).fill(0xffd08a);
  g.poly([1, -10, 9, -17, 11, -11]).fill(0x45a03c).stroke(ink(1.5));
}

function heart(g: Graphics) {
  g.moveTo(0, 9).bezierCurveTo(-17, -4, -6, -15, 0, -5).bezierCurveTo(6, -15, 17, -4, 0, 9).fill(0xff4d4d).stroke(ink(2.5));
}

function palm(g: Graphics) {
  g.ellipse(6, 8, 17, 12).fill({ color: 0, alpha: 0.18 });
  for (let k = 0; k < 7; k++) {
    const a = k * TAU / 7, c = Math.cos(a), s = Math.sin(a);
    g.poly([0, 0, c * 12 - s * 5, s * 12 + c * 5, c * 23, s * 23, c * 12 + s * 5, s * 12 - c * 5]).fill(k & 1 ? 0x4f9a3c : 0x6bbb4c).stroke(ink(2));
  }
  g.circle(0, 0, 4.5).fill(0x8a6234).stroke(ink(2));
}
function blob(g: Graphics, r: number, dark: number, light: number) {
  g.ellipse(r * 0.35, r * 0.45, r * 1.05, r * 0.8).fill({ color: 0, alpha: 0.18 });
  g.circle(0, 0, r).fill(dark).stroke(ink(2.5));
  g.circle(-r * 0.3, -r * 0.3, r * 0.5).fill(light);
}
function house(g: Graphics) {
  g.rect(-15, -9, 38, 28).fill({ color: 0, alpha: 0.2 });
  g.rect(-19, -14, 38, 28).fill(0xf7efdc).stroke(ink());
  g.rect(-17, -12, 34, 12).fill(0xdc6a45);
  g.rect(-17, 0, 34, 12).fill(0xb94f30);
  g.moveTo(-17, 0).lineTo(17, 0).stroke(ink(2));
  g.rect(7, -9, 6, 6).fill(0x8a3a24).stroke(ink(1.5));
}
function vines(g: Graphics) {
  for (let r = 0; r < 3; r++) {
    g.rect(-22, -12 + r * 10, 44, 4).fill({ color: 0x6e5028, alpha: 0.4 });
    for (let k = 0; k < 4; k++) g.circle(-18 + k * 12, -10 + r * 10, 4.5).fill((k + r) & 1 ? 0x5f8f2f : 0x78ad3a).stroke(ink(1.5));
  }
}
function pine(g: Graphics, snowy: boolean) {
  g.ellipse(7, 5, 16, 8).fill({ color: 0, alpha: 0.2 });
  const greens = snowy ? [0x2f5642, 0x38654d, 0x427458] : [0x27502d, 0x2f6336, 0x3c7a44];
  for (let j = 0; j < 3; j++) {
    const w = 17 - j * 4, y = -j * 10;
    g.poly([0, y - 20, w, y, -w, y]).fill(greens[j]).stroke(ink(2.5));
    if (snowy) g.poly([0, y - 20, (8 - j * 2) * 0.9, y - 9, -(8 - j * 2) * 0.9, y - 9]).fill(0xffffff);
  }
}
function rock(g: Graphics) {
  g.ellipse(3, 7, 14, 5).fill({ color: 0, alpha: 0.2 });
  g.poly([-12, 6, -6, -8, 7, -6, 12, 6]).fill(0x9aa3ab).stroke(ink(2.5));
  g.poly([-6, -8, 7, -6, 2, -1, -7, -2]).fill(0xffffff);
}
function bang(g: Graphics) {
  g.roundRect(-4, -14, 8, 17, 3).fill(0xffd23a).stroke(ink(2.5));
  g.circle(0, 10, 4).fill(0xffd23a).stroke(ink(2.5));
}
function burst(g: Graphics) {
  const pts: number[] = [];
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24, r = i & 1 ? 62 : 100 - (i % 3) * 8; pts.push(Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.8); }
  g.poly(pts).fill(0xffe14a).stroke(ink(6));
}

function canvasTex(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('2D canvas is unavailable');
  paint(c);
  return Texture.from(canvas);
}

export function createArt(renderer: Renderer) {
  const make = (draw: (g: Graphics) => void): Art => {
    const g = new Graphics();
    draw(g);
    const b = g.getLocalBounds();
    const tex = renderer.generateTexture({ target: g, resolution: 2, antialias: true });
    g.destroy();
    return { tex, ax: -b.x / b.width, ay: -b.y / b.height };
  };
  return {
    player: make(g => car(g, 0xe8392b)), oncoming: make(g => car(g, 0x2f7be0)), truck: make(truck),
    ram: make(ram), orange: make(orange), heart: make(heart), bang: make(bang), burst: make(burst),
    palm: make(palm), bush: make(g => blob(g, 8, 0x8fa04e, 0xb4c56e)), pebble: make(g => { g.circle(0, 0, 4).fill(0xc2ad74).stroke(ink(1.5)); }),
    house: make(house), vines: make(vines), olive: make(g => blob(g, 11, 0x7d9a5a, 0xa3be7a)),
    pine: make(g => pine(g, false)), pineSnow: make(g => pine(g, true)), rock: make(rock),
    /** Halftone dots, tiled over the ground. */
    dots: canvasTex(18, 18, c => { c.fillStyle = '#000'; for (const [x, y] of [[4.5, 4.5], [13.5, 13.5]]) { c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); } }),
    /** Soft round light, used to punch holes in the night. */
    glow: canvasTex(128, 128, c => {
      const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    }),
    /** Headlight cone, pointing up from the bottom centre. */
    cone: canvasTex(256, 256, c => {
      const gr = c.createRadialGradient(128, 256, 8, 128, 256, 256);
      gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(118, 256); c.lineTo(0, 0); c.lineTo(256, 0); c.lineTo(138, 256); c.fill();
    }),
    /** Opaque at the top, clear at the bottom: the lower edge of the fog bank. */
    fogEdge: canvasTex(4, 64, c => {
      const gr = c.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 4, 64);
    }),
  };
}
