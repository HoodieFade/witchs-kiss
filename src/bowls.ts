// Six bowls people already own, and the generator that draws new ones.
import type { Random, Wall } from "./model.ts";

const front = (opening: number, offsets: Wall): Wall => offsets.map(([d, o]) => [d, opening + o]);

export const COMMON: { name: string; opening: number; wall: Wall }[] = [
  {
    name: "Round front",
    opening: 285,
    wall: front(285, [[0, 0], [30, 2], [60, -3], [100, -20], [140, -46], [180, -76], [215, -98]]),
  },
  {
    name: "Elongated",
    opening: 336,
    wall: front(336, [[0, 0], [30, 2], [60, -3], [100, -22], [140, -54], [180, -94], [215, -126]]),
  },
  {
    name: "Space saver",
    opening: 270,
    wall: front(270, [[0, 0], [30, 1], [60, -5], [100, -22], [140, -46], [180, -70], [215, -88]]),
  },
  {
    name: "Wall hung",
    opening: 305,
    wall: front(305, [[0, 0], [30, 3], [60, 2], [100, -8], [140, -34], [180, -76], [215, -112]]),
  },
  {
    name: "Deep funnel",
    opening: 290,
    wall: front(290, [[0, 0], [30, -8], [60, -22], [100, -46], [140, -70], [180, -92], [215, -108]]),
  },
  {
    name: "Rear shelf",
    opening: 300,
    wall: front(300, [[0, 0], [30, 2], [60, 1], [100, -6], [140, -16], [180, -32], [215, -46]]),
  },
];
export const ROUND = COMMON[0].wall;

export const wallAt = (wall: Wall, depth: number) => {
  if (depth <= wall[0][0]) return wall[0][1];
  for (let i = 0; i < wall.length - 1; i++) {
    if (depth <= wall[i + 1][0]) {
      const f = (depth - wall[i][0]) / (wall[i + 1][0] - wall[i][0]);
      return wall[i][1] * (1 - f) + wall[i + 1][1] * f;
    }
  }
  return wall[wall.length - 1][1];
};

const DEPTHS = [0, 25, 50, 80, 110, 145, 180, 215];

/** A round bowl with a random pocket in the front wall. Shapes 121 to 240 may also be up to 20 mm longer. */
export function newShape(id: number, r: Random): { id: number; longer: number; wall: Wall } {
  const longer = id <= 120 ? 0 : 5 + r.next() * 15;
  const limit = 330 + longer - 12; // the china stays at least 12 mm thick
  for (;;) {
    const pocket = r.next() * 33, top = 12 + r.next() * 50, height = 15 + r.next() * 70;
    const tilt = -0.15 + r.next() * 0.5;
    const wall: Wall = DEPTHS.map((d) => {
      const base = wallAt(ROUND, d) + longer * Math.max(0, 1 - Math.max(0, d - 80) / 135);
      const bump = pocket * Math.exp(-Math.pow((d - top - height / 2) / (height * 0.62), 2));
      const u = d === 0
        ? 285 + longer
        : Math.min(limit, base + bump + (d < 120 ? tilt * d * Math.max(0, 1 - d / 120) : 0));
      return [d, +u.toFixed(1)];
    });
    const tooSteep = wall.some(([d, u], i) =>
      i > 0 && Math.abs((u - wall[i - 1][1]) / (d - wall[i - 1][0])) > 1.15
    );
    if (!tooSteep) return { id, longer: +longer.toFixed(1), wall };
  }
}

/** How much china has to be carved away compared with a round bowl. Breaks ties in the ranking. */
export const carved = (wall: Wall) => {
  let sum = 0;
  for (let i = 0; i < wall.length - 1; i++) {
    const [d1, u1] = wall[i], [d2, u2] = wall[i + 1];
    sum += Math.max(0, (u1 + u2) / 2 - (wallAt(ROUND, d1) + wallAt(ROUND, d2)) / 2) * (d2 - d1);
  }
  return sum;
};
