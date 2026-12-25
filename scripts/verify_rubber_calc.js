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
{ slug:"rubber/cure-time", inputs:{refTemp:"0",refTime:"20",actEnergy:"90",targetTemp:"160"}, expect:["仅支持 20–250 °C","0 °C 等低温"], ref:"第864批：低温 0 °C 不属于本页常规硫化示例范围，必须明确拦截。" }
,{ slug:"rubber/abrasion-test", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rubber/abrasion-test.html','utf8');var ok=h.indexOf('方法对比及结果换算')<0&&h.indexOf('不提供跨方法换算')>=0;document.getElementById('__tbProbe').textContent='ABRINTRO '+(ok?'OK':'BAD');"], expect:["ABRINTRO OK"], ref:"第49批：工具简介不得再承诺“结果换算”，统一为只记录所选方法读数、不提供跨方法换算；旧文案与正文/FAQ 矛盾 ⇒ BAD。" }

,{ slug:"rubber/abrasion-test", inputs:{method:"akron",wearValue:"3.15"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='ABRCOPY '+((got.indexOf('Akron abrasion value 3.15 cm³/1.61km')>=0&&got.indexOf('does not make a pass/fail judgment')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,160));"], expect:["ABRCOPY OK"], ref:"英文态复制磨耗结果须按方法输出英文名称/单位与免责声明，不残留中文；三种方法同一分支模板覆盖。" }
,{ slug:"rubber/cure-time", inputs:{refTemp:"225",refTime:"20",actEnergy:"90",targetTemp:"160"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='CURECOPY '+((got.indexOf('Equivalent cure time:')>=0&&got.indexOf('Estimate only; does not determine undercure or overcure')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["CURECOPY OK"], ref:"英文态复制硫化结果须输出英文等效时间/范德霍夫近似与限制，不复制中文模板。" }
,{ slug:"rubber/tensile-strength", inputs:{maxForce:"750",width:"6",thickness:"2",origLen:"25",breakLen:"125"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='TENSCOPY '+((got.indexOf('Tensile strength: 62.50 MPa')>=0&&got.indexOf('elongation at break:')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["TENSCOPY OK"], ref:"英文态复制拉伸强度结果须输出英文强度/扯断伸长率/标距标签，不残留中文；数值同既有用例 62.50。" }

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
