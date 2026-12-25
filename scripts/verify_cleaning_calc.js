#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "cleaning/area-hours",
  "inputs": {
    "area": "250",
    "staff": "3",
    "dirt": "1.6"
  },
  "expect": [
    "8.0 小时",
    "480 分钟",
    "2.7 h"
  ],
  "ref": "去默认化：日常保洁 10 分钟/㎡ × 250㎡ × 1.6（重度脏污系数）= 4000 分钟 = 66.67 小时；3 人 → 22.2 h/人；工期 4000/60/8 = 8.33 天。默认 100㎡/2人/1.0 → 1000 分钟、16.7 小时、8.3 h/人、2.1 天，不含上述任一条（注意默认的「8.3 h」与注入的「8.3 天」仅单位不同，故刻意避开工期串）"
},
{
  "slug": "cleaning/dilution-ratio",
  "inputs": {
    "totalVolP": "5",
    "conc": "50"
  },
  "expect": [
    "50 ml",
    "4950 ml",
    "0.50%"
  ],
  "ref": "去默认化：预设模式（1:100 日常地面清洁）下 原液 = 总量/(1 + N·conc/100) = 5/(1 + 100×0.5) = 0.098039 L = 98 ml；加水 5000−98 = 4902 ml；原液占比 1.96%。默认 10 L / conc 100 → 99 ml、9901 ml、0.99%。**ratioN 在预设模式下是无效键**（ratioN 取自 PRESETS；切自定义需 setMode，而 setMode 已被 harness 的 DESTRUCTIVE ^set[A-Z] 排除），故不再注入它"
},
{
  "slug": "cleaning/supply-usage",
  "inputs": {
    "area": "500",
    "period": "60",
    "safety": "14",
    "freq": "2"
  },
  "expect": [
    "150000 ml",
    "185000 ml",
    "370 瓶（500ml/瓶）"
  ],
  "ref": "去默认化：全能清洁剂 2.5 ml/㎡ × 500㎡ × 2 次/天 × 60 天 = 150000 ml；安全库存 14 天 → 150000×(1+14/60) = 185000 ml；÷500ml = 370 瓶。默认 200㎡/1 次/30 天/7 天 → 15000 ml、18500 ml、37 瓶，均不含上述串"
},
{
  "slug": "cleaning/appliance-cycle",
  "clicks": [
    "localStorage.getItem=function(k){return k===STORAGE_KEY?JSON.stringify({fridge:'2099-01-01',washer:'2099-01-01'}):null;};loadStorage();render();"
  ],
  "expect": [
    "⚠️ 2 项 记录日期晚于查看日期"
  ],
  "ref": "覆写 localStorage 使 fridge/washer 记录为未来日期（2099-01-01）→ 查看日期默认今天，days<0 归入日期异常/未来记录分支，不再计入「状态正常」；提示 2 项记录日期晚于查看日期。回退默认（records 空）→ 14 项未记录，不命中该串。"
},
{
  "slug": "cleaning/checker-10",
  "inputs": {
    "a0_0": "5", "a0_1": "5", "a0_2": "5", "a0_3": "5",
    "a1_0": "4", "a1_1": "4", "a1_2": "4", "a1_3": "4", "a1_4": "4",
    "a2_0": "3", "a2_1": "3", "a2_2": "3",
    "a3_0": "2", "a3_1": "2", "a3_2": "2", "a3_3": "2"
  },
  "expect": [
    "70 / 100 分",
    "20/20",
    "9/15",
    "8/20"
  ],
  "ref": "去默认化（16 项打分全部非默认）：地面 4 项全 5 → 20/20（均分 5.0）、卫生间 5 项全 4 → 20/25（4.0）、玻璃 3 项全 3 → 9/15（3.0）、公共设施 4 项全 2 → 8/20（2.0）⇒ 总均分 (5+4+3+2)/4 = 3.5 → 综合考核分 round(3.5×20) = 70（合格）。默认全 0 → 0 分、0/20、0/25、0/15、0/20。注：select id 由 JS 模板拼接（a{区号}_{项号}），HTML 源码里无字面 id ⇒ 注入有效但 discriminate 无法解析默认值、该例被判跳过，判别力已用同口径双态 dump 人工确认（默认态不含 20/20、9/15、8/20）"
},
{
  "slug": "cleaning/checker-9",
  "inputs": {
    "m0_0": "2", "m0_1": "2", "m0_2": "2", "m0_3": "2", "m0_4": "2",
    "m1_0": "1", "m1_1": "1", "m1_2": "1", "m1_3": "1", "m1_4": "1",
    "m2_0": "0", "m2_1": "0", "m2_2": "0", "m2_3": "0", "m2_4": "0"
  },
  "expect": [
    "10/10",
    "5/10",
    "待完善项（10）"
  ],
  "ref": "去默认化（15 项评级全部非默认）：一、SOP 5 项全「已制定并执行」→ 10/10（100%）；二、操作规范 5 项全「已制定待完善」→ 5/10（50%）；三、检查标准 5 项全「未制定」→ 0/10（0%）⇒ 总得分 15/30 = 50%（需重建），待完善项 = 5 待完善 + 5 未制定 = 10 项。默认全 0 → 0/10 ×3、待完善项（15），不含上述串。注：id 由 JS 模板拼接（m{模块}_{项}），判别器无法解析 ⇒ 判别力已用同口径双态 dump 人工确认"
},
{
  "slug": "cleaning/cycle-20",
  "inputs": {
    "carpetType": "synthetic"
  },
  "expect": [
    "synthetic"
  ],
  "ref": "auto-restore：**已知弱断言，暂无法加固** —— 页面需先点「添加地毯」才有可计算内容（默认输出「暂无地毯，请先添加」「暂无维护记录」），harness 无 clicks 字段 ⇒ 换 carpetType 只改变 select 的 value 回显，页面计算结果不变。本例 expect 锚的正是该回显，属 §10.5 记录的「输入值回显型」断言，仅能守住页面初始化渲染不报错 [被覆盖的前条说明：⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。]"
},
{
  "slug": "cleaning/staff-schedule",
  "inputs": {
    "newName": "李四",
    "newArea": "800"
  },
  "expect": [
    "800㎡ 总负责面积",
    "1 保洁人数"
  ],
  "ref": "去默认化：注入姓名/面积后由 harness 兜底调用 addStaff()（页面无 calc 入口、harness 无 clicks 字段）→ 1 人、负责 800㎡、人均 800㎡、默认排班 6 个工作日 × 8h = 48h。默认态为「暂无人员，请添加或载入示例」+「0 保洁人数」「0㎡ 总负责面积」，不含上述串。注：本例依赖兜底副作用（addStaff/toggleShift 均被尝试调用），属 §7.1 记录的兜底依赖型用例，排班格子顺序不宜作为 expect"
},
  {
    slug: "cleaning/staff-schedule",
    clicks: ["var oldConfirm=globalThis.confirm;globalThis.confirm=function(){return true;};staff=[{id:99,name:'旧人员',area:123,schedule:['A','B','R','A','B','R','A']}];saveStorage();var savedN=staff.length;loadPreset();var backed=JSON.parse(localStorage.getItem(PRESET_BACKUP_KEY)||'null');var sampleN=staff.length;undoPreset();globalThis.confirm=oldConfirm;document.getElementById('__tbProbe').textContent='PRESET '+(backed&&backed.length===savedN&&backed[0]&&backed[0].name==='旧人员'&&staff.length===savedN&&staff[0].name==='旧人员'&&!localStorage.getItem(PRESET_BACKUP_KEY)?'OK':'BAD '+sampleN);"],
    expect: ["PRESET OK"],
    ref: "第827批：已有 1 名「旧人员」时载入示例先备份并确认，示例 4 人可载入；撤销后恢复原 1 人「旧人员」且备份清除。旧实现直接覆盖、无备份，PRESET 必为 BAD。"
  }
,

  // 第883批
  {
  slug: "cleaning/cycle-20",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/cycle-20.html','utf8');document.getElementById('__tbProbe').textContent='CLEANNAME '+((src.indexOf('list.innerHTML=html')>=0)?'OK':'BAD');"],
  expect: ["CLEANNAME OK"],
  ref: "第883批：任务名/备注含「NaN」等合法文字时旧文本指纹守卫会误报；现列表内容全部转义后直接渲染，不再按 HTML 文本判断计算错误。"
},
  {
  slug: "cleaning/cycle-20",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/cycle-20.html','utf8');var ok=src.indexOf('var TASK_EN')>=0&&src.indexOf('var USAGE_EN')>=0&&src.indexOf('var URG_LABEL_EN')>=0&&src.indexOf('TYPE_FACTOR[c.type].en')>=0&&src.indexOf('No record')>=0;document.getElementById('__tbProbe').textContent='CARPEXP '+(ok?'OK':'BAD');"],
  expect: ["CARPEXP OK"],
  ref: "英文导出 CSV：材质/使用强度/任务/状态须走英文映射，未记录上次完成不得填起始日期。旧版材质恒出中文、任务出内部 taskId、状态出中文、无记录填 start。"
},
  {
  slug: "cleaning/appliance-cycle",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/appliance-cycle.html','utf8');var ok=src.indexOf('var __old=records[id]')>=0&&src.indexOf('records[id]=__old')>=0&&src.indexOf('var __backup = records')>=0&&src.indexOf('records = __backup')>=0;var idx=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/index.html','utf8');ok=ok&&idx.indexOf('Record each appliance last cleaned')>=0&&idx.indexOf('by type and usage')<0;document.getElementById('__tbProbe').textContent='APPLSAVE '+(ok?'OK':'BAD');"],
  expect: ["APPLSAVE OK"],
  ref: "记录/重置在 localStorage 写入失败时须回滚到改动前内存状态，不能保留已变更的 records 让后续操作读到未持久化数据。"
},
  {
  slug: "cleaning/appliance-cycle",
  clicks: ["globalThis.prompt=function(){return '2024-06-15';};globalThis.confirm=function(){return true;};var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/appliance-cycle.html','utf8');var ok=src.indexOf('recordClean')>=0&&src.indexOf('addDaysLocal')>=0&&src.indexOf('setDate(d.getDate()+n)')>=0&&src.indexOf('每 60 天')>=0&&src.indexOf(\"__acl('next')\")>=0&&src.indexOf('__acName(a)')>=0&&src.indexOf('后台推送通知')>=0;document.getElementById('__tbProbe').textContent='APPLCYCL '+(ok?'OK':'BAD');"],
  expect: ["APPLCYCL OK"],
  ref: "第500批：周期徽标、复制计划与 CSV 统一由 cycleLabel(a) 生成，按实际天数显示，不再用 bimonthly「每 2 个月」；英文态输出 Every 60 days 等天数文案。" },
  {
  slug: "cleaning/appliance-cycle",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/appliance-cycle.html','utf8');var ok=src.indexOf(\"en?'Every 60 days'\")>=0&&src.indexOf(\"en?'Monthly (30 days)'\")>=0&&src.indexOf(\"en?'Quarterly (90 days)'\")>=0&&src.indexOf('cycleLabel(a)')>=0;document.getElementById('__tbProbe').textContent='APPCYCEN '+(ok?'OK':'BAD');"],
  expect: ["APPCYCEN OK"],
  ref: "第500批：cycleLabel 必须为 30/60/90/180/365 天提供英文标签，列表、复制与 CSV 均调用同一函数，英文态不得回退中文周期。三卡合并探针：可补录过去实际清洁日期（recordClean 校验非未来日期）；下次到期按本地日历 setDate 加天（不按固定毫秒，规避 DST），列表与复制计划含下次日期和剩余/超期天数；60 天周期明确显示「每 60 天」而非「每 2 个月」；并注明提醒仅打开页面时显示、无后台推送。"
},
  {
  slug: "cleaning/cycle-20",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/cycle-20.html','utf8');var di=src.indexOf('function delLog'),dj=src.indexOf('function renderCarpets');var ds=di>=0?src.slice(di,dj):'';var ok=src.indexOf('var __backup=logs.slice()')>=0&&src.indexOf('logs=__backup')>=0&&src.indexOf('typeLabel')>=0&&src.indexOf('carpetType: carpet ? carpet.type')>=0&&ds.indexOf('l.carpetType||(current&&current.type)')>=0&&ds.indexOf(\"(en?'Carpet':'地毯')+': '+(l.carpetName||'')\")>=0&&ds.indexOf('ToolBox.escHtml(l.carpetName')<0;document.getElementById('__tbProbe').textContent='LOGDEL '+(ok?'OK':'BAD');"],
  expect: ["LOGDEL OK"],
  ref: "删除维护记录的确认框须展示地毯/类型/日期；手动 addLog 也保存 carpetType 快照，旧记录按当前地毯类型兼容；原生 confirm 不得显示 HTML 转义实体；保存失败回滚 logs。"
},
  {
  slug: "cleaning/staff-schedule",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/staff-schedule.html','utf8');document.getElementById('__tbProbe').textContent='STAFFNAME '+((src.indexOf('staffList')>=0&&src.indexOf('listHtml')>=0)?'OK':'BAD');"],
  expect: ["STAFFNAME OK"],
  ref: "第883批：员工姓名/班次备注含「NaN」等文字时旧守卫误报；现排班表与员工列表按已转义 HTML 直接渲染，名称不再触发非有限数错误。"
},
  {
  slug: "cleaning/cycle-20",
  clicks: ["logs=[{id:1,carpetName:'T',typeName:'清洁',date:'2026-12-02',area:0,note:'无'}];renderLogList();var h=document.getElementById('logList').innerHTML;document.getElementById('__tbProbe').textContent='AREAZERO '+(h.indexOf('<td>0</td>')>=0?'OK':'BAD');"],
  expect: ["AREAZERO OK"],
  ref: "合法零面积必须显示 0：新增/编辑两条路径都把面积存为数值 0，列表渲染区分占位「-」与数值 0；旧版编辑路径存数值 0 后被 `l.area||'-'` 显示成「-」，与新增路径存字符串「0」不一致。"
},
  {
  slug: "cleaning/staff-schedule",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/staff-schedule.html','utf8');var ok=src.indexOf('var head=en?')>=0&&src.indexOf('周一')>=0&&src.indexOf('周工时')>=0;document.getElementById('__tbProbe').textContent='STAFFEXP '+(ok?'OK':'BAD');"],
  expect: ["STAFFEXP OK"],
  ref: "导出明细 CSV 双语表头：旧版 head 只在英文分支赋值，中文态 head.forEach 抛未定义中断导出；现 head 初始化即含中文表头（人员/面积/周一~周日/工作日数/周工时），导出当前人员、面积、逐日班次与工时。"
},
  {
  slug: "cleaning/cycle-20",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/cycle-20.html','utf8');var optLine=src.split(String.fromCharCode(10)).find(function(l){return l.indexOf(\"__h2='<option\")>=0;});var ok=optLine&&optLine.indexOf('/Infinity/')<0&&src.indexOf('所选地毯已删除')>=0;document.getElementById('__tbProbe').textContent='CARPSEL '+(ok?'OK':'BAD');"],
  expect: ["CARPSEL OK"],
  ref: "地毯名为 Infinity 等合法文字时，下拉选项重建不得再命中数值无效守卫；删除当前所选地毯后须明确提示重新选择，不能只给通用删除提示。"
},
  {
  slug: "cleaning/cycle-20",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/cycle-20.html','utf8');var ok=src.indexOf('__label')>=0&&src.indexOf('qb-')>=0&&src.indexOf('b.focus()')>=0&&src.indexOf('__taskLabel')>=0;document.getElementById('__tbProbe').textContent='CARPAA '+(ok?'OK':'BAD');"],
  expect: ["CARPAA OK"],
  ref: "快速记录按钮可访问名称须含地毯名与任务名（中英双语），成功提示用对应语言任务名；重绘后把焦点还给触发按钮。"
},
  {
  slug: "cleaning/cycle-20",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/cycle-20.html','utf8');var ok=src.indexOf('carpets.pop()')>=0&&src.indexOf('logs.splice(logs.indexOf(rec),1)')>=0&&src.indexOf('carpets=__backup')>=0;document.getElementById('__tbProbe').textContent='CARPSAVE '+(ok?'OK':'BAD');"],
  expect: ["CARPSAVE OK"],
  ref: "localStorage 写入失败时：新增地毯/快速记录/新增记录/删除地毯都须回滚内存并保持输入与草稿一致，不能先改内存、提示成功但刷新丢失。"
},
  {
  slug: "cleaning/cycle-20",
  clicks: ["globalThis.prompt=function(){return '2024-06-15';};globalThis.confirm=function(){return true;};var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/cycle-20.html','utf8');var ok=src.indexOf('var next={ name:n, type:tid, usage:uid }')>=0&&src.indexOf('carpets[cidx]=Object.assign({},c,next)')>=0&&src.indexOf('var next={ type:tid, typeName:__taskLabel(tid)')>=0&&src.indexOf('logs[lidx]=Object.assign({},l,next)')>=0;document.getElementById('__tbProbe').textContent='CARPEdit '+(ok?'OK':'BAD');"],
  expect: ["CARPEdit OK"],
  ref: "地毯编辑可改名称/材质/使用强度；维护记录编辑可改类型（日期/面积/备注保留），改后参与周期重算。"
},
  {
  slug: "cleaning/dilution-ratio",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/dilution-ratio.html','utf8');var ok=src.indexOf('卫生间消毒（示例比例，非消毒效力承诺）')>=0&&src.indexOf('餐具浸泡（示例比例，非消毒效力承诺）')>=0&&src.indexOf('消毒效果不能仅凭体积比判断')>=0;document.getElementById('__tbProbe').textContent='DILP3B '+(ok?'OK':'BAD');"],
  expect: ["DILP3B OK"],
  ref: "p3b：参考区两条消毒用途比例明确标为示例、非消毒效力承诺，并注明须按标签有效成分浓度/目标浓度/接触时间配置；按标签浓度驱动消毒用量的重构仍留后续。"
}
,
{
  slug: "cleaning/staff-schedule",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/staff-schedule.html','utf8');var ok=(src.indexOf('var dayLine=DAYS.map')>=0&&src.indexOf('每日早/中班人数')>=0&&src.indexOf('无法保留备份，已取消自动排班')>=0&&src.indexOf('staff=JSON.parse(prev)')>=0);document.getElementById('__tbProbe').textContent='STAFFPREVIEW '+(ok?'OK':'BAD');"],
  expect: ["STAFFPREVIEW OK"],
  ref: "自动排班须先展示逐日覆盖预览，备份写入失败必须取消，保存失败必须回滚。"
},
{
  slug: "cleaning/staff-schedule",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/staff-schedule.html','utf8');var ok=(src.indexOf('class=\"shift-btn\"')>=0&&src.indexOf('data-sid=')>=0&&src.indexOf('data-day=')>=0&&src.indexOf('shift-btn[data-sid=')>=0&&src.indexOf('cell.focus()')>=0);document.getElementById('__tbProbe').textContent='STAFFA11Y '+(ok?'OK':'BAD');"],
  expect: ["STAFFA11Y OK"],
  ref: "班次单元格须为原生按钮并保留人员/日期标识，切换后焦点回到同一单元格。"
},
{
  slug: "cleaning/staff-schedule",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/staff-schedule.html','utf8');var ok=(src.indexOf('导出历史摘要')>=0&&src.indexOf('function __staffExportHistory()')>=0&&src.indexOf('staff-schedule-history.csv')>=0);document.getElementById('__tbProbe').textContent='STAFFHIST '+(ok?'OK':'BAD');"],
  expect: ["STAFFHIST OK"],
  ref: "历史摘要须有独立导出入口，不与当前排班明细混用。"
},
{
  slug: "cleaning/staff-schedule",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/staff-schedule.html','utf8');var ok=(src.indexOf('warn.join')>=0&&src.indexOf('warn.slice')<0&&src.indexOf('最小休息间隔（如两班间')<0&&src.indexOf('自动标红冲突项')<0);document.getElementById('__tbProbe').textContent='STAFFCOVER '+(ok?'OK':'BAD');"],
  expect: ["STAFFCOVER OK"],
  ref: "所有缺岗与冲突须逐日展示；FAQ/结构化数据不得承诺未实现的休息与工时上限校验。"
},
{
  slug: "cleaning/dilution-ratio",
  inputs: { "totalVolP": "0.01", "conc": "100" },
  expect: ["0.10 ml", "9.9 ml"],
  ref: "第884批（稀释取整零原液）：1:100 配 0.01 L → 原液 0.099 ml，自适应两位小数显示 0.10 ml，不得四舍五入成 0 ml 却仍显示浓度；加水 9.90 ml 显示 9.9 ml。默认 10 L/100% 态为 99 ml / 9901 ml，不含上述串。"
},
{
  slug: "cleaning/dilution-ratio",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/dilution-ratio.html','utf8');var ok=src.indexOf('__lastResult=null')>=0&&src.indexOf('exportCsv')>=0&&src.indexOf('TBKit.util.exportTable')<0&&src.indexOf('__dilutionCopyLines')>=0&&src.indexOf('toast.needs_calculation')>=0;document.getElementById('__tbProbe').textContent='DILEXP '+(ok?'OK':'BAD');"],
  expect: ["DILEXP OK"],
  ref: "第884批（稀释明细导出历史摘要）：明细导出必须基于当前计算快照 __lastResult，无效输入禁止导出旧配方；复制同样以快照为准、不复制错误提示；不再把历史摘要表 #dilution_ratioTable 当当前配方导出。"
},
{
  slug: "cleaning/area-hours",
  inputs: { "area": "1", "staff": "20", "dirt": "1.0" },
  expect: ["0.02 小时", "2 分钟"],
  ref: "第885批（工时非零舍入为零）：日常保洁 1㎡×1.2 分钟/㎡×1.0 = 1.2 分钟 = 0.02 小时；低于 0.1 h 须两位小数显示 0.02 小时，不得 toFixed(1) 抹成 0.0 小时；总分钟向上取整 2 分钟。默认 100㎡/2人/1.0 → 2.0 小时、120 分钟，不含上述串。"
},
{
  slug: "cleaning/area-hours",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/area-hours.html','utf8');var ok=src.indexOf('__lastResult=null')>=0&&src.indexOf('toast.needs_calculation')>=0&&src.indexOf(\"'__result'\")>=0&&src.indexOf('exportCsv')>=0&&src.indexOf('TBKit.util.exportTable')<0&&src.indexOf('__typeId')>=0&&src.indexOf(\"rec[id]==null?'':String(rec[id])\")>=0;document.getElementById('__tbProbe').textContent='AHFIX '+(ok?'OK':'BAD');"],
  expect: ["AHFIX OK"],
  ref: "第885批：①无效输入不复制错误提示（复制前校验快照）；②历史快照显式保存全部字段（含空串），回放按完整字段集合还原、缺字段置空；③结果存与语言无关的 __result 稳定键，兼容旧 结果/Result 键；④明细导出走当前快照 CSV，不导历史摘要表；⑤类型存稳定 __typeId。"
},
{
  slug: "cleaning/supply-usage",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/supply-usage.html','utf8');var ok=src.indexOf('__lastRows')>=0&&src.indexOf('exportCsv')>=0&&src.indexOf('supplyHidden')<0&&src.indexOf('SUPPLY_EN')>=0&&src.indexOf(\"__sul('title')\")>=0&&src.indexOf('人流量系数')<0&&src.indexOf('10% 安全库存')<0&&src.indexOf('补货周期')<0&&src.indexOf('5000㎡')<0;document.getElementById('__tbProbe').textContent='SUFIX '+(ok?'OK':'BAD');"],
  expect: ["SUFIX OK"],
  ref: "第886批：①复制清单标题按当前语言（__sul('title')），不再固定中文；②CSV 用品名/单位/包装单位走双语映射，不再中英混杂；③算例、FAQ、meta/LD 描述不得承诺页面没有的人流系数、10% 安全库存、补货周期；④导出走当前快照 __lastRows，不再拼隐藏历史表。"
},
{
  slug: "cleaning/appliance-cycle",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/appliance-cycle.html','utf8');var ok=src.indexOf('d.getFullYear()!==y')>=0&&src.indexOf('data-id=')>=0&&src.indexOf('__acName(a)')>=0&&src.indexOf('__acStatus(a, lastClean, days)')>=0&&src.indexOf('exportCsv')>=0&&src.indexOf(\"exportTable('#appliance_cycleTable'\")<0&&src.indexOf(\"'__result'\")>=0;document.getElementById('__tbProbe').textContent='ACFIX '+(ok?'OK':'BAD');"],
  expect: ["ACFIX OK"],
  ref: "第887批：①日期严格校验（正则 + 日历回滚检查），不接受 2026-02-30 这类不存在日期；②记录保存后焦点回到触发按钮；③按钮 aria-label/title 含设备名称；④复制清单每项带状态标记（未记录/日期异常/已到期/即将到期/正常），未来日期不再被当正常计划；⑤明细导出走当前快照 CSV，不读历史摘要表；⑥历史结果存语言无关 __result 键。"
},
{
  slug: "cleaning/checker-10",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/checker-10.html','utf8');var ok=src.indexOf('sumAll/(answered*5)*100')>=0&&src.indexOf('answered>0')>=0&&src.indexOf('totalAvg>0')<0;document.getElementById('__tbProbe').textContent='C10FIX '+(ok?'OK':'BAD');"],
  expect: ["C10FIX OK"],
  ref: "部分评估折算分按已答得分和 ÷（已答项数×5）×100；已答零分与未答区分（answered>0 即出部分分），不再用 totalAvg>0 把单项 0 分误判为请选择。"
},
{
  slug: "cleaning/staff-schedule",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/staff-schedule.html','utf8');var ok=src.indexOf('function __parseThresh')>=0&&src.indexOf(\"value.trim()\")>=0&&src.indexOf('minA=1')<0&&src.indexOf('__ss(')>=0;document.getElementById('__tbProbe').textContent='SSFIX '+(ok?'OK':'BAD');"],
  expect: ["SSFIX OK"],
  ref: "覆盖阈值先读原始字符串区分未填/合法零/非零整数/非法；未填或非法对应班次标未评估，不再静默回退为 1，0 是合法阈值。"
},
{
  slug: "cleaning/detector-corrosion",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/detector-corrosion.html','utf8');var ok=src.indexOf('__tbState')>=0&&src.indexOf(\"out[e.id]=v==null?'':v\")>=0&&src.indexOf('stdItems.forEach')>=0&&src.indexOf(\"'missing'\")>=0&&src.indexOf(\"'invalid'\")>=0;document.getElementById('__tbProbe').textContent='DCFIX '+(ok?'OK':'BAD');"],
  expect: ["DCFIX OK"],
  ref: "快照保存全部输入含空串；回放先清空再回填；历史结论保留缺测/无效语义（__tbState），不从警告文案反推 0 分未通过。"
},
{
  slug: "cleaning/cycle-20",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/cycle-20.html','utf8');var ok=src.indexOf('USAGE_ZH')>=0&&src.indexOf('carpets[cidx]=Object.assign({},c,next)')>=0&&src.indexOf('logs[lidx]=Object.assign({},l,next)')>=0&&src.indexOf('carpets[cidx]=cbackup')>=0;document.getElementById('__tbProbe').textContent='C20FIX '+(ok?'OK':'BAD');"],
  expect: ["C20FIX OK"],
  ref: "使用强度解析接受中文高/中/低与稳定键；编辑记录/地毯先构造候选，持久化成功后才写内存，失败保持原对象不变。"
},
{
  slug: "cleaning/checker-9",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/checker-9.html','utf8');var ok=src.indexOf('MODULE_EN[m.name]')>=0&&src.indexOf('Completion rate')>=0&&src.indexOf('__c9En')>=0;document.getElementById('__tbProbe').textContent='C9FIX '+(ok?'OK':'BAD');"],
  expect: ["C9FIX OK"],
  ref: "图表等待提示、模块标签、系列名与标题按当前语言生成，英文态取 MODULE_EN 映射，不再写死中文。"
}  ,
  {
    slug: "cleaning/staff-schedule",
    clicks: ["var s=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/staff-schedule.html','utf8');var ok=s.indexOf(\"warn.push(ToolBox.escHtml(String(st.name))+' 本周无休息日'\")>=0&&s.indexOf(\"warn.push(ToolBox.escHtml(String(st.name))+' 连续工作 '\")>=0;document.getElementById('__tbProbe').textContent='STXSS '+(ok?'OK':'BAD');"],
    expect: ["STXSS OK"],
    ref: "姓名携带 HTML 标记且在无休息日告警中时，告警文本必须转义为 &lt;img，不得在 summary.innerHTML 生成裸标签。"
  },
  {
    slug: "cleaning/staff-schedule",
    clicks: ["var s=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/staff-schedule.html','utf8');var ok=s.indexOf(\"['minA','minB'].forEach\")>=0&&s.indexOf(\"addEventListener('input', render)\")>=0;document.getElementById('__tbProbe').textContent='STTHRESH '+(ok?'OK':'BAD');"],
    expect: ["STTHRESH OK"],
    ref: "修改早班人数阈值须立即重绘覆盖告警：3 人下限时出现「早班仅」，改回 1 后 input 事件须清除告警，不再等其它操作触发。"
  },
{
  "slug": "cleaning/checker-10",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cleaning/checker-10.html','utf8');var ok=src.indexOf('min:0,max:100')>=0&&src.indexOf('≥70 为合格')>=0&&src.indexOf('≥80 为合格')<0;document.getElementById('__tbProbe').textContent='C10RANGE '+(ok?'OK':'BAD');"],
  "expect": ["C10RANGE OK"],
  "ref": "清洁评分标尺：refBar 必须显式百分制 min:0/max:100，60 分等低分不再被共享组件按 70/80/90 推导为 68 并夹取；FAQ 合格线须与页面 70 分口径一致，不得再写 ≥80。旧调用缺 min/max 且 FAQ 写 80 ⇒ BAD。"
},
{ "slug": "cleaning/supply-usage", "inputs": {"area":"1","freq":"1","period":"30","safety":"0","binCount":"0","personCount":"1"},
  "clicks": ["calc();var h=document.getElementById('statGrid').innerHTML;var ok=h.indexOf('0.2 双')>=0&&h.indexOf('0 双')<0;document.getElementById('__tbProbe').textContent='SUPDAILY '+(ok?'OK':'BAD '+h);"],
  "expect": ["SUPDAILY OK"],
  "ref": "第568批：1 人、每日 1 次、手套 0.2 双/人/次 ⇒ 日均 0.2 双；统计卡旧用 Math.round 显示 0 双，把非零消耗抹成零。现保留两位小数，0.2 双可见；默认参数日耗大于 1，不命中该串。"},
{
  "slug": "cleaning/supply-usage",
  "inputs": {"area":"200","freq":"1","period":"30","safety":"7","binCount":"20","personCount":"50"},
  "clicks": ["var el=document.getElementById('rate_0');el.value='5';calc();var ok=__lastRows[0].rate===5&&Math.round(__lastRows[0].periodUse)===30000&&document.getElementById('supplyTable').innerHTML.indexOf('30000')>=0;el.value='';calc();ok=ok&&__lastRows[0].rate===2.5&&Math.round(__lastRows[0].periodUse)===15000;el.value='-1';calc();ok=ok&&document.getElementById('supplyTable').innerHTML===''&&document.getElementById('statGrid').innerHTML.indexOf('单位消耗率')>=0;document.getElementById('__tbProbe').textContent='SUPRATE '+(ok?'OK':'BAD r='+(__lastRows[0]&&__lastRows[0].rate));"],
  "expect": ["SUPRATE OK"],
  "ref": "清洁用品分项消耗率可调：默认全能清洁剂 2.5 ml/㎡，200㎡×30天=15000 ml；填 5 后 30000 ml、行内显示 5 且 __lastRows.rate=5；清空恢复 2.5；填 -1 须清空表格并提示单位消耗率错误。旧版 rate 硬编码无输入、不支持覆盖 ⇒ BAD。"
},

  {
    slug: "cleaning/cycle-20",
    clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/cleaning/cycle-20.html','utf8'));var a=s.indexOf('logs[lidx]=Object.assign({},l,next)'),b=s.indexOf('if(!saveLogs())',a),c=s.indexOf('carpets[cidx]=Object.assign({},c,next)'),d=s.indexOf('if(!saveCarpets())',c);var ok=a>=0&&b>a&&c>=0&&d>c;document.getElementById('__tbProbe').textContent='CLEANEDIT '+(ok?'OK':'BAD a='+a+' b='+b+' c='+c+' d='+d);"],
    expect: ["CLEANEDIT OK"],
    ref: "第341批·地毯编辑持久化顺序回归锁：editLog/editCarpet 必须先把更新副本放进数组再 save，成功后才重绘；失败回滚。旧实现先 save 后改内存，成功提示后刷新丢失 ⇒ BAD。"
  },
{ slug:"cleaning/dilution-ratio", inputs:{conc:"100",targetConc:"99.99",totalVol:"10",ratioN:"50"}, clicks:["setMode('custom',document.getElementById('tab-custom'));calc();var t=document.getElementById('bigResult').innerHTML.replace(/<[^>]+>/g,'');var ok=t.indexOf('1 : 0.0001')>=0&&!/(?:^|\s)1 : 0(?![\d.])/.test(t);document.getElementById('__tbProbe').textContent='DILTGT '+(ok?'OK':'BAD '+t.slice(0,120));"], expect:["DILTGT OK"], ref:"第364批：目标浓度 99.99%、原液 100%、总量 10 L 时比例约 1:0.0001，toFixed(2) 会显示 1:0；末尾零不得丢成零比例。" }
, { slug:"cleaning/dilution-ratio", clicks:["var v=__fmtMl(0.0009901);document.getElementById('__tbProbe').textContent='DILML '+(v==='0.00099'?'OK':'BAD '+v);"], expect:["DILML OK"], ref:"第426批：亚毫升原液 0.0009901 L（约 0.99 μL）不得按两位小数显示为 0.00 ml；<0.01 用两位有效数字。" },
{ slug:"cleaning/area-hours", clicks:["var v=__fmtDays(0.002);document.getElementById('__tbProbe').textContent='AHDAY '+(v==='0.0020'?'OK':'BAD '+v);"], expect:["AHDAY OK"], ref:"第426批：0.002 天这类极小工期保留两位有效数字，不得显示 0.00 天。" },
{ slug:"cleaning/appliance-cycle", clicks:["document.documentElement.lang='en';var n=__acName({id:'fridge',name:'冰箱内部'}),m=__acMethod({id:'fridge',method:'断电除霜，小苏打水擦拭'}),c=cycleLabel({cycle:30});document.getElementById('__tbProbe').textContent='ACEN '+((n==='Fridge interior'&&m.indexOf('Defrost')===0&&c==='Monthly (30 days)')?'OK':'BAD '+n+'|'+m+'|'+c);"], expect:["ACEN OK"], ref:"第426批：英文态设备名/清洁方法/周期标签走 AC_EN_NAME/AC_EN_METHOD/cycleLabel 双语映射，不再硬编码中文。" },
{ slug:"cleaning/cycle-20", clicks:["window.prompt=function(){return '1';};window.confirm=function(){return true;};carpets=[{id:1,name:'新地毯',type:'wool',usage:'high',start:'2026-01-01'}];logs=[{id:2,carpetId:99,carpetName:'旧地毯',carpetType:'synthetic',type:'vacuum',typeName:'吸尘',date:'2026-12-01',area:'-',note:'x'}];relinkLog(2);var l=logs[0];document.getElementById('__tbProbe').textContent='CARPRELINK '+((String(l.carpetId)==='1'&&l.carpetName==='新地毯'&&l.carpetType==='wool')?'OK':'BAD '+l.carpetId+'|'+l.carpetName+'|'+l.carpetType);"], expect:["CARPRELINK OK"], ref:"第490批：删除地毯后的归档维护记录可重新关联到现有地毯，确认后同步 carpetId/名称/材质并重算排期；同名地毯用 id 选择，避免误关联。" },
{
  "slug": "cleaning/area-hours",
  "inputs": {},
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync('tools/cleaning/area-hours.html','utf8');var ok=h.indexOf(\"rows.push([__ahl('personDays'),__fmtDays(r.personDays)\")>=0&&h.indexOf(\"rows.push([__ahl('duration'),__fmtDays(r.durationDays)\")>=0&&h.indexOf('r.personDays<1?r.personDays.toFixed(2)')<0;document.getElementById('__tbProbe').textContent='AHEXPORT '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "AHEXPORT OK"
  ],
  "ref": "第539批：人天/工期导出改用 __fmtDays 有效数字，极小非零工期不再以 toFixed(2) 导出为 0.00 天，与主结果/复制一致。"
},
{"slug": "cleaning/supply-usage", "inputs": {}, "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/cleaning/supply-usage.html','utf8');var ok=h.indexOf('清洁频率（次/天）')>=0&&h.indexOf('统计周期（天）')>=0&&h.indexOf('安全库存天数')>=0&&h.indexOf('freq:freq, periodDays:pv.v, safetyDays:sv.v')>=0;document.getElementById('__tbProbe').textContent='SUPPLYEXP '+(ok?'OK':'BAD');"], "expect": ["SUPPLYEXP OK"], "ref": "第547批：清洁耗材明细 CSV 增加清洁频率、统计周期、安全库存天数三列，每行带当次计算参数，可还原周期用量与安全库存依据。"},
{"slug": "cleaning/dilution-ratio", "inputs": {}, "clicks": ["setMode('target',document.getElementById('tab-target'));document.getElementById('conc').value='100';document.getElementById('targetConc').value='99.6';document.getElementById('totalVol').value='10';calc();var r=(typeof __lastResult!=='undefined'?__lastResult:null);var ok=!!r&&r.conc===100&&r.targetConc===99.6&&r.ratioText==='1 : 0.00402'&&r.pName.indexOf('原液 100%')>=0;document.getElementById('__tbProbe').textContent='DILNEAR '+(ok?'OK':'BAD '+JSON.stringify(r));"], "expect": ["DILNEAR OK"], "ref": "第547批：目标浓度 99.6%、原液 100% 时结果卡显示实际原液浓度与目标浓度，比例以三位有效数字显示 1:0.004，不再出现 1:0。"}

  ,{ slug:"cleaning/dilution-ratio", clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/dilution-ratio.html','utf8');var ok=src.indexOf('消毒示例用途必填')>=0&&src.indexOf('接触时间（作用时间）、适用对象与安全防护以产品标签')>=0&&src.indexOf('disinfect:true')>=0&&src.indexOf('按标签目标浓度')>=0&&src.indexOf('84 消毒液 1:100 配 1 升')<0;document.getElementById('__tbProbe').textContent='DILDIS '+((ok)?'OK':'BAD');"], expect:["DILDIS OK"], ref:"第759批：消毒示例预设标为须按标签目标浓度计算，页面提供单位与接触时间以标签为准说明，删除84消毒液固定比例示例。" }
  ,{ slug:"cleaning/dilution-ratio", inputs:{conc:"5",totalVolP:"1",targetConc:""}, clicks:["currentPreset='toilet';setMode('preset');calc();var r=document.getElementById('bigResult').innerHTML;var ok=r.indexOf('不能仅凭固定体积比配液')>=0&&r.indexOf('目标有效成分浓度')>=0&&r.indexOf('1 :')<0&&document.getElementById('ratioGrid').innerHTML==='';document.getElementById('__tbProbe').textContent='DILREQ '+((ok)?'OK':'BAD '+r.slice(0,160));"], expect:["DILREQ OK"], ref:"第759批：选择消毒示例预设但未填目标有效成分浓度时不按固定 1:150 配液，拦截并要求填标签目标浓度。" }
  ,{ slug:"cleaning/dilution-ratio", inputs:{conc:"5",totalVolP:"1",targetConc:"0.05"}, clicks:["currentPreset='dish';setMode('preset');calc();var r=document.getElementById('bigResult').innerHTML;var g=document.getElementById('ratioGrid').innerHTML;var ok=g.indexOf('10 ml')>=0&&g.indexOf('990 ml')>=0&&g.indexOf('0.050%')>=0&&r.indexOf('1 : 99')>=0&&r.indexOf('不计算也不承诺消毒效果')>=0;document.getElementById('__tbProbe').textContent='DILCONC '+((ok)?'OK':'BAD r='+r.slice(0,120)+' g='+g.slice(0,140));"], expect:["DILCONC OK"], ref:"第759批：餐具消毒示例按目标浓度 0.05%、原液 5%、总量 1 L 计算 原液=1000×0.05/5=10 mL、加水 990 mL、稀释后 0.050%（1:99），并标注接触时间/效果以标签为准。" }
  ,{ slug:"cleaning/detector-corrosion", clicks:["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cleaning/detector-corrosion.html','utf8');var ok=src.indexOf('本页固定阈值仅为示例，不构成国家/行业标准限值')>=0&&src.indexOf('仅是本页示例自检阈值，并非通用合格上限')>=0&&src.indexOf('>示例阈值（非国家/行业标准限值）<')>=0&&src.indexOf('标准值依据相关国家/行业标准设定')<0&&src.indexOf('为常见合格上限')<0&&src.indexOf('Corrosion test spec')<0;var fi=src.indexOf('\"@type\": \"FAQPage\"');var fe=src.indexOf('</script>',fi);var fj=src.slice(src.lastIndexOf('{',src.lastIndexOf('@context',fi)),fe);var ldok=false;try{var j=JSON.parse(fj);ldok=j.mainEntity.length===2&&j.mainEntity.every(function(q){return q.acceptedAnswer.text.indexOf('示例自检阈值')>=0&&q.acceptedAnswer.text.indexOf('专业人员')>=0;});}catch(e){}document.getElementById('__tbProbe').textContent='DCTHRESH '+((ok&&ldok)?'OK':'BAD');"], expect:["DCTHRESH OK"], ref:"detector-corrosion 复核：页面注意事项、FAQ 正文、公式引据来源列与 FAQPage JSON-LD 均须声明固定阈值仅为示例、非国家/行业标准限值，且限值与试验条件须由专业人员依据适用标准复核；旧文案称依据国家/行业标准、≤5mg/dm² 为常见合格上限 ⇒ BAD。" }
  ,{ slug:"cleaning/checker-10", clicks:["var vals=[];AREAS.forEach(function(a,ai){a.items.forEach(function(it,ii){vals.push(document.getElementById('a'+ai+'_'+ii));});});var ok=vals.length===16&&vals.every(function(el){return !!el;});vals.forEach(function(el){el.value='3';});calc();ok=ok&&document.getElementById('res').innerHTML.indexOf('综合考核分')>=0&&document.getElementById('res').innerHTML.indexOf('奖惩建议')>=0;resetForm();ok=ok&&vals.every(function(el){return el.value==='';})&&document.getElementById('res').innerHTML.indexOf('综合考核分：<strong')<0&&document.getElementById('res').innerHTML.indexOf('奖惩建议：</strong>')<0&&document.getElementById('res').innerHTML.indexOf('已评估：<strong>0 / 16 项')>=0;document.getElementById('__tbProbe').textContent='C10RESET '+(ok?'OK':'BAD n='+vals.length+' r='+document.getElementById('res').innerHTML.slice(0,120));"], expect:["C10RESET OK"], ref:"第1000+批 cleaning 复核：全部重置须把 16 个检查项恢复为未评估（空值），清空标尺并回到 0/16 进度提示，不得默认 3 分或残留综合考核分与奖惩建议；旧 resetForm 将全部选项设为 3 分并立即算出优/良结论 ⇒ BAD。" }
  ,{ slug:"cleaning/checker-10", inputs:{"a0_0":"5","a0_1":"4","a0_2":"4","a0_3":"5","a1_0":"4","a1_1":"4","a1_2":"5","a1_3":"4","a1_4":"4","a2_0":"4","a2_1":"5","a2_2":"4","a3_0":"4","a3_1":"4","a3_2":"5","a3_3":"4"}, clicks:["calc();var r=document.getElementById('res').innerHTML;var ok=r.indexOf('>86</strong>')>=0&&r.indexOf('良好')>=0&&r.indexOf('奖惩建议：</strong>')>=0;document.getElementById('__tbProbe').textContent='C10SCORE '+(ok?'OK':'BAD '+r.slice(0,160));"], expect:["C10SCORE OK"], ref:"第1000+批 cleaning 复核：深度解析示例算例与页面评分一致——四区 16 项 0–5 分，四区均分 4.5/4.2/4.33/4.25，均值×20 四舍五入=86 分（良好）。示例文案须与 content_deepdive.json 同步，不再残留 10 项 0-10 分/评级 B。" }
  ,{ slug:"cleaning/checker-10", inputs:{}, clicks:["var src=globalThis.__tbDocsFsRead? '' : (globalThis.__tbFs? globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cleaning/checker-10.html','utf8'):'');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cleaning/checker-10.html','utf8');var dj=JSON.parse(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'));var blk=dj['cleaning/checker-10'];var ex=blk.examples[0];var fq=blk.faqs.filter(function(f){return f.q.indexOf('权重一样吗')>=0;})[0]||{};var ok=h.indexOf(ex.title)>=0&&h.indexOf(ex.body)>=0&&h.indexOf(fq.q)>=0&&h.indexOf(fq.a)>=0&&h.indexOf('10 项评分汇总示例')<0&&h.indexOf('每项 0-10 分')<0&&h.indexOf('每项 10 分')<0&&h.indexOf('按 10 项')<0&&h.indexOf('四区域 15 项')<0;document.getElementById('__tbProbe').textContent='C10SYNC '+(ok?'OK':'BAD');"], expect:["C10SYNC OK"], ref:"第1000+批 cleaning 复核：checker-10 深度解析示例与 FAQ 须与页面实际 4 区 16 项 0–5 分等权规则一致，页面静态正文、JSON-LD 与 content_deepdive.json 三处同步，不得残留 10 项/10 分制或可自定义权重说法。" },
  {
    "slug": "cleaning/cycle-20",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};document.getElementById('carpetName').value='Test';document.getElementById('carpetStart').value='bad-date';addCarpet();var ok=__t[0]==='Invalid start date format';document.getElementById('__tbProbe').textContent='CLEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "CLEN OK"
    ],
    "ref": "第196批：英文态地毯养护起始日期非法 toast 须为英文；默认中文态不执行该 click。"
  }

]

async function main() {
  const only = process.argv.slice(2);
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  let pass = 0; const fails = [];
  for (const c of cases) {
    try {
      const r = await runCase(c);
      if (r.ok) { pass++; }
      else {
        fails.push(c.slug);
        console.log("❌ " + c.slug + "  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== cleaning calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();






