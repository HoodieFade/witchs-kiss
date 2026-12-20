// Draws the charts in images/ from the CSV files in data/.
// deno run --allow-read --allow-write charts.ts
const table = async (name: string) =>
  (await Deno.readTextFile(`data/${name}.csv`)).trim().split("\n").map((line) => line.split(","));

const BACK = "#071426", WHITE = "#ffffff", SOFT = "#cfe2f7", LINE = "#1d3a5c";
const KISS = "#e0447a", OURS = "#18a3b8";
const FONT = `font-family="system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"`;
const W = 1000;

type Anchor = "start" | "middle" | "end";
const text = (
  x: number,
  y: number,
  s: string | number,
  size = 20,
  anchor: Anchor = "start",
  weight = 400,
  fill = WHITE,
) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${s}</text>`;
const line = (x1: number, y1: number, x2: number, y2: number, stroke = LINE, extra = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" ${extra}/>`;
/** A bar that grows to the right, rounded only at its end. */
const bar = (x: number, y: number, w: number, h: number, fill: string) => {
  const r = Math.min(4, w);
  return `<path d="M${x} ${y}h${w - r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${
    r - w
  }z" fill="${fill}"/>`;
};
const save = (name: string, height: number, title: string, note: string, body: string[]) =>
  Deno.writeTextFile(
    `images/${name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" role="img" aria-label="${title}" ${FONT}>
<rect width="${W}" height="${height}" rx="14" fill="${BACK}"/>
${text(40, 58, title, 30, "start", 700)}
${text(40, 90, note, 19, "start", 400, SOFT)}
${body.join("\n")}
</svg>\n`,
  );
await Deno.mkdir("images", { recursive: true });

// ---------- 10,000 men on seven bowls ----------
{
  const [head, ...men] = await table("4-ten-thousand");
  const names: Record<string, string> = {
    gap_round_front: "Round front",
    gap_elongated: "Elongated",
    gap_space_saver: "Space saver",
    gap_wall_hung: "Wall hung",
    gap_deep_funnel: "Deep funnel",
    gap_rear_shelf: "Rear shelf",
    gap_shape_155: "Shape 155, ours",
  };
  const bowls = head.flatMap((h, c) =>
    names[h] ? [{ name: names[h], kissed: men.filter((m) => Number(m[c]) <= 0).length }] : []
  );
  bowls.sort((a, b) => b.kissed - a.kissed);
  const x0 = 250, width = 640, top = 128, row = 46;
  await save(
    "ten-thousand",
    top + bowls.length * row + 24,
    "How many men out of 10,000 got kissed",
    "The same 10,000 virtual men sat on every bowl",
    [
      ...bowls.flatMap((b, i) => {
        const y = top + i * row, w = b.kissed / men.length * width / 0.75, mine = b.name.startsWith("Shape");
        return [
          text(x0 - 16, y + 18, b.name, 20, "end", mine ? 700 : 400),
          bar(x0, y, w, 24, mine ? OURS : KISS),
          text(x0 + w + 12, y + 19, b.kissed.toLocaleString("en-US"), 20, "start", 700),
        ];
      }),
      line(x0, top - 10, x0, top + bowls.length * row - 10, SOFT),
    ],
  );
}

// ---------- where the touch lands, and the pocket carved there ----------
{
  const [, ...walls] = await table("walls");
  const wall = (id: string) =>
    walls.find((w) => w[0] === id)![3].split(" ").map((p) => p.split(":").map(Number));
  const depths = (await table("1-touch-depth")).slice(1).map((r) => Number(r[1]));
  const top = 170,
    scale = 2.1,
    px = (u: number) => 110 + (u - 170) * scale,
    py = (d: number) => top + d * scale;
  const path = (id: string) =>
    wall(id).map(([d, u], i) => `${i ? "L" : "M"}${px(u).toFixed(1)} ${py(d).toFixed(1)}`).join("");
  const back = (id: string) =>
    [...wall(id)].reverse().map(([d, u]) => `L${px(u).toFixed(1)} ${py(d).toFixed(1)}`).join("");
  const bins = Array.from(
    { length: 10 },
    (_, i) => depths.filter((d) => d >= i * 10 && d < i * 10 + 10).length,
  );
  const hx = 640, hw = 4.4, inside = depths.filter((d) => d >= 20 && d < 60).length;
  const share = Math.round(inside / depths.length * 100);
  await save(
    "pocket",
    650,
    "The pocket goes where the touch lands",
    `${share}% of all touches on a round bowl land 20 to 60 mm below the rim`,
    [
      text(40, 138, "Front wall, cut in half", 20, "start", 700),
      text(hx, 138, "Touches at each depth", 20, "start", 700),
      `<path d="${path("155")}${back("Round front")}z" fill="${OURS}" opacity="0.28"/>`,
      `<rect x="${40}" y="${py(20)}" width="${W - 80}" height="${
        40 * scale
      }" fill="${KISS}" opacity="0.13"/>`,
      `<path d="${
        path("Round front")
      }" fill="none" stroke="${KISS}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`,
      `<path d="${
        path("155")
      }" fill="none" stroke="${OURS}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`,
      line(40, py(0), W - 40, py(0), SOFT),
      text(40, py(0) - 8, "rim", 18, "start", 400, SOFT),
      ...[50, 100, 150, 200].map((d) => text(40, py(d) + 6, `${d} mm`, 18, "start", 400, SOFT)),
      ...bins.flatMap((n, i) =>
        n
          ? [
            bar(hx, py(i * 10) + 1, n * hw, 10 * scale - 2, KISS),
            ...(n === Math.max(...bins)
              ? [text(hx + n * hw + 10, py(i * 10) + 17, n, 18, "start", 700)]
              : []),
          ]
          : []
      ),
      line(hx, py(0), hx, py(100), SOFT),
      line(190, 618, 226, 618, KISS, `stroke-width="4" stroke-linecap="round"`),
      text(238, 625, "Round front"),
      line(400, 618, 436, 618, OURS, `stroke-width="4" stroke-linecap="round"`),
      text(448, 625, "Shape 155"),
    ],
  );
}

// ---------- all 240 shapes ----------
{
  const [, ...walls] = await table("walls");
  const round = Number(walls.find((w) => w[0] === "Round front")![1]);
  const shapes = walls.filter((w) => /^\d+$/.test(w[0])).map((w) => ({ id: w[0], kissed: Number(w[1]) }))
    .sort((a, b) => b.kissed - a.kissed);
  const better = shapes.filter((s) => s.kissed < round).length;
  const x0 = 100, step = 3.5, base = 440, h = (n: number) => n * 1.15;
  const end = x0 + shapes.length * step, best = shapes[shapes.length - 1];
  await save(
    "shapes",
    510,
    `${better} of 240 new shapes beat the round bowl`,
    "One column is one shape, its height is how many of 500 men got kissed",
    [
      ...[0, 100, 200].flatMap((
        n,
      ) => [
        line(x0, base - h(n), end, base - h(n), n ? LINE : SOFT),
        text(x0 - 14, base - h(n) + 6, n, 18, "end", 400, SOFT),
      ]),
      ...shapes.map((s, i) =>
        `<rect x="${(x0 + i * step).toFixed(1)}" y="${(base - h(s.kissed)).toFixed(1)}" width="2.5" height="${
          h(s.kissed).toFixed(1)
        }" fill="${s.id === "155" ? WHITE : OURS}"/>`
      ),
      line(x0, base - h(round), end, base - h(round), KISS, `stroke-width="2" stroke-dasharray="7 5"`),
      text(end, base - h(round) - 12, `Round front, ${round}`, 20, "end", 700),
      line(
        end - 2,
        base - h(best.kissed) - 6,
        end - 2,
        base - h(best.kissed) - 44,
        WHITE,
        `stroke-width="1.5"`,
      ),
      text(end, base - h(best.kissed) - 54, `Shape 155, ${best.kissed}`, 20, "end", 700),
      text(x0, base + 36, "worst shape", 18, "start", 400, SOFT),
      text(end, base + 36, "best shape", 18, "end", 400, SOFT),
    ],
  );
}

// ---------- what if the assumptions are wrong ----------
{
  const rows = (await Deno.readTextFile("data/5-what-if.csv")).trim().split("\n").slice(1).map((l) => {
    const p = l.split(",");
    const [fewer, best, round] = [p.pop(), p.pop(), p.pop()].map(Number);
    return { name: p.join(","), round, best, fewer };
  });
  const x0 = 400, width = 400, top = 178, row = 44, x = (n: number) => x0 + n / 1200 * width;
  const low = Math.min(...rows.map((r) => r.fewer)), high = Math.max(...rows.map((r) => r.fewer));
  await save(
    "what-if",
    top + rows.length * row + 60,
    "It still works when the guesses are wrong",
    `Nine wrong guesses tested, shape 155 still kissed ${low}% to ${high}% fewer men`,
    [
      `<circle cx="48" cy="126" r="7" fill="${OURS}"/>`,
      text(64, 133, "Shape 155"),
      `<circle cx="188" cy="126" r="7" fill="${KISS}"/>`,
      text(204, 133, "Round front"),
      text(960, 133, "fewer kisses", 20, "end", 700),
      ...[0, 400, 800, 1200].flatMap((
        n,
      ) => [
        line(x(n), top - 22, x(n), top + rows.length * row - 14),
        text(x(n), top + rows.length * row + 14, n.toLocaleString("en-US"), 18, "middle", 400, SOFT),
      ]),
      ...rows.flatMap((r, i) => {
        const y = top + i * row;
        return [
          text(x0 - 24, y + 6, r.name[0].toUpperCase() + r.name.slice(1), 19, "end", i ? 400 : 700),
          line(x(r.best), y, x(r.round), y, SOFT, `stroke-width="2" opacity="0.6"`),
          `<circle cx="${x(r.best)}" cy="${y}" r="7" fill="${OURS}"/>`,
          `<circle cx="${x(r.round)}" cy="${y}" r="7" fill="${KISS}"/>`,
          text(960, y + 7, `${r.fewer}%`, 21, "end", 700),
        ];
      }),
      text(x0 + width / 2, top + rows.length * row + 42, "men kissed out of 2,000", 18, "middle", 400, SOFT),
    ],
  );
}
console.log("charts saved to images/");
