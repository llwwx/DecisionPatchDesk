"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze, decisionLog, renderLog } = require("../core.cjs");
const fixture = require("../examples/fixture.json");
const variant = require("../examples/variant.json");
const config = require("../config.json");
test("side report is reproducible, serializable and leaves the input unchanged", () => {
  for (const d of [fixture, variant]) {
    const copy = structuredClone(d);
    const x = decisionLog(d, config.default);
    assert.deepEqual(d, copy);
    assert.deepEqual(x, JSON.parse(JSON.stringify(x)));
    assert.deepEqual(x, decisionLog(copy, config.default));
    assert.doesNotMatch(renderLog(x), /\b(?:undefined|NaN|Infinity)\b/);
  }
  assert.throws(() => decisionLog(null));
});

test("review record excludes text and reuses the exact LCS decisions", () => {
  const log = decisionLog(fixture);
  assert.equal(log.accepted, 1);
  assert.equal(log.declined, 1);
  assert.deepEqual(log.decisions[1].output, { start: 4, lines: 1 });
  assert.deepEqual(log.decisions[1].after, { start: 4, lines: 2 });
  assert.doesNotMatch(JSON.stringify(log), /seed|Goal|Dataset/);
  assert.equal(decisionLog(fixture, "all").decisions[1].output.lines, 2);
});
test("gaps, repeated lines, CRLF and final newline retain stable coordinates", () => {
  const d = { before: "A\r\nA\r\nB", after: "A\nB\n", accepted: [0, 1] };
  assert.deepEqual(
    decisionLog(d).decisions.map((x) => x.output),
    [
      { start: 2, lines: 0 },
      { start: 3, lines: 1 },
    ],
  );
  assert.equal(decisionLog({ ...d, after: d.before, accepted: [] }).decisions.length, 0);
  assert.throws(() => decisionLog({ ...d, accepted: Array(1) }));
});
test("output ranges point at the chosen text in every combination", () => {
  const input = {
    before: "one\nX\ntwo\nY\nthree",
    after: "one\nA\nB\ntwo\nthree\nZ",
    accepted: [],
  };
  for (let bits = 0; bits < 8; bits++) {
    const d = { ...input, accepted: [0, 1, 2].filter((i) => bits & (1 << i)) };
    const { merged, hunks } = analyze(d).details;
    for (const r of decisionLog(d).decisions) {
      const i = r.output.start - 1;
      assert.deepEqual(
        merged.split("\n").slice(i, i + r.output.lines),
        r.accepted ? hunks[r.id].after : hunks[r.id].before,
      );
    }
  }
});

test("documented diagnostic matches the complete standalone export", () => {
  const expected = require("../examples/decisions.json");
  assert.deepEqual(decisionLog(fixture, config.default), expected);
});
