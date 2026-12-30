<div align="center">

<img src="assets/banner.zh-CN.svg" width="100%" alt="DecisionPatchDesk · 逐段取舍，保留你的原意。">

[English](README.md) · **简体中文** · [下载 ZIP](https://github.com/llwwx/DecisionPatchDesk/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/DecisionPatchDesk/actions/workflows/ci.yml) · [反馈问题](https://github.com/llwwx/DecisionPatchDesk/issues)

**逐段取舍两个文本版本的改动，导出合并稿与不含正文的审阅记录。**

</div>

> **1 分钟上手** · [下载并解压](https://github.com/llwwx/DecisionPatchDesk/archive/refs/heads/main.zip)，双击 [index.html](index.html)，选择 **Example A · Protocol**。全程离线。
>
> 审阅实验方案的两处变更。示例 A 只接受新的种子列表，记录显示 **采纳 1 处，保留原文 1 处**。第二处对应输出第 4 行，勾选后会输出两行。

每版最多 400 行，比较前统一为 LF。决策记录不含原文。 [查看输入](examples/fixture.json) · [核对结果](examples/decisions.json)

<a href="assets/demo.png"><img src="assets/demo.png" alt="保留第一处关于种子的改动，不采纳第二处建议。" width="100%"></a>

<div align="center">

[使用场景](#使用场景) · [快速开始](#快速开始) · [计算方法](#计算方法) · [输入与输出](#输入与输出) · [适用边界](#适用边界) · [开发验证](#开发验证) · [许可](#许可)

</div>

## 使用场景

一份实验计划同时变更随机种子列表和报告要求。你可能只想采纳前一项，暂缓后一项。

- 覆盖整版文稿会顺带采纳无关改动。
- 手动复制片段容易漏掉未修改的行。
- 源文变化后继续沿用旧编号，可能勾选到完全不同的内容。

<img src="assets/concept.zh-CN.svg" alt="选择 [0] 后只更新随机种子列表，保留原报告段落。" width="960">

## 快速开始

1. [下载并解压 ZIP](https://github.com/llwwx/DecisionPatchDesk/archive/refs/heads/main.zip)，在解压目录内双击 [index.html](index.html)。页面可独立离线运行，无需安装 Node.js、注册账号或启动服务器。
2. 在 **Example A** 中对比 **All proposed** 与 **Selected edits**，仅勾选 **Accept edit 1** 并下载 `merged.txt`。粘贴两版新文本后点 **Compare revisions**，旧选择会清空。
3. 用 **Open JSON** 载入本地 JSON，也可展开 **Advanced JSON input** 修改输入。点击 **Analyze**，再用 **Download report** 保存 `report.json`。有可导出的结果时，点击 **Export text** 另存 `merged.txt`。

**读图提示** · 每次只调整一处。用 Tab 定位到修改项，按空格切换取舍，焦点会留在当前修改上，方便对照合并稿。

[示例 A](examples/fixture.json) · [示例 B](examples/variant.json) · [浏览器截图](assets/demo.png)

<img src="assets/demo.zh-CN.svg" alt="Node.js · fixture.json · 已采纳的修改 · 示例 A" width="960">

### 编辑决策记录

在 **Example A** 下点击 **Save decisions.json**，即可单独下载[示例明细](examples/decisions.json)。**Download report** 仍导出原版 v1 报告。

决策记录跟随当前预览，包括 **All proposed** 和 **Original**。`id` 与 `accepted` 一样从 0 开始。`before`、`after` 和 `output` 的 `start` 从第 1 行起计，`lines` 为行数，零行表示该位置前的间隙。单独下载的记录省略两版原文，完整报告和合并文件仍含文本。

用 Node.js 22 或更高版本在仓库根目录调用 `decisionLog`，核对示例 A 的 `declined`，预期输出 `1`。

```sh
node -p "require('./core.cjs').decisionLog(require('./examples/fixture.json')).declined"
```

## 计算方法

逐行计算最长公共子序列，用相同行作为锚点，把连续的增删合成一块。路径等长时优先消耗旧行，使重复行也能得到稳定结果。

界面第一个复选框对应编号 `0`。所有模式都会校验 `accepted`。`inserted` 和 `removed` 统计整份提案，包括未采纳的改动。

在仓库根目录使用 Node.js 22 或以上版本运行以下命令。

```sh
node -p "JSON.stringify(require('./core.cjs').analyze(require('./examples/fixture.json'), 'selected').summary)"
```

可把以下代码保存为仓库根目录的 `check.cjs`，运行 `node check.cjs` 接入 CI。断言针对示例 A，换数据时应相应调整。

```js
const { analyze } = require('./core.cjs');
const data = require('./examples/fixture.json');
const r = analyze(data, 'selected');
console.log(r.summary);
if (r.details.merged !== require("./examples/fixture.report.json").details.merged) process.exitCode = 1;
```

## 输入与输出

| 字段 | 约束 |
| --- | --- |
| `before` | 原稿，限 400 行、200,000 个 UTF-16 码元。 |
| `after` | 修改稿，限制同上。末尾换行会产生一个空行。 |
| `accepted` | 不重复、从零开始的修改块编号。`selected` 模式下空列表保留原文。 |

**Merge preview** · `selected` · `all` · `original`. 网页初始值为 `'selected'`，API 默认值为 `'selected'`。

示例 A 是完整的输入对象。调用 `analyze` 时把控件值作为第二个参数传入。

```json
{
  "before": "Goal: reproduce experiment\nProtocol: seed 1\nDataset: v1\nReport results.",
  "after": "Goal: reproduce experiment\nProtocol: seeds 1,2,3\nDataset: v1\nReport metrics and CIs.\nSave raw predictions.",
  "accepted": [
    0
  ]
}
```

[预期报告](examples/fixture.report.json) 的版本为 `schema_version: 1`，包含 `summary`、`details` 和 `artifact`。`details.hunks` 记录每一块的原文与提案，`details.chosen` 列出选中编号。`details.merged` 与可下载的 `merged.txt` 完全一致。

## 适用边界

CRLF 会统一成 LF。工具只按行比较两版文本，合并后的语义需人工复核。导出文本不会修改代码仓库。

示例使用合成数据。浏览器打开的文件上限为 3,000,000 字节。输入在当前标签页内处理，导出的报告可能包含输入值。请使用唯一的 JSON 键和有限数值。编辑器使用 JavaScript 的 `JSON.parse`，重复键只保留最后一个值。

## 开发验证

<img src="assets/badges.zh-CN.svg" alt="Node.js 22+ · 0BSD">

[CI](.github/workflows/ci.yml) 覆盖 Linux、Windows、macOS 及 Node.js 22、24，无需安装第三方包。

```sh
npm test
npm run build
git diff --exit-code -- index.html
npm pack --dry-run
```

修改 [core.cjs](core.cjs) 或 [src](src/) 后，重新生成并一同提交 [index.html](index.html)。在干净的检出目录运行上述检查，可发现生成页与源码不同步的问题。反馈问题时请附最小合成示例。

[测试](tests/) · [贡献指南](CONTRIBUTING.md) · [更新记录](CHANGELOG.md)

## 许可

[0BSD](LICENSE)
