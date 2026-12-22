# CEnT-S Practice

**A self-contained practice environment for the CEnT-S university entrance test.**

Practise a full timed mock, focus on one section or topic, review mistakes on a spaced schedule and identify weaker topics. The app is a static browser application: there is no account or application server, and study progress stays in the browser unless exported.

![Timed mock interface](docs/mock.png)

![Topic practice interface](docs/practice.png)

## Learning and practice modes

- **Full mock:** timed sections in sequence, with navigation rules applied per section.
- **Section and topic practice:** untimed questions with immediate feedback and explanations.
- **Scoring:** correct, incorrect and blank responses are scored using the configured test rules.
- **Spaced review:** incorrect answers return to a review deck on increasing intervals; a repeated mistake resets the review schedule.
- **Topic analytics:** accuracy summaries highlight topics with enough attempts to be meaningful.
- **Question generation:** seeded generators create repeatable quantitative and science questions with programmatically calculated answers.
- **Written question bank:** curated reading passages and subject questions complement generated items.
- **Local progress:** browser storage and file-based backup keep practice data under the learner's control.

## Test format and content

The current configuration models a 65-question, six-section, 140-minute CEnT-S practice format. Section counts and timings are centralised in `engine.js`, so they can be updated when CISIA changes the official specification.

**This is an independent practice project, not an official CISIA product.** Always verify current format, syllabus and scoring on the official CISIA site before sitting the test. Practice scores are raw and should not be treated as an official score prediction.

## Question quality checks

The question tests use repeatable seeds to verify option counts, uniqueness and deterministic output. Selected generators are solved independently in tests so the computed answer is checked through a second route rather than only against the generator's own output.

## Run locally

Open `index.html` in a browser. For the test suite (Node.js 18 or newer):

```bash
npm install
npx playwright install chromium
npm test
```

## Architecture

| File | Responsibility |
|---|---|
| `generators.js` | Seeded question generators |
| `bank.js` | Written questions and reading passages |
| `engine.js` | Test format, mock state, scoring, review schedule and topic statistics |
| `app.js` | Browser interface and persistence |
| `tests/` | Generator, engine and browser checks |

## Known limitations

- Some subject areas have a smaller written bank than others, so repeats can occur.
- Generated questions are useful for practising fundamentals but do not reproduce the full variety or difficulty of official items.
- Raw practice scores are not converted to an official normalised score.
- Progress is tied to the browser profile unless a backup is exported.

## Security and privacy

The project runs client-side and does not require a login. See [`SECURITY.md`](SECURITY.md) for the security model and reporting instructions.

## License

MIT. See [`LICENSE`](LICENSE).
