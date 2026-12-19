# DPMO 计算器修复任务

- 工具页：`tools/process/dpmo-calc.html`
- 行业目录：`process`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-14-process-第605批-DPMO旧记录口径确认

# DPMO：旧历史记录回放仍自动按当前口径计算

- 卡名：`DPMO历史回放遗漏计数口径`
- 工具：`tools/process/dpmo-calc.html`

## 复核定位
新记录已保存 `countMode`，但旧记录（无该字段）回放时：`history.mount` 回调先提示「已沿用当前下拉值，请核对后再计算」，紧接着 `calcTool()` 立即按当前下拉口径出结果，并经包装函数写入明细与历史 —— 用户未确认就产生了看似有效的结论。

## 修复位点
- 新增 `window.__dpmoPendingMode`：回放旧记录时置 true，**不调用** `calcTool()`，清空明细表，结果区改为「该旧记录未保存计数口径，请先选择…并重新计算」。
- `calcTool()` 顶部守卫生效期间直接拒绝计算并清空明细表。
- `__dpmo_calcExtras()` 同样在待确认期间直接返回，不写历史。
- `__dpmo_calcBoot()` 复位标志，并监听 `#countMode` 的 `change` 事件：用户一旦改口径即解除待确认状态（`onchange="calcTool()"` 随即按新口径重算）。

## 验证证据
- 新增 `DPMPEND`：注入 def=20/units=1/opp=10，置 `__dpmoPendingMode=true` 后 `calcTool()`，断言结果区含「未保存计数口径」且明细表为空（旧实现会输出 2,000,000 DPMO ⇒ BAD）。
- 既有 `过程/DP` 两条用例（平均机会数 5904.8、单位数须为正整数）继续通过。
- `node scripts/verify_process_calc.js`：**6/6 通过**。

## 剩余限制
- 旧记录的「跨模式交叉回放」与导出三语一致性未做真机；统计定义（多缺陷计数适用范围）仍需专业核验，已单独留在待裁断/原卡说明。

---
