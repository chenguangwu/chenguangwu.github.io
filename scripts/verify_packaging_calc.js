#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "packaging/calc-66",
  "inputs": {
    "v0": "600",
    "v1": "300",
    "v2": "250",
    "v4": "2.5",
    "v5": "3",
    "v6": "12"
  },
  "expect": [
    "1.800"
  ],
  "ref": "auto-restore"
},
{
  "slug": "packaging/shousuomo-shousuolv-refeng-canshu",
  "inputs": {
    "v0": "400",
    "v1": "240"
  },
  "expect": [
    "40.00%",
    "60.00%",
    "424.00"
  ],
  "ref": "v0=400,v1=240 → 热收缩率=(400-240)/400×100=40.00%、收缩后占比 240/400=60.00%、建议下料膜宽 400×1.06=424.00 mm（默认 300/150 → 50.00%/50.00%/318.00；swap -100.00%/200.00%/159.00，均不重合；收缩量为可正负差值，不作 expect）"
},
{
  "slug": "packaging/strength-11",
  "inputs": {
    "v0": "7",
    "v1": "3"
  },
  "expect": [
    "2251",
    "2.251",
    "321.5"
  ],
  "ref": "v0=7,v1=3 → BCT=5.87×7×√(3×1000)=2251 N（McKee 近似，箱周长 1000 mm）、2.251 kN、系数 5.87×√3000=321.5（默认 6/2.5 → 1761/1.761/293.5；swap 1137/1.137/454.7，均不重合）"
},
{
  "slug": "packaging/strength-12",
  "inputs": {
    "v0": "30",
    "v1": "48",
    "v2": "10",
    "v3": "180",
    "v4": "300",
    "v5": "GB/T 2792",
    "v6": "BOPP/瓦楞纸板"
  },
  "expect": [
    "15.625",
    "625.0",
    "56.25%"
  ],
  "ref": "v0=30,v1=48 → 剥离强度=30×25/48=15.625 N/25mm、30×1000/48=625.0 N/m、相对 10 N/25mm 基准 (15.625-10)/10×100=56.25%（默认 24/45 → 13.333/533.3/33.33%；swap 46.875/1875.0/368.75%，均不重合）"
},
  {
    "slug": "packaging/calc-66",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='0';calc();document.getElementById('__tbProbe').textContent='C66L0 '+((document.getElementById('res').innerHTML.indexOf('「纸箱长 L（mm）」必须大于 0')>=0&&document.getElementById('res').innerHTML.indexOf('方案可行')<0)?'OK':'BAD');"],
    "expect": ["C66L0 OK"],
    "ref": "纸箱长为 0 必须停止计算并点名长度字段，不能输出方案可行。"
  },
  {
    "slug": "packaging/calc-66",
    "inputs": {},
    "clicks": ["document.getElementById('v5').value='0';calc();document.getElementById('__tbProbe').textContent='C66K0 '+((document.getElementById('res').innerHTML.indexOf('安全系数 K 需 ≥1')>=0&&document.getElementById('res').innerHTML.indexOf('方案可行')<0)?'OK':'BAD');"],
    "expect": ["C66K0 OK"],
    "ref": "安全系数 K=0 低于输入框下限，必须点名 K、不得输出安全结论。"
  },
  {
    "slug": "packaging/calc-66",
    "inputs": {},
    "clicks": ["document.getElementById('v5').value='0.1';calc();document.getElementById('__tbProbe').textContent='C66K01 '+((document.getElementById('res').innerHTML.indexOf('安全系数 K 需 ≥1')>=0&&document.getElementById('res').innerHTML.indexOf('方案可行')<0)?'OK':'BAD');"],
    "expect": ["C66K01 OK"],
    "ref": "安全系数 0.1 虽 >0 但低于界面 min=1，旧实现仍判安全；现必须拒绝安全结论。"
  },
  {
    "slug": "packaging/calc-66",
    "inputs": {},
    "clicks": ["document.getElementById('v6').value='0';calc();document.getElementById('__tbProbe').textContent='C66W0 '+((document.getElementById('res').innerHTML.indexOf('「单箱毛重（kg）」必须大于 0')>=0)?'OK':'BAD');"],
    "expect": ["C66W0 OK"],
    "ref": "单箱毛重 0 会使最大堆码层数除以零，必须点名毛重并停止。"
  },
  {
    "slug": "packaging/calc-66",
    "inputs": {},
    "clicks": ["document.getElementById('v4').value='0.1';calc();document.getElementById('__tbProbe').textContent='C66SHORT '+((document.getElementById('res').innerHTML.indexOf('目标高度无法容纳一层')>=0&&document.getElementById('res').innerHTML.indexOf('不能视为目标堆码方案可行')>=0&&document.getElementById('res').innerHTML.indexOf('期望堆码层数')>=0)?'OK':'BAD');"],
    "expect": ["C66SHORT OK"],
    "ref": "期望高度 0.1 m < 单箱高 0.25 m：强制按 1 层并明确目标高度不足，不能显示方案可行。"
  },
  {
    "slug": "packaging/shousuomo-shousuolv-refeng-canshu",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='0';calc();document.getElementById('__tbProbe').textContent='SHR0 '+((document.getElementById('res').innerHTML.indexOf('「产品原始尺寸」必须大于 0')>=0)?'OK':'BAD');"],
    "expect": ["SHR0 OK"],
    "ref": "原始尺寸=0 时收缩率除零，必须拒绝并说明原因。"
  },
  {
    "slug": "packaging/shousuomo-shousuolv-refeng-canshu",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='400';document.getElementById('v1').value='440';calc();document.getElementById('__tbProbe').textContent='SHREXP '+((document.getElementById('res').innerHTML.indexOf('膨胀率')>=0&&document.getElementById('res').innerHTML.indexOf('-10.00%')>=0&&document.getElementById('res').innerHTML.indexOf('尺寸增大（膨胀）')>=0)?'OK':'BAD');"],
    "expect": ["SHREXP OK"],
    "ref": "400→440 尺寸增大：收缩率 -10.00%，同时给出膨胀率 10.00%，明确按膨胀理解。"
  },
  {
    "slug": "packaging/shousuomo-shousuolv-refeng-canshu",
    "inputs": { "v0": "400", "v1": "240", "v3": "10", "v4": "20", "v5": "150", "v6": "1" },
    "clicks": ["calc();document.getElementById('__tbProbe').textContent='SHRW '+document.getElementById('res').innerHTML;"],
    "expect": ["460.00", "284.00", "温度 150 °C", "时间 1 s"],
    "ref": "可调余量 10%、封口搭接 20：下料=400×1.1+20=460.00；包覆=240×1.1+20=284.00；热封 150°C/1s 仅记录。"
  },
  {
    "slug": "packaging/strength-12",
    "inputs": {},
    "clicks": ["document.getElementById('v1').value='0';calc();document.getElementById('__tbProbe').textContent='STW0 '+((document.getElementById('res').innerHTML.indexOf('「胶带宽度」必须大于 0')>=0)?'OK':'BAD');"],
    "expect": ["STW0 OK"],
    "ref": "胶带宽度=0 会除零，必须拒绝并点名宽度。"
  },
  {
    "slug": "packaging/strength-12",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='-1';calc();document.getElementById('__tbProbe').textContent='STFN '+((document.getElementById('res').innerHTML.indexOf('「实测剥离力」必须为非负数')>=0)?'OK':'BAD');"],
    "expect": ["STFN OK"],
    "ref": "剥离力 -1 必须拒绝；0 是合法值不应被当未填。"
  },
  {
    "slug": "packaging/strength-12",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='24';document.getElementById('v1').value='25';calc();document.getElementById('__tbProbe').textContent='ST25 '+((document.getElementById('res').innerHTML.indexOf('24.000')>=0&&document.getElementById('res').innerHTML.indexOf('960.0')>=0&&document.getElementById('res').innerHTML.indexOf('9.60')>=0)?'OK':'BAD');"],
    "expect": ["ST25 OK"],
    "ref": "24 N / 25 mm：N/25mm=24.000、N/m=960.0、N/cm=9.60。"
  },
  {
    "slug": "packaging/strength-12",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='30';document.getElementById('v1').value='48';document.getElementById('v2').value='10';document.getElementById('v5').value='GB/T 2792';document.getElementById('v6').value='BOPP/瓦楞纸板';calc();document.getElementById('__tbProbe').textContent='STB '+((document.getElementById('res').innerHTML.indexOf('56.25%')>=0&&document.getElementById('res').innerHTML.indexOf('GB/T 2792')>=0&&document.getElementById('res').innerHTML.indexOf('仅记录')<0&&document.getElementById('res').innerHTML.indexOf('不判定合格与否')>=0)?'OK':'BAD');"],
    "expect": ["STB OK"],
    "ref": "用户基准 10、同条件记录：15.625 相对基准偏差 56.25%，显示标准/基材，不判合格。"
  },
  {
    "slug": "packaging/strength-12",
    "inputs": {},
    "clicks": ["var fs=globalThis.__tbFs;var s=fs.readFileSync(process.cwd()+'/tools/packaging/strength-12.html','utf8');var ok=s.indexOf(\"['v2','v3','v4','v5','v6'].forEach\")>=0&&s.indexOf('旧记录缺少测试条件快照')>=0;document.getElementById('__tbProbe').textContent='STHIST '+(ok?'OK':'BAD');"],
    "expect": ["STHIST OK"],
    "ref": "旧格式记录无 f 快照：回放仅恢复 v0/v1，必须清空 v2 基准、v3 角度、v4 速度、v5 标准、v6 基材，避免用当前基准/条件混算偏差，并提示条件缺失。"
  },
  {
    "slug": "packaging/shousuomo-shousuolv-refeng-canshu",
    "inputs": {},
    "clicks": ["var fs=globalThis.__tbFs;var s=fs.readFileSync(process.cwd()+'/tools/packaging/shousuomo-shousuolv-refeng-canshu.html','utf8');var ok=s.indexOf(\"['v2','v3','v4','v5','v6'].forEach\")>=0&&s.indexOf('旧记录缺少工艺条件快照')>=0;document.getElementById('__tbProbe').textContent='SHHIST '+(ok?'OK':'BAD');"],
    "expect": ["SHHIST OK"],
    "ref": "旧格式记录无 f 快照：回放仅恢复 v0/v1，必须清空 v2 方向、v3 余量、v4 搭接、v5 温度、v6 时间，避免混入当前工艺余量，并提示条件缺失。"
  },
  {
    "slug": "packaging/strength-12",
    "inputs": { "v0": "30", "v1": "48", "v2": "20", "v3": "90", "v4": "100", "v5": "ASTM F88", "v6": "PET" },
    "clicks": ["var cap=null;globalThis.TBKit={util:{isEn:function(){return false;}},preset:{bar:function(sel,items,after){cap={items:items,after:after};}}};__strength_12Presets();var d=cap.items[0].values;for(var k in d){var e=document.getElementById(k);if(e)e.value=d[k];}try{cap.after();}catch(e){}var ok=document.getElementById('v2').value===''&&document.getElementById('v3').value==='180'&&document.getElementById('v4').value==='300'&&document.getElementById('v5').value===''&&document.getElementById('v6').value===''&&document.getElementById('v0').value==='24'&&document.getElementById('v1').value==='45';document.getElementById('__tbProbe').textContent='STPRESET '+(ok?'OK':'BAD');"],
    "expect": ["STPRESET OK"],
    "ref": "默认参数预设必须与重置共用完整配置：清空基准 v2/标准 v5/基材 v6，恢复角度 180°、速度 300 mm/min；旧实现只回 v0/v1，旧基准 20、角度 90、速度 100、标准 ASTM F88、基材 PET 残留。注入非默认条件后断言全部归位。"
  },
  {
    "slug": "packaging/shousuomo-shousuolv-refeng-canshu",
    "inputs": { "v0": "400", "v1": "240", "v2": "both", "v3": "20", "v4": "50", "v5": "150", "v6": "2" },
    "clicks": ["var cap=null;globalThis.TBKit={util:{isEn:function(){return false;}},preset:{bar:function(sel,items,after){cap={items:items,after:after};}}};__shousuomo_shousuolv_refeng_canshuPresets();var d=cap.items[0].values;for(var k in d){var e=document.getElementById(k);if(e)e.value=d[k];}try{cap.after();}catch(e){}var ok=document.getElementById('v2').value==='single'&&document.getElementById('v3').value==='6'&&document.getElementById('v4').value==='0'&&document.getElementById('v5').value===''&&document.getElementById('v6').value===''&&document.getElementById('v0').value==='300'&&document.getElementById('v1').value==='150';document.getElementById('__tbProbe').textContent='SHPRESET '+(ok?'OK':'BAD');"],
    "expect": ["SHPRESET OK"],
    "ref": "默认参数预设必须恢复方向 single、余量 6%、搭接 0 并清空温度 v5/时间 v6；旧实现只回 v0/v1，双向、余量 20%、搭接 50、150°C/2s 残留。注入非默认工艺后断言全部归位。"
  },
  {
    "slug": "packaging/calc-66",
    "inputs": { "v0": "400", "v1": "300", "v2": "100", "v4": "0.3", "v5": "3", "v6": "12" },
    "expect": ["3 层（高 0.30 m）"],
    "ref": "浮点边界（箱高 100 mm、目标 0.3 m）：旧实现 0.3/0.1=2.9999999999999996 向下取整得 2 层；修复后按毫米同单位 + 1e-9 容差应得 3 层。默认态 250mm/2.5m → 10 层（高 2.50 m），不含本串。"
  },
  {
    "slug": "packaging/calc-66",
    "inputs": { "v0": "400", "v1": "300", "v2": "100", "v4": "0.299", "v5": "3", "v6": "12" },
    "expect": ["2 层（高 0.20 m）"],
    "ref": "目标 0.299 m 略小于 3 箱高（0.30 m）：只能放 2 层，容差只吸收浮点误差、不得把不足一层进位；默认态不含本串。"
  },
  {
    "slug": "packaging/calc-2",
    "inputs": { "dropH": "60", "gValue": "50", "cValue": "2.5" },
    "clicks": ["var host=document.getElementById('csChart');globalThis.TBKit={util:{isEn:function(){return false;}},chart:{line:function(){}}};var states=['','0','-1'];var cleared=0;for(var i=0;i<states.length;i++){host.innerHTML='<svg>OLD-CURVE</svg>';document.getElementById('gValue').value=states[i];try{__csChartDraw();}catch(e){}if(host.innerHTML==='')cleared++;}var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/packaging/calc-2.html','utf8');var guard=src.indexOf(\"host.innerHTML=''; return;\")>=0;document.getElementById('__tbProbe').textContent='CSCHART '+((cleared===3&&guard)?'OK':'BAD c='+cleared+' g='+guard);"],
    "expect": ["CSCHART OK"],
    "ref": "先以有效参数绘图，再把脆值 G 分别清空/置 0/填负值：旧实现 __csChartDraw 对非正或空 G/C 直接 return，旧曲线残留在 #csChart；修复后无效分支必须清空宿主（marker 串被移除），源码守卫命中 host.innerHTML=''; return;。"
  },
  {
    "slug": "packaging/calc-1",
    "inputs": {
      "inL": "42",
      "inW": "42",
      "inH": "42",
      "pad": "42",
      "board": "42"
    },
    "expect": [
      "（长×宽×高）： 210 × 210 × 21"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inL\":\"42\",\"inW\":\"42\",\"inH\":\"42\",\"pad\":\"42\",\"board\":\"42\"}，输出区含「（长×宽×高）： 210 × 210 × 21」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "packaging/calc-2",
    "inputs": {
      "dropH": "42",
      "gValue": "42",
      "cValue": "42",
      "weight": "42",
      "area": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n建议缓冲厚度： 420.0 mm（ 42.00 cm） 缓冲面动应力： 4,118.79 kPa"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dropH\":\"42\",\"gValue\":\"42\",\"cValue\":\"42\",\"weight\":\"42\",\"area\":\"42\"}，输出区含「42\n42\n42\n42\n42\n建议缓冲厚度： 420.0 mm（ 42.00 c…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "packaging/calc-1",
    "inputs": { "inL": "", "inW": "200", "inH": "150", "pad": "10", "board": "5" },
    "clicks": ["document.getElementById('inL').value='310';"],
    "expect": ["340 × 230 × 180"],
    "ref": "空尺寸拦截状态链（2026-11-16）：空内长先拒绝（旧实现 parseFloat('')||0 回退 0 得 30mm 并写 localStorage），再注入 310 ⇒ 外箱 310+2×(10+5)=340、230、180 mm。原拒绝提示在纯默认快照也出现（逃生），改为锁恢复后的实算尺寸。"
  },
  {
    "slug": "packaging/calc-1",
    "inputs": { "inL": "310", "inW": "210", "inH": "160", "pad": "12", "board": "6" },
    "expect": ["346 × 246 × 196", "0.0167"],
    "ref": "外箱尺寸复算去默认化：注入 310/210/160、pad=12、board=6（页面默认 300/200/150/10/5）⇒ add=2×(12+6)=36 ⇒ 346×246×196 mm；外体积 /1e9 = 0.01668 ⇒ 0.0167。默认态 330×230×180/0.0137 不含本串。"
  },
  {
    "slug": "packaging/calc-66",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='0';calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='P66INV '+((__tbOk===false&&h.indexOf('必须大于 0')>=0&&h.indexOf('方案可行')<0)?'OK':'BAD ok='+__tbOk);"],
    "expect": ["P66INV OK"],
    "ref": "桶1 卡1/2：非法输入（长=0）必须置无效态 __tbOk=false，点名长度字段且不出安全结论；复制/导出守卫据此拦截。"
  },
  {
    "slug": "packaging/calc-66",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='500';calc();document.getElementById('__tbProbe').textContent='P66OK '+(__tbOk===true?'OK':'BAD '+__tbOk);"],
    "expect": ["P66OK OK"],
    "ref": "桶1：有效输入重算后 __tbOk=true，复制/导出守卫放行；500×300×250 为合法正数。"
  },
  {
    "slug": "packaging/strength-11",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='0';calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='P11INV '+((__tbOk===false&&/须为正数|无物理意义/.test(h))?'OK':'BAD ok='+__tbOk);"],
    "expect": ["P11INV OK"],
    "ref": "桶1 卡1/2：ECT=0 非法态 __tbOk=false，提示须为正数/无物理意义，不进复制/导出。"
  },
  {
    "slug": "packaging/strength-11",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='7';document.getElementById('v1').value='3';calc();document.getElementById('__tbProbe').textContent='P11OK '+(__tbOk===true?'OK':'BAD '+__tbOk);"],
    "expect": ["P11OK OK"],
    "ref": "桶1：7/3 有效输入后 __tbOk=true。"
  },
  {
    "slug": "packaging/strength-12",
    "inputs": {},
    "clicks": ["document.getElementById('v1').value='0';calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='P12INV '+((__tbOk===false&&h.indexOf('必须大于 0')>=0)?'OK':'BAD ok='+__tbOk);"],
    "expect": ["P12INV OK"],
    "ref": "桶1 卡1/2：胶带宽度=0（分母）非法态 __tbOk=false，提示宽度必须大于 0。"
  },
  {
    "slug": "packaging/strength-12",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='30';document.getElementById('v1').value='48';document.getElementById('v3').value='180';document.getElementById('v4').value='300';calc();document.getElementById('__tbProbe').textContent='P12OK '+(__tbOk===true?'OK':'BAD '+__tbOk);"],
    "expect": ["P12OK OK"],
    "ref": "桶1：30/48/180/300 有效输入后 __tbOk=true。"
  },
  {
    "slug": "packaging/shousuomo-shousuolv-refeng-canshu",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='0';calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='PSMINV '+((__tbOk===false&&h.indexOf('必须大于 0')>=0)?'OK':'BAD ok='+__tbOk);"],
    "expect": ["PSMINV OK"],
    "ref": "桶1 卡1/2：原始尺寸=0 非法态 __tbOk=false，提示必须大于 0。"
  },
  {
    "slug": "packaging/shousuomo-shousuolv-refeng-canshu",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='400';document.getElementById('v1').value='240';calc();document.getElementById('__tbProbe').textContent='PSMOK '+(__tbOk===true?'OK':'BAD '+__tbOk);"],
    "expect": ["PSMOK OK"],
    "ref": "桶1：400/240 有效输入后 __tbOk=true。"
  }
,
  {
    "slug": "packaging/strength-11",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='1e308';document.getElementById('v1').value='2.5';calc();var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='ST11OVF '+((r.indexOf('量级过大')>=0&&r.indexOf('Infinity')<0&&typeof __tbOk!=='undefined'&&__tbOk!==true)?'OK':'BAD');"],
    "expect": ["ST11OVF OK"],
    "ref": "ECT=1e308、厚度=2.5 时 5.87×ECT×√2500 溢出为 Infinity；旧实现仍置 __tbOk=true 允许复制。现派生值非有限即停止并拒绝复制/写历史。"
  },
  {
    "slug": "packaging/strength-12",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='9'.repeat(308);document.getElementById('v1').value='45';calc();var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='ST12OVF '+((r.indexOf('量级过大')>=0&&r.indexOf('Infinity')<0&&typeof __tbOk!=='undefined'&&__tbOk!==true)?'OK':'BAD');"],
    "expect": ["ST12OVF OK"],
    "ref": "剥离力=1e308、宽度=45 时 F×25 溢出为 Infinity；旧实现继续置 __tbOk=true。现三项派生值与基准偏差任一非有限即停止，不复制、不写历史。"
  },
  {
    "slug": "packaging/calc-66",
    "inputs": {},
    "clicks": ["document.getElementById('v6').value='9'.repeat(308);calc();var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='C66OVF '+((r.indexOf('量级过大')>=0&&r.indexOf('Infinity')<0&&typeof __tbOk!=='undefined'&&__tbOk!==true)?'OK':'BAD');"],
    "expect": ["C66OVF OK"],
    "ref": "单箱毛重取 308 位 9 时单箱重与所需抗压溢出为 Infinity；旧实现仍置 __tbOk=true。现派生值非有限即停止并拒绝复制/写历史。"
  },
  {
    "slug": "packaging/shousuomo-shousuolv-refeng-canshu",
    "inputs": {},
    "clicks": ["document.getElementById('v0').value='9'.repeat(308);document.getElementById('v1').value='150';document.getElementById('v3').value='100';calc();var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='SHOVF '+((r.indexOf('量级过大')>=0&&r.indexOf('Infinity')<0&&typeof __tbOk!=='undefined'&&__tbOk!==true)?'OK':'BAD');"],
    "expect": ["SHOVF OK"],
    "ref": "原始尺寸取 308 位 9、余量=100% 时下料膜宽溢出为 Infinity；旧实现仍置 __tbOk=true。现派生值非有限即停止并拒绝复制/写历史。"
  },
  {
    "slug": "packaging/shousuomo-shousuolv-refeng-canshu",
    "inputs": {},
    "clicks": ["var s=__tbFs.readFileSync(process.cwd()+'/tools/packaging/shousuomo-shousuolv-refeng-canshu.html','utf8');var ok=s.indexOf('opt.textContent.trim()')>=0&&s.indexOf(\"k==='v2'\")>=0&&s.indexOf(\"'both'\")<0;document.getElementById('__tbProbe').textContent='SHDIR '+(ok?'OK':'BAD');"],
    "expect": ["SHDIR OK"],
    "ref": "导出明细的收缩方向必须使用当前语言选项名称，不再写内部值 single/both/unknown。"
  }
,{"slug": "packaging/calc-66", "inputs": {}, "clicks": ["var host={querySelectorAll:function(sel){if(sel==='.data-card')return [{querySelector:function(s){return {textContent:s==='.label'?'项A':'12 mm'};}}];if(sel==='table tbody tr')return [{querySelectorAll:function(){return [{textContent:'行A'},{textContent:'值B'}];}}];if(sel==='.info-box,.tip-box')return [{textContent:'说明文字'}];return [];},childNodes:[]};var rr=__pkgResRows(host,false);var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/packaging/calc-66.html','utf8');var ok=rr.length===3&&rr[0][0]==='项A'&&rr[0][1]==='12 mm'&&rr[1][0]==='行A'&&rr[1][1]==='值B'&&rr[2][0]==='说明'&&rr[2][1]==='说明文字'&&src.indexOf('var rrows=__pkgResRows(host,en)')>=0&&src.indexOf(\"rows.push([en?'Result':'结果',res||''])\")<0;document.getElementById('__tbProbe').textContent='C66STRUCT '+(ok?'OK':'BAD rr='+rr.length);"], "expect": ["C66STRUCT OK"], "ref": "calc-66 导出改为结构化逐项结果（卡片/明细表/说明），不再把截断结果文本作为单个字段。"}
,{"slug": "packaging/strength-11", "inputs": {}, "clicks": ["var host={querySelectorAll:function(sel){if(sel==='.data-card')return [{querySelector:function(s){return {textContent:s==='.label'?'项A':'12 mm'};}}];if(sel==='table tbody tr')return [{querySelectorAll:function(){return [{textContent:'行A'},{textContent:'值B'}];}}];if(sel==='.info-box,.tip-box')return [{textContent:'说明文字'}];return [];},childNodes:[]};var rr=__pkgResRows(host,false);var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/packaging/strength-11.html','utf8');var ok=rr.length===3&&rr[0][0]==='项A'&&rr[0][1]==='12 mm'&&rr[1][0]==='行A'&&rr[1][1]==='值B'&&rr[2][0]==='说明'&&rr[2][1]==='说明文字'&&src.indexOf('var rrows=__pkgResRows(host,en)')>=0&&src.indexOf(\"rows.push([en?'Result':'结果',res||''])\")<0;document.getElementById('__tbProbe').textContent='ST11STRUCT '+(ok?'OK':'BAD rr='+rr.length);"], "expect": ["ST11STRUCT OK"], "ref": "strength-11 导出改为结构化逐项结果（卡片/明细表/说明），不再把截断结果文本作为单个字段。"}
,{"slug": "packaging/strength-12", "inputs": {}, "clicks": ["var host={querySelectorAll:function(sel){if(sel==='.data-card')return [{querySelector:function(s){return {textContent:s==='.label'?'项A':'12 mm'};}}];if(sel==='table tbody tr')return [{querySelectorAll:function(){return [{textContent:'行A'},{textContent:'值B'}];}}];if(sel==='.info-box,.tip-box')return [{textContent:'说明文字'}];return [];},childNodes:[]};var rr=__pkgResRows(host,false);var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/packaging/strength-12.html','utf8');var ok=rr.length===3&&rr[0][0]==='项A'&&rr[0][1]==='12 mm'&&rr[1][0]==='行A'&&rr[1][1]==='值B'&&rr[2][0]==='说明'&&rr[2][1]==='说明文字'&&src.indexOf('var rrows=__pkgResRows(host,en)')>=0&&src.indexOf(\"rows.push([en?'Result':'结果',res||''])\")<0;document.getElementById('__tbProbe').textContent='ST12STRUCT '+(ok?'OK':'BAD rr='+rr.length);"], "expect": ["ST12STRUCT OK"], "ref": "strength-12 导出改为结构化逐项结果（卡片/明细表/说明），不再把截断结果文本作为单个字段。"}
,{"slug": "packaging/shousuomo-shousuolv-refeng-canshu", "inputs": {}, "clicks": ["var host={querySelectorAll:function(sel){if(sel==='.data-card')return [{querySelector:function(s){return {textContent:s==='.label'?'项A':'12 mm'};}}];if(sel==='table tbody tr')return [{querySelectorAll:function(){return [{textContent:'行A'},{textContent:'值B'}];}}];if(sel==='.info-box,.tip-box')return [{textContent:'说明文字'}];return [];},childNodes:[]};var rr=__pkgResRows(host,false);var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/packaging/shousuomo-shousuolv-refeng-canshu.html','utf8');var ok=rr.length===3&&rr[0][0]==='项A'&&rr[0][1]==='12 mm'&&rr[1][0]==='行A'&&rr[1][1]==='值B'&&rr[2][0]==='说明'&&rr[2][1]==='说明文字'&&src.indexOf('var rrows=__pkgResRows(host,en)')>=0&&src.indexOf(\"rows.push([en?'Result':'结果',res||''])\")<0;document.getElementById('__tbProbe').textContent='SHSTRUCT '+(ok?'OK':'BAD rr='+rr.length);"], "expect": ["SHSTRUCT OK"], "ref": "热收缩膜导出改为结构化逐项结果（卡片/明细表/说明），方向参数使用本地化选项名称，不再把截断结果文本作为单个字段。"}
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

  console.log("==== packaging calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
