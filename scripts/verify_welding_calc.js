#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "welding/analysis-37",
  "inputs": {
    "data": "气孔,45\n夹渣,20\n未焊透,15\n裂纹,8\n咬边,6\n其他,6"
  },
  "expect": [
    "缺陷总数： 100",
    "A 类（主要缺陷）： 3 项",
    "累计占比 80.00%"
  ],
  "ref": "总数100；累计占比45.00/65.00/80.00 ≤80% 共3项为A类"
},
{
  "slug": "welding/analysis-38",
  "inputs": { "cur": "220", "volt": "26", "spd": "5", "pre": "25", "eff": "0.8" },
  "expect": [
    "热输入： 915.20",
    "t8/5 冷却时间： 4.75",
    "平均冷却速率： 63.18"
  ],
  "ref": "Q=0.8×26×220/5=915.20 J/mm；t8/5=915.20/(2π×0.025)×(1/475−1/775)=4.75 s；速率 300/4.75=63.18 °C/s（默认 180/24/4/20 → 864.00/4.41/68.07，避开）"
},
{
  "slug": "welding/calc-1",
  "inputs": {
    "diameter": "6.2",
    "thickness": "8",
    "voltage": "24",
    "speed": "3"
  },
  "expect": ["6.2\n8\nflat\nbasic\n24\n3\n186 ~ 279 推荐电流范围（A） 233 推荐电流（A） 111.84 热输入 E（kJ/mm） 6.2 mm / 8 mm 焊条/板厚 焊接位置：平焊，焊条类型：低氢型"],
  "ref": "auto-restore"
},
{
  "slug": "welding/detector-25",
  "inputs": {
    "plateThick": "36",
    "circDef": "3",
    "stripDef": "8",
    "evalArea": "500"
  },
  "expect": [
    "22.2%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "welding/detector-25",
  "inputs": {
    "ndtMethod": "rt",
    "weldType": "fillet",
    "plateThick": "24",
    "circDef": "3",
    "stripDef": "8",
    "evalArea": "500"
  },
  "expect": [
    "角焊缝通常不宜采用射线检测"
  ],
  "ref": "角焊缝 + RT 应给出适用性提示（NB/T 47013 的 RT 评定针对对接接头）；默认 butt+rt 不含该串 ⇒ 可判别。原代码 weldType 仅回显、不参与条件分支（死控件）。"
},
{
  "slug": "welding/energy-cost-1",
  "inputs": {
    "current": "300",
    "voltage": "24",
    "time": "30",
    "price": "1.0",
    "duty": "60",
    "eff": "85"
  },
  "expect": [
    "2.541"
  ],
  "ref": "auto-restore"
},
{
  "slug": "welding/flow-ratio",
  "inputs": {
    "nozzle": "18",
    "flow": "20",
    "ar": "80",
    "co2": "20"
  },
  "expect": [
    "16.0 Ar 流量 (L/min) 4.0 CO₂ 流量 (L/min)"
  ],
  "ref": "按混合气配比拆分总流量：总流量 20 L/min、Ar 80% / CO₂ 20% ⇒ Ar 16.0 L/min、CO₂ 4.0 L/min（页面口径由百分比反算，非输入回显）。总流量必须偏离默认 15 L/min——否则分项串与默认态同值，会成为逃生项。旧期望 0.98 已随页面改版失效。"
},
{
  "slug": "welding/hancaixuanyongtuijian",
  "inputs": {
    "thickness": "12"
  },
  "expect": [
    "136"
  ],
  "ref": "auto-restore"
},
{
  "slug": "welding/hanjiegongzhuangjiajusheji",
  "inputs": {
    "length": "1500",
    "width": "500",
    "weight": "50"
  },
  "expect": [
    "147.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "welding/hanjiezidonghuapinggu",
  "inputs": {
    "output": "15000",
    "seamlen": "0.5",
    "mansec": "120",
    "labor": "50",
    "robotcost": "30",
    "workdays": "250"
  },
  "expect": [ "7500 年焊缝总长" ],
  "ref": "auto-restore"
},
{
  "slug": "welding/hanjiezidonghuapinggu",
  "inputs": {
    "output": "5000",
    "seamlen": "2",
    "mansec": "600",
    "labor": "60",
    "robotcost": "30",
    "workdays": "250"
  },
  "expect": [ "32000", "9.4" ],
  "ref": "算例低产量支路：人工 5000×600/3600×60=50,000 元；机器人 5000×240/3600×60×0.6+6,000=18,000 元；节省 32,000 元；回收期 300,000/32,000=9.4 年 ⇒ 评级≥5 年「需谨慎评估」。expect 只锚 32000/9.4 两个派生量：默认态（10000 件）回收期 45.0 年同样含「需谨慎评估」，带上该评级串会变成逃生项。"
},
{
  "slug": "welding/speed-voltage-current",
  "inputs": {
    "thickness": "9"
  },
  "expect": [
    "23.8"
  ],
  "ref": "auto-restore"
},
{
  "slug": "welding/stress",
  "inputs": {
    "thickness": "15",
    "length": "300",
    "leg": "6",
    "yield": "235"
  },
  "expect": [
    "0.46°"
  ],
  "ref": "auto-restore"
},
{
  "slug": "welding/temp-10",
  "inputs": {
    "thickness": "18",
    "preheat": "100"
  },
  "expect": [
    "18"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "welding/temp-time-6",
  "inputs": {
    "thickness": "30",
    "ce": "0.45",
    "c": "0.18",
    "mn": "1.4",
    "cr": "0.1",
    "mo": "0"
  },
  "expect": [
    "130"
  ],
  "ref": "auto-restore"
},
{
  "slug": "welding/temp-time-6",
  "inputs": {
    "thickness": "30",
    "ce": "0.45",
    "c": "0.22",
    "mn": "1.6",
    "cr": "0.35",
    "mo": "0.15"
  },
  "expect": ["0.587 简化式 CEV（不含 Ni/Cu）"],
  "ref": "页面元素估算仅取 C/Mn/Cr/Mo（简化式，不含 Ni/Cu）：0.22+1.6/6+(0.35+0.15)/5=0.587。旧标签「IIW 公式计算 CEV」会让人误以为已含 Ni/Cu 项，故收紧为简化式标签；默认元素 0.18/1.4/0.1/0 得 0.433，不命中。"
},
{
  "slug": "welding/calc-1",
  "inputs": {
    "diameter": "5",
    "thickness": "8",
    "voltage": "0",
    "speed": "3"
  },
  "expect": ["— 热输入 E（kJ/mm）"],
  "ref": "U=0 时线能量无法估算：旧代码直接 toFixed 输出 0.00 kJ/mm（伪值）；改为显示「—」，且推荐电流仍随直径 5 mm 输出。默认直径 3.2/U=24/v=3 得 111.84，不命中。"
},
{
  "slug": "welding/ventilation-protection",
  "inputs": {
    "consume": "5",
    "volume": "500",
    "hours": "8"
  },
  "expect": [
    "20000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "welding/wps-hanjiegongyiguichengbianzhi",
  "inputs": {
    "diameter": "4.2",
    "current": "200",
    "voltage": "24",
    "speed": "30",
    "preheat": "20",
    "pass": "2"
  },
  "expect": [
    "4.2mm"
  ],
  "ref": "auto-restore"
},
{
  "slug": "welding/weld-strength",
  "inputs": { "F": "80", "hf": "8", "lw": "250", "fvw": "160" },
  "checkIds": ["deduct"],
  "expect": ["234.0", "61.05", "38.2%"],
  "ref": "非默认输入 + 勾选「扣除两端弧坑」⇒ L_eff=250−2×8=234.0mm、A_e=0.7×8×234=1310.4→1310mm²、τ=80000/1310.4=61.05MPa、利用率=61.05/160=38.2%。旧锚 188.0/63.32/39.6% 恰为默认值（F50/hf6/lw200）撞默认态；改用非默认输入使锚随输入变化且默认态不含。"
},
{
  "slug": "welding/weld-strength",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/welding/weld-strength.html','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/welding/weld-strength.json','utf8');var ok=h.indexOf('为什么用 0.7 而不是 0.707？')>=0&&h.indexOf('GB 50017 等规范取工程近似 0.7a')>=0&&h.indexOf('为什么乘 0.707？')<0&&en.indexOf('Why use 0.7 instead of 0.707?')>=0&&en.indexOf('codes such as GB 50017 adopt the engineering approximation 0.7a')>=0&&en.indexOf('Why multiply by 0.707?')<0&&en.indexOf('τ=50000/(0.707×6×200)=58.9 MPa')<0;document.getElementById('__tbProbe').textContent='WELDCOEF '+(ok?'OK':'BAD');"],
  "expect": ["WELDCOEF OK"],
  "ref": "12-N163 收尾：扣弧坑开关与 L_eff=l_w−2h_f 早已实现并有非默认输入用例覆盖，本批把 FAQ「为什么乘 0.707？」统一为规范口径「为什么用 0.7 而不是 0.707？」，说明精确喉厚 0.707a 与 GB 50017 工程近似 0.7a 的关系；英译词典同步并删除旧算例/旧 FAQ 死键。源码形态断言旧中英串消失、新串到位；旧版必红，默认态不产生该哨兵，零逃生。"
}
];
async function main() {
  const only = process.argv.slice(2);
  let pass = 0; const extraCases = [{ slug:"welding/speed-voltage-current", inputs:{thickness:"9"}, expect:["1.82~4.93"], ref:"热输入回归：I 306~414 A、U 23.8 V、v 2~4 mm/s ⇒ HI 1.82~4.93 kJ/mm；旧实现 v 额外乘 10 只得 0.18~0.49，缩小十倍。" },
{ slug:"welding/pressure-weld", inputs:{rpm:"600",force:"15",speed:"10",shoulder:"18",mu:"0.4"}, expect:["1.000"], ref:"进给比回归：600 rpm=10 rev/s，除以 10 mm/s = 1.000 rev/mm；旧实现直接用 600÷10=60 rev/mm，放大 60 倍。" },
{ slug:"welding/energy-cost-1", inputs:{current:"300",voltage:"24",time:"30",price:"1.0",duty:"60",eff:"0"}, expect:["焊机效率须在 (0,100]"], ref:"效率 0 旧实现除零；新实现拒绝 (0,100] 外效率，且不写历史。" },
{ slug:"welding/energy-cost-1", inputs:{current:"300",voltage:"24",time:"30",price:"1.0",duty:"120",eff:"85"}, expect:["负载持续率须在 0–100%"], ref:"持续率 120% 旧实现照算虚增能耗；新实现拒绝 0–100% 外值。" },
{ slug:"welding/energy-cost-1", inputs:{current:"-300",voltage:"24",time:"30",price:"-1",duty:"60",eff:"85"}, expect:["电流、电压须 > 0"], ref:"负电流/负电价旧实现算出负能耗与负成本；新实现要求电流电压>0、时间电价≥0。" },
{ slug:"welding/stress", inputs:{thickness:"-15",length:"300",leg:"6",yield:"235"}, expect:["都必须为有限正数"], ref:"负板厚旧实现得出负角变形并仍评级；新实现要求四项正数，不给结论。" },
{ slug:"welding/stress", inputs:{thickness:"15",length:"0",leg:"6",yield:"235"}, expect:["零或负尺寸没有物理意义"], ref:"零焊缝长度旧实现输出「变形小」误导；新实现要求焊缝长度>0。" },
// 第1批 2026-12-01 新增守卫与口径回归
{ slug:"welding/temp-time-6", inputs:{ceMode:"estimate", thickness:"30", ce:"0.45", c:"0.22", mn:"1.6", cr:"0.35", mo:"0.15"}, expect:["183"], ref:"估算模式下以简化式 CEV=0.587 为准：T=100+(0.587−0.5)×500+40=183℃；手动 CEV 0.45 被忽略。旧实现始终用手动 CEV，得 130℃，不命中。" },
{ slug:"welding/temp-time-6", inputs:{thickness:"20", ce:"0.35", c:"0.22", mn:"1.6", cr:"0.35", mo:"0.15"}, expect:["不一致"], ref:"手动 0.35 与估算 0.587 差 0.237≥0.02，旧实现无冲突提示；新实现提示二者不一致并以手动为准。" },
{ slug:"welding/temp-time-6", inputs:{thickness:"-5", ce:"0.45"}, expect:["板厚须为 1–300 mm"], ref:"负板厚旧实现按 0 进入薄板修正；新实现拒绝 ≤0 与 >300mm，不出预热结论。" },
{ slug:"welding/ventilation-protection", inputs:{consume:"2", volume:"500", hours:"8", effective:"4000"}, expect:["风量不足"], ref:"需求 Q=2×0.008×10⁶/2=8000 m³/h，有效 4000，比值 0.50<0.8 ⇒ 风量不足；旧实现按需求 ACH 评级，需求越大反而越好。" },
{ slug:"welding/ventilation-protection", inputs:{consume:"5", volume:"500", hours:"8"}, expect:["无法判断现场通风是否达标"], ref:"未输入现有有效风量时只给需求风量，不推断现场达标；旧实现直接评通风等级并建议保持现有系统。" },
{ slug:"welding/energy-cost-1", inputs:{current:"300", voltage:"24", time:"30", price:"1.0", duty:"60", eff:"85", timeMode:"arc"}, expect:["4.235"], ref:"燃弧时间口径：E=Pin×t/60=(7.2/0.85)×30/60=4.235 kWh，空载能耗为 0；旧实现按总时间×持续率折减，得 2.541，不命中。" },
{ slug:"welding/energy-cost-1", inputs:{current:"200", voltage:"24", time:"30", price:"1.0", duty:"60", eff:"85", idleP:"1.0"}, expect:["0.200"], ref:"自定义空载功率 1.0 kW，空载 12 min ⇒ 空载能耗=1.0×12/60=0.200 kWh；旧实现固定按电弧功率 10% 估算且不可输入。" },
{ slug:"welding/energy-cost-1", inputs:{current:"200", voltage:"24", time:"30", price:"1.0", duty:"60", eff:"85", idleP:"-1"}, expect:["空载功率须为不小于 0"], ref:"负空载功率旧实现直接计入负空载能耗；新实现拒绝 <0 的空载功率。" },
{ slug:"welding/energy-cost-1", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/welding/energy-cost-1.html','utf8');var ok=h.indexOf('oninput=\"calc(false)\"')>=0&&h.indexOf('window.__tbCommit=__commit')>=0&&h.indexOf('window.__histRestoring) return')>=0;document.getElementById('__tbProbe').textContent='WELDCOMMIT '+(ok?'OK':'BAD');"], expect:["WELDCOMMIT OK"], ref:"实时输入只重算不写历史，历史仅在显式计算/回车/预设时提交；两套历史恢复共用 __histRestoring 跳过标志，恢复不再回写。" },
{ slug:"welding/energy-cost-1", inputs:{}, clicks:["var fs=globalThis.__tbFs;var names=['hancaixuanyongtuijian','hanjiegongyicanshu','hanjiegongzhuangjiajusheji','hanjiezidonghuapinggu','jiguanghanjieguangbanjisuan','pressure-weld','speed-voltage-current','stress','temp-10','temp-time-6','ventilation-protection','wps-hanjiegongyiguichengbianzhi'];var bad=[];names.forEach(function(n){var h=fs.readFileSync(process.cwd()+'/tools/welding/'+n+'.html','utf8');if(h.indexOf('function calc(commit)')<0||h.indexOf('oninput=\"calc(false)\"')<0||h.indexOf('if(commit!==false')<0||h.indexOf('calc(false)')<0)bad.push(n);});document.getElementById('__tbProbe').textContent='WELD12 '+(bad.length?('BAD:'+bad.join(',')):'OK');"], expect:["WELD12 OK"], ref:"12 页 scaffold 统一：calc(commit) 区分实时重算与提交，输入事件 calc(false) 不写历史，恢复 calc(false)，共享 extras 受 commit 门控。" },
{ slug:"welding/flow-ratio", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/welding/flow-ratio.html','utf8');var ok=h.indexOf('__flow_ratio_skip=true;window.__histRestoring=true')>=0&&h.indexOf('__flow_ratio_skip || window.__histRestoring')>=0;document.getElementById('__tbProbe').textContent='WELDREST '+(ok?'OK':'BAD');"], expect:["WELDREST OK"], ref:"共享历史恢复时同时置 legacy 与共享两套跳过标志，避免恢复回放又把旧快照写回历史。" },
{ slug:"welding/calc-1", inputs:{diameter:"3.2", thickness:""}, expect:["板厚须为有限正值"], ref:"板厚留空旧实现按 0 进入薄板修正并显示 0 mm；新实现要求板厚有限正值，不给推荐。" },
{ slug:"welding/calc-1", inputs:{diameter:"3.2", thickness:"-8"}, expect:["板厚须为有限正值"], ref:"负板厚旧实现仍出推荐电流；新实现拒绝 ≤0 板厚。" },
{ slug:"welding/calc-1", inputs:{diameter:"5", thickness:"8", voltage:"", speed:"3"}, expect:["电压或焊接速度未填写"], ref:"电压留空旧实现与 0/负数一样仅显示横线、不说明原因；新实现区分未填写并给出原因。" },
{ slug:"welding/hancaixuanyongtuijian", inputs:{thickness:"0"}, expect:["板厚须为有限正值"], ref:"板厚 0 旧实现仍推荐焊条/直径/电流；新实现要求有限正值。" },
{ slug:"welding/hancaixuanyongtuijian", inputs:{thickness:"-12"}, expect:["板厚须为有限正值"], ref:"负板厚旧实现按 <4 mm 给 2.5 mm 焊条；新实现拒绝 ≤0 板厚。" },
{ slug:"welding/weld-strength", inputs:{F:"-10",hf:"6",lw:"200",fvw:"160"}, clicks:["document.getElementById('weld_strengthTable').innerHTML='<div>OLD</div>';document.getElementById('wstChart').innerHTML='<div>OLD</div>';calcTool();var t=document.getElementById('weld_strengthTable'),c=document.getElementById('wstChart'),r=document.getElementById('result');document.getElementById('__tbProbe').textContent='WSERR '+((t.innerHTML===''&&c.innerHTML===''&&String(r.innerHTML).indexOf('请输入有效参数')>=0)?'OK':'BAD');"], expect:["WSERR OK"], ref:"错误态清空旧明细/图表：F 为负时旧实现只改 result、保留上次表格与图表，导出仍取旧表。现 calcTool 开头统一清空，错误态不再与旧结果并存。" },
{ slug:"welding/weld-strength", inputs:{}, clicks:["var d=String(document.querySelector('meta[name=description]').content),ld=String(document.querySelector('script[type=\"application/ld+json\"]').textContent);document.getElementById('__tbProbe').textContent='WSSEO '+((d.indexOf('按受力求所需焊脚尺寸')<0&&ld.indexOf('按受力求所需焊脚尺寸')<0)?'OK':'BAD');"], expect:["WSSEO OK"], ref:"SEO 描述不再承诺反算：页面只按给定焊脚校核平均剪应力，旧 description/JSON-LD 宣称按受力求所需焊脚 a，会造成搜索预期落差。" },
{ slug:"welding/detector-water-pressure-1", inputs:{v1:"",v3:"1.6"}, clicks:["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='WPBLANK '+((t.indexOf('待完成全部检测项目')>=0&&t.indexOf('综合判定：合格')<0)?'OK':'BAD');"], expect:["WPBLANK OK"], ref:"空值不判合格：超声灵敏度留空旧实现按 0 参与 ≤2 比较并判合格；现区分未检测，综合判定为待完成。" },
{ slug:"welding/detector-water-pressure-1", inputs:{v1:"-1",v3:"1.6"}, clicks:["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='WPNEG '+((t.indexOf('存在无效检测值')>=0&&t.indexOf('综合判定：合格')<0)?'OK':'BAD');"], expect:["WPNEG OK"], ref:"负灵敏度不判合格：旧实现 -1 ≤2 直接合格；现标记无效值并停止合格结论。" },
{ slug:"welding/temp-10", inputs:{material:"carbon",thickness:"12",preheat:"400"}, clicks:["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='IP400 '+((t.indexOf('无有效推荐区间')>=0&&t.indexOf('400~300')<0)?'OK':'BAD');"], expect:["IP400 OK"], ref:"预热超上限不展示反向区间：400℃ > 低碳钢 300℃ 旧实现显示 400~300℃；现显示“无”并提示区间无效。" },
{ slug:"welding/temp-10", inputs:{material:"carbon",thickness:"-12",preheat:"100"}, expect:["板厚须为大于 0 的数值"], ref:"负板厚拒绝：旧实现负板厚也照常给出温度区间；现校验板厚 >0。" },
{ slug:"welding/analysis-38", inputs:{cur:"180",volt:"24",spd:"5",pre:"500",eff:"0.8"}, expect:["预热温度须在 0–499 °C"], ref:"500℃ 奇点：旧实现分母为零仍输出 Infinity/负冷却时间；现在 T₀≥500 直接停止结论。" },
{ slug:"welding/analysis-38", inputs:{cur:"180",volt:"24",spd:"5",pre:"20",eff:"0"}, expect:["热效率 η 须在 0–1 之间"], ref:"热效率 0：旧实现静默改为 0.8 并继续判定；现明确拒绝，不篡改输入。" },
{ slug:"welding/detector-25", inputs:{ndtMethod:"rt",plateThick:"",circDef:"3",stripDef:"8",evalArea:"500"}, expect:["板厚须填写"], ref:"板厚缺失：旧实现 `||1` 默认 1mm，导致长度/板厚比被放大却继续出等级；现要求必填且 >0。" },
{ slug:"welding/detector-25", inputs:{ndtMethod:"rt",plateThick:"24",circDef:"",stripDef:"8",evalArea:"500"}, expect:["圆形缺陷长径须填写"], ref:"圆形缺陷留空：旧实现按 0 参与阈值比较并可能给出高等级；现区分未填写，无缺陷须显式填 0。" },
{ slug:"welding/detector-25", inputs:{ndtMethod:"rt",plateThick:"24",circDef:"3",stripDef:"-8",evalArea:"500"}, expect:["条状缺陷长度须填写且为不小于 0"], ref:"负缺陷长度：旧实现 -8 低于所有上限，反而得到高等级；现拒绝负值。" },
{ slug:"welding/detector-25", inputs:{ndtMethod:"mt",weldType:"fillet",plateThick:"24",circDef:"1",stripDef:"2",evalArea:"500"}, clicks:["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='NDTF '+((t.indexOf('共用同一套简化阈值')>=0&&t.indexOf('示例Ⅰ级')>=0)?'OK':'BAD');"], expect:["NDTF OK"], ref:"角焊缝 MT/PT 不再声称与对接焊缝限值不同：页面实际共用同一套简化阈值，现明确提示不能据此认定实际限值。" },
{ slug:"welding/stress", inputs:{thickness:"10",length:"300",leg:"6",yield:"235"}, clicks:["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='STRUNIT '+((t.indexOf('0.03')>=0&&t.indexOf('18.00')<0)?'OK':'BAD');"], expect:["STRUNIT OK"], ref:"纵缩单位：0.15 按 mm/m 解释，300mm 焊缝、默认约束度 0.3 ⇒ 0.15×(1−0.3)×300/1000=0.0315≈0.03mm；旧式 0.15×0.4×300=18mm，差 1000 倍。" },
{ slug:"welding/stress", inputs:{thickness:"10",length:"300",leg:"6",yield:"235"}, expect:["变形粗略参考", "应力粗略参考"], ref:"等级改为粗略参考：旧版用 grade-excellent/fail 输出“变形小/较大”等确定性等级，易被当验收判定；现统一为“粗略偏低/中等/偏高”。" },
{ slug:"welding/temp-time-6", inputs:{thickness:"20",ce:"0.45",holdFactor:"3"}, expect:["60", "系数 3.0 min/mm"], ref:"保温系数可调：旧实现固定 2.5×20=50min，说明却称厚板取 2~3 上限；现允许 2–3 min/mm，系数 3 时得 60min。" },
{ slug:"welding/temp-time-6", inputs:{thickness:"20",ce:"0.45",holdFactor:"1.5"}, expect:["保温时间系数须在 2–3 min/mm"], ref:"系数越界：1.5 不属 2~3 min/mm 经验范围，旧实现无输入直接固定 2.5；现拒绝并提示。" },
{ slug:"welding/temp-time-6", inputs:{thickness:"30",ceMode:"estimate",c:"0.22",mn:"1.6",cr:"",mo:""}, expect:["（成分不全，下限）"], ref:"成分不全且预热温度大于零：结果区标注下限，历史摘要也必须保留同一限制，不能只写温度。" },
{ slug:"welding/temp-time-6", inputs:{thickness:"20",ceMode:"estimate",c:"0.18",ce:"0.45",mn:"1.4",cr:"",mo:""}, expect:["成分不全，仅下限", "未填元素（Cr、Mo）"], ref:"元素缺失：旧实现把空 Cr/Mo 当 0 并照常评“焊接性优/无需预热”；现标注成分不全、结果仅为下限，不能确定无需预热。" },
{ slug:"welding/temp-time-6", inputs:{thickness:"20",ceMode:"estimate",c:"",ce:"0.45",mn:"1.4",cr:"0.1",mo:"0"}, expect:["至少需要填写 C 与 Mn"], ref:"估算缺 C：旧实现空 C 按 0 得 CEV 0.307 并判“焊接性优”；现拒绝，要求至少填 C/Mn。" },
{ slug:"welding/temp-time-6", inputs:{thickness:"20",ceMode:"estimate",ce:"0.45",c:"-0.1",mn:"1.4",cr:"0.1",mo:"0"}, expect:["合金元素含量须为不小于 0"], ref:"负元素：旧实现直接参与简化式并可能降低 CEV；现拒绝负数，未知须留空。" },
{ slug:"welding/temp-time-6", inputs:{thickness:"400",ce:"0.45"}, expect:["板厚须为 1–300 mm"], ref:"超厚板：400mm 超出经验规则适用范围，旧实现仍线性加温；现拒绝。" },
{ slug:"welding/temp-time-6", inputs:{thickness:"20",ce:"1.6"}, expect:["碳当量须为 0–1.5"], ref:"CEV 超范围：1.6 非典型钢材值，旧实现继续外推预热温度；现拒绝并提示改用元素估算。" },
{ slug:"welding/wps-hanjiegongyiguichengbianzhi", inputs:{diameter:"1.2",current:"-100",voltage:"24",speed:"30",preheat:"20",pass:"2"}, expect:["焊接电流、电弧电压与焊接速度均须为正数"], ref:"负电流：旧实现只查可解析性，-100A 可进入 HI 与 WPS 摘要；现拒绝非正参数。" },
{ slug:"welding/wps-hanjiegongyiguichengbianzhi", inputs:{diameter:"1.2",current:"200",voltage:"24",speed:"30",preheat:"20",pass:"2.5"}, expect:["焊接层数须为不小于 1 的整数"], ref:"分数层数：2.5 道无物理意义，旧实现原样写入摘要；现要求整数。" },
{ slug:"welding/wps-hanjiegongyiguichengbianzhi", inputs:{diameter:"1.2",current:"200",voltage:"24",speed:"30",preheat:"20",pass:"2"}, expect:["摘要草稿", "未经 PQR/工艺评定与有资质人员审核", "非合格判据"], ref:"摘要口径：旧版标题直接为 WPS 摘要、热输入评“适中”，易被当成正式 WPS；现明确草稿、待补充与审核、固定区间非合格判据。" },
{ slug:"welding/speed-voltage-current", inputs:{thickness:"0"}, expect:["板厚须为大于 0"], ref:"零板厚：旧实现只判可解析性，0 板厚得 0 A、0 热输入仍显示推荐值；现拒绝。" },
{ slug:"welding/speed-voltage-current", inputs:{thickness:"70"}, expect:["仅覆盖 1–60 mm"], ref:"超适用范围：70mm 超出固定线性经验模型，旧实现照算 2800A 级电流；现明确拒绝并指向 PQR/试焊。" },
{ slug:"welding/speed-voltage-current", inputs:{thickness:"30",material:"carbon",position:"PA",method:"GMAW"}, expect:["经验参考焊丝直径", "1.6"], ref:"焊材按方法区分：GMAW 30mm 旧实现按板厚给 5.0mm“焊丝/焊条”，实际气保焊丝无此规格；现 GMAW/FCAW 给 1.6mm 焊丝并改标签。" },
{ slug:"welding/speed-voltage-current", inputs:{thickness:"30",material:"carbon",position:"PA",method:"SMAW"}, expect:["经验参考焊条直径", "5"], ref:"SMAW 30mm 仍给 5.0mm 焊条，但标签明确为焊条，不再与焊丝混用。" },
{ slug:"welding/pressure-weld", inputs:{rpm:"800",force:"15",speed:"3",shoulder:"18",mu:""}, expect:["摩擦系数均须填写"], ref:"摩擦系数留空：旧 readInputs 把空值置 0 且 calc 不查 valid，仍输出 Q=0、20℃；现缺失即停止，不给结论。" },
{ slug:"welding/pressure-weld", inputs:{rpm:"800",force:"15",speed:"3",shoulder:"18",mu:"-0.2"}, expect:["摩擦系数 μ 须在 0–1"], ref:"负摩擦系数：旧实现产生负 Q 与负线能量；现拒绝 0–1 之外的值。" },
{ slug:"welding/pressure-weld", inputs:{rpm:"800",force:"15",speed:"3",shoulder:"18",mu:"0"}, expect:["μ=0，摩擦产热为 0", "简化峰值温度粗估"], ref:"零摩擦系数是合法输入但无产热：现仍计算并明确标注 μ=0 仅示意，旧版无任何说明；温度标签也改为仅铝合金粗估。" },
{ slug:"welding/pressure-weld", inputs:{rpm:"800",force:"15",speed:"3",shoulder:"18",mu:"-0.2"}, clicks:["calc();var bad=!__pvOK;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/welding/pressure-weld.html','utf8');var guard=h.indexOf('if (!__pvOK) return;')>=0;document.getElementById('__tbProbe').textContent='PWV '+((bad&&guard)?'OK':'BAD');"], expect:["PWV OK"], ref:"负 μ 拒绝态 __pvOK=false，Extras 不写共享历史；守卫源码存在。" },
{ slug:"welding/jiguanghanjieguangbanjisuan", inputs:{power:"2000",defocus:"",m2:"1.2",focal:"120",lambda:"1070",beamD:"9"}, expect:["离焦量请显式填 0"], ref:"离焦留空：旧 readInputs 将空值置 0、按焦点计算并判焊接模式，与实际零离焦混淆；现要求显式填 0。" },
{ slug:"welding/jiguanghanjieguangbanjisuan", inputs:{power:"2000",defocus:"0",m2:"0.8",focal:"120",lambda:"1070",beamD:"9"}, expect:["M² 1–10"], ref:"M²<1 非物理：旧校验 M2<1 已拒绝，但无 M² 上限；现明确 1–10 并给出范围提示。" },
{ slug:"welding/jiguanghanjieguangbanjisuan", inputs:{power:"2000",defocus:"-2",m2:"1.2",focal:"120",lambda:"1070",beamD:"9"}, clicks:["calc();var t=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='LASER '+((t.indexOf('非实际模式判定')>=0&&t.indexOf('未计像差')>=0)?'OK':'BAD');"], expect:["LASER OK"], ref:"模式改区间提示：旧版直接输出“深熔焊（匙孔）/热传导焊”作焊接模式判定；现标明按固定阈值仅作理论倾向，并声明未计像差/吸收率/速度等。" },
{ slug:"welding/calc-weld", inputs:{plateThk:"8",weldSize:"6",weldLen:"100",load:"-20",sb:"430",weldMat:"Q235"}, expect:["施加载荷 F 须为不小于 0"], ref:"负载荷：旧实现只校验板厚/长度，-20kN 得负应力并进入“满足”分支；现拒绝并要求说明方向。" },
{ slug:"welding/calc-weld", inputs:{plateThk:"8",weldSize:"-2",weldLen:"100",load:"20",sb:"430",weldMat:"Q235"}, expect:["焊脚尺寸 K 须为大于 0"], ref:"负焊脚：旧实现 0.707×(-2) 得负面积与负应力，反而判满足；现拒绝。" },
{ slug:"welding/calc-weld", inputs:{plateThk:"8",weldSize:"6",weldLen:"100",load:"20",sb:"0",weldMat:"custom"}, expect:["焊缝抗拉强度 σb 须为大于 0"], ref:"自定义零强度：旧统一守卫只查可解析，0 强度使许用值为 0 却仍比较；现要求 >0。" },
{ slug:"welding/calc-weld", inputs:{plateThk:"8",weldSize:"8",weldLen:"100",load:"20",sb:"430",weldMat:"E43"}, expect:["常规推荐范围（0.7t ~ 1.2t"], ref:"边界口径：K=8mm=t 时旧提示“合理范围（0.7t ~ t）”，但代码实际允许到 1.2t；现统一为 0.7t~1.2t 并注明常取 0.7t~t。" },
{ slug:"welding/calc-weld", inputs:{plateThk:"1",weldLen:"10",load:"5"}, checks:["spot"], clicks:["document.getElementById('weldSize').value='';calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='SPOT '+((t.indexOf('不足以按 4d')>=0&&t.indexOf('焊点直径')<0)?'OK':'BAD');"], expect:["SPOT OK"], ref:"短焊缝点焊：t=1mm⇒d=5mm、4d=20mm，L=10mm 不足以布 1 点；旧实现强制 nSpots=1 仍给承载结论。现停止并提示加长。" },
{ slug:"welding/calc-weld", inputs:{plateThk:"1",weldLen:"100",load:"5"}, checks:["spot"], clicks:["document.getElementById('weldSize').value='';calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='SPOTHIDE '+((t.indexOf('焊点直径')>=0&&t.indexOf('焊脚尺寸 K')<0)?'OK':'BAD');"], expect:["SPOTHIDE OK"], ref:"隐藏焊脚不该必填：点焊时 K 输入隐藏，旧统一守卫仍要求焊脚，导致无法计算；现按类型只校验实际必需项。" },
{ slug:"welding/flow-ratio", inputs:{method:"TIG",nozzle:"12",flow:"8",ar:"80",co2:"20"}, expect:["气体组合不适配", "不适用于 TIG"], ref:"TIG 沿用 MIG 混合气：旧实现方法切 TIG 后仍按 Ar80/CO₂20 拆分，并对 8L/min 评“良好”；现识别 CO₂ 不适配 TIG，停止保护效果判定并提示改纯 Ar/Ar-He。" },
{ slug:"welding/flow-ratio", inputs:{method:"TIG",nozzle:"8",flow:"8",ar:"100",co2:"0"}, expect:["在流量参考区间", "流量区间对照"], ref:"TIG 纯氩 8L/min 在 8–15 区间：现表述为“流量区间对照/在参考区间”，不再宣称保护效果良好或认证。" },
{ slug:"welding/flow-ratio", inputs:{method:"MIG",nozzle:"12",flow:"15",ar:"0",co2:"100"}, expect:["纯 CO₂ 仅适用于部分碳钢"], ref:"纯 CO₂ 组合：旧实现只按流量评良好，不提材料/方法限制；现提示纯 CO₂ 仅部分碳钢 MAG/MIG 适用，铝/不锈钢不适用。" },
{ slug:"welding/hanjiezidonghuapinggu", inputs:{output:"10000",seamlen:"0.5",mansec:"120",labor:"50",robotcost:"30",workdays:"0",dailyhours:"8"}, expect:["年工作日须为 1–365 的整数"], ref:"零工作日：旧实现 robotHours/wd 得 Infinity 仍显示日工作小时；现拒绝并停止。" },
{ slug:"welding/hanjiezidonghuapinggu", inputs:{output:"-1000",seamlen:"0.5",mansec:"120",labor:"50",robotcost:"30",workdays:"250",dailyhours:"8"}, expect:["年产量、单件焊缝长度、人工单件时间与时薪均须大于 0"], ref:"负产量：旧实现得负工时与负成本并仍算回收期；现要求四项 >0。" },
{ slug:"welding/hanjiezidonghuapinggu", inputs:{output:"10000",seamlen:"0.5",mansec:"120",labor:"50",robotcost:"0",workdays:"250",dailyhours:"8"}, expect:["投资为 0 时不存在“回收期”"], ref:"零投资：旧实现 payback=0 直接落入 <2 年“强烈推荐”；现明确无回收期、不给推荐等级。" },
{ slug:"welding/hanjiezidonghuapinggu", inputs:{output:"10000",seamlen:"0.5",mansec:"3600",labor:"50",robotcost:"30",workdays:"100",dailyhours:"8"}, expect:["产能不匹配，需复核", "超出可用产能"], ref:"产能超出：机器人年工时 4000h，可用 100×8=800h，利用率 500%；旧实现仍按回收期给等级，现优先标产能不匹配并提示回收期被低估。" },
{ slug:"welding/hanjiezidonghuapinggu", inputs:{output:"1000",seamlen:"0.5",mansec:"120",labor:"10",robotcost:"30",workdays:"250",dailyhours:"8"}, expect:["年节省≤0，投资无法回收"], ref:"无节省：人工 333 元、机器人运行 6080 元，年节省为负；旧实现 payback=∞ 仍给“需谨慎评估”，现明确不存在有意义回收期。" },
{ slug:"welding/analysis-37", inputs:{data:"气孔,90\n夹渣,10"}, expect:["A 类（主要缺陷）： 1 项"], ref:"90/10 边界：旧实现只计累计≤80 的行，首项已 90% 得 A 类 0 项；现含首次跨过 80% 的类别，A 类 1 项（气孔）。" },
{ slug:"welding/analysis-37", inputs:{data:"气孔,-5"}, expect:["数量“-5”须为非负整数", "输入有误，未计算"], ref:"负数量：旧 parseFloat 接受 -5 并计入总数；现严格拒绝并报告行号，整表不计算。" },
{ slug:"welding/analysis-37", inputs:{data:"气孔,12abc"}, expect:["数量“12abc”须为非负整数"], ref:"尾随字符：旧 parseFloat('12abc')=12 静默接受；现要求纯非负整数。" },
{ slug:"welding/analysis-37", inputs:{data:"气孔,10\n气孔,5"}, expect:["缺陷总数： 15", "缺陷种类： 1"], ref:"重复类别：旧实现按两行分别统计得 2 种；现同名合并计数，总数 15、种类 1。" },
{ slug:"welding/analysis-37", inputs:{data:"<img src=x onerror=alert(1)>,10"}, clicks:["calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='PARXSS '+((h.indexOf('&lt;img')>=0&&h.indexOf('<img')<0)?'OK':'BAD');"], expect:["PARXSS OK"], ref:"名称注入：旧实现把缺陷名直接拼进 HTML，可执行标签；现统一转义为文本，表格与首位缺陷名均安全。" },
{ slug:"welding/hanjiegongzhuangjiajusheji", inputs:{length:"-1500",width:"500",weight:"50"}, expect:["长度与宽度须为 1–20000 mm"], ref:"负长度：旧实现 ceil(-3)+2 得负夹紧点数与负夹紧力；现拒绝非正尺寸。" },
{ slug:"welding/hanjiegongzhuangjiajusheji", inputs:{length:"1500",width:"0",weight:"50"}, expect:["长度与宽度须为 1–20000 mm"], ref:"零宽度：宽度旧版完全不参与计算且不校验；现要求正数并用于回转半径/横向布置。" },
{ slug:"welding/hanjiegongzhuangjiajusheji", inputs:{length:"1500",width:"500",weight:"-50"}, expect:["工件重量须为 1–50000 kg 的正数"], ref:"负重量：旧实现得负夹紧力与负承载；现拒绝 <1 或超上限。" },
{ slug:"welding/hanjiegongzhuangjiajusheji", inputs:{length:"1500",width:"500",weight:"50",ecc:"900"}, expect:["重心偏心距超出工件半对角线"], ref:"偏心超界：900mm 超出半对角线 790mm，物理上不在工件内；现拒绝并提示核对。" },
{ slug:"welding/hanjiegongzhuangjiajusheji", inputs:{length:"2000",width:"1000",weight:"50",ecc:"0"}, expect:["1.118", "工件回转半径"], ref:"宽度参与：2000×1000 半对角线 √(4e6+1e6)/2=1118mm=1.118m；旧版宽度不参与、无回转半径卡。" },
{ slug:"welding/hanjiegongzhuangjiajusheji", inputs:{length:"2000",width:"1000",weight:"300",ecc:"500"}, expect:["1470", "倾覆力矩"], ref:"重心偏心：300kg×9.8×0.5m=1470 N·m；旧版假定重心居中，无法反映偏心风险。" },
{ slug:"welding/hanjiegongzhuangjiajusheji", inputs:{length:"2000",width:"1000",weight:"800",ecc:"0"}, expect:["变位机参考类型", "1200"], ref:"设备选型口径：800kg 仍给双轴 1200kg 参考承载，但标签与说明改为参考类型，须按额定转矩/重心核算。" },
{ slug:"welding/hanjiegongyicanshu", inputs:{v0:"0"}, expect:["材料厚度须在 0.5–50 mm"], ref:"零板厚：旧实现给出 0 A、0 热输入仍显示工艺参数；现拒绝并提示范围。" },
{ slug:"welding/hanjiegongyicanshu", inputs:{v0:"60"}, expect:["材料厚度须在 0.5–50 mm"], ref:"超范围板厚：60mm 超出本页 0.5–50 经验模型，旧实现仍按线性系数给电流；现拒绝。" },
{ slug:"welding/hanjiegongyicanshu", inputs:{v0:"6",v1:"smaw",mat:"stainless",pos:"vertical",joint:"butt"}, expect:["164", "母材：不锈钢", "立焊 PF", "参考区间 0.5–2"], ref:"材料/位置修正：6mm 不锈钢立焊电流=6×38×0.9×0.8=164.16≈164；旧实现恒 228A、只按方法/板厚。现展示母材/位置并按系数修正。" },
{ slug:"welding/hanjiegongyicanshu", inputs:{v0:"6",v1:"tig",mat:"aluminum",pos:"flat",joint:"butt"}, expect:["168", "Ar（纯氩）", "参考区间 0.3–1.5"], ref:"铝合金 TIG：电流=6×35×0.8=168A（旧 210A）；保护气按材料给纯 Ar，不再笼统写 Ar。" },
{ slug:"welding/hanjiegongyicanshu", inputs:{v0:"6",v1:"gmaw",feed:"500"}, expect:["送丝速度须在 1000–20000"], ref:"送丝越界：旧实现固定 6000mm/min 且不可输入，500 会静默忽略；现拒绝。" },
{ slug:"welding/hanjiegongyicanshu", inputs:{v0:"6",v1:"gmaw",feed:"9000",mat:"carbon",pos:"flat",joint:"butt"}, expect:["2.83"], ref:"送丝可调：1.0mm 焊丝、9000mm/min、7.85g/cm³ ⇒ 熔敷率≈2.83kg/h；旧固定 6000 得 1.89。" },
{ slug:"welding/hanjiegongyicanshu", inputs:{v0:"6",v1:"gmaw",mat:"aluminum",pos:"flat",joint:"butt",feed:"6000"}, expect:["0.65", "Ar（纯氩）"], ref:"铝密度 2.7 与纯氩：熔敷率≈0.65kg/h（旧按 7.85 得 1.89 且气写 Ar+CO₂）；保护气按材料改纯 Ar。" },
{ slug:"welding/analysis-37", inputs:{data:"气孔,-5"}, clicks:["calc();var bad=!__a37Valid;document.getElementById('__tbProbe').textContent='A37V '+(bad?'OK':'BAD');"], expect:["A37V OK"], ref:"复制守卫：负数量拒绝态 __a37Valid 保持 false，copyRes 不得复制错误文本。" },
{ slug:"welding/analysis-37", inputs:{data:"气孔,90\n夹渣,10"}, clicks:["calc();var ok=__a37Valid===true;document.getElementById('__tbProbe').textContent='A37VK '+(ok?'OK':'BAD');"], expect:["A37VK OK"], ref:"合法输入 __a37Valid=true：有效结果允许复制，守卫不误拦合法但未达标的结果。" },
{ slug:"welding/analysis-38", inputs:{cur:"180",volt:"24",spd:"5",pre:"500",eff:"0.8"}, clicks:["calc();var bad=!__a38Valid;document.getElementById('__tbProbe').textContent='A38V '+(bad?'OK':'BAD');"], expect:["A38V OK"], ref:"500℃ 奇点拒绝态 __a38Valid=false，复制拦截旧结果。" },
{ slug:"welding/analysis-38", inputs:{cur:"180",volt:"24",spd:"5",pre:"20",eff:"0.8"}, clicks:["calc();var ok=__a38Valid===true;document.getElementById('__tbProbe').textContent='A38VK '+(ok?'OK':'BAD');"], expect:["A38VK OK"], ref:"合法预热/效率 __a38Valid=true，允许复制。" },
{ slug:"welding/energy-cost-1", inputs:{current:"300",voltage:"24",time:"30",price:"1.0",duty:"60",eff:"0"}, clicks:["calc(true);var bad=!__ec1Valid;document.getElementById('__tbProbe').textContent='EC1V '+(bad?'OK':'BAD');"], expect:["EC1V OK"], ref:"效率 0 拒绝态 __ec1Valid=false，复制/导出不得取旧结果。" },
{ slug:"welding/energy-cost-1", inputs:{current:"300",voltage:"24",time:"30",price:"1.0",duty:"60",eff:"85"}, clicks:["calc(true);var ok=__ec1Valid===true;document.getElementById('__tbProbe').textContent='EC1VK '+(ok?'OK':'BAD');"], expect:["EC1VK OK"], ref:"合法参数 __ec1Valid=true，允许复制。" },
{ slug:"welding/speed-voltage-current", inputs:{thickness:"0"}, clicks:["calc();var bad=!__svcValid;document.getElementById('__tbProbe').textContent='SVCV '+(bad?'OK':'BAD');"], expect:["SVCV OK"], ref:"零板厚拒绝态 __svcValid=false，复制拦截。" },
{ slug:"welding/speed-voltage-current", inputs:{thickness:"30"}, clicks:["calc();var ok=__svcValid===true;document.getElementById('__tbProbe').textContent='SVCVK '+(ok?'OK':'BAD');"], expect:["SVCVK OK"], ref:"合法板厚 __svcValid=true，允许复制。" },
{ slug:"welding/flow-ratio", inputs:{method:"MIG",nozzle:"12",flow:"15",ar:"-1",co2:"20"}, clicks:["calc();var bad=!__frValid;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/welding/flow-ratio.html','utf8');var guard=h.indexOf('if(!__frValid) return;')>=0;document.getElementById('__tbProbe').textContent='FRV '+((bad&&guard)?'OK':'BAD');"], expect:["FRV OK"], ref:"负 Ar 拒绝态 __frValid=false，Extras 不写共享历史；守卫源码存在。" },
{ slug:"welding/flow-ratio", inputs:{method:"MIG",nozzle:"12",flow:"15",ar:"80",co2:"20"}, clicks:["calc();var ok=__frValid===true;document.getElementById('__tbProbe').textContent='FRVK '+(ok?'OK':'BAD');"], expect:["FRVK OK"], ref:"合法配比 __frValid=true，历史正常记录。" },
{ slug:"welding/weld-strength", inputs:{F:"50",hf:"6",lw:"200",fvw:"160"}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/welding/weld-strength.html','utf8');var ok=h.indexOf('__weld_strengthExtras(true)')>=0&&h.indexOf('if(!__weld_strengthOk)')>=0&&h.indexOf('toolbox:langchange')>=0&&h.indexOf('__weld_strengthOk=false')>=0;document.getElementById('__tbProbe').textContent='WSEX '+(ok?'OK':'BAD');"], expect:["WSEX OK"], ref:"第295批：导出前按当前语言重建明细且不重复写历史；无效输入置 __weld_strengthOk=false 并拒绝导出；语言切换监听同步重建。" },
{ slug:"welding/weld-strength", inputs:{F:"-10",hf:"6",lw:"200",fvw:"160"}, clicks:["__weld_strengthExport();document.getElementById('__tbProbe').textContent='WSEXV '+typeof __weld_strengthOk+'|'+String(__weld_strengthOk);"], expect:["WSEXV boolean|false"], ref:"第295批：负作用力导致无效态，导出必须拒绝，不得拿旧表导出。" },
{ slug:"welding/weld-strength", inputs:{F:"50",hf:"6",lw:"200",fvw:"160"}, clicks:["var __rows=null;globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){}},matrix:{table:function(sel,cfg){__rows=cfg.rows;}},history:{record:function(){},mount:function(){},last:function(){return null},list:function(){return []}},chart:{line:function(){}}};calcTool();__weld_strengthExtras();var ok=__rows&&__rows[0][0].indexOf('Effective length L_eff')>=0&&__rows[1][0].indexOf('Weld throat area A_e')>=0&&__rows[2][0].indexOf('Shear stress τ')>=0&&__rows[3][0].indexOf('Utilization ratio')>=0&&__rows[0][0].indexOf('有效计算长度')<0;document.getElementById('__tbProbe').textContent='WSLEN '+(ok?'OK':'BAD');"], expect:["WSLEN OK"], ref:"英文态明细四行行名随语言切换：旧实现行名固定中文，导出 CSV 中英混合。" },
{ slug:"welding/jiguanghanjieguangbanjisuan", clicks:["var s=__tbFs.readFileSync(process.cwd()+'/tools/welding/jiguanghanjieguangbanjisuan.html','utf8');var ok=s.indexOf('可实现深熔焊')<0&&s.indexOf('判定深熔焊')<0&&s.indexOf('直接决定能否进入深熔焊')<0&&s.indexOf('非实际模式判定')>=0&&s.indexOf('深熔倾向')>=0;document.getElementById('__tbProbe').textContent='LASERMODE '+(ok?'OK':'BAD');"], expect:["LASERMODE OK"], ref:"第491批：SEO/FAQ/深读/功能列表统一为“功率密度区间提示（非实际模式判定）”；不再凭单一阈值宣称可实现/判定深熔，也不称 M² 直接决定。" },
{ slug:"welding/hanjiezidonghuapinggu", inputs:{output:"5000",seamlen:"0.5",mansec:"600",labor:"60",robotcost:"30",workdays:"250",dailyhours:"8",robotsec:"48",robotlabor:"30",maintrate:"2"}, expect:["7.1","回收期很长（参考）","5.6–8.8 年"], ref:"可调假设：节拍 48s、运行人工 30 元/h、维护 2%/年 → 机时 66.7h、运行成本 8000 元、年节省 42000 元、回收期 7.1 年；投资±20% 且维护随投资变化得 5.6–8.8 年（升序）。" },
{ slug:"welding/hanjiezidonghuapinggu", inputs:{output:"10000",seamlen:"0.5",mansec:"120",labor:"50",robotcost:"30",workdays:"250",dailyhours:"8",robotsec:"48",robotlabor:"30",maintrate:"2"}, clicks:["calc();var t=document.getElementById('res').innerHTML;var ok=t.indexOf('强烈推荐')<0&&t.indexOf('偏短（参考）')<0&&t.indexOf('回收期很长（参考）')>=0;document.getElementById('__tbProbe').textContent='AUTON '+(ok?'OK':'BAD');"], expect:["AUTON OK"], ref:"标牌中性化：不再出现“强烈推荐/推荐等级”，回收期提示统一为“参考区间（非投资决策）”。" },
{ slug:"welding/detector-25", inputs:{ndtMethod:"rt",weldType:"fillet",plateThick:"24",circDef:"1",stripDef:"2",evalArea:"500"}, clicks:["calc();var t=String(document.getElementById('res').innerHTML);var s=__detector_25Score(t);document.getElementById('__tbProbe').textContent='NDTNA '+(s===2?'OK':'BAD');"], expect:["NDTNA OK"], ref:"不适用不当通过：角焊缝 RT 输出“不适用”时 __detector_25Score=2（历史结论显示不适用而非通过）；旧实现任意无错误文本都记 score=1 通过。" },
{ slug:"welding/detector-25", inputs:{ndtMethod:"rt",weldType:"butt",plateThick:"20",circDef:"6",stripDef:"18",evalArea:"500"}, clicks:["calc();var t=String(document.getElementById('res').innerHTML);var s=__detector_25Score(t);document.getElementById('__tbProbe').textContent='NDT4 '+(s===0?'OK':'BAD');"], expect:["NDT4 OK"], ref:"示例Ⅳ级历史结论=示例范围外/复检（score=0），旧实现任何无错误文本均记“通过”。" },
{ slug:"welding/flow-ratio", inputs:{method:"TIG",nozzle:"12",flow:"8",ar:"-1",co2:"20"}, clicks:["calc();var b=document.getElementById('flow_ratioExportBtn');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/welding/flow-ratio.html','utf8');var ok=!__frValid&&b.disabled===true&&h.indexOf('id=\"flow_ratioExportBtn\"')>=0&&h.indexOf('if(!__frValid){')>=0;document.getElementById('__tbProbe').textContent='FRX '+(ok?'OK':'BAD');"], expect:["FRX OK"], ref:"无效态导出禁用：Ar=-1 时 __frValid=false，导出按钮 disabled，且导出函数入口拦截并提示，不再导出旧表。" }
]

  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  extraCases.forEach(function(x){ if(!only.length || only.some((o)=>x.slug.endsWith("/"+o)||x.slug===o)) cases.push(x); });
  const fails = [];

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

  console.log("==== welding calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
