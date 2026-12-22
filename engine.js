/*
 * CEnT-S practice engine: test format, mock building, scoring, spaced repetition, stats.
 * No DOM code. Depends on generators.js and bank.js.
 */
(function (root) {
  "use strict";
  const Gen = typeof module !== "undefined" ? require("./generators.js") : root.Generators;
  const Bank = typeof module !== "undefined" ? require("./bank.js") : root.Bank;

  /*
   * Format for 2026/27 sittings (the "2027" CEnT-S), as reported by EuCrack (checked against
   * CISIA's pages on 21 Oct 2026) and Weprepuni (20 Aug 2026). CISIA's own page couldn't be
   * fetched while building this, so confirm on cisiaonline.it before relying on it.
   * The 2025/26 format had 55 questions in 110 minutes without the Reading section.
   */
  const FORMAT = {
    name: "CEnT-S (2026/27 format)",
    sources: [
      { label: "EuCrack, CEnT-S 2027 syllabus (checked against CISIA, 21 Oct 2026)", url: "https://www.eucrack.com/blogs/cent-s-2027-new-syllabus" },
      { label: "Weprepuni, CEnT-S format and scoring (20 Aug 2026)", url: "https://weprepuni.com/blog/cent-s-replaces-english-tolc-guide-2026" },
      { label: "CISIA: structure and syllabus (official)", url: "https://www.cisiaonline.it/en/cent/cent-s/structure-and-syllabus" },
    ],
    scoring: { correct: 1, blank: 0, wrong: -0.25 },
    optionsPerQuestion: 5,
    sections: [
      { key: "reading", name: "Reading and Comprehension", questions: 10, minutes: 30 },
      { key: "math", name: "Mathematics", questions: 15, minutes: 30 },
      { key: "reasoning", name: "Reasoning on Texts and Data", questions: 15, minutes: 30 },
      { key: "biology", name: "Biology", questions: 10, minutes: 20 },
      { key: "chemistry", name: "Chemistry", questions: 10, minutes: 20 },
      { key: "physics", name: "Physics", questions: 5, minutes: 10 },
    ],
  };

  const sectionOf = (key) => FORMAT.sections.find((s) => s.key === key);

  /** Questions are referenced by id: "gen:<generator>:<seed>" or "bank:<n>". */
  function getQuestion(id) {
    if (id.startsWith("gen:")) {
      const [, gid, seed] = id.split(":");
      return Gen.generate(gid, +seed);
    }
    const q = Bank.QUESTIONS.find((x) => x.id === id);
    if (!q) throw new Error("unknown question " + id);
    return q;
  }

  /** True if id names a real question. Used to check saved and imported progress. */
  function isQuestionId(id) {
    if (typeof id !== "string" || !/^(gen:[a-z0-9-]{1,40}:\d{1,10}|bank:\d{1,5})$/.test(id)) return false;
    try { getQuestion(id); return true; } catch { return false; }
  }

  function hashSeed(...parts) {
    let h = 2166136261;
    for (const ch of parts.join("|")) {
      h ^= ch.charCodeAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /**
   * Pick question ids for one section.
   * - Reading: whole passages (5 questions each) so questions about one text stay together.
   * - Other sections: mix written questions and generated ones, spreading across topics,
   *   and avoid questions the student has already seen when possible.
   */
  function pickSection(key, count, seed, seen = new Set()) {
    const r = Gen.rng(seed);
    if (key === "reading") {
      const passages = r.shuffle(Object.keys(Bank.PASSAGES));
      const unseenFirst = [...passages].sort((a, b) => seenShare(a, seen) - seenShare(b, seen));
      const ids = [];
      for (const p of unseenFirst) {
        for (const q of Bank.QUESTIONS.filter((x) => x.passage === p)) if (ids.length < count) ids.push(q.id);
        if (ids.length >= count) break;
      }
      return ids;
    }
    const written = r.shuffle(Bank.QUESTIONS.filter((q) => q.section === key)).sort((a, b) => seen.has(a.id) - seen.has(b.id));
    const gens = Gen.GENERATORS.filter((g) => g.section === key);
    // Up to about a third written questions; the rest generated, round-robin across topics.
    const nWritten = Math.min(written.length, gens.length ? Math.round(count / 3) : count);
    const ids = written.slice(0, nWritten).map((q) => q.id);
    const order = r.shuffle(gens);
    let i = 0;
    while (ids.length < count && order.length) {
      const g = order[i % order.length];
      ids.push(`gen:${g.id}:${r.int(1, 1e9)}`);
      i++;
    }
    return r.shuffle(ids);
  }

  function seenShare(passage, seen) {
    const qs = Bank.QUESTIONS.filter((x) => x.passage === passage);
    return qs.filter((q) => seen.has(q.id)).length / qs.length;
  }

  /** A full mock: every section at full length, in order. */
  function buildMock(seed, seen = new Set()) {
    return {
      seed,
      created: new Date().toISOString(),
      sections: FORMAT.sections.map((s, i) => ({ key: s.key, ids: pickSection(s.key, s.questions, hashSeed(seed, s.key, i), seen) })),
    };
  }

  /** Practice set for one section (or one topic within it), untimed, any length. */
  function buildPractice(sectionKey, count, seed, topic = null) {
    const r = Gen.rng(seed);
    if (!topic) return pickSection(sectionKey, count, seed);
    const gens = Gen.GENERATORS.filter((g) => g.section === sectionKey && g.topic === topic);
    const written = Bank.QUESTIONS.filter((q) => q.section === sectionKey && q.topic === topic);
    const ids = r.shuffle(written).slice(0, Math.min(written.length, gens.length ? Math.ceil(count / 4) : count)).map((q) => q.id);
    let i = 0;
    while (ids.length < count && gens.length) ids.push(`gen:${gens[i++ % gens.length].id}:${r.int(1, 1e9)}`);
    return r.shuffle(ids);
  }

  /** Topics available in a section (from both generators and written questions). */
  function topics(sectionKey) {
    return [...new Set([
      ...Gen.GENERATORS.filter((g) => g.section === sectionKey).map((g) => g.topic),
      ...Bank.QUESTIONS.filter((q) => q.section === sectionKey).map((q) => q.topic),
    ])].sort();
  }

  /**
   * Score answers. `answers` maps question id → chosen option index (or undefined if blank).
   * Returns per-section and total {correct, wrong, blank, score}.
   */
  function score(sectionsIds, answers) {
    const S = FORMAT.scoring;
    const out = { sections: {}, total: { correct: 0, wrong: 0, blank: 0, score: 0, max: 0 } };
    for (const { key, ids } of sectionsIds) {
      const s = { correct: 0, wrong: 0, blank: 0, score: 0, max: ids.length };
      for (const id of ids) {
        const a = answers[id];
        if (a === undefined || a === null) s.blank++;
        else if (a === getQuestion(id).answer) s.correct++;
        else s.wrong++;
      }
      s.score = s.correct * S.correct + s.wrong * S.wrong + s.blank * S.blank;
      out.sections[key] = s;
      for (const k of ["correct", "wrong", "blank", "score", "max"]) out.total[k] += s[k];
    }
    return out;
  }

  /**
   * Should you guess? With 5 options and −0.25 for a wrong answer, a blind guess is worth
   * 1/5 × 1 − 4/5 × 0.25 = 0 on average. Each option you can rule out tips it in your favour.
   */
  function guessValue(eliminated) {
    const left = FORMAT.optionsPerQuestion - eliminated;
    if (left < 1) return null;
    return (1 / left) * FORMAT.scoring.correct + ((left - 1) / left) * FORMAT.scoring.wrong;
  }

  // ---------- spaced repetition (Leitner boxes) ----------
  // A wrong answer puts the question in box 1. Each correct review moves it up a box;
  // a wrong review sends it back to box 1. Box n is due again after INTERVALS[n] days.
  const INTERVALS = [0, 1, 3, 7, 14, 30];
  const DAY = 86400000;

  function review(cards, id, correct, now) {
    const c = cards[id];
    if (!c && correct) return cards; // only questions you got wrong enter the review deck
    const box = !c || !correct ? 1 : c.box + 1;
    const next = { ...cards };
    if (box >= INTERVALS.length) delete next[id]; // learned: retire it
    else next[id] = { box, due: now + INTERVALS[box] * DAY };
    return next;
  }

  function due(cards, now) {
    return Object.entries(cards).filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
  }

  // ---------- statistics ----------
  /** Accuracy by section and topic from a log of {id, correct} attempts. Weakest first. */
  function topicStats(attempts, minAttempts = 3) {
    const by = {};
    for (const a of attempts) {
      let q;
      try { q = getQuestion(a.id); } catch { continue; }
      const k = `${q.section}|${q.topic}`;
      by[k] = by[k] || { section: q.section, topic: q.topic, attempts: 0, correct: 0 };
      by[k].attempts++;
      if (a.correct) by[k].correct++;
    }
    return Object.values(by)
      .map((x) => ({ ...x, accuracy: x.correct / x.attempts, enough: x.attempts >= minAttempts }))
      .sort((a, b) => (b.enough - a.enough) || a.accuracy - b.accuracy || b.attempts - a.attempts);
  }

  const api = { FORMAT, sectionOf, getQuestion, isQuestionId, pickSection, buildMock, buildPractice, topics, score, guessValue, review, due, topicStats, INTERVALS, hashSeed };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof self !== "undefined" ? self : this);
