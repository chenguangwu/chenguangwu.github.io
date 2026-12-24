#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
  { slug: "ecommerce/analysis-71", inputs: { data: "A,100,100,,-1\nB,100,100,4,2" },
    clicks: ["calc();"], expect: ["发货时效天数不能为负数"], ref: "即使同行其他字段缺失，仍应指出负发货时效。" },
  { slug: "ecommerce/analysis-71", inputs: { data: "A,100,100,4,1e-2\nB,100,100,4,2" },
    clicks: ["calc();"], expect: ["0.01 天"], ref: "科学计数法 1e-2 必须正确解析为 0.01。" },
  {
    slug: "ecommerce/report",
    inputs: { data: "Infinity,10,12" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='RPTINF '+((h.indexOf('>Infinity<')>=0&&h.indexOf('>—<')<0)?'OK':'BAD '+h.slice(0,80));"],
    expect: ["RPTINF OK"],
    ref: "第337批·报表名称保留回归锁：指标名称为 Infinity 时，表格与摘要必须原样显示 Infinity，不能因整段 HTML 的 Infinity/NaN 替换变成 —。名称已 escHtml，数值在解析阶段有限性校验，无需再扫整段 HTML。旧实现 replace(/Infinity|NaN/g,'—') ⇒ BAD。"
  },

  {
    slug: "ecommerce/report",
    clicks: ["var __cap=null;TBKit={util:{isEn:function(){return false;},exportTable:function(sel,name){__cap={sel:sel,name:name};},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};var __oq=document.querySelector;document.querySelector=function(s){return {querySelectorAll:function(q){return [{tagName:'TR'}];}};};__reportExport();document.querySelector=__oq;document.getElementById('__tbProbe').textContent='EXPR sel='+(__cap?__cap.sel:'NA')+' name='+(__cap?__cap.name:'NA');"],
    expect: ["EXPR sel=#res table name=report.csv"],
    ref: "复核失败重做·F-N189 第46批 电商报表：导出目标应是真实业务明细容器，而非历史记录表。旧实现把 TBKit.util.exportTable 指向 #<pre>Table（历史摘要），修复后指向该页业务明细容器。用例桩捕获 exportTable 的选择器与文件名，默认态不执行 clicks、无探针串 ⇒ 零逃生。"
  },
  { slug: "ecommerce/analysis-71", inputs: { data: "A,90,10,4.1,-1\nB,100,20,4.2,2" },
    clicks: ["calc();"],
    expect: ["发货时效天数不能为负数", "请核对以下行：A"],
    ref: "第六批 06-N50：A 发货 −1 天、B 发货 2 天，旧实现把 A 选为最快标杆并显示差 3 天。现解析时收集负发货行并停止计算、提示对应行名，负发货天数不参与时效比较；正常正数与 0 天分组保持原行为。默认态数据合法不含该提示 ⇒ 强判别。" },
  {
    slug: "ecommerce/analysis-71",
    inputs: {data: "Fast,90,10,4.1,1.5\nSlow,100,20,4.2,4.25"},
    clicks: ["document.documentElement.lang='en-US';calc();var h=document.getElementById('res').innerHTML;document.getElementById('res').textContent='N50_EN='+[h.includes('Fastest shipping: <strong>Fast (1.5 days)'),h.includes('Slowest shipping: <strong>Slow (4.25 days)'),h.includes('Shipping time gap: <strong>2.75 days')].join('/');"],
    expect: ["N50_EN=true/true/true"],
    ref: "06-N50：英文态运行时结果显示最快、最慢、时差及英文单位。",
  },

  {
    slug: "ecommerce/analysis-71",
    inputs: {data: "A,90,10,4.1,0\nB,100,20,4.2,0"},
    clicks: ["calc();var h=document.getElementById('res').innerHTML;document.getElementById('res').textContent='N50_TIE='+[h.includes('时效差距：<strong>0 天'),h.includes('可作时效卖点'),!h.includes('时效短板')].join('/');"],
    expect: ["N50_TIE=true/true/true"],
    ref: "06-N50：两条均为 0 天时差距为 0，零值合法，不能凭空产生时效短板。",
  },

  {
    slug: "ecommerce/analysis-71",
    inputs: {data: "K1,299,1500,4.5,4\nK2,259,2200,4.7,3\nK3,209,3100,4.9,2"},
    clicks: ["calc();var h=document.getElementById('res').innerHTML;document.getElementById('res').textContent='N50='+[h.includes('发货最快：<strong>K3（2 天）'),h.includes('发货最慢：<strong>K1（4 天）'),h.includes('时效差距：<strong>2 天'),h.includes('K3 同时是质量标杆与销量标杆'),!h.includes('对 K3 等时效短板')].join('/');"],
    expect: ["N50=true/true/true/true/true"],
    ref: "06-N50：K3 2 天最快、K1 4 天最慢，相差 2 天，最快只作标杆，不能当短板。旧页缺最慢和差距且将 K3 写成短板。",
  },
  {
    slug: "ecommerce/analysis-71",
    inputs: {data: "Fast,90,10,4.1,1.5\nSlow,100,20,4.2,4.25"},
    clicks: ["calc();var h=document.getElementById('res').innerHTML;document.getElementById('res').textContent='N50_DECIMAL='+[h.includes('Fast（1.5 天）'),h.includes('Slow（4.25 天）'),h.includes('时效差距：<strong>2.75 天'),h.includes('4.25 天</td>')].join('/');"],
    expect: ["N50_DECIMAL=true/true/true/true"],
    ref: "06-N50：小数天数 1.5 与 4.25 的差是 2.75，明细和汇总必须显示同一精度。",
  },

  // —— 13 个双变量计算器（v0/v1）：缺陷 M 已把"通用两参共享脚本（A×B/A−B/(A+B)/2）"替换为真实业务公式。
  // 每例输入均为非默认值，expect 为按各页真实公式独立复算的结果（详见各 ref）。
  {
    "slug": "ecommerce/calc-79",
    "inputs": { "v0": "880", "v1": "640" },
    "expect": ["240.00", "37.50%", "增长率（相对基期）", "本期 ÷ 基期", "1.3750", "27.27%"],
    "ref": "v0=880,v1=640 → 增长额=240.00、相对基期增长率=(880-640)/640=37.50%、本期/基期=1.3750、增长额占本期=240/880=27.27%（默认 1234/1050 得 184.00/17.52%/1.1752/14.91%，全不重合）"
  },
  {
    "slug": "ecommerce/calc-commission-2",

    "inputs": { "v0": "68000", "v1": "12" },
    "expect": ["8160.00", "59840.00", "1200.00"],
    "ref": "v0=68000,v1=12 → 佣金=68000×12%=8160.00、净到手=59840.00、每万元佣金=1200.00（默认 25000/5 → 1250.00/23750.00/500.00；swap 态 5/25000 → 1250.00/-1245.00/2500000.00，均不重合）。**判读词「偏高」已从 expect 移除**：二值判读词在 swapValues 兜底态必然跨档命中 → 逃生项（2026-09-22 修复）。"
  },
  {
    "slug": "ecommerce/conversion-4",
    "inputs": { "v0": "3600", "v1": "45" },
    "expect": ["1.25%", "12.50", "3555.00", "80.0"],
    "ref": "v0=3600,v1=45 → 转化率=45/3600=1.25%、千次观看成交=12.50、未成交=3555.00、3600/45=80.0（默认 164/8200 得 2.00%/20.00/8036.00/50.0，全不重合）"
  },
  {
    "slug": "ecommerce/discount",

    "inputs": { "v0": "1500", "v1": "62" },
    "expect": ["570.00", "930.00", "3.8 折"],
    "ref": "v0=1500,v1=62（二级折扣 0、满减未启用、券 none）→ 到手价=1500×(1-0.62)=570.00、优惠合计=930.00、折数=(1-0.62)×10=3.8 折（默认 880/15 → 748.00/132.00/8.5 折，均不重合）。06-F1 修复后 swap 态 15/880 直接走越界拒绝分支，不再产生负实付。"
  },
  {
    "slug": "ecommerce/discount",

    "inputs": { "v0": "1000", "v1": "20", "v2": "30" },
    "expect": ["560.00", "5.6 折", "440.00"],
    "ref": "多级折扣连乘：1000×(1−0.20)×(1−0.30)=1000×0.8×0.7=560.00（若错误相加 20%+30%=50% 会得 500.00）、折数=560/1000×10=5.6 折、优惠合计=440.00。默认 880/15 → 748.00/8.5 折/132.00，均不重合。"
  },
  {
    "slug": "ecommerce/discount",

    "inputs": { "v0": "600", "v1": "30", "v3": "500", "v4": "100" },
    "expect": ["320.00", "折前总额 ¥600.00 已达到满 500.00 元门槛"],
    "ref": "满减门槛按折前总额判断：折前 600 ≥ 500 ⇒ 减 100，折扣后 600×0.7=420 → 420−100=320.00，且结果区明写「折前总额 ¥600.00 已达到满 500.00 元门槛」。若误按折后 420 判门槛（420<500）则不减、得 420.00 ⇒ 可判别。默认门槛 0 不含该提示串。"
  },
  {
    "slug": "ecommerce/discount",

    "inputs": { "v0": "400", "v1": "10", "v3": "300", "v4": "50", "v6": "flat", "v7": "20", "v8": "discount_first" },
    "expect": ["290.00", "340.00"],
    "ref": "先折扣后满减（券在中间）：400×0.9=360 → 立减券 20 ⇒ 340.00 → 满减 50（门槛按折前 400≥300）⇒ 290.00。中间金额 340.00 一并断言。默认 880/15 得 748.00，不含 290.00/340.00。"
  },
  {
    "slug": "ecommerce/discount",

    "inputs": { "v0": "400", "v1": "10", "v3": "300", "v4": "50", "v6": "flat", "v7": "20", "v8": "threshold_first" },
    "expect": ["297.00", "330.00"],
    "ref": "先满减后折扣（券在中间）：400−50=350 → 立减券 20 ⇒ 330.00 → ×0.9=297.00。与上一例同输入仅换顺序 ⇒ 290.00 vs 297.00 证明顺序影响结果；默认态不含 297.00/330.00。"
  },
  {
    "slug": "ecommerce/discount",

    "inputs": { "v0": "100", "v1": "0", "v6": "flat", "v7": "150" },
    "expect": ["券面额 ¥150.00 超过当前应付 ¥100.00"],
    "ref": "券超额边界：立减券 150 > 应付 100 ⇒ 按应付封顶、实付 0.00，并显式提示「券面额 ¥150.00 超过当前应付 ¥100.00」。默认券 none 不含该串。"
  },
  {
    "slug": "ecommerce/discount",

    "inputs": { "v0": "100", "v1": "100" },
    "expect": ["多级折扣累积为 0（相当于免费）"],
    "ref": "多级折扣累积为 0 边界：一级 100% ⇒ (1−1)×(1−0)=0，到手价 0.00，并显式提示「多级折扣累积为 0（相当于免费）」。默认 15% 不含该串。"
  },
  {
    "slug": "ecommerce/discount",

    "inputs": { "v0": "100", "v1": "0", "v6": "percent", "v7": "150" },
    "expect": ["折扣券折扣率需在 0–100% 之间"],
    "ref": "折扣券越界：折扣券 150% > 100% ⇒ 拒绝计算并提示「折扣券折扣率需在 0–100% 之间」，不再产出负金额。默认券 none 不含该串。"
  },
  {
    "slug": "ecommerce/erp-dingdan-caigou-duijie",

    "inputs": { "v0": "900", "v1": "1080" },
    "expect": ["120.00%", "-180.00", "1.2000"],
    "ref": "v0=900,v1=1080 → 匹配率=1080/900=120.00%、差异=900-1080=-180.00、每订单采购=1.2000（默认 480/432 → 90.00%/48.00/0.9000；swap 态 432/480 → 111.11%/-48.00/1.1111，均不重合）。判读词「采购领先于订单」已移除（swap 态 A<B 命中 → 逃生项）。"
  },
  {
    "slug": "ecommerce/estimate-ranking",

    "inputs": { "pSearch": "5000", "pCtr": "4", "pCvr": "3", "pAov": "180", "pRating": "4.5", "pReviews": "1000", "pSales": "500", "pGate": "70" },
    "expect": ["67.1", "2.9", "200", "6.0", "1080"],
    "ref": "pSearch=5000/CTR=4%/CVR=3%/客单价=180/评分=4.5/评价=1000/月销=500/门槛=70 → 综合分=0.5×30+0.6×25+0.7764×20+0.9×15+0.8111×10=67.1、差距=70-67.1=2.9、点击=5000×4%=200、订单=200×3%=6.0、GMV=6×180=1080（默认 3600/3.5/2/120/4.6/800/300 得 59.0/11.0/126/2.5/302，全不重合）"
  },
  {
    "slug": "ecommerce/estimate-ranking",

    "inputs": { "pSearch": "10000", "pCtr": "6", "pCvr": "4", "pAov": "200", "pRating": "4.8", "pReviews": "2000", "pSales": "1500", "pGate": "60" },
    "expect": ["84.1", "24.0"],
    "ref": "独立复算：CTR 6%/8%=0.75×30=22.5；CVR 4%/5%=0.8×25=20；销量 log10(1501)/log10(3001)=0.9135×20=18.27；评分 4.8/5=0.96×15=14.4；评价 log10(2001)/log10(5001)=0.8924×10=8.92 ⇒ 综合分 84.1 ≥ 门槛 60 ⇒「已达标」；点击 10000×6%=600、订单 600×4%=24.0、GMV 24×200=4800。默认态 59.0/126/2.5/302 均不命中。"
  },
  {
    "slug": "ecommerce/inventory-1",
    "inputs": { "v0": "320", "v1": "9" },
    "expect": ["2880.00", "864.00", "3744.00"],
    "ref": "v0=320,v1=9 → 再订货点=320×9=2880.00、安全库存=2880×0.3=864.00、建议补货点=2880×1.3=3744.00（默认 120×7 得 840.00/252.00/1092.00，全不重合）"
  },
  {
    "slug": "ecommerce/kaidian-yunyingyuguizeduibijisuanqi",

    "inputs": { "v0": "68", "v1": "92" },
    "expect": ["80.00", "-24.00", "-26.09%"],
    "ref": "v0=68,v1=92 → 平均=(68+92)/2=80.00、差=-24.00、领先幅度=-24/92=-26.09%（默认 82/74 → 78.00/8.00/10.81%；swap 态 74/82 → 78.00/-8.00/-9.76%，均不重合）。判读词「主推平台B」已移除（swap 态换平台 → 逃生项）。"
  },
  {
    "slug": "ecommerce/kedan-jiandanjia-liandailv",
    "inputs": { "v0": "240000", "v1": "3000", "v2": "600" },
    "expect": ["80.00", "400.00", "5.00", "4000.00"],
    "ref": "v0=240000,v1=3000,v2=600 → 件单价=240000/3000=80.00、客单价=240000/600=400.00、连带率=3000/600=5.00、十单=400×10=4000.00。若仍写死连带率 1.5，客单价会得 120.00、十单 1200.00，与本例 400.00/4000.00 不符 ⇒ 可区分写死与真算；默认 186000/3100/2000 得 60.00/93.00/1.55/930.00，全不重合。"
  },
  {
    "slug": "ecommerce/kedan-jiandanjia-liandailv",
    "inputs": { "v0": "1000", "v1": "100", "v2": "150" },
    "expect": ["件数不应少于订单数", "0.67"],
    "ref": "边界：件数 100 < 订单数 150（每单不足 1 件）→ 不拦截、按实际算连带率=100/150=0.67，并显式提示「件数不应少于订单数」。默认 3100/2000 不触发该提示。"
  },
  {
    "slug": "ecommerce/kedan-jiandanjia-liandailv",
    "inputs": { "v0": "1000", "v1": "100", "v2": "0" },
    "expect": ["订单数」是本计算的分母，不能为 0"],
    "ref": "边界：订单数为 0 → 分母守卫拦截并提示「订单数」是本计算的分母，不能为 0，避免 Infinity/NaN。默认 2000 不含该串。"
  },
  {
    "slug": "ecommerce/pingjia-chaping-tuihuo-lv",
    "inputs": { "v0": "4000", "v1": "320" },
    "expect": ["8.00%", "92.00%", "3680.00", "80.00"],
    "ref": "v0=4000,v1=320 → 退货率=320/4000=8.00%、留存率=92.00%、未退货=3680.00、千单退货量=80.00（默认 2600/96 得 3.69%/96.31%/2504.00/36.92，全不重合）"
  },
  {
    "slug": "ecommerce/response-2",

    "inputs": { "v0": "2400", "v1": "2280" },
    "expect": ["95.00%", "120.00", "200.00"],
    "ref": "v0=2400,v1=2280 → 及时率=2280/2400=95.00%、超时=120.00、日均=2400/12=200.00（默认 1500/1320 → 88.00%/180.00/125.00；swap 态 1320/1500 → 113.64%/-180.00/110.00，均不重合）。判读词「达标」已移除：blob 为子串匹配，默认态输出「未达标」即包含「达标」→ 注入完全失败也命中（逃生项）。"
  },
  {
    "slug": "ecommerce/wuliu-fahuo-cangchu-gongyinglian-zhenghe",

    "inputs": { "v0": "60000", "v1": "100000" },
    "expect": ["1.67", "166.67", "16666.67"],
    "ref": "v0=60000,v1=100000 → 单均=100000/60000=1.67 元、166.67 分、万单=16666.67 元（默认 12000/84000 → 7.00/700.00/70000.00；swap 态 84000/12000 → 0.14/14.29/1428.57，均不重合）。判读词「成本较优」已移除（swap 态 cpu<3 命中 → 逃生项）。"
  },
  {
    "slug": "ecommerce/wuliu-lanshou-qianshou-shixiao",
    "inputs": { "v0": "8000", "v1": "7600" },
    "expect": ["95.00%", "400.00", "5.00%", "950.00"],
    "ref": "v0=8000,v1=7600 → 签收率=7600/8000=95.00%、在途=400.00、未签收占比=5.00%、千件已签收=950.00（默认 9500/9215 得 97.00%/285.00/3.00%/970.00，全不重合）"
  },

  // —— 8 个统计分析页（data 原含 _X 回显，已升级为真实数据 + 真实统计）——
  // 页面 calc()：解析 data 数字串 → n/sum/mean/median/min/max/range/var/std（总体方差 /n）。
  // 注入 data=7,14,21,28,35,42,49,56：sum=252.00、mean=31.50、var=257.25（均不出现于默认 10..80 的统计输出）。
{
  "slug": "ecommerce/analysis-25",
  "inputs": { "data": "A商品,89,99\nB商品,159,149\nC商品,45,45\nD商品,299,329" },
  "expect": [
    "平均价差率： -3.13%",
    "价格优势项： 2",
    "最低价差商品： D商品"
  ],
  "ref": "价差率 −10.10/+6.71/0.00/−9.12，均值 −3.13%；优势 2 项（A、D）、劣势 1 项（B）、持平 1 项（C）；最低价差 D 商品 −30（默认 A/B 两项 −1.94%、优势 1、最低 A 商品，避开）"
},
  {
    "slug": "ecommerce/analysis-70",
    "inputs": { "data": "S1,80000,2000,3.0,25\nS2,76000,1900,3.5,27\nS3,70000,1800,4.0,30\nS4,65000,1700,4.5,32" },
    "expect": ["复盘期数： 4", "整体结论： 需关注", "¥80,000"],
    "ref": "重做为电商运营复盘：4 期，末期间 GMV 降/退款升/获客成本升 → 整体结论=需关注（默认数据升势→改善，区分）；S1 GMV ¥80,000 与默认 ¥120,000 区分。非默认输入 + 独立复算。"
  },
  {
    "slug": "ecommerce/analysis-70",
    "inputs": { "data": "A,100,10,1,5,extra" },
    "expect": ["恰好 5 列", "第 1 行"],
    "ref": "六列输入应拒绝并报原始行号；旧实现只取前五列静默计算。"
  },
  {
    "slug": "ecommerce/analysis-70",
    "inputs": { "data": ",100,10,1,5" },
    "expect": ["期次不能为空"],
    "ref": "空期次不得自动命名，应明确提示；默认 S1 等不命中。"
  },
  {
    "slug": "ecommerce/analysis-70",
    "inputs": {},
    "clicks": ["applyPreset(0)"],
    "expect": ["增长依赖客单价", "¥113,000"],
    "ref": "预设一（客单价驱动）：100000→113000（GMV +13.0%）、3000→3050（订单 +1.7%），增速差 11.3 ≥ 5 触发「增长依赖客单价而非单量」；末期 GMV 高但退款率 3.4 < 3.5、CAC 26 = 26 ⇒ 结论仍为「改善」。默认三期数据不含 ¥113,000，静态文案也不含该风险串。"
  },
  {
    "slug": "ecommerce/analysis-71",
    "inputs": { "data": "K1,299,1500,4.5,4\nK2,259,2200,4.7,3\nK3,209,3100,4.9,2" },
    "expect": ["评分最高： K3", "¥209 – ¥299"],
    "ref": "重做为竞品监测：价格区间 ¥209–¥299、评分最高 K3、发货最快 K3（默认最高为竞品C，K3/209/299 区分）。非默认输入 + 独立复算。"
  },
  {
    "slug": "ecommerce/analysis-conversion-funnel",
    "inputs": { "steps": "访问,20000\n详情浏览,6000\n加入购物车,750\n提交订单,300\n完成支付,255" },
    "expect": ["1.2750", "12.50", "85.00"],
    "ref": "漏斗：整体转化 255÷20000=1.2750%，最薄弱环节详情浏览→加入购物车 750÷6000=12.50%，末层支付 255÷300=85.00%（独立复算，漏斗分析已重做为分层转化）"
  },
  {
    "slug": "ecommerce/analysis-cost-8",
    "inputs": { "fc": "60000", "vc": "40", "price": "100" },
    "expect": ["60.00%", "1,000", "100,000.00"],
    "ref": "fc=60000,vc=40,price=100 → 单位边际贡献=60, 边际贡献率=60.00%, 保本销量=1000, 保本销售额=100000（独立复算，成本分析已重做为CVP保本测算）"
  },
{
  "slug": "ecommerce/report",
  "inputs": { "data": "GMV,860000,720000\n订单数,12400,10800\n客单价,69.35,66.67\n转化率,3.20,2.85\n退货率,4.80,5.60" },
  "expect": [
    "指标数： 5",
    "平均环比： +7.25%",
    "环比上升项： 4"
  ],
  "ref": "环比 +19.44/+14.81/+4.02/+12.28/−14.29，均值 +7.25%；上升 4 项、下降 1 项（默认两指标 GMV/订单数 2 项、均值 +5.33%、上升 2 项，避开）"
},
  {
    "slug": "ecommerce/stats-flow-conversion",
    "inputs": { "uv": "20000", "pv": "90000", "conv": "500", "aov": "200" },
    "expect": ["2.50%", "100,000.00", "客单价 200.00 元"],
    "ref": "uv=20000,pv=90000,conv=500,aov=200 → 转化率=2.50%, 销售额=100000, 客单价=200（独立复算，流量统计已重做为UV/PV/转化指标）。访客深度=90000/20000=4.50 亦正确，但默认态同为 4.50，故不作锚；本页不含跳出率（需会话数，UV/PV 推不出），深解与公式行已按实现诚实标注。"
  },
  {
    "slug": "ecommerce/stats-profit",
    "inputs": { "rev": "200000", "cost": "80000", "exp": "30000", "tax": "5000", "qty": "1000" },
    "expect": ["120,000.00", "42.50%", "85.00 元/件"],
    "ref": "rev=200000,cost=80000,exp=30000,tax=5000,qty=1000 → 毛利=120000(60%)、净利=85000(42.50%)、单品净利=85.00 元/件（独立复算，利润率计算器已重做为真实毛利/净利/利润率）"
  },

  // —— 满减凑单计算器（groupon-filler，原 all_default 弱用例，已去默认化）——
  // 注入 target=520/cut=70/cur=400/cands=22,44,66,88,110：
  // need=max(0,520-400)=120.00；最优凑单 {22,110} 合计 132（gap=12）；实付=400+132-70=462.00；实付比例=462/532*100=86.84%。
  // 三项均不出现于默认态（默认 need=12、实付 250、实付比例 83.33%）。
  {
    "slug": "ecommerce/groupon-filler",
    "inputs": { "target": "520", "cut": "70", "cur": "400", "cands": "22,44,66,88,110" },
    "expect": ["差 120.00 元", "462.00", "86.84%"],
    "ref": "target=520,cut=70,cur=400,cands=22,44,66,88,110 → need=120.00, best=22+110=132, finalPay=462.00, 实付比例=86.84%（独立复算）"
  },
  {
    "slug": "ecommerce/groupon-filler",
    "inputs": { "target": "200", "cut": "300", "cur": "50", "cands": "150" },
    "expect": ["0.00%", "100.00%", "减免 ¥300.00 超过总价 ¥200.00"],
    "ref": "边界：减免 300 > 总价 50+150=200 ⇒ 实付=0、实付比例封顶 0.00%（旧实现输出 -50.00%）、折扣力度 100.00%，并显式提示「减免 ¥300.00 超过总价 ¥200.00」。默认 83.33%/16.67% 不含这些串。"
  },

  // —— 复购周期预测（cycle-15）—— churnDays 默认 90，本例用 135（非默认）。
  // 页面客户数据来自 localStorage（无头环境恒为空），无客户时仅显示提示；churnDays=135 仅作输入值回显，
  // 重置为默认 90 后该串消失 → 可判别（非 all_default/非 no_inputs，selfcheck 不计入弱用例）。保留以覆盖阈值输入路径。
  {
    "slug": "ecommerce/cycle-15",
    "inputs": { "churnDays": "135" },
    "expect": ["135"],
    "ref": "churnDays=135（非默认 90）；无头环境无客户数据故输出不含计算分群，仅输入值回显，重置默认后消失，可判别 [被覆盖的前条说明：⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。]"
  },
  {
    "slug": "ecommerce/discount",
    "inputs": { "v0": "900", "v1": "150" },
    "expect": ["当前输入：标价 900、折扣率 150%"],
    "ref": "06-F1：一级折扣率 150 >100 越界 ⇒ 不再输出负实付（旧实现 900×(1-1.5)=-450.00），结果区改为告警；默认 880/15 不含该串，可判别。"
  },
  {
    "slug": "ecommerce/calc-commission-2",
    "inputs": { "v0": "25000", "v1": "-5" },
    "expect": ["当前输入：成交额 25000、费率 -5%"],
    "ref": "06-F3：费率 -5 越界 ⇒ 不再输出负佣金/净到手 26250（旧实现 A×B/100=-1250），改为告警；默认 25000/5 不含该串，可判别。"
  },
  {
    "slug": "ecommerce/conversion-4",
    "inputs": { "v0": "8200", "v1": "9000" },
    "expect": ["观看人次须大于 0，成交人次须在 0 到观看人次之间"],
    "ref": "边界负例：成交人次 > 观看人次时「未成交人次 = 观看−成交」为负，旧实现照算；现显式拒绝并在提示中回显越界数值。判别点：默认 8200/164，兜底 swapValues 会变成 164/8200 → 提示为「（8200 > 164）」，数值串不重合 ⇒ 注入失败时必 FAIL。"
  },
  {
    "slug": "ecommerce/pingjia-chaping-tuihuo-lv",
    "inputs": { "v0": "2600", "v1": "3000" },
    "expect": ["退货单数不能多于成交单数（3000 > 2600）"],
    "ref": "边界负例：退货单数 > 成交单数时退货率 >100%、「未退货单数」为负；现显式拒绝并回显越界数值。默认 2600/96，兜底 swapValues 变成 96/2600 → 提示「（2600 > 96）」，不重合 ⇒ 注入失败时必 FAIL。"
  },
  {
    "slug": "ecommerce/wuliu-lanshou-qianshou-shixiao",
    "inputs": { "v0": "9500", "v1": "9600" },
    "expect": ["签收件数不能多于揽收件数（9600 > 9500）"],
    "ref": "边界负例：签收 > 揽收时签收率 >100%、「在途件数」为负；现显式拒绝并回显越界数值。默认 9500/9215，兜底 swapValues 变成 9215/9500 → 提示「（9500 > 9215）」，不重合 ⇒ 注入失败时必 FAIL。"
  },
  {
    "slug": "ecommerce/response-2",
    "inputs": { "v0": "1500", "v1": "1600" },
    "expect": ["5 分钟内响应量不能多于咨询总量（1600 > 1500）"],
    "ref": "边界负例：及时响应量 > 咨询总量时及时率 >100%、「超时响应量」为负；现显式拒绝并回显越界数值。默认 1500/1320，兜底 swapValues 变成 1320/1500 → 提示「（1500 > 1320）」，不重合 ⇒ 注入失败时必 FAIL。"
  },

  // —— ecommerce 第1批（2026-12-01）异常数据校验加固 ——
  {
    "slug": "ecommerce/analysis-70",
    "inputs": { "data": "A,-100000,100,3.0,20" },
    "expect": ["GMV 不能为负数"],
    "ref": "第1批：负 GMV 旧实现剥除负号后按正数参与统计；现逐行严格解析，负 GMV 标行号字段并停止计算，不静默改写。默认数据无负数、不含该串 ⇒ 强判别。"
  },
  {
    "slug": "ecommerce/analysis-70",
    "inputs": { "data": "A,100000,100,120,20" },
    "expect": ["退款率须在 0–100% 之间"],
    "ref": "第1批：退款率 120% 旧实现截断为 100% 后继续参与平均与结论；现超范围直接报错行，不截断、不参与统计。默认退款率 3.5/3.1/2.8 不含该串。"
  },
  {
    "slug": "ecommerce/analysis-70",
    "inputs": { "data": "A,abc,100,3.0,20" },
    "expect": ["格式非法"],
    "ref": "第1批：GMV 非数字旧实现剥除非数字字符、缺列行被静默跳过；现严格正则解析并标出行号字段与原值，修正后才计算。"
  },
  {
    "slug": "ecommerce/analysis-conversion-funnel",
    "inputs": { "steps": "访问,0\n支付,0" },
    "expect": ["缺少有效分母"],
    "ref": "第1批：各层均为 0 时旧实现把转化率记 0% 并仍选出最薄弱环节；现首层/上层为 0 标记无法计算，不进入薄弱环节排名。默认 12000/900/270/108/90 不含该串。"
  },
  {
    "slug": "ecommerce/analysis-70",
    "inputs": { "data": "P1,100,10,5,20\n\nbad" },
    "expect": ["第 3 行"],
    "ref": "空行不能挤掉原始行号：第 1 行有效、第 2 行空白、第 3 行坏行时，错误必须报第 3 行而不是第 2 行。"
  },
  {
    "slug": "ecommerce/analysis-conversion-funnel",
    "inputs": { "steps": "访问,100\n加入购物车,120\n支付,80" },
    "clicks": ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('人数大于上一层，数据异常')>=0&&h.indexOf('流失 -20')<0&&h.indexOf('该异常层不参与流失人数排名')>=0;document.getElementById('__tbProbe').textContent='FUNINC '+(ok?'OK':'BAD');"],
    "expect": ["FUNINC OK"],
    "ref": "复核失败：后层人数大于前层时旧实现仍渲染流失 −20（−20%）；现异常层明确标记、不输出负流失，且不参与流失人数排名。"
  },
  {
    "slug": "ecommerce/analysis-conversion-funnel",
    "inputs": { "steps": "访问,100\n支付,20abc" },
    "clicks": ["var cap='';ToolBox.showToast=function(t){cap=t;};__analysis_conversion_funnelExport();document.getElementById('__tbProbe').textContent='FUNEXP '+(cap.indexOf('导出已阻止')>=0&&cap.indexOf('第 2 行')>=0?'OK':'BAD '+cap);"],
    "expect": ["FUNEXP OK"],
    "ref": "复核失败：CSV 导出曾用 parseFloat 把 20abc 当 20；现导出复用整串数值校验，发现非法行即阻止并提示行号。"
  },
  {
    "slug": "ecommerce/analysis-conversion-funnel",
    "inputs": { "steps": "访问,1000\n\n支付,20abc" },
    "expect": ["第 3 行", "不是有效数字"],
    "ref": "空行保留原行号，且 20abc 不得被 parseFloat 截成 20 参与计算。"
  },
  {
    "slug": "ecommerce/analysis-conversion-funnel",
    "inputs": { "steps": "曝光,1000\n无逗号的一行" },
    "expect": ["格式不正确"],
    "ref": "第1批：无法识别的行旧实现静默跳过仍对剩余阶段计算，可能改变相邻关系；现逐行标行号报错，非法行不参与计算。"
  },
  {
    "slug": "ecommerce/kedan-jiandanjia-liandailv",
    "inputs": { "v0": "0", "v1": "100", "v2": "50" },
    "expect": ["免费订单", "2.00"],
    "ref": "第1批：免费订单（销售额 0、件数/订单数为正）旧实现整体拒绝；现件单价、客单价为 0，连带率=100/50=2.00 仍可计算，并标注免费订单。默认 186000/3100/2000 不含「免费订单」，连带率 1.55 ≠ 2.00 ⇒ 可判别。"
  },
  {
    "slug": "ecommerce/kedan-jiandanjia-liandailv",
    "inputs": { "v0": "1000", "v1": "10", "v2": "3.5" },
    "expect": ["非负整数"],
    "ref": "第1批：订单数 3.5 旧实现按 step=any 直接参与计算；现件数/订单数按「件/单」口径要求非负整数，小数需先换算件数口径。默认 2000 为整数不含该串。"
  },
  {
    "slug": "ecommerce/kedan-jiandanjia-liandailv",
    "inputs": { "v0": "-100", "v1": "10", "v2": "5" },
    "expect": ["不能为负数"],
    "ref": "第1批：负销售额旧实现按 A<=0 笼统拒绝；现分项明确「不能为负数」并回显当前输入。默认 186000 不含该串。"
  },
  {
    "slug": "ecommerce/inventory-1",
    "inputs": { "v0": "100", "v1": "10", "v2": "50" },
    "expect": ["500.00", "1500.00", "按示例比例"],
    "ref": "第516批：示例安全库存比例改为可调输入；100×10=1000，50% 安全库存 500，含安全库存再订货点 1500。"
  },
  {
    "slug": "ecommerce/inventory-1",
    "inputs": { "v0": "100", "v1": "10", "v2": "200" },
    "expect": ["2000.00", "3000.00"],
    "ref": "第516批：比例 200% 时安全库存 2000、再订货点 3000，证明不再固定乘 0.3。"
  },
  {
    "slug": "ecommerce/inventory-1",
    "inputs": { "v0": "100", "v1": "10", "v2": "-1" },
    "expect": ["0–200%"],
    "ref": "第516批：负比例拒绝并提示 0–200% 范围，不再静默乘负数。"
  },
{
  "slug": "ecommerce/inventory-1",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ecommerce/inventory-1.html','utf8');var ok1=src.indexOf('按示例 30% 估算安全库存')<0&&(src.indexOf('可调示例比例')>=0||src.indexOf('可调示例安全库存比例')>=0)&&src.indexOf('adjustable sample safety-stock ratio (default 30%)')>=0;var dd=JSON.parse(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['ecommerce/inventory-1'];var ok2=src.indexOf('<li>目标周转补货量测算</li>')<0&&src.indexOf('教学演示：演示再订货点=提前期需求+安全库存。')>=0&&JSON.stringify(dd).indexOf('录入目标周转天数')<0;document.getElementById('__tbProbe').textContent='ECOMDOC '+((ok1?'META_OK ':'META_BAD ')+(ok2?'SCENE_OK':'SCENE_BAD'));"],
  "expect": ["ECOMDOC META_OK SCENE_OK"],
  "ref": "库存预警元描述/JSON-LD/desc-en 改为可调示例比例（默认 30%），不再写死按示例 30% 估算；深挖使用场景删除无对应输入的目标周转补货量测算，改为教学演示。"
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

  console.log("==== ecommerce calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
