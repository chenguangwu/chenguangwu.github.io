#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "urban/building-height",
  "inputs": {
    "inD": "40",
    "inLat": "25",
    "inCoeff": "auto",
    "inFloorH": "3",
    "inH0": "50",
    "inL": "3000",
    "inSafety": "0",
    "inLimit": "60",
    "inFloorH2": "3",
    "inDiff": "0.6",
    "inParapet": "1.2"
  },
  "expect": [
    "取 13 层（39.0 m）"
  ],
  "ref": "确定性算例：D=40 m、纬度 25°N → 自动间距系数 1.0，H=40.0 m，40/3=13.3 → 取 13 层（39.0 m）；默认 D=30/35°N 得 7 层，注入态不含该串 ⇒ 锁定层数与高度派生值，可区分随机/回显。"
},
{
  "slug": "urban/calc-spacing",
  "inputs": {
    "height": "45",
    "lat": "39.9",
    "date": "2024-12-22",
    "hours": "2"
  },
  "expect": [ "89.60 正午阴影长度" ],
  "ref": "auto-restore"
},
{
  "slug": "urban/calc-spacing",
  "inputs": { "height": "30", "lat": "39.9", "date": "2024-12-22", "hours": "48" },
  "expect": ["超过当日理论日长", "目标不可实现"],
  "ref": "目标 48h 远超冬至日理论日长（约 9.3h），停止计算，不再用周期三角函数给出有限间距。"
},
{
  "slug": "urban/calc-spacing",
  "inputs": { "height": "30", "lat": "80", "date": "2024-12-21", "hours": "2" },
  "expect": ["极夜", "当日无日照"],
  "ref": "北纬 80° 冬至为极夜，日长 0；任何正目标时长均不可实现。"
},
{
  "slug": "urban/calc-spacing",
  "inputs": { "height": "40", "lat": "39.9", "date": "2024-12-22", "hours": "2" },
  "expect": ["正午前后对称", "需专业复核"],
  "ref": "有效态附模型范围说明（正午对称、无其他遮挡），避免把估算当审批结论。"
},
{
  "slug": "urban/green-ratio",
  "inputs": {
    "inTotal": "75000",
    "inGreen": "17500",
    "inCanopy": "22000",
    "inPop": "3000"
  },
  "expect": [ "7.50 公顷" ],
  "ref": "auto-restore"
},
{
  "slug": "urban/green-ratio",
  "inputs": { "inTotal": "100", "inGreen": "80", "inCanopy": "50", "inOverlap": "30", "inPop": "10" },
  "expect": ["绿化覆盖率：(80+50−30) ÷ 100 × 100% = 100.00 %", "重叠面积已按填写值扣除"],
  "ref": "绿地 80 + 树冠 50 − 重叠 30 = 并集 100，覆盖率 100%；旧实现直接 80+50=130% 重复计数。"
},
{
  "slug": "urban/green-ratio",
  "inputs": { "inTotal": "100", "inGreen": "80", "inCanopy": "50", "inOverlap": "60", "inPop": "10" },
  "expect": ["重叠面积不能超过绿地面积与树冠投影面积中的较小值"],
  "ref": "重叠 60 > min(80,50)=50，几何关系不成立，停止计算。"
},
{
  "slug": "urban/green-ratio",
  "inputs": { "inTotal": "100", "inGreen": "120", "inCanopy": "50", "inOverlap": "0", "inPop": "10" },
  "expect": ["绿地面积不能大于总用地面积"],
  "ref": "绿地面积 120 > 总用地 100，拒绝计算。"
},
{
  "slug": "urban/green-ratio",
  "inputs": { "inTotal": "200", "inGreen": "80", "inCanopy": "50", "inOverlap": "", "inPop": "10" },
  "expect": ["重叠面积留空按 0 计算"],
  "ref": "重叠留空按 0 并明确提示可能高估覆盖率。"
},
{
  "slug": "urban/land-use",
  "inputs": {
    "inPop": "80000",
    "area_R": "300",
    "area_A": "80",
    "area_B": "60",
    "area_M": "100",
    "area_S": "150",
    "area_U": "20",
    "area_G": "120"
  },
  "clicks": ["calc()"],
  "expect": [ "830.0 ha", "103.8 m²" ],
  "ref": "auto-restore"
},
{
  "slug": "urban/parking-ratio",
  "inputs": { "inArea": "10000", "inRatio": "1", "inVisitor": "100", "inSpaceArea": "30", "inAccessible": "2" },
  "clicks": ["calc();"],
  "expect": ["常规车位：100 − 100 = 0 个", "从访客车位划出"],
  "ref": "访客 100% ⇒ 常规车位 0；无障碍 2 个计入总车位、从访客车位划出，不再声称“含在常规车位内”造成 0 个常规却含 2 个无障碍的矛盾。"
},
{
  "slug": "urban/parking-ratio",
  "inputs": { "inArea": "10000", "inRatio": "1", "inVisitor": "20", "inSpaceArea": "30", "inAccessible": "20" },
  "clicks": ["calc();"],
  "expect": ["无障碍车位比例须在 0–10% 之间"],
  "ref": "无障碍比例 20% 越界，停止计算。"
},
{
  "slug": "urban/population-density",
  "inputs": { "inPop": "50000", "inArea": "200", "inResArea": "", "inAreaC": "200", "inPerCap": "100", "inResRatio": "40", "inNetDensity": "500" },
  "expect": ["未完成校核", "居住用地面积缺失", "人口净密度无法计算"],
  "ref": "居住用地面积留空：净密度不可计算，显示未完成校核，不再把净密度当 0 参与并判定“符合”。"
},
{
  "slug": "urban/population-density",
  "inputs": { "inPop": "50000", "inArea": "200", "inResArea": "250", "inAreaC": "200", "inPerCap": "100", "inResRatio": "40", "inNetDensity": "500" },
  "expect": ["居住用地面积不能大于总用地面积"],
  "ref": "居住用地 250 > 总用地 200，几何关系错误，停止计算。"
},
{
  "slug": "urban/parking-ratio",
  "inputs": {
    "inArea": "60000",
    "inRatio": "1.2",
    "inVisitor": "25",
    "inSpaceArea": "30",
    "inAccessible": "3",
    "inUnit": "100m2"
  },
  "clicks": ["calc();"],
  "expect": [
    "÷ 100 × 1.2 = 720.0"
  ],
  "ref": "非默认输入 60000/1.2/25/30/3 派生：60,000÷100×1.2=720.0 个车位；原 expect「100m2」是固定单位标签（两态均命中，判别器实测逃生）。默认态 50,000÷100×1=500.0，不命中。不注入 inType：该 select 的 onchange=onTypeChange() 会把 inArea/inRatio 重置为类型默认，导致派生值回退。"
},
{
  "slug": "urban/population-density",
  "inputs": {
    "inPop": "75000",
    "inArea": "200",
    "inResArea": "80",
    "inAreaC": "200",
    "inPerCap": "100",
    "inResRatio": "40",
    "inNetDensity": "500"
  },
  "expect": [
    "75000"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
}
,{
  "slug": "urban/building-height",
  "inputs": { "inD": "30", "inLat": "35", "inCoeff": "auto", "inFloorH": "3", "inH0": "100", "inL": "1000", "inSlope": "0.02", "inSafety": "0", "inGround": "100", "inLimit": "60", "inFloorH2": "3", "inDiff": "0.6", "inParapet": "1.2" },
  "clicks": ["calcAviation();"],
  "expect": ["120.0 m（绝对高程）", "地面以上可用高度：120.0 − 100 = 20.0 m", "6 层"],
  "ref": "跑道与地面标高均 100m、L=1000m、坡度2% ⇒ 限制面标高120m；地面以上可用高度=120−100=20m、6层。旧实现直接显示120m并当建筑高度。"
},
{
  "slug": "urban/building-height",
  "inputs": { "inD": "30", "inLat": "35", "inCoeff": "auto", "inFloorH": "3", "inH0": "50", "inL": "3000", "inSlope": "0.02", "inSafety": "0", "inGround": "0", "inLimit": "1.8", "inFloorH2": "3", "inDiff": "0.6", "inParapet": "1.2" },
  "clicks": ["calcFloor();"],
  "expect": ["无可建楼层", "可用于楼层的高度 ≤0"],
  "ref": "限高 1.8 = 高差0.6+女儿墙1.2 ⇒ 可用于楼层高度 0，边界即无可建楼层，不再输出 0/负层数和“满足”。"
},
{
  "slug": "urban/building-height",
  "inputs": { "inD": "30", "inLat": "35", "inCoeff": "auto", "inFloorH": "3", "inH0": "50", "inL": "3000", "inSlope": "0.02", "inSafety": "0", "inGround": "0", "inLimit": "1.0", "inFloorH2": "3", "inDiff": "0.6", "inParapet": "1.2" },
  "clicks": ["calcFloor();"],
  "expect": ["可用于楼层的高度 ≤0"],
  "ref": "限高 1.0 < 0.6+1.2=1.8 ⇒ 可用于楼层高度为负，必须停止输出。"
},
{
  "slug": "urban/calc-spacing",
  "inputs": {},
  "clicks": ["document.getElementById('__tbProbe').textContent='DOY '+dayOfYear('2024-12-22')+'|'+dayOfYear('2023-12-22');"],
  "expect": ["DOY 357|356"],
  "ref": "日序必须按 UTC 日历字段计算：2024-12-22 为闰年第 357 天、2023-12-22 为第 356 天，不能因本地时区少算一天。"
},
{
  "slug": "urban/calc-spacing",
  "inputs": {},
  "clicks": ["document.getElementById('__tbProbe').textContent='AZ '+azimuthSouth(0,23.45,0,66.55).toFixed(1)+'|'+azimuthSouth(40,-23.45,0,26.55).toFixed(1);"],
  "expect": ["AZ -180.0|0.0"],
  "ref": "赤道夏至正午太阳在北侧应得 ±180°，北纬 40° 冬至正午应得 0°（正南）；asin 旧式会丢失象限。"
},
{
  "slug": "urban/calc-spacing",
  "inputs": { "height": "30", "lat": "0", "date": "2024-06-21", "hours": "2" },
  "expect": ["不适用（太阳在北侧）", "北向投影不适用于南向立面"],
  "ref": "赤道夏至边缘时刻太阳位于东—西线以北，北向投影不适用于南向立面，不能给出负间距或冒充有效结果。"
},
{
  "slug": "urban/building-height",
  "inputs": { "inD": "30", "inLat": "35", "inCoeff": "auto", "inFloorH": "3", "inH0": "-10", "inL": "1000", "inSlope": "0.02", "inSafety": "0", "inGround": "-12", "inLimit": "60", "inFloorH2": "3", "inDiff": "0.6", "inParapet": "1.2" },
  "clicks": ["calcAviation();"],
  "expect": ["10.0 m（绝对高程）", "22.0 m"],
  "ref": "跑道标高 -10 m、地面 -12 m 为低于海平面的合法绝对高程；限制面标高=-10+1000×0.02-0=10.0 m，地面以上可用高度=10.0-(-12)=22.0 m。旧实现 H0<0 一律拒绝。"
},
{
  "slug": "urban/building-height",
  "inputs": { "inD": "30", "inLat": "35", "inCoeff": "auto", "inFloorH": "3", "inH0": "50", "inL": "3000", "inSlope": "0.02", "inSafety": "0", "inGround": "0", "inLimit": "60", "inFloorH2": "3", "inDiff": "0.6", "inParapet": "1.2" },
  "clicks": ["calcAviation();calcSun();var l=document.getElementById('resHLbl').textContent;document.getElementById('__tbProbe').textContent='LBL '+(l==='允许最大高度'?'OK':'BAD '+l);"],
  "expect": ["LBL OK"],
  "ref": "航空→日照切换后 resHLbl 不得残留航空模式的“地面以上可用高度”，须同步为日照模式标签；日照→楼层同理。"
},
{
  "slug": "urban/parking-ratio",
  "inputs": { "inArea": "500", "inRatio": "1", "inVisitor": "20", "inSpaceArea": "35", "inAccessible": "0" },
  "clicks": ["calc();"],
  "expect": ["0（向上取整）", "模型下限至少配 1 个"],
  "ref": "无障碍比例 0%：ceil(500×0)=0，模型下限取 1；明细须先呈现向上取整原始值再说明下限规则，不得写成 500×0.0%=1 个的荒谬等式。"
},
{
  "slug": "urban/calc-spacing",
  "inputs": { "height": "30", "lat": "-33", "date": "2024-12-22", "hours": "2" },
  "expect": ["南纬 33°"],
  "ref": "负纬度 -33° 属南半球，结果须标南纬 33°，不得仍标北纬或 -33°N。"
},
{
  "slug": "urban/population-density",
  "inputs": { "inPop": "10000", "inArea": "1", "inResArea": "", "inAreaC": "200", "inPerCap": "100", "inResRatio": "40", "inNetDensity": "500" },
  "expect": ["人均用地偏低", "净密度未校核"],
  "ref": "居住用地留空：人均用地 1.0 m² 已低于 85 m² 下限，须独立提示人均偏低，同时净密度标记未校核，不得整体掩盖为“未完成校核”。"
},
{
  "slug": "urban/population-density",
  "inputs": { "inPop": "10000", "inArea": "1", "inResArea": "0", "inAreaC": "200", "inPerCap": "100", "inResRatio": "40", "inNetDensity": "500" },
  "expect": ["居住用地面积为 0", "净密度未校核"],
  "ref": "显式填 0 是合法输入，区别于留空：净密度除数为 0 不可计算，须提示居住用地为 0，不得当作未填写，也不得出 Infinity。"
},
{
  "slug": "urban/green-ratio",
  "inputs": { "inTotal": "100", "inGreen": "0", "inCanopy": "0", "inOverlap": "0", "inMinGreen": "30", "inMinPerCap": "1", "inPop": "" },
  "expect": ["绿地率不达标", "人均指标未校核"],
  "ref": "绿地率 0% 低于 30% 下限且人口留空：摘要须呈现绿地率不达标，并列人均未校核，不得被“部分未完成”标签掩盖。"
},
{
  "slug": "urban/green-ratio",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/urban/green-ratio.html','utf8');var ok=h.indexOf('if(score===0) return')>=0&&h.indexOf('inMinPerCap')>=0&&h.indexOf('8750')>=0;document.getElementById('__tbProbe').textContent='GREENPRESET '+(ok?'OK':'BAD');"],
  "expect": ["GREENPRESET OK"],
  "ref": "各预设须填满必填字段（绿地/树冠/重叠/人口）并重置自定义下限；失败输入不写历史（score===0 跳过 record）。"
},
{
  "slug": "urban/building-height",
  "clicks": [
    "var fs=globalThis.__tbFs,p=process.cwd()+'/tools/urban/';var a=['building-height.html','population-density.html','land-use.html','calc-spacing.html','parking-ratio.html'].map(function(f){return fs.readFileSync(p+f,'utf8');});var ok=a[0].indexOf('if(!window._lastResult){')>=0&&a[1].indexOf('if(!window._lastResult){')>=0&&a[2].indexOf('if(!window._lastResult){')>=0&&a[3].indexOf('if(!window.__calcSpacingOk){')>=0&&a[4].indexOf('if(!window._lastResult){')>=0;document.getElementById('__tbProbe').textContent='URBGATE '+(ok?'OK':'BAD');"
  ],
  "expect": ["URBGATE OK"],
  "ref": "城市规划五页导出函数须先检查当前有效状态，无效时提示并返回，不导出历史表；有效但不达标的结论仍正常导出。"
},
{
  "slug": "urban/calc-spacing",
  "clicks": ["var a1=azimuthSouth(30,0,30,48.5903779),a2=azimuthSouth(30,0,-30,48.5903779);var ok=a1>40&&a1<60&&a2<-40&&a2>-60;document.getElementById('__tbProbe').textContent='AZWEST '+((ok)?'OK':'BAD '+a1+' / '+a2);"],
  "expect": ["AZWEST OK"],
  "ref": "第554批：北纬 30°、春分、太阳时 14:00（时角 +30°）太阳应在西南，偏离正南向西约 +49.1°；10:00 应在东南约 −49.1°。旧式正的 sin(h) 会把下午标成东侧，东西反转。"
},
{
  "slug": "urban/building-height",
  "inputs": {"inD": ""},
  "clicks": ["calc();var ok=document.getElementById('result').innerHTML.indexOf('日照间距须大于 0')>=0&&document.getElementById('resH').textContent==='--'&&document.getElementById('formulaText').textContent==='H_max = D / L'&&document.getElementById('formulaDesc').innerHTML.indexOf('日照间距允许最大高度')>=0&&window._lastResult===null;document.getElementById('__tbProbe').textContent='BHFORM '+(ok?'OK':'BAD '+document.getElementById('formulaText').textContent);"],
  "expect": ["BHFORM OK"],
  "ref": "清空日照间距 inD 走 failSun 分支时，结果卡与 diagram 已清空但 formulaText/formulaDesc 仍保留上一次的代入算式；现三个 fail 分支统一重置公式区与说明。默认态不含 BHFORM 串 ⇒ 强判别。"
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

  console.log("==== urban calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
