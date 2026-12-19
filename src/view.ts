// The world scene: ground, road, scenery, traffic, fog and night. Reads the Game, never changes it.
import { Container, Graphics, RenderTexture, Sprite, Texture, TilingSprite, type Application } from 'pixi.js';
import { INK, type Art, type ArtSet } from './art';
import { biomeAt, BIOME, clamp, height, hpK, nightAt, type Game } from './game';

const GROUND = [[217, 197, 138], [154, 168, 79], [63, 107, 58], [233, 238, 242]]; // coast, vineyards, forest, snow
const hash = (i: number) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: number }

/** Sprites handed out in order every frame; whatever is not taken gets hidden. */
class Pool {
  private items: Sprite[] = [];
  private used = 0;
  constructor(private parent: Container, private blend?: 'erase') {}
  begin() { this.used = 0; }
  take(art: Art | Texture, x: number, y: number) {
    let s = this.items[this.used];
    if (!s) { s = new Sprite(); if (this.blend) s.blendMode = this.blend; this.items.push(s); this.parent.addChild(s); }
    this.used++;
    if (art instanceof Texture) { s.texture = art; s.anchor.set(0.5); } else { s.texture = art.tex; s.anchor.set(art.ax, art.ay); }
    s.position.set(x, y); s.rotation = 0; s.scale.set(1); s.alpha = 1; s.visible = true;
    return s;
  }
  end() { for (let i = this.used; i < this.items.length; i++) this.items[i].visible = false; }
}

export class View {
  readonly root = new Container();
  /** World zoom: a short (landscape) screen zooms out so enough road stays visible ahead. */
  Z = 1;
  private W = 0; private H = 0; private layers = 1;
  private world = new Container();
  private ground = new Sprite(Texture.WHITE);
  private dots: TilingSprite;
  private sea = new Graphics();
  private scenery: Pool;
  private road = new Graphics();
  private traffic: Pool;
  private player: Sprite;
  private fx = new Graphics();
  private fogTop = new Sprite(Texture.WHITE);
  private fogEdge: Sprite;
  private over = new Graphics();
  private nightScene = new Container();
  private nightDark = new Sprite(Texture.WHITE);
  private lights: Pool;
  private nightRT: RenderTexture | null = null;
  private nightSprite = new Sprite();
  private marks: Pool;

  constructor(private app: Application, private art: ArtSet) {
    this.dots = new TilingSprite({ texture: art.dots, width: 16, height: 16 });
    this.dots.alpha = 0.09;
    const sceneryLayer = new Container(), trafficLayer = new Container(), markLayer = new Container();
    this.scenery = new Pool(sceneryLayer); this.traffic = new Pool(trafficLayer); this.marks = new Pool(markLayer);
    this.player = new Sprite(art.player.tex); this.player.anchor.set(art.player.ax, art.player.ay);
    this.fogTop.tint = 0xeef2f6; this.fogEdge = new Sprite(art.fogEdge); this.fogEdge.tint = 0xeef2f6;
    this.world.addChild(this.ground, this.dots, this.sea, sceneryLayer, this.road, trafficLayer, this.player, this.fx, this.fogTop, this.fogEdge);
    this.nightDark.tint = 0x080c28;
    this.nightScene.addChild(this.nightDark);
    this.lights = new Pool(this.nightScene, 'erase');
    this.root.addChild(this.world, this.nightSprite, this.over, markLayer);
  }

  resize(vw: number, vh: number, game: Game) {
    this.Z = Math.min(1, vh / 620);
    this.W = vw / this.Z; this.H = vh / this.Z;
    game.setView(this.W, this.H, vw > vh);
    this.root.scale.set(this.Z);
    this.layers = Math.max(1, Math.ceil((this.W / 2 + game.amp - game.road / 2 - 30) / 130)); // scenery bands needed to fill the width
    for (const s of [this.ground, this.nightDark]) { s.position.set(-40); s.width = this.W + 80; s.height = this.H + 80; }
    this.dots.position.set(-40); this.dots.width = this.W + 80; this.dots.height = this.H + 80;
    this.nightRT?.destroy(true);
    this.nightRT = RenderTexture.create({ width: this.W, height: this.H, resolution: 0.5 });
    this.nightSprite.texture = this.nightRT;
  }

  private seaW(d: number) { return this.W * 0.14 * clamp(1 - (height(d) - 3500) / 1500, 0, 1); }

  private drawScenery(g: Game, sy: (d: number) => number) {
    const a = this.art;
    this.scenery.begin();
    for (let L = this.layers - 1; L >= 0; L--) {
      for (let i = Math.ceil((g.dist + this.H) / 30); i * 30 > g.dist - 250; i--) {
        const k = i + L * 4000, d = i * 30, h = hash(k), h2 = hash(k + 999), side = ((i + L) & 1) ? 1 : -1;
        const x = g.cx(d) + side * (g.road / 2 + 34 + (L + h) * 130);
        if (x < this.seaW(d) + 16) continue;
        const b = biomeAt(d);
        const art = b === 0 ? (h2 < 0.45 ? a.palm : h2 < 0.7 ? a.bush : h2 < 0.8 ? a.pebble : null)
          : b === 1 ? (h2 < 0.18 ? a.house : h2 < 0.8 ? a.vines : a.olive)
          : b === 2 ? a.pine : h2 < 0.75 ? a.pineSnow : a.rock;
        if (!art) continue;
        const s = this.scenery.take(art, x, sy(d));
        s.scale.set(0.85 + hash(k + 7) * 0.5);
        if (art === a.palm) s.rotation = h * 6;
      }
    }
    this.scenery.end();
  }

  private drawSea(g: Game, time: number) {
    const s = this.sea.clear();
    if (this.seaW(g.dist - this.H) <= 0 && this.seaW(g.dist + this.H) <= 0) return;
    const shore = (off: number) => {
      const pts = [-40, -40];
      for (let y = -40; y <= this.H + 40; y += 20) { const d = g.dist + g.carY - y, w = this.seaW(d); pts.push(w > 0 ? w + Math.sin(d / 40) * 4 + off : -40, y); }
      return pts;
    };
    s.poly([...shore(12), -40, this.H + 40]).fill({ color: 0x785a28, alpha: 0.2 });
    s.poly([...shore(0), -40, this.H + 40]).fill(0x3aa0d8).stroke({ width: 3, color: INK, join: 'round' });
    for (const [off, alpha] of [[-5, 0.9], [-18, 0.4]] as const) {
      const p = shore(off + Math.sin(time * 2 + off) * 3);
      s.moveTo(p[2], p[3]);
      for (let i = 4; i < p.length; i += 2) s.lineTo(p[i], p[i + 1]);
      s.stroke({ width: 3, color: 0xffffff, alpha });
    }
  }

  private drawRoad(g: Game, sy: (d: number) => number) {
    const r = this.road.clear(), road = g.road;
    // ponytail: the ribbon is re-tessellated every frame; switch to a MeshRope if phones show it in a profile
    const path = () => { r.moveTo(g.cx(g.dist + g.carY + 40), -40); for (let y = -30; y <= this.H + 40; y += 10) r.lineTo(g.cx(g.dist + g.carY - y), y); };
    // dashes are placed by world distance, so they stay glued to the road on curves
    const dashes = (period: number, len: number, hairpinOnly: boolean) => {
      for (let n = Math.floor((g.dist - this.H) / period); n * period < g.dist + this.H; n++) {
        const a = n * period;
        if (hairpinOnly && hpK(a) < 0.15) continue;
        r.moveTo(g.cx(a), sy(a)).lineTo(g.cx(a + len), sy(a + len));
      }
    };
    path(); r.stroke({ width: road + 20, color: INK, join: 'round' });
    path(); r.stroke({ width: road + 12, color: 0xe6dfc6, join: 'round' });
    dashes(28, 14, true); r.stroke({ width: road + 12, color: 0xe2483c }); // red-white kerb marks a hairpin
    path(); r.stroke({ width: road - 2, color: 0xf6f6f6, join: 'round' });
    path(); r.stroke({ width: road - 10, color: 0x4b4b52, join: 'round' });
    dashes(44, 22, false); r.stroke({ width: 5, color: 0xffffff });
    for (const k of g.skids) { const x = g.laneX(k.d, k.l), y = sy(k.d); r.rect(x - 14, y + 12, 4, 10).rect(x + 10, y + 12, 4, 10); }
    r.fill({ color: 0x141416, alpha: 0.3 });
  }

  draw(g: Game, now: number, shake: { x: number; y: number }, parts: Particle[]) {
    const time = now / 1000, a = this.art, sy = (d: number) => g.carY - (d - g.dist);
    this.world.position.set(shake.x, shake.y);

    const hh = height(g.dist) / BIOME, bi = Math.min(3, Math.floor(hh)), bf = bi < 3 ? clamp((hh - bi - 0.8) / 0.2, 0, 1) : 0;
    const A = GROUND[bi], B = GROUND[Math.min(3, bi + 1)], mix = (k: number) => Math.round(A[k] + (B[k] - A[k]) * bf);
    this.ground.tint = (mix(0) << 16) | (mix(1) << 8) | mix(2);
    this.dots.tilePosition.y = g.dist;

    this.drawSea(g, time);
    this.drawScenery(g, sy);
    this.drawRoad(g, sy);

    this.traffic.begin(); this.marks.begin();
    const nt = nightAt(g.dist), over = this.over.clear();
    for (const o of g.objs) {
      const x = g.laneX(o.d, o.lane), y = sy(o.d);
      if (y < -80 || y > this.H + 80) continue;
      if (o.t === 'orange') this.traffic.take(a.orange, x, y).scale.set(1 + Math.sin(time * 5 + o.d) * 0.1);
      else if (o.t === 'car') {
        const ang = g.slopeAt(o.d) + Math.PI, co = Math.cos(ang), si = Math.sin(ang);
        this.traffic.take(a.oncoming, x, y).rotation = ang;
        // headlights are drawn above fog and darkness: they are the warning
        for (const lx of [-9, 9]) {
          const hx = x + lx * co + 28 * si, hy = y + lx * si - 28 * co;
          over.circle(hx, hy, 9).fill({ color: 0xfff0aa, alpha: 0.35 }).circle(hx, hy, 4).fill(0xfff6c9);
        }
      } else if (o.t === 'truck') {
        this.traffic.take(a.truck, x, y).rotation = g.slopeAt(o.d);
        if (nt > 0.3) over.circle(x - 11, y + 45, 4).circle(x + 11, y + 45, 4).fill(0xff3b30);
      } else {
        this.traffic.take(a.ram, x, y).rotation = o.t === 'walker' ? o.dir * Math.PI / 2 : Math.PI;
        if (o.t === 'walker' && o.lane !== o.target && o.d - g.dist < 520 && Math.floor(now / 120) % 2) this.marks.take(a.bang, x, y - 40);
      }
    }
    this.traffic.end(); this.marks.end();

    const px = g.laneX(g.dist, g.lanePos), pang = g.slopeAt(g.dist) + (g.lane - g.lanePos) * 0.25 + g.crashAng;
    this.player.position.set(px, g.carY); this.player.rotation = pang;
    this.player.visible = g.invuln <= 0 || Math.floor(now / 80) % 2 === 1;

    const fx = this.fx.clear();
    for (const q of parts) fx.rect(q.x - 3, q.y - 3, 6, 6).fill({ color: q.color, alpha: clamp(q.life * 2, 0, 1) });
    const rush = clamp((g.speed - 460) / 260, 0, 0.5); // comic speed lines along the edges
    if (rush > 0 && g.alive) {
      for (let i = 0; i < 8; i++) {
        const x = (i & 1) ? this.W - 8 - hash(i) * this.W * 0.1 : 8 + hash(i) * this.W * 0.1, y = (time * (700 + i * 60) + i * 173) % (this.H + 240) - 120;
        fx.moveTo(x, y).lineTo(x, y + 70 + hash(i + 3) * 70);
      }
      fx.stroke({ width: 3, color: 0xffffff, alpha: rush, cap: 'round' });
    }

    const fog = hpK(g.dist + 250);
    this.fogTop.visible = this.fogEdge.visible = fog > 0.01;
    this.fogTop.alpha = this.fogEdge.alpha = 0.97 * fog;
    this.fogTop.position.set(-40, -40); this.fogTop.width = this.W + 80; this.fogTop.height = g.carY - 400 + 40;
    this.fogEdge.position.set(-40, g.carY - 400); this.fogEdge.width = this.W + 80; this.fogEdge.height = 180;

    const snow = clamp((height(g.dist) - BIOME * 3 + 1000) / 1500, 0, 1);
    if (snow > 0) {
      for (let i = 0; i < 50 * this.layers; i++)
        over.rect((hash(i) * this.W + Math.sin(time + i) * 12 + this.W) % this.W, (hash(i + 50) * this.H + time * (60 + hash(i + 9) * 80) + g.dist * 0.3) % this.H, 3, 3);
      over.fill({ color: 0xffffff, alpha: 0.85 * snow });
    }

    this.nightSprite.visible = nt > 0.01;
    if (nt > 0.01 && this.nightRT) {
      // darkness is a texture with holes erased where headlights and oranges shine
      this.lights.begin();
      const cone = this.lights.take(a.cone, px, g.carY - 24); cone.anchor.set(0.5, 1); cone.width = 280; cone.height = 380; cone.rotation = pang;
      const halo = this.lights.take(a.glow, px, g.carY); halo.width = halo.height = 150; halo.alpha = 0.8;
      for (const o of g.objs) {
        const x = g.laneX(o.d, o.lane), y = sy(o.d);
        if (y < -80 || y > this.H + 80 || o.t === 'ram' || o.t === 'walker') continue;
        const s = this.lights.take(a.glow, x, y), size = o.t === 'orange' ? 48 : o.t === 'car' ? 100 : 112;
        s.width = s.height = size; s.alpha = o.t === 'orange' ? 0.7 : 0.55;
        if (o.t === 'car') { const c = this.lights.take(a.cone, x, y + 24); c.anchor.set(0.5, 1); c.width = 180; c.height = 260; c.rotation = g.slopeAt(o.d) + Math.PI; }
      }
      this.lights.end();
      this.app.renderer.render({ container: this.nightScene, target: this.nightRT, clear: true, clearColor: [0, 0, 0, 0] });
      this.nightSprite.alpha = 0.84 * nt;
    }
  }
}
