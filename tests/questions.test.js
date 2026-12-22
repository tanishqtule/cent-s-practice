// The most important tests in this project: every question must have exactly one right answer.
const test = require("node:test");
const assert = require("node:assert/strict");
const Gen = require("../generators.js");
const Bank = require("../bank.js");
const E = require("../engine.js");

const SEEDS = 300;

test("every generator: 5 distinct options, a valid answer index, text and explanation", () => {
  for (const g of Gen.GENERATORS) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = Gen.generate(g.id, seed);
      assert.equal(q.options.length, 5, `${g.id} seed ${seed}: options`);
      assert.equal(new Set(q.options).size, 5, `${g.id} seed ${seed}: duplicate options ${q.options}`);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 5, `${g.id} seed ${seed}: answer index`);
      assert.ok(q.text.length > 10 && q.explanation.length > 10, `${g.id} seed ${seed}: text`);
      assert.ok(!/undefined|NaN|Infinity/.test(q.text + q.options.join() + q.explanation), `${g.id} seed ${seed}: bad value in "${q.text}" / ${q.options}`);
    }
  }
});

test("same seed, same question; different seeds vary", () => {
  for (const g of Gen.GENERATORS) {
    assert.deepEqual(Gen.generate(g.id, 42), Gen.generate(g.id, 42));
    const texts = new Set(Array.from({ length: 30 }, (_, i) => Gen.generate(g.id, i + 1).text));
    assert.ok(texts.size >= 5, `${g.id} only produced ${texts.size} different questions in 30 seeds`);
  }
});

// Independent checks: re-derive the answer from the question text with a different method.
const answerOf = (q) => q.options[q.answer];
const nums = (s) => (s.match(/-?\d+(\.\d+)?/g) || []).map(Number);

test("fractions: answer equals the exact sum", () => {
  for (let s = 1; s <= SEEDS; s++) {
    const q = Gen.generate("fractions", s);
    const [a, b, c, d] = nums(q.text);
    const [n, m = 1] = answerOf(q).split("/").map(Number);
    assert.ok(Math.abs(n / m - (a / b + c / d)) < 1e-12, q.text);
  }
});

test("linear equations: the answer satisfies the equation", () => {
  for (let s = 1; s <= SEEDS; s++) {
    const q = Gen.generate("linear-eq", s);
    const m = q.text.match(/(\d+)x ([+−]) (\d+) = (\d*)x ([+−]) (\d+)/);
    const [a, sb, b, c, sd, d] = [+m[1], m[2], +m[3], m[4] === "" ? 1 : +m[4], m[5], +m[6]];
    const x = +answerOf(q);
    const lhs = a * x + (sb === "+" ? b : -b);
    const rhs = c * x + (sd === "+" ? d : -d);
    assert.equal(lhs, rhs, q.text);
  }
});

test("dice: probability by brute force over all 36 outcomes", () => {
  for (let s = 1; s <= SEEDS; s++) {
    const q = Gen.generate("dice", s);
    const target = +q.text.match(/total is (\d+)/)[1];
    let ways = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) ways += a + b === target;
    const [n, d] = answerOf(q).split("/").map(Number);
    assert.ok(Math.abs(n / d - ways / 36) < 1e-12);
  }
});

test("combinations: answer equals n!/(k!(n−k)!) by Pascal's triangle", () => {
  const pascal = [[1]];
  for (let n = 1; n <= 12; n++) pascal[n] = Array.from({ length: n + 1 }, (_, k) => (k === 0 || k === n ? 1 : pascal[n - 1][k - 1] + pascal[n - 1][k]));
  for (let s = 1; s <= SEEDS; s++) {
    const q = Gen.generate("combinations", s);
    const [k, n] = nums(q.text);
    assert.equal(+answerOf(q), pascal[n][k], q.text);
  }
});

test("median: answer is the middle of the sorted data", () => {
  for (let s = 1; s <= SEEDS; s++) {
    const q = Gen.generate("mean-median", s);
    const data = q.text.split(":")[1].replace("?", "").split(",").map(Number);
    const sorted = [...data].sort((a, b) => a - b);
    const expected = q.text.includes("median") ? sorted[(sorted.length - 1) / 2] : Math.round((data.reduce((a, b) => a + b) / data.length) * 100) / 100;
    assert.equal(+answerOf(q), expected, q.text);
  }
});

test("Ohm's law: answer equals V / R_equivalent", () => {
  for (let s = 1; s <= SEEDS; s++) {
    const q = Gen.generate("ohm", s);
    const [R1, R2, V] = nums(q.text);
    const R = q.text.includes("series") ? R1 + R2 : 1 / (1 / R1 + 1 / R2);
    assert.ok(Math.abs(+answerOf(q) - V / R) < 0.006, q.text);
  }
});

test("kinematics: answer equals ut + ½at²", () => {
  for (let s = 1; s <= SEEDS; s++) {
    const q = Gen.generate("kinematics", s);
    const [u, a, t] = nums(q.text);
    assert.equal(+answerOf(q), u * t + 0.5 * a * t * t, q.text);
  }
});

test("Pythagoras: a² + b² = c²", () => {
  for (let s = 1; s <= SEEDS; s++) {
    const q = Gen.generate("pythagoras", s);
    const [x, y] = nums(q.text);
    const ans = +answerOf(q);
    if (q.text.includes("legs")) assert.equal(ans * ans, x * x + y * y);
    else assert.equal(ans * ans + y * y, x * x);
  }
});

test("written bank: 5 distinct options, valid answer, explanation", () => {
  for (const q of Bank.QUESTIONS) {
    assert.equal(q.options.length, 5, q.id);
    assert.equal(new Set(q.options).size, 5, q.id);
    assert.ok(q.answer >= 0 && q.answer < 5, q.id);
    assert.ok(q.explanation.length > 20, q.id);
    if (q.passage) assert.ok(Bank.PASSAGES[q.passage], q.id);
  }
});

test("each reading passage has exactly 5 questions (2 passages fill a 10-question section)", () => {
  for (const p of Object.keys(Bank.PASSAGES)) {
    assert.equal(Bank.QUESTIONS.filter((q) => q.passage === p).length, 5, p);
  }
});

test("answers aren't all in the same position", () => {
  const counts = [0, 0, 0, 0, 0];
  for (const g of Gen.GENERATORS) for (let s = 1; s <= 50; s++) counts[Gen.generate(g.id, s).answer]++;
  const total = counts.reduce((a, b) => a + b);
  for (const c of counts) assert.ok(c / total > 0.12 && c / total < 0.28, `answer positions ${counts}`);
});

test("every section can be filled for a full mock", () => {
  for (const s of E.FORMAT.sections) {
    const ids = E.pickSection(s.key, s.questions, 7);
    assert.equal(ids.length, s.questions, s.key);
    assert.equal(new Set(ids).size, s.questions, s.key);
    for (const id of ids) assert.equal(E.getQuestion(id).section, s.key);
  }
});
