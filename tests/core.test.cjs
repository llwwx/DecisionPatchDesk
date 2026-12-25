const assert = require("node:assert/strict");
const { analyze, render } = require("../core.cjs");
const fixture = require("../examples/fixture.json"),
  variant = require("../examples/variant.json");
const test = require("node:test");
test("domain oracle", () => {
  const r = analyze(fixture);
  assert.equal(r.summary.changes, 2);
  assert.match(r.details.merged, /seeds 1,2,3/);
  assert.match(r.details.merged, /Report results\./);
  assert.equal(analyze(fixture, "original").details.merged, fixture.before);
  assert.equal(analyze(fixture, "all").details.merged, fixture.after);
  assert.equal(analyze(variant).details.merged, "Keep A\nRemove B\nKeep C\nAdd D");
  assert.throws(() => analyze({ ...fixture, accepted: [4] }));
});
test("both examples and deterministic output", () => {
  for (const data of [fixture, variant]) {
    const a = analyze(data, "selected");
    assert.deepEqual(a, analyze(data, "selected"));
    assert.equal(a.schema_version, 1);
    assert.doesNotThrow(() => JSON.stringify(a));
    assert.equal(typeof render(a), "string");
  }
});
test("invalid input", () => {
  assert.throws(() => analyze({}, "selected"));
});
