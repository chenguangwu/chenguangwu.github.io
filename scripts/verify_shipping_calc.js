#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "shipping/calc-76",
  "inputs": {
    "v0": "270",
    "v1": "28",
    "v2": "9.5",
    "v3": "9.7",
    "v4": "9.9",
    "v5": "0.72",
    "v6": "1.025",
    "v7": "",
    "v8": "12000"
  },
  "expect": [
    "153.36"
  ],
  "ref": "auto-restore"
},
{
  "slug": "shipping/convert-speed-1",
  "inputs": {
    "val": "1",
    "from": "0.539956803456",
    "to": "1"
  },
  "expect": [ "= 0.539956803456 节 (kn)" ],
  "ref": "2026-11-04 换算系数修正（1 km/h = 0.5399568 kn）：1 千米/时 → 0.539956803456 节。默认 1 节 → 1.852 km/h，不含该串。"
},
{
  "slug": "shipping/convert-time-speed",
  "inputs": {
    "v": "15",
    "t": "8"
  },
  "expect": [
    "航程 = 120.00 海里 (≈ 222.24 km)"
  ],
  "ref": "去默认化：航程 = v×t = 15×8 = 120.00 海里，km = 120×1.852 = 222.24。默认态 v=10/t=5 ⇒ 50.00 海里/92.60 km 不命中。"
},
{
  "slug": "shipping/convert-time-speed",
  "inputs": {
    "v": "20",
    "t": "3"
  },
  "expect": [
    "航程 = 60.00 海里 (≈ 111.12 km)"
  ],
  "ref": "去默认化：航程 = 20×3 = 60.00 海里，km = 60×1.852 = 111.12。默认态不命中。"
},
{
  "slug": "shipping/estimate-length",
  "inputs": {
    "v0": "23",
    "v1": "18",
    "v2": "1.5",
    "v3": "5000",
    "v5": "4"
  },
  "expect": [
    "121.5"
  ],
  "ref": "auto-restore"
},
{
  "slug": "shipping/tide",
  "clicks": ["for(var i=0;i<4;i++){var d=[['03:20','1.2','high'],['09:40','0.4','low'],['15:50','1.5','high'],['22:10','0.3','low']][i];document.getElementById('rt'+i).value=d[0];document.getElementById('rh'+i).value=d[1];document.getElementById('rtype'+i).value=d[2];}document.getElementById('hTimeOff').value='45';document.getElementById('lTimeOff').value='20';document.getElementById('hRatio').value='1.1';document.getElementById('lRatio').value='0.9';calc();"],
  "expect": ["1.38"],
  "ref": "默认参考站 4 次潮汐：高潮 1.2/1.5 倍 1.1 → 1.32/1.65，低潮 0.4/0.3 倍 0.9 → 0.36/0.27，潮差 1.65−0.27=1.38；旧用例用未存在的 rt0 等 id 只回显 45。"
},
{
  "slug": "shipping/convert-time-speed",
  "inputs": {
    "v": "",
    "t": ""
  },
  "expect": [
    "请填写所选模式需要的两项数据后再计算"
  ],
  "ref": "空态守卫：航速与时间留空 ⇒ 提示，不再按 0 兜底输出航程 0.00 海里。默认态 v=10/t=5 输出 50.00 海里，不含该提示 ⇒ 可判别。"
},
{
  "slug": "shipping/convert-time-speed",
  "inputs": { "mode": "time", "d": "120", "v": "15" },
  "expect": ["航行时间 = 8.00 小时"],
  "ref": "已知航程 120 海里、航速 15 节 → 8.00 h；旧实现只能求航程。"
},
{
  "slug": "shipping/convert-time-speed",
  "inputs": { "mode": "speed", "d": "120", "t": "8" },
  "expect": ["平均航速 = 15.00 节"],
  "ref": "已知航程 120 海里、时间 8 h → 15.00 节；覆盖第三种求解模式。"
},
{
  "slug": "shipping/convert-time-speed",
  "inputs": { "v": "-2", "t": "5" },
  "expect": ["航速须大于 0"],
  "ref": "负航速应拒绝；旧实现 10 节/负 2 小时会显示负航程。"
},
{
  "slug": "shipping/calc-76",
  "inputs": { "v5": "1.2" },
  "expect": ["方形系数 Cb 必须在 0（不含）到 1（含）之间"],
  "ref": "Cb=1.2 越界不得静默截成 1；旧实现 Math.min 后继续算。"
},
{
  "slug": "shipping/calc-76",
  "inputs": { "v7": "1.3" },
  "expect": ["水线面系数 Cw 必须在 0（不含）到 1（含）之间"],
  "ref": "Cw=1.3 越界不得原样参与排水量/TPC 计算。"
},
{
  "slug": "shipping/convert-speed-1",
  "inputs": { "stw": "12", "cur": "3", "curDir": "0" },
  "expect": ["15.00", "对地航速 SOG"],
  "ref": "顺流：12+3=15.00 节，偏移角 0°；旧页面没有流速矢量输入。"
},
{
  "slug": "shipping/convert-speed-1",
  "inputs": { "stw": "10", "cur": "2", "curDir": "180" },
  "expect": ["8.00", "对地航速 SOG"],
  "ref": "顶流：10−2=8.00 节。"
},
{
  "slug": "shipping/convert-speed-1",
  "inputs": { "stw": "10", "cur": "2", "curDir": "90" },
  "expect": ["10.20", "11.3"],
  "ref": "横流：SOG=√(10²+2²)=10.198→10.20，偏移角 atan(2/10)=11.3°。"
},
{
  "slug": "shipping/tide",
  "clicks": ["for(var i=0;i<4;i++){var d=[['03:20','1.2','high'],['09:40','0.4','low'],['15:50','1.5','high'],['22:10','0.3','low']][i];document.getElementById('rt'+i).value=d[0];document.getElementById('rh'+i).value=d[1];document.getElementById('rtype'+i).value=d[2];}document.getElementById('hRatio').value='';calc();"],
  "expect": ["高潮/低潮潮高比必须填写大于 0"],
  "ref": "潮高比留空应停止输出；旧实现空值按 0 继续，潮差无效。"
},
{
  "slug": "shipping/tide",
  "clicks": ["for(var i=0;i<4;i++){var d=[['03:20','1.2','high'],['09:40','0.4','low'],['15:50','1.5','high'],['22:10','0.3','low']][i];document.getElementById('rt'+i).value=d[0];document.getElementById('rh'+i).value=d[1];document.getElementById('rtype'+i).value=d[2];}for(var i=0;i<4;i++){document.getElementById('rtype'+i).value='high';}calc();"],
  "expect": ["必须同时包含高潮与低潮"],
  "ref": "四次事件全为高潮时缺低潮组，旧实现潮差出现无穷值。"
}
,
{ "slug":"shipping/calc-76", "inputs":{"v8":"50000"}, "clicks":["calc()"], "expect":["空船重量大于当前排水量"], "ref":"第1122批：空船重量超过当前排水量时不得输出非负载荷或 DWT" },
{ "slug":"shipping/tide", "clicks":["for(var i=0;i<4;i++){var d=[['03:20','1.2','high'],['09:40','0.4','low'],['15:50','1.5','high'],['22:10','0.3','low']][i];document.getElementById('rt'+i).value=d[0];document.getElementById('rh'+i).value=d[1];document.getElementById('rtype'+i).value=d[2];}document.getElementById('hTimeOff').value='';calc()"], "expect":["留空不会被当作 0"], "ref":"第1122批：时间差留空不得静默按 0，须提示填写" },
{ "slug":"shipping/estimate-length", "inputs":{"v0":"0"}, "clicks":["calc()"], "expect":["水深与船舶吨位须大于 0"], "ref":"第1122批：水深 0 不得再给推荐 scope 或满足提示" },
{ "slug":"shipping/convert-time-speed", "inputs":{"mode":"speed","d":"0","t":"2"}, "clicks":["calc()"], "expect":["不适用"], "ref":"第1122批：零航程平均航速 0 节，每海里耗时应为不适用而非 Infinity" }
,{ "slug":"shipping/calc-76", "inputs":{}, "clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/shipping/calc-76.html','utf8');var ok=h.indexOf('(Tf+Ta)÷2−Tm')>=0&&h.indexOf('min(1,max(0,Cb))')<0&&h.indexOf('Tm-(Tf+Ta)÷2')<0&&h.indexOf('只有留空才会')>=0;document.getElementById('__tbProbe').textContent='S76FORM '+(ok?'OK':'BAD');"], "expect":["S76FORM OK"], "ref":"公式摘要必须与程序同号：中部变形=(Tf+Ta)/2−Tm（正=中拱），并明确 Cb 越界报错而非 min(1,max(0,Cb)) 截断；Cw 只有留空才估算。" },
{ "slug":"shipping/calc-76", "inputs":{"v7":"0"}, "clicks":["calc();document.getElementById('__tbProbe').textContent='S76CW0 '+document.getElementById('res').innerHTML;"], "expect":["S76CW0","水线面系数 Cw 必须在 0（不含）到 1（含）之间","填 0 或负数视为输入错误"], "ref":"Cw=0 是非法录入，不得悄悄走 (2Cb+1)/3 自动估算；旧实现 Cw<=0 仍正常出结论。" },
{ "slug":"shipping/calc-76", "inputs":{"v7":"-0.2"}, "clicks":["calc();document.getElementById('__tbProbe').textContent='S76CWN '+document.getElementById('res').innerHTML;"], "expect":["S76CWN","水线面系数 Cw 必须在 0（不含）到 1（含）之间"], "ref":"Cw 负数必须拦截，不得按自动估算处理。" },
{ "slug":"shipping/calc-76", "inputs":{"v7":"1"}, "clicks":["calc();"], "expect":["1.000","36,079"], "ref":"Cw=1 为合法上限，应原样参与计算（表格显示 1.000，排水量仍为当前吃水对应的 36,079t）。" },
{ "slug":"shipping/calc-76", "inputs":{"v8":"-100"}, "clicks":["calc();document.getElementById('__tbProbe').textContent='S76L '+document.getElementById('res').innerHTML;"], "expect":["S76L","空船重量不能为负数"], "ref":"空船重量 -100 不得参与 disp−light 计算，须报错并停止输出载荷。" },
{ "slug":"shipping/convert-speed-1", "inputs":{"val":"10","from":"1","to":"0.539956803456"}, "clicks":["calc();document.getElementById('__tbProbe').textContent='RSPD '+document.getElementById('res').innerText;"], "expect":["RSPD","反向换算：18.52 千米/时 (km/h) → 10 节 (kn)"], "ref":"正向 10 节≈18.5185 km/h；反向必须从未舍入的正向结果还原 10 节，旧实现拿原输入 10 算成 5.40。" },
{ "slug":"shipping/convert-speed-1", "inputs":{"stw":"10","cur":"10","curDir":"180"}, "clicks":["calcVector();document.getElementById('__tbProbe').textContent='VZERO '+document.getElementById('vecRes').innerText;"], "expect":["VZERO","航迹偏移角（无定义）","仅保留速度大小"], "ref":"对水10节与顶流10节完全抵消，合速度为零；不得再 atan2 输出看似精确的航迹角，只保留速度大小。" },
{ "slug":"shipping/convert-speed-1", "inputs":{"stw":"10","cur":"9.5","curDir":"180"}, "clicks":["calcVector();document.getElementById('__tbProbe').textContent='VNEAR '+document.getElementById('vecRes').innerText;"], "expect":["VNEAR","0.50","航迹偏移角（°）"], "ref":"接近抵消但仍有0.5节余速时，航迹角有定义（0°），不能被零速守卫误判为无定义。" },
{ "slug":"shipping/convert-time-speed", "inputs":{"v":"","t":""}, "clicks":["calc();var bad=__convert_time_speed_ok;document.getElementById('v').value='15';document.getElementById('t').value='8';calc();var good=__convert_time_speed_ok;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/shipping/convert-time-speed.html','utf8');var guard=h.indexOf('if (!__convert_time_speed_ok) return;')>=0;document.getElementById('__tbProbe').textContent='HOK '+((!bad&&good&&guard)?'OK':'BAD '+bad+','+good+','+guard);"], "expect":["HOK OK"], "ref":"缺项 calc 后成功标志为 false，补齐有效输入后为 true；历史扩展层必须先检查该标志，旧实现把“请填写…”提示当结果记录。" },
{ "slug":"shipping/convert-speed-1", "clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/shipping/convert-speed-1.html','utf8');var m=h.indexOf(\"TBKit.history.mount('#convert_speed_1Hist'\");var seg=h.slice(m,h.indexOf('__convert_speed_1_skip=false;',m));var ci=seg.indexOf('calc();');var vi=seg.indexOf('calcVector();');document.getElementById('__tbProbe').textContent='SPDREPLAY '+((ci>=0&&vi>ci)?'OK':'BAD '+ci+','+vi);"], "expect":["SPDREPLAY OK"], "ref":"第十七波卡1：历史回放恢复对水/流速/流向后必须同时重算标量与矢量结果；旧回放只调 calc()，vecRes 停留在改输入前的 22.00 节，应为 12.00 节。" },
{ "slug":"shipping/tide", "clicks":["for(var i=0;i<4;i++){var d=[['03:20','1.2','high'],['09:40','0.4','low'],['15:50','1.5','high'],['22:10','0.3','low']][i];document.getElementById('rt'+i).value=d[0];document.getElementById('rh'+i).value=d[1];document.getElementById('rtype'+i).value=d[2];}document.getElementById('hTimeOff').value='30';document.getElementById('lTimeOff').value='20';document.getElementById('hRatio').value='1.1';document.getElementById('lRatio').value='0.9';calc();var good0=__tide_ok;document.getElementById('rh0').value='';calc();var bad=__tide_ok;document.getElementById('rh0').value='1.2';calc();var good=__tide_ok;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/shipping/tide.html','utf8');var g=h.indexOf('if (!__tide_ok) return;');var r=h.indexOf('TBKit.history.record(rec)');document.getElementById('__tbProbe').textContent='TIDEHIST '+((good0&&!bad&&good&&g>=0&&r>g)?'OK':'BAD '+good0+','+bad+','+good+','+g+','+r);"], "expect":["TIDEHIST OK"], "ref":"第十七波卡2：参考潮高留空时 calc 置 __tide_ok=false，extras 必须在 record 之前提前 return，错误快照不得进入 TBKit 历史/CSV；先填齐四次有效潮汐，清空 rh0 再恢复有效值，标志 true→false→true。" },
{ "slug":"shipping/convert-time-speed", "inputs":{"v":"","t":""}, "clicks":["var __c=[];var __o=ToolBox.copyText.bind(ToolBox);ToolBox.copyText=function(t){__c.push(String(t));};calc();var bad=__convert_time_speed_ok;copyRes();document.getElementById('v').value='15';document.getElementById('t').value='8';calc();var good=__convert_time_speed_ok;ToolBox.copyText=__o;document.getElementById('__tbProbe').textContent='TSCOPY '+((!bad&&good&&__c.length===0)?'OK':'BAD '+bad+','+good+','+JSON.stringify(__c));"], "expect":["TSCOPY OK"], "ref":"第十七波卡3：错误态（缺值/越界）点复制不得调用 copyText 把提示文本写入剪贴板；补齐 15 节×8 小时有效后标志为 true，复制恢复。注入非默认空值，非默认有效态 15/8。" },
{ "slug":"shipping/convert-time-speed", "clicks":["document.documentElement.lang='en-US';document.getElementById('v').value='-2';document.getElementById('t').value='5';calc();var h=document.getElementById('res').innerText;var han=/[\u4e00-\u9fff]/.test(h);document.getElementById('__tbProbe').textContent='TSEN '+(han?'BAD:'+h:'OK');"], "expect":["TSEN OK"], "ref":"第十七波卡3：英文态负航速必须整句英文，旧实现为 “Invalid range: 航速须大于 0…” 中英混杂；探针置 en-US 后扫描结果区是否残留汉字。" },
{ "slug":"shipping/estimate-length", "inputs":{"v0":"0"}, "clicks":["var __c=[];var __o=ToolBox.copyText.bind(ToolBox);ToolBox.copyText=function(t){__c.push(String(t));};calc();var bad=__estimate_length_ok;copyRes();document.getElementById('v0').value='15';calc();var good=__estimate_length_ok;ToolBox.copyText=__o;document.getElementById('__tbProbe').textContent='ANCHCOPY '+((!bad&&good&&__c.length===0)?'OK':'BAD '+bad+','+good+','+JSON.stringify(__c));"], "expect":["ANCHCOPY OK"], "ref":"第十七波卡4：水深 0（非法录入）时 calc 置 __estimate_length_ok=false，复制入口拦截、不把错误提示写入剪贴板；恢复水深 15m 后标志为 true，复制恢复。" },
{ "slug":"shipping/estimate-length", "clicks":["document.documentElement.lang='en-US';document.getElementById('v0').value='0';calc();var h=document.getElementById('res').innerText;var han=/[\u4e00-\u9fff]/.test(h);document.getElementById('__tbProbe').textContent='ANCHEN '+(han?'BAD:'+h:'OK');"], "expect":["ANCHEN OK"], "ref":"第十七波卡4：英文态水深/吨位非法提示必须整句英文，不得残留“水深与船舶吨位须大于 0”等中文。" }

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

  console.log("==== shipping calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
