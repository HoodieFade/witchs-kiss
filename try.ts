// Seats 1,000 men on your own bowl.
// deno run --allow-read try.ts 0:304 25:318 50:321 80:300 110:274 145:245 180:214 215:187
// Each pair is depth below the rim, then how far the front wall is from the back edge of the opening, both in mm.
import { randomizer, randomMan, smallestGap, swing, type Wall } from "./src/model.ts";
import { ROUND } from "./src/bowls.ts";

const wall = Deno.args.map((p) => p.split(":").map(Number)) as Wall;
if (
  wall.length < 2 ||
  wall.some((p, i) => p.length !== 2 || p.some(Number.isNaN) || (i > 0 && p[0] <= wall[i - 1][0]))
) {
  console.log(
    "Give at least two depth:position pairs, from the rim down. For example 0:285 30:287 60:282 100:265 215:187",
  );
  Deno.exit(1);
}
const random = randomizer(20261219);
for (let i = 0; i < 500; i++) randomMan(random); // the first 500 men picked the winner, so they are not used here
const men = Array.from({ length: 1000 }, () => swing(randomMan(random)));
const kissed = (w: Wall) => men.filter((m) => smallestGap(w, m).gap <= 0).length;
const yours = kissed(wall), round = kissed(ROUND);
console.log(`Your bowl kissed ${yours} of 1,000 men. Round front ${round}, shape 155 81.`);
if (wall[0][1] > 305) {
  console.log(`It is ${wall[0][1] - 285} mm longer than a round bowl, the challenge allows 20.`);
}
