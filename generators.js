/*
 * Question generators. Each one builds a fresh question from a seed and computes its
 * answer in code, so the answer key can't contain a typo. The same seed always gives
 * the same question, which is how wrong answers can be brought back for review later.
 *
 * Every question has exactly 5 options (like the CEnT-S) and exactly one correct option.
 * Wrong options are built from common mistakes where possible, not random numbers.
 */
(function (root) {
  "use strict";

  // ---------- small utilities ----------

  /** Seeded PRNG (mulberry32). */
  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      next,
      int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      pick: (arr) => arr[Math.floor(next() * arr.length)],
      shuffle: (arr) => {
        const a2 = [...arr];
        for (let i = a2.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          [a2[i], a2[j]] = [a2[j], a2[i]];
        }
        return a2;
      },
    };
  }

  const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
  const choose = (n, k) => (k < 0 || k > n ? 0 : Math.round(fact(n) / (fact(k) * fact(n - k))));

  /** "3/4", "-2/5", "7" */
  function frac(num, den) {
    if (den < 0) { num = -num; den = -den; }
    const g = gcd(num, den) || 1;
    const n = num / g;
    const d = den / g;
    return d === 1 ? String(n) : `${n}/${d}`;
  }

  /** Tidy number display: integers stay integers, others get at most 2 decimals. */
  function show(x) {
    if (typeof x === "string") return x;
    const r = Math.round(x * 100) / 100;
    return Number.isInteger(r) ? String(r) : String(r);
  }

  /**
   * Build the 5 options: the correct one plus distractors.
   * Distractor candidates that equal the answer or each other are dropped, and the list
   * is topped up with nearby values so there are always exactly 5 distinct options.
   */
  function options(r, correct, candidates, filler, { positive = false } = {}) {
    // Compare what the student will see, so 3.333 and 3.33 can't both appear as "3.33".
    const key = (v) => show(v);
    const seen = new Set([key(correct)]);
    const wrong = [];
    for (const c of candidates) {
      if (c === null || c === undefined || (typeof c === "number" && !Number.isFinite(c))) continue;
      if (positive && typeof c === "number" && !(Math.round(c * 100) / 100 > 0)) continue;
      if (seen.has(key(c))) continue;
      seen.add(key(c));
      wrong.push(c);
      if (wrong.length === 4) break;
    }
    let k = 1;
    while (wrong.length < 4) {
      const c = filler(k++);
      const bad = positive && typeof c === "number" && !(Math.round(c * 100) / 100 > 0);
      if (!bad && !seen.has(key(c))) { seen.add(key(c)); wrong.push(c); }
      if (k > 200) throw new Error("couldn't build 4 distinct distractors");
    }
    const all = r.shuffle([correct, ...wrong]);
    return { options: all.map(show), answer: all.findIndex((v) => key(v) === key(correct)) };
  }

  const numFiller = (correct, step = 1) => (k) => correct + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step;
  /** Filler for quantities that can't be zero or negative (money, mass, current…). */
  const posFiller = (correct, step = 1) => (k) => correct + k * step;
  /** Put negative numbers in brackets inside expressions: 3 − (−5), not 3 − -5. */
  const par = (n) => (n < 0 ? `(${n})` : String(n));
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  // ---------- generators ----------
  // Each: { id, section, topic, make(r) → {text, options, answer, explanation} }

  const G = [];
  const add = (id, section, topic, make) => G.push({ id, section, topic, make });

  // ===== Mathematics: Numbers =====
  add("pct-change", "math", "Numbers", (r) => {
    const base = r.pick([40, 50, 60, 80, 120, 150, 200, 250, 400]);
    const up = r.pick([10, 20, 25, 30, 40, 50]);
    const down = r.pick([10, 20, 25, 50]);
    const final = base * (1 + up / 100) * (1 - down / 100);
    const change = ((final - base) / base) * 100;
    const o = options(r, Math.round(change * 100) / 100, [up - down, up + down, -(up - down), Math.round((up - down - (up * down) / 100 + 5) * 100) / 100], numFiller(change, 2));
    return {
      text: `A price of €${base} is increased by ${up}% and the new price is then decreased by ${down}%. By what percentage has the original price changed overall? (Negative means a decrease.)`,
      ...o,
      explanation: `Multiply the factors: ${1 + up / 100} × ${1 - down / 100} = ${show((1 + up / 100) * (1 - down / 100))}. The overall change is ${show(change)}%. Simply adding ${up}% and −${down}% gives ${up - down}%, which is wrong because the second change applies to the new price.`,
    };
  });

  add("powers", "math", "Numbers", (r) => {
    const b = r.pick([2, 3, 5]);
    const m = r.int(2, 5);
    const n = r.int(2, 4);
    const k = r.int(1, 3);
    // (b^m)^n / b^k = b^(mn - k)
    const e = m * n - k;
    const o = options(r, `${b}^${e}`, [`${b}^${m + n - k}`, `${b}^${m * n + k}`, `${b}^${m * n}`, `${b * b}^${e}`], (j) => `${b}^${e + j}`);
    return {
      text: `Simplify (${b}^${m})^${n} ÷ ${b}^${k}.`,
      ...o,
      explanation: `A power of a power multiplies exponents: (${b}^${m})^${n} = ${b}^${m * n}. Dividing subtracts exponents: ${b}^${m * n} ÷ ${b}^${k} = ${b}^${e}.`,
    };
  });

  add("fractions", "math", "Numbers", (r) => {
    const a = r.int(1, 5), b = r.int(2, 7), c = r.int(1, 5), d = r.int(2, 7);
    if (gcd(a, b) !== 1 || gcd(c, d) !== 1 || b === d) return null;
    const num = a * d + c * b;
    const den = b * d;
    const o = options(r, frac(num, den), [frac(a + c, b + d), frac(a * c, b * d), frac(num, b + d), frac(a * d - c * b, den)], (k) => frac(num + k, den));
    return {
      text: `Calculate ${a}/${b} + ${c}/${d}.`,
      ...o,
      explanation: `Common denominator ${den}: ${a * d}/${den} + ${c * b}/${den} = ${num}/${den}${frac(num, den) !== `${num}/${den}` ? ` = ${frac(num, den)}` : ""}. Adding tops and bottoms separately (${a + c}/${b + d}) is a classic mistake.`,
    };
  });

  add("sci-notation", "math", "Numbers", (r) => {
    const a = r.int(2, 9), p = r.int(3, 7), b = r.int(2, 9), q = r.int(2, 5);
    const prod = a * b;
    const mant = prod >= 10 ? prod / 10 : prod;
    const exp = prod >= 10 ? p + q + 1 : p + q;
    const right = `${show(mant)} × 10^${exp}`;
    const o = options(r, right, [`${prod} × 10^${p * q}`, `${show(mant)} × 10^${p * q}`, `${show(mant)} × 10^${exp - 1}`, `${show(mant)} × 10^${exp + 1}`], (k) => `${show(mant)} × 10^${exp + k + 1}`);
    return {
      text: `Write (${a} × 10^${p}) × (${b} × 10^${q}) in scientific notation.`,
      ...o,
      explanation: `${a} × ${b} = ${prod} and 10^${p} × 10^${q} = 10^${p + q} (add exponents). ${prod >= 10 ? `${prod} × 10^${p + q} = ${show(mant)} × 10^${exp}, since the number before × must be between 1 and 10.` : ""}`,
    };
  });

  // ===== Mathematics: Algebra =====
  add("linear-eq", "math", "Algebra", (r) => {
    const x = r.int(-6, 9), a = r.pick([2, 3, 4, 5, 6]), b = r.int(-9, 9), c = r.pick([1, 2, 3]);
    if (a === c) return null;
    const d = a * x + b - c * x; // a x + b = c x + d
    const o = options(r, x, [-x, x + 1, Math.round(((d + b) / (a - c)) * 100) / 100, Math.round(((d - b) / (a + c)) * 100) / 100], numFiller(x));
    return {
      text: `Solve for x: ${a}x ${b >= 0 ? "+ " + b : "− " + -b} = ${c === 1 ? "" : c}x ${d >= 0 ? "+ " + d : "− " + -d}`,
      ...o,
      explanation: `Collect x terms on one side: ${a}x − ${c}x = ${d} − ${par(b)}, so ${a - c}x = ${d - b} and x = ${d - b} ÷ ${par(a - c)} = ${x}.`,
    };
  });

  add("system", "math", "Algebra", (r) => {
    const x = r.int(-4, 6), y = r.int(-4, 6);
    const a1 = r.int(1, 4), b1 = r.int(1, 4), a2 = r.int(1, 4), b2 = -r.int(1, 4);
    const c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y;
    if (a1 * b2 - a2 * b1 === 0) return null;
    const right = `x = ${x}, y = ${y}`;
    const o = options(r, right, [`x = ${y}, y = ${x}`, `x = ${-x}, y = ${y}`, `x = ${x}, y = ${-y}`, `x = ${x + 1}, y = ${y - 1}`], (k) => `x = ${x + k}, y = ${y + k}`);
    const term = (coef, v) => (coef === 1 ? v : coef === -1 ? "−" + v : coef + v);
    return {
      text: `Solve the system: ${term(a1, "x")} + ${term(b1, "y")} = ${c1} and ${term(a2, "x")} − ${term(-b2, "y")} = ${c2}.`,
      ...o,
      explanation: `Check by substituting x = ${x}, y = ${y}: ${a1}·${par(x)} + ${b1}·${par(y)} = ${c1} ✓ and ${a2}·${par(x)} − ${-b2}·${par(y)} = ${c2} ✓. (Solve by elimination: multiply to match one coefficient, then subtract.)`,
    };
  });

  add("quad-roots", "math", "Algebra", (r) => {
    const p = r.int(-6, 7), q = r.int(-6, 7);
    if (p === q || p === -q) return null;
    const s = p + q, prod = p * q; // x² − s x + prod = 0
    const kind = r.pick(["sum", "product"]);
    const correct = kind === "sum" ? s : prod;
    const o = options(r, correct, kind === "sum" ? [-s, prod, -prod, s + 1] : [-prod, s, -s, prod + 1], numFiller(correct));
    const bTerm = -s === 0 ? "" : -s > 0 ? ` + ${-s === 1 ? "" : -s}x` : ` − ${s === 1 ? "" : s}x`;
    const cTerm = prod === 0 ? "" : prod > 0 ? ` + ${prod}` : ` − ${-prod}`;
    return {
      text: `What is the ${kind} of the roots of x²${bTerm}${cTerm} = 0?`,
      ...o,
      explanation: `For x² + bx + c = 0 the roots add to −b and multiply to c (Viète). Here the roots are ${p} and ${q}: sum ${s}, product ${prod}.`,
    };
  });

  add("inequality", "math", "Algebra", (r) => {
    const a = r.pick([-4, -3, -2, 2, 3, 4]), b = r.int(-8, 8), c = r.int(-10, 10);
    // a x + b < c  →  x < (c-b)/a if a>0, x > (c-b)/a if a<0
    const v = frac(c - b, a);
    const right = a > 0 ? `x < ${v}` : `x > ${v}`;
    const flipped = a > 0 ? `x > ${v}` : `x < ${v}`;
    const o = options(r, right, [flipped, `x < ${frac(c + b, a)}`, `x > ${frac(c + b, a)}`, `x < ${frac(b - c, a)}`], (k) => `x < ${frac(c - b + k, a)}`);
    return {
      text: `Solve ${a}x ${b >= 0 ? "+ " + b : "− " + -b} < ${c}.`,
      ...o,
      explanation: `${a}x < ${c - b}. Dividing by ${a}${a < 0 ? ", a negative number, flips the inequality sign" : ""}: ${right}.`,
    };
  });

  // ===== Mathematics: Geometry =====
  add("pythagoras", "math", "Geometry", (r) => {
    const [a0, b0, c0] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10]]);
    const k = r.int(1, 3);
    const [a, b, c] = [a0 * k, b0 * k, c0 * k];
    const askHyp = r.next() < 0.5;
    const correct = askHyp ? c : b;
    const o = options(r, correct, askHyp ? [a + b, c + 1, Math.abs(b - a), a * b / 2] : [c - a, c + a, b + 1, b - 1], numFiller(correct));
    return {
      text: askHyp
        ? `A right triangle has legs ${a} cm and ${b} cm. How long is the hypotenuse?`
        : `A right triangle has hypotenuse ${c} cm and one leg ${a} cm. How long is the other leg?`,
      ...o,
      explanation: askHyp ? `c² = ${a}² + ${b}² = ${a * a + b * b}, so c = ${c}.` : `b² = ${c}² − ${a}² = ${c * c - a * a}, so b = ${b}.`,
    };
  });

  add("circle", "math", "Geometry", (r) => {
    const rad = r.int(2, 9);
    const ask = r.pick(["area", "circumference"]);
    const correct = ask === "area" ? `${rad * rad}π` : `${2 * rad}π`;
    const o = options(r, correct, ask === "area" ? [`${2 * rad}π`, `${rad}π`, `${2 * rad * rad}π`, `${(rad * rad) / 2}π`] : [`${rad * rad}π`, `${rad}π`, `${4 * rad}π`, `${rad / 2}π`], (k) => `${(ask === "area" ? rad * rad : 2 * rad) + k}π`);
    return {
      text: `What is the ${ask} of a circle with radius ${rad} cm (in cm${ask === "area" ? "²" : ""})?`,
      ...o,
      explanation: ask === "area" ? `Area = πr² = π·${rad}² = ${rad * rad}π.` : `Circumference = 2πr = 2π·${rad} = ${2 * rad}π.`,
    };
  });

  add("distance", "math", "Geometry", (r) => {
    const [dx0, dy0, d0] = r.pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 6, 10], [12, 5, 13]]);
    const x1 = r.int(-5, 5), y1 = r.int(-5, 5);
    const sx = r.pick([1, -1]), sy = r.pick([1, -1]);
    const x2 = x1 + sx * dx0, y2 = y1 + sy * dy0;
    const o = options(r, d0, [dx0 + dy0, d0 * d0, Math.abs(dx0 - dy0), d0 + 1], numFiller(d0), { positive: true });
    return {
      text: `What is the distance between the points A(${x1}, ${y1}) and B(${x2}, ${y2})?`,
      ...o,
      explanation: `d = √((${x2} − ${par(x1)})² + (${y2} − ${par(y1)})²) = √(${dx0 * dx0} + ${dy0 * dy0}) = √${d0 * d0} = ${d0}.`,
    };
  });

  add("slope", "math", "Geometry", (r) => {
    const x1 = r.int(-5, 4), y1 = r.int(-5, 5), x2 = x1 + r.int(1, 6), y2 = r.int(-6, 6);
    const m = frac(y2 - y1, x2 - x1);
    const o = options(r, m, [frac(x2 - x1, y2 - y1 || 1), frac(-(y2 - y1), x2 - x1), frac(y2 + y1, x2 + x1 || 1), frac(y2 - y1 + 1, x2 - x1)], (k) => frac(y2 - y1 + k + 1, x2 - x1));
    return {
      text: `What is the slope of the line through (${x1}, ${y1}) and (${x2}, ${y2})?`,
      ...o,
      explanation: `Slope = (y₂ − y₁)/(x₂ − x₁) = (${y2} − ${par(y1)})/(${x2} − ${par(x1)}) = ${y2 - y1}/${x2 - x1} = ${m}.`,
    };
  });

  add("angles-polygon", "math", "Geometry", (r) => {
    const n = r.int(5, 12);
    const sum = (n - 2) * 180;
    const askEach = r.next() < 0.5 && sum % n === 0;
    const correct = askEach ? sum / n : sum;
    const o = options(r, correct, askEach ? [360 / n, sum, 180 - 360 / n + 10, (n * 180) / n] : [n * 180, (n - 1) * 180, (n - 3) * 180, 360], numFiller(correct, 10));
    return {
      text: askEach ? `What is each interior angle of a regular polygon with ${n} sides, in degrees?` : `What is the sum of the interior angles of a polygon with ${n} sides, in degrees?`,
      ...o,
      explanation: `Sum of interior angles = (n − 2) × 180° = ${n - 2} × 180° = ${sum}°.${askEach ? ` Each angle of the regular polygon is ${sum}° ÷ ${n} = ${sum / n}°.` : ""}`,
    };
  });

  // ===== Mathematics: Functions =====
  add("composition", "math", "Functions", (r) => {
    const a = r.int(2, 4), b = r.int(-5, 5), c = r.int(1, 3), x = r.int(-3, 3);
    // f(x) = a x + b, g(x) = x² + c; ask f(g(x)) or g(f(x))
    const fg = a * (x * x + c) + b;
    const gf = (a * x + b) ** 2 + c;
    const askFG = r.next() < 0.5;
    const correct = askFG ? fg : gf;
    const o = options(r, correct, [askFG ? gf : fg, a * x + b + x * x + c, (a * x + b) * (x * x + c), correct + a], numFiller(correct));
    return {
      text: `Let f(x) = ${a}x ${b >= 0 ? "+ " + b : "− " + -b} and g(x) = x² + ${c}. What is ${askFG ? "f(g" : "g(f"}(${x}))?`,
      ...o,
      explanation: askFG ? `Work from the inside out. g(${x}) = ${par(x)}² + ${c} = ${x * x + c}, then f(${x * x + c}) = ${a}·${x * x + c} ${b >= 0 ? "+" : "−"} ${Math.abs(b)} = ${fg}.` : `Work from the inside out. f(${x}) = ${a * x + b}, then g(${a * x + b}) = ${par(a * x + b)}² + ${c} = ${gf}.`,
    };
  });

  add("inverse", "math", "Functions", (r) => {
    const a = r.pick([2, 3, 4, 5]), b = r.int(-6, 6), y = r.int(-5, 8);
    // f(x) = a x + b; f⁻¹(y) = (y − b)/a
    const correct = frac(y - b, a);
    const o = options(r, correct, [String(a * y + b), frac(y + b, a), frac(a, y - b || 1), frac(y - b, -a)], (k) => frac(y - b + k, a));
    return {
      text: `f(x) = ${a}x ${b >= 0 ? "+ " + b : "− " + -b}. What is f⁻¹(${y})?`,
      ...o,
      explanation: `f⁻¹(${y}) is the x with f(x) = ${y}: ${a}x ${b >= 0 ? "+" : "−"} ${Math.abs(b)} = ${y}, so x = (${y} − ${par(b)})/${a} = ${correct}.`,
    };
  });

  add("vertex", "math", "Functions", (r) => {
    const h = r.int(-5, 5), k = r.int(-6, 6), a = r.pick([1, 2, -1]);
    // y = a(x − h)² + k expanded: a x² − 2a h x + a h² + k
    const B = -2 * a * h, C = a * h * h + k;
    const right = `(${h}, ${k})`;
    const o = options(r, right, [`(${-h}, ${k})`, `(${h}, ${-k})`, `(${k}, ${h})`, `(${-h}, ${C})`], (j) => `(${h + j}, ${k})`);
    const t = (c, v) => (c === 0 ? "" : `${c > 0 ? " + " : " − "}${Math.abs(c) === 1 && v ? "" : Math.abs(c)}${v}`);
    return {
      text: `What is the vertex of the parabola y = ${a === 1 ? "" : a === -1 ? "−" : a}x²${t(B, "x")}${t(C, "")}?`,
      ...o,
      explanation: `The vertex is at x = −b/(2a) = ${-B}/${par(2 * a)} = ${h}. Substitute x = ${h} into the equation to get y = ${k}.`,
    };
  });

  // ===== Mathematics: Exponentials and logarithms =====
  add("log-value", "math", "Exponentials & logarithms", (r) => {
    const b = r.pick([2, 3, 5, 10]);
    const e = r.int(-2, 5);
    const val = b ** e;
    const shown = e >= 0 ? String(val) : `1/${b ** -e}`;
    const o = options(r, e, [-e, e + 1, e - 1, val], numFiller(e));
    return {
      text: `What is log${sub(b)}(${shown})?`,
      ...o,
      explanation: `log${sub(b)}(${shown}) asks "${b} to what power is ${shown}?" ${b}^${e} = ${shown}, so the answer is ${e}.`,
    };
  });

  add("log-rules", "math", "Exponentials & logarithms", (r) => {
    const b = r.pick([2, 3]);
    const p = r.int(1, 4), q = r.int(1, 4);
    const x = b ** p, y = b ** q;
    const askProduct = r.next() < 0.5;
    const correct = askProduct ? p + q : 2 * p - q;
    const text = askProduct
      ? `Calculate log${sub(b)}(${x}) + log${sub(b)}(${y}).`
      : `Calculate 2·log${sub(b)}(${x}) − log${sub(b)}(${y}).`;
    const o = options(r, correct, askProduct ? [p * q, x + y, x * y, p + q + 1] : [p - q, 2 * (p - q), x * x - y, correct + 1], numFiller(correct));
    return {
      text,
      ...o,
      explanation: askProduct
        ? `log(a) + log(b) = log(ab): log${sub(b)}(${x * y}) = ${p + q}, because ${x} = ${b}^${p} and ${y} = ${b}^${q}.`
        : `2·log${sub(b)}(${x}) = ${2 * p} and log${sub(b)}(${y}) = ${q}; ${2 * p} − ${q} = ${correct}.`,
    };
  });

  add("exp-eq", "math", "Exponentials & logarithms", (r) => {
    const b = r.pick([2, 3, 5]);
    const n = r.int(1, 4), m = r.int(-2, 3);
    const x = n + m; // b^(x − m) = b^n
    const o = options(r, x, [n - m, n, m, b ** n], numFiller(x));
    return {
      text: `Solve ${b}^(x ${m >= 0 ? "− " + m : "+ " + -m}) = ${b ** n}.`,
      ...o,
      explanation: `${b ** n} = ${b}^${n}, so x ${m >= 0 ? "−" : "+"} ${Math.abs(m)} = ${n} and x = ${x}.`,
    };
  });

  // ===== Mathematics: Combinatorics and probability =====
  add("dice", "math", "Combinatorics & probability", (r) => {
    const target = r.int(3, 11);
    let ways = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === target) ways++;
    const correct = frac(ways, 36);
    const o = options(r, correct, [frac(1, 11), frac(ways, 12), frac(ways + 1, 36), frac(1, 6)], (k) => frac(ways + k + 1, 36));
    return {
      text: `Two fair six-sided dice are rolled. What is the probability that the total is ${target}?`,
      ...o,
      explanation: `There are 36 equally likely outcomes and ${ways} of them total ${target}, so P = ${ways}/36${correct !== `${ways}/36` ? ` = ${correct}` : ""}. (The 11 possible totals are not equally likely, so 1/11 is wrong.)`,
    };
  });

  add("combinations", "math", "Combinatorics & probability", (r) => {
    const n = r.int(5, 10), k = r.int(2, 4);
    const correct = choose(n, k);
    const perms = correct * fact(k);
    const o = options(r, correct, [perms, n * k, n ** k, choose(n, k - 1)], numFiller(correct, 3));
    return {
      text: `In how many ways can a committee of ${k} people be chosen from ${n} people?`,
      ...o,
      explanation: `Order doesn't matter, so use combinations: C(${n}, ${k}) = ${n}! / (${k}!·${n - k}!) = ${correct}. Counting ordered selections gives ${perms}, which counts each committee ${fact(k)} times.`,
    };
  });

  add("prob-without-replacement", "math", "Combinatorics & probability", (r) => {
    const red = r.int(2, 6), blue = r.int(2, 6);
    const tot = red + blue;
    const correct = frac(red * (red - 1), tot * (tot - 1));
    const o = options(r, correct, [frac(red * red, tot * tot), frac(red, tot), frac(2 * red, tot), frac(red * (red - 1), tot * tot)], (k) => frac(red * (red - 1) + k, tot * (tot - 1)));
    return {
      text: `A bag has ${red} red and ${blue} blue balls. Two balls are drawn without replacement. What is the probability that both are red?`,
      ...o,
      explanation: `P = (${red}/${tot}) × (${red - 1}/${tot - 1}) = ${red * (red - 1)}/${tot * (tot - 1)}${correct !== `${red * (red - 1)}/${tot * (tot - 1)}` ? ` = ${correct}` : ""}. After the first red ball there ${red - 1 === 1 ? "is" : "are"} ${plural(red - 1, "red ball")} left out of ${tot - 1}.`,
    };
  });

  // ===== Mathematics: Statistics =====
  add("mean-median", "math", "Statistics", (r) => {
    const n = r.pick([5, 7]);
    const data = Array.from({ length: n }, () => r.int(1, 20));
    const sorted = [...data].sort((a, b) => a - b);
    const median = sorted[(n - 1) / 2];
    const mean = data.reduce((a, b) => a + b, 0) / n;
    const askMedian = r.next() < 0.5;
    const correct = askMedian ? median : Math.round(mean * 100) / 100;
    const o = options(r, correct, askMedian ? [data[(n - 1) / 2], Math.round(mean * 100) / 100, sorted[(n - 1) / 2 + 1], sorted[(n - 1) / 2 - 1]] : [median, Math.round((data.reduce((a, b) => a + b, 0) / (n - 1)) * 100) / 100, sorted[n - 1] - sorted[0], Math.round((mean + 1) * 100) / 100], numFiller(correct));
    return {
      text: `What is the ${askMedian ? "median" : "mean"} of: ${data.join(", ")}?`,
      ...o,
      explanation: askMedian
        ? `Sort first: ${sorted.join(", ")}. The middle value (position ${(n + 1) / 2}) is ${median}. Taking the middle of the unsorted list is a common slip.`
        : `Sum = ${data.reduce((a, b) => a + b, 0)}, count = ${n}, mean = ${show(mean)}.`,
    };
  });

  add("mean-missing", "math", "Statistics", (r) => {
    const n = r.int(4, 6);
    const known = Array.from({ length: n - 1 }, () => r.int(5, 20));
    const mean = r.int(8, 16);
    const missing = mean * n - known.reduce((a, b) => a + b, 0);
    if (missing < 0 || missing > 40) return null;
    const o = options(r, missing, [mean, mean * (n - 1) - known.reduce((a, b) => a + b, 0), missing + n, Math.abs(missing - mean)], numFiller(missing));
    return {
      text: `The mean of ${n} numbers is ${mean}. ${n - 1} of them are ${known.join(", ")}. What is the missing number?`,
      ...o,
      explanation: `The total must be ${n} × ${mean} = ${mean * n}. The known numbers add to ${known.reduce((a, b) => a + b, 0)}, so the missing one is ${missing}.`,
    };
  });

  // ===== Reasoning on texts and data =====
  add("table-growth", "reasoning", "Data interpretation", (r) => {
    const years = [2021, 2022, 2023, 2024];
    const start = r.pick([200, 240, 300, 400, 500]);
    const vals = [start];
    for (let i = 1; i < 4; i++) vals.push(Math.round(vals[i - 1] * (1 + r.pick([-0.2, -0.1, 0.1, 0.15, 0.2, 0.25, 0.5]))));
    let best = 1;
    let bestRate = -Infinity;
    for (let i = 1; i < 4; i++) {
      const rate = (vals[i] - vals[i - 1]) / vals[i - 1];
      if (rate > bestRate + 1e-9) { bestRate = rate; best = i; }
    }
    // Ensure a unique maximum relative growth, and that it differs from the biggest absolute rise somewhere for interest.
    const rates = [1, 2, 3].map((i) => (vals[i] - vals[i - 1]) / vals[i - 1]);
    if (rates.filter((x) => Math.abs(x - bestRate) < 1e-9).length > 1) return null;
    const label = (i) => `${years[i - 1]} to ${years[i]}`;
    const o = options(r, label(best), [1, 2, 3].filter((i) => i !== best).map(label).concat(["The growth was the same every year", `${years[0]} to ${years[3]}`]), (k) => `Not enough data (${k})`);
    return {
      text: `A club's membership was: ${years.map((y, i) => `${y}: ${vals[i]}`).join("; ")}. In which period was the percentage growth largest?`,
      ...o,
      explanation: `Percentage change each year: ${[1, 2, 3].map((i) => `${label(i)}: ${show(((vals[i] - vals[i - 1]) / vals[i - 1]) * 100)}%`).join("; ")}. The largest is ${label(best)}. Compare percentages, not just the size of the increase.`,
    };
  });

  add("ratio-share", "reasoning", "Problem solving", (r) => {
    const a = r.int(1, 5), b = r.int(1, 5), c = r.int(1, 4);
    if (gcd(gcd(a, b), c) !== 1) return null;
    const unit = r.int(5, 30);
    const total = (a + b + c) * unit;
    const correct = b * unit;
    const o = options(r, correct, [Math.round(total / 3), a * unit, c * unit, Math.round((total * b) / (a + c))], posFiller(correct, unit), { positive: true });
    return {
      text: `€${total} is shared among Anna, Ben and Carla in the ratio ${a} : ${b} : ${c}. How much does Ben get?`,
      ...o,
      explanation: `There are ${a} + ${b} + ${c} = ${a + b + c} parts, each worth €${total} ÷ ${a + b + c} = €${unit}. Ben gets ${plural(b, "part")} = €${correct}.`,
    };
  });

  add("speed-avg", "reasoning", "Problem solving", (r) => {
    const v1 = r.pick([30, 40, 60]), v2 = r.pick([60, 90, 120]);
    if (v1 === v2) return null;
    const d = r.pick([60, 120, 180]);
    const avg = (2 * d) / (d / v1 + d / v2);
    const o = options(r, Math.round(avg * 100) / 100, [(v1 + v2) / 2, Math.round(avg) + 5, v2 - v1, Math.round(Math.sqrt(v1 * v2) * 100) / 100], numFiller(avg, 5));
    return {
      text: `A cyclist rides ${d} km at ${v1} km/h and then returns the same ${d} km at ${v2} km/h. What is the average speed for the whole trip, in km/h?`,
      ...o,
      explanation: `Average speed = total distance ÷ total time = ${2 * d} ÷ (${d}/${v1} + ${d}/${v2}) = ${2 * d} ÷ ${show(d / v1 + d / v2)} = ${show(avg)} km/h. The simple average (${(v1 + v2) / 2}) is wrong because more time is spent at the slower speed.`,
    };
  });

  add("sequence", "reasoning", "Logical reasoning", (r) => {
    const kind = r.pick(["arith", "geom", "squares"]);
    let seq, next, why;
    if (kind === "arith") {
      const a = r.int(1, 20), d = r.pick([-7, -4, 3, 5, 6, 9]);
      seq = [0, 1, 2, 3, 4].map((i) => a + i * d);
      next = a + 5 * d;
      why = `Each term ${d > 0 ? "adds" : "subtracts"} ${Math.abs(d)}.`;
    } else if (kind === "geom") {
      const a = r.int(1, 4), q = r.pick([2, 3]);
      seq = [0, 1, 2, 3, 4].map((i) => a * q ** i);
      next = a * q ** 5;
      why = `Each term is multiplied by ${q}.`;
    } else {
      const s = r.int(1, 4);
      seq = [0, 1, 2, 3, 4].map((i) => (s + i) ** 2);
      next = (s + 5) ** 2;
      why = `These are the squares ${s}², ${s + 1}², …, so next is ${s + 5}².`;
    }
    const diff = seq[4] - seq[3];
    const o = options(r, next, [seq[4] + diff + 1, seq[4] + (seq[1] - seq[0]), seq[4] * 2, next - 1], numFiller(next, 2));
    return { text: `What comes next? ${seq.join(", ")}, …`, ...o, explanation: `${why} Next: ${next}.` };
  });

  // ===== Physics =====
  add("kinematics", "physics", "Mechanics", (r) => {
    const u = r.pick([0, 2, 4, 5]), a = r.pick([2, 3, 4]), t = r.int(2, 6);
    const s = u * t + 0.5 * a * t * t;
    const o = options(r, s, [u * t + a * t * t, 0.5 * a * t * t, u + a * t, (u + a * t) * t], posFiller(s, 2), { positive: true });
    return {
      text: `A car starts at ${u} m/s and accelerates uniformly at ${a} m/s² for ${t} s. How far does it travel in that time, in metres?`,
      ...o,
      explanation: `s = ut + ½at² = ${u}·${t} + ½·${a}·${t}² = ${u * t} + ${0.5 * a * t * t} = ${s} m.`,
    };
  });

  add("newton2", "physics", "Mechanics", (r) => {
    const m = r.pick([2, 4, 5, 8, 10, 20]), F = r.pick([10, 20, 40, 60, 80]), fr = r.pick([0, 0, 4, 10]);
    if (fr >= F) return null;
    const acc = (F - fr) / m;
    const o = options(r, Math.round(acc * 100) / 100, [F / m, (F + fr) / m, F * m, m / (F - fr)], posFiller(acc, 0.5), { positive: true });
    return {
      text: `A ${m} kg box is pulled with a horizontal force of ${F} N${fr ? ` against a friction force of ${fr} N` : " on a frictionless floor"}. What is its acceleration, in m/s²?`,
      ...o,
      explanation: `${fr ? `Net force = ${F} − ${fr} = ${F - fr} N.` : `With no friction the net force is ${F} N.`} a = F/m = ${F - fr}/${m} = ${show(acc)} m/s².`,
    };
  });

  add("ohm", "physics", "Electricity", (r) => {
    const R1 = r.pick([2, 3, 4, 6]), R2 = r.pick([2, 4, 6, 12]), V = r.pick([12, 24, 36]);
    const series = r.next() < 0.5;
    const Req = series ? R1 + R2 : (R1 * R2) / (R1 + R2);
    const I = V / Req;
    const o = options(r, Math.round(I * 100) / 100, [Math.round((V / (series ? (R1 * R2) / (R1 + R2) : R1 + R2)) * 100) / 100, V * Req, Math.round((V / R1) * 100) / 100, Math.round((Req / V) * 100) / 100], posFiller(I, 0.5), { positive: true });
    return {
      text: `Resistors of ${R1} Ω and ${R2} Ω are connected in ${series ? "series" : "parallel"} to a ${V} V battery. What current does the battery supply, in amperes?`,
      ...o,
      explanation: `${series ? `Series: R = ${R1} + ${R2} = ${Req} Ω.` : `Parallel: R = (${R1}·${R2})/(${R1} + ${R2}) = ${show(Req)} Ω.`} I = V/R = ${V}/${show(Req)} = ${show(I)} A.`,
    };
  });

  add("density", "physics", "Matter", (r) => {
    const m = r.pick([120, 240, 270, 540, 810]), V = r.pick([10, 20, 30, 100]);
    const d = m / V;
    const o = options(r, Math.round(d * 100) / 100, [m * V, Math.round((V / m) * 1000) / 1000, Math.round(d * 10 * 100) / 100, m - V], posFiller(d, 1), { positive: true });
    return {
      text: `An object has mass ${m} g and volume ${V} cm³. What is its density in g/cm³?`,
      ...o,
      explanation: `Density = mass / volume = ${m} / ${V} = ${show(d)} g/cm³.`,
    };
  });

  add("energy", "physics", "Mechanics", (r) => {
    const m = r.pick([1, 2, 5, 10]), h = r.pick([5, 10, 20, 45]);
    const g = 10;
    const v = Math.sqrt(2 * g * h);
    const o = options(r, Math.round(v * 100) / 100, [2 * g * h, g * h, Math.round(Math.sqrt(g * h) * 100) / 100, m * g * h], posFiller(v, 2), { positive: true });
    return {
      text: `A ${m} kg ball is dropped from rest from a height of ${h} m. Ignoring air resistance and taking g = 10 m/s², how fast is it moving just before it hits the ground, in m/s?`,
      ...o,
      explanation: `Potential energy becomes kinetic energy: mgh = ½mv², so v = √(2gh) = √(2·10·${h}) = √${2 * g * h} = ${show(v)} m/s. The mass cancels out.`,
    };
  });

  // ===== Chemistry =====
  const MOLAR = { "H₂O": 18, "CO₂": 44, NaCl: 58.5, "CH₄": 16, "O₂": 32, "NH₃": 17 };
  add("moles", "chemistry", "Stoichiometry", (r) => {
    const sub2 = r.pick(Object.keys(MOLAR));
    const M = MOLAR[sub2];
    const n = r.pick([0.5, 1, 1.5, 2, 3, 4]);
    const mass = M * n;
    const o = options(r, n, [mass * M, Math.round((M / mass) * 100) / 100, n * 2, n + 0.5], posFiller(n, 0.5), { positive: true });
    return {
      text: `How many moles are in ${show(mass)} g of ${sub2}? (Molar mass ${M} g/mol.)`,
      ...o,
      explanation: `n = mass / molar mass = ${show(mass)} / ${M} = ${n} mol.`,
    };
  });

  add("molarity", "chemistry", "Solutions", (r) => {
    const n = r.pick([0.1, 0.2, 0.25, 0.5, 1]), V = r.pick([250, 500, 1000, 2000]);
    const c = n / (V / 1000);
    const o = options(r, Math.round(c * 1000) / 1000, [n * V, c / 10, Math.round((V / 1000 / n) * 1000) / 1000, c * 2, n], posFiller(c, 0.1), { positive: true });
    return {
      text: `${n} mol of a solute is dissolved in water to make ${V} mL of solution. What is the concentration in mol/L?`,
      ...o,
      explanation: `${V} mL = ${V / 1000} L. c = n/V = ${n}/${V / 1000} = ${show(c)} mol/L. Forgetting to convert mL to L is the usual mistake.`,
    };
  });

  add("ph", "chemistry", "Acids & bases", (r) => {
    const e = r.int(1, 5);
    const acid = r.next() < 0.6;
    const correct = acid ? e : 14 - e;
    const o = options(r, correct, acid ? [14 - e, -e, e + 1, 10 - e] : [e, 14 + e, 13 - e, 7 + e], numFiller(correct));
    return {
      text: acid
        ? `What is the pH of a 10⁻${sup(e)} mol/L solution of HCl (a strong acid)?`
        : `What is the pH of a 10⁻${sup(e)} mol/L solution of NaOH (a strong base) at 25 °C?`,
      ...o,
      explanation: acid
        ? `A strong acid is fully dissociated, so [H⁺] = 10⁻${sup(e)} and pH = −log[H⁺] = ${e}.`
        : `[OH⁻] = 10⁻${sup(e)}, so pOH = ${e}. At 25 °C pH + pOH = 14, so pH = ${14 - e}.`,
    };
  });

  add("electrons", "chemistry", "Atomic structure", (r) => {
    const [name, Z, A] = r.pick([["sodium", 11, 23], ["magnesium", 12, 24], ["chlorine", 17, 35], ["calcium", 20, 40], ["oxygen", 8, 16], ["aluminium", 13, 27]]);
    const ask = r.pick(["neutrons", "protons"]);
    const correct = ask === "neutrons" ? A - Z : Z;
    const o = options(r, correct, ask === "neutrons" ? [A, Z, A + Z, A - Z + 1] : [A, A - Z, Z + 1, Z - 1], numFiller(correct));
    return {
      text: `How many ${ask} does an atom of ${name}-${A} (atomic number ${Z}) have?`,
      ...o,
      explanation: ask === "neutrons" ? `Neutrons = mass number − atomic number = ${A} − ${Z} = ${A - Z}.` : `The atomic number is the number of protons: ${Z}.`,
    };
  });

  function sub(n) {
    return String(n).split("").map((d) => "₀₁₂₃₄₅₆₇₈₉"[+d]).join("");
  }
  function sup(n) {
    return String(n).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join("");
  }

  /** Make a question from generator `id` and `seed`. Retries with derived seeds if a draw is rejected. */
  function generate(id, seed) {
    const g = G.find((x) => x.id === id);
    if (!g) throw new Error("unknown generator " + id);
    for (let attempt = 0; attempt < 50; attempt++) {
      const s = (seed + attempt * 7919) >>> 0;
      const q = g.make(rng(s));
      if (q) return { ...q, id: `gen:${id}:${seed}`, section: g.section, topic: g.topic, source: "generated" };
    }
    throw new Error(`generator ${id} kept rejecting draws`);
  }

  const api = { GENERATORS: G, generate, rng, frac, choose };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Generators = api;
})(typeof self !== "undefined" ? self : this);
