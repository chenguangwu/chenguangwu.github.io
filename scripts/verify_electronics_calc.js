#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "electronics/analysis-22",
  "inputs": {
    "V": "6.7",
    "Ia": "25",
    "Is": "0.05",
    "duty": "5",
    "C": "2000"
  },
  "expect": [
    "0.00869"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/bandwidth",
  "inputs": {"gain": "", "freq": ""},
  "clicks": ["calc()"],
  "expect": ["请填写增益与频率后再计算。"],
  "ref": "空增益/频率不得输出 0.00e+0 的 GBP 与运放推荐；默认 10/100000 不含该提示。"
},
{
  "slug": "electronics/bandwidth",
  "inputs": {
    "gain": "15",
    "freq": "100000"
  },
  "expect": [
    "1.50e+6"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/bandwidth",
  "inputs": {"gain": "", "freq": ""},
  "clicks": ["calc();document.getElementById('__tbProbe').textContent='BW1 '+(lastResult===''?'OK':'BAD last='+lastResult);"],
  "expect": ["BW1 OK"],
  "ref": "空增益/频率必须清空复制缓存；旧实现守卫提前返回但保留上一次 lastResult，复制带出旧推荐。"
},
{
  "slug": "electronics/bandwidth",
  "inputs": {"gain": "10", "freq": "100000"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML);var ok=t.indexOf('裕量')>=0&&t.indexOf('NE5532 / TL072 级')>=0;document.getElementById('__tbProbe').textContent='BW2 '+(ok?'OK':'BAD:'+t.slice(0,100));"],
  "expect": ["BW2 OK"],
  "ref": "选型必须按自身 2 倍裕量核对候选典型 GBP 下限；旧实现按 GBP 区间粗分，不核对余量即写推荐型号。"
},
{
  "slug": "electronics/calc-63",
  "inputs": {
    "cur": "5",
    "oz": "1",
    "dt": "20"
  },
  "expect": [
    "1.816"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/calc-frequency",
  "inputs": {
    "l": "150",
    "freq": "1000"
  },
  "expect": [
    "0.9425"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/calc-time-2",
  "inputs": {
    "r": "15000",
    "c": "10"
  },
  "expect": [ "150.0 ms" ],
  "ref": "基线：R=15kΩ C=10μF，τ=0.15s，自适应单位显示 150.0 ms。"
},
{
  "slug": "electronics/calc-time-2",
  "inputs": {"r": "10000", "c": ""},
  "clicks": ["calc(true);var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='RC2-1 '+((t.indexOf('大于 0')>=0||t.indexOf('positive')>=0)?'OK':'BAD:'+t.slice(0,60));"],
  "expect": ["RC2-1 OK"],
  "ref": "电容清空必须出字段级错误、不出 τ/截止频率；旧实现 parseFloat 空值归 0 后输出 τ=0、fc=0。"
},
{
  "slug": "electronics/calc-time-2",
  "inputs": {"r": "-100", "c": "10"},
  "clicks": ["calc(true);var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='RC2-2 '+((t.indexOf('大于 0')>=0||t.indexOf('positive')>=0)?'OK':'BAD:'+t.slice(0,60));"],
  "expect": ["RC2-2 OK"],
  "ref": "负电阻必须判无效；旧实现允许负值进入计算。"
},
{
  "slug": "electronics/calc-time-2",
  "inputs": {"r": "1000000", "c": "1000"},
  "clicks": ["calc(true);var t=String(document.getElementById('res').innerHTML);var lr=lastResult;document.getElementById('__tbProbe').textContent='RC2-3 '+((t.indexOf('0.00 Hz')<0&&lr.indexOf('0.00 Hz')<0&&/Hz/.test(t))?'OK':'BAD res='+t.slice(0,80));"],
  "expect": ["RC2-3 OK"],
  "ref": "极小截止频率不得被 toFixed(2) 舍成 0.00 Hz；自适应精度保留有效数字。"
},
{
  "slug": "electronics/calc-time-2",
  "inputs": {},
  "clicks": ["var sh=String(saveHistory);var ca=String(typeof __calc_time_2_f0==='function'?__calc_time_2_f0:calc);var ex=String(__calc_time_2Extras);var ok=sh.indexOf('__rcSkip')>=0&&ca.indexOf('__rcCommit')>=0&&ex.indexOf('__rcCommit')>=0;document.getElementById('__tbProbe').textContent='RC2-4 '+(ok?'OK':'BAD sh='+sh.indexOf('__rcSkip')+' ca='+ca.indexOf('__rcCommit')+' ex='+ex.indexOf('__rcCommit'));"],
  "expect": ["RC2-4 OK"],
  "ref": "历史写入必须受提交标志与恢复跳过守卫约束；逐键 oninput 与历史恢复不得新增记录。"
},
{
  "slug": "electronics/capacitance",
  "inputs": {"cl": "", "cs": ""},
  "clicks": ["calc()"],
  "expect": ["请填写晶振负载电容 CL 后再计算。"],
  "ref": "空 CL 不得输出 0.00 匹配电容与 8pF 标准值推荐；默认 CL=16/Cs=3 不含该提示。"
},
{
  "slug": "electronics/capacitance",
  "inputs": {
    "cl": "24",
    "cs": "3"
  },
  "expect": [
    "推荐就近选取标准容值39pF"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/capacitor-calculator",
  "inputs": {
    "list": "100, 220, 470",
    "R": "15000",
    "C": "1000",
    "V": "5"
  },
  "expect": [
    "15000"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "electronics/capacitor-calculator",
  "inputs": {"list": "100,abc,220"},
  "clicks": ["calc();var t=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='CC1 '+((t.indexOf('无效项')>=0||t.indexOf('invalid')>=0)?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["CC1 OK"],
  "ref": "串联列表含字母项 abc：必须逐项提示无效项且不出等效电容；旧实现 parseFloat 静默丢弃 abc 后按 100/220 串联。"
},
{
  "slug": "electronics/capacitor-calculator",
  "inputs": {"list": "100,220oops"},
  "clicks": ["calc();var t=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='CC2 '+((t.indexOf('无效项')>=0||t.indexOf('invalid')>=0)?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["CC2 OK"],
  "ref": "数字尾缀 220oops 不得被 parseFloat 截成 220；必须判为无效项并停止输出。"
},
{
  "slug": "electronics/capacitor-calculator",
  "inputs": {},
  "clicks": ["var g=document.getElementById('modeGrid');var btns=document.querySelectorAll('#modeGrid button');var h=String(g.innerHTML);var ok=btns.length===4&&btns[0].getAttribute('aria-pressed')==='true'&&h.indexOf('<button')>=0;document.getElementById('__tbProbe').textContent='CC3 '+(ok?'OK':'BAD n='+btns.length+' h='+h.slice(0,60));"],
  "expect": ["CC3 OK"],
  "ref": "模式选择必须是可聚焦原生 button 并带 aria-pressed 选中态；旧实现为仅 onclick 的 div，键盘无法选择。"
},
{
  "slug": "electronics/capacitor-calculator",
  "inputs": {},
  "clicks": ["calc();switchMode('rc');var t=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='CC4 '+((t.indexOf('选择模式')>=0||t.indexOf('Select a mode')>=0)?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["CC4 OK"],
  "ref": "切换模式必须清空旧模式结果；旧实现切到 RC 后仍保留串联结果。"
},
{
  "slug": "electronics/circuit-calculator",
  "inputs": {
    "L": "15",
    "C": "1",
    "R": "10",
    "val": "20",
    "f": "1000",
    "V": "5",
    "I": "2",
    "pf": "0.85"
  },
  "expect": [
    "1299.49"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/convert-capacitance",
  "inputs": {
    "code": "156"
  },
  "expect": [
    "0.00001500"
  ],
  "ref": "基线：156 = 15μF = 1.5e-5 F；法拉换算按 1 F=10¹² pF 修正后的值。"
},
{
  "slug": "electronics/crystal-divider",
  "inputs": {
    "xtal1": "24",
    "divider1": "8",
    "xtal2": "8",
    "multi": "9",
    "preDiv": "1",
    "outDiv": "2",
    "xtal3": "12",
    "target": "48"
  },
  "expect": [
    "晶振(24.000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/crystal-divider",
  "inputs": {"xtal3": "24.5", "target": "10"},
  "clicks": ["setMode('rev');calc();var lbl=String(document.getElementById('freqLbl').textContent);var val=String(document.getElementById('freqVal').textContent);document.getElementById('__tbProbe').textContent='XD1 '+((lbl.indexOf('N=3')>=0&&val.indexOf('8.166')>=0)?'OK':'BAD lbl='+lbl+' val='+val);"],
  "expect": ["XD1 OK"],
  "ref": "反推 24.5MHz→10MHz：邻域比较后应选 N=3（8.1667MHz，误差18.33%）；旧实现 round 比值得 N=2（12.25MHz，误差22.5%）。"
},
{
  "slug": "electronics/crystal-divider",
  "inputs": {},
  "clicks": ["var src=String(__xtExtras);var ok=src.indexOf('__xtLastOut')>=0;document.getElementById('__tbProbe').textContent='XD2 '+(ok?'OK':'BAD');"],
  "expect": ["XD2 OK"],
  "ref": "反推模式图表输出柱必须用实际输出频率；旧实现把目标频率赋给 outHz 当作输出。"
},
{
  "slug": "electronics/crystal-divider",
  "inputs": {},
  "clicks": ["calc();var ex=String(document.getElementById('extraInfo').innerHTML);document.getElementById('__tbProbe').textContent='XD3 '+(ex.indexOf('周期 T')>=0?'OK':'BAD:'+ex.slice(0,60));"],
  "expect": ["XD3 OK"],
  "ref": "分频模式周期必须写入附加区；旧实现 showPeriod 只赋局部变量，extraInfo 不更新。"
},
{
  "slug": "electronics/crystal-divider",
  "inputs": {"divider1": "0"},
  "clicks": ["calc();var ex=String(document.getElementById('extraInfo').innerHTML);var v=String(document.getElementById('freqVal').textContent);document.getElementById('__tbProbe').textContent='XD4 '+((ex===''&&v==='—')?'OK':'BAD ex='+ex.slice(0,40)+' v='+v);"],
  "expect": ["XD4 OK"],
  "ref": "分频系数无效时必须清空附加区与旧图；旧实现提前返回不清理 extraInfo。"
},
{
  "slug": "electronics/current-pressure-drop",
  "inputs": {
    "im": "150",
    "temp": "25"
  },
  "expect": [
    "0.1156"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/dianyuanxiaolvldo-dcdc",
  "inputs": {
    "vin": "18",
    "vout": "5",
    "iout": "1",
    "eff": "90"
  },
  "expect": [
    "13.000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/estimate-power-1",
  "inputs": {
    "vcc": "36",
    "rl": "8"
  },
  "expect": [
    "理论最大功率20.25W"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/frequency-11",
  "inputs": {
    "r": "15000",
    "c": "0.1",
    "l": "100"
  },
  "expect": [
    "×15000×1.00e-7)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/frequency-12",
  "inputs": {
    "r": "24000",
    "c": "0.01",
    "l": "100",
    "c1": "100",
    "c2": "100",
    "xf": "12"
  },
  "expect": [
    "663.146"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/frequency-13",
  "inputs": {
    "freq": "650",
    "len": "0.35"
  },
  "expect": [
    "理想0.115m"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/frequency-11",
  "inputs": {"r": "", "c": "0.1"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='F11-1 '+((t.indexOf('大于 0')>=0||t.indexOf('positive')>=0)&&lastResult===''?'OK':'BAD:'+t.slice(0,60));"],
  "expect": ["F11-1 OK"],
  "ref": "RC 电阻清空必须停止计算并清空复制缓存；旧实现出 0 Hz 并写入 lastResult。"
},
{
  "slug": "electronics/frequency-11",
  "inputs": {"r": "10000", "c": "0.1", "l": "100"},
  "clicks": ["calc(false);var k=historyKey();var l1=JSON.parse(localStorage.getItem(k)||'[]').length;calc(true);var l2=JSON.parse(localStorage.getItem(k)||'[]').length;restoreHistory(0);var l3=JSON.parse(localStorage.getItem(k)||'[]').length;document.getElementById('__tbProbe').textContent='HIST '+(l1===0&&l2===1&&l3===1?'OK':'BAD l1='+l1+' l2='+l2+' l3='+l3);"],
  "expect": ["HIST OK"],
  "ref": "本批卡：输入/初始 calc(false) 与回放 restoreHistory 不得写历史，仅显式 calc(true) 记录一条；旧实现逐键保存且回放再写挤占 8 条容量。"
},
{
  "slug": "electronics/frequency-12",
  "inputs": {"l": "100", "c1": "-100", "c2": "50"},
  "clicks": ["document.getElementById('type').value='lc';calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='F12-1 '+((t.indexOf('大于 0')>=0||t.indexOf('positive')>=0)&&lastResult===''?'OK':'BAD:'+t.slice(0,60));"],
  "expect": ["F12-1 OK"],
  "ref": "LC 负电容组合必须判无效；旧实现等效电容被算成正值仍出振荡频率。"
},
{
  "slug": "electronics/frequency-13",
  "inputs": {"freq": "", "len": "0.35"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='F13-1 '+((t.indexOf('大于 0')>=0||t.indexOf('positive')>=0)?'OK':'BAD:'+t.slice(0,60));"],
  "expect": ["F13-1 OK"],
  "ref": "频率清空必须停止计算；旧实现理想长度 0、偏差 0 仍显示 VSWR 1 和优秀。"
},
{
  "slug": "electronics/frequency-13",
  "inputs": {"freq": "433", "len": "0.35"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='F13-2 '+(t.indexOf('VSWR≈')<0&&t.indexOf('优秀')<0?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["F13-2 OK"],
  "ref": "结果与复制串不得把长度偏差称为 VSWR 或给出匹配评级；VSWR 需反射系数/复阻抗实测。"
},
{
  "slug": "electronics/calc-frequency",
  "inputs": {"l": "", "freq": "1000"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='CF-1 '+((t.indexOf('大于 0')>=0||t.indexOf('positive')>=0)&&lastResult===''?'OK':'BAD:'+t.slice(0,60));"],
  "expect": ["CF-1 OK"],
  "ref": "电感清空必须停止计算并清空复制缓存；旧实现出 0 Ω 且正频率下写历史。"
},
{
  "slug": "electronics/frequency-11",
  "inputs": {"r": "10000", "c": "0.1", "l": "100"},
  "clicks": ["calc(true);var b=document.querySelector('#historyBox button.history-item');var n=document.querySelectorAll('#historyBox div.history-item').length;if(b)b.click();var c=JSON.parse(localStorage.getItem(historyKey())||'[]').length;document.getElementById('__tbProbe').textContent='F11BTN '+((b&&n===0&&c===1)?'OK':'BAD');"],
  "expect": ["F11BTN OK"],
  "ref": "恢复历史项须为原生 button 支持键盘操作，点击恢复后历史条数不增加。"
},
{
  "slug": "electronics/frequency-12",
  "inputs": {"r": "24000", "c": "0.01", "l": "100", "c1": "100", "c2": "100", "xf": "12"},
  "clicks": ["calc(true);var b=document.querySelector('#historyBox button.history-item');var n=document.querySelectorAll('#historyBox div.history-item').length;if(b)b.click();var c=JSON.parse(localStorage.getItem(historyKey())||'[]').length;document.getElementById('__tbProbe').textContent='F12BTN '+((b&&n===0&&c===1)?'OK':'BAD');"],
  "expect": ["F12BTN OK"],
  "ref": "恢复历史项须为原生 button 支持键盘操作，点击恢复后历史条数不增加。"
},
{
  "slug": "electronics/frequency-13",
  "inputs": {"freq": "433", "len": "0.35"},
  "clicks": ["calc(true);var b=document.querySelector('#historyBox button.history-item');var n=document.querySelectorAll('#historyBox div.history-item').length;if(b)b.click();var c=JSON.parse(localStorage.getItem(historyKey())||'[]').length;document.getElementById('__tbProbe').textContent='F13BTN '+((b&&n===0&&c===1)?'OK':'BAD');"],
  "expect": ["F13BTN OK"],
  "ref": "恢复历史项须为原生 button 支持键盘操作，点击恢复后历史条数不增加。"
},
{
  "slug": "electronics/calc-frequency",
  "inputs": {"l": "100", "freq": "1000"},
  "clicks": ["calc(true);var b=document.querySelector('#historyBox button.history-item');var n=document.querySelectorAll('#historyBox div.history-item').length;if(b)b.click();var c=JSON.parse(localStorage.getItem(historyKey())||'[]').length;document.getElementById('__tbProbe').textContent='CFBTN '+((b&&n===0&&c===1)?'OK':'BAD');"],
  "expect": ["CFBTN OK"],
  "ref": "恢复历史项须为原生 button 支持键盘操作，点击恢复后历史条数不增加。"
},
{
  "slug": "electronics/convert-capacitance",
  "inputs": {"code": "104"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='CCV-1 '+(t.indexOf('1.000e-7')>=0?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["CCV-1 OK"],
  "ref": "104=100nF=1e-7 F；旧实现按 /1e9 得 0.0001 F，大 1000 倍。"
},
{
  "slug": "electronics/convert-capacitance",
  "inputs": {"code": "4R7"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='CCV-2 '+(t.indexOf('4.465')>=0&&t.indexOf('4.935')>=0?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["CCV-2 OK"],
  "ref": "4R7=4.7pF，±5% 范围保留 4.465~4.935 pF 精度；旧实现四舍五入成 4~5 pF。"
},
{
  "slug": "electronics/calc-63",
  "inputs": {"cur": "5", "oz": "", "dt": "20"},
  "clicks": ["calc();var ok=lastResult==='';document.getElementById('__tbProbe').textContent='C63-1 '+(ok?'OK':'BAD last='+lastResult);"],
  "expect": ["C63-1 OK"],
  "ref": "铜厚清空时守卫失败必须清空 lastResult；旧实现复制仍带出旧线宽。"
},
{
  "slug": "electronics/pcb-power",
  "inputs": {
    "power": "8",
    "area": "100",
    "ambient": "25",
    "coverage": "60"
  },
  "expect": ["8\n100\n2\n35\n25\n60\n26.2 °C\n温升 ΔT · 板温约 51.2 °C （环境 25°C）\n26.2 °C 温升 51.2 °C 板温 0.080 W/cm² 功率密度 35 W/m²·K 有效换热系数\n功率密度：0.080 W/cm² 功率密度中等，建议增加铺铜与通风孔。"],
  "ref": "auto-restore"
},
{
  "slug": "electronics/pcbzukangdieceng",
  "inputs": {
    "er": "7.4",
    "w": "0.2",
    "h": "0.1",
    "t": "0.035"
  },
  "expect": [
    "32.85"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/resistance-resistor",
  "inputs": {
    "bands": "5"
  },
  "expect": [
    "5色环"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electronics/resistor-calculator",
  "inputs": {
    "list": "100, 550, 300",
    "vin": "18",
    "r1": "1000",
    "r2": "2000"
  },
  "expect": [ "最大值 550.00" ],
  "ref": "串联结果卡 = 总/最小/最大值三格：三只电阻 100、550、300 Ω 串联合计 950.00 Ω，最小 100.00、最大 550.00。原注入 '100, 200, 400' 与页面默认 value 完全相同（默认最大值即 400.00）⇒ 零判别力，改为默认没有的 550 Ω。"
},
{
  "slug": "electronics/resistor-calculator",
  "inputs": {"list": "100,abc,200"},
  "clicks": ["calc();var t=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='RC1 '+((t.indexOf('无效项')>=0||t.indexOf('invalid')>=0)?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["RC1 OK"],
  "ref": "电阻列表字母项 abc 必须逐项提示并停止输出；旧实现 parseFloat 静默丢弃后按 100/200 计算。"
},
{
  "slug": "electronics/resistor-calculator",
  "inputs": {"list": "100,2k"},
  "clicks": ["calc();var t=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='RC2 '+((t.indexOf('无效项')>=0||t.indexOf('invalid')>=0)?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["RC2 OK"],
  "ref": "带单位后缀 2k 不得被截成 2Ω；必须判无效项并停止输出。"
},
{
  "slug": "electronics/resistor-calculator",
  "inputs": {},
  "clicks": ["var g=document.getElementById('modeGrid');var btns=document.querySelectorAll('#modeGrid button');var h=String(g.innerHTML);var ok=btns.length===4&&btns[0].getAttribute('aria-pressed')==='true'&&h.indexOf('<button')>=0;document.getElementById('__tbProbe').textContent='RC3 '+(ok?'OK':'BAD n='+btns.length);"],
  "expect": ["RC3 OK"],
  "ref": "模式选择必须是可聚焦原生 button 并带 aria-pressed；旧实现为仅 onclick 的 div。"
},
{
  "slug": "electronics/resistor-calculator",
  "inputs": {},
  "clicks": ["calc();switchResMode('divider');var t=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='RC4 '+((t.indexOf('选择模式')>=0||t.indexOf('Select a mode')>=0)?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["RC4 OK"],
  "ref": "切换模式必须清空旧模式结果；旧实现串联合计结果在分压模式下仍保留。"
},
{
  "slug": "electronics/resistor-calculator",
  "inputs": {"vin": "12", "r1": "", "r2": "2000"},
  "clicks": ["switchResMode('divider');calc();var t=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='RC5 '+((t.indexOf('大于 0')>=0||t.indexOf('positive')>=0)?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["RC5 OK"],
  "ref": "分压 R1 清空必须出字段级错误提示且清掉旧结果；旧实现调空参 i18nText 出空 toast、保留旧结果。"
},
{
  "slug": "electronics/resistor-calculator",
  "inputs": {},
  "clicks": ["var snapSrc=String(__resistor_calculatorSnap);var exSrc=String(__resistor_calculatorExtras);var ok=snapSrc.indexOf('__mode')>=0&&exSrc.indexOf('__resInvalid')>=0;document.getElementById('__tbProbe').textContent='RC6 '+(ok?'OK':'BAD snap='+snapSrc.indexOf('__mode')+' ex='+exSrc.indexOf('__resInvalid'));"],
  "expect": ["RC6 OK"],
  "ref": "历史快照必须显式保存模式 __mode；无效状态不写历史。旧实现跨模式恢复会按当前模式重算（串联 300Ω 在并联下变 66.67Ω）。"
},
{
  "slug": "electronics/resistor-calculator",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/electronics/resistor-calculator.html','utf8');var ok=h.indexOf('ToolBox.escHtml(String(b.raw))')>=0&&h.indexOf(\"return '#'+b.idx+' “'+b.raw+'”'\")<0;document.getElementById('__tbProbe').textContent='RC7 '+(ok?'OK':'BAD');"],
  "expect": ["RC7 OK"],
  "ref": "电阻列表错误提示必须转义用户原文；旧实现把非法项直接拼入 innerHTML，SVG/onload 可触发脚本。"
},
{
  "slug": "electronics/resistor-calculator",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/electronics/resistor-calculator.html','utf8');var ok=h.indexOf('该历史记录缺少计算模式')>=0&&h.indexOf('!(rec.__mode&&MODES[rec.__mode])')>=0&&h.indexOf('focusResMode')>=0&&h.indexOf('hadFocus')>=0;document.getElementById('__tbProbe').textContent='RC8 '+(ok?'OK':'BAD');"],
  "expect": ["RC8 OK"],
  "ref": "旧历史无 __mode 时提示并拒绝自动回填重算；模式切换保留焦点到新的 aria-pressed 按钮。"
},
{
  "slug": "electronics/smt-stencil",
  "inputs": {
    "padW": "3.5",
    "padL": "2.0",
    "reduce": "10",
    "pitch": "0.5",
    "transfer": "70"
  },
  "expect": [
    "3.150×1.800"
  ],
  "ref": "auto-restore"
}
,
{
  "slug": "electronics/capacitor-calculator",
  "inputs": {"list": "<img src=x onerror=alert(1)>,100"},
  "clicks": ["var _eo=ToolBox.escHtml;ToolBox.escHtml=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;').replace(/'/g,'&#39;');};calc();ToolBox.escHtml=_eo;var t=String(document.getElementById('result').innerHTML);var ok=t.indexOf('<img')<0&&t.indexOf('&lt;img')>=0;document.getElementById('__tbProbe').textContent='CC5 '+(ok?'OK':'BAD:'+t.slice(0,100));"],
  "expect": ["CC5 OK"],
  "ref": "电容列表错误提示必须转义非法项原文；旧实现把用户输入直接拼入 innerHTML，存在注入风险。"
},
{
  "slug": "electronics/capacitor-calculator",
  "inputs": {"list": "100,abc,220"},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/electronics/capacitor-calculator.html','utf8');var ok=h.indexOf('ToolBox.escHtml(String(b.raw))')>=0;document.getElementById('__tbProbe').textContent='CC6 '+(ok?'OK':'BAD');"],
  "expect": ["CC6 OK"],
  "ref": "源码守卫：capacitor-calculator 的 listErrHtml 必须对非法项原文做 HTML 转义。"
},
{
  "slug": "electronics/resistor-calculator",
  "inputs": {},
  "clicks": ["switchResMode('divider');document.getElementById('vin').value='0';document.getElementById('r1').value='1000';document.getElementById('r2').value='2000';calc();var t1=String(document.getElementById('result').innerHTML);var ok1=t1.indexOf('0.000 V')>=0&&t1.indexOf('66.7%')>=0&&__resInvalid===false;document.getElementById('vin').value='-1';calc();var t2=String(document.getElementById('result').innerHTML);var ok2=t2.indexOf('不小于 0')>=0&&t2.indexOf('0.000 V')<0&&__resInvalid===true;document.getElementById('__tbProbe').textContent='RC9 '+((ok1&&ok2)?'OK':'BAD ok1='+ok1+' ok2='+ok2+' t2='+t2.slice(0,80));"],
  "expect": ["RC9 OK"],
  "ref": "分压输入 0 V 是合法计算（Vout=0.000 V、分压比 66.7%）；旧实现用 readPositive 拒绝 0。负电压仍应判无效并清除旧值。"
},
{
  "slug": "electronics/crystal-divider",
  "inputs": {"xtal3": "24.5", "target": "10"},
  "clicks": ["setMode('rev');calc();var ex=String(document.getElementById('extraInfo').innerHTML);var ok=ex.indexOf('>3（误差18.33%）')>=0&&ex.indexOf('>2（误差18.33%）')<0;document.getElementById('__tbProbe').textContent='XD5 '+(ok?'OK':'BAD:'+ex.slice(0,180));"],
  "expect": ["XD5 OK"],
  "ref": "反推推荐 N=3 时，明细卡片的整数分频 N 必须显示被选中的 3（18.33%）；旧实现仍按 Math.round 显示 2，与推荐方案矛盾。"
},
{
  "slug": "electronics/crystal-divider",
  "inputs": {"xtal1": "", "divider1": "2"},
  "clicks": ["calc();var ex=String(document.getElementById('extraInfo').innerHTML);var v=String(document.getElementById('freqVal').textContent);var l=String(document.getElementById('freqLbl').textContent);var ok=ex===''&&v==='—'&&l.indexOf('有效晶振频率')>=0;document.getElementById('__tbProbe').textContent='XD6 '+(ok?'OK':'BAD ex='+ex.slice(0,40)+' v='+v+' l='+l);"],
  "expect": ["XD6 OK"],
  "ref": "分频模式晶振频率为空/0 时必须报有效频率并清空附加区；旧实现未校验 x，会显示 0.000 Hz 和周期。"
},
{
  "slug": "electronics/smt-stencil",
  "inputs": {"padW": "0.5", "padL": "2", "reduce": "10", "pitch": "0.5", "transfer": "70"},
  "clicks": ["calc();var g=String(document.getElementById('gradeTip').innerHTML);var d=String(document.getElementById('dataGrid').innerHTML);var ok=g.indexOf('宽厚比 3.75')>=0&&d.indexOf('3.75')>=0;document.getElementById('__tbProbe').textContent='SMT3 '+(ok?'OK':'BAD g='+g.slice(0,100));"],
  "expect": ["SMT3 OK"],
  "ref": "矩形 0.5×2、厚 0.12、缩减 10%：宽厚比按短边 0.45/0.12=3.75（旧实现同为 3.75）；作为长宽互换对照基线。"
},
{
  "slug": "electronics/smt-stencil",
  "inputs": {"padW": "2", "padL": "0.5", "reduce": "10", "pitch": "0.5", "transfer": "70"},
  "clicks": ["calc();var g=String(document.getElementById('gradeTip').innerHTML);var d=String(document.getElementById('dataGrid').innerHTML);var cap='';ToolBox.copyText=function(x){cap=String(x);};globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){}}};copyResult();__smtExport();var tb=String(document.getElementById('smtHiddenBody').innerHTML);var ok=g.indexOf('宽厚比 3.75')>=0&&d.indexOf('3.75')>=0&&cap.indexOf('宽厚比3.75')>=0&&tb.indexOf('<td>3.75</td>')>=0;document.getElementById('__tbProbe').textContent='SMT4 '+(ok?'OK':'BAD g='+g.slice(0,80)+' cap='+cap+' tb='+tb.slice(0,120));"],
  "expect": ["SMT4 OK"],
  "ref": "矩形 2×0.5 与 0.5×2 是同一物理开孔：宽厚比必须同为 3.75，且计算、复制、导出统一；旧实现用 apW/t 得 15.00。"
},
{
  "slug": "electronics/smt-stencil",
  "inputs": {"padW": "0", "padL": "2", "reduce": "10", "pitch": "0.5", "transfer": "70"},
  "clicks": ["calc();var d1=String(document.getElementById('dataGrid').innerHTML);var v1=String(document.getElementById('viz').innerHTML);var copied=false,exported=false,toast='';ToolBox.copyText=function(){copied=true;};ToolBox.showToast=function(m){toast=String(m);};ToolBox.toast=function(m){toast=String(m);};globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){exported=true;}}};copyResult();__smtExport();var tb=String(document.getElementById('smtHiddenBody').innerHTML);var ok=d1.indexOf('宽度与长度')>=0&&v1===''&&!copied&&!exported&&toast.length>0&&tb==='';document.getElementById('__tbProbe').textContent='SMT5 '+(ok?'OK':'BAD d1='+d1.slice(0,80)+' copied='+copied+' exported='+exported+' toast='+toast+' tb='+tb.slice(0,30));"],
  "expect": ["SMT5 OK"],
  "ref": "焊盘宽为 0 时计算清空示意与评级，复制与导出使用同一校验并拒绝输出，不把无效参数或 NaN 写进表格。"
},
{
  "slug": "electronics/smt-stencil",
  "inputs": {"padW": "0.5", "padL": "2", "reduce": "", "pitch": "0.5", "transfer": "70"},
  "clicks": ["calc();var d=String(document.getElementById('dataGrid').innerHTML);var v=String(document.getElementById('viz').innerHTML);var ok=d.indexOf('0–50')>=0&&v==='';document.getElementById('__tbProbe').textContent='SMT6 '+(ok?'OK':'BAD d='+d.slice(0,80)+' v='+v.slice(0,30));"],
  "expect": ["SMT6 OK"],
  "ref": "开孔缩减比例清空不得静默当作 0 计算；必须提示 0–50% 并清空旧示意。"
},
{
  "slug": "electronics/smt-stencil",
  "inputs": {"padW": "3.5", "padL": "2.0", "reduce": "10", "pitch": "0.5", "transfer": "0"},
  "expect": ["0.68040 mm³ 理论焊膏", "0.00000 mm³ 实际焊膏"],
  "ref": "焊膏转移率 0 合法：开孔 3.15×1.80 mm、面积 5.67 mm²、钢网 0.12 mm ⇒ 理论焊膏 0.68040 mm³，实际转移 0；旧实现 `||70` 会得到 0.47628 mm³。默认 70 不命中 0.00000。"
}
  ,{
    "slug": "electronics/smt-stencil",
    "inputs": {"padW":"0.5","padL":"2","reduce":"10","pitch":"0.5","transfer":"70"},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/electronics/smt-stencil.html','utf8');var ok=h.indexOf('非 IPC 条款判定')>=0&&h.indexOf('非 IPC 判定')>=0&&h.indexOf('IPC-7525 area ratio')<0&&h.indexOf('IPC-7525 aspect ratio')<0&&h.indexOf('IPC-7525 guideline')<0&&h.indexOf('（IPC 7525）')<0&&h.indexOf('>0.66 利于脱模')<0;document.getElementById('__tbProbe').textContent='SMTREF '+(ok?'OK':'BAD');"],
    "expect": ["SMTREF OK"],
    "ref": "第24批：面积比/宽厚比阈值统一标为常见工艺参考线（非 IPC 条款判定），删除 IPC-7525 表格引据与确定化措辞；短边宽厚比与非法输入守卫保持。"
  }
,{ slug:"electronics/pcb-power", inputs:{power:"8",area:"100",ambient:"25",coverage:"60"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PCBCOPY '+((got.indexOf('PCB temperature-rise estimate: power 8 W, area 100 cm²')>=0&&got.indexOf('temperature rise 26.2°C')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["PCBCOPY OK"], ref:"英文态复制 PCB 温升须输出英文标签、数值与教学估算限制，不复制中文模板；数值同既有 26.2°C 用例。" },
{
  "slug": "electronics/crystal-divider",
  "inputs": {
    "xtal1": "24",
    "divider1": "8",
    "xtal2": "8",
    "multi": "9",
    "preDiv": "1",
    "outDiv": "2",
    "xtal3": "12",
    "target": "48"
  },
  "clicks": [
    "document.documentElement.lang='en-US';setMode('div');calc();var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ok=got==='Crystal divider: 3.0000 kHz (Output frequency = crystal 24.0000 kHz ÷ 8)'&&got.indexOf('晶振分频')<0;p.textContent='XTEN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "XTEN OK"
  ],
  "ref": "英文态晶振分频复制须输出 Crystal divider 英文模板与英文输出频率说明，不得把中文『晶振分频/输出频率』复制给英文用户；24kHz÷8=3.0000 kHz。"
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

  console.log("==== electronics calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
