// Browser tests. Skipped automatically when Playwright isn't installed.
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");

let chromium;
try { ({ chromium } = require("playwright")); } catch { /* not installed */ }
const url = "file://" + path.join(__dirname, "..", "index.html");

test("browser flows", { skip: !chromium && "playwright not installed" }, async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const errors = [];
  const newPage = async () => {
    const page = await browser.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (/Content Security Policy/.test(m.text())) errors.push(m.text()); }); // CSP violations fail the run
    page.on("dialog", (d) => d.accept());
    await page.goto(url);
    return page;
  };

  await t.test("home shows the 65-question format and guessing table", async () => {
    const page = await newPage();
    assert.match(await page.textContent("#format"), /Total\s*65\s*140 min/);
    assert.match(await page.textContent("#guess"), /\+0\.063/);
  });

  await t.test("a mock runs section by section and is scored", async () => {
    const page = await newPage();
    await page.click("#start-mock");
    assert.match(await page.textContent("#r-section"), /Section 1 of 6: Reading/);
    assert.match(await page.textContent("#clock"), /^(30:00|29:5\d) left$/);
    await page.click(".opt >> nth=0");
    assert.match(await page.textContent("#r-progress"), /1 of 10 answered/);
    await page.click("#r-end");
    assert.match(await page.textContent("#r-section"), /Section 2 of 6: Mathematics/);
    assert.equal(await page.locator("#r-palette button").count(), 15);
    for (let i = 0; i < 5; i++) await page.click("#r-end");
    assert.ok(await page.isVisible("#results"));
    const score = await page.textContent("#res-score");
    assert.ok(score === "1 out of 65" || score === "-0.25 out of 65", score);
    await page.click("#res-home");
    assert.equal(await page.locator("#history tbody tr").count(), 1);
  });

  await t.test("practice shows the answer and saves a mistake for review", async () => {
    const page = await newPage();
    await page.selectOption("#pr-section", "physics");
    await page.selectOption("#pr-count", "5");
    await page.click("#start-practice");
    const right = await page.evaluate(() => {
      const r = JSON.parse(localStorage.getItem("cent-s-practice:v1")).run;
      return Engine.getQuestion(r.sections[0].ids[0]).answer;
    });
    await page.click(`.opt >> nth=${(right + 1) % 5}`);
    await page.click("#r-check");
    assert.match(await page.textContent("#r-feedback"), /Not quite/);
    assert.equal(await page.locator(".opt.is-right").count(), 1);
    await page.click("#r-end");
    await page.click("#res-home");
    const cards = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("cent-s-practice:v1")).cards).length);
    assert.equal(cards, 1);
  });

  await t.test("a mock in progress survives a reload and can be resumed", async () => {
    const page = await newPage();
    await page.click("#start-mock");
    await page.click(".opt >> nth=2");
    await page.reload();
    assert.ok(await page.isVisible("#runner"));
    assert.match(await page.textContent("#r-progress"), /1 of 10 answered/);
    await page.click("#r-quit");
    assert.ok(await page.isVisible("#resume-mock"));
    await page.click("#resume-mock");
    assert.ok(await page.isVisible("#runner"));
  });

  await t.test("works on a phone-sized screen without sideways scrolling", async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 740 } });
    await page.goto(url);
    await page.click("#start-mock");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `overflow ${overflow}px`);
  });

  await t.test("a crafted backup can't inject HTML", async () => {
    const page = await newPage();
    const evil = '<img src=x onerror="window.pwned=1">';
    const backup = {
      attempts: [{ id: evil, correct: true, at: 1 }, { id: "bank:1", correct: false, at: Date.now() }],
      cards: { [evil]: { box: 1, due: 0 } },
      mocks: [{ date: "2026-11-01", sections: { reading: { score: evil } }, total: { score: evil } }],
      seen: [evil],
    };
    await page.setInputFiles("#restore", { name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
    await page.waitForFunction(() => document.querySelectorAll("#history tbody tr").length === 1);
    assert.equal(await page.locator("#history img, #weak img").count(), 0);
    assert.equal(await page.evaluate(() => window.pwned), undefined);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("cent-s-practice:v1")));
    assert.deepEqual(saved.attempts.map((a) => a.id), ["bank:1"]);
    assert.deepEqual(Object.keys(saved.cards), []);
  });

  await t.test("no page errors", () => assert.deepStrictEqual(errors, []));
});
