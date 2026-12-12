#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "rubber/abrasion-test",
  "inputs": {
    "wearValue": "3.15"
  },
  "expect": [ "阿克隆磨耗值 3.15" ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/abrasion-test",
  "inputs": { "method": "din", "wearValue": "20" },
  "expect": [ "DIN磨耗值 20" ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/abrasion-test",
  "inputs": { "wearValue": "-1" },
  "expect": [ "磨耗值须为非负数值" ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/cure-time",
  "inputs": {
    "refTemp": "225",
    "refTime": "20",
    "actEnergy": "90",
    "targetTemp": "160"
  },
  "expect": [
    "1810.2"
  ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/cure-time",
  "inputs": { "refTime": "0" },
  "expect": [ "基准硫化时间」须为大于 0 的数值" ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/hardness-calc",
  "inputs": {
    "hardValue": "75",
    "shoreA": "50"
  },
  "expect": [ "76 硬度区间：" ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/hardness-calc",
  "inputs": { "hardValue": "100" },
  "expect": [ "IRHD： 不可换算" ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/hardness-calc",
  "inputs": { "hardType": "D", "hardValue": "60" },
  "expect": [ "Shore D>50 反解超出" ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/mixing-ratio",
  "inputs": {
    "totalWeight": "150"
  },
  "expect": [
    "104.895"
  ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/tensile-strength",
  "inputs": {
    "maxForce": "750",
    "width": "6",
    "thickness": "2",
    "origLen": "25",
    "breakLen": "125"
  },
  "expect": [
    "62.50"
  ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/tensile-strength",
  "inputs": { "maxForce": "-10" },
  "expect": [ "最大拉伸力不能为负" ],
  "ref": "auto-restore"
},
{
  "slug": "rubber/tensile-strength",
  "inputs": { "breakLen": "20" },
  "expect": [ "断裂时标距不能小于原始标距" ],
  "ref": "auto-restore"
},
{
  slug: "rubber/hardness-calc",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/rubber/hardness-calc.html','utf8');var ok=h.indexOf('__hardLastConvert={type:type,val:val,r:r}')>=0&&h.indexOf('function __hardConvertCopyText(en)')>=0&&h.indexOf('__hardNoteText(n,en)')>=0&&h.indexOf('__hardLastConvertText=__he')<0;document.getElementById('__tbProbe').textContent='HARDCOPY '+(ok?'OK':'BAD');"],
  expect: ["HARDCOPY OK"],
  ref: "第113批·橡胶硬度复制文本：换算结果保存结构化 {type,val,r}，复制时按当前语言生成字段与限制说明；不再固化计算时语言的 `__hardLastConvertText`。源码守卫断言；Puppeteer A=10/D=80 中英文本无中文残留。"
},
{ slug:"rubber/cure-time", inputs:{refTemp:"150",refTime:"20",actEnergy:"100000",targetTemp:"150"}, expect:["超出模型有效范围"], ref:"第511批：主结果有效时参考温度表逐行检查指数溢出，120°C 行须明确标“超出模型有效范围”，不得输出破折号。" },
{ slug:"rubber/cure-time", inputs:{refTemp:"1e20",refTime:"20",actEnergy:"90",targetTemp:"1e20"}, clicks:["var rows=document.querySelectorAll('#refTable tbody tr').length;document.getElementById('__tbProbe').textContent='CURE13 '+(rows>=1&&rows<=13?'OK':'BAD '+rows);"], expect:["CURE13 OK"], ref:"第511批：参考温度循环改为固定 13 次构造，避免 1e20 时 i+=5 不推进导致页面卡死。" },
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

  console.log("==== rubber calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
