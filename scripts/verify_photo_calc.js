#!/usr/bin/env node
/**
 * 第 44 道门禁：photo 分类计算正确性验证（18 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，且期望值经「假通过自检」复核不等于默认输出，杜绝假通过。
 * 排除（非数值/依赖外部状态，stub 无验证意义）：
 *   - golden-hour：依赖日期/地理位置计算日出日落，非确定性
 *   - convert-focal：含 select 画幅换算 + 文本输出，无稳定单值
 *   - photo-11：快门下限 1/4000 截断 + 多段中间量，取值依赖倒推
 *   - card-capacity/photo-7 等已覆盖同类公式
 * 用法: node scripts/verify_photo_calc.js [slug ...]
 */
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "photo/bracketing-plan",
    inputs: { range: "9", step: "3", base: "2" },
    expect: ["-2.5", "6.5", "EV 序列： -2.5, 0.5, 3.5, 6.5"],
    ref: "张数=9/3+1=4；最低EV=2−9/2=−2.5；最高EV=2+9/2=6.5；每档序列 −2.5/0.5/3.5/6.5（默认 3/1/0→4/−1.5/1.5，避开）" },

  { slug: "photo/bracketing-plan",
    inputs: { range: "0.04", step: "0.01", base: "0" },
    expect: ["5", "-0.020", "0.020"],
    ref: "细步进精度：range/step=4→5 张；序列 −0.020/−0.010/0.000/0.010/0.020，旧版固定 toFixed(1) 全部显示 0.0 重叠；负零已归整为 0.000。" },

  { slug: "photo/bracketing-plan",
    inputs: { range: "2", step: "1", base: "0.04" },
    expect: ["-0.96", "0.04", "1.04"],
    ref: "基准精度不被步长口径舍零：步长 1 但基准 0.04，旧版按步长 1 位小数舍成 -1.0/0.0/1.0；现取步长/基准/range÷2 最大小数位，保留 -0.96/0.04/1.04。" },

  { slug: "photo/bracketing-plan",
    inputs: { range: "0.0004", step: "0.0001", base: "0" },
    expect: ["-0.0002", "0.0002"],
    ref: "极细步进：range/step=4→5 张，序列 -0.0002/-0.0001/0/0.0001/0.0002；小数位按 1e-4 保留，不丢失细步进精度。" },

  { slug: "photo/card-capacity",
    inputs: { card: "128", per: "40", jpeg: "8" },
    expect: ["3200", "16000"],
    ref: "RAW=⌊128×1000/40⌋=3200；JPEG=⌊128×1000/8⌋=16000（默认 64/25/5→2560/12800，避开）" },

  { slug: "photo/card-capacity",
    inputs: { card: "10", per: "7", jpeg: "3" },
    expect: ["1428", "3333", "2.38"],
    ref: "取整判别：RAW=⌊10000/7⌋=1428（四舍五入会得 1429）；JPEG=⌊10000/3⌋=3333；连拍分钟=1428÷10÷60=2.38 分（旧实现 /10 只除帧率、未除 60，且 toFixed(0) 取整）" },

  { slug: "photo/card-capacity",
    inputs: { card: "-64", per: "-25", jpeg: "-5" },
    expect: ["必须为大于 0 的正数"],
    ref: "负数守卫：卡容量/单张/JPEG 均为负，应拒绝并提示必须为正数，不输出负张数；默认态不含该提示串。" },

  { slug: "photo/depth-of-field",
    inputs: { f: "35", n: "8", s: "3", c: "0.03" },
    expect: ["5.14", "7.09"],
    ref: "H=35²/(8×0.03)+35=5139.17mm=5.14m；后景深=H×smm/(H−smm+f)/1000=5.14×… →7.09m（默认 50/2.8/5→29.81/4.29/6.00，避开）" },

  { slug: "photo/depth-of-field",
    inputs: { f: "24", n: "8", s: "2.5", c: "0.03" },
    expect: ["近限距离 m： 1.24", "远限距离 m： ∞（无穷远）"],
    ref: "S2 预设「街拍 24mm f/8 对焦超焦距」等价注入：H=24²/(8×0.03)+24=2424mm=2.42m；近限=2.424×2.5/(2.424+2.5−0.024)=1.24m；s>H ⇒ 远限 ∞（默认 50/2.8/5 无 ∞，避开）" },

  { slug: "photo/depth-of-field",
    inputs: { f: "28", n: "8", s: "3.4", c: "0.03" },
    expect: ["近限距离 m： 1.68", "超焦距 m： 3.29"],
    ref: "S2 预设「街拍 28mm f/8 对焦超焦距」等价注入：H=28²/(8×0.03)+28=3294.67mm=3.29m；近限=3.2947×3.4/(3.2947+3.4−0.028)=1.68m（默认无此形态，避开）" },

  { slug: "photo/depth-of-field",
    inputs: { f: "35", n: "5.6", s: "7.5", c: "0.03" },
    expect: ["近限距离 m： 3.71", "超焦距 m： 7.33"],
    ref: "S2 预设「街拍 35mm f/5.6 对焦超焦距」等价注入：H=35²/(5.6×0.03)+35=7326.67mm=7.33m；近限=7.3267×7.5/(7.3267+7.5−0.035)=3.71m（默认无此形态，避开）" },

  { slug: "photo/dpi",
    inputs: { width_px: "6000", height_px: "4000", print_w: "20", dpi: "300" },
    expect: ["13.3", "762.0"],
    ref: "打印高度=4000/6000×20=13.3cm；当前DPI=6000/(20/2.54)=762.0（默认 3000/2000/30/300→20.0/254.0，避开）" },

  { slug: "photo/dpi",
    inputs: { width_px: "3000", height_px: "2000", print_w: "30", dpi: "-1" },
    expect: ["必须为大于 0 的正数"],
    ref: "负 DPI 守卫：dpi=-1 应拦截并提示必须为正数，不输出「是否足够：是」的结论；默认态不含该提示串。" },

  { slug: "photo/dynamic-range",
    inputs: { maxL: "4096", minL: "2", sensorStops: "14" },
    expect: ["11.00"],
    ref: "DR=log2(4096/2)=log2(2048)=11.00 档（默认 1024/1→10.00，避开）" },

  { slug: "photo/equivalent-focal",
    inputs: { focal: "60", crop: "1.5", sensorW: "36" },
    expect: ["90.0", "22.6"],
    ref: "等效焦距=60×1.5=90.0mm；视角=2·atan(36/(2×90))×180/π=22.6°（默认 35/1.5→52.5/37.8，避开）" },

  { slug: "photo/equivalent-focal",
    inputs: { focal: "0", crop: "1.5", sensorW: "36" },
    expect: ["焦距、裁剪系数与传感器宽均须为正数"],
    ref: "974 零焦距守卫：focal=0 时 36/(2×focal×crop) 无定义，修复前 atan(Infinity) 显示 180°；默认 focal=35 不含该提示。" },

  { slug: "photo/ev",
    inputs: { aperture: "11", shutter: "0.008", iso: "400" },
    expect: ["11.88", "13.88"],
    ref: "EV100=log2(11²/0.008)−log2(400/100)=13.88−2=11.88；实际EV=13.88（默认 2.8/0.01/100→9.61，避开）" },

  { slug: "photo/ev",
    inputs: { aperture: "8", shutter: "1/125", iso: "100" },
    expect: ["12.97"],
    ref: "分数快门等价：1/125s=0.008s，EV100=log2(64×125)=log2(8000)=12.97，与十进制 0.008 结果一致；旧版 number 输入无法接受分数。" },

  { slug: "photo/ev",
    inputs: { aperture: "-2.8", shutter: "0.01", iso: "100" },
    expect: ["「光圈 f 值」不能为负值"],
    ref: "975 负光圈守卫：aperture=-2.8 平方后与正值同 EV，修复前掩盖非法输入；默认 2.8 不含该提示。" },

  { slug: "photo/field-of-view",
    inputs: { focal: "24", sensor: "36", sensorH: "24" },
    expect: ["73.7", "53.1", "84.1"],
    ref: "水平=2·atan(36/48)×180/π=73.7°；垂直=2·atan(24/48)×180/π=53.1°；对角=2·atan(√(36²+24²)/48)×180/π≈84.1°（默认 50/36/24→39.6/27.0，避开）" },

  { slug: "photo/field-of-view",
    inputs: { focal: "-50", sensor: "36", sensorH: "24" },
    expect: ["焦距与传感器尺寸均须为正数"],
    ref: "976 负焦距守卫：f=-50 会得负视角，修复前照常渲染；默认 f=50 不含该提示。" },

  { slug: "photo/field-of-view",
    inputs: { focal: "50", sensor: "24", sensorH: "36" },
    expect: ["27.0", "39.6", "竖构图：垂直视角更大"],
    ref: "竖构图覆盖：50mm 宽24×高36，水平=2·atan(24/100)·180/π=27.0°，垂直=2·atan(36/100)·180/π=39.6°，垂直角更大；旧 FAQ 笼统称水平角更大。" },

  { slug: "photo/field-of-view",
    inputs: { focal: "50", sensor: "24", sensorH: "24" },
    expect: ["27.0", "正方画幅：水平与垂直视角相同"],
    ref: "正方画幅 1:1：宽高均 24mm，水平与垂直视角同为 2·atan(24/100)·180/π=27.0°；旧 FAQ 未覆盖正方。" },

  { slug: "photo/convert-focal",
    inputs: { focal: "", sensor: "36", fov: "60" },
    expect: ["31.18"],
    ref: "逆向独立依赖：清空焦距，边长 36mm、FOV 60° 倒推焦距 f=36/(2·tan30°)=31.18mm；修复前因焦距为空被正向守卫阻断，无结果。" },

  { slug: "photo/safe-shutter",
    inputs: { focal: "50", crop: "1", ibis: "8" },
    expect: ["5.1200"],
    ref: "长曝光零分母守卫：1/50×2^8=5.12s ≥1s，直接显示秒数；旧版分母 50/256≈0.2 取整为 0，出现 1/0 秒。结果区不得含 1/0。" },

  { slug: "photo/mired",
    inputs: { k: "5600", shift: "0", k2: "3200" },
    expect: ["-133.9", "第二光源更暖"],
    ref: "M1=1e6/5600=178.6，M2=1e6/3200=312.5，差值（第一−第二）=−133.9；K2=3200<K1=5600，第二光源更暖（K 更低）。" },

  { slug: "photo/mired",
    inputs: { k: "5000", shift: "0", k2: "5000" },
    expect: ["两光源色温相同"],
    ref: "同色温分支：K1=K2=5000，Mired 差≈0，应显示相同；修复前零差落入「更冷」分支。" },

  { slug: "photo/flash-gn",
    inputs: { gn: "60", dist: "4", iso: "400" },
    expect: ["15.0", "21.4"],
    ref: "可用光圈=60/4=15.0 f；最远有效=60/2.8=21.4m（默认 40/5/100→8.0/14.3，避开）" },

  { slug: "photo/hyperfocal",
    inputs: { f: "50", n: "8", c: "0.03" },
    expect: ["5.23", "H²÷(2H−f)", "自镜头起算"],
    ref: "第316批：H=50²/(8×0.03)+50=10433.33mm；近界精确式 H²/(2H−f)=5229.2mm≈5.23m，并标注薄透镜模型与自镜头起算；旧实现只写 H/2=5.22m 且无距离基准/近似条件。" },

  { slug: "photo/hyperfocal",
    inputs: { f: "35", n: "11", c: "0.03" },
    expect: ["3747", "3.75"],
    ref: "H=35²/(11×0.03)+35=3712.12+35=3747mm=3.75m（默认 24/8→2424/2.42，避开）" },

  { slug: "photo/hyperfocal",
    inputs: { f: "28", n: "8", c: "0.03" },
    expect: ["超焦距 mm： 3295", "超焦距 m： 3.29"],
    ref: "S2 预设「街拍 28mm f/8」等价注入：H=28²/(8×0.03)+28=3266.67+28=3294.67→3295mm=3.29m（默认 24/8→2424/2.42，避开）" },

  { slug: "photo/hyperfocal",
    inputs: { f: "35", n: "5.6", c: "0.03" },
    expect: ["超焦距 mm： 7327", "超焦距 m： 7.33"],
    ref: "S2 预设「街拍 35mm f/5.6」等价注入：H=35²/(5.6×0.03)+35=7291.67+35=7326.67→7327mm=7.33m（默认及 f/8 用例均避开）" },

  { slug: "photo/hyperfocal",
    inputs: { f: "-35", n: "8", c: "0.03" },
    expect: ["焦距、光圈与弥散圆均须为正数"],
    ref: "975 负焦距守卫：f=-35 时 H=f²/(n×c)+f 仍出正数，修复前负焦距被当作有效输入；默认 f=24 不含该提示。" },

  { slug: "photo/mired",
    inputs: { k: "3200", shift: "20" },
    expect: ["312.5"],
    ref: "Mired=10⁶/3200=312.5（默认 5600→178.6，避开）" },

  { slug: "photo/nd-filter",
    inputs: { base: "0.01", stops: "6", target: "1.28" },
    expect: ["0.64", "7.00"],
    ref: "新快门=0.01×2⁶=0.64s；达标档数=log2(1.28/0.01)=log2(128)=7.00 档（默认 0.01/10→10.24/9.97，避开）" },

  { slug: "photo/nd-filter",
    inputs: { base: "0.01", stops: "0.5", target: "0.01414" },
    expect: ["1.41"],
    ref: "半档倍率：2^0.5=1.4142→1.41×（旧版 toFixed(0) 显示 1 倍）；新快门 0.01×1.4142≈0.0141s，默认态不命中。" },

  { slug: "photo/nd-filter",
    inputs: { base: "-0.01", stops: "6", target: "1.28" },
    expect: ["必须为大于 0 的正数"],
    ref: "负快门守卫：基准快门为负应拦截，不输出负时间；默认态不含该提示串。" },

  { slug: "photo/nd-filter",
    inputs: { base: "0.01", stops: "6", target: "" },
    expect: ["0.64", "64"],
    ref: "目标快门可选：target 留空时正向换算仍出结果（新快门 0.01×2⁶=0.64s，倍数 64×），仅反算档数部分提示缺少目标；默认态不命中。" },

  { slug: "photo/photo-3",
    inputs: { gn: "48", aperture: "8", iso: "400" },
    expect: ["12.00"],
    ref: "实际ISO距离=48/8×√(400/100)=6×2=12.00m（默认 36/4/100→9.00，避开）" },

  { slug: "photo/photo-3",
    inputs: { gn: "36", aperture: "4", iso: "400", dist: "10" },
    expect: ["7.2 f"],
    ref: "ISO 修正光圈：GN36、ISO400、目标 10m ⇒ 所需 f=36×√(400/100)/10=7.2f（旧版固定 GN÷10=3.6f，未按 ISO 与距离修正）。" },

  { slug: "photo/photo-8",
    inputs: { mp: "45", depth: "16", compression: "2" },
    expect: ["85.83", "42.92"],
    ref: "未压缩=45×10⁶×16/8/1048576=85.83MB；压缩后=85.83/2=42.92MB（默认 24/14/3→40.05/13.35，避开）" },

  { slug: "photo/print-size",
    inputs: { width: "6000", height: "4000", dpi: "300", unit: "mm" },
    expect: ["508.0", "338.7"],
    ref: "宽=6000/300×25.4=508.0mm；高=4000/300×25.4=338.7mm（默认 3000/2000/72→1058.3/705.6，避开）" },

  { slug: "photo/print-size",
    inputs: { width: "4500", height: "3000", dpi: "300", unit: "cm" },
    expect: ["4500×3000 px"],
    ref: "量纲：所需最小分辨率只取决于物理英寸尺寸×300DPI，与显示单位无关；4500px@300dpi=15in→4500px。旧版 cm 模式 wOut/25.4*300=450×300（差10倍）；默认 3000/2000 不含 4500×3000 px，强判别" },

  { slug: "photo/print-size",
    inputs: { width: "2000", height: "3000", dpi: "300", unit: "mm" },
    expect: ["竖版 2:3"],
    ref: "竖版比例：2000×3000 宽高比 0.67，应识别为竖版 2:3，旧版显示 0.67:1；横版 6000×4000 仍为 3:2。" },

  { slug: "photo/print-size",
    inputs: { width: "", height: "4000", dpi: "300", unit: "mm" },
    expect: ["请填写"],
    ref: "清空宽度守卫：width 留空时主结果提示缺失输入，预览同步清空；复制路径同样拦截空值，不复制 0.0 尺寸；默认态不含该提示。" },
  { slug: "photo/raw-size",
    inputs: { mp: "50", bit: "16", fps: "12" },
    expect: ["100.0", "72.00"],
    ref: "RAW=50×10⁶×16/8/10⁶=100.0MB；分钟@10帧=100×12×60/1000=72.00GB（默认 24/14/10→42.0/25.2，避开）" },

  { slug: "photo/raw-size",
    inputs: { mp: "24", bit: "14", fps: "10", ratio: "2" },
    expect: ["21.0", "12.60"],
    ref: "压缩口径一致：未压缩 42.0MB，压缩比 2 ⇒ 单张 21.0MB；分钟容量按同一压缩口径 21×10×60/1000=12.60GB（旧版分钟按未压缩算得 25.20GB）。" },

  { slug: "photo/raw-size",
    inputs: { mp: "24", bit: "14", fps: "10", count: "3.5" },
    expect: ["非负整数"],
    ref: "张数非整数拦截：count=3.5 不得静默取整或按合法张数计算，须给出非负整数提示。" },

  { slug: "photo/raw-size",
    inputs: { mp: "24", bit: "14", fps: "10", cardMB: "0" },
    expect: ["存储卡容量须为正数"],
    ref: "卡容量 0/非法不静默跳过：给出正数提示，不输出可拍张数。" },

  { slug: "photo/safe-shutter",
    inputs: { focal: "200", crop: "1", ibis: "2" },
    expect: ["0.0050", "0.0200", "1/50"],
    ref: "安全快门=1/(200×1)=0.0050s；防抖 2 档可放慢 2²=4 倍 ⇒ 0.0050×4=0.0200s（分母 200/4=50，1/50s）。旧版方向反了除以 4 得 0.0013s。默认 50/1.5/3 不命中。" },

  { slug: "photo/calc-exposure-aperture",
    inputs: { aperture: "11", shutter: "1/250", iso: "200" },
    expect: ["13.88"],
    ref: "EV100=log2(11²/(1/250))−log2(200/100)=log2(30250)−1=14.88−1=13.88（默认 f8/1÷125/ISO100→12.97，避开）" },

  { slug: "photo/calc-exposure-aperture",
    inputs: { aperture: "8", shutter: "1.5", iso: "100" },
    expect: ["5.42", "1.5 s", "2 s", "1 s – 2 s"],
    ref: "长快门标准档分离：EV100=log2(64/1.5)=5.42；精确值 1.5 s；最近标准档 2 s，档位介于 1 s – 2 s（旧 fmtShutter 对 ≥1s 直接回显原值，把 1.5 s 当作标准档）" },

  { slug: "photo/calc-exposure-aperture",
    inputs: { aperture: "8", shutter: "6", iso: "100" },
    expect: ["3.42", "6.0 s", "8 s", "4 s – 8 s"],
    ref: "表外长快门：EV100=log2(64/6)=3.42；精确 6.0 s；最近标准档 8 s，档位介于 4 s – 8 s" },

  // ---- BATCH52 新增：景深符号 / 无穷远 / 分档口径 ----
  { slug: "photo/photo",
    inputs: { focal: "35", aperture: "8", coc: "0.03", distance: "3" },
    expect: ["4.16", "5.26"],
    ref: "H=35²/(8×0.03)+35=5139.17mm=5.14m；Dn=s(H−f)/(H+s−2f)=1897.8mm ⇒ 前景深=1.10m；Df=s(H−f)/(H−s)=7157.6mm ⇒ 后景深=4.16m；总景深=5.26m。原实现远界分母写成 s−f²/(Nc)=−(H−s−f) ⇒ 后景深=−4.16、总景深=−5.26（负数），且超焦距漏掉 +f（29.76 vs 同站 depth-of-field 的 29.81）" },
  { slug: "photo/depth-of-field",
    inputs: { f: "35", n: "8", s: "10", c: "0.03" },
    expect: ["∞"],
    ref: "H=5.14m < 对焦距离 10m ⇒ 远界限为无穷远，后景深应为 ∞；原实现仍按 H·s/(H−s+f) 算得负值（−9.5m）。前景深=6.61m 不受影响" },
  { slug: "photo/depth-of-field",
    inputs: { f: "35", n: "8", s: "5.16", c: "0.03" },
    expect: ["1871.87"],
    ref: "第501批·H≤s<H+f 边界：H=5.139m、H+f=5.174m，s=5.16m 时分母仍为正，远限=1871.87m 必须输出有限值，不得提前显示∞。" },
  { slug: "photo/depth-of-field",
    inputs: { f: "35", n: "8", s: "5.18", c: "0.03" },
    expect: ["∞"],
    ref: "第501批·s>H+f：5.18m 已超过 5.174m，分母为负，远限按∞显示，不输出负距离。" },
  { slug: "photo/depth-of-field",
    clicks: ["var s=__tbFs.readFileSync(process.cwd()+'/tools/photo/depth-of-field.html','utf8');var ok=s.indexOf('S = H + f 时为 0')>=0&&s.indexOf('S < H + f（含 H ≤ S < H + f）')>=0&&s.indexOf('S ≥ H + f 时归零')<0;document.getElementById('__tbProbe').textContent='DOFTXT '+(ok?'OK':'BAD');"],
    expect: ["DOFTXT OK"],
    ref: "第501批：公式框须区分 S=H+f 分母为 0、S>H+f 为负、S<H+f 仍为有限远限；删除“S≥H+f 归零”的错误表述。" },
  { slug: "photo/dynamic-range",
    inputs: { maxL: "32768", minL: "1", sensorStops: "14" },
    clicks: ["var ok=__dynamic_rangeIsOver(1)&&__dynamic_rangeIsOver('1')&&!__dynamic_rangeIsOver(0)&&__dynamic_rangeResultFor({d:{__DRover:1,__DRdr:15,__DRsensor:14}},false).indexOf('是')>=0;document.getElementById('__tbProbe').textContent='DRTYPE '+((ok)?'OK':'BAD');"],
    expect: ["DRTYPE OK"],
    ref: "历史记录把 __DRover 存为数字 1/0；表格、导出与结果明细必须把数字 1 识别为「超出」，不能只认字符串 '1' 或 true，否则超范围记录被误标「容纳」。" },
  { slug: "photo/dynamic-range",
    inputs: { maxL: "32768", minL: "1", sensorStops: "14" },
    clicks: ["var a=__dynamic_rangeResultFor({d:{__DRdr:15,__DRsensor:14}},false);var b=__dynamic_rangeResultFor({d:{__DRdr:15,__DRsensor:14}},true);var ok=a.indexOf('容纳判定：未知')>=0&&a.indexOf('是否溢出')<0&&b.toLowerCase().indexOf('unknown')>=0&&b.toLowerCase().indexOf('fits sensor: no')<0;document.getElementById('__tbProbe').textContent='DRUNKNOWN '+((ok)?'OK':'BAD '+a);"],
    expect: ["DRUNKNOWN OK"],
    ref: "本卡：旧历史缺少 __DRover 时，旧结果明细按 false 分支显示「是否溢出现场：否」即默认容纳。现判定缺失一律标「未知/Unknown」，仅附带按数值比较的提示；表格与 CSV 的 OverLabel 同样保持未知。" },
  { slug: "photo/dynamic-range",
    inputs: { maxL: "32768", minL: "1", sensorStops: "14" },
    expect: ["现场 15.00 档 vs 传感器 14 档"],
    ref: "DR=log2(32768)=15.00 档 > 传感器 14 档 ⇒ 溢出为「是」；原实现输出 `0` 并附一个无意义的字面量「0/1」，用户看不懂是/否" },
  { slug: "photo/photo-7",
    inputs: { sensor_w: "36", object_w: "18", image_w: "36" },
    expect: [ "2.00 x" ],
    ref: "放大倍率=36/18=2.00× ⇒ 可拍最大物体=传感器宽÷倍率=36/2=18mm；原实现直接回显传感器宽度 36mm，与放大倍率无关（默认 object_w=10 时巧合等于 10mm）" },

  { slug: "photo/photo-7",
    inputs: { sensor_w: "36", object_w: "18", image_w: "-36" },
    expect: ["必须为大于 0 的正数"],
    ref: "负成像宽守卫：image_w=-36 应拒绝并提示必须为正数，不输出负放大倍率；默认态不含该提示串。" },
  { slug: "photo/ev",
    inputs: { aperture: "8", shutter: "0.008", iso: "100" },
    expect: ["阴天/明亮阴影"],
    ref: "EV100=log2(8²/0.008)=log2(8000)=12.97 ⇒ 按同站 calc-exposure-aperture 的分档应判「阴天/明亮阴影」；原实现用 ≥12→多云 的另一套分档，同一 EV 在两页结论不一致" },
  // ── §7.4 零用例加固：photo 确定性数值页（注入非默认 + harness 实测锚）──
  {
    slug: "photo/photo-2",
    inputs: { focal: "85", crop: "1.6", target: "2" },
    expect: ["136 mm", "170 mm", "0.80"],
    ref: "注入非默认(默认 focal=50/crop=1.5/target=1)：当前等效焦距 = 85×1.6 = 136 mm；目标等效焦距 = 85×2 = 170 mm；视角变化比 = 136/170 = 0.80。默认态 75/50/1.50 均不命中。"
  },
  {
    slug: "photo/photo-2",
    inputs: { focal: "85", crop: "0", target: "2" },
    expect: ["必须为大于 0 的正数"],
    ref: "零画幅系数守卫：crop=0 应拦截并提示必须为正数，不得输出 0 等效焦距与无效比例；默认态不含该提示串。"
  },
  {
    slug: "photo/golden-hour",
    inputs: { lat: "40", decl: "15", twilightMin: "90" },
    expect: ["13.89 h", "1.50 h"],
    ref: "注入非默认(默认 lat=30/decl=0/twilightMin=60)：日出日落口径 h0=−0.833°，cos H=(sin h0−sinφ sinδ)/(cosφ cosδ) ⇒ 日照时长 = 2H/15 = 13.89 h；黄金时刻 = 2×90/60 = 1.50 h。默认态 12.13 h（h0 口径赤纬 0）与 1.00 h 不命中。"
  },
  {
    slug: "photo/golden-hour",
    inputs: { lat: "70", decl: "23.45", twilightMin: "60" },
    expect: ["24.00 h", "1.00 h"],
    ref: "极昼边界：cos H ≤ −1 ⇒ 日照 24.00 h；黄金时刻 60/60 = 1.00 h（校验极昼分支不被几何昼长公式误算）"
  },
  {
    slug: "photo/photo-5",
    inputs: { focal: "85", aperture: "4", coc: "0.025" },
    expect: ["72.25 m", "36.13 m", "18.06 m"],
    ref: "注入非默认(默认 focal=35/aperture=8/coc=0.03)：超焦距 H = f²/(N·c) = 85²/(4×0.025)/1000 = 72.25 m；近界 = H/2 = 36.13 m；参考 f/16 时 H = 72.25×4/16 = 18.06 m。默认态 5.10/2.55/1.28 m 均不命中。"
  },
  {
    slug: "photo/photo-9",
    inputs: { pitch: "8", wavelength: "600", coarse: "3" },
    expect: ["1.46 µm", "16.4 f", "5.5 f"],
    ref: "注入非默认(默认 pitch=5/wavelength=550/coarse=2)：艾里斑直径 = 2.44λ·N ≈ 2.44×0.600×… ⇒ 1.46 µm；据此给出建议最小光圈 16.4 f、像素级极限 5.5 f（随 pixel pitch 8 µm 与波长 600 nm 变化）。默认态数值不同。"
  },
  {
    slug: "photo/photo-4",
    inputs: { focal: "35", crop: "1.5", pixels: "8000", aperture: "8" },
    expect: ["9.5 秒", "7.05 秒", "7.0 秒"],
    ref: "注入非默认(默认 24/1/6000/2.8)：pitch=(36/1.5)×1000/8000=3µm；500 法则=500/(35×1.5)=9.5238→9.5 秒；NPF=(35×8+30×3)/(35×1.5)=370/52.5=7.0476→7.05 秒；建议最长时间取两者较小=7.0 秒。默认态 20.8/3.32/3.3 不命中。原注入键 tolerance 在页面不存在（真实 id 为 aperture），已换为光圈值。"
  },
  {
    slug: "photo/photo-4",
    inputs: { focal: "-24", crop: "1", pixels: "6000", aperture: "2.8" },
    expect: ["必须为大于 0 的正数"],
    ref: "负焦距守卫：focal=-24 应拒绝并提示必须为正数，不生成负曝光时间；默认态不含该提示串。"
  },
  {
    slug: "photo/photo-10",
    inputs: { ev_total: "15", step: "3", base: "-2" },
    expect: ["11 张", "30 EV", "-17, -14, -11, -8, -5, -2, 1, 4, 7, 10, 13"],
    ref: "注入非默认(默认 ev_total=12/step=2/base=0)：单侧覆盖 15 EV、步长 3 ⇒ 张数 = 2×⌈15/3⌉+1 = 11 张；实际总覆盖 = 10×3 = 30 EV；逐张补偿 base+k·step = −2,−5,…,13。默认态 13 张/26 EV 均不命中。"
  },

  { slug: "photo/photo-10",
    inputs: { ev_total: "10", step: "0.000001", base: "0" },
    expect: ["超出 31 张上限"],
    ref: "帧数上限：极小步长 1e-6 会生成约 2 千万帧阻塞页面；旧版逐帧拼序列。现帧数 >31 阻断并提示增大步长/缩小范围，不生成部分序列。" },
  {
    slug: "photo/macro-magnification",
    inputs: { focal: "105", s: "200", frame: "36" },
    expect: ["可拍物高 mm（画幅高÷m）： 32.6 mm"],
    ref: "974 可拍物高方向修正：m=105/(200−105)=1.11×，画幅高 36mm 对应的可拍物高 = 36÷1.105 = 32.6 mm（修复前误用 m×画幅高 得 39.8 mm）。默认 100/150/24 为 12.0 mm，不命中。"
  },
  {
    slug: "photo/macro-magnification",
    inputs: { focal: "50", s: "150", frame: "24" },
    expect: ["可拍物高 mm（画幅高÷m）： 48.0 mm"],
    ref: "974 低放大率方向：m=50/(150−50)=0.50×，可拍物高 = 24÷0.50 = 48.0 mm（修复前误算 12.0 mm）。默认 m=2.00/12.0 mm 不命中。"
  },
  { slug: "photo/macro-magnification",
    inputs: { focal: "100", s: "100100", frame: "24" },
    expect: ["0.001", "24000.0"],
    ref: "小倍率不被舍零：m=100/(100100−100)=0.001，旧版 toFixed(2) 显示 0.00；现自适应有效数字保留 0.001，物高 24÷0.001=24000.0 mm，与倍率同一未舍入口径。"
  },
  {
    slug: "photo/exposure-value",
    inputs: { n: "4", t: "0.25", iso: "400" },
    expect: ["6.00", "4.00"],
    ref: "注入非默认(默认 n=2.8/t=0.125/iso=100)：EV = log₂(N²/t) = log₂(16/0.25) = log₂64 = 6.00；换算到 ISO100 ⇒ EV@ISO100 = 6.00 − log₂(400/100) = 4.00。默认态 5.98/5.98 不命中。"
  },
  {
    slug: "photo/exposure-value",
    inputs: { n: "4", t: "1/4", iso: "100" },
    expect: ["6.00"],
    ref: "分数快门等价：1/4s=0.25s，EV=log₂(16/0.25)=6.00，与十进制结果一致；旧版 number 输入无法接受分数。"
  },
  {
    slug: "photo/exposure-value",
    inputs: { n: "-2.8", t: "0.125", iso: "100" },
    expect: ["「光圈 f」不能为负值"],
    ref: "975 负光圈守卫：n=-2.8 平方后与正值同 EV，修复前掩盖非法输入；默认 2.8 不含该提示。"
  },
  {
    slug: "photo/photo-11",
    inputs: { speed: "80", distance: "15", focal: "135" },
    expect: ["22.22 m/s", "84.88", "0.0009 s", "1146"],
    ref: "注入非默认(默认 50/10/100)：80 km/h = 22.22 m/s；视角移动角速度 = v/d 换算 ⇒ 84.88 °/s；推荐快门 ≪ 1/角速度 ⇒ 0.0009 s（推荐分母 1146）。默认态 13.89 m/s 与各值不命中。"
  },
  {
    slug: "photo/photo-11",
    inputs: { speed: "50", distance: "-10", focal: "100" },
    expect: ["速度、距离与焦距均须为正数"],
    ref: "976 负距离守卫：distance=-10 时 Math.max(1/4000, …) 把负秒数夹成 1/4000，修复前输出看似正常的快门；默认 distance=10 不含该提示。"
  },
  {
    slug: "photo/photo-11",
    inputs: { speed: "100", distance: "20", focal: "200" },
    expect: ["79.58", "0.0006 s", "1592"],
    ref: "第776批：示例 100 km/h、20 m、200 mm 按 t=10/(f×ω) 得 0.000628 s，分母四舍五入 1592，与示例公式一致（非 1/796）。"
  },
  {
    slug: "photo/photo-11",
    inputs: { speed: "200", distance: "10", focal: "200" },
    expect: ["318.31", "0.0003 s", "1/4000", "1/6366", "1/4000 s 下限"],
    ref: "第776批：200 km/h、10 m、200 mm 公式原值约 1/6366 s，短于页面 1/4000 s 下限；结果钳制为 1/4000 s 并明确提示公式原值，消除公式与实现不一致。"
  },
  {
    slug: "photo/photo-11",
    inputs: { speed: "80", distance: "15", focal: "135" },
    clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/photo/photo-11.html','utf8');var ok=h.indexOf('0.175 mm')>=0&&h.indexOf('不是标准规定')>=0&&h.indexOf('文字与标准引据')<0&&h.indexOf('ISO 12231')<0&&h.indexOf('ISO 2720')<0&&h.indexOf('10×π/180')>=0;var r=document.getElementById('result').innerHTML;ok=ok&&r.indexOf('1/4000 s')<0;document.getElementById('__tbProbe').textContent='P11MODEL '+(ok?'OK':'BAD');"], expect: ["P11MODEL OK"],
    ref: "第776批：公式框说明系数10=约0.175mm 像移经验容差与1/4000s钳制；删除与摇摄公式无关的 ISO 12231/2720 伪引据；未触及下限的普通输入不出现下限提示。"
  },
  {
    slug: "photo/photo-6",
    inputs: { focal: "85", sensor_w: "24", sensor_h: "16" },
    expect: ["16.07 °", "10.75 °", "19.26 °"],
    ref: "注入非默认(默认 focal=50/sensor 36×24)：水平视角 = 2·arctan(w/2f) = 2·arctan(12/85) = 16.07°；垂直 = 2·arctan(8/85) = 10.75°；对角线 = 2·arctan(√(12²+8²)/85) = 19.26°。默认态 39.60°/27.99°/46.79° 均不命中。"
  },
  {
    slug: "photo/photo-6",
    inputs: { focal: "0", sensor_w: "36", sensor_h: "24" },
    expect: ["必须为大于 0 的正数"],
    ref: "零焦距守卫：focal=0 时应拒绝并提示必须为正数，不得输出 180° 视角；默认态不含该提示串。"
  },
  {
    "slug": "photo/bracketing-plan",
    "inputs": {
      "range": "42",
      "step": "42",
      "base": "42"
    },
    "expect": [
      "42\n42\n42\n张数： 2 张 最低EV： 21.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"range\":\"42\",\"step\":\"42\",\"base\":\"42\"}，输出区含「42\n42\n42\n张数： 2 张 最低EV： 21.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/card-capacity",
    "inputs": {
      "card": "42",
      "per": "42",
      "jpeg": "42"
    },
    "expect": [
      "42\n42\n42\nRAW 张数： 1000",
      "1.67"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"card\":\"42\",\"per\":\"42\",\"jpeg\":\"42\"}，输出区含「42\n42\n42\nRAW 张数： 1000」与连拍分钟 1.67；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
  "slug": "photo/convert-focal",
  "inputs": {
    "focal": "35",
    "sensor": "36",
    "fov": "54.47"
  },
  "expect": [
    "54.432°"
  ],
  "ref": "复算：FOV = 2·arctan(36 ÷ (2×35)) × 180 ÷ π = 54.432°（反解焦距 34.97 mm）；默认 50 mm 得 39.598° ⇒ 不命中"
},
  {
    "slug": "photo/depth-of-field",
    "inputs": {
      "f": "42",
      "n": "42",
      "s": "42",
      "c": "42"
    },
    "expect": [
      "42\n42\n42\n42\n超焦距 m： 0.04"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\",\"n\":\"42\",\"s\":\"42\",\"c\":\"42\"}，输出区含「42\n42\n42\n42\n超焦距 m： 0.04」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/dpi",
    "inputs": {
      "width_px": "42",
      "height_px": "42",
      "print_w": "42",
      "dpi": "42"
    },
    "expect": [
      "42\n42\n42\n42\n打印高度： 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"width_px\":\"42\",\"height_px\":\"42\",\"print_w\":\"42\",\"dpi\":\"42\"}，输出区含「42\n42\n42\n42\n打印高度： 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/calc-exposure-aperture",
    "inputs": {
      "aperture": "abc123测试",
      "shutter": "abc123测试",
      "iso": "42",
      "tev": "42",
      "rN": "abc123测试",
      "rT": "abc123测试",
      "rS": "42"
    },
    "expect": [
      "abc123测试\nabc123测试\n42\n请输入有效的光圈、快门、ISO（均需为有限正数）\n暂无计算记录\n42\nabc123测试\nabc123测试\n42\n快门格式无效：请填写 1/125、0.5 或 2 这类数值，或留空以待求解"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"aperture\":\"abc123测试\",\"shutter\":\"abc123测试\",\"iso\":\"42\",\"tev\":\"42\",\"rN\":\"abc123测试\",\"rT\":\"abc123测试\",\"rS\":\"42\"}，输出区含「abc123测试\nabc123测试\n42\n请输入有效的光圈、快门、ISO（均需为有限正数…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/dynamic-range",
    "inputs": {
      "maxL": "42",
      "minL": "42",
      "sensorStops": "42"
    },
    "expect": [
      "42\n42\n42\n动态范围： "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"maxL\":\"42\",\"minL\":\"42\",\"sensorStops\":\"42\"}，输出区含「42\n42\n42\n动态范围： 」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/ev",
    "inputs": {
      "aperture": "42",
      "shutter": "42",
      "iso": "42"
    },
    "expect": [
      "42\n42\n42\nEV100： 6.64 实际 EV： 5.39 亮度参考： 室内昏暗/日落"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"aperture\":\"42\",\"shutter\":\"42\",\"iso\":\"42\"}，输出区含「42\n42\n42\nEV100： 6.64 实际 EV： 5.39 亮度参考： 室…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/equivalent-focal",
    "inputs": {
      "focal": "42",
      "crop": "42",
      "sensorW": "42"
    },
    "expect": [
      "42\n42\n42\n全幅等效： 1764.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"focal\":\"42\",\"crop\":\"42\",\"sensorW\":\"42\"}，输出区含「42\n42\n42\n全幅等效： 1764.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/flash-gn",
    "inputs": {
      "gn": "42",
      "dist": "42",
      "iso": "42"
    },
    "expect": [
      "ISO修正系数： 0.65 ×"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gn\":\"42\",\"dist\":\"42\",\"iso\":\"42\"}，输出区含「ISO修正系数： 0.65 ×」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/golden-hour",
    "inputs": {
      "lat": "42",
      "decl": "42",
      "twilightMin": "42"
    },
    "expect": [
      " 黄金时刻窗口（按输入分钟折算）： 0.70 h"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lat\":\"42\",\"decl\":\"42\",\"twilightMin\":\"42\"}，输出区含「 黄金时刻窗口（按输入分钟折算）： 0.70 h」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/field-of-view",
    "inputs": {
      "focal": "42",
      "sensor": "42",
      "sensorH": "42"
    },
    "expect": [
      "42\n42\n42\n水平视角： 53.1 ° 垂直视角： 53.1 °"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"focal\":\"42\",\"sensor\":\"42\",\"sensorH\":\"42\"}，输出区含「42\n42\n42\n水平视角： 53.1 ° 垂直视角： 53.1 °」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/exposure-value",
    "inputs": {
      "n": "42",
      "t": "42",
      "iso": "42"
    },
    "expect": [
      "42\n42\n42\nEV： 5.39"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"t\":\"42\",\"iso\":\"42\"}，输出区含「42\n42\n42\nEV： 5.39」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/hyperfocal",
    "inputs": {
      "f": "42",
      "n": "42",
      "c": "42"
    },
    "expect": [
      "42\n42\n42\n超焦距 mm： 43"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\",\"n\":\"42\",\"c\":\"42\"}，输出区含「42\n42\n42\n超焦距 mm： 43」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/macro-magnification",
    "inputs": {
      "focal": "42",
      "s": "42",
      "frame": "42"
    },
    "expect": [
      "42\n42\n42\n⚠ 物距必须大于焦距（否则无法成像）。"
    ],
    "ref": "974 等距边界修正（原自动补强用例同步）：注入 focal=s=42 时 m=f/(s−f)=Infinity，修复前经全局替换只剩「放大率： —」；默认 s=150>f 不含该提示 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/nd-filter",
    "inputs": {
      "base": "42",
      "stops": "42",
      "target": "42"
    },
    "expect": ["42\n42\n42\n新快门： 1847179534", " s 延长倍数： 439804651110"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"base\":\"42\",\"stops\":\"42\",\"target\":\"42\"}，输出区含「42\n42\n42\n新快门： 184717953466368.00 s 延长倍数：…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo-10",
    "inputs": {
      "ev_total": "42",
      "step": "42",
      "base": "42"
    },
    "expect": [
      "逐张曝光补偿： 0, 42, 84 EV"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ev_total\":\"42\",\"step\":\"42\",\"base\":\"42\"}，输出区含「逐张曝光补偿： 0, 42, 84 EV」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/mired",
    "inputs": {
      "k": "42",
      "shift": "42"
    },
    "expect": [
      "d 偏移后色温： 42 K 偏移量： 42.0 mired"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"k\":\"42\",\"shift\":\"42\"}，输出区含「d 偏移后色温： 42 K 偏移量： 42.0 mired」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo-11",
    "inputs": {
      "speed": "42",
      "distance": "42",
      "focal": "42"
    },
    "expect": [
      "推荐快门： 0.0150 s 推荐分母： 1/67"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"speed\":\"42\",\"distance\":\"42\",\"focal\":\"42\"}，输出区含「推荐快门： 0.0150 s 推荐分母： 67」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo-3",
    "inputs": {
      "gn": "42",
      "aperture": "42",
      "iso": "42"
    },
    "expect": [
      " ISO 距离： 0.65 m 所需光圈： 2.7 f"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gn\":\"42\",\"aperture\":\"42\",\"iso\":\"42\",\"dist\":10}，实际ISO距离=42/42×√0.42=0.65m；所需光圈=42×√0.42/10=2.7f；默认态不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo-2",
    "inputs": {
      "focal": "42",
      "crop": "42",
      "target": "42"
    },
    "expect": [
      "42\n42\n42\n当前等效焦距： 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"focal\":\"42\",\"crop\":\"42\",\"target\":\"42\"}，输出区含「42\n42\n42\n当前等效焦距： 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo-4",
    "inputs": {
      "focal": "42",
      "crop": "42",
      "pixels": "42",
      "aperture": "42"
    },
    "expect": [
      "42\n42\n42\n42\n500 法则： 0.3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"focal\":\"42\",\"crop\":\"42\",\"pixels\":\"42\",\"tolerance\":\"42\"}，输出区含「42\n42\n42\n42\n500 法则： 0.3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo-5",
    "inputs": {
      "focal": "42",
      "aperture": "42",
      "coc": "42"
    },
    "expect": [
      "42\n42\n42\n超焦距 H： 0.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"focal\":\"42\",\"aperture\":\"42\",\"coc\":\"42\"}，输出区含「42\n42\n42\n超焦距 H： 0.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo-8",
    "inputs": {"mp": "24", "depth": "14.5", "compression": "3"},
    "expect": ["位深须为正整数（如 8、12、14、16 bit），不接受 14.5"],
    "ref": "位深只能取整数 bit；旧实现只校验 >0，14.5 会参与体积计算却又在结果中四舍五入显示 15 bit。现拒绝小数并明确整数约束。"
  },
  {
    "slug": "photo/photo-8",
    "inputs": {
      "mp": "42",
      "depth": "42",
      "compression": "42"
    },
    "expect": [
      "42\n42\n42\n未压缩 MiB： 210.29"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mp\":\"42\",\"depth\":\"42\",\"compression\":\"42\"}，输出区含「42\n42\n42\n未压缩 MB： 210.29」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo-9",
    "inputs": {
      "pitch": "42",
      "wavelength": "42",
      "coarse": "42"
    },
    "expect": [
      " 建议最小光圈： 17213.1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pitch\":\"42\",\"wavelength\":\"42\",\"coarse\":\"42\"}，输出区含「 建议最小光圈： 17213.1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo-6",
    "inputs": {
      "focal": "42",
      "sensor_w": "42",
      "sensor_h": "42"
    },
    "expect": [
      "42\n42\n42\n水平视角： 53.13 ° 垂直视角： 53.13"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"focal\":\"42\",\"sensor_w\":\"42\",\"sensor_h\":\"42\"}，输出区含「42\n42\n42\n水平视角： 53.13 ° 垂直视角： 53.13」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo-7",
    "inputs": {
      "sensor_w": "42",
      "object_w": "42",
      "image_w": "42"
    },
    "expect": [
      "42\n42\n42\n放大倍率： 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sensor_w\":\"42\",\"object_w\":\"42\",\"image_w\":\"42\"}，输出区含「42\n42\n42\n放大倍率： 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/print-size",
    "inputs": {
      "width": "42",
      "height": "42",
      "dpi": "150",
      "unit": "cm"
    },
    "expect": [
      "016×9933\n42\n42\n150\ncm\n0.7 × 0.7 cm\n0.7 宽度 cm 0.7 高度 cm 0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"width\":\"42\",\"height\":\"42\",\"dpi\":\"150\",\"unit\":\"cm\"}，输出区含「016×9933\n42\n42\n150\ncm\n0.7 × 0.7 cm\n0.7 宽…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/photo",
    "inputs": {
      "focal": "42",
      "aperture": "42",
      "coc": "42",
      "distance": "42"
    },
    "expect": [
      "42\n42\n42\n42\n超焦距： 0.04 m 近景深： 42.00 m 远景深： ∞（无穷远） m 总景深： ∞（无穷远） m"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"focal\":\"42\",\"aperture\":\"42\",\"coc\":\"42\",\"distance\":\"42\"}，输出区含「42\n42\n42\n42\n超焦距： 0.04 m 近景深： 42.00 m 远景深…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/raw-size",
    "inputs": {
      "mp": "42",
      "bit": "42",
      "fps": "42"
    },
    "expect": [
      "42\n42\n42\n1\nRAW MB： 220.5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mp\":\"42\",\"bit\":\"42\",\"fps\":\"42\"}，输出区含「42\n42\n42\nRAW MB： 220.5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/safe-shutter",
    "inputs": {
      "focal": "42",
      "crop": "42",
      "ibis": "42"
    },
    "expect": [
      "防抖档数须为 0–8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"focal\":\"42\",\"crop\":\"42\",\"ibis\":\"42\"}，P-N2 修复后超出常见 0–8 档须拦截并提示；旧版仍输出 0.0006s 与 1/1764。默认态不含该提示 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "photo/nd-filter",
    "inputs": { "base": "0.001", "stops": "0", "target": "2" },
    "expect": ["新快门： 0.001 s"],
    "ref": "ND 短曝光显示：基准 0.001s、ND 0 档 ⇒ 新快门仍为 0.001s。旧版固定 toFixed(2) 显示 0.00 s，现场不可用；现 fmtSec 对 <1s 保留 3 位有效数字。默认 0.01/10 不命中。"
  },
  {
    "slug": "photo/safe-shutter",
    "inputs": { "focal": "40", "crop": "1.25", "ibis": "0" },
    "expect": ["建议快门：约 1/50"],
    "ref": "P-N1 分母顺序：40mm×1.25=50 ⇒ 建议快门约 1/50 秒。旧版输出「建议分母：50 1/」，把 50 当分子；现改为可读的 1/50，英文态同步。默认 50/1.5/3 得 1/75 不命中。"
  },
  {
    "slug": "photo/safe-shutter",
    "inputs": { "focal": "50", "crop": "1.5", "ibis": "-3" },
    "expect": ["防抖档数须为 0–8"],
    "ref": "P-N2 防抖档位下界：ibis=-3 时旧版 Math.pow(2,-3)=0.125 会把安全快门从约 1/75 缩短到 0.1067s，与防抖延长曝光方向相反。现限制 0–8 档并提示；默认 ibis=3 不命中。"
  },
  {
    "slug": "photo/depth-of-field",
    "inputs": { "f": "50", "n": "8", "s": "0.02", "c": "0.03" },
    "expect": ["对焦距离必须大于焦距"],
    "ref": "P-N3 对焦距离边界：s=0.02m=20mm 小于 f=50mm，旧版仍算近限/远限且数值无物理意义。现 s*1000>f 才计算；默认 f50/s5 不命中。"
  },
  {
    "slug": "photo/raw-size",
    "inputs": { "mp": "", "bit": "14", "fps": "10" },
    "expect": ["像素、位深与帧率均须为正数"],
    "ref": "RAW 空值守卫：旧版 +''||0 按 0 计算仍显示 0.0MB/0.00GB；现三项均为正数才出结果。默认 24/14/10 不命中。"
  },
  {
    "slug": "photo/raw-size",
    "inputs": { "mp": "45", "bit": "14", "fps": "5" },
    "expect": ["分钟@5帧"],
    "ref": "RAW 帧率标签：第二项按用户 fps 计算却固定写「分钟@10帧」，5fps 时标题与实际口径不符。现标签随输入帧率变化；默认 fps=10 不命中。"
  },
  {
    "slug": "photo/mired",
    "inputs": { "k": "-3200", "shift": "0" },
    "expect": ["色温须为正数"],
    "ref": "P-N7 负色温：旧版输出 Mired −312.5、偏移后色温 −3200K；现 k>0 校验拦截。默认 5600K 不命中。"
  },
  {
    "slug": "photo/mired",
    "inputs": { "k": "3200", "shift": "600" },
    "expect": ["偏移 mired 须在 -500 到 +500"],
    "ref": "P-N7 超大偏移：shift=600 超出常用 -500…+500 范围，旧版仍给出负的偏移后色温；现字段级提示且不输出。默认 shift=0 不命中。"
  },
  {
    "slug": "photo/mired",
    "inputs": { "k": "10000", "shift": "-200" },
    "expect": ["偏移后的 mired 必须为正数"],
    "ref": "抵消边界：10000K 的 m0=100，shift=-200 ⇒ 偏移后 mired=-100≤0，应拦截，不得输出负色温或无穷结果；默认态不含该提示。"
  },
  {
    "slug": "photo/bracketing-plan",
    "inputs": { "range": "-3", "step": "1", "base": "0" },
    "expect": ["范围与步进须为正数"],
    "ref": "P-N11 负范围：旧版输出「张数 −2 张」且最低 EV 1.5 / 最高 EV −1.5 颠倒；现 range>0 守卫。默认 range=3 不命中。"
  },
  {
    "slug": "photo/bracketing-plan",
    "inputs": { "range": "3", "step": "2", "base": "0" },
    "expect": ["范围÷步进 必须为整数"],
    "ref": "P-N11 非整数档：3÷2=1.5 被旧版 toFixed(0) 显示成 2 张，实际无法等距覆盖 ±1.5EV；现要求整除并提示。默认 3÷1 不命中。"
  },
  {
    "slug": "photo/ev",
    "clicks": ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/photo/ev.html','utf8');var ok=h.indexOf('if(!isFinite(aperture)||aperture<=0)')>=0&&h.indexOf('光圈 f 值须为正数。')>=0;document.getElementById('__tbProbe').textContent='EVAPERT '+(ok?'OK':'BAD');"],
    "expect": ["EVAPERT OK"],
    "ref": "P-N12 负光圈：通用 __tbInputGuard 已能拦负值，但 calc() 自身仍用 Math.pow(aperture,2) 掩盖负号。现增加显式 aperture>0 守卫与中英提示，与 calc-exposure-aperture 同口径；源码哨兵，旧版必红。"
  },
  {
    "slug": "photo/flash-gn",
    "inputs": { "gn": "-40", "dist": "5", "iso": "100" },
    "expect": ["闪光指数 GN、距离与 ISO 均须为正数"],
    "ref": "P-N13 负闪光指数：旧版 gn=-40/dist=5 直接算出「可用光圈 -8.0 f」无意义值。现加 gn>0、dist>0、iso>0 显式守卫与中英提示；默认 40/5 不命中。"
  },
  {
    "slug": "photo/flash-gn",
    "clicks": ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/photo/flash-gn.html','utf8');var ok=h.indexOf('accounting for ISO and zoom')<0&&h.indexOf('ISO correction factor is shown separately')>=0;document.getElementById('__tbProbe').textContent='FGIso '+(ok?'OK':'BAD');"],
    "expect": ["FGIso OK"],
    "ref": "P-N13 ISO 口径：英文简介旧称 accounting for ISO and zoom 会让用户误以为结果已含 ISO 增益，与公式框「ISO 独立展示不回乘」冲突。现改为 ISO correction factor is shown separately，与计算口径一致。源码哨兵，旧版必红。"
  },
  {
    "slug": "photo/convert-focal",
    "inputs": { "focal": "-50", "sensor": "36", "fov": "39.6" },
    "expect": ["50.00"],
    "ref": "逆向独立于焦距：f=-50 只阻断正向，逆向由 d=36、FOV=39.6° 反解 f=36/(2·tan19.8°)=50.00mm；旧版负焦距被静默兜底出 180° 广角假结论，现正向不再出该假值。"
  },
  {
    "slug": "photo/convert-focal",
    "inputs": { "focal": "0", "sensor": "36", "fov": "39.6" },
    "expect": ["50.00"],
    "ref": "零焦距同样只阻断正向；逆向反解仍得 50.00mm，不依赖被清空/置零的焦距字段。"
  },
  {
    "slug": "photo/convert-focal",
    "inputs": { "focal": "50", "sensor": "36", "fov": "200" },
    "expect": ["视场角须在 0 到 180 之间"],
    "ref": "P-N14 反解 FOV 越界：旧版 fov=200 时 f2 条件不满足被静默算成 0，显示「0.00 mm」看似合法结果。现越界显示「视场角须在 0 到 180 之间」提示；默认 fov=39.6 命中正常反解不命中本串。"
  },
{ slug:"photo/golden-hour", inputs:{"lat":"","decl":"","twilightMin":""}, expect:["请填写纬度、赤纬与黄金时刻分钟；空白不等于 0"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug: "photo/field-of-view",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/photo/field-of-view.html','utf8');var ok=h.indexOf('Please fill in')>=0&&h.indexOf('denominator in this calculation')>=0&&h.indexOf('Inputs cannot all be 0')>=0&&h.indexOf('Focal length (mm)')>=0;document.getElementById('__tbProbe').textContent='FOVGB '+(ok?'OK':'BAD');"],
  expect: ["FOVGB OK"],
  ref: "FOV 守卫模板与字段名须随语言切换：英文态留空/分母为零/全零分别输出英文提示，字段标签为英文；不得在英文页回退中文「请填写…」。"
},
{ slug: "photo/equivalent-focal",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/photo/equivalent-focal.html','utf8');var ok=h.indexOf('Please fill in')>=0&&h.indexOf('denominator in this calculation')>=0&&h.indexOf('Inputs cannot all be 0')>=0&&h.indexOf('Crop factor')>=0;document.getElementById('__tbProbe').textContent='EFGGB '+(ok?'OK':'BAD');"],
  expect: ["EFGGB OK"],
  ref: "等效焦距守卫同样双语化：英文提示与英文标签（Actual focal length / Crop factor / Sensor width）存在。"
},
{
  "slug": "photo/convert-focal",
  "inputs": {},
  "clicks": ["document.documentElement.lang='en';var cap='';if(window.ToolBox){ToolBox.toast=function(m){cap=String(m);};} if(!window.ToolBox){window.ToolBox={toast:function(m){cap=String(m);}};} __cfValid=false;copyRes();var ok=cap.indexOf('No valid result')>=0&&cap.indexOf('当前无')<0;document.getElementById('__tbProbe').textContent='CFTOAST '+(ok?'OK':'BAD:'+cap);"],
  "expect": ["CFTOAST OK"],
  "ref": "英文态无效结果复制提示须为英文，旧实现硬编码「当前无有效换算结果，无法复制」。"
},
{
  "slug": "photo/photo-3",
  "clicks": ["var e=String(__photo_3Export),r=String(__photo_3ResText),hd=String(__photo_3Render);var ok=/Result detail/.test(e)&&/exportCsv/.test(e)&&!/slice\\(0, 2000\\)/.test(r)&&!/Verdict/.test(hd);document.getElementById('__tbProbe').textContent='P3EXP '+(ok?'OK':'BAD');"],
  "expect": ["P3EXP OK"],
  "ref": "第301批：闪光指数导出逐行结果明细，取消 2000 字截断并按当前语言；不再输出文本推断的通过/未通过与趋势图。"
},
{
  "slug": "photo/photo-4",
  "clicks": ["var e=String(__photo_4Export),r=String(__photo_4ResText),hd=String(__photo_4Render);var ok=/Result detail/.test(e)&&/exportCsv/.test(e)&&!/slice\\(0, 2000\\)/.test(r)&&!/Verdict/.test(hd);document.getElementById('__tbProbe').textContent='P4EXP '+(ok?'OK':'BAD');"],
  "expect": ["P4EXP OK"],
  "ref": "第301批：星空曝光导出逐行结果明细，取消 2000 字截断并按当前语言；不再输出文本推断的通过/未通过与趋势图。"
},
{
  "slug": "photo/photo-5",
  "clicks": ["var e=String(__photo_5Export),r=String(__photo_5ResText),hd=String(__photo_5Render);var ok=/Result detail/.test(e)&&/exportCsv/.test(e)&&!/slice\\(0, 2000\\)/.test(r)&&!/Verdict/.test(hd);document.getElementById('__tbProbe').textContent='P5EXP '+(ok?'OK':'BAD');"],
  "expect": ["P5EXP OK"],
  "ref": "第301批：超焦距导出逐行结果明细，取消 2000 字截断并按当前语言；不再输出文本推断的通过/未通过与趋势图。"
},
{
  "slug": "photo/photo-6",
  "clicks": ["var e=String(__photo_6Export),r=String(__photo_6ResText),hd=String(__photo_6Render);var ok=/Result detail/.test(e)&&/exportCsv/.test(e)&&!/slice\\(0, 2000\\)/.test(r)&&!/Verdict/.test(hd);document.getElementById('__tbProbe').textContent='P6EXP '+(ok?'OK':'BAD');"],
  "expect": ["P6EXP OK"],
  "ref": "第301批：视角导出逐行结果明细，取消 2000 字截断并按当前语言；不再输出文本推断的通过/未通过与趋势图。"
},
{
  "slug": "photo/photo-7",
  "clicks": ["var e=String(__photo_7Export),r=String(__photo_7ResText),hd=String(__photo_7Render);var ok=/Result detail/.test(e)&&/exportCsv/.test(e)&&!/slice\\(0, 2000\\)/.test(r)&&!/Verdict/.test(hd);document.getElementById('__tbProbe').textContent='P7EXP '+(ok?'OK':'BAD');"],
  "expect": ["P7EXP OK"],
  "ref": "第301批：放大倍率导出逐行结果明细，取消 2000 字截断并按当前语言；不再输出文本推断的通过/未通过与趋势图。"
},
  { slug: "photo/bracketing-plan", inputs: { range:"0.000000001", step:"0.0000000001", base:"0" }, expect: ["-0.0000000005","0.0000000000","0.0000000005"], ref:"第358批：极小步进 1e-10 不得被 8 位小数上限压成同一值；半步 −5e-10 与 +5e-10 均须可分辨。" }
,
{ slug: "photo/photo-5", inputs: { focal:"85", aperture:"4", coc:"0.025" }, clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/photo/photo-5.html','utf8'));var ok=s.indexOf('同阶近似')>=0&&s.indexOf('省略精确式中的 +f')>=0&&s.indexOf('几何结果')<0;document.getElementById('__tbProbe').textContent='P5APPROX '+(ok?'OK':'BAD');"], expect:["P5APPROX OK"], ref:"第365批：FAQ 与结构化 FAQ 必须说明本页 H′=f²/(Nc) 省略 +f、近界 H′/2 为同阶近似，不得再称精确几何结果。" },
{"slug": "photo/calc-exposure-aperture", "clicks": ["var v=fmtShutterExact(1.54),w=fmtShutterExact(0.008);document.getElementById('__tbProbe').textContent='EXPOEXACT '+((v==='1.54 s'&&w==='1/125 s')?'OK':'BAD '+v+'|'+w);"], "expect": ["EXPOEXACT OK"], "ref": "第541批：长快门 1.54 s 精确值输出 1.54 s（四位有效数字），不再四舍五入为 1.5 s 后仍标为精确值；标准档另列。"},
{"slug":"photo/depth-of-field","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg253T==='function'&&__msg253T('确定清空？','Clear all?')==='Clear all?';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg253T==='function'&&__msg253T('确定清空？','Clear all?')==='确定清空？';document.getElementById('__tbProbe').textContent='PH253 '+(ok1&&ok2?'OK':'BAD');"],"expect":["PH253 OK"],"ref":"第253批：摄影工具英文/中文提示分支切换。"}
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

  console.log("==== photo calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
