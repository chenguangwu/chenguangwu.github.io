# hydraulic 第1批：局部损失负占比、流速空态残留、密封速度负值、效率/小时上界、马力与 MWh 换算

日期：2026-12-01
分支：`fix/hydraulic-20261201b`
worktree：`/Users/cgw/project/cgw/wt-hydraulic`
基线：master@`61a4345d31`
范围：`tools/hydraulic/{flow-pipeline,flow-velocity,lifespan,flow-power}.html`
用例：`scripts/verify_hydraulic_calc.js`
数据源：`i18n/tools/en/hydraulic/{flow-pipeline,flow-power}.json`

## 修复

### 1. 引水管道：局部损失占比允许负值（`flow-pipeline.html`）
- **原问题**：局部损失占比 `local` 只做 `isNaN` 判断，未校验非负；输入 -100 时 `局部损失=hf×local/100` 为负，抵消沿程损失使总水头损失被压小甚至归零。
- **根因**：`calc()` 校验分支漏了 `local` 的非负与有限值判断；`saveHistory()` 同样只判 `isNaN`。
- **改法**：
  - 五个输入统一加 `!isFinite` 有限值校验；`local<0` 单独中止，提示「局部损失占比不得为负（填 0 表示不计局部损失）」，`lastResult` 清空。
  - `saveHistory()` 同步镜像同一套校验（有限值 + `local<0` 不入库）。
  - 合法 `0%` 保留（不计局部损失）；`formula-eq` 口径说明与英文第三层字典同步更新。
- **校验口径与实际数值**：`local=-100` → 结果区改写为负占比提示、复制缓存清空；`local=0` 合法路径局部损失 `0.000 m`、总损失=沿程损失。

### 2. 明渠流速：无效输入后旧结果仍可复制（`flow-velocity.html`）
- **原问题**：`calc()` 只校验 R/n/J，特征长度 `d` 与运动粘度 `ν` 未校验；非法时直接 `return`，结果卡与 `window._lastResult` 保留上一次有效值，复制按钮仍可复制旧结果。
- **根因**：校验字段不全；空态分支不清空结果区与复制缓存。
- **改法**：
  - 新增 `clearVelocityResult(msg)`：`resV/resRe/resFr/resFlow` 置 `--`、结果区写入指明字段的错误提示、`window._lastResult=null`。
  - R/n/J/d/ν 逐字段判 `NaN`/非有限/`≤0`，分别给出字段级提示（水力半径 R、糙率 n、水力坡度 J、特征长度 d、运动粘度 ν）；0 在本页为非法值（物理量须大于 0）。
  - `copyResult()` 既有 `if(!window._lastResult)return` 守卫随缓存置空生效，旧值不再可复制。
- **校验口径与实际数值**：`inD=-1` → 三张结果卡 `--`、`_lastResult=null`、提示「请输入有效的特征长度 d（大于 0）」；`inNu=0` → 提示「请输入有效的运动粘度 ν（大于 0）」。合法路径数值不变：注入 R=1.0/n=0.016/J=0.0008/d=0.6/ν=1.1 → v=1.7678 m/s、Re=964,237、Fr=0.729。

### 3. 密封寿命：负运动速度参与材料推荐（`lifespan.html`）
- **原问题**：运动速度 `v` 未校验非负；负值不命中 `v>0.5`/`v>1` 提速折减分支，被当作低速工况照常输出寿命与材料推荐。
- **根因**：`calc()` 只校验 `p<0`、`t<-50`，漏了 `v`；`saveHistory()` 同样只判 `isNaN`。
- **改法**：
  - 三输入统一加 `!isFinite`；`v<0` 中止，提示「运动速度为速度大小，不得为负；填 0 表示静止工况」，`lastResult` 清空。
  - `saveHistory()` 镜像校验（有限值 + `p<0||t<-50||v<0` 不入库）。
  - `v=0` 作为合法静止工况保留，不按未填写处理。
- **校验口径与实际数值**：`v=-1` → 结果区改写为速度非负提示、缓存清空；合法路径 p=25/t=70/v=0.7/水/活塞 → 寿命 3,840 h。

### 4. 水电功率：效率与年利用小时未限定上界（`flow-power.html`）
- **原问题**：效率只判 `>0`，输入 120% 仍生成功率；年利用小时只判 `<0`，允许超出全年小时数。
- **根因**：校验分支缺上界；无年份选择器，需按闰年全年小时数兜底。
- **改法**：
  - 五输入统一加 `!isFinite`；`et1/et2>100` 中止，提示「单项效率不得超过 100%」；`hours<0||hours>8784` 中止，提示「年利用小时须在 0~8784 h 之间（全年最多 366×24=8784 h）」。
  - `saveHistory()` 镜像同一套上界校验；`formula-eq` 口径与英文字典同步。
  - `hours=0` 保留为合法边界（零出力）；效率 0 仍按既有规则拒绝（须大于 0）。
- **校验口径与实际数值**：`et1=120` → 效率超界提示、缓存清空；`hours=9000` → 利用小时超界提示、缓存清空。

### 5. 水电功率：马力与发电量单位换算错误（`flow-power.html`）
- **原问题**：功率单位为 kW 却直接 `P/735.5` 显示马力（小 1000 倍）；kWh 折 MWh 用 `E/1e6`（小 1000 倍）。
- **根因**：马力系数误用瓦口径；MWh 换算因子误用百万口径。
- **改法**：
  - 明确采用**公制马力 PS**：`PS = P ÷ 0.7355`（1 PS = 0.7355 kW），卡片标签改为「功率 (公制马力 PS)」。
  - MWh：`MWh = E ÷ 1000`（kWh→MWh）。
  - `formula-eq` 补「折 MWh=E÷1000」与 PS 定义；英文第三层字典同步译文，并新增标签「功率 (公制马力 PS)」译文。
- **校验口径与实际数值**（node 实跑 + 真机复核）：H=80、Q=15、η₁=85%、η₂=95%、3000 h → η=80.75%、P=9,505.89 kW、E=28,517,670 kWh、MWh=28,517.670、PS=12,924.4。默认态 H=100、Q=10、90%/97%、4000 h → P=8,564.13 kW、MWh=34,256.520、PS=11,644.0。

## 验证

- `node scripts/verify_hydraulic_calc.js`：**114/114 全绿**（HEAD 基线 109 条，本批新增 5 条：flow-pipeline 负占比、flow-velocity 空态探针、lifespan 负速度、flow-power 效率超界、flow-power 小时超界；另在既有 flow-power 有效算例上补 MWh/PS 两条锚点）。
- 真机 Puppeteer + Chrome（`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`，puppeteer-core 取自 `/Users/cgw/node_modules/`，独立服务端口 **8152**，目录指向 worktree）：
  - 起服务后 `curl` 核对四页均命中本批新增关键串，确认服务的是 worktree 新代码。
  - flow-power 默认态：8,564.13 kW / 8.564 MW / 34,256,520 kWh / 3,425.65 万kWh / 87.30% / 11,644.0 PS / 9,810.0 kW 水流功率 / 34,256.520 MWh。
  - flow-power 有效算例：9,505.89 kW / 9.506 MW / 28,517,670 kWh / 2,851.77 万kWh / 80.75% / 12,924.4 PS / 11,772.0 kW / 28,517.670 MWh。
  - flow-power 异常：et1=120 → 「单项效率不得超过 100%」、缓存空；hours=9000 → 「年利用小时须在 0~8784 h 之间…」、缓存空。
  - flow-pipeline：local=-100 → 负占比提示、缓存空；local=0 → 局部损失 0.000 m、总损失=沿程 0.985 m。
  - flow-velocity：默认 1.3764 m/s / 685,467 / 0.621；有效算例 1.7678 / 964,237 / 0.729；inD=-1 → 三卡 `--`、`_lastResult=null`、特征长度 d 提示；inNu=0 → 粘度提示、缓存 null。
  - lifespan：有效 3,840 h；v=-1 → 速度非负提示、缓存空。
  - 全程 `pageerror`：0 条。
- 英文态探针 `node scripts/_en_i18n_probe.mjs --check hydraulic/<slug>`：flow-pipeline / flow-velocity / lifespan / flow-power **各 1 页，残留 0 页**。
- 轻量门禁：`python3 _build.py` exit 0；`python3 _test_static.py` **0 失败 / 0 告警**；构建后复查本批关键串在四页源码存活（grep 计数：pipeline 提示 1、velocity 校验段 3、lifespan 提示 1、power 换算/校验 5）。

## 未覆盖项

- flow-velocity 的 Fr 公式口径（`g·R` vs `g·d`）不一致属后续批次卡片范围，本批未改。
- 本页马力只提供公制 PS 换算，未提供英制 hp（1 hp=0.7457 kW）选项。
- 边界等值（效率=100%、小时=8784、v=0）真机未单独点测；verify 覆盖越界分支与合法 0 占比/0 速度路径。
- lifespan 压力、温度既有边界口径未在本批复核。
- 未跑全量 `scripts/run_gates.py`，未 push（按偏好：全量门禁与推送待明确通知）。

## 复核补充（静态源码）

第 1、3 项记录了负局部损失占比和负运动速度不入历史，但当前页面还有另一套历史：`tools/hydraulic/flow-pipeline.html:321-327,378-405,428-430` 和 `tools/hydraulic/lifespan.html:359-365,416-443,466-468` 的包装函数在主计算错误返回后仍调用附加记录逻辑，以非空错误提示作为结果记录当前输入。间隔超过一秒后分别计算负局部占比或负速度，可进入 `TBKit.history.record`。原 `saveHistory()` 的校验不能覆盖这条路径；此为静态推导，未执行页面。

## 归档说明

**状态：待专业裁断，未改源码**

- 受影响页面：`tools/hydraulic/flow-pipeline.html`
- 待裁断事项：本卡涉及水力学阈值/不冲不淤界限/泵型与密封选型/标准符合性/经验模型适用范围/单位口径或结论判读，源码内无可自证的权威规范依据；按规则不臆造标准值，未改页面代码与第三层字典。
- 处置：2026-12-03 p14 复核回迁归档，保留原问题描述备查；待水利/液压/机械专业人员核定依据、适用边界与口径后再动源码。

### 二次修复（2026-12-03）

**复核范围**：本卡原「待专业裁断」条目对照当前源码二次核验；原“待裁断”文本与结论保留。

**仍保留裁断**：水力/密封寿命模型边界、负占比与空态守卫、清洁度适用判断待专业复核。本批未改源码，继续待专业裁断；验证：`node scripts/verify_hydraulic_calc.js` 219/219，基线未下降。

### 再次复核失败：密封寿命的保存边界（静态检查）

- 第 3 项承诺 `saveHistory()` 镜像主计算的数值校验，但 `tools/hydraulic/lifespan.html:226-228` 现允许温度不低于 −60 ℃，`:299-306` 的本页历史保存仍在温度低于 −50 ℃ 时返回。例如压力 1、温度 −55 ℃、速度 0 可进入主计算，但保存分支拒绝该组数据，两个入口的校验不一致。
- 此为静态推导，未运行页面；材料适用范围和工程结论仍需专业核验。
