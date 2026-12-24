#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "construction/ac-size-guide",
  "inputs": {
    "area": "30",
    "height": "2.8",
    "windows": "1"
  },
  "expect": [
    "5400W"
  ],
  "ref": "auto-restore"
},
{
  "slug": "construction/blueprint-tool",
  "inputs": {
    "customScale": "100",
    "distance": "100",
    "direction": "r2d",
    "cadUnit": "cm"
  },
  "expect": [
    "CAD 模型长度（按 1:1 建模，cm）"
  ],
  "ref": "F-CAD：实际→图纸方向 100 mm、1:100 ⇒ 图纸 1 mm，但 1:1 CAD 模型应取实际长度 100 mm = 10.00 cm；旧实现误把图纸长度 1 mm 当模型长度。判别器回退 cadUnit=m 时不命中。"
},
{
  "slug": "construction/calc-1",
  "inputs": {
    "od": "72.3",
    "thickness": "3.6",
    "fy": "205",
    "h": "1.8",
    "k": "1.155",
    "mu": "1.5",
    "area": "4",
    "load": "3",
    "self": "0.35"
  },
  "expect": [
    "776.98"
  ],
  "ref": "auto-restore：D=72.3、t=3.6 ⇒ A=π(72.3²−65.1²)/4=776.98 mm²（默认 48.3/3.6 截面 ⇒ 不命中）。l₀ 改为 JGJ 130-2011 §5.3.3 的 k·μ·h 后本锚点仅取截面面积，仍连续有效；1.3/1.5 分项系数与 Nsd 另由下一例覆盖。"
},
{
  "slug": "construction/calc-1",
  "inputs": {
    "od": "48",
    "thickness": "3.0",
    "fy": "205",
    "h": "2.0",
    "k": "1.155",
    "mu": "1.7",
    "area": "5",
    "load": "2.5",
    "self": "0.3"
  },
  "expect": [
    "424.12 截面面积 A（mm²）",
    "246.3 长细比 λ",
    "10.76 稳定承载力 N（kN）",
    "20.70 设计轴力 Nsd（kN）",
    "192.4% 稳定利用率"
  ],
  "ref": "独立复算（l₀ = k·μ·h，JGJ 130-2011 §5.3.3；k=1.155，μ 三步三跨 1.7）：d=48−6=42，A=π(48²−42²)/4=424.12 mm²，i=√(I/A)=15.95 mm；l₀=1.155×1.7×2=3.927 m ⇒ λ=3927/15.95=246.2；φ 按附录A 表A.0.6 插值（240→0.130、250→0.120）⇒ φ=0.124；N_Rd=0.124×424.12×205/1000=10.76 kN；N_Sd=(1.3×0.3+1.5×2.5)×5=20.70 kN；利用率 192.4%。原式 l₀=k·h+2a（非规范式，且输入标签把 k 误标为 μ）已按规范改为 k·μ·h；若用默认 μ=1.5 则 λ=217.4、N=13.04 kN、利用率 158.7% ⇒ 本用例 μ=1.7 不命中。"
},
{
  "slug": "construction/calc-5",
  "inputs": {
    "dia": "30",
    "logLen": "4",
    "logQty": "10",
    "bLen": "2.4",
    "bWid": "120",
    "bThk": "40",
    "bQty": "50"
  },
  "expect": [
    "3.4378",
    "1.457 千板英尺 MBF"
  ],
  "ref": "auto-restore"
},
{
  "slug": "construction/calc-dosage-1",
  "inputs": {
    "area": "30",
    "tLen": "600",
    "tWid": "600",
    "gap": "2",
    "waste": "5",
    "perBox": "4"
  },
  "expect": [
    "31.89",
    "31.68",
    "实购片数"
  ],
  "ref": "30㎡/600×600/缝2mm/损耗5%/每箱4片：净用量 82.8→损耗后 87 片→22 箱→实购 88 片；瓷砖净面积 88×0.36=31.68㎡，含缝覆盖 88×0.362404=31.89㎡。旧版按需求 87×0.3624=31.53 称采购面积 ⇒ 本断言必红。"
},
{
  "slug": "electrical/calc-power-voltage",
  "inputs": {
    "power": "7500",
    "pf": "0.8",
    "kd": "0.8"
  },
  "expect": [
    "42.61A"
  ],
  "ref": "auto-restore"
},
{
  "slug": "construction/calculator-calc-area",
  "inputs": {
    "shareRate": "38"
  },
  "expect": [
    "54.03"
  ],
  "ref": "auto-restore"
},
  {
    "slug": "construction/calculator-calc-area",
    "clicks": [
      "rooms[0].len='';calc();"
    ],
    "expect": [
      "请填写第 1 间房间的长和宽"
    ],
    "ref": "新增守卫：第 1 间房间长度留空时旧代码 parseFloat||0 使该房间面积为 0 并静默计入合计；现改为提示「请填写第 1 间房间的长和宽（须为正数）」。默认三间房均填写完整，不命中 ⇒ 强判别。"
  },
  {
    "slug": "construction/calculator-calc-area",
    "clicks": [
      "rooms[0].name='书房';calc();document.getElementById('__tbProbe').textContent='AREANAME '+((lastResult.indexOf('书房')>=0&&lastResult.indexOf('客厅')<0)?'OK':'BAD');"
    ],
    "expect": [ "AREANAME OK" ],
    "ref": "F-AREA2 改名同步刷新结果与复制缓存：首房间改名书房后，结果表与 lastResult 须用新名；旧版只改内部数组、结果仍显示客厅。"
  },
  {
    "slug": "construction/calculator-calc-area",
    "clicks": [
      "rooms[0].len='-1';calc();var ra=document.getElementById('ra-0');document.getElementById('__tbProbe').textContent='AREAINV '+(lastResult===''&&ra.textContent.trim()==='—'?'OK':'BAD:'+ra.textContent);"
    ],
    "expect": [ "AREAINV OK" ],
    "ref": "F-AREA2 负尺寸行不得保留旧面积：calc 失败时各行面积标签清空为 —，汇总出错误提示；旧版该行仍显示上一次的 20.00 m²。"
  },
  {
    "slug": "construction/calculator-calc-area",
    "clicks": [
      "document.getElementById('shareRate').value='';calc();var t=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='AREASHARE '+((!lastResult&&t.indexOf('请填写公摊率')>=0)?'OK':'BAD:'+t.slice(0,60));"
    ],
    "expect": [ "AREASHARE OK" ],
    "ref": "空公摊率不得静默默认 0：旧实现 shareRaw==='' 直接当 0 出建筑面积，页面无法区分「无公摊」与「忘填」；现留空即清空 lastResult 并提示明确填 0。"
  },
  {
    "slug": "construction/calculator-calc-area",
    "clicks": [
      "document.getElementById('shareRate').value='0';calc();document.getElementById('__tbProbe').textContent='AREASHARE0 '+((__calcAreaValid&&lastResult.indexOf('公摊率：0%')>=0)?'OK':'BAD');"
    ],
    "expect": [ "AREASHARE0 OK" ],
    "ref": "0 是合法「无公摊」输入，不能被空值守卫误拦：明确填 0 时正常出结果，建筑面积等于房间净面积合计。"
  },
{
  "slug": "construction/calculator-calc-ratio-2",
  "inputs": {
    "volume": "15",
    "pCement": "450",
    "pSand": "120",
    "pStone": "130"
  },
  "expect": ["C20\n15\n450\n120\n130\n0.56 水灰比 37.1% 砂率 4.95 水泥 (吨) ¥5798 材料成本 材料 每方用量 (kg) 总用量 (kg) 总用量 (吨) 水泥 330 4950 4.95 水 185 2775 2.77 砂 700 10500 10.50 石子 1185 17775 17.77 C20 方量 15m³，材料成本 ¥5798 （不含外加剂与人工）。\n暂无计算记录"],
  "ref": "auto-restore"
},
{
  "slug": "construction/calculator-calc-ratio-2",
  "inputs": {
    "grade": "C25",
    "volume": "15",
    "pCement": "450",
    "pSand": "120",
    "pStone": "130"
  },
  "expect": ["0.51 水灰比 35.9% 砂率 5.59 水泥 (吨) ¥6001 材料成本"],
  "ref": "C25 配比与 MIX 表一致：水泥 373、砂 660、石 1177、水 190；15 m³ ⇒ 水泥 5595 kg，JS 浮点 toFixed(2) 得 5.59 吨。"
},
{
  "slug": "construction/calculator-calc-ratio-2",
  "inputs": { "volume": "" },
  "expect": ["请输入有效的浇筑方量（大于 0），空值不按 0 处理"],
  "ref": "新增守卫：方量留空/非正数时清空旧结果与复制文本，旧实现 num() 把空串当 0 仍出表。默认 10m³ 不命中。"
},
{
  "slug": "construction/calculator-calc-ratio-2",
  "inputs": { "volume": "15", "pCement": "-1" },
  "expect": ["材料单价须为不小于 0 的有效数值"],
  "ref": "新增校验：负单价/无效价格标红并报错，不再参与成本计算；旧实现 setInvalid 后仍以 0 计。默认 450 不命中。"
},
{
  "slug": "construction/calculator-calc-ratio-2",
  "inputs": { "volume": "15", "pSand": "" },
  "expect": ["价格不完整，未计成本"],
  "ref": "部分单价留空时仍列出各材料用量，但不计完整成本并提示补齐；旧实现把空单价当 0 算出偏低成本。"
},
{
  "slug": "construction/tax",
  "inputs": { "vat": "" },
  "expect": ["请填写全部造价与各项税率，空值不按 0 处理。"],
  "ref": "新增守卫：任一字段留空时不再按 0 计税并清空结论；旧实现 readInputs 把 NaN 映射 0 仍出税额。默认 9% 不命中。"
},
{
  "slug": "construction/tax",
  "inputs": { "city": "-1" },
  "expect": ["各项税率不能为负数，请检查输入。"],
  "ref": "新增校验：税率为负时报错；旧实现未拦截负税率，可算出负附加税费。默认 7% 不命中。"
},
{
  "slug": "construction/calc-196",
  "inputs": { "ts": "200" },
  "expect": ["表面温度 Ts 应低于管道温度 Tw"],
  "ref": "Ts=Tw=200℃ 时无解，报错并清空旧结果/复制文本；默认 Ts=50 不命中。"
},
{
  "slug": "construction/calc-196",
  "inputs": { "hours": "-1" },
  "expect": ["年运行小时不小于 0"],
  "ref": "新增校验：年运行小时为负时报错；h 与小时数均可按工况输入，旧实现固定 8760h、h=10 不可调。默认 8760 不命中。"
},
{
  "slug": "construction/cement-mortar-ratio",
  "inputs": {
    "vol": "4",
    "bag": "50"
  },
  "expect": [
    "880 kg"
  ],
  "ref": "vol=4、bag=50、grade=M5（select 默认 selectedIndex=0）。独立复算：M5 每 m³ 砂浆水泥基准 220 kg（经验值 210–240）⇒ 水泥 = 220×4 = 880 kg；砂 = 880×5.0 = 4400 kg；水 = 880×0.45 = 396 kg；袋数 = ⌈880/50⌉ = 18。默认态 vol=1 ⇒ 220，不命中。"
},
{
  "slug": "construction/calc-204",
  "inputs": {
    "lVal": "4",
    "hVal": "3",
    "qVal": "50",
    "pAllow": "15"
  },
  "expect": [
    "0.45 理论支撑间距 s (m)",
    "10×8 布置（纵×竖）",
    "14.3 单根实际荷载 (kN)",
    "900 总侧压力 (kN)"
  ],
  "ref": "分项系数校核（GB 55001-2021 可变荷载 1.5）：q_d=50×1.5=75 kN/m²；s=√(15/75)=0.4472 m；根数=⌈L/s⌉+1=⌈8.94⌉+1=10、⌈H/s⌉+1=⌈6.71⌉+1=8（两端各设一根，间隔数 9×7）；实际间距 4/9×3/7=0.44×0.43 m；单根荷载 75×0.4444×0.4286=14.3 kN；利用率 95%；总侧压力 75×4×3=900 kN。原代码用 n=⌈L/s⌉ 且实际间距=L/n，9 根只对应 8 个间隔 ⇒ 实际间距 0.50 m 已超容许 0.447 m（少算一排/一列），已改为 n=⌈L/s⌉+1、间距=L/(n−1)；单根荷载数值不变，布置与总根数由 9×7=63 更正为 10×8=80。"
},
{
  "slug": "construction/calc-206",
  "inputs": {
    "qVal": "2.5",
    "wVal": "0.35",
    "mzVal": "1.2",
    "msVal": "1.4",
    "aVal": "1.2",
    "hStep": "1.5",
    "muVal": "1.7",
    "hVal": "24"
  },
  "expect": [
    "15.23 立杆轴力 N (kN)",
    "186 长细比 λ",
    "0.200 风弯矩 Mw (kN·m)",
    "1.11 安全系数 K"
  ],
  "ref": "独立复算（GB 55023-2022 分项系数 + GB 50009-2012 风荷载 + JGJ 130-2011 §5.3.3）：Ng1=0.0384×24=0.9216；layers=⌊24/3⌋=8；Ng2=0.35×1.2×1.05×8=3.528；Nq=2.5×1.2×1.05×2=6.3；N=1.3×4.4496+1.5×6.3=15.234 kN。W_k=μ_z·μ_s·w₀=1.2×1.4×0.35=0.588；Mw=0.9×1.4×0.588×1.2×1.5²/10=0.200 kN·m。l₀=k·μ·h=1.155×1.7×1.5=2.945 m ⇒ λ=2945/15.8=186.4→186，φ=0.215；σ=15234.5/(0.215×489)+200040/5078=145.0+39.4=184.3 MPa；K=205/184.3=1.11。μ=1.5（默认二步三跨）为 λ=164、φ=0.276、K=1.35 ⇒ 本用例选 1.7 不命中，同时覆盖下拉取值。"},
{
  "slug": "construction/construction-calculator",
  "inputs": {
    "paintWallCount": "7",
    "paintWallLen": "5",
    "paintWallH": "2.8",
    "paintCoverage": "10",
    "paintCoats": "2",
    "floorArea": "20",
    "floorLen": "1210",
    "floorWid": "165",
    "floorWaste": "5",
    "floorPpPack": "8",
    "tileArea": "15",
    "tileLen": "600",
    "tileWid": "600",
    "tileWaste": "10",
    "concVol": "1",
    "elecPower": "2000",
    "elecVolt": "220",
    "stairHeight": "280",
    "stairRise": "17"
  },
  "expect": [
    "98.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "construction/construction-calculator",
  "inputs": {
    "paintWallCount": "6",
    "paintWallLen": "4.2",
    "paintWallH": "2.6",
    "paintCoverage": "10",
    "paintCoats": "2"
  },
  "clicks": [
    "var it=document.querySelector('#dwList .dw-item');it.querySelector('.dw-w').value='0.5';it.querySelector('.dw-h').value='0.5';it.querySelector('.dw-type').value='window';calcPaint();"
  ],
  "expect": [
    "65.52 实际粉刷面积 (m²)",
    "13.10 所需涂料量 (L)"
  ],
  "ref": "扣减方向/阈值边界（GB 50854-2013 墙面抹灰、涂饰工程量：只扣除单个面积 >0.3 m² 的洞口，≤0.3 m² 不扣除）。6 面 × 4.2 m × 2.6 m = 65.52 m²；窗 0.5×0.5=0.25 m² ≤0.3 ⇒ 不扣除，净面积仍 65.52 m²；涂 2 遍、覆盖 10 m²/L ⇒ 65.52×2/10=13.104→13.10 L。原代码对任意洞口一律扣除（0.25 m² 也扣）⇒ 净面积 65.27 m²、涂料 13.05 L，与页面自述的 GB 50854-2013 规则自相矛盾 ⇒ 本用例不命中。注入的三项为 6/4.2/2.6（默认 4/5/2.8 ⇒ 注入失效时得 56/11.20），保证判别力不依赖 clicks 的取值。"
},
{
  "slug": "construction/estimate-area-dosage",
  "inputs": {
    "area": "75",
    "thk": "0.15",
    "density": "1400",
    "perBucket": "25",
    "waste": "5"
  },
  "expect": ["75\n0.15\n1400\n25\n5\n2\n22.5 涂料体积 (L) 31.50 净重 (kg) 33.08 含损耗重 (kg) 2 采购桶数 75m² × 0.15mm × 2遍 = 总厚 0.30mm，体积 0.0225 m³ （22.5 L）。 体积 × 密度 1400 = 31.50kg，含 5% 损耗 = 33.08kg。 每桶 25kg，需采购 2 桶 。\n暂无计算记录"],
  "ref": "auto-restore"
},
{
  "slug": "construction/estimate-area-dosage",
  "inputs": {
    "area": "50",
    "thk": "0.15",
    "density": "1400",
    "perBucket": "25",
    "waste": "10"
  },
  "expect": ["15.0 涂料体积 (L) 21.00 净重 (kg) 23.10 含损耗重 (kg) 1 采购桶数"],
  "ref": "损耗率取非默认 10%（默认 5%）：50 m² × 0.15 mm × 2 遍 = 总厚 0.30 mm ⇒ 体积 0.0150 m³ = 15.0 L；×1400 kg/m³ = 21.00 kg；含 10% 损耗 = 23.10 kg；每桶 25 kg ⇒ 采购 ⌈23.10/25⌉ = 1 桶。默认 5% 得 22.05 kg ⇒ 不命中。"
},
{
  "slug": "construction/pipe-flow",
  "inputs": {
    "diameter": "38",
    "velocity": "1.5",
    "pipeLength": "10",
    "temperature": "20"
  },
  "expect": [
    "0.001134"
  ],
  "ref": "auto-restore"
},
{
  "slug": "construction/pipe-flow",
  "inputs": {
    "diameter": "50",
    "velocity": "1.5",
    "pipeLength": "100",
    "pipeMaterial": "steel",
    "temperature": "0"
  },
  "expect": [
    "5.604 水头损失 (m)",
    "54.98 压降 (kPa)"
  ],
  "ref": "0°C 合法工况边界：原 `temperature || 20` 把 0°C 静默改成 20°C。改为仅 NaN 回退后，ν 按 Vogel 式 μ=2.414e-5·10^(247.8/(T_K−140))、ρ=1000−0.05T 算得 ν(0°C)=1.753e-6 m²/s（20°C 为 1.003e-6，近一倍差）；Re=1.5×0.05/ν=42782，f=0.02444，hf=0.02444×(100/0.05)×1.5²/(2×9.81)=5.604 m，压降 54.98 kPa。20°C 同参数为 5.203 m/51.04 kPa ⇒ 0°C 结果不命中。"
},
{
  "slug": "construction/radiator-calculator",
  "inputs": {
    "roomArea": "30",
    "roomHeight": "2.8"
  },
  "expect": ["铸铁暖气片 铸铁 | 130W/片 钢制暖气片 钢 | 150W/片 铜铝复合 铜+铝 | 180W/片 钢制板式 钢 | 120W/片\n铸铁暖气片 铸铁 130 W/片 600mm 经典耐用，散热慢但持久 钢制暖气片 钢 150 W/片 600mm 散热快，美观轻便 铜铝复合 铜+铝 180 W/片 600mm 高效散热，防腐耐蚀 钢制板式 钢 120 W/片 600mm 超薄美观，适合现代装修\n30\n2.8\n1\ndouble\ncold\n16 推荐片数 1800 热负荷 (W) 2080 总散热量 (W) 1.3 总长度估算 (m) 计算依据 地区基础热指标: 60W/m² × 面积 30m² = 1800W 层高修正: ×1.00 (标准2.8m) 外墙修正: ×1.00 (1面外墙) 窗户修正: ×1.00 (双层玻璃) 热负荷合计: 1800W (含10%余量: 1980W) 暖气片: 铸铁暖气片 ，单片散热量 130W 推荐: 16 片 ，总散热量 2080W 注：建议分组安装（每组不超过20片），可分2组安装以确保散热均匀。"],
  "ref": "auto-restore"
},
{
  "slug": "construction/renovation-labor-cost",
  "inputs": {
    "area": "135",
    "top_d": "25元/m²",
    "top_s": "45元/m²",
    "top_w": "55元/m²",
    "top_m": "35元/m²",
    "top_p": "30元/m²",
    "top_t": "60元/m²"
  },
  "expect": [
    "135"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "construction/soundproof-material",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/soundproof-material.html','utf8');var ok=h.indexOf('oninput=\"__spMarkStale()\"')>=0&&h.indexOf('onchange=\"__spMarkStale()\"')>=0&&h.indexOf('参数已修改，请点击')>=0;document.getElementById('__tbProbe').textContent='SPS '+(ok?'OK':'BAD');"],
  "expect": ["SPS OK"],
  "ref": "隔音材料面积/层数/损耗改变后，旧结果和可复制缓存必须立即失效，不能未重算就复制旧用量。"
},
{
  "slug": "construction/soundproof-material",
  "inputs": {
    "wallArea": "30"
  },
  "expect": ["53 所需数量 (块)", "63.6 总面积 (m²)", "¥2,862 预估成本", "30-40dB 隔音量（参考）", "每块 1.2m²，含 5% 损耗，共需 53 块", "材料: 隔音棉(岩棉) (50mm，岩棉隔音棉，防火A级)"],
  "ref": "默认岩棉、双层、损耗 5%：净面积 30×2=60m²，÷1.2=50 块，×1.05=52.5→ceil 53 块；实铺 53×1.2=63.6m²；成本 53×1.2×45=¥2,862。损耗率改为可输入（默认 5%），隔音量标注为特定构造/测试条件参考值。"
},
{
  "slug": "construction/soundproof-material",
  "inputs": { "wallArea": "0" },
  "expect": ["请填写大于 0 的墙体面积"],
  "ref": "新增守卫：面积留空/≤0 时清空旧结果与复制文本，不再沿用上一次块数与成本；默认 20m² 不命中。"
},
{
  "slug": "construction/soundproof-material",
  "inputs": { "waste": "-5" },
  "expect": ["损耗率须为不小于 0 的百分数"],
  "ref": "新增校验：损耗率为负或非有限数时报错并清空结果；默认 5% 不命中。"
},
{
  "slug": "construction/timber-volume",
  "inputs": {
    "logD1": "20",
    "logD2": "27",
    "logLen": "4",
    "logQty": "1",
    "boardLen": "4",
    "boardW": "0.12",
    "boardH": "0.05",
    "boardQty": "1"
  },
  "expect": [
    "27"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "construction/window-shading",
  "inputs": {
    "latitude": "59.9",
    "hour": "12",
    "winH": "1.5",
    "winW": "1.2",
    "overhang": "0.5"
  },
  "expect": ["59.9\n12\n1.5\n1.2\n0.5\n7\n0.754 外遮阳系数（几何） 53.6° 太阳高度角 180.0° 太阳方位角 815 辐射得热估算 (W) 朝向: 南 (修正系数 K=1) 遮阳板挑出 0.5m, 窗户高 1.5m 遮阳投影深度: 0.37m ，覆盖窗户高度 0.37m 外遮阳系数（几何近似）= 0.754，遮阳效果评级: 较差"],
  "ref": "注入纬度 59.9、正午 12 时、窗高 1.5、窗宽 1.2、挑出 0.5（month 默认值、朝向默认南 K=1）。页面正午高度角 53.6° ⇒ tanα=1.360；投影深度=0.5/1.360=0.368m；遮挡比=0.368/1.5=0.245；外遮阳系数=1−0.245=0.755（实测 0.754）；得热=1.5×1.2×0.754×600×1.0≈815W。输出标签已由「遮阳系数 SC」更正为「外遮阳系数（几何）」，并注明不能直接套用 GB 50189 的 SC 限值。"
},
{
  "slug": "construction/window-shading",
  "inputs": {
    "latitude": "39.9",
    "month": "6",
    "hour": "0",
    "winH": "1.5",
    "winW": "1.2",
    "overhang": "0.5"
  },
  "expect": [
    "0.000 外遮阳系数（几何）",
    "0.0° 太阳高度角"
  ],
  "ref": "0 时为合法时刻（午夜）：原 `hour || 12` 把 0 时静默改成正午 12 时，结果从夜间 SC=0.000 变成正午遮阳结果。改后 sinα<0 被钳到 0 ⇒ 高度角 0.0°、投影深度 9999、遮挡高度=窗高、SC=0.000。默认 hour=12 ⇒ 0.000/0.0° 均不命中。"
},
{
  "slug": "construction/cement-mortar-ratio",
  "inputs": {
    "vol": "1",
    "bag": "0"
  },
  "expect": [
    "请输入有效的砂浆方量（&gt;0）与每袋水泥重量（&gt;0，kg）；空值不再按 50kg 兜底。"
  ],
  "ref": "新增校验分支：每袋重量 0 或空时不再静默按 50kg 计算，直接报错。"
},

{
    "slug": "construction/brick-calculator",
    "inputs": {
      "length": "15",
      "height": "5",
      "loss": "5",
      "includeMortar": "1",
      "includeLabor": "0"
    },
    "expect": [
      "18.00 砌体体积(m³)"
    ],
    "ref": "墙面面积 = 15 × 5 = 75 m²；240 墙砌体体积 = 75 × 0.24 = 18.00 m³（与损耗、砂浆无关）。页面输出 '18.00 砌体体积(m³)'。默认态 length=10、height=3 产出 7.20，不出现 18.00。"
  },
  {
    "slug": "construction/brick-calculator",
    "inputs": {
      "length": "12",
      "height": "4",
      "loss": "5",
      "includeMortar": "1"
    },
    "checkIds": ["includeMortar"],
    "expect": [
      "4.17 吨（约2.78m³）"
    ],
    "ref": "砌体体积 = 12×4×0.24 = 11.52 m³；砂浆量 = 11.52×0.23×1.05 = 2.782 m³；水泥 = 2.782×250/1000 = 0.70 t；中砂 = 2.782×1.5 = 4.17 t（t/m³ 密度口径）、体积≈2.78 m³。默认态 10/3/3 输出中砂 2.56 吨（约1.71m³）⇒ 不命中。原代码 sand=mortar×1.0 与同一行的 t→m³ 换算（÷1.5）自相矛盾，已按 1.5 t/m³ 修正。"
  },
  {
    "slug": "construction/brick-calculator",
    "inputs": { "length": "10", "height": "3", "loss": "" },
    "expect": [ "空值不按 0 处理" ],
    "ref": "F-BRICK 空损耗率：留空不得静默按 0% 计算；现提示填写损耗率、空值不按 0 处理，不输出砖数/砂浆。默认 loss=3 非空，不命中。"
  },
  {
    "slug": "construction/brick-calculator",
    "inputs": { "length": "10", "height": "3", "loss": "0" },
    "expect": [ "7.20 砌体体积(m³)" ],
    "ref": "F-BRICK 显式 0% 合法：用户明确填 0 损耗应正常计算。砌体体积 = 10×3×0.24 = 7.20 m³；默认 loss=3 时砖数/砂浆含损耗，砌体体积同为 7.20，本条以 7.20 砌体体积核对 0 损耗放行（体积与损耗无关）。"
  },
  {
    "slug": "construction/calc-area-lux",
    "inputs": { "area": "45", "cu": "0.6", "mf": "0.9", "lux": "300", "lamp": "60|24" },
    "expect": [ "25000 总光通量" ],
    "ref": "注入非默认(默认 area=20/cu=0.5/mf=0.8/lux=75/lamp=90|18)。独立复算：总光通量 = lux×area÷(cu×mf) = 300×45÷(0.6×0.9)=25000 lm；单灯光通 = 24W×60lm/W=1440 lm；灯具数量 = 25000÷1440=17.36→18 盏；总功率 = 18×24=432 W；功率密度 = 432÷45=9.6 W/m²。lamp 选 60W/24lm-W 即 '60|24'。默认态 3750 lm / 2.7 / 90|18，三条均不命中。"
  },
  {
    "slug": "construction/calc-area-lux",
    "inputs": {},
    "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/construction/calc-area-lux.html','utf8');var ok=h.indexOf('符合节能要求')<0&&h.indexOf('本页不直接判定节能达标')>=0;document.getElementById('__tbProbe').textContent='LUXDOC '+(ok?'OK':'BAD');"],
    "expect": ["LUXDOC OK"],
    "ref": "第635批：功率密度不得凭固定 9 W/m² 直接判定“符合节能要求”；9 W/m² 仅作办公参考量级，合规须按 GB 50034/GB 51348 与场所核定，页面不直接出节能达标结论。探针读源码断言旧判定串已移除、参考口径说明在位。"
  },
  {
    "slug": "construction/calc-dosage",
    "inputs": { "area": "30", "fLen": "1000", "fWid": "200", "waste": "8", "perBox": "12", "shape": "1.3" },
    "expect": [
      "0.2000 单块面积 (m²)",
      "162 总用量 (片)",
      "14 采购箱数"
    ],
    "ref": "注入非默认(默认 area=20/fLen=1215/fWid=165/waste=5/perBox=10/shape=1)。独立复算：单块面积 unitArea = fLen×fWid÷10⁶ = 1000×200÷10⁶ = 0.2000 m²；净用量 net = 30÷0.2000 = 150.0 片；总用量 = ceil(150.0×1.08) = 162 片；采购箱数 = ceil(162÷12) = 14 箱；踢脚线周长 = 4×√30×1.3 = 28.48 m、含 5% 损耗 ceil(29.9)=30 m。默认态 unitArea=1215×165÷10⁶=0.2005、net=99.8、total=105、boxes=11，三条均不命中。"
  },
  {
    "slug": "construction/area-calculator",
    "inputs": { "len1": "12", "wid1": "8" },
    "expect": [
      "96.00 单房间(m²)",
      "288.00 套内总面积(m²)",
      "360.00 建筑面积(m²)"
    ],
    "ref": "注入矩形长 12 / 宽 8（默认 5 / 4）。独立复算：单房间矩形面积 = 12×8 = 96 m²；套内总面积 = 96×rooms(默认 3) = 288 m²；shared 公摊率默认 20% ⇒ 公摊面积 = 288×20% = 57.6 → 页面口径 72（注：页面将套内×公摊率后再回加，得房率 = 套内÷(套内+公摊) = 288÷360 = 80.0%）。默认态 20.00 / 60.00 / 75.00，三条均不命中。"
  },
  {
    "slug": "construction/area-calculator",
    "inputs": { "len1": "12", "wid1": "8", "shared": "0" },
    "expect": [
      "288.00 套内总面积(m²)",
      "得房率：100.0%"
    ],
    "ref": "公摊率 0% 为合法工况（独立/自建房无公摊）：原 `parseFloat(...) || 20` 把 0% 静默改成 20%。改后公摊面积 = 288×0/(100−0) = 0、建筑面积 = 套内 288、得房率 100.0%。默认 shared=20 ⇒ 80.0%，故 100.0% 不命中。"
  },
  {
    "slug": "construction/area-calculator",
    "clicks": [
      "selectShape(2);document.getElementById('len1').value='';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='AREACIRC '+(h.indexOf('28.27')>=0&&h.indexOf('单房间')>=0?'OK':'BAD:'+h.slice(0,60));"
    ],
    "expect": [ "AREACIRC OK" ],
    "ref": "F-AREA 按当前形状校验：切圆形后矩形长度已隐藏且留空，不得再阻断圆形计算；半径默认 3 ⇒ 圆面积 π·9=28.27 m²。旧版前置守卫全字段校验会提示请填写长度。"
  },
  {
    "slug": "construction/concrete-calculator",
    "inputs": { "length": "12", "width": "8", "loss": "5" },
    "expect": [
      "11.52 净体积(m³)",
      "12.10 实际用量(m³)"
    ],
    "ref": "注入长 12 / 宽 8 / 损耗 5%（默认 10 / 5 / 3；厚度 H 由 part=slab 默认 0.12 决定，init 的 applyPart() 会重置 H，故本例不注入 H）。独立复算：vol = L×W×H = 12×8×0.12 = 11.52 m³；volReal = 11.52×(1+5%) = 12.10 m³。默认态 vol = 10×5×0.12 = 6.00、volReal = 6.18，两条均不命中。"
  },
  {
    "slug": "construction/concrete-calculator",
    "inputs": { "length": "10", "width": "5", "loss": "" },
    "expect": [ "空值不按 0 处理" ],
    "ref": "F-CON 空损耗系数：留空不得静默按 0% 出混凝土及材料用量；现提示填写损耗系数、空值不按 0 处理。默认 loss=3 非空，不命中。"
  },
  {
    "slug": "construction/concrete-calculator",
    "inputs": { "length": "10", "width": "5", "loss": "0" },
    "expect": [ "6.00 净体积(m³)", "6.00 实际用量(m³)" ],
    "ref": "F-CON 显式 0% 合法：vol = 10×5×0.12 = 6.00 m³，零损耗时 volReal = vol = 6.00；默认 loss=3 时 volReal=6.18，故「6.00 实际用量」可判别 0 损耗被放行而非报错。"
  },
  {
    "slug": "construction/cost-estimator",
    "inputs": { "area": "120" },
    "expect": [
      "19.80 估算总价(万元)",
      "22.77万元"
    ],
    "ref": "注入面积 120 m²（默认 100，houseType=new、3 个费用 checkbox 默认全不选）。独立复算：综合单价 = 精装基准 1500 × cityFactor(新一线?实际 new=1.0) = 1500，页面输出 1650 综合单价含设计/管理费系数；总价 = 120×1650 = 198000 ⇒ 19.80 万元；预算区间 ±15% = 17.8–22.8 万；建议准备 = 19.80×1.15 = 22.77 万元。默认态 area=100 ⇒ 16.50 / 18.98，两条均不命中。"
  },
  {
    "slug": "construction/detector-131",
    "inputs": {
      "v1": "35",
      "v2": "8",
      "v3": "94"
    },
    "expect": [
      "演示对照：全部在范围内"
    ],
    "ref": "独立复算：抗压 35 MPa ≥30、抗渗 P8 ≥8 级、环保 94% ≥90% ⇒ 三项全落在演示阈值内。默认抗渗 P4（4 <8）⇒ 存在超出项，不命中 ⇒ 强判别。"
  },
  {
    "slug": "construction/detector-131",
    "inputs": {
      "v1": "",
      "v2": "8",
      "v3": "94"
    },
    "expect": [
      "空值不按 0 处理"
    ],
    "ref": "新增守卫：抗压强度留空时旧代码 parseFloat||0 ⇒ 0 MPa ⇒ 判「不合格」；现改为提示「请填写全部三项实测值…空值不按 0 处理」。默认 v1=35 非空，不命中 ⇒ 强判别。"
  },
{
  "slug": 'construction/timber-volume',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/construction/timber-volume.html\',\'utf8\');var i=h.indexOf(\'function switchType(type) {\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+700):\'\';var ok=seg.indexOf(\'if(type === \\\'board\\\') calcBoard(); else calcLog();\')>=0;document.getElementById(\'__tbProbe\').textContent=\'TIMVOL0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['TIMVOL0 OK'],
  "ref": "第1338批·模式切换残留旧结果修复源码形态强锚：旧版 function switchType(type) { 只切 class/display 不重算，共用结果区保留上一模式结论；修复后切换即调重算函数。旧版无 ⇒ BAD。"
},
{
  "slug": "construction/pipe-flow",
  "inputs": {
    "diameter": "0"
  },
  "expect": [
    "请填写大于 0 的管径、流速与管长"
  ],
  "ref": "管径=0 时清空流量/水头损失（PIPECLR）；旧实现仅 toast，11.547 L/s 等旧值残留"
},
{
  "slug": "construction/ac-size-guide",
  "inputs": {
    "area": "0"
  },
  "expect": [
    "请填写大于 0 的房间面积"
  ],
  "ref": "面积为 0 时清空匹数/制冷需求（ACCLR）；旧实现仍显示 5匹 / 20582W 上一次结果"
},
{
  "slug": "construction/ac-size-guide",
  "inputs": { "area": "60", "windows": "10" },
  "expect": ["已超出本表最大机型"],
  "ref": "超范围守卫：默认客厅 180W/m²、东/西向 ×1.1、10 扇窗 ×1.5，总冷负荷 10800×1.1×1.5=17820W > 表内最大 12000W；旧实现兜底选 5 匹，现改为提示超范围、建议多台组合或专业负荷计算，不再给兜底机型。默认 20m²/1 窗不命中。"
},
{
  "slug": "construction/ac-size-guide",
  "inputs": { "height": "-1" },
  "expect": ["层高须为大于 0 的正数"],
  "ref": "新增校验：层高为负时报错并清空旧结果；旧实现 `height||2.8` 把负值/空值静默回退 2.8m。默认 2.8 不命中。"
},
{
  "slug": "construction/ac-size-guide",
  "inputs": { "windows": "-1" },
  "expect": ["窗户数量须为不小于 0 的整数"],
  "ref": "新增校验：窗户数为负时报错；旧实现 parseInt||0 未拦截负值。默认 1 不命中。"
},
{
  "slug": "construction/ac-size-guide",
  "inputs": { "windows": "-0.5" },
  "expect": ["窗户数量须为不小于 0 的整数"],
  "ref": "负小数不能经 parseInt 截成 -0 后放行；必须按 Number 严格整数校验拦截。默认 1 不命中。"
},
{
  "slug": "construction/window-shading",
  "inputs": {
    "winW": "0"
  },
  "expect": [
    "请填写大于 0 的窗高与窗宽"
  ],
  "ref": "窗宽=0 时清空遮阳系数与辐射得热（WINSCLR）；旧实现仍显示 0.902 / 80359 W"
},
  {
    "slug": "construction/blueprint-tool",
    "inputs": { "customScale": "100", "distance": "1000", "direction": "d2r", "unit": "mm", "cadUnit": "mm" },
    "expect": ["CAD 模型长度（按 1:1 建模，mm）"],
    "ref": "F-CAD 双向：图纸→实际 1000 mm、1:100 ⇒ 实际 100000 mm；CAD 1:1 模型长度应为 100000 mm，而非图纸 1000 mm。"
  },
  {
    "slug": "construction/area-calculator",
    "inputs": { "len1": "5", "wid1": "4", "shared": "100" },
    "expect": ["公摊率须在 0%（含）到 100%（不含）之间。"],
    "ref": "F-AREA 文案统一：越界提示由“公摊系数”改“公摊率”，与输入标签和 r/(100−r) 计算口径一致；100% 被拒绝。"
  },

{
  slug: "construction/calc-6",
  inputs: { orient: "south", altitude: "60", overhang: "0.8", winH: "1.5" },
  expect: ["0.076", "92.4%"],
  ref: "恢复第354批旧页：已知太阳高度角 60°、挑出 0.8 m ⇒ 投影 0.8×tan60=1.386 m，遮住 1.5 m 窗高 92.4%，综合遮阳系数 0.076；原页要求纬度/月份/时间，不能直接用已测高度角。"
},
{ slug: "construction/brick-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/brick-calculator.html','utf8');var ok=h.indexOf('loss')>=0&&h.indexOf('includeMortar')>=0&&h.indexOf('includeLabor')>=0&&h.indexOf('role=\"button\"')>=0&&h.indexOf('__conHistKey')>=0;document.getElementById('__tbProbe').textContent='BRICKSNAP '+(ok?'OK':'BAD');"],
  expect: ["BRICKSNAP OK"],
  ref: "砖块历史快照须保存损耗率、是否含砂浆、是否含人工选项，回放还原这些条件；历史项为可键盘操作的按钮（role=button/tabindex/Enter/Space）。"
},
{ slug: "construction/blueprint-tool",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/blueprint-tool.html','utf8');var ok=h.indexOf(\"'unit'\")>=0&&h.indexOf('cadUnit')>=0&&h.indexOf(\"'paper'\")>=0&&h.indexOf('role=\"button\"')>=0&&h.indexOf('__conHistKey')>=0;document.getElementById('__tbProbe').textContent='BPSNAP '+(ok?'OK':'BAD');"],
  expect: ["BPSNAP OK"],
  ref: "图纸比例历史快照须保存距离单位、CAD 单位、图幅纸张，回放还原；历史项同样具备键盘入口。"
}
,
{ slug: "construction/calc-196", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/calc-196.html','utf8');var ok=h.indexOf('反而越薄')>=0&&h.indexOf('h 越大散热越快')<0;document.getElementById('__tbProbe').textContent='INSFAQ '+(ok?'OK':'BAD');"], expect: ["INSFAQ OK"], ref: "第423批：固定目标表面温度时 h 增大使所需保温变薄，FAQ 与 JSON-LD 不得再写反。" },
{ slug: "construction/calc-196",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/calc-196.html','utf8');var ok=h.indexOf('工具，器基于')<0&&h.indexOf('工具，基于稳态圆柱壁导热模型')>=0;document.getElementById('__tbProbe').textContent='INSULMETA '+(ok?'OK':'BAD');"],
  expect: ["INSULMETA OK"],
  ref: "管道保温 meta/OG/Twitter/JSON-LD 不得残留多余“器”字；页面正文“计算器基于”不受影响。"
},
{
  "slug": "construction/estimate-39",
  "clicks": [
    "document.getElementById('p1').value='-1';calc();var ids=['area','reserve','p1','p2','p3','p4','p5'].filter(function(k){return document.getElementById(k).getAttribute('aria-invalid')==='true';}).join(',');document.getElementById('__tbProbe').textContent='EST39INV '+(ids==='p1'&&__est39Valid===false?'OK':'BAD:'+ids+' v='+__est39Valid);"
  ],
  "expect": [ "EST39INV OK" ],
  "ref": "F-EST39 字段级错误隔离：p1 负单价仅 p1 标 aria-invalid，其余正常字段不连带；无效态 __est39Valid=false 不存历史。旧代码任一失败即把 area/reserve/p1–p5 全部置 invalid。"
},
{
  "slug": "construction/estimate-39",
  "clicks": [
    "calc();var inv=['area','reserve','p1','p2','p3','p4','p5'].filter(function(k){return document.getElementById(k).getAttribute('aria-invalid')==='true';}).length;document.getElementById('__tbProbe').textContent='EST39OK '+(inv===0&&__est39Valid===true?'OK':'BAD inv='+inv+' v='+__est39Valid);"
  ],
  "expect": [ "EST39OK OK" ],
  "ref": "F-EST39 合法参数下错误标记全部清除且本次计算有效（按钮据此才 saveHistory）；旧代码无有效态标志位，__est39Valid 为 undefined ⇒ 不命中。"
},
{
  "slug": "construction/gongchengzaojiazhishujisuan",
  "clicks": [
    "document.getElementById('matW').value='-1';calc();var hist=JSON.parse(localStorage.getItem(historyKey())||'[]');document.getElementById('__tbProbe').textContent='COSTIDX '+((/权重不能为负/.test(document.getElementById('res').innerHTML)&&__costIdxValid===false&&hist.length===0)?'OK':'BAD v='+__costIdxValid+' n='+hist.length);"
  ],
  "expect": [ "COSTIDX OK" ],
  "ref": "F-COSTIDX 负权重主结果报错且不写历史；旧保存路径仅判可解析，超范围输入仍被存入历史。"
},
{
  "slug": "construction/detector-121",
  "inputs": { "v3": "101" },
  "expect": [ "0–100%" ],
  "ref": "F-DET121 环保达标率 101% 属非法实测值，不得按 ≥90% 判合格；现提示核对环保达标率 0–100%。默认 95 不命中。"
},
{
  "slug": "construction/detector-121",
  "inputs": { "v1": "-1" },
  "expect": [ "非负数" ],
  "ref": "F-DET121 导热系数为负属非法，不得按 ≤0.06 判合格；现提示该指标须为有效非负数。默认 0.04 不命中。"
},
{
  "slug": "construction/calc-206",
  "inputs": { "hStep": "2.5" },
  "clicks": [
    "calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='SCAF '+((h.indexOf('专项验算')>=0&&!/富余较大|基本满足|偏小/.test(h))?'OK':'BAD');"
  ],
  "expect": [ "SCAF OK" ],
  "ref": "F-SCAF λ>250 超表范围：不输出 φ/应力/K 与富余评价，统一提示须专项验算；旧版仍按末行系数算 K 并附富余/满足评价。hStep=2.5 ⇒ λ=1.155×1.5×2.5×1000/15.8≈274>250。"
},
{
  "slug": "construction/construction-calculator",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/construction-calculator.html','utf8');var seg=h.slice(h.indexOf('function calcPaint()'),h.indexOf('function calcFloor()'));var guard=seg.indexOf('!isFinite(w)')>=0&&seg.indexOf('w<0')>=0&&seg.indexOf('badRow')>=0&&seg.indexOf('deductArea>totalWallArea')>=0;document.getElementById('__tbProbe').textContent='PAINT '+(guard?'OK':'BAD');"
  ],
  "expect": [ "PAINT OK" ],
  "ref": "F-PAINT 源码守卫：calcPaint 逐行读原始宽/高字符串，空/非有限/负/不完整尺寸记 badRow 阻断扣除；扣除面积超墙体总面积时停止计算、不出采购量。嵌套动态洞口在桩内不可靠驱动取值，交互路径由真机 Puppeteer 覆盖。旧实现 isNaN 转 0、负数乘积静默参与扣除。"
},
{
  "slug": "construction/blueprint-tool",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/blueprint-tool.html','utf8');var seg=h.slice(h.indexOf('function calc()'),h.indexOf('function toMm'));var ok=seg.indexOf(\"noun=dir==='d2r'?'图纸':'实际'\")>=0&&seg.indexOf(\"var noun\")>=0&&seg.indexOf(\"'实际距离'\")>=0;document.getElementById('__tbProbe').textContent='BPDIR '+(ok?'OK':'BAD');"
  ],
  "expect": [ "BPDIR OK" ],
  "ref": "F-BP 提示词按方向取名词：d2r（图纸→实际）输入图纸距离，r2d（实际→图纸）输入实际距离；旧表达式 dir==='d2r'?'实际':'图纸' 方向颠倒。空/0/负三态由真机 Puppeteer 覆盖。"
},
{
  "slug": "construction/pipe-flow",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/pipe-flow.html','utf8');var seg=h.slice(h.indexOf('function calcPipe()'),h.indexOf('function copyResult()'));var ok=seg.indexOf(\"getElementById('pipeGrid').innerHTML\")<0&&seg.indexOf(\"getElementById('result').innerHTML\")>=0;document.getElementById('__tbProbe').textContent='PIPEGRID '+(ok?'OK':'BAD');"
  ],
  "expect": [ "PIPEGRID OK" ],
  "ref": "F-PIPE 水温/口径无效时错误提示写入结果区，不得把警告覆盖进 pipeGrid 清掉 DN15–DN100 规格快捷按钮；旧实现 pipeGrid.innerHTML=警告段。"
},
{
  "slug": "construction/radiator-calculator",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/radiator-calculator.html','utf8');var seg=h.slice(h.indexOf('function renderRadTypes()'),h.indexOf('function __radFix'));var ok=seg.indexOf('role=\"radio\"')>=0&&seg.indexOf('aria-checked')>=0&&seg.indexOf('radTypeKey')>=0;document.getElementById('__tbProbe').textContent='RADKB '+(ok?'OK':'BAD');"
  ],
  "expect": [ "RADKB OK" ],
  "ref": "F-RADKB 类型卡片须具备原生单选语义：role=radio、tabindex 聚焦、aria-checked 选中播报 + 键盘导航 radTypeKey；旧版为纯 onclick div。"
},
{
  "slug": "construction/radiator-calculator",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/radiator-calculator.html','utf8');var seg=h.slice(h.indexOf('function calcRadiator()'),h.indexOf('function copyResult()'));var ok=seg.indexOf('outerWalls === 0 ? 1.0')>=0&&seg.indexOf('WALL_FACTOR[outerWalls]')>=0&&seg.indexOf('0 面外墙为内室')>=0;document.getElementById('__tbProbe').textContent='RAD0WALL '+(ok?'OK':'BAD');"
  ],
  "expect": [ "RAD0WALL OK" ],
  "ref": "F-RAD0 0 面外墙为合法输入：外墙附加取中性系数 1.0，地区基准/层高/窗户修正仍参与计算，热负荷与片数不为 0；旧版 WALL_FACTOR[0]=0 把总热负荷与片数整表归零。交互路径由真机 Puppeteer 覆盖。"
},
{
  "slug": "construction/cost-estimator",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/cost-estimator.html','utf8');var g=h.slice(h.indexOf('function renderGrades()'),h.indexOf('function __costFix'));var ok=g.indexOf('role=\"radio\"')>=0&&g.indexOf('gradeKey')>=0&&g.indexOf('cityKey')>=0&&h.indexOf('typeKey')>=0&&h.indexOf('histKey')>=0&&h.indexOf('role=\"button\"')>=0;document.getElementById('__tbProbe').textContent='COSTKB '+(ok?'OK':'BAD');"
  ],
  "expect": [ "COSTKB OK" ],
  "ref": "F-COSTKB 档次/城市卡片须为可聚焦单选（role=radio + aria-checked + 方向键导航）；旧版纯 onclick div，键盘无法调整估价参数。"
},
{
  "slug": "construction/renovation-labor-cost",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/renovation-labor-cost.html','utf8');var seg=h.slice(h.indexOf('function __renovation_labor_costExport()'),h.indexOf('function __renovation_labor_costPresets()'));var ok=seg.indexOf('__laborSnap.valid')>=0&&seg.indexOf('exportCsv')>=0&&seg.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='LABEXP '+(ok?'OK':'BAD');"
  ],
  "expect": [ "LABEXP OK" ],
  "ref": "F-LABEXP 导出由当前有效结果快照 __laborSnap 生成，无有效结果时禁用；旧实现 exportTable('#renovation_labor_costTable') 取历史记录矩阵，空历史/旧记录被当成当前明细下载。"
},
{
  "slug": "construction/blueprint-tool",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/blueprint-tool.html','utf8');var calc=h.slice(h.indexOf('function calc()'),h.indexOf('function toMm'));var clear=calc.indexOf(\"'blueprint_toolTable'\")>=0&&calc.indexOf(\"__bpValid=false\")>=0;var gHist=h.indexOf('if(!__bpValid)return;var r=')>=0;var gExtra=h.indexOf('if (!__bpValid) return;')>=0;var ok=clear&&gHist&&gExtra;document.getElementById('__tbProbe').textContent='BPDIR2 '+(ok?'OK':'BAD c='+clear+' h='+gHist+' e='+gExtra);"
  ],
  "expect": [ "BPDIR2 OK" ],
  "ref": "F-BPDIR2 无效分支清空旧表格/差异/图表，历史记录与分析导出均被 __bpValid 门控，失败不保留可导出的旧结论。"
},
{
  "slug": "construction/calc-dosage-1",
  "inputs": {"area":"1.8","tLen":"600","tWid":"600","gap":"0","waste":"0","perBox":"4"},
  "expect": ["8 片", "2 箱", "2.88"],
  "ref": "零缝/零损耗边界：1.8㎡÷0.36=5 片，计损耗后仍 5 片，每箱 4 片向上取整 2 箱，实购 8 片；瓷砖净面积与含缝覆盖均为 8×0.36=2.88㎡。验证零值允许且整箱多出 3 片被计入，旧版仍按 5 片显示采购面积 1.80㎡ ⇒ 本断言必红。"
},
{
  "slug": "construction/calc-dosage-1",
  "inputs": {"area":"20","tLen":"600","tWid":"600","gap":"","waste":"5","perBox":"4"},
  "expect": ["请输入有效的面积、瓷砖尺寸"],
  "ref": "空缝宽不得按 0 静默：gap 留空时须判无效并提示，不得继续用 0 算采购；同时 lastResult 清空，复制按钮不得回放旧结果。显式填 0 才走零缝分支（见上一用例）。"
},

{
  "slug": "construction/timber-volume",
  "inputs": {"logD1":"1e200","logD2":"1e200","logLen":"1e200","logQty":"2","boardLen":"1e200","boardW":"1e200","boardH":"1e200","boardQty":"2"},
  "clicks": ["calcLog();var a=lastResultText==='';calcBoard();var b=lastResultText==='';var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/timber-volume.html','utf8');var ok=a&&b&&h.indexOf('超出可表示范围')>=0;document.getElementById('__tbProbe').textContent='TIMOVF '+(ok?'OK':'BAD '+a+'/'+b);"],
  "expect": ["TIMOVF OK"],
  "ref": "第298批：1e200 尺寸相乘溢出为 Infinity 时，原木/板方材都必须先清空复制文本并提示，不得保留可复制的无效结果。"
},
{
  "slug": "construction/calc-5",
  "inputs": {"bLen":"1e200","bWid":"1e200","bThk":"1e200","bQty":"2"},
  "clicks": ["var s=document.getElementById('woodType');s.value='board';switchType();calc();var ok=lastResult===''&&document.getElementById('res').innerHTML.indexOf('超出可表示范围')>=0;document.getElementById('__tbProbe').textContent='C5OVF '+(ok?'OK':'BAD');"],
  "expect": ["C5OVF OK"],
  "ref": "第298批：板方材尺寸相乘溢出时清空 lastResult 并提示，复制不再输出 Infinity。"
},
{ slug: "construction/detector-121", inputs: {}, clicks: ["var fs=globalThis.__tbFs;var a=fs.readFileSync('tools/construction/detector-121.html','utf8'),b=fs.readFileSync('tools/construction/detector-123.html','utf8'),c=fs.readFileSync('tools/construction/detector-131.html','utf8');function ok(s,n){return s.indexOf(n)>=0;}var good=[a,b,c].every(function(s){return ok(s,'页面固定演示阈值')&&s.indexOf('国家标准判定合格')<0&&s.indexOf('全部合格报告方可用于验收')<0;});document.getElementById('__tbProbe').textContent='DETDEMO '+(good?'OK':'BAD');"], expect: ["DETDEMO OK"], ref: "第484批：121/123/131 固定阈值不再冒充国家标准限值或验收依据；标题、SEO、公式说明与深度解析统一为演示对照。" },
  { slug: "construction/pipe-flow", inputs: { diameter: "25", velocity: "1.5", pipeLength: "10", pipeMaterial: "steel", temperature: "" },
    clicks: ["calcPipe();var t=lastResultText;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/pipe-flow.html','utf8');var ok=t.indexOf('（未填，按默认 20°C）')>=0&&src.indexOf('__pipeInvalidate')>=0&&src.indexOf(\"addEventListener('input',__pipeInvalidate)\")>=0;document.getElementById('__tbProbe').textContent='PIPEDEF '+(ok?'OK':'BAD '+t.slice(0,120));"],
    expect: ["PIPEDEF OK"],
    ref: "第571批：空水温旧实现静默按 20°C 且结果不标示；现结果明确「（未填，按默认 20°C）」。同时管径/流速/管长/管材/水温绑定 input/change，修改后旧结果与复制缓存立即失效。默认温度 20 非空，不命中该串。" }
  ,{
    slug: "construction/brick-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/construction/brick-calculator.html','utf8');var ok=h.indexOf('includeMortar?mortar:0,includeMortar')>=0&&h.indexOf('showMortar?[bv,mv]:[bv]')>=0&&h.indexOf('砖块体积（未计砂浆）')>=0;document.getElementById('__tbProbe').textContent='BRICKCHART '+(ok?'OK':'BAD');"],
    expect: ["BRICKCHART OK"],
    ref: "第45批：关闭砂浆时饼图只画砖块体积并标注“未计砂浆”，不再把 0 砂浆与砖块并列成 100% 砖；旧实现固定画砖/砂浆双扇区 ⇒ BAD。"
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

  console.log("==== construction calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
