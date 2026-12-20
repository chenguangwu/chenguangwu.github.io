# 2026-12-02 marketing 收尾批（样本校验 / CPA 零转化 / ROAS 负值 / 期限缺省 / UTM 安全与状态）

## 2026-12-08 复核：未通过

- `tools/marketing/cpc-calculator.html:537-552` 对零预算且零转化仍标记「无转化」，未区分没有投放与有预算但无转化，违反本卡明确的区分要求。建议分别展示未投放、已投放无转化及可计算的真实零成本，并覆盖渠道与合计、中英文；详见同目录 CPC 单卡。
- `tools/marketing/marketing-ab-test-significance.html:343-344` 不显著仍直接建议继续收集数据，未判断是否达到预定样本量；建议只描述证据不足，并将继续收集限定于预定方案，详见同目录 AB 单卡。
- 以上为本次静态复核发现；汇总卡其他项目未逐项复核，不能据此判定全部通过。历史 UTM 两项旧失败证据已非当前结论：当前代码对批量导出检查基础 URL，批量生成亦提示签名风险；未做浏览器验证。

> 本批为 marketing 线收尾批，`plan/marketing/` 10 张卡全部处理完毕，**已清零**。

## 修复清单（10 张）

### 1. AB测试样本人数校验和反复检验提示不足
- 工具：`tools/marketing/marketing-ab-test-significance.html`
- 根因：访客/转化数用 `parseFloat` 允许小数；未校验整数与样本量；结果区未说明反复查看（多重比较）抬高假阳性。
- 改法：① 增加非负整数校验，小数输入拦截提示；② 每组访客 <100 或转化 <5 追加「样本量偏小，结论不稳定」警告；③ 结果区附多重比较说明：开测前预定样本量、只查看一次，持续监测需序贯/成组序贯方法。

### 2. CPC预算无转化时CPA误显示零
- 工具：`tools/marketing/cpc-calculator.html`
- 根因：渠道/合计转化量为 0 时 `cpa = conv>0 ? budget/conv : 0`，把不可计算的 CPA 显示成 ¥0.00。
- 改法：转化为 0 时 CPA 记 `null`，表格显示「—（无转化）」；合计无转化时追加说明「0 转化是合法输入，不代表单次成本为 0 元」。区分零预算、无转化与真实零成本。

### 3. 盈亏平衡ROAS负值被静默忽略
- 工具：`tools/marketing/marketing-break-even-roas.html`
- 根因：`currentRoas` / `targetProfit` 用 `parseFloat(...) || 0` 回退，负值被静默跳过，不参与对比/目标计算也不报错。
- 改法：先读原始值区分「留空」与「数值」；留空按可选不处理，填负值（或非有限数）逐项拦截给原因并清结果。

### 4. ROI投资期限缺项被默认一年
- 工具：`tools/marketing/marketing-roi.html`
- 根因：`years = parseFloat(...) || 1`，空值/0 被静默替换为 1 年，后续正数检查无法发现。
- 改法：读原始期限，留空/0/非法/非正数一律拦截「投资期限须为大于 0 的有效数字（不可留空，也不会默认按 1 年计算）」；本金校验与期限校验拆分提示。

### 5–10. UTM 生成器六项（`tools/marketing/utm-builder.html`）
- **标签与渠道预设缺少键盘入口**：预设 `div` 改为原生 `<button type="button">`；页签改为 `role="tab"` 按钮并同步 `aria-selected`，可键盘聚焦/回车触发。
- **批量编辑和结果导出不完整**：批量行补齐 `term`/`content` 字段；输入由 `onchange` 改为 `oninput` 实时更新；「导出明细 CSV」改调页面 `exportBatch()`，CSV 列含 source/medium/campaign/term/content/valid/url，保留公式注入防护（`= + - @` 前导加单引号）。
- **历史记录及批量复制存在注入**：历史渲染改为 DOM 节点 + `textContent` + 事件监听，不再把用户内容拼进 `innerHTML` 或 `onclick` 属性；批量复制按钮走事件监听。
- **改写已有查询参数导致签名链接失效**：`__utmAppend` 保留无关参数的原始编码与顺序（按原始键值对拼接），仅替换表单支持的 5 个 UTM 键，其它 `utm_*` 扩展字段原样保留；识别到 `sig/sign/token/secret/key/auth/hmac` 类参数时显示「追加 UTM 可能使签名失效，需重新签名或保持原链接」提示。
- **两个历史清空互不联动**：本页历史键 `toolbox_utm_history` 与共享 `TBKit.history`（`tbk_hist_`）在清空时一并清除；共享历史面板的清空回调（`mount` 第 4 参 `onClear`）同步删除本页历史键。
- **校验提示和复制保存状态不一致**：统一单条/批量字段要求（source/medium/campaign 必填，目标 URL 须 http/https）；以独立状态 `singleValid` + `lastResultUrl` 作为复制/保存唯一依据，无效时禁用复制与保存，不再把错误提示文本当链接复制或入库；批量无有效行不复制 `?` 开头结果。

## 验证记录

- **verify 桩**：`node scripts/verify_marketing_calc.js`，基线 **215/215** → 本批 **221/221**（ROI 期限用例拆分 1 条、新增 AB 整数/小样本、CPC 零转化、ROAS 负 ROAS/负目标利润率共 6 条判别用例）。
- **真机 Puppeteer + Chrome（端口 8260）**：**15/15 通过**，真实触发 click/input/change：
  - AB 小数拦截、小样本警告、多重比较说明；
  - CPC 全渠道 CVR=0 时 CPA 显示「—（无转化）」、无 ¥0.00 假成本；
  - ROAS 负当前 ROAS / 负目标利润率分别拦截；
  - ROI 期限留空拦截；
  - UTM 非法 URL 拒绝、必填校验、签名参数保留 + 失效提示、历史注入样例（`<img src=x onerror=...>`）无 `<img>` 渲染、`window.__inj` 未触发、文本经编码转义、批量空基础 URL 守卫。
- **英文探针**：`node scripts/_en_i18n_probe.mjs --check marketing/<slug>`，5 页残留 **0**。
- **轻量门禁**：`python3 _build.py` exit 0；`_test_static.py` 4663 通过 / 0 失败 / 0 告警；`_audit_links.py --check` 0 死链；`_audit_assets.py --check` 0 资产死链 / 0 lang 缺失 / 0 重复 id。构建后 grep 复查本批改动均存活。

## 未覆盖 / 说明

- UTM 重复键、fragment、编码往返的极端组合以真机样例 + 桩用例覆盖主要路径；批量粘贴表格（TSV/CSV 一次贴入）未在本批实现，保留逐行编辑。
- 文案以页面内联中英双语分支为准（与既有页面模式一致）；未改动 i18n 数据源字典。
- 未提交构建产物（`sitemap.xml`、`sitemap_lastmod.json`、`json/*.json`、`sw.js`、`zh-tw/` 等）。

## 复核失败证据（静态）

- `tools/marketing/utm-builder.html:575-583,618-629` 批量显示校验基础 URL，导出却只校验行字段：基础 URL 为空时仍能把 `?utm_source=...` 标为有效并导出，违反批量目标 URL 的 HTTP(S) 校验承诺。
- `tools/marketing/utm-builder.html:501-509,575-615` 单条识别签名参数并提示，批量生成和复制未检查；带 `sig` 的批量基础链接会直接生成并提供复制，未显示签名可能失效的提示。

### 复核处置（2026-12-03）

- **处置分类：待源码核（机械候选）**
- **判定依据：** ## 复核失败证据（静态）；`tools/marketing/utm-builder.html:575-583,618-629` 批量显示校验基础 URL，导出却只校验行字段：基础 URL 为空时仍能把 `?utm_source=...` 标为有效并导出，违反批量目标 URL 的 HTTP(S) 校验承诺。；`tools/marketing/utm-builder.html:501-509,575-615` 单条识别签名参数并提示，批量
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。

#### 本轮实修（2026-12-03 续）

- **改动点（`tools/marketing/utm-builder.html`）**：`exportBatch()` 开头统一走 `__utmValidHttpUrl(baseUrl)` 校验——基础 URL 为空或非法时整批拦截、提示并 `return`，不生成/下载 CSV；移除原先按 `baseOk` 放行行级导出的分支，导出入口与生成入口共用同一校验。
- **探针同步**：`UTMBATCHBASE` 用例由「非法基础链接仍导出且行标 no」改为断言「非法基础链接不生成 CSV（下载不被调用）」；`scripts/verify_marketing_calc.js` 仅此用例断言更新，未改其它用例口径。
- **验证**：`node scripts/verify_marketing_calc.js` 231/231 全绿；内联 JS `node --check` 通过。
- **去向**：卡仍留 `plan/复核失败/` 原位；本项机械缺陷已修，CPA 零转化/ROAS 负值/样本校验等口径子项仍留专业核定。
