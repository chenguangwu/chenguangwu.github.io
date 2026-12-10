# 第257批（clinical-nursing 片）：约束松解周期 6 卡

日期：2026-12-10　行业：clinical-nursing　批次：257　修复卡 6 张
页面：`tools/clinical-nursing/cycle-7.html`（单页承载 6 卡，全部在本批收口）

## 一、逐卡改法与验证

### 卡1：今日时长不实时 + 夏令时日界错误

- 现状：`renderDaily()` 只在切标签/增删记录时运行，`updateLiveTimer()` 仅更新活动卡片计时，停留今日汇总时「今日约束覆盖时长」不随时间增长；`__dayEndTs()` 用 `__dayStartTs()+86400000`，夏令时切换日会偏 1 小时。
- 改法：`statCard(val,lbl,id)` 支持 id，「今日约束覆盖时长」卡片带 `id="dayTotalDur"`；`updateLiveTimer()` 每秒按 `__todaySessions()` 重算并写回该卡片文本（新增 `__c7Dur()` 统一时长格式）；`__dayEndTs()` 改为「本地今日 00:00 → `setDate(+1)` → 取时间戳」，跨 DST 的 23/25 小时日本地日界正确。
- 验证：`CYCLELIVE` 断言 `__c7Dur(4210)==='1时10分'`、`__c7Dur(600)==='10分'`，且刷新实现（`dayTotalDur` / `__todaySessions().forEach`）在位；`CYCLEENDST` 断言源码含 `d.setDate(d.getDate()+1)` 且不再残留 `__dayStartTs()+86400000`。（harness 的桩 DOM 不把 `innerHTML` 回填成子元素，故无法在桩内观察 `#dayTotalDur` 的秒级变化，改为格式与实现双断言；真机由复核方抽查。）

### 卡2：跨标签检查与写入非原子

- 现状：`save()` 先读 `rev` 再 `setItem`，两标签可同时通过检查；`storage` 事件处理直接 `loadData()`，会覆盖本页尚未保存的内存状态。
- 改法：
  - 新增带 1.5s 过期时间的 advisory lock（`tb_restraint_log_lock`，含 writer/tabId）；拿不到锁即返回 false 并提示「另一标签页正在保存，本次仅保留在当前页面」。
  - 写入后立即回读校验 `writer` 与 `rev`；若被并发标签覆盖，置 `window.__c7PersistFailed=true`、停止保存并提示导出/刷新。
  - `storage` 事件在 `__c7PersistFailed` 为真时不再自动 `loadData()`，只提示「本页有未保存更改，未自动载入」。
- **如实说明**：localStorage 没有 CAS 原语，advisory lock + 写后回读只能把窗口压到毫秒级并保证「被覆盖能立刻发现」，无法给出真正的原子互斥；若要严格互斥需改造为异步 `navigator.locks` 或 IndexedDB 事务，会改变 `save()` 的同步契约，需产品裁断，本批未做。
- 验证：`CYCLETAB` 断言锁获取、写后回读校验、storage 未保存守卫三段代码均在位。

### 卡3：取消后仍生成无患者护理摘要

- 现状：`cancelActive()` 清空 `active` 后仍调 `__cycleEmr()`，该函数在无活动记录时用 `selectedType` 生成可复制的护理计划。
- 改法：`__cycleEmr()` 顶部加守卫——`!active` 时清空 `window.__EMR_NOTE`、清空并移除 `#emrPre`/`#emrBox` 后 return；摘要只绑定当前活动记录与已确认皮肤。
- 验证：`CYCLECANCELCLEAR` 先建摘要（断言 `#emrPre` 存在），取消后断言 `__EMR_NOTE===''` 且 `#emrPre` 内容为空或已移除。

### 卡4：取消时保存失败仍提示成功

- 现状：`cancelActive()` 不检查 `save()` 返回值，写失败仍提示「已取消」，刷新后旧进行中记录复现。
- 改法：先备份 `active`/`selectedSkin`，置空后 `save()`；失败则还原活动记录、重绘并提示「取消失败，进行中的约束仍保留在本页，请重试或先导出」；成功才提示取消成功。
- 验证：`CYCLECANCELKEEP` 桩内把 `save` 覆盖为恒 false，断言取消后 `active` 仍为原患者。

### 卡5：未来时间与时钟回拨仍有负时长

- 改法：`startRestraint()` 的容差从 `Date.now()+1000` 收紧为严格 `> Date.now()`（输入控件本身是分钟粒度，任何晚于当前时刻的开始时间都拒绝）；`openReleaseModal()` 检测 `elapsed < 0 || !isFinite` 时不再渲染负时长，改为提示「设备时间早于开始时间，无法计算时长；请先校正系统时间并修正开始时间」。
- 验证：`CYCLENEGDUR` 构造 `startTs = Date.now()+10min`，断言弹窗含该提示且不含负号/减号。

### 卡6：英文动态汇总仍有中文

- 现状：`renderDaily()` 硬编码「暂无数据 / 今日松解次数 / 今日约束覆盖时长 / 约束患者数 / 约束类型数 / 按患者汇总 / 次 / 异常 / ⚠️ 今日皮肤异常记录」，皮肤 `未检查` 无英文映射；`renderActive()` 空态与计时标签也是中文。
- 改法：上述文案全部走 `__c7T(zh,en)`，时长走 `__c7Dur()`，类型/皮肤走 `__c7Type()/__c7Skin()`；`__c7SkinEn` 与 `__cycleEmr` 的局部映射都补 `未检查 → Not assessed`；进行中卡片空态与「已约束时长（2小时松解提醒）」同样双语。
- 验证：`CYCLEENDAILY` 覆盖 `__c7En` 为 true，插入一条含「未检查」的记录后 `renderDaily()`，断言今日汇总 `grid+detail` 无任何汉字（CJK 正则）。

## 二、门禁与回归

- `node scripts/verify_clinical-nursing_calc.js`：**318/318 通过**（本页过滤 21/21，其中新增 7 条）。
- `node scripts/selfcheck_false_pass.js scripts`：`all_default=34` 与基线持平（新用例均带真实输入或为源码守卫断言）。
- `python _build.py` 已跑，构建后复查 `CYCLE7-B257` / `__c7LockAcquire` 共 7 处存活。
- 未覆盖：真实双标签并发（需两个浏览器上下文）、夏令时真实时区模拟（只做了实现级断言）、临床文案与阈值未做专业审定。

删除复核失败卡 6 张：`约束松解周期-今日时长不实时且夏令时日界错误`、`约束松解周期-跨标签版本检查存在并发窗口`、`约束松解周期-取消后仍生成无患者护理摘要`、`约束松解周期-取消时保存失败仍提示成功`、`约束松解周期-未来时间与时钟回拨仍有负时长`、`约束松解周期-英文动态汇总仍有中文`。
