// Pure simulation: no DOM, no rendering. Everything visual or audible reacts to emitted events.

export const BIOME = 6000, CLIMB = BIOME * 4, LAP = CLIMB * 2, TOP = 1952, LIFE = 15;
export const REACH = { car: 50, truck: 66, ram: 34, walker: 34, orange: 40 } as const;
/** Seconds between leaving a lane and its obstacle passing for the dodge to count as a close call. */
const NEAR_WINDOW = 0.18;
/** Share of speed shed at night and inside foggy hairpins. */
const BLIND_SLOWDOWN = 0.15;
const HAIRPIN0 = BIOME * 3 + 1500, HAIRPIN_STEP = 4500;

export type Kind = keyof typeof REACH;
export type Feature = 'car' | 'walker' | 'truck' | 'hairpin' | 'convoy' | 'herd';
interface Base { d: number; lane: number; v: number; dead?: boolean; passed?: boolean }
/** dir: crossing direction, target: lane it stops in, wr: lanes per second. */
export type Walker = Base & { t: 'walker'; dir: number; target: number; wr: number };
export type Obj = (Base & { t: Exclude<Kind, 'walker'> }) | Walker;
export type GameEvent =
  | { type: 'orange'; points: number; streak: number; multUp: number }
  | { type: 'near'; points: number }
  | { type: 'save'; cost: number; next: number }
  | { type: 'crash'; by: Kind }
  | { type: 'streakLost' | 'switch' | 'summit' }
  | { type: 'biome'; biome: number }
  | { type: 'lap'; lap: number }
  | { type: 'unlock'; feature: Feature };

// Obstacles are introduced one biome at a time, so difficulty is not only speed.
const UNLOCK_AT = { car: BIOME, walker: BIOME * 1.5, truck: BIOME * 2 };
const BAIT_AT = BIOME * 0.5;
// Later variations keep something new arriving through the night descent, after every basic obstacle is known.
const LATE_AT = { convoy: CLIMB + 3000, herd: CLIMB + 9000 };
/** A returning player skips most of the gentle introduction: the basics unlock this much sooner. */
const VETERAN = 0.4;
type Row = Exclude<Kind, 'orange'> | 'convoy' | 'herd';

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lapPos = (d: number) => ((d % LAP) + LAP) % LAP;
export const height = (d: number) => { const p = lapPos(d); return p < CLIMB ? p : LAP - p; };
export const lapOf = (d: number) => Math.floor(Math.max(0, d) / LAP);
export const biomeAt = (d: number) => clamp(Math.floor(height(d) / BIOME), 0, 3);
export const nightAt = (d: number) => { const p = lapPos(d); return clamp((p - CLIMB) / 2000, 0, 1) * clamp((LAP - p) / 2000, 0, 1); };
const hpC = (d: number) => HAIRPIN0 + Math.max(0, Math.round((d - HAIRPIN0) / HAIRPIN_STEP)) * HAIRPIN_STEP;
/** 0..1: how deep inside a hairpin the road is at distance d. */
export function hpK(d: number) {
  const t = clamp(1 - Math.abs(d - hpC(d)) / 500, 0, 1);
  return t * t * (3 - 2 * t);
}

export class Game {
  // view, in world units
  W = 375; H = 812; road = 187; amp = 66; carY = 633;

  dist = 0; speed = 280; lane = -1; lanePos = -1; // left-hand traffic: our lane is the left one
  objs: Obj[] = []; skids: { d: number; l: number }[] = [];
  oranges = 0; points = 0; streak = 0; lifeCost = LIFE; invuln = 0; nearMisses = 0; taps = 0;
  alive = true; crashAng = 0;
  private nextD = 900; private noCar = 0; private clock = 0; private lastSwitch = -9;
  private lastBiome = 0; private wasUp = true; private firstRow = true;
  private introduced = new Set<Feature>();

  private early: number;

  constructor(private emit: (e: GameEvent) => void = () => {}, private rnd: () => number = Math.random, veteran = false) {
    this.early = veteran ? VETERAN : 1;
    for (let i = 0; i < 4; i++) this.orange(320 + i * 80, -1);
  }

  setView(W: number, H: number, landscape: boolean) {
    this.W = W; this.H = H;
    this.road = Math.min(W * 0.5, 220);
    this.amp = Math.min(130, Math.max(0, (W - this.road) / 2 - 24));
    this.carY = H * (landscape ? 0.84 : 0.78);
  }

  cx(d: number) {
    const k = hpK(d);
    return this.W / 2 + this.amp * ((1 - k) * (0.7 * Math.sin(d / 310) + 0.3 * Math.sin(d / 130)) + k * Math.sin((d - hpC(d)) / 85));
  }
  laneX(d: number, l: number) { return this.cx(d) + l * this.road / 4; }
  slopeAt(d: number) { return Math.atan((this.cx(d + 10) - this.cx(d)) / 10); }
  get score() { return Math.floor(this.dist / 25) + this.points; } // staying alive is worth about a third of a good run
  get mult() { return Math.min(5, 1 + Math.floor(this.streak / 5)); }
  get altitude() { return Math.round(height(this.dist) / CLIMB * TOP); }

  /** Seconds between rows: generous on the coast, tightens toward the summit, then a little more every lap. */
  private gapK() {
    return Math.max(0.34, 1 - 0.46 * clamp(this.dist / CLIMB, 0, 1) - 0.08 * clamp((this.dist - CLIMB) / CLIMB, 0, 1) - lapOf(this.dist) * 0.02);
  }
  private targetSpeed() {
    const base = 280 + Math.min(280, this.dist / 85) + clamp((this.dist - CLIMB) / 300, 0, 120) + lapOf(this.dist) * 25;
    // the car eases off where the driver cannot see far: it gives back the reaction time that darkness and fog take away
    return base * (1 - BLIND_SLOWDOWN * Math.max(nightAt(this.dist), hpK(this.dist + 250)));
  }

  /** A newcomer who has not tapped yet and is about to hit something in their lane. */
  needHint(range: number) {
    return this.taps === 0 && this.objs.some(o => o.t !== 'orange' && o.d > this.dist && o.d - this.dist < range && Math.abs(o.lane - this.lane) < 0.9);
  }

  tap() {
    if (!this.alive) return;
    this.lane = -this.lane; this.lastSwitch = this.clock; this.taps++;
    this.emit({ type: 'switch' });
  }

  private orange(d: number, l: number) { this.objs.push({ d, lane: l, t: 'orange', v: 0 }); }
  private rndLane() { return this.rnd() < 0.5 ? -1 : 1; }

  private pickType(): Row {
    if (this.firstRow) return 'ram';
    // the first row after a feature unlocks always shows it, so the banner has something to point at
    const due = (f: Row & Feature, at: number) => this.nextD >= at && !this.introduced.has(f) && !((f === 'car' || f === 'convoy') && this.noCar);
    for (const f of ['car', 'walker', 'truck'] as const) if (due(f, UNLOCK_AT[f] * this.early)) return this.introduce(f);
    for (const f of ['convoy', 'herd'] as const) if (due(f, LATE_AT[f])) return this.introduce(f);
    const r = this.rnd(), has = (f: Feature) => this.introduced.has(f);
    // oncoming traffic is the most common obstacle: the right lane is never a free ride
    if (r < 0.28 && has('car') && !this.noCar) return has('convoy') && this.rnd() < 0.35 ? 'convoy' : 'car';
    if (r < 0.4 && has('truck')) return 'truck';
    if (r < 0.58 && has('walker')) return has('herd') && this.rnd() < 0.35 ? 'herd' : 'walker';
    return 'ram';
  }
  private introduce<F extends Row & Feature>(f: F): F {
    this.introduced.add(f); this.emit({ type: 'unlock', feature: f });
    return f;
  }

  private spawn() {
    const ahead = this.H + 100;
    while (this.nextD < this.dist + ahead) {
      const gap = Math.max(260, this.speed * this.gapK());
      const type = this.pickType();
      if (this.noCar) this.noCar--;
      let midOrange = this.rnd() < 0.6;
      if (type === 'car' || type === 'convoy') {
        // an oncoming car closes in faster than the road scrolls; push it back so it
        // can't reach the player at the same moment as the previous row
        this.nextD += ahead * 80 / (this.speed + 80);
        this.objs.push({ d: this.nextD, lane: 1, t: 'car', v: 80 });
        // the two cars are far enough apart to dart into the oncoming lane between them and get back
        if (type === 'convoy') { this.nextD += 300; this.objs.push({ d: this.nextD, lane: 1, t: 'car', v: 80 }); }
      } else if (type === 'truck') {
        // slow truck in our lane. It keeps moving until we catch it, so the stretch it
        // will cover stays free of obstacles, and no oncoming car may arrive while we overtake
        this.objs.push({ d: this.nextD, lane: -1, t: 'truck', v: -120 });
        // +200: room to get fully past it; the slowdown factor covers the car easing off for night or fog on the way
        const run = 120 * (ahead + 200) / (this.speed * (1 - BLIND_SLOWDOWN) - 120);
        for (let s = 100; s < run; s += 220) this.orange(this.nextD + s, 1);
        this.nextD += run; this.noCar = 2; midOrange = false;
      } else if (type === 'walker' || type === 'herd') {
        // crosses from the roadside and always ends up in a lane or off the road, never on the
        // centre line, and stands still for the last stretch so its final spot can be read
        const dir = this.rndLane(), start = -2.2 * dir, target = [-dir, -dir, dir, dir, 2.4 * dir][Math.floor(this.rnd() * 5)];
        const walker = (): Obj => ({ d: this.nextD, lane: start, t: 'walker', v: 0, dir, target, wr: Math.abs(target - start) * this.speed / 300 });
        this.objs.push(walker());
        // a herd is two mouflons heading for the same spot, so it never blocks both lanes
        if (type === 'herd') { this.nextD += 85; this.objs.push(walker()); }
      } else {
        const l = this.firstRow ? -1 : this.rndLane();
        if (!this.firstRow && this.nextD >= BAIT_AT * this.early && this.rnd() < 0.35) {
          // bait: a row of oranges leading straight into the mouflon
          for (let i = 0; i < 3; i++) this.orange(this.nextD + i * 60, l);
          this.nextD += 120 + this.speed * 0.35; midOrange = false;
        }
        this.objs.push({ d: this.nextD, lane: l, t: 'ram', v: 0 });
        this.firstRow = false;
      }
      if (midOrange) this.orange(this.nextD + gap / 2, this.rndLane());
      this.nextD += gap;
    }
  }

  private hit(o: Obj) {
    if (this.oranges >= this.lifeCost) {
      this.oranges -= this.lifeCost; this.streak = 0; this.invuln = 1.5; o.dead = true;
      // each rescue costs 40% more than the last: oranges come in faster than a flat step could keep up with
      const cost = this.lifeCost;
      this.lifeCost = Math.ceil(cost * 1.4);
      this.emit({ type: 'save', cost, next: this.lifeCost });
      return;
    }
    this.alive = false;
    this.emit({ type: 'crash', by: o.t });
  }

  update(dt: number) {
    if (!this.alive) { // crash slide
      this.speed *= Math.exp(-4 * dt); this.dist += this.speed * dt; this.crashAng += 10 * dt;
      return;
    }
    this.clock += dt; this.invuln = Math.max(0, this.invuln - dt);
    this.speed = this.targetSpeed();
    this.dist += this.speed * dt;
    this.lanePos += (this.lane - this.lanePos) * Math.min(1, dt * 14);
    if (Math.abs(this.lane - this.lanePos) > 0.08) this.skids.push({ d: this.dist, l: this.lanePos });

    const up = lapPos(this.dist) < CLIMB, b = biomeAt(this.dist);
    if (up !== this.wasUp) {
      this.wasUp = up; this.lastBiome = b;
      if (up) { this.points += 1000; this.emit({ type: 'lap', lap: lapOf(this.dist) + 1 }); }
      else { this.points += 500; this.emit({ type: 'summit' }); }
    } else if (b !== this.lastBiome) { this.lastBiome = b; this.emit({ type: 'biome', biome: b }); }
    if (!this.introduced.has('hairpin') && hpK(this.dist + 900) > 0) { this.introduced.add('hairpin'); this.emit({ type: 'unlock', feature: 'hairpin' }); }

    this.spawn();
    for (const o of this.objs) {
      if (o.t === 'walker' && o.d - this.dist < 520 && o.lane !== o.target) {
        o.lane += o.dir * o.wr * dt;
        if ((o.target - o.lane) * o.dir <= 0) o.lane = o.target;
      }
      o.d -= o.v * dt;
      const dy = Math.abs(o.d - this.dist), dl = Math.abs(this.lanePos - o.lane);
      if (o.t === 'orange') {
        if (dy < REACH.orange && dl < 1) {
          o.dead = true; this.oranges++; this.streak++;
          const points = 10 * this.mult; this.points += points;
          this.emit({ type: 'orange', points, streak: this.streak, multUp: this.streak % 5 === 0 && this.streak <= 20 ? this.mult : 0 });
        } else if (o.d < this.dist - 60) {
          o.dead = true;
          // a miss costs one multiplier step, not the whole streak
          if (this.mult > 1) this.emit({ type: 'streakLost' });
          this.streak = Math.max(0, (this.mult - 2) * 5);
        }
      } else if (this.invuln <= 0 && dy < REACH[o.t] && dl < 0.75) {
        this.hit(o);
        if (!this.alive) break;
      } else if (!o.passed && o.d < this.dist - REACH[o.t]) {
        o.passed = true;
        // near miss: left this obstacle's lane at the last moment. Merely passing close by does not count.
        if (this.invuln <= 0 && this.clock - this.lastSwitch < NEAR_WINDOW && Math.abs(-this.lane - o.lane) < 0.8) {
          this.nearMisses++;
          const points = 20 * this.mult; this.points += points;
          this.emit({ type: 'near', points });
        }
      }
    }
    this.objs = this.objs.filter(o => !o.dead && o.d > this.dist - 250);
    if (this.skids.length && this.skids[0].d < this.dist - 300) this.skids = this.skids.filter(k => k.d > this.dist - 300);
  }
}
