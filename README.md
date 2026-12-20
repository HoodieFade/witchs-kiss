# The Witch's Kiss

You sit down, and the cold front wall of the toilet touches you. Every man knows it.

Here 500 virtual men sat on each of 6 common toilets. Then a new bowl was designed for them and tested on 1,000 men it had never seen. It touched them **82% less often** than a regular round one.

![A man sits down on a round toilet and gets kissed](media/sitting-down.gif)

[Watch the full video](media/witchs-kiss.mp4) · [Test your own toilet](#test-your-own-toilet) · [Beat it with GPT-6.3 Astra](#beat-it-with-gpt-63-astra)

## Which toilet is the worst

![Bar chart of men kissed out of 10,000 on seven bowls](images/ten-thousand.svg)

A space saver kisses 73% of men. A regular round front kisses 46%.

The long elongated bowl is the safest one here, and it also beats ours. If it fits in your bathroom, buy that. Shape 155 is for everyone else, because it is 32 mm shorter.

## What we changed

![The front wall of shape 155 next to a round bowl, and the depth of every touch](images/pocket.svg)

The tip swings forward and lands in a narrow band, 20 to 60 mm below the rim. So the wall gets a pocket right there, and the whole bowl gets 19 mm longer.

That was the best of 240 shapes, all tested on the same 500 men.

![All 240 shapes sorted by how many men they kissed](images/shapes.svg)

Then shape 155 met 1,000 men it had never seen, and 81 got kissed instead of 455. With 10,000 more it was 881 instead of 4,614. Not one man who was safe on the round bowl got kissed by the new one.

## What if we guessed wrong

How fast a man sits down and at what angle it hangs are our guesses, so we broke them on purpose.

![Kisses on both bowls with every assumption changed](images/what-if.svg)

## Test your own toilet

You need [Deno](https://deno.com), nothing else to install. Measure how far the front wall is from the back edge of the opening at a few depths, then give the pairs as `depth:position` in mm.

```sh
deno run --allow-read try.ts 0:285 30:287 60:282 100:265 140:239 180:209 215:187
```

It seats 1,000 men on your bowl and tells you how many got kissed.

## Beat it with GPT-6.3 Astra

Shape 155 still kisses 81 men out of 1,000. [PROMPT.md](PROMPT.md) is a ready prompt for Astra in Codex. It reads the model, studies the men who still got kissed and designs its own bowl, then checks it on men it has not seen.

If you get below 81, open an issue with your numbers.

## Run everything again

```sh
deno run --allow-read verify.ts                  # count every sit and every kiss in the saved data
deno run --allow-read --allow-write study.ts     # run the whole study, about a minute
deno run --allow-read --allow-write charts.ts    # draw the charts
```

The random seeds are fixed, so you get exactly the same numbers.

## How many sits are in here

One sit is one man on one bowl. All of them are saved in `data/`, and `verify.ts` counts them in front of you.

| Test | Sits |
| --- | ---: |
| 500 men on 6 common bowls | 3,000 |
| the same 500 men on 240 new shapes | 120,000 |
| 1,000 new men on the round bowl, shape 155 and the elongated bowl | 3,000 |
| 10,000 more men on 7 bowls | 70,000 |
| 10 sets of guesses, 2,000 men each, on 2 bowls | 40,000 |
| **Total** | **236,000** |

It sounds like a lot, but one sit is a few lines of plain math and no water is simulated. The whole study runs in about a minute on a home PC and uses no AI while it runs.

The post and the video are about the first three tests. The video says 125,000, because it leaves out the elongated bowl in the final check. The last two tests were added for this repo.

## What is inside

| Where | What |
| --- | --- |
| `data/1-common-bowls.csv` | 500 men on 6 common bowls |
| `data/1-touch-depth.csv` | how deep every touch on the round bowl was |
| `data/2-new-shapes.csv` | the same 500 men on 240 new shapes |
| `data/3-final-check.csv` | 1,000 new men on the round bowl, shape 155 and the elongated bowl |
| `data/4-ten-thousand.csv` | 10,000 men on 7 bowls |
| `data/5-what-if.csv` | kisses on both bowls for every changed guess |
| `data/5-what-if-sits.csv` | every sit behind that table, in the same order |
| `data/walls.csv` | the front wall of all 246 bowls |
| `src/model.ts` | the man, the swing and the touch |
| `src/bowls.ts` | the bowls and the generator of new shapes |

One row is one man, and the number is the smallest gap to the wall in mm. Zero or less is a kiss.

## How it works

1. **The man.** His hips follow a motion capture clip of a person sitting down. Length and girth are drawn from a medical review that measured 10,704 men for length and 9,407 for girth.
2. **The swing.** The eggplant is a damped pendulum that hangs from the moving hips. When the hips stop, it keeps going forward.
3. **The kiss.** The bowl is a side cut. If the gap to the front wall reaches 0 mm, he got kissed.

## What it does not know

- It is a flat side view, and nobody has built this bowl or sat on it.
- The six common bowls are typical shapes drawn by hand, not scans of real products.
- Rest angle, sitting speed, seat position and damping are guesses. The radius is 20% bigger than the measured girth gives.
- Only the front wall counts, not the water, the seat or the back wall.
- The 3D scenes in the video are an illustration.

## Sources

- Body sizes, [Veale et al., BJU International, 2015](https://pubmed.ncbi.nlm.nih.gov/25487360/)
- Sitting motion, [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) by Quaternius, CC0

Made by [@HoodieFade_](https://x.com/HoodieFade_). No real men were kissed.
