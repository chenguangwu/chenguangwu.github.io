# 第642批 修复记录（fishery / hydraulic）

日期：2026-12-14　分片：s5　分支：fix/auto-s5

## 卡1：养殖利润-输入变更后复制旧结果保存新数据（fishery/profit-calculator.html）

- 问题：`invalidateProfit()` 仅清空 `lastResult/lastSnapshot`，未清空结果区；输入改变后界面仍展示旧计算值，复制/保存可混入口径已失效的旧结果。
- 修复位点：`tools/fishery/profit-calculator.html` `invalidateProfit()` 中追加 `document.getElementById('result').innerHTML=''`，结果区与状态同步失效。
- 验证：`node scripts/verify_fishery_calc.js` 101/101 绿。

## 卡2：养殖周期-无效输入后仍可复制或保存旧方案（fishery/breeding-cycle.html）

- 问题：项目名无输入失效绑定；保存时直接读取当下项目名/鱼种并沿用旧 `lastResult`，可把新名称/新鱼种与旧计算摘要混存；历史快照未记录计算时的名称与鱼种。
- 修复位点：
  - 新增 `lastSnapshot`，calc 成功时记录 `{ sp, projName }`。
  - `saveHistory()` 改用快照中的鱼种与项目名；快照缺失即拒绝保存并 toast。
  - 项目名 `input` 事件清空 `lastResult/lastSnapshot` 与结果区。
- 验证：`node scripts/verify_fishery_calc.js` 101/101 绿。

## 卡3：液压能量评估-高效预设与效率校验冲突（hydraulic/assessor-33.html）

- 问题：“高效节水”预设 `ta=98` 与页面守卫 `ta<tt 判为错误`（tt=100）直接冲突，点预设即报错。
- 修复位点：预设 `ta` 由 98 改为 105（ta≥tt，ηm=Tt/Ta≈95.2%，物理自洽）。
- 验证：`node scripts/verify_hydraulic_calc.js` 230/230 绿。

## 卡4：溢洪道堰顶流速断面口径不明（hydraulic/spillway-calc.html）

- 问题：复制文本把按堰上水头估算的 `Q/(L·H)` 直接标为“堰顶流速/Crest velocity”，与正文“参考流速、非断面平均流速”的口径不一致。
- 修复位点：`copyResult()` 中英文标签改为“按堰上水头估算的参考流速”，并注明 H 为堰上水头、非堰顶实际水深、仅作参考、非断面平均流速。
- 验证：`node scripts/verify_hydraulic_calc.js` 230/230 绿。

## 卡5：油液清洁度超限与适用性判断（hydraulic/detector-22.html）

- 问题：专业建议仅按主代码（≥6μm）一档判定，与下方三档（伺服/比例阀/高压/工业）对照表的逐档比较口径不一致；某档单项超标时建议仍可能给出“符合精密系统”结论。
- 修复位点：`calcISO()` 抽出 `isoApps` 三档目标与 `isoPass` 逐档判定；建议与等级取“当前仍通过的最高档”，三档均不符合时给污染处置建议；对照表复用同一 `isoApps/isoPass`，消除两套判定。进度条与建议框等级改用 `Math.max(code4,code6,code14)`。
- 验证：`node scripts/verify_hydraulic_calc.js` 230/230 绿（修复前 detector-22 因 `mainCode is not defined` 5 例初始化失败，已消除）。

## 卡6：真空发生器流量未考虑目标真空度（hydraulic/calc-flow-1.html）

- 问题：结果主卡片标签写“推荐发生器流量（目标真空度下）”，而公式与说明均为常压当量流量，标签与参考状态自相矛盾。
- 修复位点：主卡片标签改为“推荐发生器流量（常压当量）”，与公式/说明口径一致；模型本身的真空度修正仍属专业口径，未改计算。
- 验证：`node scripts/verify_hydraulic_calc.js` 230/230 绿。

## 剩余限制
- 各模型的经验系数、标准限值与适用边界未在本批改动，属专业裁断范围。
- 未跑全量 `run_gates.py`；仅跑本批相关分类 verify。
