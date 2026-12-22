# Learning notes: cent-s-practice

## Read in this order
1. `generators.js`: `rng` (mulberry32), then `options()`: how 5 distinct options are built and compared by what's displayed.
2. Three generators end to end: `linear-eq`, `dice`, `kinematics`. For each, list which mistake each wrong option represents.
3. `engine.js`: `FORMAT`, `buildMock` (why reading takes whole passages), `score`, `guessValue`.
4. `review` and `due`: the Leitner boxes [0, 1, 3, 7, 14, 30] days.
5. `tests/questions.test.js`: why 300 seeds, and the independent answer checks.
6. `app.js`: the runner state (`sections`, `sectionIndex`, `qIndex`, `answers`), the section clock, and why a mock survives a reload.

## Concepts to be able to explain
- [ ] Seeded pseudo-random numbers: why the same seed gives the same question
- [ ] Expected value: why a blind guess is worth 0 here, and +0.0625 after ruling out one option
- [ ] Spaced repetition and the Leitner system
- [ ] Property-style testing: checking rules over many random inputs instead of a few fixed examples
- [ ] Why answers are computed, never typed, and what that protects against
- [ ] Storing a deadline (`sectionEnds`) instead of a countdown, so time keeps running across reloads
- [ ] `:has()` in CSS for styling the selected option
- [ ] Security: what the Content-Security-Policy in `index.html` blocks, why bar widths are set with `el.style.width` instead of `style=""`, and why imported data is rebuilt field by field (see SECURITY.md)

## Exercises
- [ ] Add a biology generator (e.g. Punnett squares for a monohybrid cross) with an independent answer check.
- [ ] Add a "time per question" stat to the results page.

## My notes
_(write here as you go)_
