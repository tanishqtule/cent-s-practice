const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../engine.js");

test("format: 65 questions, 140 minutes, 6 sections, −0.25 for wrong", () => {
  const f = E.FORMAT;
  assert.equal(f.sections.reduce((a, s) => a + s.questions, 0), 65);
  assert.equal(f.sections.reduce((a, s) => a + s.minutes, 0), 140);
  assert.deepEqual(f.sections.map((s) => s.key), ["reading", "math", "reasoning", "biology", "chemistry", "physics"]);
  assert.deepEqual(f.scoring, { correct: 1, blank: 0, wrong: -0.25 });
});

test("mock has every section at full length, reproducible from its seed", () => {
  const m = E.buildMock(123);
  assert.deepEqual(m.sections.map((s) => s.ids.length), [10, 15, 15, 10, 10, 5]);
  assert.deepEqual(E.buildMock(123).sections, m.sections);
});

test("reading questions from one passage stay together", () => {
  const ids = E.buildMock(5).sections[0].ids;
  const passages = ids.map((id) => E.getQuestion(id).passage);
  assert.equal(new Set(passages).size, 2);
  assert.equal(passages[0], passages[4]);
  assert.equal(passages[5], passages[9]);
});

test("unseen reading passages are preferred", () => {
  const first = E.buildMock(1).sections[0].ids;
  const seen = new Set(first);
  const second = E.buildMock(2, seen).sections[0].ids;
  const p1 = new Set(first.map((id) => E.getQuestion(id).passage));
  const p2 = new Set(second.map((id) => E.getQuestion(id).passage));
  const fresh = [...p2].filter((p) => !p1.has(p));
  assert.ok(fresh.length >= 1, "the passage not used last time should come first");
});

test("scoring: +1 / 0 / −0.25", () => {
  const m = E.buildMock(9);
  const physics = m.sections.find((s) => s.key === "physics");
  const answers = {};
  const [a, b, c] = physics.ids;
  answers[a] = E.getQuestion(a).answer; // correct
  answers[b] = (E.getQuestion(b).answer + 1) % 5; // wrong
  answers[c] = undefined; // blank
  const s = E.score([physics], answers).sections.physics;
  assert.equal(s.correct, 1);
  assert.equal(s.wrong, 1);
  assert.equal(s.blank, 3);
  assert.equal(s.score, 0.75);
});

test("guessing: blind guess is worth 0, each eliminated option helps", () => {
  assert.equal(E.guessValue(0), 0);
  assert.equal(E.guessValue(1), 0.0625); // 1/4 − 3/4 × 0.25
  assert.ok(Math.abs(E.guessValue(2) - 1 / 6) < 1e-12); // 1/3 − 2/3 × 0.25
  assert.equal(E.guessValue(4), 1);
});

test("spaced repetition: wrong → box 1; correct moves up; learned cards retire", () => {
  const day = 86400000;
  let cards = E.review({}, "q", true, 0);
  assert.deepEqual(cards, {}); // a question you got right doesn't need review
  cards = E.review(cards, "q", false, 0);
  assert.deepEqual(cards.q, { box: 1, due: day });
  cards = E.review(cards, "q", true, day);
  assert.deepEqual(cards.q, { box: 2, due: day + 3 * day });
  cards = E.review(cards, "q", false, 5 * day);
  assert.equal(cards.q.box, 1);
  for (let i = 0; i < 5; i++) cards = E.review(cards, "q", true, 100 * day);
  assert.equal(cards.q, undefined);
});

test("due list is oldest first and ignores future cards", () => {
  const cards = { a: { box: 1, due: 5 }, b: { box: 2, due: 1 }, c: { box: 1, due: 100 } };
  assert.deepEqual(E.due(cards, 10), ["b", "a"]);
});

test("topic stats: weakest topics with enough attempts first", () => {
  const ids = E.buildPractice("math", 40, 3);
  // Get every Algebra question wrong and everything else right.
  const attempts = ids.map((id) => ({ id, correct: E.getQuestion(id).topic !== "Algebra" }));
  const stats = E.topicStats(attempts);
  assert.equal(stats[0].topic, "Algebra");
  assert.equal(stats[0].accuracy, 0);
  assert.ok(stats.slice(1).every((s) => s.accuracy === 1));
});

test("practice by topic only returns that topic", () => {
  for (const topic of E.topics("math")) {
    const ids = E.buildPractice("math", 8, 11, topic);
    assert.equal(ids.length, 8, topic);
    for (const id of ids) assert.equal(E.getQuestion(id).topic, topic);
  }
});

test("unknown question ids fail loudly", () => {
  assert.throws(() => E.getQuestion("bank:99999"));
  assert.throws(() => E.getQuestion("gen:nope:1"));
});

test("isQuestionId accepts real ids and rejects anything else", () => {
  assert.ok(E.isQuestionId("bank:1"));
  assert.ok(E.isQuestionId("gen:dice:42"));
  for (const bad of ["bank:99999", "gen:nope:1", "gen:dice:1<img>", '"><script>', 42, null]) assert.equal(E.isQuestionId(bad), false, String(bad));
});
