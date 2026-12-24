#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
const path = require("path");

// 911 复核重做：停止输出无依据的「精度保持寿命(h)/年数/等级」定量结论。
// 精度/润滑因子仅作相对比较系数，不派生寿命数值、等级与参考标尺；
// 保留 ISO 281 的 L10 疲劳寿命与明确标注为相对比较的折算系数。
function lifespan20ScopeChecks() {
  const src = fs.readFileSync(path.join(__dirname, "..", "tools", "machinery", "lifespan-20.html"), "utf8");
  const enPath = path.join(__dirname, "..", "i18n", "tools", "en", "machinery", "lifespan-20.json");
  const en = JSON.parse(fs.readFileSync(enPath, "utf8"));
  const enMap = en.map || en;
  // 结果卡与复制报告不得再出现定量精度保持寿命 / 年数 / 等级 / 参考标尺输出
  const noPrecisionLifeOutput = !src.includes("precisionLife=L10h*cf*lf")
    && !src.includes("精度保持寿命 (h)") && !src.includes("精度保持 (年)")
    && !src.includes("寿命等级") && !src.includes("'等级:'+grade")
    && !src.includes("TBKit.chart.refBar('#resRefBar'");
  const hasRelativeFactor = src.includes("相对折算系数") && src.includes("relFactor=cf*lf");
  const hasDisclaimer = src.includes("无可核验模型可换算为定量精度保持寿命")
    || src.includes("无可靠模型将其换算为定量精度保持寿命");
  const enSynced = Object.keys(enMap).some((k) => k.includes("为什么本页不再给出"))
    && Object.values(enMap).some((v) => String(v).includes("no reliable model converts them into a quantitative accuracy-retention life"));
  return [
    { name: "lifespan-20 停止输出定量精度保持寿命/年数/等级/标尺", ok: noPrecisionLifeOutput },
    { name: "lifespan-20 改为相对折算系数（非寿命预测）", ok: hasRelativeFactor },
    { name: "lifespan-20 明确无可核验模型换算为定量寿命", ok: hasDisclaimer },
    { name: "lifespan-20 新口径英文映射同步", ok: enSynced },
  ];
}

const CASES = [
  { slug: "machinery/area-dosage-1", inputs: {v_area:"20", v_dft:"80", v_vs:"55"}, expect: ["3.42 实际用量"], ref: "涂装面积用量计算" },
  { slug: "machinery/area-dosage-1", inputs: {v_area:"10", v_dft:"80", v_vs:"55", v_te:"85", v_rho:"1.3"}, expect: ["1.71 实际用量", "2.22 估算质量", "ρ=1.3 kg/L"], ref: "第3批可选密度：实际用量 1.71 L×1.3 kg/L=2.22 kg，结果卡标明所用密度与单位；旧版固定 1.3 且结果/复制不携带密度假设。" },
  { slug: "machinery/area-dosage-1", inputs: {v_area:"20", v_dft:"80", v_vs:"55", v_te:"85", v_rho:"1.5"}, expect: ["3.42 实际用量", "5.13 估算质量"], ref: "质量随密度变化：3.42 L×1.5=5.13 kg（固定 1.3 旧版得 4.45 kg，无法按所选涂料调整）。" },
  { slug: "machinery/area-dosage-1", inputs: {v_rho:""}, clicks: ["calc();document.getElementById('__tbProbe').textContent='AD1 '+(lastResult.indexOf('估算质量')<0?'OK':'BAD '+lastResult.slice(0,60));"], expect: ["AD1 OK"], ref: "密度留空只出体积：质量卡显示「—」，复制文本不写估算质量结论；旧版无论是否填密度都按 1.3 出质量。" },
  { slug: "machinery/area-dosage-1", inputs: {v_rho:"-1"}, expect: ["密度若填写须大于0"], ref: "负密度拦截：密度 -1 旧版回退固定 1.3 仍出质量；修复后非正密度判无效并提示。" },
  { slug: "machinery/banjinzhewanzhankai", inputs: {v_t:"4", v_ang:"90", v_r:"3"}, expect: ["83.540 展开总长"], ref: "钣金折弯展开" },
  { slug: "machinery/banjinzhewanzhankai", inputs: {v_t:"4", v_ang:"90", v_r:"3", v_k:"", v_a:"50", v_b:"40"}, expect: ["K因子 未填写或超出适用范围"], ref: "第1批空值守卫：清空 K 因子后旧版 num() 回退 0 参与计算；修复后逐字段判空并提示对应参数，不再按 K=0 出结果。" },
  { slug: "machinery/banjinzhewanzhankai", inputs: {v_t:"4", v_ang:"90", v_r:"3", v_k:"0", v_a:"50", v_b:"40"}, expect: ["80.712 展开总长"], ref: "显式 K=0 是合法值（中性层贴内表面），不得按未填写拦截；OSSB=7.000、BA=4.712、BD=9.288、L=80.712（node 实跑）。" },
  { slug: "machinery/shaft-torsion", inputs: {T:"", d:"50", G:"80", L:"1"}, expect: ["未填写的参数请补全"], ref: "第1批空值守卫：清空扭矩后旧版 num() 回退 0，输出 τ=0、θ=0 的假合格结果；修复后区分空值与零扭矩，未填写即提示并清结果。" },
  { slug: "machinery/shaft-torsion", inputs: {T:"0", d:"50", G:"80", L:"1"}, expect: ["0.00 最大剪应力", "0.000 扭转角"], ref: "显式零扭矩（空载）合法：τ=0.00 MPa、θ=0.000°，不得与未填写混淆。" },
  { slug: "machinery/shaft-torsion", inputs: {T:"2", d:"50", G:"80", L:"1"}, expect: ["81.49", "2.334"], ref: "正常载荷复算（node 实跑）：J=613592.315 mm⁴，τ=81.49 MPa，θ=2.334°。" },
  { slug: "machinery/detector-strength-lifespan", inputs: {v1:"-0.08", v2:"650", v3:"5500"}, expect: ["-0.08 mm", "合格"], ref: "第1批符号保留：孔径偏差 -0.08 mm 显示/复制须保留负号，仅阈值比较取绝对值；|−0.08|≤0.1 判合格。旧版 Math.abs 覆盖实测值，回显 +0.08。" },
  { slug: "machinery/strength-6", inputs: {v_d:"40", v_b:"12", v_h:"8", v_L:"10", v_T:"300", v_type:"round", v_sp:"110", v_tau:"90"}, expect: ["键长 L 须大于键宽 b"], ref: "第1批负工作长度拦截：圆头键 l=L−b=−2，旧版只校验 L、b>0，负应力反被利用率判满足；修复后要求 l>0 并提示。" },
  { slug: "machinery/strength-6", inputs: {v_d:"40", v_b:"12", v_h:"8", v_L:"50", v_T:"300", v_type:"round", v_sp:"110", v_tau:"90"}, expect: ["挤压利用率 σp/[σp]", "0.897"], ref: "标签纠正：σp/[σp]=0.897 是挤压利用率（非安全系数）；l=38 mm、σp=98.68 MPa、τ=32.89 MPa（node 实跑）。" },
  { slug: "machinery/gongyeshebeigonglvpipei", inputs: {vF:"2000", vV:"0.5", vEta:"0.85", vSF:"1.5", vMode:"1.2"},
    clicks: ["calc();saveHistory();document.getElementById('vSF').value='1.0';document.getElementById('vMode').value='1.0';calc();restoreHistory(0);var t=String(document.getElementById('res').innerHTML);var ok=String(document.getElementById('vSF').value)==='1.5'&&document.getElementById('vMode').value==='1.2'&&t.indexOf('2.2')>=0&&t.indexOf('96.3')>=0;document.getElementById('__tbProbe').textContent='PMX '+(ok?'OK':'BAD');"],
    expect: ["PMX OK"], ref: "第1批历史恢复补齐 SF/工况：2000N·0.5m/s·η0.85·SF1.5·中等冲击1.2 → Psel=2.12kW、配 2.2kW、利用率 96.3%；保存后改 SF/工况为 1.0，恢复须回填 1.5/1.2 并复现 2.2kW/96.3%。修复前历史只存 F/v/η ⇒ 回填缺失、结果不符。" },
  { slug: "machinery/gongyeshebeigonglvpipei", inputs: {vF:"2000", vV:"0.5", vEta:"0.85", vSF:"1.5", vMode:"1.0"},
    clicks: ["document.getElementById('vSF').value='1.0';document.getElementById('vMode').value='1.2';var k=historyKey();localStorage.setItem(k,JSON.stringify([{F:2000,v:0.5,eta:0.85,time:'legacy'}]));restoreHistory(0);var mv=String(document.getElementById('vMode').value);var ok=String(document.getElementById('vSF').value)==='1.5'&&(mv==='1.0'||mv==='1');document.getElementById('__tbProbe').textContent='PMOLD '+(ok?'OK':'BAD');"],
    expect: ["PMOLD OK"], ref: "旧记录回退：早期记录缺 SF/工况字段，恢复时按默认 SF=1.5、平稳负载 1.0 回退，不得沿用当前页 1.0/1.2。" },
  { slug: "machinery/calc-64", inputs: {basic:"100", holeES:"25", holeEI:"0"}, expect: ["100.0250"], ref: "孔轴配合：孔最大极限=D+ES/1000" },
  { slug: "machinery/calc-89", inputs: {v_D:"400", v_d:"120", v_mu:"0.25"}, expect: ["130.00 传递扭矩"], ref: "摩擦离合器" },
  { slug: "machinery/calc-gear-1", inputs: {v_m:"6", v_z:"24", v_a:"20"}, expect: ["144.000 分度圆直径"], ref: "圆柱齿轮" },
  { slug: "machinery/calc-gear-1", inputs: {v_m:"3", v_z:"24", v_a:"14.5"}, expect: ["31.9", "根切风险"], ref: "zmin=2/sin²14.5°≈31.9，z=24<31.9 在标准齿条刀具/ha*=1/不变位下根切；旧固定 17 齿阈值误判无风险。" },
  { slug: "machinery/calc-gear-3", inputs: {v_sm:"6", v_sz:"24", v_sa:"20"}, expect: ["144.000 分度圆"], ref: "斜齿轮" },
  { slug: "machinery/calc-lifespan-belt", inputs: {D1:"200", D2:"300", center:"500"}, expect: ["967 大轮转速"], ref: "带传动" },
  { slug: "machinery/calc-lifespan-belt", inputs: {D1:"100", D2:"200", center:"60", n1:"1450", power:"5.5"}, expect: ["实体相交"], ref: "半径和=(100+200)/2=150>a=60，两轮实体相交；旧版只查半径差 ≤a，误继续给包角/带长。相切 a=150 为边界允许。" },
  { slug: "machinery/calc-strength", inputs: {diameter:"80", sb:"200", ss:"150"}, expect: ["2.98 弯曲应力"], ref: "轴强度校核" },
  { slug: "machinery/drive-2", inputs: {z1:"4", z2:"40", module:"5"}, expect: ["10.00 传动比"], ref: "蜗杆传动" },
  { slug: "machinery/drive-2", inputs: {z1:"2", z2:"40", module:"5", q:"10"}, clicks: ["document.getElementById('matPair').value='custom';document.getElementById('mu').value='-0.1';calc();"], expect: ["0~1"], ref: "自定义 μ=-0.1 旧版参与计算得到负效率/不可信自锁；现要求有限非负且 ≤1，否则中止输出结论。" },
  { slug: "machinery/energy-2", inputs: {v_J:"5", v_n1:"1500", v_n2:"0"}, expect: ["261.80 制动扭矩"], ref: "制动能" },
  { slug: "machinery/energy-2", inputs: {v_J:"2.5", v_n1:"0", v_n2:"1000", v_t:"3"}, expect: ["87.27 驱动扭矩", "加速输入能量"], ref: "0→1000rpm 为加速：T=2.5×(0−104.72)/3=−87.27N·m（驱动扭矩），输入能量 13.71kJ；旧版取绝对值后仍称制动扭矩/制动能耗。" },
  { slug: "machinery/estimate-gravity", inputs: {plateL:"120", plateW:"60"}, expect: ["565.200 质量"], ref: "零件重量：钢板 120×60×10 → 72cm³×7.85" },
  { slug: "machinery/estimate-gravity", inputs: {shape:"plate", plateL:"-100", plateW:"50", plateH:"10"}, expect: ["尺寸须为正数"], ref: "987 负值守卫：板长 -100 mm 旧版算出负体积/负质量，修复后尺寸统一有限性与正值校验并拦截。" },
  { slug: "machinery/estimate-gravity", inputs: {shape:"box", boxL:"100", boxW:"80", boxH:"60", boxT:"50"}, expect: ["壁厚过大"], ref: "空心箱 2t=100 ≥ L，内腔未成形；旧版内尺寸乘积两负一正为正，仍按空腔扣除并输出质量。" },
  { slug: "machinery/jingmishebeixuanxing", inputs: {vAcc:"10", vLoad:"50", vStroke:"500", vSpeed:"150"}, expect: ["120 m/min", "3750rpm"], ref: "导程上限 40mm、限速 3000rpm ⇒ 速度上限 120 m/min（旧写 200）；硬按 40mm 需 3750rpm（旧固定写 25000）。" },
  { slug: "machinery/detector-stretch", inputs: {v1:"-0.5", v2:"22", v3:"1.2", hi1:"0.08", lo2:"20", lo3:"1"}, expect: ["实测值（不得为负）"], ref: "987 负值守卫：磨耗量 -0.5 g 旧版按 -0.5≤0.08 判「满足」，修复后负实测值拦截。" },
  { slug: "machinery/detector-stretch", inputs: { v1:"-0.5" }, clicks: ["calc();var t=__detector_stretchResText();document.getElementById('__tbProbe').textContent='DSHIST '+((t===''&&__stretchValid===false)?'OK':'BAD '+t);"], expect: ["DSHIST OK"], ref: "第1批无效输入不进历史/不可复制：负磨耗量 calc 后 __stretchValid=false，结果文本被 ResText 闸门判空（Extras 不记录、复制拦截）；旧版错误提示被记为 0 分「未通过」历史。" },
  { slug: "machinery/estimate-lifespan-bearing", inputs: {loadC:"67", loadP:"5", speed:"1500"}, expect: ["2406.10"], ref: "轴承寿命估算" },
  { slug: "machinery/frequency-17", inputs: {v_m:"200", v_k:"50000", v_f:"25"}, expect: ["2.516 固有频率"], ref: "振动隔振" },
  { slug: "machinery/gear", inputs: {v_fa:"200", v_fb:"150", v_fc:"120"}, expect: ["不满足", "320.00"], ref: "四连杆：200 使最短+最长 320 > 其余和 310 → 不满足 Grashof" },
  { slug: "machinery/gear", inputs: {v_fa:"60", v_fb:"140", v_fc:"110", v_fd:"150"}, expect: ["39.98 最小传动角 (°)", "113.74 最大传动角 (°)"], ref: "四杆传动角排序：cos 越大角越小，γmin=acos(cosMin)=39.98°、γmax=acos(cosMax)=113.74°；旧版把二者标签对调（最小角显示 113.74、最大角显示 39.98）" },
  { slug: "machinery/lifespan-bearing-1", inputs: {v_F:"10000", v_d:"50", v_bd:"1"}, expect: ["4.000 平均压强"], ref: "滑动轴承" },
  { slug: "machinery/lifespan-bearing-1", inputs: {v_F:"4000", v_d:"50", v_bd:"1"}, expect: ["未校核（未填许用值）", "未填写许用 pV"], ref: "第2批 pV 校核分离：载荷改为 4000 N（非默认 5000）且留空许用 pV，只出 pV 数值，判定为「未校核」，不得用固定 10/20 阈值给出满足/超限；旧版 pV≤10 即显示「满足」。" },
  { slug: "machinery/lifespan-bearing-1", inputs: {v_pvAllow:"8"}, expect: ["满足", "许用 8"], ref: "填入许用 pV=8：默认工况 p=2.000 MPa、v≈3.927 m/s、pV≈7.854 ≤8 ⇒ 满足，标签显示所用许用值 8。" },
  { slug: "machinery/lifespan-bearing-1", inputs: {v_pvAllow:"4"}, expect: ["超限"], ref: "许用 pV=4：pV≈7.854 >1.2×4=4.8 ⇒ 超限；超限判定以用户填入的许用值为准。" },
  { slug: "machinery/lifespan-bearing", inputs: {v_C:"45000", v_P:"2500", v_n:"1500"}, expect: ["5832.00 L10寿命"], ref: "滚动轴承寿命" },
  { slug: "machinery/pressure-4", inputs: {v_z:"48", v_m:"2", v_a:"30"}, expect: ["96.000 分度圆直径"], ref: "花键" },
  { slug: "machinery/runhuaxitongsheji", inputs: {v_d:"160", v_l:"80", v_n:"1500"}, expect: ["0.78 比压"], ref: "润滑系统" },
  { slug: "machinery/runhuaxitongsheji", inputs: {v_d:"80", v_l:"80", v_n:"1500", v_w:"10", v_eta:"30", v_psi:"1.5", v_dt:"20", v_type:"thrust"}, expect: ["推力滑动轴承按 d×L 作等效承载面积估算", "推力滑动轴承"], ref: "轴承类型参与计算：推力轴承输出等效面积提示与 PV 许用 8" },
  { slug: "machinery/shusongdaixuanxingjisuan", inputs: {vQ:"200", vL:"100", vAng:"200", vRho:"1.0", vV:"1.6"}, expect: ["倾角须在 0–30° 之间"], ref: "倾角越界拦截：200° 不再输出负提升高度/负功率" },
  { slug: "machinery/shusongdaixuanxingjisuan", inputs: {vQ:"5000", vL:"100", vAng:"10", vRho:"1.0", vV:"1.6"}, expect: ["无匹配标准带宽"], ref: "计算带宽约 2490mm 超标准表上限 2000mm：不再按 100mm 凑整标作推荐规格，提示查厂家规格" },
  { slug: "machinery/shusongdaixuanxingjisuan", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/shusongdaixuanxingjisuan.html','utf8');var ok=h.indexOf('输送带选型计算器根据')>=0&&h.indexOf('，器根据')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SYN '+(ok?'OK':'BAD');"], expect: ["SYN OK"], ref: "摘要主语残缺「器根据」补全；公式框倾角范围与实际 0–30° 校验一致。" },
  { slug: "machinery/pressure-flow-4", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/pressure-flow-4.html','utf8');var ok=h.indexOf('压缩机选型')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SYN '+(ok?'OK':'BAD');"], expect: ["SYN OK"], ref: "压缩机摘要主语残缺「器基于」补全为「本工具基于」。" },
  { slug: "machinery/calc-89", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/calc-89.html','utf8');var ok=h.indexOf('接合面压力')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SYN '+(ok?'OK':'BAD');"], expect: ["SYN OK"], ref: "离合器摘要/深度解析误写法兰螺栓垫片比压，改为摩擦片接合面压力 p=F/[π(D²−d²)/4]。" },
  { slug: "machinery/flow-14", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/flow-14.html','utf8');var ok=h.indexOf('工况负载率(轴功率/额定)')>=0&&h.indexOf('Psh/recMotor')>=0&&h.indexOf('电机负载率')<0&&h.indexOf('比转速 ns（m³/s 口径）')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FM14 '+(ok?'OK':'BAD');"], expect: ["FM14 OK"], ref: "水泵工况负载率按轴功率/电机额定估算（不含安全系数 K）；选型功率单列含 K；比转速标注 m³/s 口径。" },
  { slug: "machinery/strength-7", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/strength-7.html','utf8');var ok=h.indexOf('剪切面数 m=2（铆钉数 n=1 不变）')>=0&&h.indexOf('简化校核')>=0&&h.indexOf('不替代压力容器')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='ST7 '+(ok?'OK':'BAD');"], expect: ["ST7 OK"], ref: "双剪示例区分剪切面数 m 与铆钉数 n；「全面校核」降级为简化校核并注明不替代压力容器/桥梁/起重节点完整验算。" },
  { slug: "machinery/pressure-flow-4", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/pressure-flow-4.html','utf8');var ok=h.indexOf('自由空气量(FAD)')>=0&&h.indexOf('未做自由空气量')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PF4 '+(ok?'OK':'BAD');"], expect: ["PF4 OK"], ref: "压缩机注明输入按进气状态体积流量处理，FAD 与排气状态容积流未做状态换算。" },
  { slug: "machinery/fengjixuanxingjisuan", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/fengjixuanxingjisuan.html','utf8');var li=h.indexOf(\"lastResult='风机选型计算\");var seg=h.slice(li,li+600);var ok=h.indexOf('估算电机(0.5kW档)')>=0&&h.indexOf('推荐电机 (kW)')<0&&h.indexOf('对照厂家电机系列')>=0&&seg.indexOf('对照厂家电机系列与工况核对')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FJ '+(ok?'OK':'BAD');"], expect: ["FJ OK"], ref: "风机 0.5kW 档圆整结果标为估算电机（非保证可采购规格），页面与复制缓存均提示对照厂家电机系列与工况核对。" },
  { slug: "machinery/frequency-17", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/frequency-17.html','utf8');var ok=h.indexOf('单自由度线性弹簧-质量模型')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SYN '+(ok?'OK':'BAD');"], expect: ["SYN OK"], ref: "摘要去掉固有频率重复表述，注明单自由度线性、小阻尼模型适用条件。" },
  { slug: "machinery/torque-motion", inputs: {vF:"70000", vS:"300", vT:"10", vSF:"1.5", vType:"0.7"}, expect: ["无匹配标准档位"], ref: "选型推力 105000N 超标准推力表上限 100000N：旧版按万级凑整虚构 110000N 标作标准推力；现中止推荐并提示查厂商目录" },
  { slug: "machinery/bearing-load", inputs: {fr:"0", fa:"2", xVal:"0.56", yVal:"1.5"}, expect: ["纯轴向", "∞（纯轴向）"], ref: "Fr=0、Fa>0 为纯轴向载荷：旧版把 Fa/Fr 强制记 0 并误判径向为主；现比值记 ∞（纯轴向）、主导判轴向" },
  { slug: "machinery/strength-15", inputs: {v_P:"11", v_n1:"1200", v_z1:"19"}, expect: ["19.05", "1520"], ref: "链传动强度：n1=1200 → p=19.05，F=1000P/v" },
  { slug: "machinery/strength-15", inputs: {v_P:"5.5", v_n1:"960", v_z1:"17", v_z2:"39"}, expect: ["108 链节数 Lp", "1012 实际中心距", "-4 距初选偏差"], ref: "z₁=17/z₂=39、p=25.4：理论约 108.3 节取偶 108 节，反算实际中心距 1012mm（初选 1016，偏差 -4mm）；旧版取整节数后仍保留初选中心距，两项几何不能同时满足" },
  { slug: "machinery/strength-6", inputs: {v_d:"80", v_b:"12", v_h:"8"}, expect: ["49.34 挤压应力"], ref: "铆钉连接" },
  { slug: "machinery/tanhuangsheji", inputs: {v_d:"6", v_dd:"20", v_n:"8"}, expect: ["200.728 弹簧刚度"], ref: "弹簧设计" },
  { slug: "machinery/temp-hardness", inputs: {steelGrade:"custom", maxHrc:"45", temperK:"3", critDia:"15"}, expect: ["33.0 预期硬度"], ref: "热处理：自定义钢种 45-3×(500-150)/100=34.5，×0.9569 截面折减" },
  { slug: "machinery/temp-hardness", inputs: {steelGrade:"custom", maxHrc:"45", temperK:"3", critDia:"0", temperTemp:"500", sectionSize:"20"}, expect: ["临界直径"], ref: "自定义临界直径 0 旧版 val() 兜底 0，ln(截面/0)→∞ 再被下限钳制仍输出硬度；现判 >0 并中止结果与建议。" },
  { slug: "machinery/thread-drive", inputs: {v_d2:"73", v_lead:"7", v_f:"20"}, expect: ["140.286 驱动力矩"], ref: "螺旋传动" },
  { slug: "machinery/thread-drive", inputs: {v_d2:"36.5", v_lead:"7", v_f:"30", v_mu:"0.12", v_muc:"0.12", v_dc:"40"}, expect: ["104.043 N·m（含推力轴承摩擦）"], ref: "下放力矩叠加推力轴承摩擦（674）：F=30 kN、μc=0.12、dc=40 → 螺纹项 30000×18.25×tan(3.349°)≈32043 + 轴承 30000×0.12×40/2=72000 = **104043 N·mm=104.043 N·m**（默认 20 kN/0.1/30 仅 51.362，修复前不含轴承项为 32.043）" },
  { slug: "machinery/thread-drive", inputs: {v_d2:"36.5", v_lead:"30", v_f:"20", v_mu:"0.12", v_muc:"0.1", v_dc:"30"}, expect: ["—（不自锁，载荷会自行下放，必须配置制动器）"], ref: "非自锁文案（674）：导程 30 → λ=14.66°>ρ=6.84°，原同屏先写「不自锁（需制动）」又写「无需外力（重力自锁下放）」；现只提示载荷会自行下放、必须配制动器（默认导程 7 自锁，不含该串）" },
  { slug: "machinery/thread-drive", inputs: {v_d2:"36.5", v_lead:"7", v_f:"20", v_mu:"0.06104573159689137", v_muc:"0.1", v_dc:"30"}, clicks: ["var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='TDCRIT '+((h.indexOf('满足自锁条件，载荷不会自行下落')>=0&&h.indexOf('必须配置制动器')<0&&/下放力矩：[\\d.]+ N·m（含推力轴承摩擦）/.test(h))?'OK':'BAD');"], expect: ["TDCRIT OK"], ref: "674 临界边界：mu=lead/(π·d2)=7/(π×36.5) ⇒ λ=ρ=3.4933°。修复前 isSelfLocking=true(λ<=ρ) 显示「满足自锁」但下放行用 rho>lambda=false 显示「必须配置制动器」，同屏自相矛盾；修复后两处统一 λ<=ρ，临界显示下放力矩数值（=轴承摩擦项）且与自锁判定一致。非临界默认 μ=0.12 不命中该精确串。" },
  { slug: "machinery/thread-drive", inputs: {v_d2:"36.5", v_lead:"7", v_f:"0", v_mu:"0.12", v_muc:"0.1", v_dc:"30"}, expect: ["轴向载荷须大于 0"], ref: "轴向载荷为分子非分母（674）：F=0 原被 guard 误报「「v_f」是本计算的分母，不能为 0」；现按载荷须 >0 拦截并给出正确提示（默认 20 kN 合法）" },
{ slug: "machinery/zhujian-bamoxiedu-sheji", inputs: {v0:"120", v1:"200"}, expect: ["204.19","2.09%"], ref: "v0=120,v1=200 → 高度落 50–200 档取 1.0°、尺寸差 120×tan1°=2.09 mm、上端外径 200+2×2.09=204.19 mm、放大率 2×2.09/200=2.09%（默认 60/200 → 1.0/1.05/202.09/1.05%；交换 200/60 → 1.0/3.49/66.98/11.64%。斜度档位 1.0 三态相同故不作断言，「2.09」被子串于默认态 202.09 亦剔除）" },
{
  "slug": "machinery/xiao-dingwei-lianjie-chicun",
  "inputs": {
    "v0": "50",
    "v1": "100"
  },
  "expect": [
    "25.231", "17.841双销并联直径（mm）"
  ],
  "ref": "销钉直径 d=√(4×50×1000/(π×100))=25.231 mm；双销并联两销各担 F/2，每销直径=d/√2=17.841 mm（修复前误算 2d=50.46）。默认 20/120 得 d=14.567、双销 10.301，注入失败即不命中"},
  { slug: "machinery/analysis-casting", inputs: {vol:"3000", area:"600", rho:"7.8", C:"2.4"}, expect: ["23400.00"], ref: "铸件重量 G = V·ρ = 3,000 × 7.8 = **23,400.00** g（默认 1,000 cm³ × 7.2 得 7,200.00）" },
  { slug: "machinery/detector-159", inputs: {v1:"80", v2:"60", v3:"2", t1:"100", t2:"50", t3:"1"}, expect: ["-20.0%", "1 项低于设计限值"], ref: "刚度 80 低于设计下限 100 → 裕度 (80-100)/100×100% = -20.0%，共 1 项低于限值（默认 120/60/2 与 100/50/1 全满足，不含这两个串）" },
  { slug: "machinery/detector-159", inputs: {v3:"-1"}, expect: ["实测值不得为负"], ref: "第2批负实测值拦截：疲劳寿命 -1×10⁶ 次旧版按 -1≥1 判「低于限值」仍出表格；修复后负实测值判无效并提示，不出满足/低于结论。" },
  { slug: "machinery/detector-159", inputs: {v3:"-1"}, clicks: ["calc();var t=__detector_159ResText();document.getElementById('__tbProbe').textContent='D159H '+((t===''&&__s159Valid===false)?'OK':'BAD '+t);"], expect: ["D159H OK"], ref: "无效态不进历史、不可复制：负疲劳寿命后 __s159Valid=false，ResText 闸门判空（Extras 不记录、复制拦截）。" },
  { slug: "machinery/detector-134", inputs: {v1:"12", v2:"250", v3:"0.06", lo1:"15", lo2:"200", hi3:"0.1"}, expect: ["-20.0%", "1 项不满足设计限值"], ref: "断裂强力 12 < 下限 15 → 裕度 (12-15)/15×100% = -20.0%，共 1 项不满足（默认 18/250/0.06 与 15/200/0.1 全满足，不含这两个串）" },
  { slug: "machinery/detector-stretch", inputs: {v1:"0.1", v2:"18", v3:"1.2", hi1:"0.08", lo2:"20", lo3:"1"}, expect: ["-25.0%", "2 项不满足设计限值"], ref: "磨耗量 0.1 > 上限 0.08 → 裕度 (0.08-0.1)/0.08×100% = -25.0%；拉伸强度 18 < 下限 20 → -10.0%；共 2 项不满足（默认 0.06/22/1.2 与 0.08/20/1 全满足）" },
  { slug: "machinery/detector-hardness-torque", inputs: {v1:"130", v2:"31", v3:"0.08", lo1:"80", hi1:"120", lo2:"28", hi2:"34", lo3:"-0.05", hi3:"0.05"}, expect: ["-30.0%", "-8.3%", "2 项不满足设计限值"], ref: "双侧公差：偏差 0.08 越上侧，span=0.10，上侧裕度 (0.05-0.08)/0.10=-30.0%；扭矩 130 越上侧，(120-130)/120=-8.3%；共 2 项不满足。" },
  { slug: "machinery/detector-hardness-torque", inputs: {v1:"-0.5"}, expect: ["请输入有效的实测值"], ref: "扭矩/硬度为物理量，负实测值仍拦截；尺寸偏差已放开为有符号（见下条）。" },
  { slug: "machinery/detector-hardness-torque", inputs: {v1:"100", v2:"31", v3:"-0.02", lo1:"80", hi1:"120", lo2:"28", hi2:"34", lo3:"-0.05", hi3:"0"}, expect: ["40.0%", "3 项均满足设计限值"], ref: "有符号偏差 -0.02 在 -0.05~0 内：span=0.05，下侧裕度 (-0.02+0.05)/0.05=60%、上侧 (0+0.02)/0.05=40%，取较小 40.0%；旧版负偏差被判非法。" },
  { slug: "machinery/detector-pressure-torque", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/detector-pressure-torque.html','utf8');var ok=h.indexOf('PN160')>=0&&h.indexOf('1.6 MPa')>=0&&h.indexOf('PN16）')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PNX '+(ok?'OK':'BAD');"], expect: ["PNX OK"], ref: "PN16≈1.6MPa、16MPa 对应 PN160；旧 FAQ 把 16MPa 举例为 PN16。固定阈值标注为演示，非通用标准。" },
  { slug: "machinery/power-voltage", inputs: {torque:"100", speed:"501", volt:"380", sf:"1.2"}, expect: ["600", "16.5%", "转差率"], ref: "501rpm 配 10 极同步 600，转差率 (600-501)/600=16.5%>6%，提示需复核/变频；旧版仅按同步转速高于输入即直接推荐标准异步电机。" },
  { slug: "machinery/detector-155", inputs: {v1:"3.5", v2:"25", v3:"3", hi1:"2.8", lo2:"5", hi2:"20", hi3:"5"}, expect: ["-25.0%", "2 项不满足设计限值"], ref: "振动速度 3.5 > 上限 2.8 → 裕度 (2.8-3.5)/2.8×100% = -25.0%；游隙 25 > 上限 20 → 上侧裕度 (20-25)/20×100% = -25.0%；共 2 项不满足（默认 2.0/12/3 与 2.8/5~20/5 全满足）" },
  { slug: "machinery/detector-134", inputs: {v1:"18", v2:"250", v3:"-1"}, expect: ["请输入有效的实测值"], ref: "负实测值拦截（670）：磨耗量 -1 g 物理不可能，按 ≤0.1 判原本会「合格」；现直接输出无效提示并中止（默认 0.06 合法，不含该串）" },
  { slug: "machinery/detector-155", inputs: {v1:"-1", v2:"12", v3:"3"}, expect: ["请输入有效的实测值"], ref: "负实测值拦截（670）：振动速度 -1 mm/s 按 ≤2.8 原本判「合格」；现判为无效输入（默认 2.0 合法，不含该串）" },
  { slug: "machinery/detector-155", inputs: { v1:"2.0", v2:"12", v3:"3", hi1:"2.8", lo2:"0", hi2:"20", hi3:"5" }, expect: ["下限为 0，下侧百分比裕度不适用", "40.0%"], ref: "第1批零下限合法：游隙 0~20 μm、实测 12 μm，下限为 0 时下侧 (12-0)/0 除零不计算，仅按上侧 (20-12)/20=40.0% 给裕度并标注下侧不适用；旧版 lo<=0 直接拦截。" },
  { slug: "machinery/detector-155", inputs: { v2:"0", lo2:"0" }, expect: ["下限为 0，下侧百分比裕度不适用", "3 项均满足设计限值"], ref: "边界：实测游隙 0 落在 0~20 μm 内判满足；上侧裕度 (20-0)/20=100.0%。" },
  { slug: "machinery/detector-155", inputs: { lo2:"-1" }, expect: ["请输入有效的实测值"], ref: "负下限仍拦截：游隙下限 -1 μm 不合法。" },
  { slug: "machinery/lifespan-20", inputs: {vClass:"p4", vC:"20", vP:"3", vN:"5000", vD:"40", vLube:"grease"}, expect: ["200.00k"], ref: "内径 40mm × 5000rpm → dn = **200.00k** mm·rpm（默认 25mm 得 125.00k，不含 200.00k；仅保留随 vD 变化的数值锚，避免 label 常驻造成逃生）" },
  { slug: "machinery/lifespan-20", inputs: {vClass:"p4", vC:"10", vP:"10", vN:"1000", vD:"25", vLube:"grease"}, expect: ["1.00 L10寿命"], ref: "C=P 时 L10=(C/P)³×10⁶=10⁶ 转=1.00 百万转；旧版转数乘 1e6 后又按 M 缩写显示、标签仍写百万转，现数值与「百万转」单位配对" },
  { slug: "machinery/taocizhouchengshoumingjisuan", inputs: {vC:"10", vP:"10", vN:"1000", vType:"3"}, expect: ["1.00 L10 寿命"], ref: "C=P 时 L10=10⁶ 转=1.00 百万转；旧版转数乘 1e6 后 fmt 加 M 缩写、标签仍写百万转，现数值与百万转单位配对" },
  { slug: "machinery/speed-26", inputs: {v0:"18", v1:"1450", v2:"2", v3:"2"}, expect: ["9.3", "19.3"], ref: "18kW×速度系数1.0 ÷ (kz=21/19 × ks=1.75) → 折算需求 **9.3** kW，08A 折算额定 10×1.105×1.75 = **19.3** kW（默认 5.5kW/960rpm/单排 得 6.1/8.9，不含这两个串）" },
  { slug: "machinery/speed-26", inputs: {v0:"400", v1:"960", v2:"1", v3:"1"}, expect: ["447.1", "223.7", "超出 06B~24A"], ref: "400kW 折算需求 **447.1** kW > 24A 折算额定 **223.7** kW → 页面明确提示「超出 06B~24A」，不再静默按 24A 通过（默认不含该串）" },
  { slug: "machinery/speed-26", inputs: {v0:"5.5", v1:"1000", v2:"2", v3:"1"}, expect: ["35", "486 大链轮转速", "实际传动比 2.06"], ref: "z₁=17、目标 i=2 → z₂ 取整奇数 35；实际比 35/17=2.06，n₂=1000×17/35=485.7≈486 rpm（旧版按目标比算 500 rpm，与齿数不符）" },
  { slug: "machinery/analysis-casting", inputs: {vol:"3000", area:"600", rho:"7.8", C:"2.4"}, expect: ["60.0"], ref: "凝固时间 t = C·M² = 2.4 × (3,000/600)² = 2.4 × 25 = **60.0** s（模数 M = 5.000 cm；默认 t = 12.5 s）" },
  { slug: "machinery/torque-1", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/torque-1.html','utf8');var ok=h.indexOf('本页不做热功率/热平衡校核')>=0&&h.indexOf('按额定输出扭矩与热功率校核')<0&&h.indexOf('pV 超限：')<0;document.getElementById('__tbProbe').textContent='TC1 '+(ok?'OK':'BAD');"], expect: ["TC1 OK"], ref: "第3批宣称降级（源码守卫，桩内静态文案不可物化，真机由探针覆盖）：页面说明明确本页不做热功率校核；旧版 formula-desc 宣称「按额定输出扭矩与热功率校核」、推荐语直写「pV 超限」，但未输入散热参数、未计算热平衡。" },
  { slug: "machinery/analysis-casting", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/analysis-casting.html','utf8');var ok=h.indexOf('给定铸件体积、表面积、金属密度与凝固系数')>=0&&h.indexOf('箱体')<0&&h.indexOf('刚度与变形')<0&&h.indexOf('刚度校核')<0;document.getElementById('__tbProbe').textContent='AC '+(ok?'OK':'BAD');"], expect: ["AC OK"], ref: "第3批标题描述纠正（源码守卫，桩内静态文案不可物化，真机由探针覆盖）：页面介绍与实际浇注重量/凝固时间计算一致；旧版 title/描述误称「箱体焊接、铸造与刚度分析/刚度与变形」，参考表误挂「刚度校核」行。" },
  { slug: "machinery/flow-itinerary", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/flow-itinerary.html','utf8');var ok=h.indexOf('未计机械效率')>=0&&h.indexOf('未计泄漏与容积效率')>=0&&h.indexOf('理论推力 (kN)')>=0&&h.indexOf('理论拉力 (kN)')>=0&&h.indexOf('理论推程流量 (L/min)')>=0&&h.indexOf('>推力 (kN)<')<0;document.getElementById('__tbProbe').textContent='FIT '+(ok?'OK':'BAD');"], expect: ["FIT OK"], ref: "第4批假设披露（源码守卫）：理论推力/拉力/流量就地标注未计机械效率、密封摩擦、背压与泄漏，结果卡冠以「理论」；旧版只给名义值，注意事项虽提效率但公式与结果未披露假设口径。" },
  { slug: "machinery/flow-itinerary", inputs: {dCyl:"63", dRod:"32", stroke:"300", press:"8", time:"3"}, expect: ["理论推力 (kN)", "理论拉力 (kN)", "理论推程流量 (L/min)"], ref: "非默认注入（D63/杆32/行程300/8MPa/3s）下结果卡标签仍为理论口径；旧版标签为「推力/拉力/推程流量」未冠理论。" },
  { slug: "machinery/area-dosage-1", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/area-dosage-1.html','utf8');var ok=h.indexOf('actualVol*1.3')<0&&h.indexOf('v_rho')>=0&&h.indexOf('actualVol*rho')>=0&&h.indexOf('未填密度')>=0;document.getElementById('__tbProbe').textContent='AD1S '+(ok?'OK':'BAD');"], expect: ["AD1S OK"], ref: "第4批密度可选（源码守卫）：质量不再按固定 1.3 计算，新增可选密度输入，留空只给体积、质量卡标「未填密度」；旧版 theoMass=actualVol×1.3 固定密度且结果/复制不标明口径。" },
  { slug: "machinery/detector-194", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/detector-194.html','utf8');var ok=h.indexOf('连续运行 8 年、间歇运行 6 年、备用状态 10 年、频繁启停 5 年')>=0&&h.indexOf('使用年限 &gt; 8 年')<0&&h.indexOf('使用年限&gt;8 年')<0&&h.indexOf('使用年限&gt;8')<0;document.getElementById('__tbProbe').textContent='D194 '+(ok?'OK':'BAD');"], expect: ["D194 OK"], ref: "第4批阈值口径对齐（源码守卫）：决策规则按运行模式披露实际阈值 8/6/10/5 年；旧版公式框/方法/算例/注意事项一律写固定 >8 年，与代码 life=run===4?5:run===2?6:run===3?10:8 不符。" },
  { slug: "machinery/analysis-lifespan", inputs: {rt:"5000", nf:"25", mt:"50", tv:"200"}, expect: [ "0.00500 次/h" ], ref: "MTBF = 总运行 5,000 h ÷ 故障 25 次 = **200.00** h（默认 8,760/22 得 398.18）" },
  { slug: "machinery/analysis-lifespan", inputs: {rt:"5000", nf:"25", mt:"50", tv:"200"}, expect: ["36.79%"], ref: "可靠度 R(200) = e^(−t/MTBF) = e^(−200/200) = **36.79%**；累计失效概率 63.21% 与之相加为 100%" },
  { slug: "machinery/analysis-lifespan", inputs: {rt:"8760", nf:"22", mt:"-66", tv:"500"}, expect: ["累计维修时间须在 0 与总运行时间之间"], ref: "负维修时间拦截（672）：原按 mt=-66 得 MTTR -3.00 h、可用度 100.76%；现标红中止（默认 mt=66 合法，不含该串）" },
  { slug: "machinery/analysis-lifespan", inputs: {rt:"8760", nf:"22", mt:"9000", tv:"500"}, expect: ["累计维修时间须在 0 与总运行时间之间"], ref: "维修时间上限拦截（672）：累计维修 9,000 h > 总运行 8,760 h 物理不可能，MTTR 会大于 MTBF；现标红中止" },
  { slug: "machinery/analysis-lifespan", inputs: {rt:"8760", nf:"0.5", mt:"66", tv:"500"}, expect: ["故障次数须为正整数"], ref: "故障次数须为正整数（672）：0.5 次故障无统计意义，原按 0.5 次参与 MTBF=17,520 h；现标红中止" },
  { slug: "machinery/calc-gear", inputs: {module:"3", teeth:"16", pressure:"20"}, expect: ["48.0000"], ref: "分度圆 d = m·z = 3 × 16 = **48.0000** mm（默认 2×20 得 40.0000）" },
  { slug: "machinery/calc-gear", inputs: {module:"3", teeth:"16", pressure:"20"}, expect: ["54.0000"], ref: "齿顶圆 da = d + 2hₐ = 48 + 2×1×3 = **54.0000** mm；齿根圆 df = 48 − 2×1.25×3 = 40.5000，与 da 相差恰为一个全齿高" },
  { slug: "machinery/analysis-casting", inputs: {vol:"1000", area:"400", rho:"-5", C:"2.0"}, expect: ["体积、表面积、密度与凝固系数均须为正数"], ref: "986 负值守卫：密度 -5 旧版算出 -5000.00 g 并照常输出，修复后非正值拦截。" },
  { slug: "machinery/calc-89", inputs: {v_D:"200", v_d:"120", v_mu:"0.25", v_F:"2000", v_z:"2.5", v_n:"1500"}, expect: ["摩擦面数须为正整数"], ref: "986 整数守卫：摩擦面数 2.5 旧版接受并乘进扭矩，修复后非整数拦截。" },
  { slug: "machinery/calc-gear", inputs: {module:"2", teeth:"20", pressure:"90", helix:"0", haCoef:"1", cCoef:"0.25"}, expect: ["压力角须在 0 到 90 度之间"], ref: "986 角度守卫：α=90 旧版只标红不中止仍输出 db=0/pb=0，修复后提前拦截。" },
  { slug: "welding/calc-weld", inputs: {plateThk:"10", weldSize:"8", weldLen:"200", load:"40", weldMat:"E50"}, expect: ["5.66"], ref: "角焊缝喉厚 a = 0.707 K = 0.707 × 8 = **5.66** mm（默认 6 ⇒ 4.24）" },
  { slug: "welding/calc-weld", inputs: {plateThk:"10", weldSize:"8", weldLen:"200", load:"40", weldMat:"E50"}, expect: ["1131.20"], ref: "有效面积 A = a·L = 5.66 × 200 = **1131.20** mm²（默认 424.20）。页面先按 0.707K 四舍五入到 5.66 再乘全长，与一步相乘 1131.37 有 0.17 的舍入差 ⇒ 锚取页面值" },
  { slug: "machinery/calc-200", inputs: {pload:"1200", nVal:"1450", eff:"90"}, expect: ["1333.33", "超出 IEC 标准功率表上限"], ref: "所需功率 P = 1200 ÷ 0.9 = **1333.33** kW > 630 kW → 只输出所需功率与「超出 IEC 标准功率表上限」，不再推荐 630 kW 电机、不再给额定转矩/裕量（默认 7.5/90% 得 8.33 kW、推荐 11 kW，不含这两个串）" },
  { slug: "machinery/calc-200", inputs: {pload:"7.5", nVal:"1450", eff:"120"}, expect: ["传动效率不得超过 100%"], ref: "效率 120% 越界拦截（671）：原按 η=120 得所需 6.25 kW、推荐 7.5 kW、判「裕量合适」，与物理不符；现直接报错中止（默认 90% 合法，不含该串）" },
  { slug: "machinery/zhineng-wurenyugaoxiaoduibijisuanqi", inputs: {v0:"90", v1:"70", v2:"95"}, expect: ["无人化路线优先", "37.3%"], ref: "三路线评分（673）：合计 255，无人化 95 最高 → 「无人化路线优先」，权重 95/255 = **37.3%**；默认 88/80/75 时智能优先且权重 36.2%，不含这两个串" },
  { slug: "machinery/zhineng-wurenyugaoxiaoduibijisuanqi", inputs: {v0:"80", v1:"80", v2:"80"}, expect: ["智能/无人化/高效路线优先"], ref: "三项并列最高（673）：应同时列出三条路线，不再只按 A>B 判「高效路线优先」（默认 88/80/75 不含该串）" },
  { slug: "machinery/zhineng-wurenyugaoxiaoduibijisuanqi", inputs: {v0:"50", v1:"-50", v2:"0"}, expect: ["评分须为 0–100 的数值，且三项不能同时为 0"], ref: "负评分与合计为 0 拦截（673）：原 A+B=0 时占比出 Infinity，同屏仍给「智能路线优先」；现标红中止（默认合法，不含该串）" },
  { slug: "machinery/thread-recognize", inputs: {diameter:"20", pitch:"2.5", threadAngle:"60"}, expect: ["10.2"], ref: "英制换算 TPI = 25.4 ÷ 螺距 2.5 = **10.2** 牙/in（默认 M10×1.5 得 16.9）" },
  { slug: "machinery/thread-4", inputs: {v0:"M11", v1:"carbon"}, expect: ["无默认粗牙螺距"], ref: "M11 不在粗牙螺距表内：旧版 pitch=null 仍继续生成进给/切深；现要求明确填写螺距并中止，不再输出不可靠工艺数据" },
  { slug: "machinery/thread-4", inputs: {v0:"M10×0", v1:"carbon"}, expect: ["无法解析螺纹规格"], ref: "F86：显式零螺距不得被当作缺省替换为粗牙 1.5；无效螺距按规格解析失败处理。" },
  { slug: "machinery/thread-4", inputs: {v0:"M10×1.5mm", v1:"carbon"}, expect: ["无法解析螺纹规格"], ref: "F86：规格正则须完整锚定，尾部多余文本不再被忽略后照常计算。" },
  { slug: "machinery/thread-recognize", inputs: {diameter:"20", pitch:"2.5", threadAngle:"60"}, expect: ["17.294"], ref: "小径 d₁ = 外径 20 − 1.0825 × 螺距 2.5 = 20 − 2.70625 = **17.294** mm（默认 M10 得 8.376）" },
  {"slug": "machinery/stretch", "inputs": {"wireDia": "3.5", "coilDia": "16", "activeCoils": "10"}, "expect": ["4.571 弹簧指数 C 1.345 Wahl系数 Kw 19.500 外径 D₂ (mm) 12.500 内径 D₁ (mm)", "36.178 弹簧刚度 k (N/mm) 1534.014 最大载荷 Fmax (N) 42.401 最大变形 δmax (mm)", "⚠️ 最大变形量超过可用行程（L₀-Lb=-2.000mm），弹簧可能被压并。", "✓ 弹簧指数 C=4.571 在推荐范围 4~16 内。"], "ref": "独立复算（碳素弹簧钢丝 G=79 GPa、τ=560 MPa，G 先 ×1000 转 MPa）：C = 16/3.5 = 4.571；Kw = (4×4.571−1)/(4×4.571−4) + 0.615/4.571 = 17.284/14.284 + 0.1346 = 1.3449 ⇒ 1.345；D₂ = 16+3.5 = 19.5、D₁ = 16−3.5 = 12.5；k = 79000×3.5⁴/(8×16³×10) = 79000×150.0625/327,680 = 11,854,937.5/327,680 = 36.178 N/mm；Fmax = 560×π×42.875/(8×1.3449×4.571) = 75,398.5/49.180 = 1534.01 N；δmax = 1534.014/36.178 = 42.401 mm。默认态（d=2、D=12、n=8）为 C=6.000、Kw=1.252、k=11.429、Fmax=234.104、δmax=20.483，四组锚均不命中。注：t 与 Lb 两项页面算法与常规 (n+1)d / (n+1.5)d+d 不同，故不作锚。材料默认 carbon 未变，不锚「材料」相关串（判别器保留 clicks，见 §10.5）。"},
  {"slug": "machinery/stretch", "inputs": {"wireDia": "2.5", "coilDia": "10", "activeCoils": "12", "freeLen": "55"}, "clicks": ["document.getElementById('springMat').value='304';calc();"], "expect": ["4.000 弹簧指数 C 1.404 Wahl系数 Kw 12.500 外径 D₂ (mm) 7.500 内径 D₁ (mm)", "29.704 弹簧刚度 k (N/mm) 480.820 最大载荷 Fmax (N) 16.187 最大变形 δmax (mm)", "⛔ 长径比 5.500 > 4，压缩弹簧易发生屈曲失稳，建议加导向杆或减小自由长度。"], "ref": "独立复算（304 不锈钢 G=73 GPa、τ=440 MPa）：C = 10/2.5 = 4.000；Kw = 15/12 + 0.15375 = 1.40375 ⇒ 1.404；D₂ = 12.5、D₁ = 7.5；k = 73000×39.0625/(8×1000×12) = 2,851,562.5/96,000 = 29.704 N/mm；Fmax = 440×π×15.625/(8×1.40375×4) = 21,598.9/44.92 = 480.82 N；δmax = 480.820/29.704 = 16.187 mm；长径比 L₀/D = 55/10 = 5.5 > 4 ⇒ 触发屈曲警告。与上一例互为对照：换材料（G 79→73、τ 560→440，k 36.178→29.704、Fmax 1534→481 全部随之变）、换规格、并跨「长径比 ≤4 安全 / >4 屈曲」两分支。材料切换走 clicks（select 桩无 option selected）；仅锚随 inputs+G 变化的 k/Fmax/δmax，不锚 C 相关的静态推荐区间串。默认态不命中。"},
  {"slug": "machinery/stretch", "inputs": {"wireDia": "2", "coilDia": "12", "activeCoils": "8", "freeLen": "40"}, "clicks": ["document.getElementById('springMat').value='custom';document.getElementById('G').value='-5';document.getElementById('tauAllow').value='560';calc();"], "expect": ["有限正数"], "ref": "自定义材料 G=-5 旧版按负剪切模量算出负刚度；现要求 G、τ 均为有限正数，否则中止并清派生结论。"},
  {"slug": "machinery/stretch", "inputs": {"wireDia": "2", "coilDia": "12", "activeCoils": "8", "freeLen": "40"}, "clicks": ["document.getElementById('springMat').value='custom';document.getElementById('G').value='79';document.getElementById('tauAllow').value='';calc();"], "expect": ["有限正数"], "ref": "自定义 τ 留空旧版 val() 兜底为 0 参与计算；现判空并中止。"},
  { slug: "machinery/strength-7", inputs: {v_d:"10", v_t:"12", v_n:"4", v_w:"120", v_f:"150", v_tau:"100", v_sigc:"250", v_sigt:"180"}, expect: ["477.46", "312.50", "156.25", "12.1%", "不合格"], ref: "铆缝强度（8 字段全注入）：d=10 t=12 n=4 w=120 F=150 τ=100 σc=250 σt=180 → As=314.16 τ=477.46 σc=312.50 σt=156.25 F_min=31.42kN η=12.1% 不合格（默认 d=16 t=10 n=4 w=120 F=60 τ=90 σc=210 σt=140 → 43.1%/74.60/93.75/107.14/偏低，均不命中）。校验 valid 要求 w>n·d（120>40 满足）。锚全部为随输入变化的结果值，规避输入回显；「剪切控制」为默认/注入共有（恒 F_shear 最弱）故不锚。" },
  { slug: "machinery/strength-7", inputs: {v_d:"16", v_t:"10", v_n:"4", v_w:"120", v_f:"0", v_tau:"90", v_sigc:"210", v_sigt:"140", v_m:"1"}, expect: ["0.00 剪切应力 τ (MPa)", "安全裕度：剪切 —"], ref: "零载荷合法（F 是分子非分母）：F=0 时三项应力 0.00MPa，安全裕度无定义显示 —，不再被「分母不能为 0」拦截" },
  { slug: "machinery/strength-7", inputs: {v_d:"16", v_t:"10", v_n:"4", v_w:"120", v_f:"60", v_nr:"1.5", v_tau:"90", v_sigc:"210", v_sigt:"140"}, expect: ["请输入有效参数"], ref: "每排铆钉数必须为正整数：nrow=1.5 非法，中止计算且不清空可复制结果为旧值" },
  { slug: "machinery/tolerance", inputs: {v_d:"40"}, expect: ["0.0494 最大间隙 (mm)", "0.0088 最小间隙 (mm)"], ref: "基孔制 H7/g6 间隙配合：v_d=40 → 最大间隙 0.0494、最小间隙 0.0088（默认 v_d=50 → 0.0500/0.0095，不命中）。注：「配合公差 (mm)」=孔IT7+轴IT6，D=40/50 同处一级公差区恒为 0.0406，不随 v_d 变 ⇒ 不锚（否则成逃生项）。锚结果值+单位，规避输入 40 回显。" },
  { slug: "machinery/tolerance", inputs: {v_d:"50", v_fit:"JS7/js7"}, expect: ["ES=0.0125","EI=-0.0125","es=0.0125","ei=-0.0125"], ref: "JS7/js7 对称公差带（D=50，IT7≈25.0μm）：孔 JS7 与轴 js7 均应在零线两侧 ±IT/2，即 ES/es=+0.0125、EI/ei=-0.0125mm；旧版整体偏正（ES/es=0.0375、EI/ei=0.0125）" },
  { slug: "machinery/tolerance-1", inputs: {v_d:"80"}, expect: ["0.0080 公差值 (mm)", "8.00 公差值 (μm)"], ref: "形位公差查表：v_d=80（直径 ≤80mm 查表档）→ 圆度/圆柱度 7 级中等级，公差值 0.0080mm / 8.00μm（默认 v_d=50 → 0.0070/7.00，不命中）。锚结果值+单位，规避输入 80 回显。" },
  { slug: "machinery/zhineng-wurenyugaoxiaoduibijisuanqi", inputs: {v0:"90", v1:"60"}, expect: ["30 综合差距", "40.0% 智能权重占比"], ref: "三路线评分（673 起新增无人化评分，未注入时取页面默认 75）：v0=90 v1=60 v2=75 → 综合差距 30、智能权重 90/225 = 40.0%（默认 88/80/75 → 13/36.2%，不命中）。锚合成结果，规避输入回显。" },
  {
    "slug": "machinery/analysis-casting",
    "inputs": {
      "vol": "42",
      "area": "42",
      "rho": "42",
      "C": "42"
    },
    "expect": [
      " = C·M²： 42.0 s（0.70"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vol\":\"42\",\"area\":\"42\",\"rho\":\"42\",\"C\":\"42\"}，输出区含「 = C·M²： 42.0 s（0.70」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/area-dosage-1",
    "inputs": {
      "v_area": "42",
      "v_dft": "42",
      "v_vs": "42",
      "v_te": "42"
    },
    "expect": [
      "42\n42\n42\n42\n10.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_area\":\"42\",\"v_dft\":\"42\",\"v_vs\":\"42\",\"v_te\":\"42\"}，输出区含「42\n42\n42\n42\n10.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/banjinzhewanzhankai",
    "inputs": {
      "v_t": "42",
      "v_ang": "42",
      "v_r": "42",
      "v_k": "42",
      "v_a": "42",
      "v_b": "42",
      "v_mat": "0.42"
    },
    "expect": [
      " 材料 K=0.42，板厚 42mm，角度 42°，内圆角 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_t\":\"42\",\"v_ang\":\"42\",\"v_r\":\"42\",\"v_k\":\"42\",\"v_a\":\"42\",\"v_b\":\"42\",\"v_mat\":\"0.42\"}，输出区含「 材料 K=0.42，板厚 42mm，角度 42°，内圆角 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/calc-64",
    "inputs": {
      "basic": "42",
      "holeES": "42",
      "holeEI": "42",
      "shaftes": "42",
      "shaftei": "42",
      "preset": "25,0,0,-6"
    },
    "expect": [
      ") 最大极限尺寸 42.0250 mm 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"basic\":\"42\",\"holeES\":\"42\",\"holeEI\":\"42\",\"shaftes\":\"42\",\"shaftei\":\"42\",\"preset\":\"25,0,0,-6\"}，输出区含「) 最大极限尺寸 42.0250 mm 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/analysis-lifespan",
    "inputs": {
      "rt": "42",
      "nf": "42",
      "mt": "42",
      "tv": "42"
    },
    "expect": [
      "h 固有可用度： 50.00% 故障率： 1.00000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rt\":\"42\",\"nf\":\"42\",\"mt\":\"42\",\"tv\":\"42\"}，输出区含「h 固有可用度： 50.00% 故障率： 1.00000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/calc-89",
    "inputs": {
      "v_D": "42",
      "v_d": "42",
      "v_mu": "42",
      "v_F": "42",
      "v_z": "42",
      "v_n": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n请检查输入：外径须大于内径，摩擦面数须为正整数，各值须为正数\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_D\":\"42\",\"v_d\":\"42\",\"v_mu\":\"42\",\"v_F\":\"42\",\"v_z\":\"42\",\"v_n\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n请检查输入：外径须大于内径，各值须为正数\n暂…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/calc-gear-1",
    "inputs": {
      "v_m": "42",
      "v_z": "42",
      "v_a": "42"
    },
    "expect": [
      " df (mm) 1310.907"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_m\":\"42\",\"v_z\":\"42\",\"v_a\":\"42\"}，输出区含「 df (mm) 1310.907」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/calc-gear-3",
    "inputs": {
      "v_sm": "42",
      "v_sz": "42",
      "v_sa": "42",
      "v_hmn": "42",
      "v_hz": "42",
      "v_hb": "42",
      "v_ha": "42",
      "v_bm": "42",
      "v_bz1": "42",
      "v_bz2": "42",
      "v_type": "helical"
    },
    "expect": [
      ")\n暂无计算记录\n42\n42\n42\n42\n42\n42\n💡 斜齿：d=mn·z/cosβ；da=d+2mn；df=d-2.5mn；当量齿数 zv=z/cos³β"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_sm\":\"42\",\"v_sz\":\"42\",\"v_sa\":\"42\",\"v_hmn\":\"42\",\"v_hz\":\"42\",\"v_hb\":\"42\",\"v_ha\":\"42\",\"v_bm\":\"42\",\"v_bz1\":\"42\",\"v_bz2\":\"42\",\"v_type\":\"helical\"}，输出区含「)\n暂无计算记录\n42\n42\n42\n42\n42\n42\n💡 斜齿：d=mn·z/…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/calc-gear",
    "inputs": {
      "module": "42",
      "teeth": "42",
      "pressure": "42",
      "helix": "42",
      "haCoef": "42",
      "cCoef": "42"
    },
    "expect": [
      " s (mm) 187.6 不根切最少齿数 ⚠️ 当前齿数 42 小于不根切最少齿数 187.6，标准齿轮将发生根切，建议采用变位齿轮。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"module\":\"42\",\"teeth\":\"42\",\"pressure\":\"42\",\"helix\":\"42\",\"haCoef\":\"42\",\"cCoef\":\"42\"}，输出区含「 s (mm) 187.6 不根切最少齿数 ⚠️ 当前齿数 42 小于不根切最少…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/calc-lifespan-belt",
    "inputs": {
      "D1": "42",
      "D2": "42",
      "center": "42",
      "n1": "42",
      "power": "42",
      "beltType": "flat"
    },
    "expect": [
      "（≥150°）。 ⚠️ 带速 0.09 m/s 偏低（建议5~25m/s），有效拉力较大。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"D1\":\"42\",\"D2\":\"42\",\"center\":\"42\",\"n1\":\"42\",\"power\":\"42\",\"beltType\":\"flat\"}，输出区含「（≥150°）。 ⚠️ 带速 0.09 m/s 偏低（建议5~25m/s），有效…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/calc-strength",
    "inputs": {
      "diameter": "42",
      "sb": "42",
      "ss": "42",
      "torque": "42",
      "bending": "42",
      "innerDia": "42",
      "material": "45"
    },
    "expect": [
      "σb (MPa) ✓ 扭转刚度满足一般要求（许用 ≤0.5°/m）。\n600\n355\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"diameter\":\"42\",\"sb\":\"42\",\"ss\":\"42\",\"torque\":\"42\",\"bending\":\"42\",\"innerDia\":\"42\",\"material\":\"45\"}，输出区含「σb (MPa) ✓ 扭转刚度满足一般要求（许用 ≤0.5°/m）。\n600\n3…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "welding/calc-weld",
    "inputs": {
      "plateThk": "42",
      "weldSize": "42",
      "weldLen": "42",
      "load": "42",
      "sb": "42",
      "weldMat": "E50"
    },
    "expect": [
      "42\n42\n42\n42\nE50\n角焊缝计算结果 29.69"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"plateThk\":\"42\",\"weldSize\":\"42\",\"weldLen\":\"42\",\"load\":\"42\",\"sb\":\"42\",\"weldMat\":\"E50\"}；材料选 E50 时自定义 σb 字段在隐藏行内不回显，输出区含「42\n42\n42\n42\nE50\n角焊缝计算结果 29.69」（喉厚 a=0.707×42=29.69）；默认态不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/drive-2",
    "inputs": {
      "z1": "42",
      "z2": "42",
      "module": "42",
      "q": "42",
      "mu": "42",
      "matPair": "bronze_dry"
    },
    "expect": [
      "裕度 (ρ-γ) ✓ 效率 85.19% 较高，适合动力传动。 ⚠️ 导程角 45.00° 偏大，加工困难。\n0.08"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"z1\":\"42\",\"z2\":\"42\",\"module\":\"42\",\"q\":\"42\",\"mu\":\"42\",\"matPair\":\"bronze_dry\"}，输出区含「裕度 (ρ-γ) ✓ 效率 85.19% 较高，适合动力传动。 ⚠️ 导程角 4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/estimate-gravity",
    "inputs": {
      "density": "42",
      "plateL": "42",
      "plateW": "42",
      "plateH": "42",
      "cylD": "42",
      "cylL": "42",
      "tubeOD": "42",
      "tubeID": "42",
      "tubeL": "42",
      "boxL": "42",
      "boxW": "42",
      "boxH": "42",
      "boxT": "42",
      "sphD": "42",
      "coneD": "42",
      "coneH": "42",
      "shape": "cylinder",
      "material": "castiron"
    },
    "expect": [
      " Zc (mm) 418.96 g 总质量\n7.2\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"density\":\"42\",\"plateL\":\"42\",\"plateW\":\"42\",\"plateH\":\"42\",\"cylD\":\"42\",\"cylL\":\"42\",\"tubeOD\":\"42\",\"tubeID\":\"42\",\"tubeL\":\"42\",\"boxL\":\"42\",\"boxW\":\"42\",\"boxH\":\"42\",\"boxT\":\"42\",\"sphD\":\"42\",\"coneD\":\"42\",\"coneH\":\"42\",\"shape\":\"cylinder\",\"material\":\"castiron\"}，输出区含「 Zc (mm) 418.96 g 总质量\n7.2\n42\n42\n42\n42\n42…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/energy-2",
    "inputs": {
      "v_J": "42",
      "v_n1": "42",
      "v_n2": "42",
      "v_t": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_J\":\"42\",\"v_n1\":\"42\",\"v_n2\":\"42\",\"v_t\":\"42\"}，输出区含「42\n42\n42\n42\n0.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/frequency-17",
    "inputs": {
      "v_m": "42",
      "v_k": "42",
      "v_f": "42",
      "v_z": "42"
    },
    "expect": [
      " fn (Hz) 263.894 频率比 r 0.303 传递率 T 69.7% 隔振效率 η 9800.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_m\":\"42\",\"v_k\":\"42\",\"v_f\":\"42\",\"v_z\":\"42\"}，输出区含「 fn (Hz) 263.894 频率比 r 0.303 传递率 T 69.7%…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/lifespan-bearing-1",
    "inputs": {
      "v_F": "42",
      "v_d": "42",
      "v_bd": "42",
      "v_n": "42",
      "v_Lh": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n请检查输入：载荷、轴径须大于0，宽径比0.2~2，转速须大于0\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_F\":\"42\",\"v_d\":\"42\",\"v_bd\":\"42\",\"v_n\":\"42\",\"v_Lh\":\"42\"}，输出区含「42\n42\n42\n42\n42\n请检查输入：载荷、轴径须大于0，宽径比0.2~2，…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/estimate-lifespan-bearing",
    "inputs": {
      "loadC": "42",
      "loadP": "42",
      "speed": "42",
      "bearingType": "roller",
      "reliability": "95",
      "lubrication": "0.8"
    },
    "expect": [
      "p (指数) 10/3 滚子轴承 ⚠️ 载荷比 C/P=1.00 偏低（工程参考常取 C/P ≥ 2），估算寿命可能偏短"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"loadC\":\"42\",\"loadP\":\"42\",\"speed\":\"42\",\"bearingType\":\"roller\",\"reliability\":\"95\",\"lubrication\":\"0.8\"}，输出区含「滚子轴承 10/3 ⚠️ 载荷比 C/P=1.00 偏低（工程参考常取 C/P ≥ 2）…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/lifespan-bearing",
    "inputs": {
      "v_C": "42",
      "v_P": "42",
      "v_n": "42",
      "v_type": "roller"
    },
    "expect": [
      "42\n42\n42\nroller\n1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_C\":\"42\",\"v_P\":\"42\",\"v_n\":\"42\",\"v_type\":\"roller\"}，输出区含「42\n42\n42\nroller\n1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/gear",
    "inputs": {
      "v_fa": "42",
      "v_fb": "42",
      "v_fc": "42",
      "v_fd": "42",
      "v_crb": "42",
      "v_ch": "42",
      "v_cphi": "42",
      "v_ce": "42",
      "v_gm": "42",
      "v_gz1": "42",
      "v_gz2": "42",
      "v_type": "cam"
    },
    "expect": [
      "cam\n42\n42\n42\n42\n53.76 最大压力角 (°) 99.24 推荐基圆半径 (mm) 84.00 最大向径 (mm) 360.00 等效速度 (mm·°/s) 263.89 凸轮最大周长 (mm) 压力角超限 压力角评价\n暂无"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_fa\":\"42\",\"v_fb\":\"42\",\"v_fc\":\"42\",\"v_fd\":\"42\",\"v_crb\":\"42\",\"v_ch\":\"42\",\"v_cphi\":\"42\",\"v_ce\":\"42\",\"v_gm\":\"42\",\"v_gz1\":\"42\",\"v_gz2\":\"42\",\"v_type\":\"cam\"}，输出区含「cam\n42\n42\n42\n42\n53.76 最大压力角 (°) 99.24 推荐…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/runhuaxitongsheji",
    "inputs": {
      "v_d": "42",
      "v_l": "42",
      "v_n": "42",
      "v_w": "42",
      "v_eta": "42",
      "v_psi": "42",
      "v_dt": "42",
      "v_type": "thrust"
    },
    "expect": [
      ") 润滑方式推荐：脂润滑或手加油（端面速度低，脂润滑即可满足） ✓ PV值 2.20"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_d\":\"42\",\"v_l\":\"42\",\"v_n\":\"42\",\"v_w\":\"42\",\"v_eta\":\"42\",\"v_psi\":\"42\",\"v_dt\":\"42\",\"v_type\":\"thrust\"}，输出区含「) 润滑方式推荐：脂润滑或手加油（速度低，脂润滑即可满足） ✓ PV值 2.20」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/pressure-4",
    "inputs": {
      "v_z": "42",
      "v_m": "42",
      "v_a": "30",
      "v_root": "round"
    },
    "expect": [
      "42\n42\n30\nround\n1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_z\":\"42\",\"v_m\":\"42\",\"v_a\":\"30\",\"v_root\":\"round\"}，输出区含「42\n42\n30\nround\n1764」；圆齿根属 30° 系列，压力角须配 30°（42° 与圆齿根为互斥组合，已被一致性守卫拦截）。"
  },
  {
    "slug": "machinery/strength-15",
    "inputs": {
      "v_P": "42",
      "v_n1": "42",
      "v_z1": "42",
      "v_z2": "42"
    },
    "expect": [
      "距 p (mm) 32A 推荐链号 1.494"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_P\":\"42\",\"v_n1\":\"42\",\"v_z1\":\"42\",\"v_z2\":\"42\"}，输出区含「距 p (mm) 32A 推荐链号 1.494」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/strength-6",
    "inputs": {
      "v_d": "42",
      "v_b": "42",
      "v_h": "42",
      "v_L": "42",
      "v_T": "42",
      "v_sp": "42",
      "v_tau": "42",
      "v_type": "square"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n42\nsquare\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_d\":\"42\",\"v_b\":\"42\",\"v_h\":\"42\",\"v_L\":\"42\",\"v_T\":\"42\",\"v_sp\":\"42\",\"v_tau\":\"42\",\"v_type\":\"square\"}，输出区含「42\n42\n42\n42\n42\n42\n42\nsquare\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/strength-7",
    "inputs": {
      "v_d": "42",
      "v_t": "42",
      "v_n": "42",
      "v_w": "42",
      "v_f": "42",
      "v_tau": "42",
      "v_sigc": "42",
      "v_sigt": "42"
    },
    "expect": [
      "请输入有效参数（板宽须大于每排铆钉总径，铆钉数/剪切面数/每排数为正整数）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_d\":\"42\",\"v_t\":\"42\",\"v_n\":\"42\",\"v_w\":\"42\",\"v_f\":\"42\",\"v_tau\":\"42\",\"v_sigc\":\"42\",\"v_sigt\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n42\n请输入有效参数（板宽须大于铆钉总…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/tanhuangsheji",
    "inputs": {
      "v_d": "42",
      "v_dd": "42",
      "v_n": "42",
      "v_f": "42",
      "v_mat": "music"
    },
    "expect": [
      "42\n42\n42\n42\nmusic\n请输入有效参数（中径须大于2倍钢丝直径，圈数须大于0）\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_d\":\"42\",\"v_dd\":\"42\",\"v_n\":\"42\",\"v_f\":\"42\",\"v_mat\":\"music\"}，输出区含「42\n42\n42\n42\nmusic\n请输入有效参数（中径须大于2倍钢丝直径，圈数…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/temp-hardness",
    "inputs": {
      "maxHrc": "42",
      "temperK": "42",
      "critDia": "42",
      "temperTemp": "42",
      "sectionSize": "42",
      "steelGrade": "40Cr",
      "quenchMedium": "oil"
    },
    "expect": [
      "40Cr\noil\n42\n42\n参数无效：回火温度150~700°C，截面>0\n55\n2.5\n25"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"maxHrc\":\"42\",\"temperK\":\"42\",\"critDia\":\"42\",\"temperTemp\":\"42\",\"sectionSize\":\"42\",\"steelGrade\":\"40Cr\",\"quenchMedium\":\"oil\"}，输出区含「40Cr\noil\n42\n42\n参数无效：回火温度150~700°C，截面>0\n5…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/thread-recognize",
    "inputs": {
      "diameter": "42",
      "pitch": "42",
      "tpi": "42",
      "threadAngle": "60"
    },
    "expect": [
      "42\n42\n60\n未找到完全匹配的标准螺纹，可能为非标螺纹。以下是相近规格： M42 最接近规格 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"diameter\":\"42\",\"pitch\":\"42\",\"tpi\":\"42\",\"threadAngle\":\"60\"}，输出区含「42\n42\n60\n未找到完全匹配的标准螺纹，可能为非标螺纹。以下是相近规格： M…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/thread-drive",
    "inputs": {
      "v_d2": "42",
      "v_lead": "42",
      "v_f": "42",
      "v_mu": "42",
      "v_muc": "42",
      "v_dc": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n请输入有效参数（中径、导程、轴向载荷须大于 0，摩擦系数须在 0~0.5 之间）\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例，674 更新提示词）：注入非默认输入{\"v_d2\":\"42\",\"v_lead\":\"42\",\"v_f\":\"42\",\"v_mu\":\"42\",\"v_muc\":\"42\",\"v_dc\":\"42\"}，μ=42 越界 ⇒ 输出「请输入有效参数（中径、导程、轴向载荷须大于 0，摩擦系数须在 0~0.5 之间）」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/tolerance",
    "inputs": {
      "v_d": "42",
      "v_fit": "abc123测试",
      "v_base": "hole"
    },
    "expect": [
      "42\nabc123测试\n请输入有效的基本尺寸和配合代号（如 H7/g6）\n暂无计算记录\nhole"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_d\":\"42\",\"v_fit\":\"abc123测试\",\"v_base\":\"hole\"}，输出区含「42\nabc123测试\n请输入有效的基本尺寸和配合代号（如 H7/g6）\n暂无计…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/tolerance-1",
    "inputs": {
      "v_d": "42",
      "v_type": "straight"
    },
    "expect": [
      "度评价 公差类型：直线度/平面度 主参数：长度 L = 42mm（查表范围 ≤63mm） 公差等级：6"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v_d\":\"42\",\"v_type\":\"straight\"}，输出区含「度评价 公差类型：直线度/平面度 主参数：长度 L = 42mm（查表范围 ≤6…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/zhujian-bamoxiedu-sheji",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "42\n42\n1.5 起模斜度（°） 1.10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「42\n42\n1.5 起模斜度（°） 1.10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  { slug: "machinery/detector-194", inputs: { v3: "" }, expect: ["请填写使用年限（年）后再生成维修方案。"], ref: "空态守卫（2026-11-05）：清空使用年限（本页唯一可为空的计算字段）后不再渲染「使用年限：0年」+「建议方案：维修修复」整套结论，只给填写提示。⚠ 判空用原始空串而非数值 0——「0 年」（新装设备）是合法输入，仍照常计算。默认 v3=5 ⇒ 提示串不出现。" },
  { slug: "machinery/detector-194", inputs: { v1: "2", v3: "10" }, expect: ["设备：电机", "使用年限：10年", "建议方案：更换设备"], ref: "注入 电机 + 10 年：设备名改「电机」、年限回显 10、years>8 ⇒「建议方案：更换设备」（默认 泵类/5 年 ⇒ 维修修复，三条均不命中 ⇒ 与空态提示互斥）。" },
  { slug: "machinery/lifespan-18", inputs: { vNoise: "30", vLimit: "50", vSpeed: "1500", vLoad: "300" }, clicks: ["document.getElementById('vLube').value='mist';calc();"], expect: ["1.50k"], ref: "深解第二算例对齐（663）：载荷因子 (300/500)^0.3 = 0.858，rate = 0.0008×√1500×0.858×1×0.5 = 0.013291 dB/h，寿命 20/0.013291 = 1504.8 h ⇒ 显示 1.50k（默认 500N/脂润滑 ⇒ 645.5，不含该串）" },
  { slug: "machinery/lifespan-18", inputs: { vNoise: "49.95", vLimit: "50", vSpeed: "3000", vLoad: "1000", vType: "cylindrical", vLube: "grease" }, expect: ["37.1 min"], ref: "模型寿命 0.618h（<1h）按分钟显示 37.1 min；旧版 Math.max(1,...) 强制抬到 1h，接近限值时高估剩余时间" },
  { slug: "machinery/pressure-4", inputs: { v_z: "30", v_m: "2", v_a: "30" }, expect: ["63.000 内花键大径"], ref: "内花键大径标签（664）：平齿根 DII = m(z+1.5) = 2×31.5 = 63.000 应标「内花键大径」，交换前此处显示「内花键小径」（默认 z=24 ⇒ 51.000，不含 63.000）" },
  { slug: "machinery/pressure-4", inputs: { v_z: "30", v_m: "2", v_a: "30" }, expect: ["58.000 内花键小径"], ref: "内花键小径标签（664）：平齿根 DIE2 = m(z−1) = 2×29 = 58.000 应标「内花键小径」，交换前此处显示「内花键大径」（默认 z=24 ⇒ 46.000，不含 58.000）" },
  { slug: "machinery/torque-3", inputs: { vT: "400", vTemp: "0", vWear: "20", vDyn: "1.5" }, clicks: ["var d=document.getElementById('vDyn'),c=document.getElementById('vCond');c.value='1.3';calc();saveHistory();d.value=1.0;c.value='1.0';calc();restoreHistory(0);var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='TC3 '+(t.indexOf('936.0')>=0&&String(d.value)==='1.5'&&c.value==='1.3'?'OK':'BAD');"], expect: ["TC3 OK"], ref: "历史恢复补齐动载/工况（665）：T=400、磨 20%、动载 1.5、工况 1.3 ⇒ 480×1.5×1.3 = 936.0 N·m；保存后把动载/工况改 1.0（显示 480.0），点恢复应回填 1.5/1.3 并复现 936.0。修复前恢复只回填 T/温/磨 ⇒ 480.0、BAD。" },
  { slug: "machinery/torque-2", inputs: { vT: "300", vK1: "1.2", vK2: "1.1", vN: "1450" }, clicks: ["var l=document.getElementById('vLoad');l.value='1.5';calc();saveHistory();l.value='3.0';calc();restoreHistory(0);var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='TC2 '+(t.indexOf('594.0')>=0&&l.value==='1.5'?'OK':'BAD');"], expect: ["TC2 OK"], ref: "历史恢复补齐负载特性（665）：T=300、K1=1.2、K2=1.1、负载 1.5 ⇒ 594.0 N·m；保存后把负载改 3.0（显示 1188.0），点恢复应回填 1.5 并复现 594.0。修复前恢复只回填四项 ⇒ 1188.0、BAD。" },
  { slug: "machinery/torque-2", inputs: { vT: "200", vK1: "1.5", vK2: "1.3", vN: "" }, expect: ["请填写转速"], ref: "第1批空值守卫：清空转速后旧版 num() 回退 0，显示 0 kW 与「转速正常」并把 0 写入复制/历史；修复后区分空串与 0，未填转速即提示并清结果，不出功率与转速评估结论。" },
  { slug: "machinery/torque-2", inputs: { vN: "0" }, expect: ["静止状态（转速为 0），不做转速评估"], ref: "显式转速 0 是合法静止状态：P=0 kW，不再笼统判「转速正常」；不得与未填写混淆。" },
  { slug: "machinery/torque-2", inputs: { vN: "" }, clicks: ["calc();saveHistory();var h=JSON.parse(localStorage.getItem(historyKey())||'[]');document.getElementById('__tbProbe').textContent='TC2H '+(h.length===0?'OK':'BAD '+h.length);"], expect: ["TC2H OK"], ref: "无效输入不写历史：清空转速后 calc+saveHistory 不得新增记录（旧版无条件保存转速 0 的记录）。" },
  { slug: "machinery/power-16", inputs: { pVal: "5.5", n1: "1450", ratio: "10" }, expect: ["超出 800mm 标准系列"], ref: "大带轮超系列拦截（666）：d₁=125，d₁×i=1250 > 800 ⇒ 提示「目标大带轮 ⌀1250mm 超出 800mm 标准系列」且实际传动比显示「—」（修复前静默截断为 800、显示 6.40；默认 i=2.5 不含该串）" },
  { slug: "machinery/power-16", inputs: { pVal: "22", n1: "100", ratio: "3" }, expect: ["转速过低", "减速机或链传动"], ref: "低转速带速不足提示（666）：n₁=100 ⇒ 带速 ≥5 m/s 需 d₁≥955mm（超 800 系列），页面提示改减速机/链传动（修复前 d₁=200、带速 1.05 m/s 仍照常「推荐」；默认 1450rpm 不含该串）" },
  { slug: "machinery/lifespan-23", inputs: { vTemp: "130", vRpm: "9000" }, clicks: ["document.getElementById('vOil').value='ester';calc();"], expect: ["18 建议换油间隔"], ref: "换油间隔不再被 500h 下限抬高（667）：酯类油 6000h、130℃、9000rpm ⇒ fTemp=0.5⁷=0.0078125、fRpm=0.85⁶=0.37715、寿命 23h，间隔 round(23×0.8)=18h（修复前 max(500,…)=500；默认 70℃/3000rpm 为 1040）" },
  { slug: "machinery/lifespan-23", inputs: { vTemp: "130", vRpm: "9000" }, clicks: ["document.getElementById('vOil').value='ester';calc();"], expect: ["润滑寿命不足 500h"], ref: "短寿命提示（667）：寿命 23h < 500h ⇒ advice 追加「润滑寿命不足 500h，建议缩短换油/补油周期并按状态监测」（默认 1300h 不含该串）" },
  { slug: "machinery/lifespan-23", inputs: { vTemp: "", vRpm: "3000" }, expect: ["请输入有效参数"], ref: "第2批空值守卫：清空温度后旧版 num() 回退 0 仍出寿命结果；修复后空串判无效并提示，不出寿命/换油间隔结论。" },
  { slug: "machinery/lifespan-23", inputs: { vTemp: "" }, clicks: ["calc();saveHistory();var h=JSON.parse(localStorage.getItem(historyKey())||'[]');document.getElementById('__tbProbe').textContent='LS23H '+(h.length===0?'OK':'BAD '+h.length);"], expect: ["LS23H OK"], ref: "无效输入不写历史：清空温度后 calc+saveHistory 不得新增记录（旧版无条件保存温度 0 记录）。" },
  { slug: "machinery/power-16", inputs: { pVal: "5.5", n1: "1450", ratio: "10" }, expect: ["几何派生值不适用"], ref: "666 复核（超系列停止派生）：d₁×i=1250>800 ⇒ 中心距/带长/包角显示「—」，总结与复制文本标注几何派生值不适用；默认 i=2.5 不含该串" },
  { slug: "machinery/power-16", inputs: { pVal: "5.5", n1: "6000", ratio: "2" }, expect: ["增大带轮无法降速"], ref: "666 复核（高速不反向增轮）：n₁=6000 ⇒ 最小标准轮径 80mm 下带速 25.1>25；v 与 d₁ 正相关，旧 while 逐档增轮反把带速推高并推到 800mm，现明确提示无法降速；默认 1450rpm 不含该串" },
  { slug: "machinery/pidaizhangjinjisuan", inputs: { vType: "B", vCenter: "500", vRpm: "5000", vPower: "5.5", vD1: "125" }, expect: ["32.72", "减小小带轮直径"], ref: "带速 v=π·d₁·n/60000 与 d₁ 正相关：v=32.72>30 过高，应减小轮径或降速；旧文案「增大带轮直径」方向相反" },
  { slug: "machinery/pidaizhangjinjisuan", inputs: { vType: "A", vCenter: "500", vRpm: "800", vPower: "5.5", vD1: "40" }, expect: ["1.68", "增大小带轮直径"], ref: "v=1.68<5 偏低，应在满足最小轮径前提下增大轮径或提速；旧文案「减小带轮直径」方向相反" },
{
  "slug": "machinery/bearing-1",
  "inputs": {"cVal":"50","pVal":"5","nVal":"1500","bType":"3","reli":"95","aisoVal":"0.8"},
  "expect": ["512.0","5688.9"],
  "ref": "C/P=10，L10=1000 百万转；a1(95%)=0.64、aISO=0.8 ⇒ Lnm=0.512×1000=512.0 百万转，Lnmh=512e6/(60×1500)=5688.9 h。默认 90%/aISO=1 得 1000/11111 ⇒ 不命中"
},
{
  "slug": "machinery/bearing-1",
  "inputs": {"cVal":"50","pVal":"5","nVal":"1500","bType":"3","reli":"90","aisoVal":"0"},
  "expect": ["aISO 均需大于 0"],
  "ref": "aISO=0 不得输出修正寿命 0"
},
{ slug: "machinery/pressure-4", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/pressure-4.html','utf8');var ok=h.indexOf('onRootChange')>=0&&h.indexOf('rootOk')>=0&&h.indexOf('齿根形式与压力角不一致')>=0&&h.indexOf('45°系列配 45°')>=0&&h.indexOf('平齿根/圆齿根配 30°')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='P4S '+(ok?'OK':'BAD');"], expect: ["P4S OK"], ref: "第5批联动与守卫（源码守卫；互斥负向路径由真机探针覆盖）：切换齿根形式自动联动压力角；readInputs 校验系列一致性，45°系列配 45°、平/圆齿根配 30°，不一致组合拦截并提示；旧版下拉项与独立角度输入互不约束，基圆按 30°、径向尺寸按 45° 系数分支混算且无提示。" },
{ slug: "machinery/calc-gear-3", inputs: {v_type:"helical"}, clicks: ["calc();var t=lastResult;document.getElementById('__tbProbe').textContent='G3H '+(t.indexOf('αn=20°')>=0&&t.indexOf('法向齿距 p=')>=0&&t.indexOf('基圆 db=')>=0?'OK':'BAD '+t);"], expect: ["G3H OK"], ref: "第5批斜齿复制完整性：剪贴板须含法向压力角、基圆与法向齿距；旧版 lastResult 只带 mn/z/β 与 d/da/df/mt/zv，遗漏 αn、db、p。" },
{ slug: "machinery/calc-gear-3", inputs: {v_type:"bevel"}, clicks: ["calc();var t=lastResult;document.getElementById('__tbProbe').textContent='G3B '+(t.indexOf('平均模数 mm=')>=0&&t.indexOf('小轮顶圆 da1=')>=0&&t.indexOf('小轮平均分度圆 dm1=')>=0&&t.indexOf('小轮齿根圆 df1=')>=0?'OK':'BAD '+t);"], expect: ["G3B OK"], ref: "第5批锥齿复制完整性：剪贴板须含平均模数、小轮顶圆、平均分度圆与齿根圆；旧版只带 m/z1/z2 与 d1/d2/δ/R/b，遗漏这四项显示结果。" },
{ slug: "machinery/bearing-1", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/bearing-1.html','utf8');var ok=h.indexOf('Bearing rating life')>=0&&h.indexOf('Modified life Lnm')>=0&&h.indexOf('var en=')>=0&&h.indexOf('million rev')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='BR1 '+(ok?'OK':'BAD');"], expect: ["BR1 OK"], ref: "第5批复制报告语言随当前语言（源码守卫）：复制文本按 TBKit.util.isEn() 分简/英两支，英文态使用 million rev/hours/years，不出现「万/亿」与简体标签；旧版 lastResult 固定简体中文。" },
{ slug: "machinery/estimate-lifespan-bearing", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/estimate-lifespan-bearing.html','utf8');var ok=h.indexOf('不作验收判定')>=0&&h.indexOf('寿命充足')<0&&h.indexOf('满足长期连续运转')<0&&h.indexOf('refBar')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='EB '+(ok?'OK':'BAD');"], expect: ["EB OK"], ref: "第6批评级口径降级（源码守卫）：移除按 50000/20000/10000h 普遍阈值的充足/良好/一般/不足评级与「满足长期连续运转」结论及参考标尺；页面只展示基本/修正寿命估算并声明不作验收判定。" },
{ slug: "machinery/estimate-lifespan-bearing", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/estimate-lifespan-bearing.html','utf8');var ok=h.indexOf('detectEn')>=0&&h.indexOf('Basic rating life L₁₀')>=0&&h.indexOf('Modified rating life Lₙₐ')>=0&&h.indexOf('Correction factors')>=0&&h.indexOf('Load ratio C/P')>=0&&h.indexOf('million rev')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='EBB '+(ok?'OK':'BAD');"], expect: ["EBB OK"], ref: "第6批动态结果语言随当前语言（源码守卫）：结果标题/单位/系数表/载荷比提示按 detectEn 分简英两支；旧版 calc() 注入的 h3、data-card 标签、表头与提示全部硬编码简体中文，英文态重绘后残留。" },
{ slug: "machinery/detector-134", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/detector-134.html','utf8');var ok=h.indexOf('nameEn')>=0&&h.indexOf('detectEn')>=0&&h.indexOf('Meets design limit')>=0&&h.indexOf('Does not meet design limit')>=0&&h.indexOf('Self-check conclusion')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='D134S '+(ok?'OK':'BAD');"], expect: ["D134S OK"], ref: "第6批动态结果语言随当前语言（源码守卫）：表头/项目名/判定/结论/免责声明按 detectEn 分简英两支，复制 res.innerText 同步当前语言；旧版 calc() 动态 HTML 全部硬编码简体中文。" },
{
  "slug": "machinery/strength-15",
  "inputs": {"v_P":"100","v_n1":"960","v_z1":"19","v_z2":"57"},
  "expect": ["6.2 静强度安全系数"],
  "ref": "功率参与选型：100 kW/960 rpm/19 齿，初档 12A 圆周力 17267 N、破断 45.4 kN 安全系数 2.63<4 ⇒ 升档 16A，F=12952 N、80.2/12.952=6.19；默认 5.5 kW 为 12A、安全系数 47.8 ⇒ 不命中"
},
{
  "slug": "machinery/calc-gear",
  "inputs": {"module":"2","teeth":"13","pressure":"20","helix":"20","haCoef":"1","cCoef":"0.25"},
  "clicks": ["document.querySelector('input[name=gearType][value=helical]').checked=true;calc();"],
  "expect": ["14.4","小于不根切最少齿数"],
  "ref": "斜齿根切最少齿数：αt=atan(tan20°/cos20°)=21.17°，zmin=2×1×cos20°/sin²αt=14.4；z=13 应判根切。旧式 cos³β 得 12.7，13 齿会被误判不根切"
},
{
  "slug": "machinery/detector-194",
  "inputs": {"v1":"3","v2":"2","v3":"6","v4":"4"},
  "expect": ["更换设备","检查阀杆与阀座密封","经济寿命阈值 5 年"],
  "ref": "MM-H80：设备类型/运行模式须参与判定。阀门+频繁启停、6 年 > 阈值 5 ⇒ 更换；清单应为阀杆/执行机构，不得再给泵的轴承/联轴器套话。若仍只按 years>8，则 6 年会判维修 ⇒ 不命中"
},
{
  "slug": "machinery/detector-194",
  "inputs": {"v1":"1","v2":"1","v3":"","v4":"1"},
  "expect": ["请填写使用年限（年）后再生成维修方案"],
  "ref": "空年限不得按 0 年输出「维修修复」结论"
},
{
  "slug": "machinery/jingmishebeixuanxing",
  "inputs": {"vAcc":"50","vLoad":"50","vStroke":"500","vSpeed":"15"},
  "expect": ["C7","±50μm/300mm"],
  "ref": "MM-H91：定位精度 50μm 判 C7，导程精度须随等级显示 ±50μm/300mm；旧逻辑按导程 5mm 显示 ±3μm/300mm，与 C7 自相矛盾。默认 acc10/lead5 为 C3/±3 ⇒ 不命中"
},
{
  "slug": "machinery/lifespan-7",
  "inputs": {"vMat":"nbr","vTemp":"300","vPress":"1","vSpeed":"500","vShaft":"50","vMed":"oil"},
  "expect": ["材料可能分解，不可继续使用","10"],
  "ref": "NBR 上限 120℃：130℃ 取 0.05、300℃ 远超 20℃ 取 0.001，寿命触底 10h；旧逻辑两个温度同为 0.05/231h，无法区分超温程度"
},
{
  "slug": "machinery/lifespan-7",
  "inputs": {"vMat":"nbr","vTemp":"-50","vPress":"1","vSpeed":"500","vShaft":"50","vMed":"oil"},
  "expect": ["低于材料低温极限"],
  "ref": "NBR 低温下限 -30℃：-50℃ 须提示脆裂/更换材质；旧逻辑 Q10 外推得 2^13，寿命反而放大"
},

  { slug: "machinery/calc-strength", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/calc-strength.html','utf8');var ok=h.indexOf('if(txt==null){var tag=r&&r.querySelector')>=0;document.getElementById('__tbProbe').textContent='MS '+(ok?'OK':'BAD');"], expect: ["MS OK"], ref: "复核失败：强度历史旧记录仍读当前 grade-tag；已改为快照优先。" },
{
  "slug": "machinery/lifespan-7",
  "inputs": {"vPress":"5","vSpeed":"1500","vShaft":"50"},
  "clicks": ["document.getElementById('vTemp').value='';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='SEALEMPTY '+((h.indexOf('请输入有效参数')>=0&&h.indexOf('寿命')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["SEALEMPTY OK"],
  "ref": "卡「密封寿命-空温度或转速被当作零」：温度/转速留空必须判缺参并中止，不得把空串当 0℃/0rpm 给出寿命评价。注入清空 vTemp；默认样例非空不命中。"
},
{
  "slug": "machinery/thread-recognize",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/thread-recognize.html','utf8');var i=h.indexOf('function calc()');var seg=h.slice(i,h.indexOf('function onModeChange')<0?i+1200:h.indexOf('function onModeChange'));var ok=h.indexOf('25.4/tpi')>=0&&/tpiRaw<=0/.test(h)&&/!tpiStr||isNaN\(tpiRaw\)||tpiRaw<=0/.test(h)&&h.indexOf('isFinite(pitch)')>=0;document.getElementById('__tbProbe').textContent='THREADEMPTY '+(ok?'OK':'BAD')"],
  "expect": ["THREADEMPTY OK"],
  "ref": "卡「螺纹识别-空或零牙数导致无限螺距」：TPI 留空/0/负必须先判有限正数再算 25.4/TPI，不得产生 Infinity 螺距继续匹配。源码守卫断言空串/非数/非正牙数拦截且 pitch 有限性校验。"
},
{
  "slug": "machinery/frequency-17",
  "inputs": {"v_m":"100","v_k":"50000","v_f":"25"},
  "clicks": ["document.getElementById('v_z').value='';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='FREQEMPTY '+((h.indexOf('请检查输入')>=0&&h.indexOf('传递率')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["FREQEMPTY OK"],
  "ref": "卡「振动隔振-空阻尼比按零生成结论」：阻尼比留空须判缺参中止，不得当 0 无阻尼生成传递率/隔振结论；合法数值 0 仍可计算。"
},
{
  "slug": "machinery/analysis-lifespan",
  "inputs": {"rt":"5000","nf":"25","tv":"200"},
  "clicks": ["document.getElementById('mt').value='';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='RELEMPTY '+((h.indexOf('请填写有效参数')>=0&&h.indexOf('可用度')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["RELEMPTY OK"],
  "ref": "卡「设备可靠性-未填维修时间显示百分百可用」：累计维修时间留空须判缺参、不算固有可用度，不得把缺失当 0 维修时间输出 100%；显式输入 0 仍合法。"
},
{
  "slug": "machinery/runhuaxitongsheji",
  "clicks": ["document.getElementById('v_n').value='';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='LUBEMPTY '+((h.indexOf('请输入有效参数')>=0&&h.indexOf('摩擦功率')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["LUBEMPTY OK"],
  "ref": "卡「润滑系统设计-空转速按零计算」：转速留空须判缺参中止，不得当 0 rpm 输出零摩擦功率/零需油量与润滑方式；显式静止 0 属另一工况，缺失不等于零。"
},
{
  "slug": "machinery/runhuayougenghuanzhouqi",
  "clicks": ["document.getElementById('vTemp').value='';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='OILTEMPEMPTY '+((h.indexOf('请输入有效参数')>=0&&h.indexOf('换油周期')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["OILTEMPEMPTY OK"],
  "ref": "卡「润滑油周期-空温度按零度计算」：工作温度留空须判缺参清除结论，不得当 0℃ 用放大 181 倍的温度系数输出换油周期；显式输入 0℃ 仍合法。"
},
{
  "slug": "machinery/calc-89",
  "clicks": ["document.getElementById('v_n').value='';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='CLUTCHEMPTY '+((h.indexOf('请检查输入')>=0&&h.indexOf('功率')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["CLUTCHEMPTY OK"],
  "ref": "卡「离合器计算-未填转速按零计算功率」：转速留空须判缺参中止，不得当 0 输出零功率及完整结果；显式静止 0 属另一工况。"
},
{
  "slug": "machinery/bearing",
  "inputs": {"dVal":"45"},
  "clicks": ["document.getElementById('nVal').value='0';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='BEARZERO '+((h.indexOf('请输入有效的正数')>=0&&h.indexOf('补脂')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["BEARZERO OK"],
  "ref": "卡「轴承维护-零转速仍给出有限维护周期」：dn 值模型分母依赖转速，n=0 不适用，须拦截并停止输出补脂/换油周期与维护建议，不得由截断兜底成有限周期。"
},
{
  "slug": "machinery/zhujian-bamoxiedu-sheji",
  "inputs": {"v0":"60"},
  "clicks": ["document.getElementById('v1').value='0';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='DRAFTNONPOS '+(((h.indexOf('有效正数')>=0||h.indexOf('不能为 0')>=0)&&h.indexOf('尺寸差')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["DRAFTNONPOS OK"],
  "ref": "卡「铸件拔模斜度-非正尺寸仍计算结果」：高度/外径须为有限正数；负高度仍出角度、外径 0 放大率除零必须拦截并清除设计结果。"
},
{
  "slug": "machinery/calc-200",
  "inputs": {"nVal":"1450","eff":"90"},
  "clicks": ["document.getElementById('pload').value='0';calc();var h=String(document.getElementById('res').innerHTML);var lr=String(lastResult||'');document.getElementById('__tbProbe').textContent='MOTORZERO '+(((h.indexOf('不适用')>=0||h.indexOf('不能为 0')>=0)&&h.indexOf('裕量合适')<0&&lr.indexOf('Infinity')<0)?'OK':'BAD:'+h.slice(0,60))"],
  "expect": ["MOTORZERO OK"],
  "ref": "卡「电机选型-零负载仍判定功率裕量合适」：零负载以负载功率为分母的裕量百分比不适用，须单独标示，不得出「裕量合适」结论，复制/历史不得含 Infinity。"
},
{
  "slug": "machinery/calc-strength",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/calc-strength.html','utf8');var ok=/d0<0||d0>=d/.test(h)&&h.indexOf('Math.pow(dEff, 3)')>=0;document.getElementById('__tbProbe').textContent='STRENGTH '+((ok)?'OK':'BAD')"],
  "expect": ["STRENGTH OK"],
  "ref": "卡「空心轴强度-负内径与键槽处理错误」：源码断言非法内径（负/非数/≥外径）被拦截，且空心轴分支截面系数采用键槽折减后的 dEff（勾选键槽前后结果不同）。"
},
{
  "slug": "machinery/calc-gear",
  "inputs": {"module":"2","pressure":"20","haCoef":"1","cCoef":"0.25"},
  "clicks": ["document.getElementById('teeth').value='20.5';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='GEARFRAC '+((h.indexOf('整数')>=0&&h.indexOf('分度圆')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["GEARFRAC OK"],
  "ref": "卡「齿轮计算-允许小数齿数和异常螺旋角」：齿数须为 ≥4 的整数，20.5 齿拦截不出分度圆直径；另源码校验螺旋角 0°<β≤45°。"
},
{
  "slug": "machinery/xiao-dingwei-lianjie-chicun",
  "inputs": {"v1":"80"},
  "clicks": ["document.getElementById('v0').value='-20';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='PINNEG '+((h.indexOf('载荷须大于 0')>=0&&h.indexOf('销钉直径')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["PINNEG OK"],
  "ref": "卡「销定位连接-负载荷进入开方并保存历史」：负载荷不得进入 sqrt，拦截且不保存历史；合法 0 与未填写分别处理。"
},
{
  "slug": "machinery/torque-3",
  "inputs": {"vT":"100","vTemp":"0","vWear":"0","vDyn":"0.5","vCond":"1"},
  "clicks": ["calc();var h=String(document.getElementById('res').innerHTML);var lr=String(lastResult||'');document.getElementById('__tbProbe').textContent='TORQUE '+((h.indexOf('-50.0%')>=0&&h.indexOf('+-')<0&&h.indexOf('补偿率为负')>=0&&lr.indexOf('+-')<0)?'OK':'BAD:'+h.slice(0,60))"],
  "expect": ["TORQUE OK"],
  "ref": "卡「扭矩补偿-负补偿率显示双符号且判断正常」：动载 0.5 得总补偿率 -50%，结果与复制不得出现 +-50%，负补偿须给专门解释而非「补偿量正常」。"
},
{
  "slug": "machinery/torque",
  "clicks": ["document.getElementById('vRatio').value='0.5';calc();saveHistory();document.getElementById('vRatio').value='0.7';calc();restoreHistory(0);document.getElementById('__tbProbe').textContent='TQHIST '+(String(document.getElementById('vRatio').value)==='0.5'?'OK':'BAD:'+document.getElementById('vRatio').value)"],
  "expect": ["TQHIST OK"],
  "ref": "卡「螺栓扭矩-历史记录未保存预紧比例」：历史须保存并恢复预紧比例；0.5 保存后改 0.7，恢复应回填 0.5 并重算一致。"
},
{
  "slug": "machinery/torque",
  "clicks": ["localStorage.setItem(historyKey(),JSON.stringify([{size:'10',grade:'640',mu:0.15,time:'旧记录'}]));var lc=localStorage.getItem(historyKey());restoreHistory(0);var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='TQOLD '+((t.indexOf('旧记录未保存预紧比例')>=0&&String(document.getElementById('vRatio').value)==='0.7')?'OK':'BAD ratio='+document.getElementById('vRatio').value+' res='+t.slice(0,120)+' lc='+String(lc).slice(0,80))"],
  "expect": ["TQOLD OK"],
  "ref": "旧记录缺 ratio 时不能静默按 0.7 重算：恢复须显式提示「旧记录未保存预紧比例，本次按 0.7 假设恢复」，并回填 0.7；新记录仍保存真实比例，不受影响。"
},
{
  "slug": "machinery/strength-34",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/strength-34.html','utf8');var ok=h.split(\"(pass?'≤':'>')\").length-1>=3;document.getElementById('__tbProbe').textContent='STR34 '+(ok?'OK':'BAD')"],
  "expect": ["STR34 OK"],
  "ref": "卡「螺栓强度-校核失败公式仍显示小于等于」：拉伸/剪切/联合三处关系符须随 pass 切换 ≤ / >，失败时不得写成较大值 ≤ 较小值。"
},
{
  "slug": "machinery/pressure-flow-5",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/pressure-flow-5.html','utf8');var ok=h.indexOf('oversized')>=0&&h.indexOf('超出表档')>=0&&h.indexOf('DN300')>=0;document.getElementById('__tbProbe').textContent='VALVE '+(ok?'OK':'BAD')"],
  "expect": ["VALVE OK"],
  "ref": "卡「阀门选型-需求超出表格仍推荐最大通径」：设计 Cv 超过表内最大档须标记超出表档并提示另查规格，不得默认保留 DN300 作为推荐。"
},
{
  "slug": "machinery/tolerance",
  "inputs": {"v_d":"50"},
  "clicks": ["document.getElementById('v_fit').value='H7/xyz6';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='TOLUNK '+((h.indexOf('配合代号')>=0&&h.indexOf('间隙')<0&&h.indexOf('过盈')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["TOLUNK OK"],
  "ref": "卡「配合公差-未知代号退化为有效公差带」：不支持的轴/孔字母（如 xyz）须拦截提示，不得回退到 h 类默认值生成配合结论。"
},
{
  "slug": "machinery/calc-64",
  "inputs": {"basic":"50","holeEI":"20","shaftes":"0","shaftei":"-16"},
  "clicks": ["document.getElementById('holeES').value='-20';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='FITREV '+((h.indexOf('上偏差不得小于下偏差')>=0&&h.indexOf('最大间隙')<0)?'OK':'BAD:'+h.slice(0,50))"],
  "expect": ["FITREV OK"],
  "ref": "卡「孔轴配合-偏差上下限倒置仍给出配合类别」：ES<EI（或 es<ei）须拦截，空偏差不得按 0；倒置不得算出负孔公差并给配合类别。"
},
{
  "slug": "machinery/thread-drive",
  "clicks": ["calc();document.getElementById('v_d2').value='';calc();var ok=!lastResult;document.getElementById('__tbProbe').textContent='TDCOPY '+(ok?'OK':'BAD:'+String(lastResult).slice(0,40))"],
  "expect": ["TDCOPY OK"],
  "ref": "卡「螺纹传动-空输入后仍可复制旧结果」：清空必填项后缺项提示分支（含输入守卫）必须清空 lastResult，复制不得带出上次力矩/自锁结论。"
},
{
"slug": "machinery/chain-wear-elongation",
"clicks": ["document.getElementById('chainPitch').value='19.05';document.getElementById('spanLinks').value='20';document.getElementById('measuredLength').value='386.5';document.getElementById('limitPct').value='2';calc();var r=compute();document.getElementById('__tbProbe').textContent='CWEL '+r.nominal.toFixed(2)+' '+r.elong.toFixed(3)+' '+(r.margin>0?'POS':'NEG');"],
"expect": ["CWEL 381.00 1.444 POS"],
"ref": "链条磨损：节距19.05×20节=381.00mm，实测386.5mm，伸长率1.444%，低于2%阈值裕量为正。"
},
{
"slug": "machinery/chain-wear-elongation",
"clicks": ["document.getElementById('chainPitch').value='19.05';document.getElementById('spanLinks').value='20';document.getElementById('measuredLength').value='380';document.getElementById('limitPct').value='2';calc();"],
"expect": ["实测偏短，请复核输入或测量方式"],
"ref": "链条磨损：实测长度短于理论长度时明确提示复核，不把负伸长率当作正常磨损。"
},
{
"slug": "machinery/chain-wear-elongation",
"clicks": ["document.getElementById('chainPitch').value='19.05';document.getElementById('spanLinks').value='2.5';document.getElementById('measuredLength').value='0';document.getElementById('limitPct').value='2';calc();"],
"expect": ["跨越节数必须为 1–10000 的整数", "实测长度必须大于 0"],
"ref": "链条磨损：非整数跨越节数与0实测长度均拦截，不静默计算。"
}
  ,{
    "slug": "machinery/strength-7",
    "clicks": ["var el=document.getElementById('v_f');el.value='90';calc();var h=document.getElementById('res').innerHTML;var ok=/铆缝效率分级/.test(h)&&/强度校核/.test(h)&&/不满足（载荷超过最小承载力，超载 1.24 倍）/.test(h);document.getElementById('__tbProbe').textContent='RIVETLOAD '+(ok?'OK':'BAD');"],
    "expect": ["RIVETLOAD OK"],
    "ref": "第34批：载荷 90 kN 超过默认最小承载力 72.38 kN 时效率分级仍偏低但强度校核不满足（超载1.24倍），并含超载算例。"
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

  const scopeStat = lifespan20ScopeChecks();
  const scopeFails = scopeStat.filter((s) => !s.ok);
  for (const s of scopeFails) console.log("❌ [static] " + s.name);

  console.log("==== machinery calc " + pass + "/" + cases.length + " ====");
  if (scopeFails.length) console.log("❌ static " + (scopeStat.length - scopeFails.length) + "/" + scopeStat.length + " 未通过");
  if (fails.length || scopeFails.length) process.exit(1);
}
if (require.main === module) main();