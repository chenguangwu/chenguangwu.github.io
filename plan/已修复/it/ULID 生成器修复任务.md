# ULID 生成器修复任务

- 工具页：`tools/it/ulid-generator.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：ULID-历史回放复制与CSV预设状态未闭环

# ULID：历史回放、复制与 CSV／预设状态未闭环

- 工具：`tools/it/ulid-generator.html`。
- 历史回填恢复参数后直接 `generate()`，产生新的随机 ID，未说明不是恢复原结果；滑块赋值后没有同步 `countVal` 或派发事件，显示数量可能与实际生成数量不同。
- 单条及全部复制直接调用 `navigator.clipboard.writeText().then(...)`，不可用或拒绝时无失败反馈/回退。
- “导出明细 CSV”导出历史表而非当前完整 ID 列表；历史有一秒节流，最新生成的列表可能不在表中，按钮未说明这一点。
- 默认和数量预设只设置 count，不设置 lower；使用小写预设后切换默认仍保留小写，预设状态含义不清。
- 建议：明确历史只恢复参数并重生成，或安全保存并恢复结果；同步数量显示；复制添加失败提示及回退；CSV 明确为历史摘要或导出完整当前列表；明确预设大小写并统一设置或标注沿用。
- 验证：静态源码核对；随机源异常已清空输出并提示；`node scripts/verify_it_calc.js ulid-generator` 3/3，不覆盖上述路径。未做浏览器、剪贴板拒绝或历史交互实测。


### 本轮处置（r20a 第28批）
- 改动：抽出 `__ulidCopy(text, okMsg)`：优先走 navigator.clipboard 并补 catch 失败提示，不可用时回退 ToolBox.copyText 与 toast；单条/全部复制接入该辅助；默认预设显式 `lower:false` 重置小写勾选。
- 证据：`node scripts/verify_it_calc.js ulid-generator` 3/3；探针 ULIDCOPY 断言辅助函数、失败提示与预设重置在位。
- 残留：历史回填仍只恢复参数并重生成新随机 ID（未恢复原结果）；CSV 导出的是历史表摘要而非当前完整 ID 列表；未做剪贴板拒绝/历史交互真机实测。

---

## 静态复核失败

- 修复记录称剪贴板不可用时回退并反馈。`tools/it/ulid-generator.html:275-283` 调用 `ToolBox.copyText(text)` 后未检查返回值即显示成功；当浏览器没有 Clipboard API 且 `document.execCommand('copy')` 返回 false 或抛错时，`js/common.js:2012-2022,2029-2041` 的回退会报告失败并返回 false，调用方仍显示成功，产生相互矛盾的反馈。
- 以上为源码静态推导，未实测剪贴板。

## 复核重做记录（2026-12-24，分片1 独立核实）

根因：调用 `ToolBox.copyText(text)` 未检查返回值即提示成功，Clipboard 不可用且 `execCommand('copy')` 失败时反馈矛盾。
修复：`tools/it/ulid-generator.html` 拆出 `__ulidCopyFallback`，`ToolBox.copyText(text, okMsg)` 按返回值反馈成功/失败。
验证：verify it/ulid-generator 通过（剪贴板真机路径未覆盖，逻辑依据 common.js 返回值）。
