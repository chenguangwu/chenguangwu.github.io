#!/usr/bin node
"use strict";
const fs = require("fs");
const { runCase } = require("./verify_it_calc.js");
globalThis.__tbFs = fs;
const CASES = [
  { slug: "glass/annealing-curve", inputs: {"thick":"12","glass":"boro","coolTo":"100"}, expect: ["保温与冷却合计 ≈ 87 时 43 分","565 保温温度(°C)","1.5 慢冷速率(°C/h)"], ref: "12mm 硼硅、冷至100℃：保温565℃×48min、慢冷1.5℃/h、含保温后缓冷的保温+冷却合计87时43分（不含升温）" },
  { slug: "glass/cutting-score", inputs: {"sheetW":"2200","sheetH":"1600","thick":"12","pieceW":"500","pieceH":"400","kerf":"4"}, expect: ["15 小片数量","5×3 列数×行数（旋转90°）","18 通刀切割次数"], ref: "2200×1600 原片切 500×400（kerf 4）：旋转90°排 5×3=15 片、利用率 85.2%、通刀18次（默认 1830×1220 切 400×300）" },
  { slug: "glass/snell-refraction", inputs: {"n1":"1.52","n2":"1.0003","angle":"45"}, expect: ["入射角 45.0°","41.15°"], ref: "玻璃1.52→空气1.0003、45°：sinθ₂=1.0003×sin45/1.0003>1 触发全反射，临界角 arcsin(1.0003/1.52)=41.15°（默认空气→水、30° 为折射分支）" },
  { slug: "glass/thermal-bend", inputs: {"thick":"8","angle":"150","radius":"30","glass":"boro"}, expect: ["热弯温度 ≈ 795°C","78.5 弯曲弧长(mm)","90 保温时间(min)"], ref: "8mm 硼硅热弯 150°/R30：弧长 78.5mm、R/t=3.75、难度3 → 795°C、保温 (5+6)×8=88→按5min取整90min" },
  { slug: "glass/thickness-selection", inputs: {"width":"1500","height":"1800","scene":"tabletop"}, expect: ["需专业设计验算（本工具不判定厚度）","2.70 面积(m²)","1.80 最大跨度(m)"], ref: "1500×1800 桌面/台面：只输出面积2.70m²、跨度1.80m与设计验算提示，不再输出推荐厚度" },
  {
    "slug": "glass/cutting-score",
    "inputs": {
      "sheetW": "42",
      "sheetH": "42",
      "thick": "42",
      "pieceW": "42",
      "pieceH": "42",
      "kerf": "42"
    },
    "expect": [
      "1 小片数量 1×1 列数×行数（正向） 100.0% 材料利用率 0 通刀切割次数"
    ],
    "ref": "自动补强（B类零用例）：注入 42×42 原片/42×42 小片/刀缝42，排 1 片且无余料，通刀 0 次、总长 0.00m，不出现负数；默认态不含。"
  },
  {
    "slug": "glass/annealing-curve",
    "inputs": {
      "thick": "42",
      "coolTo": "42",
      "glass": "boro"
    },
    "expect": [
      "\udf21️ 临界慢冷 560°C → 510°C 0.002°C/min（0.1°C/h） 420 时 00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"thick\":\"42\",\"coolTo\":\"42\",\"glass\":\"boro\"}，输出区含「\udf21️ 临界慢冷 560°C → 510°C 0.002°C/min（0.1°C/…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "glass/thermal-bend",
    "inputs": {
      "thick": "42",
      "angle": "42",
      "radius": "42",
      "glass": "boro"
    },
    "expect": [
      "时间(min) 1.0 R/t 比 提示：弯曲半径 42mm 小于推荐最小值 105.0mm（2.5t），应力集中风险高，需专业模具与缓冷。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"thick\":\"42\",\"angle\":\"42\",\"radius\":\"42\",\"glass\":\"boro\"}，输出区含「时间(min) 1.0 R/t 比 提示：弯曲半径 42mm 小于推荐最小值 1…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "glass/snell-refraction",
    "inputs": {
      "n1": "42",
      "n2": "42",
      "angle": "42",
      "m1": "1.33",
      "m2": "1.33"
    },
    "expect": [
      "inθ₁ = 1.33 × 0.6691 = 0.8899"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n1\":\"42\",\"n2\":\"42\",\"angle\":\"42\",\"m1\":\"1.33\",\"m2\":\"1.33\"}，输出区含「inθ₁ = 1.33 × 0.6691 = 0.8899」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "glass/thickness-selection",
    "inputs": {
      "width": "42",
      "height": "42",
      "scene": "door"
    },
    "expect": [
      "输入尺寸(mm)", "0.00 面积(m²)", "0.04 最大跨度(m)", "玻璃门"
    ],
    "ref": "自动补强（B类零用例）：注入 42×42 玻璃门，只输出面积0.00m²、跨度0.04m与设计验算提示，不再输出最小厚度；默认态不含。"
  },
  {
    "slug": "glass/annealing-curve",
    "inputs": {"thick":"6","glass":"soda","coolTo":"600"},
    "clicks": ["calc();var h=String(document.getElementById('result').innerHTML);var ok=h.indexOf('冷却终温须在 0 与应变点 SP')>=0&&h.indexOf('总退火时间')<0&&h.indexOf('快速冷却')<0;document.getElementById('__tbProbe').textContent='COOLHI '+(ok?'OK':'BAD '+h);"],
    "expect": ["COOLHI OK"],
    "ref": "第1095批 I3：钠钙玻璃 SP=515，coolTo=600 旧版 fastRange=-85 被截断成 0 分钟仍生成「515→600」快冷阶段、总时长虚短；修复后 0<coolTo<SP 前置拦截，字段级错误且不出阶段卡。"
  },
  {
    "slug": "glass/annealing-curve",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/glass/annealing-curve.html','utf8');var ok=h.indexOf('!isFinite(coolTo)||coolTo<=0||coolTo>=g.SP')>=0&&h.indexOf('请输入有效厚度')>=0;document.getElementById('__tbProbe').textContent='COOLFIX '+(ok?'OK':'BAD');"],
    "expect": ["COOLFIX OK"],
    "ref": "第1095批 I3 源码形态：冷却终温须为有限值且严格落在 0 与当前品类应变点 SP 之间；旧版仅 isNaN 判定，无范围约束。"
  },
  {
    "slug": "glass/annealing-curve",
    "inputs": {},
    "clicks": ["document.getElementById('thick').value='0';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='GANINV '+((h.indexOf('请输入有效厚度')>=0&&h.indexOf('保温与冷却合计')<0)?'OK':'BAD');"],
    "expect": ["GANINV OK"],
    "ref": "桶1 卡25/26：厚度=0 非法态只出错误提示，不生成有效结果（无保温合计行），复制/导出守卫拦截。"
  },
  {
    "slug": "glass/annealing-curve",
    "inputs": {"thick":"12","glass":"boro","coolTo":"100"},
    "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/glass/annealing-curve.html','utf8');var ok=src.indexOf('slice(0, 2000)')<0&&src.indexOf('selectedIndex')>=0&&src.indexOf('exportCsv(')>=0;document.getElementById('__tbProbe').textContent='ANEXP '+(ok?'OK':'BAD');"],
    "expect": ["ANEXP OK"],
    "ref": "第296批：明细导出按当前快照逐项输出，结果不再截断 2000 字符；选择项取用户所见选项文本而非内部值 boro/soda。"
  },
  {
    "slug": "glass/thickness-selection",
    "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/glass/thickness-selection.html','utf8');var ok=src.indexOf('slice(0, 2000)')<0&&src.indexOf('selectedIndex')>=0&&src.indexOf('exportCsv(')>=0;document.getElementById('__tbProbe').textContent='THEXP '+(ok?'OK':'BAD');"],
    "expect": ["THEXP OK"],
    "ref": "第296批：厚度选择明细结果不截断，选择项导出可见文本。"
  },
  {
    "slug": "glass/cutting-score",
    "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/glass/cutting-score.html','utf8');var ok=src.indexOf('slice(0, 2000)')<0&&src.indexOf('selectedIndex')>=0&&src.indexOf('exportCsv(')>=0;document.getElementById('__tbProbe').textContent='CSEXP '+(ok?'OK':'BAD');"],
    "expect": ["CSEXP OK"],
    "ref": "第296批：切割评分明细结果不截断，选择项导出可见文本。"
  },
  {
    "slug": "glass/thermal-bend",
    "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/glass/thermal-bend.html','utf8');var ok=src.indexOf('slice(0, 2000)')<0&&src.indexOf('selectedIndex')>=0&&src.indexOf('exportCsv(')>=0;document.getElementById('__tbProbe').textContent='TBEXP '+(ok?'OK':'BAD');"],
    "expect": ["TBEXP OK"],
    "ref": "第296批：热弯明细结果不截断，选择项导出可见文本。"
  },
  {
    "slug": "glass/snell-refraction",
    "inputs": {"n1":"1.52","n2":"1.0003","angle":"45"},
    "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/glass/snell-refraction.html','utf8');var ok=src.indexOf('slice(0, 2000)')<0&&src.indexOf('selectedIndex')>=0&&src.indexOf('exportCsv(')>=0;document.getElementById('__tbProbe').textContent='SNEXP '+(ok?'OK':'BAD');"],
    "expect": ["SNEXP OK"],
    "ref": "第296批：折射明细按当前快照逐项输出，结果不截断；选择项取可见文本。"
  },
  {
    "slug": "glass/snell-refraction",
    "inputs": {},
    "clicks": ["document.getElementById('n1').value='0';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='GSNINV '+((h.indexOf('请输入有效参数')>=0&&h.indexOf('折射角 θ₂')<0&&h.indexOf('发生全反射')<0)?'OK':'BAD');"],
    "expect": ["GSNINV OK"],
    "ref": "桶1 卡25/26：n₁=0 非法态只出错误提示，不出折射/全反射结果，不复制「折射率计算结果」占位。"
  },
  {
    "slug": "glass/thickness-selection",
    "inputs": {},
    "clicks": ["document.getElementById('width').value='0';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='GTHINV '+((h.indexOf('请输入有效尺寸')>=0&&h.indexOf('面积(m²)')<0)?'OK':'BAD');"],
    "expect": ["GTHINV OK"],
    "ref": "桶1 卡25/26：宽度=0 非法态只出错误提示，不出面积/跨度结果，复制不回退占位文字。"
  },
  {
    "slug": "glass/cutting-score",
    "inputs": {},
    "clicks": ["document.getElementById('sheetW').value='0';calc();document.getElementById('__tbProbe').textContent='GCSINV '+( (__cut_valid===false)?'OK':'BAD '+__cut_valid);"],
    "expect": ["GCSINV OK"],
    "ref": "桶1 卡25：原片宽=0 非法态 __cut_valid=false，导出/复制拦截旧排版结果。"
  },
  {
    "slug": "glass/cutting-score",
    "inputs": { sheetW: "", sheetH: "2440", thick: "5", pieceW: "600", pieceH: "400", kerf: "3" },
    "clicks": ["__glEn=function(){return true;};calc();var t=document.getElementById('result').innerHTML;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/glass/cutting-score.html','utf8');var ok=t.indexOf('Enter valid parameters')>=0&&t.indexOf('请输入有效参数')<0&&h.indexOf('toolbox:langchange')>=0;document.getElementById('__tbProbe').textContent='GLEN '+((ok)?'OK':'BAD');"],
    "expect": ["GLEN OK"],
    "ref": "第313批：参数错误提示按当前语言生成；语言切换监听重新计算刷新状态。"
  },

  {
    "slug": "glass/thermal-bend",
    "inputs": {},
    "clicks": ["document.getElementById('thick').value='0';calc();document.getElementById('__tbProbe').textContent='GTBINV '+(window.__thermalValid===''?'OK':'BAD '+window.__thermalValid);"],
    "expect": ["GTBINV OK"],
    "ref": "桶1 卡25/26：厚度=0 非法态 __thermalValid 清空，不保留旧有效结果供复制/导出。"
  }  ,
  { slug:"glass/thickness-selection", inputs:{width:"1500",height:"1800",scene:"tabletop"},
    clicks:["var s=__tbFs.readFileSync(process.cwd()+'/tools/glass/thickness-selection.html','utf8');var ok=s.indexOf('输入尺寸(mm)')>=0&&s.indexOf(\"ToolBox.copyText(document.getElementById('result').textContent.trim()\")>=0;document.getElementById('__tbProbe').textContent='GTHININ '+(ok?'OK':'BAD');"],
    expect:["GTHININ OK"], ref:"厚度选用结果新增「输入尺寸(mm)」卡片，复制仍取完整 result 文本（含原始宽高与「需专业设计验算」限制）。" }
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

  console.log("==== glass calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();