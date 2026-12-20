// Recounts every sit and every kiss from the CSV files. A kiss is a gap of 0 mm or less.
// deno run --allow-read verify.ts
const table = async (name: string) =>
  (await Deno.readTextFile(`data/${name}.csv`)).trim().split("\n").map((line) => line.split(","));

const count = async (name: string) => {
  const [head, ...men] = await table(name);
  return head.flatMap((h, c) =>
    h.startsWith("gap_")
      ? [{ bowl: h.slice(4), kissed: men.filter((m) => Number(m[c]) <= 0).length, of: men.length }]
      : []
  );
};

let total = 0;
console.log("sits saved in data/");
for (const name of ["1-common-bowls", "2-new-shapes", "3-final-check", "4-ten-thousand", "5-what-if-sits"]) {
  const sits = (await count(name)).reduce((sum, b) => sum + b.of, 0);
  total += sits;
  console.log(`  ${name.padEnd(15)} ${sits.toLocaleString("en-US").padStart(8)}`);
}
console.log(`  ${"total".padEnd(15)} ${total.toLocaleString("en-US").padStart(8)}`);

for (const name of ["1-common-bowls", "3-final-check", "4-ten-thousand"]) {
  console.log(`\n${name}`);
  for (const b of await count(name)) {
    console.log(`  ${b.bowl.padEnd(14)} ${String(b.kissed).padStart(5)} of ${b.of}`);
  }
}

const shapes = (await count("2-new-shapes")).sort((a, b) => a.kissed - b.kissed);
console.log(
  `\n2-new-shapes\n  best is shape ${shapes[0].bowl} with ${shapes[0].kissed} of ${
    shapes[0].of
  }, ${shapes.length} shapes tested`,
);

const walls = new Map((await table("walls")).slice(1).map((w) => [w[0], Number(w[1])]));
const wrong = shapes.filter((s) => walls.get(s.bowl) !== s.kissed);
console.log(`  ${wrong.length} shapes disagree with walls.csv`);

const guesses = await count("5-what-if-sits");
const saved = (await Deno.readTextFile("data/5-what-if.csv")).trim().split("\n").slice(1);
const off = saved.filter((row, i) =>
  !row.endsWith(`,${guesses[2 * i].kissed},${guesses[2 * i + 1].kissed},${row.split(",").pop()}`)
);
console.log(`\n5-what-if, ${saved.length} guesses, ${off.length} disagree with the saved sits`);

for (const name of ["3-final-check", "4-ten-thousand"]) {
  const b = await count(name);
  const round = b.find((x) => x.bowl === "round_front")!.kissed,
    ours = b.find((x) => x.bowl === "shape_155")!.kissed;
  console.log(
    `\n${name}, shape 155 kissed ${Math.round((1 - ours / round) * 100)}% fewer men than round front`,
  );
}
