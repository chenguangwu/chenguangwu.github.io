# Human Benchmark 认知基准测评修复任务

- 工具页：`tools/cognition/human-benchmark.html`
- 行业目录：`cognition`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-07-认知-第5批-HumanBenchmark无障碍语义指数去排名与数字记忆首败记0

# 2026-12-07 认知第 5 批：Human Benchmark（无障碍语义、指数去人群排名、数字记忆首败记 0）

## 涉及卡片
- `Human-Benchmark-子测验卡片和序列按键缺少无障碍名称.md`
- `Human-Benchmark综合指数-加权分误称击败人群.md`
- `Human-Benchmark数字记忆-首题失败仍记2位及英文残留.md`

## 根因与改动（`tools/cognition/human-benchmark.html`）

### 1. 测验卡 / 序列按键无障碍
- 根因：`renderGrid()` 用普通 `<div class="hb-test">` 只绑 click，无按钮语义、焦点与键盘激活；序列记忆四个按钮仅设背景色与 `data-i`，无可访问名称。
- 改动：
  - 测验卡改为原生 `<button type="button">`，保留原样式类，补 `aria-label="名称：描述"`；CSS 补 `font:inherit;text-align:left` 与 `:focus-visible` 轮廓。
  - 序列按钮补按位序的非颜色可访问名（序列方块 1–4 / Sequence pad 1–4），不依赖颜色区分。

### 2. 综合指数不再表述为击败人群
- 根因：单项正态模型百分位被加权平均后，报告/公式/表格/导出图把综合指数表述为「击败 x% 的人」；加权平均本身不构成综合分布上的百分位排名，部分完成组合也被同口径表述，页面未说明样本来源、规模与参数依据。
- 改动（仅措辞与口径，计算与既有归一口径不变）：
  - 公式说明：综合指数定义为「自定义加权参考分」，明确加权平均不构成人群百分位排名、不同已测组合不宜直接比较。
  - 报告副题、完成页行、明细表头与 PNG 导出图：移除「击败约 x% 的人 / beat ~x%」，表头「击败 Beat」改为「模型参考位 Model ref」。
  - 静态副标签由「你击败了 —% 的人」改为「自定义加权参考分」；英文第三层字典同步更新两条译文。
  - 单项 P 值保留为「模型参考位」，未删数据；历史曲线、JSON 导出结构不变。

### 3. 数字记忆首题失败记 0、消除双重 round 与写死中文
- 根因：`NumberTest` 从长度 3 起，答错直接上报 `len - 1`（首题失败记 2 位）；第二个 `round` 覆盖双语版本并把输入提示写死为中文；无「已成功完成最大长度」状态。
- 改动：
  - 新增 `best`（已成功完成的最大长度）：答对记 `best = len`，失败上报 `best`；首题失败 `best=0`，不再推断完成 2 位。
  - 删除覆盖用的第二个 `round` 赋值，单一 `round()` 内输入提示走 `T(zh,en)` 双语分支。
  - 报告/历史/导出沿用 `onResult(best)`，首败 0 位进入百分位与记录。

## 改动文件
- `tools/cognition/human-benchmark.html`
- `i18n/tools/en/cognition/human-benchmark.json`（公式段、副标签译文更新）
- `scripts/verify_cognition_calc.js`（4 条静态守卫：首败记 0 / 按钮语义与名称 / 指数去击败表述）

## 回归用例
- verify：`node scripts/verify_cognition_calc.js` 33/33 通过（既有 CHIMP-MAP 标注一致性、`__hbIndexWith` 未测维度归一口径用例保持通过）。
- 英文探针：`?lang=en-US` 残留 0。
- 静态门禁：`_test_static.py` 失败 0；`_audit_assets.py --check` 0 死链 / 0 lang 缺失 / 0 重复 id；`_audit_links.py --check` 0 死链。

## 真机复现（Chrome headless 375×812）
- 测验卡 DOM 为 `BUTTON`，带 aria-label；序列按钮带按位序名称。
- 数字记忆首题输入错误三位数字提交 → 完成页「原始分 0 位 · 模型参考位 P1」，不再出现 2 位或「击败」字样。

## 未覆盖面
- 未用真实读屏器、Tab/Enter/Space 全流程走查 8 项；序列按钮颜色盲区分仅靠位置名称，未做进一步多通道标注。
- 单项正态模型的参数（μ/σ）来源、样本规模与范式适用性属心理测量学专业裁断，本批未追溯，页面既有「非标准化常模、仅自我参照」声明保留。
- 其他子测验（反应/瞄准/词语/Chimp/视觉/打字）的键盘可达性未逐项复测。

---
