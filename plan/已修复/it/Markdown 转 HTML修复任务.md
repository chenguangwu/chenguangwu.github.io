# Markdown 转 HTML修复任务

- 工具页：`tools/it/markdown-to-html.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：Markdown转HTML-压缩删除行内文字空格

# Markdown 转 HTML：压缩删除行内文字空格

- 受影响工具：`tools/it/markdown-to-html.html`
- 问题：压缩模式对生成的 HTML 全局删除标签之间的空白。输入 `**hello** **world**` 时，代码中的两个 `strong` 标签之间的有效空格被删除，粘贴渲染后变成 `helloworld`，与工具预览不一致；源码推导，待浏览器复核。
- 解决方案：采用保留文本节点语义的 HTML 压缩方式，避免删除行内元素间有意义的空白；覆盖相邻粗体、链接和代码等场景，并比较压缩前后的渲染文本。
## 修复记录（2026-12-02）

### 原问题
- 压缩模式原先用 `outHtml.replace(/>\s+</g,'><')` 全局删除所有标签间空白，把相邻行内元素（两个 `strong`、链接、代码之间）的语义空格一并吞掉，渲染成 `helloworld`。

### 修复位点
- `tools/it/markdown-to-html.html` 压缩分支移除该全局 strip；压缩仅保留代码面板的单行差异，不再删标签间文本节点空白。

### 验证证据
- `node scripts/verify_it_calc.js it/markdown-to-html` **14/14**；探针断言代码面板转义后含 `&lt;/strong&gt; &lt;strong&gt;`（strong 间保留单空格）。

### 剩余限制
- 未在真机浏览器复核压缩后整页渲染文本；本段未重跑 `_build.py` 构建产物。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/markdown-to-html` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
