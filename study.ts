// Runs the whole study and saves every single sit to data/.
// deno run --allow-read --allow-write study.ts
import {
  ASSUMED,
  type Assumed,
  type Man,
  randomizer,
  randomMan,
  smallestGap,
  swing,
  type Wall,
} from "./src/model.ts";
import { carved, COMMON, newShape, ROUND } from "./src/bowls.ts";

const started = performance.now();
let sits = 0;

const crowd = (n: number, seed: ReturnType<typeof randomizer>, a: Assumed = ASSUMED) => {
  const men = Array.from({ length: n }, () => randomMan(seed, a));
  return men.map((man) => ({ man, space: swing(man, a) }));
};
type Crowd = ReturnType<typeof crowd>;

const seatAll = (wall: Wall, people: Crowd) => {
  sits += people.length;
  const results = people.map((p) => smallestGap(wall, p.space));
  return {
    gaps: results.map((r) => r.gap),
    depths: results.map((r) => r.touchDepth),
    kisses: results.filter((r) => r.gap <= 0).length,
  };
};

const save = (name: string, head: string[], rows: (string | number)[][]) =>
  Deno.writeTextFile(`data/${name}.csv`, [head, ...rows].map((r) => r.join(",")).join("\n") + "\n");
const MAN = ["man", "length_mm", "radius_mm", "rest_angle_deg", "sit_time", "seat_offset_mm"];
const about = (m: Man, i: number) => [
  i + 1,
  m.length.toFixed(1),
  m.radius.toFixed(1),
  (m.rest * 180 / Math.PI).toFixed(1),
  m.sitTime.toFixed(2),
  m.seat.toFixed(1),
];
const key = (name: string) => "gap_" + name.toLowerCase().replaceAll(" ", "_");
await Deno.mkdir("data", { recursive: true });

// 1. 500 men on the six bowls people already own
const random = randomizer(20261219);
const men500 = Array.from({ length: 500 }, () => randomMan(random)).map((man) => ({
  man,
  space: swing(man),
}));
const men1000 = Array.from({ length: 1000 }, () => randomMan(random)).map((man) => ({
  man,
  space: swing(man),
}));
const common = COMMON.map((b) => ({ ...b, ...seatAll(b.wall, men500) }));
await save(
  "1-common-bowls",
  [...MAN, ...common.map((b) => key(b.name))],
  men500.map((p, i) => [...about(p.man, i), ...common.map((b) => b.gaps[i])]),
);
await save(
  "1-touch-depth",
  ["man", "depth_mm"],
  common[0].depths.map((d, i) => [i + 1, d.toFixed(1)]).filter((_, i) => common[0].gaps[i] <= 0),
);

// 2. the same 500 men on 240 new shapes
const shapes = Array.from({ length: 240 }, (_, i) => newShape(i + 1, random)).map((s) => ({
  ...s,
  ...seatAll(s.wall, men500),
}));
const winner = [...shapes].sort((a, b) => a.kisses - b.kisses || carved(a.wall) - carved(b.wall))[0];
await save(
  "2-new-shapes",
  ["man", ...shapes.map((s) => "gap_" + s.id)],
  men500.map((_, i) => [i + 1, ...shapes.map((s) => s.gaps[i])]),
);
await save("walls", ["bowl", "kisses_of_500", "longer_mm", "front_wall"], [
  ...common.map((b) => [b.name, b.kisses, b.opening - 285, b.wall.map((p) => p.join(":")).join(" ")]),
  ...shapes.map((s) => [s.id, s.kisses, s.longer, s.wall.map((p) => p.join(":")).join(" ")]),
]);

// 3. 1,000 men nobody has used before
const finalists: [string, Wall][] = [["Round front", ROUND], [`Shape ${winner.id}`, winner.wall], [
  "Elongated",
  COMMON[1].wall,
]];
const final = finalists.map(([name, wall]) => ({ name, ...seatAll(wall, men1000) }));
await save(
  "3-final-check",
  [...MAN, ...final.map((f) => key(f.name))],
  men1000.map((p, i) => [...about(p.man, i), ...final.map((f) => f.gaps[i])]),
);

// 4. 10,000 more men, every bowl, a different seed
const men10k = crowd(10000, randomizer(155));
const big = [...COMMON.map((b) => [b.name, b.wall] as [string, Wall]), finalists[1]].map(([name, wall]) => ({
  name,
  ...seatAll(wall, men10k),
}));
await save(
  "4-ten-thousand",
  [...MAN, ...big.map((b) => key(b.name))],
  men10k.map((p, i) => [...about(p.man, i), ...big.map((b) => b.gaps[i])]),
);

// 5. what if the assumptions are wrong, 2,000 men for each guess, again a different seed
const doubts: [string, Partial<Assumed>][] = [
  ["as in the study", {}],
  ["hangs straighter, 18 degrees", { restAngle: 18 }],
  ["points further forward, 34 degrees", { restAngle: 34 }],
  ["true girth, no extra 20%", { radiusFactor: 1 }],
  ["girth plus 40%", { radiusFactor: 1.4 }],
  ["sits down fast", { sitTime: 1.25 }],
  ["sits down slowly", { sitTime: 1.85 }],
  ["swings twice as long", { damping: 0.07 }],
  ["stops twice as fast", { damping: 0.28 }],
  ["sits anywhere on the seat", { seatSpread: 24 }],
];
const tested = doubts.map(([name, change]) => {
  const people = crowd(2000, randomizer(2026), { ...ASSUMED, ...change });
  return { name, round: seatAll(ROUND, people), best: seatAll(winner.wall, people) };
});
const what = tested.map((t) => [
  t.name,
  t.round.kisses,
  t.best.kisses,
  Math.round((1 - t.best.kisses / t.round.kisses) * 100),
]);
await save(
  "5-what-if-sits",
  ["man", ...tested.flatMap((_, i) => [`gap_round_front_${i + 1}`, `gap_shape_155_${i + 1}`])],
  Array.from(
    { length: 2000 },
    (_, m) => [m + 1, ...tested.flatMap((t) => [t.round.gaps[m], t.best.gaps[m]])],
  ),
);
await save(
  "5-what-if",
  ["assumption", "round_kisses_of_2000", "shape_155_kisses_of_2000", "fewer_percent"],
  what,
);

console.log("kisses per 500", common.map((b) => `${b.name} ${b.kisses}`).join(", "));
console.log(`winner, shape ${winner.id}, ${winner.longer} mm longer, ${winner.kisses} of 500`);
console.log("final check, 1,000 men", final.map((f) => `${f.name} ${f.kisses}`).join(", "));
console.log("10,000 men", big.map((b) => `${b.name} ${b.kisses}`).join(", "));
for (const w of what) console.log("what if", w.join(" | "));
console.log(`${sits.toLocaleString("en-US")} sits in ${((performance.now() - started) / 1000).toFixed(1)} s`);
