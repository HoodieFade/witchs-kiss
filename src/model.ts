// The man, the eggplant and the moment of contact.
// Side view, in millimetres. `u` grows forward from the back edge of the bowl opening, `d` grows down from the rim.

const GRAVITY = 9810; // mm/s²
const STEP = 0.001; // seconds
const RIM_HEIGHT = 0.453; // metres above the floor
const SEATED_U = 215; // where the eggplant hangs from, once he is seated
const SEATED_Z = -0.205;

/** Everything in the model that is an assumption and not a measurement. */
export const ASSUMED = {
  restAngle: 26, // degrees forward
  restAngleSpread: 8,
  radiusFactor: 1.2, // the eggplant is this much thicker than the measured girth gives
  sitTime: 1.55, // 1 is the raw speed of the motion clip
  sitTimeSpread: 0.22,
  seatSpread: 16, // mm forward or back on the seat
  damping: 0.14,
};
export type Assumed = typeof ASSUMED;

export type Man = { length: number; radius: number; rest: number; sitTime: number; seat: number };
export type Wall = [depth: number, position: number][];

// ---------- random numbers with a fixed seed ----------

export function randomizer(seed: number) {
  const next = () => {
    seed |= 0;
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const normal = (mean: number, sd: number, low: number, high: number) => {
    for (;;) {
      const v = mean + sd * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
      if (v >= low && v <= high) return v;
    }
  };
  return { next, normal };
}
export type Random = ReturnType<typeof randomizer>;

/** Length 91.6 mm (SD 15.7) and girth 93.1 mm (SD 9.0) are from Veale et al., 2015. */
export const randomMan = (r: Random, a: Assumed = ASSUMED): Man => ({
  length: r.normal(91.6, 15.7, 45, 150),
  radius: a.radiusFactor * r.normal(93.1, 9, 60, 125) / (2 * Math.PI),
  rest: r.normal(a.restAngle, a.restAngleSpread, 3, 50) * Math.PI / 180,
  sitTime: r.normal(a.sitTime, a.sitTimeSpread, 1.05, 2.3),
  seat: r.normal(0, a.seatSpread, -45, 45),
});

// ---------- how the hips move while he sits down ----------

const clip = JSON.parse(await Deno.readTextFile(new URL("sitting-motion.json", import.meta.url)))
  .tr as number[][]; // time, z, y, hip pitch
const last = clip[clip.length - 1];
const seatedPitch = last[3];
const toHang = [SEATED_Z - last[1], RIM_HEIGHT + 0.022 - last[2]];
const hang = [ // from the hip bone to the point the eggplant hangs from
  toHang[0] * Math.cos(seatedPitch) - toHang[1] * Math.sin(seatedPitch),
  toHang[0] * Math.sin(seatedPitch) + toHang[1] * Math.cos(seatedPitch),
];
const hipPath = clip.map(([t, z, y, a]) => [
  t,
  z + hang[0] * Math.cos(a) + hang[1] * Math.sin(a),
  y - hang[0] * Math.sin(a) + hang[1] * Math.cos(a),
]);

const POINTS = 400;
const CLIP_SECONDS = hipPath[hipPath.length - 1][0];

const resample = (column: number) =>
  Array.from({ length: POINTS + 1 }, (_, i) => {
    const t = i / POINTS * CLIP_SECONDS;
    let j = 0;
    while (j < hipPath.length - 2 && hipPath[j + 1][0] < t) j++;
    const f = (t - hipPath[j][0]) / (hipPath[j + 1][0] - hipPath[j][0]);
    return hipPath[j][column] * (1 - f) + hipPath[j + 1][column] * f;
  });

const smooth = (a: number[]) =>
  a.map((_, i) => {
    let weight = 0, sum = 0;
    for (let j = -27; j <= 27; j++) {
      const q = Math.exp(-j * j / (2 * 9 * 9));
      sum += q * a[Math.min(POINTS, Math.max(0, i + j))];
      weight += q;
    }
    return sum / weight;
  });

const pathZ = smooth(resample(1)), pathY = smooth(resample(2));

// he lands a little too far back and shuffles forward at the end
const shuffle = (x: number) => {
  const k = Math.min(1, Math.max(0, (x - 0.5) / 0.32));
  return -65 * (1 - k * k * k * (k * (6 * k - 15) + 10));
};

const hangPoint = (t: number, man: Man) => {
  const x = Math.min(1, Math.max(0, t / (CLIP_SECONDS * man.sitTime))) * POINTS;
  const i = Math.min(POINTS - 1, Math.floor(x)), f = x - i;
  return [
    SEATED_U + man.seat + shuffle(x / POINTS) + ((pathZ[i] * (1 - f) + pathZ[i + 1] * f) - SEATED_Z) * 1000,
    (RIM_HEIGHT - (pathY[i] * (1 - f) + pathY[i + 1] * f)) * 1000,
  ];
};

// ---------- the swing ----------

// thin at the stem, full width at the round end
const radiusAt = (man: Man, q: number) =>
  q > man.length - man.radius
    ? man.radius
    : man.radius * (0.62 + 0.38 * Math.pow(q / (man.length - man.radius), 1.6));

/** One man sits down. Returns the space his eggplant passes through, as u, d, radius, time, over and over. */
export function swing(man: Man, a: Assumed = ASSUMED): Float64Array {
  const steps = Math.round((CLIP_SECONDS * man.sitTime + 1.2) / STEP);
  const speed = Math.sqrt(3 * GRAVITY / (2 * man.length));
  let angle = man.rest, turn = 0;
  let [u0, d0] = hangPoint(-STEP, man), [u1, d1] = hangPoint(0, man);
  const space: number[] = [];
  let kept = 0;
  for (let i = 0; i < steps; i++) {
    const [u2, d2] = hangPoint((i * STEP) + STEP, man);
    const pushForward = (u2 - 2 * u1 + u0) / STEP / STEP, pushDown = (d2 - 2 * d1 + d0) / STEP / STEP;
    turn += (1.5 / man.length *
        (-(GRAVITY - pushDown) * (Math.sin(angle) - Math.sin(man.rest)) - pushForward * Math.cos(angle)) -
      2 * a.damping * speed * turn) * STEP;
    angle += turn * STEP;
    if (angle < -0.12) { // it meets the thighs and bounces back
      angle = -0.12;
      turn = -0.2 * turn;
    }
    u0 = u1;
    d0 = d1;
    u1 = u2;
    d1 = d2;
    if (i % 4 !== 0) continue;
    const u = +u1.toFixed(2), d = +d1.toFixed(2), th = +angle.toFixed(4);
    if (d + man.length <= 2) continue; // still above the rim
    if (kept++ % 2 !== 0) continue; // every 8 ms is enough
    for (const f of [0.6, 0.8, 1]) {
      const q = f * (man.length - man.radius);
      space.push(u + q * Math.sin(th), d + q * Math.cos(th), radiusAt(man, q), +(i * STEP).toFixed(3));
    }
  }
  return Float64Array.from(space);
}

// ---------- the touch ----------

/** Smallest gap between the eggplant and the front wall, in mm. Zero or less is a witch's kiss. */
export function smallestGap(wall: Wall, space: Float64Array) {
  const w = wall.flat();
  let gap = 1e9, touchDepth = -1, touched = false;
  for (let i = 0; i < space.length; i += 4) {
    const u = space[i], d = space[i + 1];
    let best = 1e18, wallU = w[1];
    for (let j = 0; j < w.length - 2; j += 2) {
      const d1 = w[j], u1 = w[j + 1], ey = w[j + 2] - d1, ex = w[j + 3] - u1;
      let k = ((u - u1) * ex + (d - d1) * ey) / (ex * ex + ey * ey);
      k = k < 0 ? 0 : k > 1 ? 1 : k;
      const a = u - u1 - k * ex, b = d - d1 - k * ey, q = a * a + b * b;
      if (q < best) best = q;
      if (d >= d1) wallU = u1 + ex * (d - d1) / ey;
    }
    const distance = Math.sqrt(best);
    const g = (d > 0 && u > wallU ? -distance : distance) - space[i + 2];
    if (g < gap) gap = g;
    if (g <= 0 && !touched) {
      touched = true;
      touchDepth = d;
    }
  }
  // a near miss of less than 0.01 mm is still a miss after rounding
  return { gap: gap > 0 ? Math.max(0.01, +gap.toFixed(2)) : +gap.toFixed(2), touchDepth };
}
