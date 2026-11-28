#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "finance/register-depreciation",
  "inputs": {
    "aName": "注塑机",
    "aCat": "机械设备",
    "aCost": "48000",
    "aSalvage": "3000",
    "aLife": "6",
    "aMethod": "ddb",
    "aDate": "2024-03-15"
  },
  "clicks": ["addAsset()", "renderList()", "renderSummary()"],
  "expect": [
    "¥32,000.00",
    "¥16,000.00",
    "双倍余额递减法"
  ],
  "ref": "双倍余额递减法年折旧率=2/6 ⇒ 首年折旧=48000×(2/6)=16000.00；账面净值=48000−16000=32000.00。"
     + "原 expect「电子设备」是资产类别下拉的默认项（静态文本，回退默认仍命中 ⇒ 逃生项），"
     + "且 10000/500/5 全为默认态。注：兜底阶段无参 addAsset() 会再追加一项，故断言须落在 click 阶段产物。",
  },
{
  "slug": "admin/supplies-forecast",
  "inputs": {
    "window": "2",
    "safetyFactor": "1.5"
  },
  "expect": [
    "151.5 下月预测",
    "227.3 建议采购量"
  ],
  "ref": "非默认输入（默认 window=3 / safetyFactor=1.2）：data 六个月的 120/135/128/142/155/148 是页面顶层常量，不随输入变化。移动平均窗口取 2 ⇒ 下月预测 nextMa = (155+148)÷2 = 151.5；建议采购量 = 151.5 × 1.5 = 227.25 ⇒ fmt 取 1 位小数 = 227.3。默认态为 148.3 / 178.0（两串均不含）。注：月均 138.0、最高 155.0、波动范围 120.0~155.0 只由常量 data 决定、与注入字段无关 ⇒ 默认态同样命中，故一律不锚（BATCH98 教训：锚点在默认态命中即零判别力）。"
},
{
  "slug": "admin/supplies-forecast",
  "inputs": {
    "window": "2",
    "safetyFactor": "1.5",
    "stockNow": "10",
    "inTransit": "5"
  },
  "expect": [
    "212.3 建议采购量",
    "可用库存 15"
  ],
  "ref": "窗口 2 ⇒ 预测 151.5；缓冲 = 151.5×(1.5−1)=75.75，目标库存 227.25；可用 = 现有 10 + 在途 5 = 15；建议采购 = max(0,227.25−15)=212.25 ⇒ 212.3。旧实现把 151.5×1.5 直接当采购量（227.3）且不读库存/在途，故两串均不命中旧口径。"
},
{
  "slug": "admin/travel-subsidy",
  "inputs": {
    "mealStd": "150",
    "transStd": "120"
  },
  "expect": [
    "4,890 预计报销合计",
    "1,050 伙食补助"
  ],
  "ref": "非默认输入（默认 mealStd=100 / transStd=80）：trips 三条为页面顶层常量（北京/一类城市/3天、成都/三类城市/2天、苏州/四类城市/2天，共 7 天）。伙食合计 = 150×7 = 1,050；交通合计 = 120×7 = 840；住宿 = 500×3 + 400×2 + 350×2 = 3,000；补贴总额 = 1,050+840+3,000 = 4,890。默认态为 700 / 560 / 4,260（两串均不含）。注：出差天数 7、住宿限额 3,000 与注入字段无关（只随常量 trips 与城市档位变化）⇒ 不锚。"
},
{
  "slug": "admin/travel-subsidy",
  "inputs": {
    "mealStd": "150",
    "transStd": "120",
    "actualHotel": "2000"
  },
  "expect": [
    "3,890 预计报销合计",
    "2,000 住宿可报销"
  ],
  "ref": "非默认输入 + 实际住宿费 2,000：伙食 1,050、交通 840、住宿上限 3,000；实际住宿 2,000 未超上限，可报销 2,000，预计报销合计 = 1,050+840+2,000 = 3,890。默认 actualHotel 为空时按上限估算 4,890，故两串均不命中默认态。"
},
{
  "slug": "admin/analysis-30",
  "inputs": {
    "data": "办公用品,20000,23500\n差旅费,50000,42000\n水电费,30000,34500\n通讯费,12000,10800\n维修费,15000,15000"
  },
  "expect": [
    "预算合计： 127000.00",
    "预算执行率： 99.06%",
    "总差异： -1200.00"
  ],
  "ref": "预算127000、实际125800、总差异−1200、执行率99.06%；超支2项合计8000（默认3项预算65000/实际63000、差异−2000，且默认最大超支项同为水电费，故 avoid 该项、改断言总差异）"
},
{
  "slug": "admin/checker-manager-training-hr",
  "clicks": [
    "MODULES.forEach(function(m,mi){m.items.forEach(function(it,ii){document.getElementById('m'+mi+'_'+ii).value='2';});});calc()"
  ],
  "expect": [
    "全部项目已落实",
    "8/8"
  ],
  "ref": "静态控件数为 0（12 个评分 select 由 MDULES 遍历运行期拼 innerHTML 生成，id 形如 m0_0…m2_3），故用 clicks 在页面作用域内把全部 select 置为已落实（2 分）后调 calc()。三个模块各 4 项 × 2 分 = 24 满分 ⇒ 全 2 分后 totalScore=24、rate=100% ⇒ 走 gaps 为空的分支渲染「全部项目已落实」，模块表每行得分列为 8/8。默认态全 0 分 ⇒ rate=0%、渲染「需整改项（12）」、模块列 0/8（两串均不含，原 expect「0/8」即默认渲染串、零判别力，已废弃）。"
},
{
  "slug": "admin/meeting-conflict",
  "clicks": [
    "events=[{name:'甲',start:'08:00',end:'09:30'},{name:'乙',start:'09:00',end:'11:00'},{name:'丙',start:'13:00',end:'14:00'}];renderList();render()"
  ],
  "expect": [
    "冲突：甲 与 乙",
    "重叠时段：09:00 - 09:30（重叠 30 分钟）",
    "270分钟"
  ],
  "ref": "静态控件数为 0（日程行由 renderList() 运行期拼 innerHTML），故用 clicks 在页面作用域重写顶层 events 数组后调 renderList()/render()。三条日程：甲 08:00-09:30、乙 09:00-11:00（二者重叠 09:00-09:30 = 30 分钟）、丙 13:00-14:00 ⇒ 有效日程 3、冲突 1 处、总时长 = 90+120+60 = 270 分钟。页面默认 events 为晨会/产品评审/午餐/客户拜访/部门周会（2 处冲突、总时长 360、时间范围 09:00-16:00）⇒ 三串均不含（原 expect「00-16」即默认渲染的时间范围串、零判别力，已废弃）。"
},
{
  "slug": "admin/version-control",
  "inputs": {
    "fileName": "项目方案书",
    "author": "张三",
    "changeNote": "",
    "bumpType": "minor"
  },
  "expect": [
    "0.1.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "admin/version-control",
  "clicks": ["versions=[];localStorage.clear();document.getElementById('newVer').value='v1.2.3';document.getElementById('changeNote').value='测试修订';addVersion();document.getElementById('newVer').value='VC'+versions.length"],
  "expect": ["VC0"],
  "ref": "拒绝 v 前缀：SemVer 只接受 主.次.修订，v 前缀非法。addVersion 若未校验会 unshift 一条记录 ⇒ versions.length=1 ⇒ VC1；修复后保持 0 ⇒ VC0。默认建议版本为 0.1.0，不含 VC0。"
},
{
  "slug": "admin/version-control",
  "clicks": ["versions=[{ver:'0.1.0'},{ver:'2.0.0'},{ver:'1.5.0'}];document.getElementById('bumpType').value='major';updateSuggestVer()"],
  "expect": ["3.0.0"],
  "ref": "建议版本按数值最高记录取基准：最高 2.0.0，主版本 +1 ⇒ 3.0.0。旧实现取 versions[0]（0.1.0）⇒ 1.0.0，故 3.0.0 不命中旧口径；默认 versions 为 0.1.x，也不含 3.0.0。"
},
{
  "slug": "admin/version-control",
  "clicks": ["document.getElementById('fileName').value='新项目名';saveCurrent();render();document.getElementById('newVer').value='NAME:'+document.getElementById('fileName').value"],
  "expect": ["NAME:新项目名"],
  "ref": "编辑文件名后 saveCurrent 必须同步 currentFile；render 不得再用旧 currentFile 覆盖输入框。旧实现 save 不同步、render 回写旧值 ⇒ 输入框回到默认「项目方案书」⇒ NAME:项目方案书，不命中。"
},
{
  "slug": "admin/free-slot-finder",
  "clicks": ["participants=[{name:'A',busy:'09:30-10:30,14:00-15:00'},{name:'B',busy:'10:00-11:00'},{name:'C',busy:'13:00-14:00'}];document.getElementById('workStart').value='09:00';document.getElementById('workEnd').value='18:00';document.getElementById('duration').value='30';document.getElementById('buffer').value='10';document.getElementById('meetingDate').value='2026-11-28';findSlots()"],
  "expect": ["11:10", "15:10", "2 个共同空闲候选"],
  "ref": "工作 09:00–18:00，缓冲 10 分钟：A 忙 09:30–10:30、14:00–15:00；B 忙 10:00–11:00；C 忙 13:00–14:00。加缓冲并合并后忙碌为 09:20–11:10、12:50–15:10，剩余 ≥30 分钟的候选为 11:10–12:50（100 分钟）、15:10–18:00（09:00–09:20 仅 20 分钟被排除）。默认无忙碌时仅 1 个全天候选，故两起点与数量均不命中默认态。"
}

];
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

  console.log("==== admin calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
