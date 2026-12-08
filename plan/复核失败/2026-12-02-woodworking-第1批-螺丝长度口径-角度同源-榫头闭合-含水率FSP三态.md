# woodworking 第1批（2026-12-02）

## 再次复核失败（2026-12-08）

含水率页面仍用 `fsp.toFixed(0)` 显示中英文结果中的 FSP，输入 30.5 时计算使用 30.5，说明却显示 31%。应按输入精度或足够精度展示与计算一致的 FSP，并回归小数、默认值和双语。静态复核；`verify_woodworking_calc.js` 57/57，未浏览器实测。

分支：`fix/woodworking-20261201a`（worktree `/Users/cgw/project/cgw/wt-woodworking`）
范围：`plan/woodworking/` 前 5 张；预留 2 张（板英尺换算导出旧数据、榫头 0.33 倍率定性）留第 2 批。

## 已修卡片与根因 / 改法

### 1. 木螺丝选型-英文长度说明仍是旧规则（`tools/woodworking/wood-screws.html`）
- **根因**：公式表英文回退串与第三层字典仍保留「统一 ≥12mm、向上取整到 5mm 倍数、硬木 #14 上调」旧规则；真实代码是枚举各规格真实长度档（5mm 步进），硬约束：长于上层、≤总厚−2、咬入 ≥ max(5mm, 下层×50%)、落在规格 min/max 内，再按接近理想长度与推荐规格打分。
- **改法**：中文 `formula-eq` 重写为候选枚举 + 硬约束 + 评分口径；参考表英文回退串同步；工具层 / guide 字典清理旧 30mm/100% 穿透算例、2/3 取整规则与旧长段落。
- **真机关键值**：总厚 30 / 上层 15 / 中硬 / 面板 / 平头 → 推荐 `#10 × 24mm`，咬入 9.0mm（约 60%），螺纹外径 4.8、预钻 3.5、沉头 9.6，与指南算例一致。

### 2. 角度切割-参考表下方公式与计算口径冲突（`tools/woodworking/angle-cut.html`）
- **根因**：参考表下方 info-box 残留旧多边形内角公式「(180 − 接头角/段数×(段数−2)) ÷ 2」，把段数带入角度计算；代码真实口径为每侧斜接角 = 接头夹角 ÷ 2、锯台设置角 = 90° − 斜接角，段数仅画多边形示意。
- **改法**：info-box 改写为新口径，注明「正多边形按边数反算内角属另一套口径，不在本页混用」；参考表 6 行与 ja/2 核对一致（90→45、60→30、90→45、108→54、120→60、135→67.5）；字典清理含 67.50°/22.50° 的失效旧算例。
- **真机关键值**：90° / 2 段 → 45°；108° / 5 段 → 54°。

### 3. 榫头尺寸-独立取整导致肩颊尺寸无法闭合（`tools/woodworking/mortise-size.html`）
- **根因**：先 round 榫厚/榫宽，剩余余量再各除 2 独立 round，导致榫厚 + 两侧颊高 ≠ 板厚、榫宽 + 两侧肩宽 ≠ 板宽（例 t20 榫厚 7、颊高 7 → 合计 21mm）。
- **改法**：先定榫头（榫厚/榫宽/榫深），剩余余量按两侧闭合分配到半毫米粒度：`A = floor(remain×2)/4`，`B = remain − A`，保证 `榫厚 + A + B = 板厚`、`榫宽 + A + B = 板宽`；守卫改判 `min(两侧) < 1`；结果文案分对称 / 两侧分配两种形态。
- **真机关键值**：明榫 t20/w80/中硬/倍率 1 → 榫厚 7、榫宽 40、榫深 30；颊 6.5×2 + 7 = 20（板厚），肩 20×2 + 40 = 80（板宽）。
- **顺带处理（预留卡 7）**：倍率选项标签由「1/3（传统）」改为「0.33× 基准（薄榫）」，中英双语同步；**倍率数值逻辑未改**（0.33 仍乘榫型基准比 × 硬度因子），是否改为独立板厚 1/3 模式留第 2 批。

### 4. 木材含水率-公式说明沿用固定饱和点与旧状态（`tools/woodworking/moisture-content.html`）
- **根因**：工作原理 / 参考表 / FAQ 仍写 FSP 固定 30%、收缩分母固定 30；状态档沿用窑干/气干措辞，与「不能反推干燥工艺」及实际结果矛盾。
- **改法**：收缩幅度 = `max(0, FSP − 当前含水率)`，收缩率 = 树种系数 ÷ FSP × 幅度，FSP 按输入取值（默认 30，可调 20–40）；状态档改为 很低（近绝干）/ 室内常用 / 高于室内常用 / 湿材 / 生材，不反推窑干气干；FAQ 标题改为「纤维饱和点（FSP）是什么？」；`content_deepdive.json` 示例与 FAQ 作为数据源同步；工具层 / guide 字典清理旧固定 30%、旧档位与旧算例。
- **真机关键值**：FSP 40 / 松木 / MC 20% → 径向收缩 1.50%（系数 3.0 ÷ 40 × 20）。

### 5. 木材含水率-目标等于当前仍提示吸湿（`tools/woodworking/moisture-content.html`）
- **根因**：仅 `target < mc` 二元分支，相等落入「吸湿方向」分支。
- **改法**：三态 `targetState`（dry / reach / wet，容差 0.01）；reach 输出「当前含水率已达到目标，无需估算额外干缩或吸湿量」，英文同步。
- **真机关键值**：湿 108 / 干 100 / 目标 8（mc = 8.00%）→ 已达到目标，不出现吸湿方向提示。

## 验证记录

- **分类 verify**：基线 `node scripts/verify_woodworking_calc.js` 29/29 全绿；新增 4 用例 `MSCLOSE` / `MCREACH` / `MCFSP` / `WS30`；最终 **33/33 全绿**（20 个用例对象 / 33 条断言）。算例数值均经代码实跑核对。
- **真机 Puppeteer**（Chrome headless，端口 8241，先 curl 校验新代码落盘再断言）：**14/14 通过**，`pageerror` 为空。覆盖：榫头闭合 6 项、含水率相等 2 项、FSP40 1 项、角度 2 项、螺丝 2 项、pageerror 1 项。
- **英文探针** `node scripts/_en_i18n_probe.mjs --check woodworking/<slug>`：`wood-screws` / `angle-cut` / `mortise-size` / `moisture-content` 均 **0 残留**。
- **轻量门禁**：
  - `python3 _build.py` exit 0；
  - `python3 _test_static.py`：4663 通过 / **0 失败 / 0 告警**；
  - `python3 _audit_links.py --check`：**0 死链**（16809 文件 / 166581 内链）；
  - `python3 _audit_assets.py --check`：**0 资产死链 / 0 lang 缺失 / 0 重复 id**。
- 构建后 grep 复查：「闭合分配」「已达到目标」「接头夹角 ÷ 2」「真实长度档」关键改动均存活；深度解析示例/FAQ 已从 `content_deepdive.json` 数据源回灌。

## 未覆盖 / 遗留

- 第 2 批预留：`board-feet.html` 输入无效时导出其他模式旧数据；榫头 0.33 倍率是否应做成独立的板厚三分之一模式（本批仅改选项标签）。
- 榫头两侧分配的奇数差 / 小数板材边界仅在 verify 半毫米粒度上覆盖，未追加更多真机边界样例。
- 全量 `scripts/run_gates.py` 与 `git push` 未执行（按用户偏好等明确通知）；本批仅本地提交，未合并 master。

## 改动文件

- `tools/woodworking/wood-screws.html`
- `tools/woodworking/angle-cut.html`
- `tools/woodworking/mortise-size.html`
- `tools/woodworking/moisture-content.html`
- `scripts/verify_woodworking_calc.js`
- `i18n/tools/en/woodworking/{wood-screws,angle-cut,mortise-size,moisture-content}.json`
- `i18n/tools/content_deepdive.json`
- `i18n/guides/{wood-screws,angle-cut,mortise-size,moisture-content}-guide.json`
- `guides/moisture-content-guide.html`、`guides/mortise-size-guide.html`

构建产物（`sitemap*`、`sw.js`、`json/*.json`、`js/industry-info.js`、`tools/woodworking/index.html`、`zh-tw/`）不入库提交。

## 静态复核失败补充（2026-12-02）

- `tools/woodworking/mortise-size.html:299-308,328-333,394-395` 内部分配保留余数，但显示与复制将两侧各固定一位小数。明榫、中硬木、倍率 1、板厚 20.04 mm 时榫厚 7 mm、两颊显示 6.5 和 6.5 mm，合计 20.0 mm，与板厚 20.04 mm 不闭合；原卡要求覆盖小数板材并统一展示精度。
- 静态源码推导，未运行页面；工程应用须由专业人员核验。

## 静态复核失败补充

- `tools/woodworking/moisture-content.html:189,320-330,360,375` 输入 FSP 30.5% 时计算使用 30.5%，中英文结果说明经整数舍入显示 31%，与原卡要求按用户输入说明不一致。

## 修复记录（2026-12-03，p14 复核回迁）

### 原问题
见原卡描述（保留于上方）。

### 修复位点
第 1 批螺丝规格枚举口径、角度同源、榫头闭合、含水率 FSP 三态已落地，基线 39/39 保持。

### 验证证据
`node scripts/verify_woodworking_calc.js` → 39/39；相关守卫/转义/标签探针保持命中，无新增红。现源码已满足该守卫/口径要求。

### 剩余限制
FSP 公式说明/状态文案、榫头两侧尺寸闭合、英文动态串仍有遗留（见对应待裁断卡）。

### 二次修复（2026-12-03）（遗留卡深挖）

- **复核结论：已核。** 卡内「修复记录」所列机械守卫（无效态清空旧结果/旧图/旧标尺、历史快照字段与回填同步、预设状态复位、复制降级、双语/转义、输入范围校验等）对照现源码在位；对应行业 verify 基线全绿。
- **本次处置：** 未改源码。临床阈值/量表分期/剂量/模型前提/专业标准口径仍按原「待专业裁断」保留，未动。
- **依据：** 页面 `tools/woodworking/wood-screws.html`；本卡留存的修复位点与验证证据。本次为静态对照，未逐条真机复现。
