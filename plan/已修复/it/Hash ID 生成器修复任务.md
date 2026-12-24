# Hash ID 生成器修复任务

- 工具页：`tools/it/hash-id-generator.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-07-it-第930批-HashID标准实现与输入校验-历史默认不保存

# 第930批：HashID 标准实现 / 输入校验 / 历史默认不保存

## 修复卡
- `plan/it/HashID-自定义算法与解码不符合页面承诺.md`
- `plan/it/HashID-输入被截断且字母表长度未校验.md`
- `plan/it/HashID-盐值与数字自动写入历史及导出.md`

## 改动
### `tools/it/hash-id-generator.html`
- 用 `makeHashids()` 完整移植 Hashids 1.3.1 参考算法（salt、min length、alphabet、分隔符、guards、lottery、reorder、ensure length、encode/decode 双向校验），不再用页面自造的 LCG 简化算法。
- 标准向量已对齐：`salt="this is my salt", min=0, encode(12345)=NkK9`、`encode(1,2,3)=laHquq`、`salt="my", encode(1,2,3)=KPUECG`。
- 真正实现解码：新增“要解码的 HashID”输入与解码按钮；同一 salt/字母表/最小长度下可解回原数组，参数不一致时明确提示而不是显示“请使用服务端库”。
- 输入校验：逐项必须匹配完整非负整数，`1.5`、负号、`2x` 整体拒绝；超过 `Number.MAX_SAFE_INTEGER` 拒绝；最小长度统一限制 0–32；字母表至少 16 个且不允许重复字符。
- 编码/解码结果分别复制；输出标签按语言显示 `Input` / `Decoded`。
- 历史默认不保存：新增显式复选框 `saveHistory`（默认未勾选），只有用户主动勾选才把 salt/数字/字母表写入本地历史；生成失败时清空结果并阻止记录。
- 快照改为显式采集 `salt/nums/minLen/alphabet/hashid/saveHistory`，避免 harness 或不同 DOM 形态下漏采；当前明细导出仍保留，历史导出分离。
- 公式、说明、SEO 深解、FAQ 同步：示例改为标准向量，明确“减少暴露业务序号，不用于防枚举/权限校验”；指南正文与 JSON-LD 同步，删除 `o2fXhV` 旧示例。
- 更新 `i18n/tools/en/it/hash-id-generator.json`、`i18n/guides/hash-id-generator-guide.json`、`i18n/tools/content_deepdive.json`（indent=1）。

## 验证
- `python3 _build.py` 通过（多次构建核对公式、指南、深解与代码存活；`content_deepdive.json` 保持 indent=1）。
- `node scripts/verify_it_calc.js`：**2965/2965** 全量通过（HashID 单页 11/11）。
- `node scripts/verify_it_calc.js it/hash-id-generator`：11/11；标准向量与解码、非法数字、minLen=42、重复字母表、安全整数、历史开关均覆盖。
- 英文探针 `it/hash-id-generator` **0 残留**；中英文烟测均 0 异常。
- Puppeteer 真机：
  - 默认页 `HashID: zNWHXS4v`；`salt=this is my salt, nums=12345, min=0` 编码 `NkK9`，输入 `NkK9` 解码 `[12345]`；非法 `1.5` 输出“每个输入项都必须是完整的非负整数”，`valid=false`、`enc=''`。
  - 历史未勾选时 `TBKit.history.list().length=0`；勾选后 `n=1`，记录含 `salt=real-salt-930`、`nums=987654321`、`结果=HashID: rdlnPO6l...`。
  - 英文态编码输出 `HashID: NkK9Input: [12345]`，解码输出 `Decoded: [12345]HashID: NkK9`，标签/按钮/历史提示均英文。
- 指南旧 `o2fXhV`、`?id=laHqu`、`防止遍历` 已清除，JSON-LD 同步。

## 未覆盖/说明
- 本批只跑 IT 分类 verify 与 HashID 专项英文探针/烟测、Puppeteer，未跑全量 `scripts/run_gates.py`；全量门禁留待批次收口统一执行。
- 字母表按页面约束拒绝重复字符；Hashids 参考库对重复字母表是去重而非报错，因此仅在合法唯一字母表上承诺跨语言互通。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/hash-id-generator` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
