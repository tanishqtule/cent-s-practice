(function () {
  "use strict";
  // Bar widths are set through the DOM rather than inline style attributes, so the
  // page's Content-Security-Policy can forbid inline styles.
  const applyWidths = (root) => { for (const el of root.querySelectorAll("[data-w]")) el.style.width = el.dataset.w + "%"; };
  const E = window.Engine;
  const Bank = window.Bank;
  const STORE = "cent-s-practice:v1";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LETTERS = "ABCDE";
  const SECTION_NAMES = Object.fromEntries(E.FORMAT.sections.map((s) => [s.key, s.name]));

  // ---------- saved progress ----------
  let store = load();
  function blank() { return { attempts: [], cards: {}, mocks: [], seen: [], run: null }; }
  function load() {
    try {
      const s = clean(JSON.parse(localStorage.getItem(STORE)));
      if (s) return s;
    } catch { /* fall through */ }
    return blank();
  }

  /**
   * Rebuild saved or imported progress from known fields only. Question ids are checked
   * against the engine and every number is checked, so a crafted backup can't inject HTML.
   */
  function clean(s) {
    if (!s || typeof s !== "object" || !Array.isArray(s.attempts)) return null;
    const ok = E.isQuestionId;
    const time = (t) => (Number.isFinite(t) && t > 0 ? t : null);
    const out = blank();
    out.attempts = s.attempts.slice(-5000).filter((a) => a && ok(a.id) && time(a.at))
      .map((a) => ({ id: a.id, correct: a.correct === true, at: a.at }));
    for (const [id, c] of Object.entries(s.cards && typeof s.cards === "object" ? s.cards : {})) {
      if (ok(id) && c && Number.isInteger(c.box) && c.box >= 1 && c.box < E.INTERVALS.length && time(c.due)) out.cards[id] = { box: c.box, due: c.due };
    }
    out.seen = (Array.isArray(s.seen) ? s.seen : []).filter(ok).slice(-1000);
    const count = (n) => (Number.isFinite(n) && Math.abs(n) <= 100 ? n : 0);
    const tally = (x) => ({ correct: count(x && x.correct), wrong: count(x && x.wrong), blank: count(x && x.blank), score: count(x && x.score), max: count(x && x.max) });
    out.mocks = (Array.isArray(s.mocks) ? s.mocks : []).slice(-200)
      .filter((m) => m && !Number.isNaN(Date.parse(m.date)) && m.sections && typeof m.sections === "object")
      .map((m) => ({
        date: new Date(m.date).toISOString(),
        sections: Object.fromEntries(E.FORMAT.sections.map((sec) => [sec.key, tally(m.sections[sec.key])])),
        total: tally(m.total),
      }));
    out.run = cleanRun(s.run);
    return out;
  }

  function cleanRun(r) {
    const keys = E.FORMAT.sections.map((s) => s.key);
    if (!r || r.mode !== "mock" || !Array.isArray(r.sections) || r.sections.length !== keys.length) return null;
    const sectionsOk = r.sections.every((sec, i) => sec && sec.key === keys[i] && Array.isArray(sec.ids) && sec.ids.length && sec.ids.every(E.isQuestionId));
    if (!sectionsOk || !Number.isInteger(r.sectionIndex) || r.sectionIndex < 0 || r.sectionIndex >= keys.length) return null;
    const ids = new Set(r.sections.flatMap((sec) => sec.ids));
    const pick = (obj, valid) => Object.fromEntries(Object.entries(obj && typeof obj === "object" ? obj : {}).filter(([id, v]) => ids.has(id) && valid(v)));
    const qIndex = Number.isInteger(r.qIndex) && r.qIndex >= 0 && r.qIndex < r.sections[r.sectionIndex].ids.length ? r.qIndex : 0;
    return {
      mode: "mock",
      sections: r.sections.map((sec) => ({ key: sec.key, ids: [...sec.ids] })),
      sectionIndex: r.sectionIndex,
      qIndex,
      answers: pick(r.answers, (v) => Number.isInteger(v) && v >= 0 && v < 5),
      flags: pick(r.flags, (v) => v === true),
      sectionEnds: Number.isFinite(r.sectionEnds) ? r.sectionEnds : Date.now(),
    };
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(store)); } catch { /* storage unavailable */ } }

  function show(page) {
    for (const p of ["home", "runner", "results"]) $(p).hidden = p !== page;
    $("clock").hidden = !(page === "runner" && store.run && store.run.mode === "mock");
    window.scrollTo(0, 0);
  }

  // ---------- home ----------
  function renderHome() {
    const rows = E.FORMAT.sections.map((s) => `<tr><td>${s.name}</td><td class="n">${s.questions}</td><td class="n">${s.minutes} min</td></tr>`).join("");
    $("format").innerHTML = `<thead><tr><th>Section</th><th class="n">Questions</th><th class="n">Time</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><td>Total</td><td class="n">65</td><td class="n">140 min</td></tr></tfoot>`;
    $("guess").innerHTML = `<thead><tr><th>Options ruled out</th><th class="n">Average points from guessing</th></tr></thead><tbody>` +
      [0, 1, 2, 3].map((k) => `<tr><td>${k}</td><td class="n">${k === 0 ? "0" : "+" + E.guessValue(k).toFixed(3)}</td></tr>`).join("") + "</tbody>";

    const inProgress = Boolean(store.run && store.run.mode === "mock");
    $("resume-mock").hidden = !inProgress;
    $("resume-note").textContent = inProgress ? "You have a mock in progress. Its clock kept running while you were away; starting a new one replaces it." : "";

    const dueCount = E.due(store.cards, Date.now()).length;
    const total = Object.keys(store.cards).length;
    $("due-text").textContent = dueCount ? `${dueCount} question${dueCount > 1 ? "s" : ""} due for review (${total} in your deck).`
      : total ? `Nothing due today. ${total} question${total > 1 ? "s" : ""} in your deck.` : "No mistakes saved yet. Questions you get wrong will appear here.";
    $("start-review").disabled = !dueCount;

    const stats = E.topicStats(store.attempts).filter((s) => s.enough).slice(0, 6);
    $("weak").innerHTML = stats.length ? stats.map((s) => `<li>${esc(SECTION_NAMES[s.section])}: <strong>${esc(s.topic)}</strong>
        <span class="bar"><i data-w="${Math.round((1 - s.accuracy) * 100)}"></i></span>${Math.round(s.accuracy * 100)}% right of ${s.attempts}
        <button type="button" data-practise="${s.section}|${esc(s.topic)}">Practise</button></li>`).join("")
      : "<li>Answer at least 3 questions in a topic to see how you're doing in it.</li>";
    applyWidths($("weak"));

    $("history").innerHTML = store.mocks.length ? `<table class="format"><thead><tr><th>Date</th>${E.FORMAT.sections.map((s) => `<th class="n">${s.name.split(" ")[0]}</th>`).join("")}<th class="n">Total</th></tr></thead><tbody>` +
      [...store.mocks].reverse().map((m) => `<tr><td>${new Date(m.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>${E.FORMAT.sections.map((s) => `<td class="n">${m.sections[s.key].score}</td>`).join("")}<td class="n"><strong>${m.total.score}</strong> / 65</td></tr>`).join("") + "</tbody></table>"
      : '<p class="note">No mocks yet.</p>';
  }

  for (const s of E.FORMAT.sections) $("pr-section").add(new Option(s.name, s.key));
  function fillTopics() {
    $("pr-topic").innerHTML = '<option value="">All topics</option>' + E.topics($("pr-section").value).map((t) => `<option>${esc(t)}</option>`).join("");
    $("pr-count").disabled = $("pr-section").value === "reading";
    if ($("pr-section").value === "reading") $("pr-count").value = "5";
  }
  $("pr-section").addEventListener("change", fillTopics);

  // ---------- starting runs ----------
  const seed = () => (Date.now() ^ Math.floor(Math.random() * 2 ** 31)) >>> 0;

  function startMock() {
    const mock = E.buildMock(seed(), new Set(store.seen));
    store.run = {
      mode: "mock",
      sections: mock.sections,
      sectionIndex: 0,
      qIndex: 0,
      answers: {},
      flags: {},
      sectionEnds: null,
    };
    beginSection();
  }

  function okToLeaveMock() {
    return !(store.run && store.run.mode === "mock") || confirm("This ends your mock in progress without scoring it. Continue?");
  }

  function startPractice(sectionKey, topic, count) {
    startUntimed("practice", sectionKey, E.buildPractice(sectionKey, sectionKey === "reading" ? 5 : count, seed(), topic || null));
  }

  function startReview() {
    startUntimed("review", "review", E.due(store.cards, Date.now()).slice(0, 20));
  }

  function startUntimed(mode, key, ids) {
    if (!okToLeaveMock()) return;
    store.run = { mode, sections: [{ key, ids }], sectionIndex: 0, qIndex: 0, answers: {}, flags: {}, checked: {} };
    save();
    show("runner");
    renderQuestion();
  }

  $("start-mock").addEventListener("click", () => {
    if (store.run && store.run.mode === "mock" && !confirm("Replace your mock in progress with a new one?")) return;
    startMock();
  });
  $("resume-mock").addEventListener("click", () => { show("runner"); renderQuestion(); startClock(); });
  $("start-practice").addEventListener("click", () => startPractice($("pr-section").value, $("pr-topic").value, +$("pr-count").value));
  $("start-review").addEventListener("click", startReview);
  $("weak").addEventListener("click", (e) => {
    const v = e.target.dataset.practise;
    if (!v) return;
    const [sec, topic] = v.split("|");
    startPractice(sec, topic, 10);
  });

  // ---------- runner ----------
  let tick = null;
  const run = () => store.run;
  const section = () => run().sections[run().sectionIndex];
  const qid = () => section().ids[run().qIndex];

  function beginSection() {
    const s = E.sectionOf(section().key);
    run().qIndex = 0;
    run().sectionEnds = Date.now() + s.minutes * 60000;
    save();
    show("runner");
    renderQuestion();
    startClock();
  }

  function startClock() {
    clearInterval(tick);
    if (run().mode !== "mock") return;
    const update = () => {
      const left = Math.max(0, run().sectionEnds - Date.now());
      const m = Math.floor(left / 60000);
      const s = Math.floor((left % 60000) / 1000);
      $("clock").textContent = `${m}:${String(s).padStart(2, "0")} left`;
      $("clock").classList.toggle("low", left < 2 * 60000);
      if (left === 0) {
        clearInterval(tick);
        nextSection(true);
      }
    };
    update();
    tick = setInterval(update, 500);
  }

  function renderQuestion() {
    const r = run();
    const q = E.getQuestion(qid());
    const sec = section();
    const n = sec.ids.length;
    const mode = r.mode;
    const sectionName = sec.key === "review" ? "Review" : SECTION_NAMES[sec.key];
    $("r-section").textContent = mode === "mock" ? `Section ${r.sectionIndex + 1} of 6: ${sectionName}` : `${mode === "review" ? "Review" : "Practice"}: ${sectionName}`;
    const answered = sec.ids.filter((id) => r.answers[id] !== undefined).length;
    $("r-progress").textContent = `${answered} of ${n} answered`;
    $("r-num").textContent = `Question ${r.qIndex + 1} of ${n}${mode === "review" ? ` · ${SECTION_NAMES[q.section]}, ${q.topic}` : ""}`;
    $("r-text").textContent = q.text;

    const body = document.querySelector(".runner-body");
    if (q.passage) {
      const p = Bank.PASSAGES[q.passage];
      $("r-passage").innerHTML = `<h3>${esc(p.title)}</h3>` + p.text.split(/\n\n+/).map((para) => `<p>${esc(para)}</p>`).join("");
      $("r-passage").hidden = false;
      body.classList.add("with-passage");
    } else {
      $("r-passage").hidden = true;
      body.classList.remove("with-passage");
    }

    const checked = mode !== "mock" && r.checked[qid()];
    const chosen = r.answers[qid()];
    $("r-opts").innerHTML = '<legend class="visually-hidden">Answer options</legend>' + q.options.map((o, i) => {
      let cls = "opt";
      if (checked && i === q.answer) cls += " is-right";
      else if (checked && i === chosen) cls += " is-wrong";
      return `<label class="${cls}"><input type="radio" name="opt" value="${i}" ${chosen === i ? "checked" : ""} ${checked ? "disabled" : ""}>
        <span class="letter">${LETTERS[i]}</span><span>${esc(o)}</span></label>`;
    }).join("");

    const fb = $("r-feedback");
    if (checked) {
      const right = chosen === q.answer;
      fb.className = `feedback ${right ? "right" : "wrong"}`;
      fb.innerHTML = `<strong>${chosen === undefined ? "Skipped." : right ? "Correct." : `Not quite: the answer is ${LETTERS[q.answer]}.`}</strong>${esc(q.explanation)}`;
      fb.hidden = false;
    } else fb.hidden = true;

    $("r-prev").disabled = r.qIndex === 0;
    $("r-flag").hidden = mode !== "mock";
    $("r-flag").setAttribute("aria-pressed", String(Boolean(r.flags[qid()])));
    $("r-clear").hidden = Boolean(checked);
    $("r-check").hidden = mode === "mock" || Boolean(checked);
    $("r-next").hidden = mode !== "mock" && !checked;
    $("r-next").textContent = r.qIndex === n - 1 ? (mode === "mock" ? "Review this section" : "See results") : "Next";
    if (mode === "mock" && r.qIndex === n - 1) $("r-next").hidden = true;
    $("r-end").textContent = mode === "mock" ? (r.sectionIndex === 5 ? "Finish the test" : "Finish section and move on") : "End and see results";

    $("r-palette").innerHTML = sec.ids.map((id, i) => {
      const cls = [r.answers[id] !== undefined ? "answered" : "", r.flags[id] ? "flagged" : ""].join(" ");
      return `<button type="button" class="${cls}" data-go="${i}" aria-current="${i === r.qIndex}" aria-label="Question ${i + 1}${r.answers[id] !== undefined ? ", answered" : ""}${r.flags[id] ? ", flagged" : ""}">${i + 1}</button>`;
    }).join("");
  }

  $("r-opts").addEventListener("change", (e) => {
    run().answers[qid()] = +e.target.value;
    save();
    renderQuestion();
  });
  $("r-clear").addEventListener("click", () => { delete run().answers[qid()]; save(); renderQuestion(); });
  $("r-flag").addEventListener("click", () => { run().flags[qid()] = !run().flags[qid()]; save(); renderQuestion(); });
  $("r-prev").addEventListener("click", () => { run().qIndex--; save(); renderQuestion(); });
  $("r-palette").addEventListener("click", (e) => {
    const i = e.target.dataset.go;
    if (i === undefined) return;
    run().qIndex = +i;
    save();
    renderQuestion();
  });

  function recordAttempt(id, correct) {
    store.attempts.push({ id, correct, at: Date.now() });
    if (store.attempts.length > 5000) store.attempts = store.attempts.slice(-5000);
    store.cards = E.review(store.cards, id, correct, Date.now());
    if (!store.seen.includes(id) && id.startsWith("bank:")) store.seen.push(id);
  }

  $("r-check").addEventListener("click", () => {
    const id = qid();
    const q = E.getQuestion(id);
    run().checked[id] = true;
    recordAttempt(id, run().answers[id] === q.answer);
    save();
    renderQuestion();
  });
  $("r-next").addEventListener("click", () => {
    const r = run();
    if (r.qIndex < section().ids.length - 1) {
      r.qIndex++;
      save();
      renderQuestion();
    } else finishRun();
  });

  function nextSection(timeUp = false) {
    const r = run();
    if (r.sectionIndex < r.sections.length - 1) {
      if (timeUp) alert(`Time's up for ${SECTION_NAMES[section().key]}. Moving to the next section.`);
      r.sectionIndex++;
      beginSection();
    } else {
      if (timeUp) alert("Time's up. The test is over.");
      finishRun();
    }
  }

  $("r-end").addEventListener("click", () => {
    const r = run();
    if (r.mode !== "mock") return finishRun();
    const unanswered = section().ids.filter((id) => r.answers[id] === undefined).length;
    const msg = `${unanswered ? `${unanswered} question${unanswered > 1 ? "s are" : " is"} unanswered. ` : ""}You won't be able to come back to this section. Continue?`;
    if (confirm(msg)) nextSection(false);
  });
  $("r-quit").addEventListener("click", () => {
    if (run().mode === "mock" && !confirm("Leave the mock? It stays saved, but its clock keeps running.")) return;
    clearInterval(tick);
    if (run().mode !== "mock") store.run = null;
    save();
    renderHome();
    show("home");
  });

  // ---------- results ----------
  function finishRun() {
    clearInterval(tick);
    const r = run();
    const sections = r.sections;
    if (r.mode === "mock") {
      for (const s of sections) for (const id of s.ids) {
        if (r.answers[id] !== undefined) recordAttempt(id, r.answers[id] === E.getQuestion(id).answer);
      }
    }
    const result = E.score(sections, r.answers);
    if (r.mode === "mock") store.mocks.push({ date: new Date().toISOString(), sections: result.sections, total: result.total });
    renderResults(r, result);
    store.run = null;
    save();
    show("results");
  }

  function renderResults(r, result) {
    $("res-title").textContent = r.mode === "mock" ? "Mock results" : r.mode === "review" ? "Review done" : "Practice results";
    $("res-score").textContent = `${result.total.score} out of ${result.total.max}`;
    const rows = r.sections.map((s) => {
      const x = result.sections[s.key];
      return `<tr><td>${s.key === "review" ? "Review" : SECTION_NAMES[s.key]}</td><td class="n">${x.correct}</td><td class="n">${x.wrong}</td><td class="n">${x.blank}</td><td class="n"><strong>${x.score}</strong></td></tr>`;
    }).join("");
    $("res-table").innerHTML = `<thead><tr><th>Section</th><th class="n">Right</th><th class="n">Wrong</th><th class="n">Blank</th><th class="n">Score</th></tr></thead><tbody>${rows}</tbody>`;
    $("res-note").textContent = r.mode === "mock"
      ? "Score = right − 0.25 × wrong. Official results are normalised for test difficulty, so treat this as a raw score. Wrong answers have been added to your review deck."
      : "Questions you got wrong have been added to your review deck.";
    $("res-list").innerHTML = r.sections.flatMap((s) => s.ids).map((id) => {
      const q = E.getQuestion(id);
      const a = r.answers[id];
      const status = a === undefined ? '<span class="bl">Blank</span>' : a === q.answer ? '<span class="ok">Right</span>' : `<span class="ko">Wrong</span> (you chose ${LETTERS[a]}: ${esc(q.options[a])})`;
      return `<li><p class="q">${esc(q.text)}</p><p class="a">${status}. Answer: ${LETTERS[q.answer]}: ${esc(q.options[q.answer])}</p><p class="ex">${esc(q.explanation)}</p></li>`;
    }).join("");
  }
  $("res-home").addEventListener("click", () => { renderHome(); show("home"); });

  // ---------- backup ----------
  $("backup").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(store, null, 2)], { type: "application/json" }));
    a.download = "cent-s-practice-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("restore").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      if (f.size > 5_000_000) throw new Error("it's too large to be a backup from this page");
      const s = clean(JSON.parse(await f.text()));
      if (!s) throw new Error("not a backup from this page");
      store = { ...s, run: null };
      save();
      renderHome();
    } catch (err) {
      alert(`That file couldn't be loaded: ${err.message}.`);
    }
    e.target.value = "";
  });
  $("wipe").addEventListener("click", () => {
    if (!confirm("Delete all your progress, mistakes and mock history on this device?")) return;
    store = blank();
    save();
    renderHome();
  });

  // ---------- start ----------
  fillTopics();
  renderHome();
  if (store.run && store.run.mode === "mock") {
    show("runner");
    renderQuestion();
    startClock();
  } else {
    store.run = null;
    show("home");
  }
})();
