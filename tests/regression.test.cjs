"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze, render } = require("../core.cjs");
const fixture = require("../examples/fixture.json");
const variant = require("../examples/variant.json");
const config = require("../config.json");

test("the default browser control reproduces the complete published example", () => {
  const expected = require("../examples/fixture.report.json");
  const snapshot = structuredClone(fixture);
  assert.deepEqual(analyze(fixture, config.default), expected);
  assert.deepEqual(fixture, snapshot);
  assert.doesNotMatch(render(expected), /\b(?:NaN|Infinity|undefined)\b/);
  for (const data of [fixture, variant]) {
    for (const arg of config.options?.map(([v]) => v) ?? [config.min, config.default, config.max]) {
      const r = analyze(data, arg);
      assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
      assert.equal(render(r), render(analyze(data, arg)));
    }
  }
});
test("a non-object root or missing required field cannot produce a report", () => {
  for (const d of [null, false, 0, [], "text"]) assert.throws(() => analyze(d));
  for (const field of Object.keys(fixture)) {
    const data = structuredClone(fixture);
    delete data[field];
    assert.throws(() => analyze(data), field);
  }
});

test("all selections reconstruct their endpoints for repeated lines, empty and trailing lines", () => {
  const inputs = ["", "A", "B", "A\n", "A\nB", "B\nA", "A\nA\nB", "A\r\nB\r\n"];
  for (const before of inputs)
    for (const after of inputs) {
      const data = { before, after, accepted: [] };
      const initial = analyze(data);
      assert.equal(initial.artifact.content, before.replaceAll("\r\n", "\n"));
      const accepted = initial.details.hunks.map((h) => h.id);
      assert.equal(analyze({ ...data, accepted }).artifact.content, after.replaceAll("\r\n", "\n"));
    }
  assert.deepEqual(analyze({ before: "A\nB", after: "B\nA", accepted: [] }).details.hunks, [
    { id: 0, before: ["A"], after: [] },
    { id: 1, before: [], after: ["A"] },
  ]);
});

test("line and text limits, invalid hunk IDs and HTML-sensitive revisions", () => {
  const data = { before: "\n".repeat(399), after: "<new>&", accepted: [0] };
  assert.equal(analyze(data).details.merged, data.after);
  assert.match(render(analyze(data)), /&lt;new&gt;&amp;/);
  assert.throws(() => analyze({ ...data, before: "\n".repeat(400) }), /400/);
  assert.throws(() => analyze({ ...data, before: "a".repeat(200001) }));
  assert.throws(() => analyze(data, "other"));
  for (const accepted of [null, [0, 0], [true], [-1], [0.2], [1]])
    assert.throws(() => analyze({ ...data, accepted }, "all"));
});
