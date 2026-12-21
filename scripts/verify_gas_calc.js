#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "gas/calc-68",
  "inputs": {
    "mass": "250",
    "time": "45"
  },
  "expect": [
    "100000 总气化热量 (kJ)",
    "37.0 平均加热功率 (kW)",
    "135.0 气化后体积 (m³)"
  ],
  "ref": "去默认化（原注入 100/60 即页面默认值，expect 又是静态空态文案「暂无计算记录」）：LPG 气化热 400 kJ/kg → 250×400=100000 kJ；功率=100000/(45×60)s=37.037→37.0 kW；体积=250×0.54=135.0 m³。默认态为 40000/11.1/54.0"
},
{
  "slug": "gas/concentration-7",
  "inputs": {
    "flow": "1500",
    "target": "25",
    "purity": "95"
  },
  "expect": [
    "37500 小时加注量 (mg/h)",
    "39.51 小时加注量 (mL/h)",
    "948 日加注量 (mL)",
    "346.1 年消耗量 (L)"
  ],
  "ref": "去默认化（原 1000/20/100 全为默认值）：THT 加注量=1500×25=37500 mg/h；纯度 95%、密度 0.999 g/mL ⇒ 37500/0.95/0.999=39.51 mL/h；日=39.51×24=948 mL；年=39.51×24×365/1000=346.1 L。默认态为 20000/20.02/480/175.4"
},
{
  "slug": "gas/current-2",
  "inputs": {
    "resistivity": "80",
    "area": "150",
    "potential": "-1.05"
  },
  "expect": [
    "3.00 总保护电流 (A)"
  ],
  "ref": "去默认化（原 50/100/-0.9 全为默认值）：碳钢电流密度 20 mA/m² ⇒ 总保护电流=20×150/1000=3.00 A。默认态为 2.00 A。**注意**：本页「电流密度 20」与「过保护」两个串在默认态同样出现（-0.9V 与 -1.05V 均 ≤ -0.85V），不可作 expect；且 resistivity 换值不影响电流密度，属无效键"
},
{
  "slug": "gas/flow-4",
  "inputs": {
    "diameter": "150",
    "orifice": "75",
    "dp": "16",
    "kfactor": "1200",
    "freq": "60",
    "density": "0.85"
  },
  "expect": [
    "1851.5 体积流量 (m³/h)",
    "1573.80 质量流量 (kg/h)",
    "29.10 流速 (m/s)"
  ],
  "ref": "去默认化（原 100/50/10/1000/50/0.7 全为默认值）：孔板法 Q=C·(π/4)·d²·√(2ΔP/ρ)，C=0.6、d=0.075m ⇒ 0.6×0.004418×√(2×16000/0.85)=0.6×0.004418×194.03=0.5143 m³/s=1851.5 m³/h；质量流量=1851.5×0.85=1573.80 kg/h；流速=0.5143/0.017671=29.10 m/s。默认态为 716.9/501.82/25.35。**注意**：「0.6 流量系数 C」与「β 比（d/D）=0.50」两串换值后不变，不可作 expect；kfactor/freq 属另一页签的键"
},
{
  "slug": "gas/length-pipeline",
  "inputs": {
    "distance": "320",
    "diameter": "400",
    "entry": "12",
    "exit": "10",
    "depth": "6"
  },
  "expect": [
    "34.6 出土段长度 (m)",
    "383.4 总施工长度 (m)",
    "560 扩孔直径 (mm)"
  ],
  "ref": "去默认化（原 200/300/10/8/5 全为默认值）：入土段=6/sin12°=28.86m、出土段=6/sin10°=34.55m ⇒ 总施工长度=320+28.86+34.55=383.4m；扩孔直径=400×1.4=560mm。默认态为 35.9/264.7/420。入土段「28.9」与默认「28.8」仅差 0.1，刻意不锚"
},
{
  "slug": "gas/load-1",
  "inputs": {
    "stove": "3",
    "stovepower": "4.2",
    "heater": "2",
    "heaterpower": "24",
    "factor": "0.65"
  },
  "expect": [
    "12.6 灶具总功率 (kW)",
    "48.0 热水器总功率 (kW)",
    "60.6 总额定功率 (kW)",
    "39.4 计算热负荷 (kW)",
    "3.94 计算流量 (m³/h)"
  ],
  "ref": "去默认化（原 2/3.5/1/20/0.8 全为默认值）：灶具=3×4.2=12.6 kW；热水器=2×24=48.0 kW；总额定=60.6 kW；热负荷=60.6×0.65=39.39→39.4 kW；流量=39.4×3.6/36=3.94 m³/h。默认态为 7.0/20.0/27.0/21.6/2.16。**注意**：「DN20 推荐管径」换值后不变，不可作 expect"
},
{
  "slug": "gas/load-2",
  "inputs": {
    "area": "150",
    "index": "60",
    "indoor": "18",
    "outdoor": "-10",
    "height": "2.8"
  },
  "expect": [
    "11760 计算热负荷 (W)",
    "11.76 热负荷 (kW)",
    "14.11 壁挂炉功率 (kW)",
    "28.2 日耗气量 (m³)",
    "3387 采暖季耗气 (m³)"
  ],
  "ref": "去默认化（原 100/50/20/-5/3 全为默认值）：Q=A·idx·(Δt/20)·(h/3)=150×60×(28/20)×(2.8/3)=9000×1.4×0.93333=11760 W；壁挂炉=11.76×1.2=14.11 kW；小时耗气=11.76/10=1.176 ⇒ 日=28.2 m³；采暖季 120 天=3387 m³。默认态为 6250/6.25/7.50/15.0/1800"
},
{
  "slug": "gas/pressure-6",
  "inputs": {
    "pin": "400",
    "pout": "5",
    "flow": "150",
    "density": "0.85"
  },
  "expect": [
    "395.0 压差 (kPa)",
    "6.13 计算 Cv",
    "7.96 选型 Cv (1.3倍)",
    "0.659 相对密度 SG"
  ],
  "ref": "去默认化（原 300/3/100/0.7 全为默认值）：ΔP=400−5=395.0 kPa；SG=0.85/1.293=0.6574→0.659；Cv=Q/√(ΔP/SG)=150/√(395/0.659)=150/24.48=6.13；选型=6.13×1.3=7.96。默认态为 297.0/4.27/5.56/0.543。**注意**：「DN25 调压器」换值后不变，不可作 expect"
},
{
  "slug": "gas/pressure-7",
  "inputs": {
    "diameter": "150",
    "flow": "200",
    "length": "350",
    "rough": "0.045",
    "klocal": "8",
    "density": "0.85"
  },
  "expect": [
    "3.14 流速 (m/s)",
    "31438 雷诺数 Re",
    "0.27 总压降 (kPa)"
  ],
  "ref": "去默认化（原 100/100/200/0.02/5/0.7 全为默认值）：v=(200/3600)/((π/4)×0.15²)=0.05556/0.017671=3.144 m/s；Re=v·D/ν=3.144×0.15/1.5e−5=31438；λ=0.0245（Colebrook）⇒ 摩擦压降=0.0245×(350/0.15)×(0.85×3.144²/2)=240 Pa=0.24 kPa，局部压降=8×4.201=33.6 Pa=0.03 kPa ⇒ 总压降 0.27 kPa。默认态为 3.54/23579/0.25。**注意**：「压降很小」评估词换值后不变，不可作 expect"
},
{
  "slug": "gas/concentration-8",
  "inputs": {
    "conc": "4"
  },
  "expect": [
    "80.0%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "gas/yongqibujunyunxishujisuan",
  "inputs": {
    "data": "100,120,150,90,80,110,130,160,180,200,190,170",
    "period": "day"
  },
  "expect": [
    "日不均匀系数"
  ],
  "ref": "auto-restore"
},
{
  "slug": "gas/load-1",
  "inputs": { "stove": "-2" },
  "expect": ["台数需为非负整数"],
  "ref": "12-K8：负灶具台数旧实现照算 10.4 kW / 1.04 m³/h 并推荐 DN15；现在拒绝。默认 2 台合法不出现该文案。"
},
{
  "slug": "gas/load-1",
  "inputs": { "factor": "2" },
  "expect": ["同时工作系数需在 0（不含）到 1 之间"],
  "ref": "12-K8：同时系数 2 旧实现照算 54 kW / 5.40 m³/h 并推荐 DN25；现在拒绝。默认 0.8 合法不出现该文案。"
},
{
  "slug": "gas/load-1",
  "inputs": { "stove":"0","stovepower":"0","heater":"0","heaterpower":"0","factor":"1" },
  "clicks": ["var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G1ZERO '+((h.indexOf('无设计流量，不输出管径推荐')>=0&&h.indexOf('DN15')<0&&lastResult.indexOf('不推荐管径')>=0)?'OK':'BAD');"],
  "expect": ["G1ZERO OK"],
  "ref": "G-load1：四台数/功率全 0 旧实现仍给 DN15；现在无设计流量、不给管径分档、不写历史；非默认参数排除默认态巧合。"
},
{
  "slug": "gas/load-1",
  "inputs": { "heatValue":"20" },
  "clicks": ["var h=document.getElementById('res').innerHTML;document.getElementById('heatValue').value='0';calc();var bad=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G1HV '+((document.getElementById('heatValue').value||true)&&h.indexOf('>1.08<')>=0&&h.indexOf('计算流量')>=0&&bad.indexOf('燃气低热值需在 1~30')>=0?'OK':'BAD');"],
  "expect": ["G1HV OK"],
  "ref": "G-load1：默认 7+20=27kW×0.8=21.6，热值 20 → 1.08 m³/h；热值 0 非法被拒并提示范围。"
},
{
  "slug": "gas/load-2",
  "inputs": { "area":"150","index":"60","indoor":"18","outdoor":"25","height":"2.8" },
  "clicks": ["var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G2DT '+((h.indexOf('采暖需求为 0')>=0&&h.indexOf('壁挂炉功率不适用')>=0&&h.indexOf('不输出负设备功率或负耗气量')>=0)?'OK':'BAD');"],
  "expect": ["G2DT OK"],
  "ref": "G-load2：室内 18℃ 低于室外 25℃ 的负温差旧实现输出负热负荷/负耗气；现在零负荷、壁挂炉不适用、零耗气且无负号。"
},
{
  "slug": "gas/pressure-6",
  "inputs": { "pin":"400","pout":"5","flow":"150","density":"0.85" },
  "clicks": ["var h=document.getElementById('res').innerHTML;document.getElementById('pout').value='400';calc();var bad=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G6CRIT '+((h.indexOf('临界')>=0&&h.indexOf('不输出规格型号')>=0&&h.indexOf('调压器')<0&&bad.indexOf('当前压差为零或负值')>=0&&bad.indexOf('不输出型号')>=0)?'OK':'BAD');"],
  "expect": ["G6CRIT OK"],
  "ref": "G-pressure6：400/5 压比 0.0125≤0.528 属临界区，仅展示简化 Cv 不给规格型号；进=出旧实现落入 DN80 以上并出 Infinity，现被拒绝。"
},
{
  "slug": "gas/pressure-7",
  "inputs": { "flow":"0" },
  "clicks": ["var h=document.getElementById('res').innerHTML;document.getElementById('flow').value='-1';calc();var bad=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G7Z '+((h.indexOf('静止工况')>=0&&h.indexOf('压降为 0')>=0&&bad.indexOf('负数或非法输入不计算')>=0)?'OK':'BAD');"],
  "expect": ["G7Z OK"],
  "ref": "G-pressure7：流量 0 旧守卫直接拒绝、负流量也未拒绝；现在 0 输出静止零压降且不做流态/合规判断，负流量拒绝。"
},
{
  "slug": "gas/concentration-7",
  "inputs": { "purity":"120" },
  "clicks": ["var h=document.getElementById('res').innerHTML;document.getElementById('purity').value='-5';calc();var neg=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G7C '+((h.indexOf('纯度须在 0（不含）~100%')>=0&&h.indexOf('mL/h')<0&&neg.indexOf('不输出泵量程')>=0)?'OK':'BAD');"],
  "expect": ["G7C OK"],
  "ref": "G-conc7：纯度 120 / −5 旧实现照算并输出泵量程；现在均拒绝、不给加注量或泵型量程。"
},
{
  "slug": "gas/flow-4",
  "inputs": { "method":"orifice" },
  "clicks": ["document.getElementById('kfactor').value='';document.getElementById('freq').value='';calc();var a=document.getElementById('res').innerHTML;document.getElementById('method').value='turbine';document.getElementById('kfactor').value='0';document.getElementById('freq').value='50';calc();var b=document.getElementById('res').innerHTML;document.getElementById('method').value='orifice';document.getElementById('orifice').value='130';calc();var c=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G4M '+((a.indexOf('体积流量')>=0&&a.indexOf('请输入有效数值')<0&&b.indexOf('涡轮模式')>=0&&b.indexOf('Infinity')<0&&c.indexOf('β')>=0&&c.indexOf('1.300')>=0)?'OK':'BAD');"],
  "expect": ["G4M OK"],
  "ref": "G-flow4：孔板模式清空涡轮 K/f 旧实现被共同守卫阻断；现在可算；涡轮 K=0 旧实现 Infinity，现拒绝；孔板 d=130>D=100 时 β=1.300 超 0.2~0.7 拒绝。"
},
{
  "slug": "gas/concentration-8",
  "inputs": { "conc":"-1" },
  "clicks": ["var h=document.getElementById('res').innerHTML;document.getElementById('conc').value='0';calc();var z=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G8N '+((h.indexOf('体积浓度须在 0~100%')>=0&&h.indexOf('安全，未检测')<0&&z.indexOf('零读数（不能判定安全）')>=0&&z.indexOf('不能证明现场无泄漏')>=0)?'OK':'BAD');"],
  "expect": ["G8N OK"],
  "ref": "G-conc8：-1% 旧实现落入最后分支输出“安全，未检测”；现在报错不评估；0% 改为零读数不能判定安全、不证明无泄漏。"
},
{
  "slug": "gas/calc-68",
  "inputs": { "time":"0" },
  "clicks": ["var h=document.getElementById('res').innerHTML;document.getElementById('time').value='60';document.getElementById('mass').value='0';calc();var z=document.getElementById('res').innerHTML;document.getElementById('mass').value='-5';calc();var n=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G68 '+((h.indexOf('气化时间须大于 0')>=0&&h.indexOf('Infinity')<0&&z.indexOf('>0.0<')>=0&&z.indexOf('平均加热功率')>=0&&n.indexOf('质量不得为负数')>=0)?'OK':'BAD');"],
  "expect": ["G68 OK"],
  "ref": "G-calc68：时间 0 旧实现除零得 Infinity；现在拒绝；质量 0 合法得零负荷；负质量拒绝。"
},
{
  "slug": "gas/current-2",
  "inputs": { "potential":"-1.00" },
  "clicks": ["var h=document.getElementById('res').innerHTML;document.getElementById('resistivity').value='0';calc();var bad=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G2C '+((h.indexOf('低于所选参考电位（需专业判断）')>=0&&h.indexOf('>过保护<')<0&&h.indexOf('>2.00<')>=0&&h.indexOf('总保护电流')>=0&&bad.indexOf('土壤电阻率与保护面积须大于 0')>=0)?'OK':'BAD');"],
  "expect": ["G2C OK"],
  "ref": "G-current2：-1.00V 旧实现直接判“过保护”且与 -1.2V 提示矛盾；现在只作电位参考对比、不输出过保护标签；电阻率 0 拒绝。"
},
{
  "slug": "gas/yongqibujunyunxishujisuan",
  "inputs": { "data":"10,错误,20" },
  "clicks": ["var h=document.getElementById('res').innerHTML;document.getElementById('data').value='10abc,20';calc();var b=document.getElementById('res').innerHTML;document.getElementById('data').value='-5,10';calc();var c=document.getElementById('res').innerHTML;document.getElementById('data').value='0,0';calc();var z=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='GYQ '+((h.indexOf('第 2 项')>=0&&h.indexOf('日不均匀系数')<0&&b.indexOf('第 1 项')>=0&&c.indexOf('第 1 项')>=0&&z.indexOf('无法计算')>=0&&z.indexOf('波动剧烈')<0&&z.indexOf('bar-fill')<0)?'OK':'BAD');"],
  "expect": ["GYQ OK"],
  "ref": "G-yongqi：10,错误,20 旧实现静默丢弃；10abc 被 parseFloat 当 10；负数可进入；0,0 旧实现输出 Infinity/NaN 却显示波动剧烈与坏柱图；现在逐项报错位置、拒绝负数、全零提示无法计算。"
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

  console.log("==== gas calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
