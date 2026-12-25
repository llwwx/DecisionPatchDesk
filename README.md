# DecisionPatchDesk

> Compare two text revisions and select individual edit hunks for export.

![Actual local browser screenshot](assets/demo.png)

[中文说明](README.zh-CN.md) · [Open index.html](index.html) · [Example A](examples/fixture.json) · [Example B](examples/variant.json)

## Quick start

Download this repository and open `index.html` with a modern browser. No server, build step, account, API key or GPU is needed. Paste raw text directly with the dedicated editor, or open a local JSON file or paste/edit data, select the analysis control, then download the JSON report. If the operation produces a file (e.g. CSV, SVG or merged text), **Download artifact** saves it separately.

## Input contract

before and after strings (LF or CRLF), accepted list of zero-based hunk indices. Mode preview selected, all proposed, or original; click edit checkboxes to update selected merge.

## Boundaries

Line-level LCS with deterministic tie break, at most 400 lines each. No semantic conflict resolution, no repo writes. Output is plain text.

Data is synthetic in the examples. Everything runs locally, no network requests or persistent storage. JSON numbers use JavaScript number semantics.

## Development

Node.js 22+; no dependencies.

```sh
npm test
npm run build
```

The shipped HTML inlines `core.cjs` and the UI source; regenerate it after changes. `core.cjs` exposes the domain analyzer and render function for Node consumers. Contributions with reproducible counterexamples are welcome.

License: 0BSD.
