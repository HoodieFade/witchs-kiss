# Beat shape 155 with GPT-6.3 Astra

Open this repo in Codex, pick GPT-6.3 Astra and paste the prompt. Any other coding agent works too.

```text
This repo simulates the witch's kiss, the moment the front wall of a toilet touches a man who sits down. The best bowl so far is shape 155. It kissed 81 of 1,000 men. A regular round bowl kissed 455.

Your job is to design a front wall that kisses fewer men.

1. Read README.md, src/model.ts and src/bowls.ts. Do not change the model, the men or the seed.
2. Find out where shape 155 still loses. Use data/3-final-check.csv and describe the men it kissed.
3. Write your own search in a new file. Train only on the 500 men from data/1-common-bowls.csv.
4. Keep the bowl buildable. The opening is 285 mm plus at most 20. The china stays at least 12 mm thick, so no wall position goes past 318 mm plus what you added to the opening. No slope is steeper than 1.15, and the wall ends at 215:187.
5. Check the winner one time with try.ts on 1,000 men it has not seen. Do not tune it on them.
6. Show me the kisses per 1,000, the list of depth:position pairs, and a drawing of your wall next to shape 155.

If you cannot beat 81, say so and show your best attempt. Work only inside this folder and ask me before you install anything.
```

Got a lower number? Open an issue with your depth:position pairs, anyone can check them with `try.ts`.
