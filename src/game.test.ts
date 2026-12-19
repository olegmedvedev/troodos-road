import { describe, expect, it } from 'vitest';
import { BIOME, Game, hpK, nightAt, REACH, type Feature, type GameEvent } from './game';

function rng(seed: number) { // mulberry32
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** A player with a fixed reaction delay who dodges what it can see and grabs oranges when safe. */
function run(seed: number, reaction: number, cap = 300) {
  const events: (GameEvent & { at: number })[] = [];
  let g!: Game;
  g = new Game(e => events.push({ ...e, at: g ? g.dist : 0 }), rng(seed));
  const queue: { at: number; want: number }[] = [];
  let t = 0, cool = 0;
  while (g.alive && t < cap) {
    const dt = 1 / 60; t += dt; cool -= dt;
    const vis = hpK(g.dist + 250) > 0.5 ? 300 : nightAt(g.dist) > 0.5 ? 360 : g.carY;
    const eta: Record<number, number> = { [-1]: 9, [1]: 9 };
    for (const o of g.objs) {
      if (o.t === 'orange') continue;
      const dy = o.d - g.dist;
      if (dy < -REACH[o.t] || dy > (o.t === 'car' ? g.carY : vis)) continue;
      const e = Math.max(0, dy) / (g.speed + o.v);
      let l = o.lane;
      if (o.t === 'walker' && dy < 520) { l = o.lane + o.dir * o.wr * e; if ((o.target - l) * o.dir <= 0) l = o.target; }
      for (const L of [-1, 1]) if (Math.abs(L - l) < 0.9) eta[L] = Math.min(eta[L], e);
    }
    let want = eta[g.lane] < 0.9 && eta[-g.lane] > eta[g.lane] + 0.25 ? -g.lane : g.lane;
    if (want === g.lane && eta[-g.lane] > 0.8) {
      const or = g.objs.filter(o => o.t === 'orange' && o.d - g.dist > 40 && o.d - g.dist < 260).sort((a, b) => a.d - b.d)[0];
      if (or && or.lane === -g.lane) want = -g.lane;
    }
    queue.push({ at: t + reaction, want });
    while (queue.length && queue[0].at <= t) { const q = queue[0]; queue.shift(); if (q.want !== g.lane && cool <= 0) { g.tap(); cool = 0.15; } }
    g.update(dt);
  }
  return { t, g, events };
}
const median = (a: number[]) => a.slice().sort((x, y) => x - y)[a.length >> 1];

describe('difficulty', () => {
  it('introduces obstacles one biome at a time', () => {
    const { events } = run(1, 0.15);
    const at = (f: Feature) => {
      const e = events.find(e => e.type === 'unlock' && e.feature === f);
      if (!e) throw new Error(f + ' was never unlocked');
      return e.at;
    };
    // unlock events fire when the row is spawned, about one screen before the player reaches it
    expect(at('car')).toBeGreaterThan(BIOME * 0.8);
    expect(at('walker')).toBeGreaterThan(at('car'));
    expect(at('truck')).toBeGreaterThan(at('walker'));
    expect(at('hairpin')).toBeGreaterThan(at('truck'));
    expect(at('convoy')).toBeGreaterThan(at('hairpin'));
    expect(at('herd')).toBeGreaterThan(at('convoy'));
  });

  it('lets a returning player skip most of the introduction', () => {
    const firstCar = (veteran: boolean) => {
      let at = -1;
      const g = new Game(e => { if (e.type === 'unlock' && e.feature === 'car' && at < 0) at = g.dist; }, rng(3), veteran);
      g.invuln = 1e9;
      while (at < 0 && g.dist < BIOME * 2) { g.invuln = 1e9; g.update(1 / 60); }
      return at;
    };
    expect(firstCar(true)).toBeGreaterThan(0);
    expect(firstCar(true)).toBeLessThan(firstCar(false) * 0.6);
  });

  it('a missed orange costs one multiplier step, not the streak', () => {
    const g = new Game(() => {}, rng(5));
    g.streak = 12; // x3
    g.objs = [{ d: g.dist - 61, lane: 1, t: 'orange', v: 0 }];
    g.invuln = 1e9; g.update(1 / 60);
    expect(g.mult).toBe(2);
  });

  it('only standing mouflons on the coast', () => {
    const g = new Game(() => {}, rng(7));
    const seen = new Set<string>();
    while (g.dist < BIOME * 0.8) { for (const o of g.objs) seen.add(o.t); if (g.needHint(200) || g.objs.some(o => o.t === 'ram' && o.d - g.dist < 150 && o.d > g.dist && o.lane === g.lane)) g.tap(); g.update(1 / 60); if (!g.alive) break; }
    expect([...seen].sort()).toEqual(['orange', 'ram']);
  });

  it('is survivable by a quick player and ends runs for a slow one', () => {
    const quick = median([1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => run(s, 0.22).t));
    const slow = median([1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => run(s, 0.45).t));
    console.log({ quick, mid: median([1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => run(s, 0.32).t)), slow });
    expect(quick).toBeGreaterThan(60); // reaches the summit
    expect(slow).toBeGreaterThan(20);  // a newcomer still gets a real run
    expect(slow).toBeLessThan(quick);
  });
});
