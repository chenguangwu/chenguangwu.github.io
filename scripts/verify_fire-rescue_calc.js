#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "fire-rescue/calc-pressure-1",
  "inputs": {
    "len": "30",
    "flow": "6.5"
  },
  "expect": ["65\n140\n30\n6.5\n1.83 沿程水头损失 (mH₂O) 0.0179 压力损失 (MPa) 0.179 压力损失 (bar) 0.0597 每百米损失 (MPa) 1.96 流速 (m/s) 0.0215 含局部损失估算 (MPa) 口径 65 mm ，长度 30 m ，流量 6.5 L/s ，C=140。\n暂无计算记录"],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/calc-pressure-1",
  "inputs": { "len": "30", "flow": "0" },
  "clicks": ["calc()"],
  "expect": ["0.00 沿程水头损失", "流量为 0（静止）时无沿程水头损失"],
  "ref": "第571批：零流量为合法输入（静止无沿程损失），旧实现把 Q<=0 与长度 0 一并拒绝并报错；现 Q=0 出 0 损失并附静止说明，长度 0 仍拒绝。默认 6.5 L/s 情形不含该串 ⇒ 强判别。"
},
{
  "slug": "fire-rescue/calc-time-response",
  "inputs": {
    "rti": "75",
    "tg": "300",
    "u": "2.0",
    "ti": "20",
    "tact": "68"
  },
  "expect": [
    "53.03"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/chemical-spill",
  "inputs": {
    "amount": "800",
    "wind": "3"
  },
  "expect": [
    "650m 警戒距离"
  ],
  "ref": "独立复算：泄漏量 800 kg > 500 kg 阈值 ⇒ 警戒距离 500×1.3=650 m。⚠ 原 expect '150' 为泄漏量输入回显（零判别力）；取量改 800 才能触发 >500 kg 派生分支（150 与默认 100 同为 500 m，无派生输出可锚）。默认 100 kg ⇒ 500 m，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "fire-rescue/confined-space-rescue",
  "inputs": {
    "o2": "29.5",
    "lel": "0",
    "h2s": "0",
    "co": "0",
    "entrySize": "0.6",
    "depth": "5"
  },
  "expect": [
    "超出安全范围(19.5"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/detector-11",
  "inputs": {
    "rated": "45",
    "measured": "15"
  },
  "expect": [
    "45mA"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/detector-20",
  "clicks": [
    "for(var mi=0;mi<6;mi++){for(var ii=0;ii<8;ii++){var el=document.getElementById('m'+mi+'_'+ii);if(el){el.value='2';}}}calc();"
  ],
  "expect": [
    "总体合规度： 100% 评级： 合格"
  ],
  "ref": "动态渲染的 m{mi}_{ii} 评分 select 全部置 2 分（合格）→ calc 得「总体合规度： 100% 评级： 合格」（默认全 0 → 0% 不合格）。回退默认态不命中 100%。"
},
{
  "slug": "fire-rescue/dizhensoujiuzhichengjisuan",
  "inputs": {
    "weight": "75",
    "angle": "45",
    "count": "4",
    "allow": "30"
  },
  "expect": [
    "106.07"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/fire-alarm-zone",
  "inputs": {
    "floors": "9",
    "floorArea": "2000",
    "fireZones": "2",
    "height": "3.5"
  },
  "expect": [
    "18000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/fire-alarm-zone",
  "inputs": {
    "btype": "3",
    "floors": "3",
    "floorArea": "2000",
    "fireZones": "2",
    "height": "3.5"
  },
  "expect": [
    "单层大空间按单层计"
  ],
  "ref": "单层大空间（btype=3）应把楼层数按 1 计：报警区域 2 个、建筑总面积 2000 m²；预期醒目提示文案，默认多层态不含该串 ⇒ 可判别。原代码 if(btype===1) 与 else 分支完全相同，楼层数对单层多算。"
},
{
  "slug": "fire-rescue/fire-alarm-zone",
  "inputs": {
    "floors": "9",
    "floorArea": "2000",
    "fireZones": "1.5",
    "height": "3.5"
  },
  "expect": [
    "层数与防火分区数需为正整数"
  ],
  "ref": "分区数 1.5 不得被 parseInt 截断成 1 后通过整数校验；改用 parseFloat 后 Number.isInteger 必须拦截非整数。"
},
{
  "slug": "fire-rescue/fire-extinguisher-selection",
  "inputs": {
    "area": "800"
  },
  "expect": [
    "建议配置数量：6 具（按单具 2A 折算"
  ],
  "ref": "独立复算：800 m² 中危险级 U=75 m²/A ⇒ Q=⌈800/75⌉=11A；4kg ABC 单具 2A ⇒ 具数=max(2, ⌈11/2⌉)=6。默认 100 m² ⇒ 2 具，不命中 ⇒ 强判别。"
},
{
  "slug": "fire-rescue/fire-extinguisher-selection",
  "inputs": {
    "area": "0"
  },
  "expect": [
    "请输入大于 0 的保护面积。"
  ],
  "ref": "面积=0 时旧代码 parseFloat||0 直接进入公式，输出「建议配置数量：2 具」并把保护面积显示为 0 m²（空值兜底成 0 的伪结果）；新增 >0 守卫后须提示。默认 100 m² 不命中。"
},
{
  "slug": "fire-rescue/fire-fighting-tactics",
  "inputs": {
    "fireArea": "300"
  },
  "expect": [
    "300 着火面积(m²)"
  ],
  "ref": "面积回显 + 单位标签（战术模式/水枪数不随面积变化：300 与默认 200 同为「进攻」2 支水枪，无面积派生量可锚）。⚠ 原 expect '300' 为裸输入回显。默认 200 ⇒ 200 着火面积(m²)，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  clicks: ["calc()"],
  "slug": "fire-rescue/fire-investigation",
  "inputs": {
    "burnArea": "75"
  },
  "checkIds": ["t1"],
  "expect": [
    "75 过火面积(m²)",
    "V型痕迹顶点指向起火点"
  ],
  "ref": "注入 75 m² + 勾选 t1（V 型痕迹）：统计卡回显「75 过火面积(m²)」，起火点分析给出「V型痕迹顶点指向起火点，应重点勘察V型痕迹最低点区域。」（默认无任何勾选 ⇒ 只剩勾选提示，两条均不命中 ⇒ 与空态互斥）。"
},
{
  clicks: ["calc()"],
  "slug": "fire-rescue/fire-investigation",
  "inputs": {},
  "expect": [
    "请至少勾选一项火场痕迹或起火原因线索后再分析。"
  ],
  "ref": "空态守卫（2026-11-05）：开箱无任何勾选时不再渲染「0痕迹线索 / 0原因线索」统计卡 +「自然/意外」判定 + 调查清单全套结论，只给勾选提示。默认态即本用例态 ⇒ 断言开箱交互口径；注入 t1 用例断「V型痕迹顶点指向起火点」⇒ 两态互斥。"
},
{
  clicks: ["calc()"],
  "slug": "fire-rescue/fire-investigation",
  "inputs": {
    "burnArea": ""
  },
  "checkIds": ["t1"],
  "expect": [
    "请填写过火面积（m²）后再分析。"
  ],
  "ref": "空态守卫（2026-11-05）：已勾选线索但清空过火面积 ⇒ 只给填写提示，不再把空值 parseFloat||0 成 0 并输出「0 过火面积(m²)」。⚠ 判空用原始空串——过火面积 0 m² 本身仍照常计算。"
},
{
  "slug": "fire-rescue/fire-load",
  "inputs": {
    "area": "150"
  },
  "expect": [
    "2 荷载密度 (MJ/m²)"
  ],
  "ref": "独立复算：总热值 360 MJ（木材 10 kg×18 MJ/kg ×2 行）÷ 面积 150 m² = 2.4 ⇒ 显示 2 MJ/m²。⚠ 原 expect '150' 为面积输入回显（零判别力）。默认面积下荷载密度不同，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "fire-rescue/fire-load",
  "inputs": {
    "area": "0.1"
  },
  "expect": [
    "火灾严重程度：极高"
  ],
  "ref": "360 MJ ÷ 0.1 m² = 3600 MJ/m² > 2000，判定应为最高档「极高」；默认 150 m² 为 2 MJ/m²「低」，不命中该串 ⇒ 可判别（覆盖页内分级口径与进度条上限一致性）。"
},
{
  "slug": "fire-rescue/fire-resistance-rating",
  "inputs": {
    "height": "75"
  },
  "expect": [
    "建筑高度：75.0m"
  ],
  "ref": "独立复算：默认公共建筑 50 m ⇒ 一级，注入 75 m 后输出「建筑高度：75.0m」且仍为一级；原 expect「2.00h」在默认态已出现（梁 2.00h）属逃生项，改用高度串收紧。"
},
{
  "slug": "fire-rescue/fire-resistance-rating",
  "inputs": {
    "btype": "industrial",
    "height": "12",
    "industryHazard": "丙"
  },
  "expect": [
    "丙类多层厂房耐火等级不应低于三级"
  ],
  "ref": "独立复算：单/多层厂房高度 12 m ≤ 24 m ⇒ 三级（GB 50016-2014 第 3.2.1 条，多层厂房不应低于三级）；判别器把 btype 回退到首个 option「住宅」时输出「多层住宅…」，与本串不符 ⇒ 强判别。"
},
{
  "slug": "fire-rescue/fire-resistance-rating",
  "inputs": {
    "btype": "warehouse",
    "height": "12"
  },
  "expect": [
    "仓库耐火等级不应低于二级"
  ],
  "ref": "独立复算：仓库高度 12 m ≤ 24 m ⇒ 二级（GB 50016-2014 第 3.2.1 条，仓库不应低于二级；高架仓库应为一级）；判别器把 btype 回退到首个 option「住宅」时输出「二类高层住宅」缓冲串，与本串不符 ⇒ 强判别。"
},
{
  "slug": "fire-rescue/fire-risk-assessment",
  "inputs": {
    "height": "36",
    "area": "5000",
    "density": "0.5"
  },
  "expect": [
    "53 综合风险分（0~100）"
  ],
  "ref": "独立复算：高度 36 m 档基础分 53（默认 24 m ⇒ 47）。⚠ 原 expect '36' 为建筑高度输入回显（零判别力）。默认 47 综合风险分，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "fire-rescue/high-rise-fire",
  "inputs": {
    "height": "120",
    "floors": "25",
    "fireFloor": "15",
    "ladder": "54"
  },
  "expect": [
    "超高层 建筑分类"
  ],
  "ref": "派生判定：120 m > 100 m ⇒ 超高层（默认 80 m ⇒ 高层），并据此走中转水箱/避难层供水分支。⚠ 原 expect '120' 为建筑高度输入回显（零判别力）。默认态为「高层 建筑分类」，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "fire-rescue/hydrant-flow",
  "inputs": {
    "pressure": "3.25",
    "hoseLen": "25",
    "resistA": "0.0000147",
    "sk": "13"
  },
  "expect": ["3.25\n65\n16\n25\n0.0000147\n13\n15.83 出水流量 (L/s) 57.0 出水流量 (m³/h) 3157.9 喷嘴压力 (kPa) 64.2 充实水柱 (m) 流量 15.83 L/s 水柱 64.2 m 充实水柱 64.2m ≥ 要求 13.0m，满足消防供水要求。 水力参数： • 水带阻力损失：92.1 kPa（9.21 m 水柱） • 喷嘴压力水柱 Hq：315.8 m，喷嘴系数 φ：0.0124 • 喷嘴系数 B：79.37 • 栓口压力：3250 kPa • 出水量是否达 5L/s 基准：是（室内消火栓单栓基准 5L/s）"],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/length-distance",
  "inputs": {
    "ppump": "3.8",
    "pnozzle": "0.2",
    "height": "0",
    "flow": "6.5"
  },
  "expect": ["3.8\n0.2\n0\n6.5\n65\n140\n6034.2 最大供水距离 (m) 3.6000 可用摩擦压力 (MPa) 0.00060 每米沿程损失 (MPa/m) 0.0000 高差压力 (MPa) Φ65mm / 6.5L/s / C=140 → 干线最大可铺设约 6034.2 m （约 301.7 条 20m 水带）。\n暂无计算记录"],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/post-fire-assessment",
  "inputs": {
    "fireTemp": "900",
    "duration": "2"
  },
  "expect": [
    "混凝土强度损失约70%以上"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/power-2",
  "inputs": {
    "flow": "30",
    "head": "60",
    "eff": "75",
    "sf": "1.15"
  },
  "expect": [
    "23.54"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/pressure-flow",
  "inputs": {
    "p1": "3.5",
    "p2": "0.3",
    "len": "20"
  },
  "expect": [
    "326.31"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/rescue-route",
  "inputs": {
    "floors": "15",
    "entrances": "2",
    "roadWidth": "6",
    "vehicles": "4"
  },
  "expect": [
    "15"
  ],
  "ref": "⚠ 输入回显（楼层数）。本页输出仅把楼层/出入口/道路宽度/车辆数分别回显到统计条，派生文本（4 条路线、检查清单）与数值无关 ⇒ 无任何依赖输入的派生量可锚；且首个数值卡片紧邻「building」下拉值、无单位标签，唯一可用的 `15\n2` 形态极易被默认态子串误命中 ⇒ 维持原断言（结构性不可修，见 memory 铁律） [被覆盖的前条说明：⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。]"
},
{
  "slug": "fire-rescue/rescue-route",
  "inputs": {
    "floors": "5",
    "entrances": "1",
    "roadWidth": "6",
    "vehicles": "2"
  },
  "expect": [
    "候选行动检查项（须现场确认）",
    "不是已确认可执行的行动命令",
    "不得假定临时通道可以确保分离"
  ],
  "ref": "第501批：路线列表改为候选检查项并标注使用边界；单入口只提示评估临时通道，不再宣称可确保进攻/疏散分离。"
},
{
  "slug": "fire-rescue/rope-rescue",
  "inputs": {
    "load": "150",
    "eff": "90",
    "angle": "90",
    "mbs": "30"
  },
  "expect": [
    "1.47"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/smoke-management",
  "inputs": {
    "qfire": "7500",
    "z": "5",
    "zl": "3",
    "hc": "3",
    "nports": "2",
    "portmax": "15000"
  },
  "expect": [
    "47.47 烟羽质量流量 (kg/s) 65.4 体积流量 (m³/s) 235394 排烟量 (m³/h)"
  ],
  "ref": "qfire=7500kW、z=5m、zl=3m（z>zl 走轴对称烟羽）、hc=3m、portmax=15000：Qc=5250kW，m≈47.47kg/s，V=65.4m³/s、排烟量≈235394m³/h（已含 1.2 安全系数，独立复算一致）；zl/hc 现要求 >0，原 zl=0 用例无效。"
},
{
  "slug": "fire-rescue/time-evacuation",
  "inputs": {
    "aset": "120",
    "tdet": "0",
    "tpre": "0",
    "tmove": "0"
  },
  "expect": [
    "RSET 合计须大于 0，否则安全系数无意义。"
  ],
  "ref": "新增校验分支：三项 RSET 分项全为 0 时不再输出“安全（充裕）”，直接报错。"
},
{
  "slug": "fire-rescue/smoke-management",
  "inputs": {
    "qfire": "7500",
    "z": "5",
    "zl": "0",
    "hc": "0"
  },
  "expect": [
    "请输入有效的热释放速率（&gt;0）、烟层底部高度（&gt;0）、清晰高度（&gt;0）；火焰高度限制须 ≥0（0 表示不设限）。"
  ],
  "ref": "新增校验分支：清晰高度 hc=0 时报错；火焰高度限制 zl=0 属合法（不设限），不再误判。"
},
{
  "slug": "fire-rescue/fire-extinguisher-selection",
  "inputs": {
    "area": "800",
    "fireClass": "B"
  },
  "expect": [
    "15 具（按单具 55B 折算"
  ],
  "ref": "独立复算：B 类中危险级单位灭火级别最大保护面积按 GB 50140 表 6.2.2 取 1.0 m²/B ⇒ Q=⌈800/1.0⌉=800B；单具 4kg ABC 为 55B ⇒ 具数=max(2, ⌈800/55⌉)=15。修复前误用 A 类 75 m²/A 表得 6 具 ⇒ 本串仅修复后命中。"
},
{
  "slug": "fire-rescue/fire-extinguisher-selection",
  "inputs": {
    "area": "100",
    "fireClass": "D"
  },
  "expect": [
    "按专项规范确定（GB 50140 未给出 D/F 类统一"
  ],
  "ref": "D 类金属火灾在 GB 50140 中无统一 m²/级别 基准，修复后不再套用 A 类 75 m²/A 计算并输出伪 Q 值，改为明确提示按专项规范确定；默认 A 类不命中。"
},
{
  "slug": "fire-rescue/sprinkler-design",
  "inputs": {
    "kfactor": "115"
  },
  "expect": [
    "89.7 m³（1小时）"
  ],
  "ref": "独立复算：默认中危险级作用面积 160 m²、喷头 12.5 m²/只 ⇒ 13 只；K=115、P=0.10 MPa ⇒ 单头 115 L/min=1.917 L/s，Qsys=24.92 L/s；1 小时水量=24.92×3.6=89.7 m³。修复前误将 L/s 直接乘 60 显示为 1495 L，本串仅修复后命中。"
},
{
  "slug": "fire-rescue/speed-3",
  "inputs": {
    "mass": "120",
    "dia": "12",
    "mu": "0.2",
    "wraps": "2",
    "height": "10"
  },
  "expect": [
    "120kg"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/sprinkler-design",
  "inputs": {
    "totalArea": "1500",
    "headArea": "12.5",
    "pressure": "0.10",
    "kfactor": "80"
  },
  "expect": [
    "120 总喷头数"
  ],
  "ref": "独立复算：作用面积留空取标准值（显式 0/负数现在会报错而非静默回退），1500 m² ÷ 12.5 m²/只 = 120 只（默认 1000 m² ⇒ 80 只）。⚠ 原 expect '1500' 为总面积输入回显（零判别力）。默认 80 总喷头数，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "fire-rescue/temp-6",
  "inputs": {
    "time": "15"
  },
  "expect": [
    "10.25"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/time-41",
  "inputs": {
    "thick": "15"
  },
  "expect": [
    "8 破拆时间 (s)"
  ],
  "ref": "独立复算：15 mm 厚钢板 ÷ 切割速率 120 mm/min = 0.125 min ≈ 0.13 min = 8 s（默认 10 mm ⇒ 5 s）。⚠ 原 expect '15' 为板厚输入回显（零判别力）。默认 5 破拆时间 (s)，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "fire-rescue/time-air",
  "inputs": {
    "vol": "9.8",
    "press": "30",
    "alarm": "5.5",
    "freq": "20"
  },
  "expect": ["79.0 使用时间 (min)", "气量评估： 气量充足"],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/time-evacuation",
  "inputs": {
    "aset": "15",
    "tdet": "1",
    "tpre": "2",
    "tmove": "4"
  },
  "expect": [
    "8.0 安全裕度"
  ],
  "ref": "独立复算：ASET 15.0 − RSET 7.0（探测 1+疏散前 2+行走 4）= 8.0 min 安全裕度（默认 ASET 10 ⇒ 3.0）。⚠ 原 expect '15.0' 为 ASET 输入回显（零判别力）。默认 3.0 安全裕度，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "fire-rescue/time-lux",
  "inputs": {
    "cap": "18000",
    "volt": "12",
    "power": "5",
    "eff": "100",
    "lux": "5",
    "area": "100",
    "uf": "0.7"
  },
  "expect": [
    "34.6 单灯持续"
  ],
  "ref": "独立复算：18 Ah×12 V=216 Wh ÷ 5 W ≈ 34.6 h 单灯续航。⚠ 原 expect '18000' 为电池容量回显（零判别力）。默认容量下续航不同，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "fire-rescue/ventilation-tactics",
  "inputs": {
    "btype": "2"
  },
  "expect": [
    "封堵着火层管井"
  ],
  "ref": "高层：保留封堵着火层管井步骤；疏散楼梯井/管道井不得作排烟通道，专用竖向排烟井须现场核实（原「利用楼梯井/管道井竖向排烟」冲突指令已撤除）。"
},
{
  "slug": "fire-rescue/water-rescue",
  "inputs": {
    "temp": "23",
    "velocity": "0",
    "distance": "30"
  },
  "expect": [
    "23°C"
  ],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/wildfire-spread",
  "inputs": {
    "wind": "30",
    "slope": "15",
    "humidity": "40",
    "temp": "30",
    "hours": "3"
  },
  "expect": ["30\n15\n40\n30\n3\n2\n1.84 蔓延速度(m/min) 111 蔓延速度(m/h) 100 火线强度(kW/m) 0.6 火焰高度(m) 极高火险 蔓延距离 332 m 过火面积 13.83 ha 灭火策略建议： 可直接灭火（手持工具+水） 火焰高度 0.6m。 预测详情： • 燃料模型：灌木丛（中等）（载量 7 t/ha） • 风速：30 km/h（8.3 m/s），风因子 ×8.22 • 坡度：15°，坡度因子 ×1.42 • 湿度：40%，湿度因子 ×0.80 • 预测时长：3.0 小时 • 蔓延距离：332 m（0.33 km） • 预估过火面积：13.83 ha（138315 m²）"],
  "ref": "auto-restore"
},
{
  "slug": "fire-rescue/zuranyangzhishupanding",
  "inputs": {
    "loi": "45",
    "material": "18"
  },
  "expect": [
    "18.0 氧指数"
  ],
  "ref": "派生映射：材料选聚丙烯 PP ⇒ fillLoi 写入 18 ⇒ 卡片显示 18.0 氧指数并判「易燃/不达标」（默认 PVC ⇒ 45.0 难燃）。⚠ 原 expect '18.0' 为裸数值回显。默认 45.0 氧指数，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "fire-rescue/shengsuoanquanxishu",
  "inputs": { "mbs": "50", "wll": "5" },
  "expect": ["10.00 实际安全系数", "3.33 许用载荷 (kN)", "66.7%"],
  "ref": "注入非默认（默认 mbs=30 kN 破断强力 / wll=2 kN 工作载荷，ropeType 默认生命安全绳 ⇒ 最小要求系数 15:1）。实际安全系数 = 破断强力 ÷ 工作载荷 = 50 ÷ 5 = 10.00；许用载荷 = 破断强力 ÷ 最小系数 = 50 ÷ 15 = 3.33 kN；安全度 = 10 ÷ 15 = 66.7%；10.00 < 15 ⇒ 判「危险 / 不安全」，提示更换绳索或减小载荷。默认态为 15.00 / 2.00 / 100.0% 且结论「合格 · 安全」，三串均不出现。"
},
  {
    "slug": "fire-rescue/calc-1",
    "inputs": {
      "pressure": "42",
      "coeff": "42",
      "angle": "42",
      "XYI3r59hvePgE6yBtmYxc7": "16"
    },
    "expect": [
      "42\n42\n42\n请输入有效参数。\n16"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pressure\":\"42\",\"coeff\":\"42\",\"angle\":\"42\",\"XYI3r59hvePgE6yBtmYxc7\":\"16\"}，输出区含「42\n42\n42\n请输入有效参数。\n16」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fire-rescue/calc-1",
    "inputs": {
      "pressure": "0.35",
      "coeff": "0.8",
      "angle": "60",
      "nozzle": "19"
    },
    "expect": [
      "20.90",
      "10.45",
      "26.20"
    ],
    "ref": "非默认态（0.35 MPa、折减 0.8、仰角 60°、19mm）：Hq=35 m，φ=0.0097 ⇒ Sk=35/(1+0.0097×35)×0.8=20.90 m；水平射程=20.90×cos60°=10.45 m；出口流速=√(2×9.81×35)=26.20 m/s。默认 0.30/0.9/45/19 输出 20.91，不命中 ⇒ 强判别。"
  },
  {
    "slug": "fire-rescue/calc-1",
    "inputs": {
      "pressure": "0.3",
      "coeff": "0.9",
      "angle": "45",
      "nozzle": "16"
    },
    "expect": [
      "19.68",
      "13.92"
    ],
    "ref": "同一 0.30 MPa 换 16 mm 水枪（默认口径 19 mm）：φ=0.0124 ⇒ Sk=30/(1+0.0124×30)×0.9=19.68 m；水平射程=19.68×cos45°=13.92 m。默认 19 mm 输出 Sk=20.91 m、水平射程 14.79 m ⇒ 两个锚点均不命中。⚠ 原第三个锚点「24.26」（出口流速 √(2×9.81×30)）只由压力决定、与枪口径无关，回退默认后仍为 24.26 ⇒ 逃生，已剔除。"
  },
  {
    "slug": "fire-rescue/calc-3",
    "inputs": {
      "people": "42",
      "width": "42",
      "flow": "42",
      "speed": "42",
      "distance": "42",
      "preTime": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n行走时间： 1.0 s 出口通过时间： 0.0 s 运动时间： 1.0 s（约 0.02 分钟） 所需安全疏散时间 RSET： 43.0 s"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"people\":\"42\",\"width\":\"42\",\"flow\":\"42\",\"speed\":\"42\",\"distance\":\"42\",\"preTime\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n行走时间： 1.0 s 出口通过时间： 0.…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fire-rescue/calc-2",
    "inputs": {
      "mass": "42",
      "hv": "42",
      "area": "42"
    },
    "expect": [
      "42\n42\n42\n总热值： 1,764.0 MJ 火灾荷载密度： 42.0 MJ/m² 等效木材荷载： 2.3 kg/m² 火灾严重程度等级： 低"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mass\":\"42\",\"hv\":\"42\",\"area\":\"42\"}，输出区含「42\n42\n42\n总热值： 1,764.0 MJ 火灾荷载密度： 42.0 MJ…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  { slug: "fire-rescue/fire-fighting-tactics", inputs: { fireArea: "" }, expect: ["请填写过火面积（m²）后再生成战术方案。"], ref: "空态守卫：清空过火面积后不再渲染 0 着火面积与整套战术方案，只给填写提示（旧实现 ⇒ 0 m² + 发展阶段 + 进攻模式 + 力量部署全套结论）。默认态 200 m² ⇒ 提示串不出现。" },
  { slug: "fire-rescue/fire-fighting-tactics", inputs: { structure: "2", fireArea: "300", trapped: "1", force: "6", water: "1" }, expect: ["300 着火面积(m²)", "钢结构 建筑结构", "少数 被困人员"], ref: "注入 300 m² + 钢结构 + 少数被困：输出 300 着火面积(m²)、钢结构 建筑结构、少数 被困人员、推荐战术模式：进攻（默认也可能出现进攻模式，因此不作为断言；其余三个锚均不命中）。空态另有用例。" },
{ slug:"fire-rescue/chemical-spill", inputs:{"amount":"","wind":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"fire-rescue/detector-11", inputs:{"rated":"","measured":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"fire-rescue/fire-risk-assessment", inputs:{"height":"","area":"","density":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"fire-rescue/fire-risk-assessment", inputs:{"height":"-5","area":"5000","density":"0.5"}, expect:["高度/密度 ≥0、面积 >0"], ref:"负高度不是“缺测”：旧实现仅拦截三项全空，-5 会按 0 分档出具风险结论；新增有限性/范围守卫必须提示。" },
{ slug:"fire-rescue/fire-fighting-tactics", inputs:{fireArea:"300",water:"3"}, expect:["推荐战术模式：防御","重点防御：集中有限水量"], ref:"水源不足且原为进攻时，必须先降级为防御再生成部署；旧实现先按进攻生成主攻组，再追加一句改为重点防御，结果自相矛盾。" },
{ slug:"fire-rescue/power-2", inputs:{flow:"30",head:"60",eff:"75",sf:""}, expect:["请完整填写流量、扬程、泵效率与余量系数。"], ref:"余量系数留空不得按 0 计算并输出 0 kW；旧实现 parseFloat 空值转 0，仅校验 Q/H/eff。" },
{ slug:"fire-rescue/fire-investigation", inputs:{burnArea:"75"}, checkIds:["c3","c4"], clicks:["calc()"], expect:["存在疑似助燃/多点起火线索（待物证鉴定）","以检测结果为准"], ref:"线索只能提示待核实，不得直接认定纵火：旧实现输出「人为纵火（高度怀疑）」并提示立即移交刑侦；修复后改为疑似线索、以物证鉴定与正式认定为准。" },
{ slug:"fire-rescue/fire-investigation", inputs:{burnArea:"-1"}, checkIds:["t1"], clicks:["calc()"], expect:["过火面积须为不小于 0 的有效数值。"], ref:"负过火面积不是 0：旧实现 parseFloat(-1)||0 保留 -1 并继续计算；新增范围守卫必须拦截。" },
{ slug:"fire-rescue/time-evacuation", inputs:{aset:"120",tdet:"0",tpre:"0",tmove:"60"}, clicks:["calc()"], expect:["充裕区间（参考）","不代表工程合规"], ref:"比值 2.0 只能给出参考区间，不能声称“安全（充裕）/满足重要场所要求”；旧实现对 ≥1.5 直接判安全达标。" },
{ slug:"fire-rescue/rescue-route", inputs:{"floors":"","entrances":"","roadWidth":"","vehicles":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"fire-rescue/post-fire-assessment", inputs:{fireTemp:"",duration:""}, clicks:["calc()"], expect:["缺测不会按 0 计算"], ref:"第490批：火灾温度/持续时间缺测必须拒绝，不得 parseFloat||0 后输出损伤等级和继续使用结论。" },
{ slug:"fire-rescue/post-fire-assessment", inputs:{fireTemp:"0",duration:"0"}, clicks:["calc()"], expect:["损伤评估分（0~100）","须经专业鉴定确认后方可继续使用"], ref:"第490批：真实 0 仍可计算，与缺测区分；轻微损伤也不再直接写“可继续使用”，改为须专业鉴定确认。" }
,{ slug:"fire-rescue/fire-risk-assessment", inputs:{height:"24",area:"5000",density:"0.5",btype:"3"}, checkIds:["f1","f2","f3","f5"], clicks:["calc()"], expect:["18","低风险"], ref:"第492批：默认参数基础 47、四项设施减免 29、综合 18 低风险；深读示例曾写减免 0、综合 47、建议增设已勾选喷淋报警，与实际不符。" }
,{ slug:"fire-rescue/fire-risk-assessment", clicks:["var s=__tbFs.readFileSync(process.cwd()+'/tools/fire-rescue/fire-risk-assessment.html','utf8');var ok=s.indexOf('输入有效性')>=0&&s.indexOf(\"en?'Pass':'通过'\")<0&&s.indexOf('__fire_risk_assessmentRender(allKeys,rk,en)')>=0;document.getElementById('__tbProbe').textContent='FIREHIST '+(ok?'OK':'BAD');"], expect:["FIREHIST OK"], ref:"第492批：历史表头改“输入有效性/有效/无效”，不再用通过/未通过冒充风险结论；表头取全量字段，缺记录显示未记录。" }
,{ slug:"fire-rescue/dizhensoujiuzhichengjisuan", inputs:{weight:"50",angle:"45",count:"4",allow:"30"}, clicks:["calc();var s=__tbFs.readFileSync(process.cwd()+'/tools/fire-rescue/dizhensoujiuzhichengjisuan.html','utf8');var ok=s.indexOf('单杆容许/轴力比值 K')>=0&&s.indexOf('满足安全要求')<0&&s.indexOf('稳定安全系数')<0&&s.indexOf('不代表整体安全')>=0;document.getElementById('__tbProbe').textContent='EQSAFE '+(ok?'OK':'BAD');"], expect:["EQSAFE OK"], ref:"第492批：K 仅单杆许用值/轴力比，结果不再输出“满足安全要求/不安全”或“稳定安全系数”，明确不校核节点、地基、杆件稳定与荷载分布。" }
  ,{ slug: "fire-rescue/calc-time-response", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/fire-rescue/calc-time-response.html','utf8');var ok=h.indexOf('响应时间分段（演示阈值）')>=0&&h.indexOf('时间分段仅为演示')>=0&&h.indexOf('Estimate sprinkler response time from RTI')>=0;document.getElementById('__tbProbe').textContent='RTIDEMO579 '+(ok?'OK':'BAD');"], expect: ["RTIDEMO579 OK"], ref: "第579批：结果时间分段明确标注为演示阈值、非喷头 RTI 分类；英文描述改为实际输入，不再声称顶棚高度与火灾增长。" }
  ,{ slug: "fire-rescue/confined-space-rescue", inputs: {o2:"20.9",lel:"11",h2s:"0",co:"0",entrySize:"0.6",depth:"5"}, clicks:["var r=document.getElementById('result').textContent;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fire-rescue/confined-space-rescue.html','utf8');var ok=r.indexOf('禁止进入')>=0&&r.indexOf('防护后可进入')<0&&r.indexOf('可正常作业')<0&&r.indexOf('条件基本安全')<0&&r.indexOf('准入建议')<0&&h.indexOf('佩戴正压呼吸器后方可进入')<0&&h.indexOf('条件基本安全，可正常作业')<0&&h.indexOf('任一气体超出')>=0;document.getElementById('__tbProbe').textContent='CS823 '+(ok?'OK':'BAD');"], expect:["CS823 OK", "禁止进入"], ref:"第823批：LEL 11% 超出 10% 参考限值即提示禁止进入，与 FAQ/公式/限值卡口径统一；删除防护后可进入/可正常作业等准入结论，明确本页不出具入场许可、不替代现场许可与连续检测。" }
  ,{ slug: "fire-rescue/zuranyangzhishupanding", inputs: {loi:"35",material:"0"}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fire-rescue/zuranyangzhishupanding.html','utf8');var ok=h.indexOf('B1 难燃')<0&&h.indexOf('B2 可燃')<0&&h.indexOf('几乎不可燃')<0&&h.indexOf('判为「极难燃」')<0&&h.indexOf('非标准分级')>=0&&h.indexOf('不判定 GB 8624 燃烧性能等级')>=0&&h.indexOf('g.b1')<0&&h.indexOf('gb8624:')<0;document.getElementById('__tbProbe').textContent='LOI822 '+(ok?'OK':'BAD');"], expect:["35.0", "高氧指数（≥32）", "非标准分级", "LOI822 OK"], ref:"第822批：LOI 单项只输出非标准试验参考区间（<21/21–27/27–32/≥32），统一 classify 与对照表阈值，删除 GB 8624 分级与自熄/不可燃结论；35% 落高氧指数区间。" }
  ,{ slug: "fire-rescue/calc-time-response", inputs: {rti:"50",tg:"300",u:"2.0",ti:"20",tact:"68"}, expect:["6.65", "35.4"], clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fire-rescue/calc-time-response.html','utf8');var ok=h.indexOf('RTI = √(τu)')<0&&h.indexOf('RTI = τ·√u')>=0&&h.indexOf('RTI=(τ·u)^0.5')<0&&h.indexOf('阶跃为恒定值')>=0&&h.indexOf('不能直接用于喷头布置')>=0&&h.indexOf('不替代规范设计计算')>=0&&h.indexOf('判为快速响应。')<0;document.getElementById('__tbProbe').textContent='RTI821 '+(ok?'OK':'BAD');"], expect:["RTI821 OK"], ref:"第821批：统一 RTI=τ·√u 定义（与 τ=RTI/√u 一致），注明阶跃恒定气流/集总热容假设与忽略项，删除设计/性能化/ASET 承诺，算例不再把 6.65 s 说成快速响应判定。" }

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

  console.log("==== fire-rescue calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
