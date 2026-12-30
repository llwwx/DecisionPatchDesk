"use strict";
const need = (condition, message) => {
  if (!condition) throw Error(message);
};
const int = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const result = (summary, details, artifact = null) => ({
  schema_version: 1,
  summary,
  details,
  artifact,
});
function table(headers, rows, heat = null) {
  return (
    '<div class="scroll"><table><thead><tr>' +
    headers.map((h) => '<th scope="col">' + esc(h) + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r, i) =>
          "<tr>" +
          r
            .map(
              (v, j) =>
                "<td" +
                (heat && heat[i]?.[j] !== null
                  ? ' style="background:rgba(71,202,180,' +
                    Math.max(0, Math.min(0.75, heat[i][j] * 0.75)) +
                    ')"'
                  : "") +
                ">" +
                esc(v === null ? "—" : v) +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}

function compare(d, mode = "selected") {
  need(
    typeof d.before === "string" &&
      typeof d.after === "string" &&
      d.before.length <= 200000 &&
      d.after.length <= 200000 &&
      Array.isArray(d.accepted) &&
      ["selected", "all", "original"].includes(mode),
    "Invalid revision",
  );
  const split = (s) => s.replaceAll("\r\n", "\n").split("\n"),
    a = split(d.before),
    b = split(d.after),
    n = a.length,
    m = b.length;
  need(n <= 400 && m <= 400, "400 line limit");
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const parts = [],
    hunks = [];
  let i = 0,
    j = 0,
    old = [],
    fresh = [];
  function flush() {
    if (old.length || fresh.length) {
      const h = { id: hunks.length, before: old, after: fresh };
      hunks.push(h);
      parts.push(h);
      old = [];
      fresh = [];
    }
  }
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      flush();
      parts.push({ same: a[i] });
      i++;
      j++;
    } else if (i < n && (j === m || dp[i + 1][j] >= dp[i][j + 1])) old.push(a[i++]);
    else fresh.push(b[j++]);
  }
  flush();
  need(
    Array.from(d.accepted).every((k) => int(k, 0, hunks.length - 1)) &&
      new Set(d.accepted).size === d.accepted.length,
    "Invalid hunk selection",
  );
  const chosen = mode === "all" ? hunks.map((h) => h.id) : mode === "original" ? [] : d.accepted;
  const merged = parts
    .flatMap((p) => (own(p, "same") ? [p.same] : chosen.includes(p.id) ? p.after : p.before))
    .join("\n");
  const report = result(
    {
      changes: hunks.length,
      accepted: chosen.length,
      inserted: sum(hunks.map((h) => h.after.length)),
      removed: sum(hunks.map((h) => h.before.length)),
    },
    { hunks, chosen, merged },
    { name: "merged.txt", type: "text/plain", content: merged },
  );
  return { report, parts };
}
function analyze(d, mode) {
  return compare(d, mode).report;
}
function render(r) {
  return (
    r.details.hunks
      .map(
        (h) =>
          '<section class="hunk"><label><input type="checkbox" data-hunk="' +
          h.id +
          '" ' +
          (r.details.chosen.includes(h.id) ? "checked" : "") +
          "> Accept edit " +
          (h.id + 1) +
          '</label><pre class="minus">' +
          esc(h.before.join("\n")) +
          '</pre><pre class="plus">' +
          esc(h.after.join("\n")) +
          "</pre></section>",
      )
      .join("") +
    '<h3>Merged preview</h3><pre class="plain">' +
    esc(r.details.merged) +
    "</pre>"
  );
}

// Walk the original alignment. Searching for text would misplace repeated lines.
function decisionLog(d, mode = "selected") {
  return logParts(compare(d, mode), mode);
}
function logParts({ report, parts }, mode) {
  let before = 1,
    after = 1,
    merged = 1;
  const decisions = [];
  for (const part of parts) {
    if (own(part, "same")) {
      before++;
      after++;
      merged++;
      continue;
    }
    const take = report.details.chosen.includes(part.id);
    const removed = part.before.length,
      added = part.after.length;
    const kept = take ? added : removed;
    decisions.push({
      id: part.id,
      accepted: take,
      before: { start: before, lines: removed },
      after: { start: after, lines: added },
      output: { start: merged, lines: kept },
    });
    before += removed;
    after += added;
    merged += kept;
  }
  return {
    mode,
    accepted: report.summary.accepted,
    declined: decisions.length - report.summary.accepted,
    decisions,
  };
}
function renderLog(x) {
  if (!x.decisions.length) return "<p>Identical revisions after newline normalization.</p>";
  const range = ({ start, lines }) =>
    lines === 0
      ? "Gap at " + start
      : lines === 1
        ? String(start)
        : start + "–" + (start + lines - 1);
  return (
    '<div class="insight"><strong>' +
    x.accepted +
    "</strong> accepted · " +
    x.declined +
    ' kept original<span class="accent">No source text in log</span></div>' +
    table(
      ["Edit", "Decision", "Original", "Proposed", "Output"],
      x.decisions.map((row) => [
        row.id + 1,
        row.accepted ? "Accept" : "Keep",
        range(row.before),
        range(row.after),
        range(row.output),
      ]),
    )
  );
}

if (typeof module !== "undefined") module.exports = { analyze, render, decisionLog, renderLog };
