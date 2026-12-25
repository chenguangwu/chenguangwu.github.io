#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
const path = require("path");
const P = (n) => path.join(__dirname, "..", "tools", "plastic", n);
function staticChecks() {
  const blow = fs.readFileSync(P("blow-molding.html"), "utf8");
  const extr = fs.readFileSync(P("extrusion-rate.html"), "utf8");
  const shrink = fs.readFileSync(P("shrinkage-calc.html"), "utf8");
  const inj = fs.readFileSync(P("injection-cycle.html"), "utf8");
  const mat = fs.readFileSync(P("material-select.html"), "utf8");
  return [
    { name: "吹塑明确圆截面面积比、侧壁面积比与均匀变形假设", ok: /axialStretch/.test(blow) && /圆截面面积比/.test(blow) && /BUR × 轴向拉伸比/.test(blow) && !/BUR² × 轴向拉伸比/.test(blow) && /均匀双向变形|均匀变形/.test(blow) },
    { name: "吹塑压力降级为静态应力换算且撤回推荐/选型结论", ok: /环向应力反算/.test(blow) && /不是热态型坯/.test(blow) && !/推荐吹胀压力：|理论最小吹胀压力|反推空压机/.test(blow) && !/再乘 1\.5 安全系数得推荐压力/.test(blow) },
    { name: "挤出复制复用有效结果快照", ok: /__extrValid/.test(extr) && /__extrText/.test(extr) && /if\(!__extrValid\)/.test(extr) },
    { name: "注塑复制复用统一校验状态", ok: /__injValid/.test(inj) && /if \(!__injValid\)/.test(inj) && inj.slice(inj.indexOf("function copyResult"), inj.indexOf("var phases")).indexOf("须为") < 0 },
    { name: "收缩率零收缩不显示无穷比例且复制复用状态", ok: /__shrinkRateValid/.test(shrink) && /__shrinkMoldValid/.test(shrink) && /无收缩（比例不适用）/.test(shrink) },
    { name: "选材搜索覆盖全部列并支持温度/强度/耐候筛选", ok: /row\.join\(" "|row\.join\(' '\)/.test(mat) && /minTemp/.test(mat) && /minStrength/.test(mat) && /climateFilter/.test(mat) && /参考范围/.test(mat) && /具体牌号/.test(mat) }
  ];
}
const CASES = [
{
  "slug": "plastic/blow-molding",
  "inputs": {"partDia":"83","parisonDia":"25","parisonWall":"4","bur":"3.2","yieldStr":"25","wallThk":"1.2","bottleDia":"80"},
  "expect": ["11.02"],
  "ref": "BUR²=(83/25)²≈11.02。"
},
{
  "slug": "plastic/extrusion-rate",
  "inputs": {"screwDia":"68","screwRpm":"80","density":"0.95","pitch":"65","channelDepth":"6","efficiency":"40"},
  "expect": ["75.96 cm³/rev", "6077 cm³/min", "138.6 kg/h"],
  "ref": "π/4×(68²−56²)×65/1000=75.96 cm³/rev；×80=6077 cm³/min；×0.95×0.40×3.6=138.6 kg/h。"
},
{
  "slug": "plastic/injection-cycle",
  "inputs": {"injectTime":"6","holdTime":"5","coolTime":"20","openTime":"3","ejectTime":"2","closeTime":"3","cavities":"4","hoursPerDay":"24","yieldRate":"95"},
  "expect": ["8862"],
  "ref": "周期 39 s，4 腔 24h、95% 良率日良品约 8862。"
},
{
  "slug": "plastic/shrinkage-calc",
  "inputs": {"moldSize":"103","partSize":"98.5","targetSize":"100","shrinkRate":"1.5"},
  "expect": ["4.5000"],
  "ref": "103−98.5=4.5 mm 收缩量。"
},
{
  "slug": "plastic/material-select",
  "inputs": {"filterSelect":"耐高温"},
  "expect": ["手机壳、镜片、头盔 透明 高强度 耐高温 PA66"],
  "ref": "按特性筛选后 PC 行紧邻 PA66 行，默认全表 PC 后为 POM ⇒ 该跨行串仅过滤态成立。"
},
{
  "slug": "plastic/blow-molding",
  "inputs": {"partDia":"","parisonDia":"25","parisonWall":"4","bur":"3.2","yieldStr":"25","wallThk":"1.2","bottleDia":"80"},
  "expect": ["制品直径与型坯直径均需大于 0"],
  "ref": "清空制品直径不得输出 0 与「偏小」。"
},
{
  "slug": "plastic/blow-molding",
  "inputs": {"partDia":"83","parisonDia":"25","parisonWall":"4","bur":"3.2","yieldStr":"","wallThk":"1.2","bottleDia":"80"},
  "expect": ["屈服强度、壁厚和直径均需大于 0"],
  "ref": "清空屈服强度不得输出 0 压强。"
},
{
  "slug": "plastic/injection-cycle",
  "inputs": {"injectTime":"6","holdTime":"5","coolTime":"20","openTime":"-3","ejectTime":"2","closeTime":"3","cavities":"4","hoursPerDay":"24","yieldRate":"95"},
  "expect": ["各工序时间与日运行小时须为非负数值"],
  "ref": "负工序时间不得参与周期。"
},
{
  "slug": "plastic/injection-cycle",
  "inputs": {"injectTime":"6","holdTime":"5","coolTime":"20","openTime":"3","ejectTime":"2","closeTime":"3","cavities":"4","hoursPerDay":"30","yieldRate":"95"},
  "expect": ["日运行小时须为非负数值"],
  "ref": "日运行 30 小时须拦截。"
},
{
  "slug": "plastic/shrinkage-calc",
  "inputs": {"moldSize":"100","partSize":"98.5","targetSize":"100","shrinkRate":"100"},
  "expect": ["收缩率须为 0–100%"],
  "ref": "100% 收缩率会除零。"
},
  {"slug":"plastic/shrinkage-calc","clicks":["document.documentElement.lang='en-US';document.getElementById('moldSize').value='100';document.getElementById('partSize').value='0';calcRate();var r1=String(document.getElementById('rateResult').innerHTML);document.getElementById('partSize').value='98.5';document.getElementById('targetSize').value='100';document.getElementById('shrinkRate').value='100';calcMold();var r2=String(document.getElementById('moldResult').innerHTML);document.getElementById('shrinkRate').value='2';calcMold();var r3=String(document.getElementById('moldResult').innerHTML);var ok=r1.indexOf('must both be greater than 0')>=0&&r2.indexOf('Shrinkage rate must be a number')>=0&&r3.indexOf('Mold design size:')>=0&&/[一-龥]/.test(r3)===false;document.documentElement.lang='zh-CN';document.getElementById('moldSize').value='100';document.getElementById('partSize').value='0';calcRate();var r4=String(document.getElementById('rateResult').innerHTML);document.getElementById('shrinkRate').value='100';calcMold();var r5=String(document.getElementById('moldResult').innerHTML);var ok2=r4.indexOf('模具尺寸与制品尺寸均需大于 0')>=0&&r5.indexOf('收缩率须为 0–100%')>=0;document.getElementById('__tbProbe').textContent='PLASEN '+((ok&&ok2)?'OK':'BAD '+JSON.stringify([r1,r2,r3,r4,r5]));"],"expect":["PLASEN OK"],"ref":"复核失败：双模式校验错误与动态结果/复制报告按当前语言中英切换，无中文残留；零/越界边界语义保持。"},
  {"slug":"plastic/shrinkage-calc","clicks":["var cap=null;if(!ToolBox.copyText) ToolBox.copyText=function(){};ToolBox.copyText=function(t){cap=t;};var oq=document.querySelector;document.querySelector=function(sel){if(String(sel).indexOf('tab-content')>=0) return {id:'tab-rate'};return oq?oq(sel):{};};document.documentElement.lang='en-US';document.getElementById('moldSize').value='100';document.getElementById('partSize').value='98.5';calcRate();copyResult();var ok=!!cap&&cap.indexOf('Shrinkage: 1.500%')>=0&&/[一-龥]/.test(cap)===false;document.documentElement.lang='zh-CN';calcRate();copyResult();var ok2=!!cap&&cap.indexOf('收缩率: 1.500%')>=0;document.getElementById('partSize').value='0';calcRate();cap='untouched';copyResult();var ok3=cap==='untouched';document.getElementById('__tbProbe').textContent='PLASCOPY '+((ok&&ok2&&ok3)?'OK':'BAD '+JSON.stringify([cap,ok,ok2,ok3]));"],"expect":["PLASCOPY OK"],"ref":"复核失败：复制报告按当前语言与当前模式输出，中英切换即生效，且无效输入状态门控拒绝复制旧报告。"},
  {"slug":"plastic/material-select","inputs":{"filterSelect":"耐高温"},"clicks":["var cap=null;ToolBox.downloadText=function(n,c,m){cap={n:n,c:c,m:m};};document.getElementById('searchInput').value='';filterData();__material_selectExport();var ok=!!cap&&cap.n==='material-select.csv'&&cap.c.indexOf('材料,密度')===0&&cap.c.indexOf('时间,')<0&&cap.c.split('\\r\\n').length>=2;cap=null;document.getElementById('searchInput').value='不存在xyz';filterData();__material_selectExport();var ok2=cap===null;document.getElementById('__tbProbe').textContent='PLASMATE '+((ok&&ok2)?'OK':'BAD '+JSON.stringify([cap,ok,ok2]));"],"expect":["PLASMATE OK"],"ref":"复核失败：导出明细 CSV 改为导出当前筛选后的材料完整行（含中文表头），不再导出历史表；空筛选拒绝导出。"}
,{ slug:"plastic/injection-cycle", inputs:{injectTime:"6",holdTime:"5",coolTime:"20",openTime:"3",ejectTime:"2",closeTime:"3",cavities:"4",hoursPerDay:"24",yieldRate:"95"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='INJCOPY '+((got.indexOf('Injection cycle: 39.0s')>=0&&got.indexOf('Daily output: 8862 pcs')>=0&&got.indexOf('Good parts: 8418 pcs')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["INJCOPY OK"], ref:"英文态复制注塑周期须输出英文周期/日产/良品标签与 pcs 单位，不复制中文模板；数值由既有 39s/4腔/95% 用例复算。" },
{
"slug":"plastic/blow-molding",
"inputs":{"partDia":"83","parisonDia":"25","parisonWall":"4","bur":"3.2","yieldStr":"25","wallThk":"1.2","bottleDia":"80"},
"clicks":["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}document.querySelector=function(){return {id:'tab-ratio'};};calcRatio();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='BLOWCOPY '+((got.indexOf('Blow-up ratio: 3.32 (part 83mm, parison 25mm)')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,200));"],
"expect":["BLOWCOPY OK"],
"ref":"英文态复制吹塑比结果须输出英文标签/制品与型坯直径（mm），不复制中文模板；数值沿用既有 83/25 吹胀比 3.32 用例。"
},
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

  const stat = staticChecks();
  const staticFails = stat.filter((x) => !x.ok);
  for (const x of staticFails) console.log("❌ [static] " + x.name);
  console.log("==== plastic calc " + pass + "/" + cases.length + " ====");
  if (staticFails.length) console.log("❌ static " + (stat.length - staticFails.length) + "/" + stat.length + " 未通过");
  if (fails.length || staticFails.length) process.exit(1);
}
if (require.main === module) main();
