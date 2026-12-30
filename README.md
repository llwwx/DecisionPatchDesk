<div align="center">

<img src="assets/banner.svg" width="100%" alt="DecisionPatchDesk · A careful edit, one change at a time.">

**English** · [简体中文](README.zh-CN.md) · [Download ZIP](https://github.com/llwwx/DecisionPatchDesk/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/DecisionPatchDesk/actions/workflows/ci.yml) · [Issues](https://github.com/llwwx/DecisionPatchDesk/issues)

**Review two text revisions line by line. Accept individual edits, then export the merged text and a decision log.**

</div>

> **One-minute demo** · [Download and extract the ZIP](https://github.com/llwwx/DecisionPatchDesk/archive/refs/heads/main.zip), open [index.html](index.html) and select **Example A · Protocol**. Everything runs offline.
>
> Review two edits to an experiment protocol. Example A accepts only the new seed list. The log shows **1 accepted, 1 kept** and locates the second decision on output line 4. Tick that edit to preview two output lines instead.

Line matching uses LF-normalized text and a 400-line limit per revision. The log omits source text. [See the input](examples/fixture.json) · [Check the result](examples/decisions.json)

<a href="assets/demo.png"><img src="assets/demo.png" alt="Review a seed change without accepting the second proposal." width="100%"></a>

<div align="center">

[Why it helps](#why-it-helps) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Input and output](#input-and-output) · [Limits](#limits) · [Development](#development) · [License](#license)

</div>

## Why it helps

A proposed experiment plan expands the seed list and changes the reporting policy. You may agree with the first change and want to defer the second.

- Copying a full revision silently accepts unrelated edits.
- Pasting fragments manually can drop unchanged lines.
- Reusing old change numbers after editing the source can select different text.

<img src="assets/concept.svg" alt="Selection [0] changes the seed list and leaves the reporting paragraph intact." width="960">

## Quick start

1. [Download and extract the ZIP](https://github.com/llwwx/DecisionPatchDesk/archive/refs/heads/main.zip). Open [index.html](index.html) **from the extracted folder**. The single page runs offline without Node.js, an account or a server.
2. In **Example A**, compare **All proposed** with **Selected edits**. Keep only **Accept edit 1** and download `merged.txt`. For fresh text, paste both revisions and click **Compare revisions** to clear the old selection.
3. Use **Open JSON** or expand **Advanced JSON input** and edit the JSON, then click **Analyze**. **Download report** saves `report.json`. **Export text** saves `merged.txt` when available.

**Reading the view** · Change one decision at a time. Use Tab and Space on an edit to compare the merged text without losing your place.

[Example A](examples/fixture.json) · [Example B](examples/variant.json) · [Browser screenshot](assets/demo.png)

<img src="assets/demo.svg" alt="Node.js · fixture.json · Accepted changes · Example A" width="960">

### Review record

On **Example A**, click **Save decisions.json** for the [separate diagnostic file](examples/decisions.json). **Download report** still exports the original v1 report.

The decision file follows the active preview, including **All proposed** and **Original**. `id` is zero-based like `accepted`. For `before`, `after` and `output`, `start` is one-based and `lines` is the span length. Zero lines identify a gap before that position. This separate download omits both revisions. The full report and merged file still include text.

From the project root with Node.js 22 or newer, check `declined` for Example A using `decisionLog`. Expected output is `1`.

```sh
node -p "require('./core.cjs').decisionLog(require('./examples/fixture.json')).declined"
```

## How it works

A longest common subsequence of lines anchors unchanged text. Adjacent insertions and deletions become one hunk. Equal-length paths consume the old line first so repeated lines produce a stable diff.

The first checkbox maps to ID `0`. Every mode validates `accepted`. The `inserted` and `removed` totals describe the entire proposal, including changes you decline.

Run the following from the repository root using Node.js 22 or newer.

```sh
node -p "JSON.stringify(require('./core.cjs').analyze(require('./examples/fixture.json'), 'selected').summary)"
```

A small CI check for Example A can use the same analyzer. Save this as `check.cjs` in the repository root and run `node check.cjs`. The condition is specific to this example.

```js
const { analyze } = require('./core.cjs');
const data = require('./examples/fixture.json');
const r = analyze(data, 'selected');
console.log(r.summary);
if (r.details.merged !== require("./examples/fixture.report.json").details.merged) process.exitCode = 1;
```

## Input and output

| Field | Contract |
| --- | --- |
| `before` | Original text. Up to 400 lines and 200,000 UTF-16 units. |
| `after` | Proposed text with the same limits. A final newline creates a trailing empty line. |
| `accepted` | Distinct zero-based hunk IDs. An empty list keeps the original in `selected` mode. |

**Merge preview** · `selected` · `all` · `original`. The browser starts at `'selected'`. The API default is `'selected'`.

Example A is a complete input object. Pass the control value as the second argument to `analyze`.

```json
{
  "before": "Goal: reproduce experiment\nProtocol: seed 1\nDataset: v1\nReport results.",
  "after": "Goal: reproduce experiment\nProtocol: seeds 1,2,3\nDataset: v1\nReport metrics and CIs.\nSave raw predictions.",
  "accepted": [
    0
  ]
}
```

The [expected report](examples/fixture.report.json) uses `schema_version: 1` and contains `summary`, `details` and `artifact`. `details.hunks` records each original and proposed block. `details.chosen` lists selected IDs. `details.merged` matches the downloadable `merged.txt` exactly.

## Limits

CRLF becomes LF. This is a two-text, line-level comparison. Review the combined meaning yourself. Saving the text does not update a repository.

The examples are synthetic. Files opened in the browser are limited to 3,000,000 bytes. Data stays in the tab until you save a report. Reports may contain your input values. Use distinct JSON keys and finite numbers. The editor uses JavaScript `JSON.parse` and duplicate keys keep the last value.

## Development

<img src="assets/badges.svg" alt="Node.js 22+ · 0BSD">

[CI](.github/workflows/ci.yml) covers Node.js 22 and 24 on Linux, Windows and macOS. No packages are required.

```sh
npm test
npm run build
git diff --exit-code -- index.html
npm pack --dry-run
```

Edit [core.cjs](core.cjs) or [src](src/) and rebuild before committing [index.html](index.html). The diff check detects a stale generated page on a clean checkout. Include a minimal synthetic example in a bug report.

[Tests](tests/) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## License

[0BSD](LICENSE)
