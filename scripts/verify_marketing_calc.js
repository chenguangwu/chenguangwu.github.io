#!/usr/bin/env node
/**
 * 第 25 道门禁：marketing 分类计算正确性验证（14 个确定性数值工具 / 24 个用例）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，确保验证的是「注入值 → 结果」而非「默认值 → 结果」。
 * 跳过：estimate-sample-size-confidence（含 select :checked 查询，stub 不稳）；
 *       funnel-calculator / market-share（多行/多 competitor 动态结构，框架难注入）；
 *       ad-roi / marketing-roi（buyMode 切换全局 + 多分支）。
 * 用法: node scripts/verify_marketing_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
{
    "slug": "marketing/utm-builder",
    "clicks": ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:'url',type:'text',value:'https://example.com/test'},{id:'source',type:'text',value:'baidu'}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};['url','source','medium','campaign','term','content'].forEach(function(id){var e=document.getElementById(id);e.value=(id==='url'?'https://example.com/test':(id==='source'?'baidu':''));});var __rs={textContent:'https://example.com/test?utm_source=baidu'};var __oqs=document.querySelector;document.querySelector=function(s){return s==='.result-box'?__rs:__oqs(s);};__utm_builder_last=0;generate();document.querySelectorAll=__oq;document.querySelector=__oqs;document.getElementById('__tbProbe').textContent='UTM n='+__cap.length;"],
    "expect": ["UTM n=1"],
    "ref": "复核失败重做·UTM 生成链接不进历史：生成真实入口是 generate()，原记录器只包装 switchTab ⇒ 生成的链接不记账。修复后同构包装 generate()，返回后触发 Extras。用例注入 url/source 并覆盖 querySelector('.result-box') 桩供 ResText 读取；修复前 n=0、修复后 n=1，默认态无探针串 ⇒ 零逃生。"
  },
  {
    slug: "marketing/marketing-ctr-calculator",
    inputs: { impressions: "10000", clicks: "12000", cost: "2000", conversions: "50" },
    expect: ["点击量不能超过展示量"],
    ref: "点击 12000 > 展示 10000 时原实现产出 120% CTR 与「优秀」评级；现拦截提示。默认 500/10000 不出现该提示。",
  },
  {
    slug: "marketing/marketing-ctr-calculator",
    inputs: { impressions: "10000", clicks: "500", cost: "-2000", conversions: "50" },
    expect: ["点击量、花费与转化数不能为负数"],
    ref: "负花费原实现产出负 CPC/负 CPM；现拦截提示。默认 2000 不出现该提示。",
  },
  {
    slug: "marketing/marketing-ctr-calculator",
    inputs: { impressions: "10000", clicks: "500", cost: "2000", conversions: "600" },
    expect: ["转化数不能超过点击量"],
    ref: "转化 600 > 点击 500 时原实现产出 120% CVR；现拦截提示。默认 50 不出现该提示。",
  },
  {
    slug: "marketing/marketing-ctr-calculator",
    inputs: { impressions: "10000", clicks: "500", cost: "2000", conversions: "50" },
    expect: ["10.00", "4.00"],
    ref: "ctr=500/10000×100=5.00；cvr=50/500×100=10.00；cpc=2000/500=4.00；cpm=2000/10000×1000=200.00",
  },
  {
    slug: "marketing/marketing-ctr-calculator",
    inputs: { impressions: "100", clicks: "10", conversions: "2", cost: "0" },
    clicks: ["calc()"],
    expect: ["¥0.00", "CPC单次点击", "CPA单次转化"],
    ref: "费用为 0 且点击/转化均非零时，CPC 与 CPA 应算得 0.00 并照常展示；旧实现用 cost>0 守卫把两项成本置未定义并隐藏结果卡。"
  },
  {
    slug: "marketing/marketing-ctr-calculator",
    inputs: { impressions: "10000", clicks: "0", cost: "500", conversions: "0" },
    expect: ["点击为 0，单次点击成本无法计算（分母为零）"],
    ref: "本批卡：有花费但点击为 0 时 CPC 是除零未定义，须显示「—」+原因，禁止 0.00；0 点击是合法输入，不能按空串守卫拦截。",
  },
  {
    slug: "marketing/marketing-ctr-calculator",
    inputs: { impressions: "10000", clicks: "200", cost: "500", conversions: "0" },
    expect: ["转化为 0，单次转化成本无法计算（分母为零）"],
    ref: "本批卡：有花费但转化为 0 时 CPA 是除零未定义，须显示「—」+原因，禁止 0.00；转化 0 合法，CVR 记 0.00% 而非未定义。",
  },
  {
    slug: "marketing/marketing-conversion-rate-calculator",
    inputs: { visitors: "1000", conversions: "50", totalCost: "5000", avgOrder: "200" },
    expect: ["5.00", "100.00"],
    ref: "cvr=50/1000×100=5.00；cpa=5000/50=100.00；revenue=50×200=10000；roas=10000/5000=2.00",
  },
  {
    slug: "marketing/marketing-churn-rate",
    inputs: { startCustomers: "1000", endCustomers: "900", newCustomers: "100", arpu: "50", existingLost: "200" },
    expect: ["20.00", "80.00", "5.00"],
    ref: "cohort 口径：期初客户实际流失 200 ⇒ churn=200/1000×100=20.00；retention=80.00；lifespan=1/0.2=5.00。旧汇总口径（只给期初/期末/新增）无法拆分真实流失，本批已改为净变动展示，故用例必须显式注入 existingLost。"
  },
  {
    slug: "marketing/marketing-roas-calculator",
    inputs: { adSpend: "8000", adRevenue: "50000", grossMargin: "20" },
    expect: ["6.25x", "收入减广告费余额（未扣货品成本） ¥42,000.00", "5.00x"],
    ref: "roas=50000/8000=6.25；收入减广告费余额=42000；余额/收入=84.0%（旧标签「广告毛利润/毛利率」实为扣广告费后口径，非毛利率）。"
      + "盈亏平衡 ROAS=1/毛利率：注入毛利率 20% ⇒ 5.00x（旧实现按 (收入−广告费)/收入 反推得 1.67x，与本锚不符）；"
      + "默认毛利率 40% ⇒ 2.50x、默认 ROAS 4.00x，三条均不命中。",
  },
  {
    slug: "marketing/marketing-cac-calculator",
    inputs: { marketingSpend: "8000", salesSpend: "2000", newCustomers: "100", ltv: "500" },
    expect: [ "100.00 等级：仅金额档位" ],
    ref: "totalSpend=10000；cac=10000/100=100.00；marketingCAC=8000/100=80.00；ltvCacRatio=500/100=5.00",
  },
  {
    slug: "marketing/marketing-ltv-calculator",
    inputs: { mrrDetail: "100", churnDetail: "10", marginDetail: "60", cacDetail: "200" },
    expect: ["600.00", "3.00"],
    ref: "默认 detail 模式：lifespanMonths=1/(10/100)=10；ltvGross=100×10=1000；ltv=1000×0.6=600.00；LTV:CAC=600/200=3.00",
  },
  {
    slug: "marketing/marketing-ltv-calculator",
    clicks: ["switchMode('detail');document.getElementById('cacDetail').value='';calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='LTV563 '+((h.indexOf('请填写 CAC')>=0&&h.indexOf('LTV:CAC')<0)?'OK':'BAD:['+h+']');"],
    expect: ["LTV563 OK"],
    ref: "563 复核失败重做：详情模式清空 CAC 时不得把它当 0 继续算。旧实现 `parseFloat(v)||0` ⇒ 通过校验、不显示 LTV:CAC（cac=0 时分支跳过）却照常给 LTV；现先判 raw==='' 并提示「请填写 CAC（可为 0，但不可留空）」，结果区不再出现比率卡。默认 300 不命中。",
  },
  {
    slug: "marketing/marketing-ltv-calculator",
    clicks: ["switchMode('detail');calc();var h=String(document.getElementById('result').innerHTML);var n=(h.match(/预期生命周期/g)||[]).length;document.getElementById('__tbProbe').textContent='LTV563D '+(n===1?'OK':'BAD:'+n);"],
    expect: ["LTV563D OK"],
    ref: "563 复核失败重做：详情模式的「预期生命周期」重复展示（详细拆解表一行 + 相关指标卡一项）。现删除拆解表中的重复行，仅保留指标卡；探针统计结果区出现次数须为 1。",
  },
  {
    slug: "marketing/marketing-ltv-calculator",
    clicks: ["switchMode('detail');document.getElementById('cacDetail').value='';calc();var n0=getHistory().length;saveHistory();document.getElementById('__tbProbe').textContent='LTV563S '+((getHistory().length===n0)?'OK':'BAD');"],
    expect: ["LTV563S OK"],
    ref: "563 复核失败重做：空 CAC 时保存历史须与计算同一校验。旧实现另行 parseFloat ⇒ NaN 被 JSON 序列化成 null 仍写入历史；现 saveHistory 只接受 calc() 校验通过的 __ltvLast 快照（错误态被清空），探针断言历史条数不变。",
  },
  {
    slug: "marketing/marketing-markup-margin",
    inputs: { costMarkup: "180", markupRate: "35" },
    expect: ["¥243.00", "¥63.00", "25.93%"],
    ref: "price=180×1.35=243.00；profit=63.00；marginRate=63/243×100=25.93%。"
       + "原 100/50 即页面默认态，150.00/33.33 回退默认仍命中 ⇒ 逃生项，已换非默认输入。",
  },
  {
    slug: "marketing/marketing-markup-margin",
    clicks: [
      "switchMode('convert');document.getElementById('convMarkup').value='120';calc();",
    ],
    expect: ["利润率（售价基数） 54.55%"],
    ref: "换算模式加价率 120% → 利润率 = 120/(1+120/100) = 54.55%（原实现多乘 100 得 5454.55%，数量级错 100 倍）；输入 120 非页面默认 50，默认态不含该串。",
  },
  {
    slug: "marketing/marketing-markup-margin",
    clicks: [
      "switchMode('convert');document.getElementById('convMarkup').value='';document.getElementById('convMargin').value='40';convSource='margin';calc();",
    ],
    expect: ["加价率（成本基数） 66.67%", "¥166.67"],
    ref: "反向换算（页面标注「输入利润率算加价率」但旧实现完全忽略 convMargin）：利润率 40% ⇒ 加价率 = 40/(100−40)×100 = 66.67%，售价 = 100×(1+.6667) = ¥166.67。"
      + "旧实现只读 convMarkup 且要求两个字段都非空 ⇒ 本例报「请输入有效数值」，两条锚均不命中；默认 50%/33.33%/¥150.00 亦不命中。",
  },
  {
    slug: "marketing/marketing-markup-margin",
    clicks: [
      "switchMode('convert');document.getElementById('convMargin').value='-10';convSource='margin';calc();",
    ],
    expect: ["利润率需在 0–99% 之间"],
    ref: "以利润率为源时负数/≥100% 无意义（分母 1−利润率 ≤ 0）；旧实现只看 convMarkup，负利润率被静默忽略。默认 33.33 不出现该提示。",
  },
  {
    slug: "marketing/marketing-markup-margin",
    clicks: [
      "switchMode('convert');document.getElementById('convMarkup').value='-50';calc();",
    ],
    expect: ["加价率不可为负"],
    ref: "负加价率应拒绝并提示，不得输出负利润率或触发除零/反向换算；原实现 -50 → -10000% 且无提示。",
  },
  {
    slug: "marketing/marketing-discount-rate",
    inputs: { origPrice: "200", discountPct: "20" },
    expect: ["160.00", "40.00"],
    ref: "salePrice=200×0.8=160.00；saveAmount=40.00（percent 模式默认）",
  },
  {
    slug: "marketing/marketing-discount-rate",
    clicks: ["var __t=[];if(typeof ToolBox==='undefined')ToolBox={};var __o=ToolBox.showToast;ToolBox.showToast=function(s){__t.push(String(s));};document.getElementById('origPrice').value='';document.getElementById('discountPct').value='';saveHistory();if(__o)ToolBox.showToast=__o;document.getElementById('__tbProbe').textContent='DRTOAST '+((__t.length===1&&__t[0].trim().length>0)?'OK':'BAD ['+__t.join('|')+']');"],
    expect: ["DRTOAST OK"],
    ref: "本批卡：原价/折扣率留空保存失败时，旧实现调用无参 i18nText() 返回空串，showToast 不展示任何错误；现复用 __drError() 的本地化错误文案。探针拦截 showToast 断言恰好一条非空提示。",
  },
  {
    slug: "marketing/marketing-discount-rate",
    clicks: ["var __t=[];if(typeof ToolBox==='undefined')ToolBox={};var __o=ToolBox.showToast;ToolBox.showToast=function(s){__t.push(String(s));};document.getElementById('origPrice').value='200';document.getElementById('discountPct').value='20';var __s=localStorage.setItem;localStorage.setItem=function(){throw new Error('quota');};saveHistory();localStorage.setItem=__s;var w=__t.join('|');__t=[];var __g=localStorage.getItem;localStorage.getItem=function(){throw new Error('denied');};saveHistory();localStorage.getItem=__g;var r=__t.join('|');if(__o)ToolBox.showToast=__o;document.getElementById('__tbProbe').textContent='DRSTORE '+((w.indexOf('保存失败')>=0&&w.indexOf('未写入')>=0&&r.indexOf('保存失败')>=0&&r.indexOf('无法读取')>=0)?'OK':'BAD w='+w+' r='+r);"],
    expect: ["DRSTORE OK"],
    ref: "本卡：localStorage 写入配额错误/读取被拒时，保存必须捕获异常并提示失败，不能直接中断或只报成功；读取失败与空历史分离，保存前先确认现有历史可读。"
  },
  {
    slug: "marketing/marketing-coupon-discount",
    inputs: { originalPrice: "200", quantity: "1", couponAmount: "20", minSpend: "150", extraDiscount: "0.5" },
    expect: ["¥80.00", "折前总额 ¥200.00 已达到满 150 元门槛，优惠券可用"],
    ref: "先折扣后减券：实付 = 200×0.5 − 20 = 80.00。门槛按折前总额判断：折前 200 ≥ 150 可用（折后 100 < 150 也照样可用，旧文案「满足一定金额」未写明基数）。"
      + "默认 299×1/券50/门槛199 ⇒ 实付 249.00，两条均不命中。",
  },
  {
    slug: "marketing/marketing-coupon-discount",
    inputs: { originalPrice: "100", quantity: "1", couponAmount: "20", minSpend: "150", extraDiscount: "1" },
    expect: ["未使用（折前总额 ¥100.00 未达满 150 元门槛）"],
    ref: "折前总额 100 < 门槛 150 ⇒ 券不可用，实付 100.00；页面须明确这是「折前」口径而非折后金额。默认 299/199 满足门槛，不命中。",
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { m_cost: "50000", m_price: "200", m_impressions: "100000", m_ctr: "5", m_cvr: "3", m_repeat: "20" },
    clicks: ["calcMarketing()"],
    expect: ["-28.0%"],
    ref: "点击 100000×5% = 5000；转化 5000×3% = 150；复购 150×20% = 30；总单 180；收入 180×200 = 36000；"
      + "本页 ROI = (36000−50000)/50000 = −28.0%（只扣营销投入、未扣货品成本，故 ROI% = (ROAS−1)×100%）。"
      + "旧文案把同一分母的 ROI 说成「ROI 为负时 ROAS 仍可能大于 1」，与本页口径矛盾（ROAS = 36000/50000 = 0.72）。"
      + "默认 10000/299/2.5%/3%/20% ⇒ ROI 169.1%，不命中。",
  },
  {
    slug: "marketing/marketing-break-even-roas",
    inputs: { price: "100", margin: "40" },
    expect: [ "100.00 毛利率" ],
    ref: "marginRatio=0.4；breakEvenRoas=1/0.4=2.50；profitPerUnit=100×0.4=40.00",
  },
  {
    slug: "marketing/calc-1",
    inputs: { spend: "25000", revenue: "90000", conversions: "250", costRate: "25" },
    expect: ["170.00%", "3.60", "42,500.00", "47.22%"],
    ref: "cogs=90000×0.25=22500；profit=90000−25000−22500=42500；roi=42500/25000=170.00%；"
       + "roas=90000/25000=3.60；利润率=42500/90000=47.22%；cpa=25000/250=100.00"
       + "（与默认态 CPA 同值 ⇒ 不入断言，否则回退默认仍命中）。",
  },
  {
    slug: "marketing/marketing-ltv-cac-ratio",
    inputs: { ltv: "600", cac: "200" },
    expect: [ "600.00 客户获取成本CAC" ],
    ref: "ratio=600/200=3.00；profit=400；roi=(400/200)×100=200.00；paybackMonths=200/(600/36)=12.00",
  },
  {
    slug: "marketing/marketing-ltv-cac-ratio",
    inputs: { ltv: "-1", cac: "200" },
    expect: ["LTV 须为 0 或正数"],
    ref: "LTV=-1 为非法负值，现拦截；LTV=0 现为合法值，展示 0:1 比率与“无法覆盖获客成本”。默认 3000/500 不出现该提示。",
  },
  {
    slug: "marketing/calc-price-elasticity",
    inputs: { p1: "100", q1: "100", p2: "110", q2: "120" },
    clicks: [
      "calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='ELAS '+((h.indexOf('核验销量口径或竞品影响')>=0&&h.indexOf('建议降价促销')<0)?'OK':'BAD');"
    ],
    expect: ["ELAS OK"],
    ref: "543 复核失败重做：P100→110、Q100→120 ⇒ Ed=+1.909、收入 10000→13200。建议应按 dR 判「收入增加」并提示正弹性需核验，而不是机械写「涨价导致销量下降、建议降价促销」。旧实现只看 |Ed| 与 dP ⇒ 含「建议降价促销」、不含核验提示 ⇒ BAD。",
  },
  {
    slug: "marketing/marketing-ad-budget-allocator",
    inputs: { totalBudget: "0", roas1: "2", roas2: "3", roas3: "4" },
    clicks: ["calc();"],
    expect: ["整体 ROAS 的分母为 0，不可计算"],
    ref: "562 复核失败重做：总预算 0 时整体 ROAS 明确标为不可计算并给出说明；旧实现 totalRev/total=0/0=NaN，仅显示破折号、无无定义说明 ⇒ 本串不命中。",
  },
  {
    slug: "marketing/cpc-calculator",
    clicks: [
      "updateChannel(0,'ratio',parseFloat(''));var h=String(document.getElementById('budgetError').textContent||'');document.getElementById('__tbProbe').textContent='CPCEMPTY '+((h.indexOf('渠道1占比须在 0–100% 之间')>=0)?'OK':'BAD '+h);"
    ],
    expect: ["CPCEMPTY OK"],
    ref: "564 复核失败重做：清空占比后 parseFloat('')=NaN 不再被 ||0 兜成合法 0，calcBudget 在 #budgetError 报「渠道1占比须在 0–100% 之间」；旧实现空值→0 继续计算 ⇒ BAD。",
  },
  {
    slug: "marketing/cpc-calculator",
    clicks: [
      "updateChannel(0,'cvr',parseFloat(''));var h=String(document.getElementById('budgetError').textContent||'');document.getElementById('__tbProbe').textContent='CPCEMPTY2 '+((h.indexOf('渠道1 CVR 须在 0–100% 之间')>=0)?'OK':'BAD '+h);"
    ],
    expect: ["CPCEMPTY2 OK"],
    ref: "564 复核失败重做：清空 CVR 后同样在 #budgetError 报错，不再当 0% 计算；旧实现 ||0 ⇒ BAD。",
  },

  {
    slug: "marketing/price-elasticity",
    inputs: { p1: "100", q1: "100", p2: "110", q2: "80" },
    expect: ["-2.33"],
    ref: "avgQ=90,avgP=105；pctQ=-20/90×100=-22.22；pctP=10/105×100=9.52；ped=-22.22/9.52=-2.33（|Ed|>1 富有弹性）",
  },
  {
    slug: "marketing/price-elasticity",
    inputs: { p1: "100", q1: "1000", p2: "90", q2: "1200" },
    expect: ["-1.727", "8.0%"],
    ref: "553 复核失败重做（纠正验收数据）：中点法 dQ=200、avgQ=1100、dP=−10、avgP=95 ⇒ (0.1818)/(−0.10526)=−1.727；收入 100000→108000=+8.0%。原验收记录写的 −2.478/+17% 实际对应 q2=1300，已纠正并以本用例锁定（q2=1200 是非默认值，默认 1300 输出 −2.478，不命中）。",
  },
  {
    slug: "marketing/price-elasticity",
    inputs: { p1: "100", q1: "100", p2: "110", q2: "120" },
    expect: ["本次提价后总收入增加 32.0%"],
    ref: "553 复核失败重做（建议与数据一致）：ped=(20/110)/(10/105)=+1.909，价格与销量同向；收入 10000→13200=+32%。旧实现按 |PED|>1 套话「涨价会减少收入」，与数据相反；现建议先给 |PED| 档位、结论一律按实际收入方向给出。默认 100→90/1000→1300 不产生「增加 32.0%」。",
  },
  {
    slug: "marketing/price-elasticity",
    clicks: ["window.TBKit=window.TBKit||{util:{isEn:function(){return false;}}};var __t=[];var __o=ToolBox.showToast;ToolBox.showToast=function(s){__t.push(String(s));};document.getElementById('p1').value='100';document.getElementById('q1').value='100';document.getElementById('p2').value='100';document.getElementById('q2').value='120';__peExport();ToolBox.showToast=__o;var h=String(document.getElementById('peHidden').innerHTML);document.getElementById('__tbProbe').textContent='PE553E '+((__t.join('|').indexOf('价格未变化')>=0&&h.indexOf('Infinity')<0&&h.indexOf('NaN')<0)?'OK':'BAD:['+__t.join('|')+']');"],
    expect: ["PE553E OK"],
    ref: "553 复核失败重做（导出守卫）：P₁=P₂=100、Q₁=100、Q₂=120 时 dP=0，导出旧逻辑只校验四项 > 0 ⇒ 生成 Infinity/NaN 并写「富有弹性」。现导出复用 calc 的价格未变守卫，toast 提示且不写表。探针要求提示出现且导出表无 Infinity/NaN。",
  },
  {
    slug: "marketing/price-elasticity",
    inputs: { p1: "100", q1: "100", p2: "110", q2: "0" },
    expect: ["21.000"],
    ref: "本批卡：新销量 Q2=0 是合法输入（中点法 avgQ=(100+0)/2=50>0），ped=(-100/50)/(10/105)=-21.000，|PED|=21.000，新收入=0；旧守卫 q2<=0 直接拒绝、结果区只出提示。默认 q2=1300 ⇒ 不命中。",
  },
  {
    slug: "marketing/price-elasticity",
    clicks: ["window.TBKit=window.TBKit||{util:{isEn:function(){return false;}}};var __t=[];var __o=ToolBox.showToast;ToolBox.showToast=function(s){__t.push(String(s));};document.getElementById('q2').value='';window.__peExported=0;var __e=TBKit.util.exportTable;TBKit.util.exportTable=function(){window.__peExported=1;};__peExport();TBKit.util.exportTable=__e;ToolBox.showToast=__o;var ok=__t.join('|').indexOf('新销量可填 0，但不能留空')>=0&&window.__peExported===0;document.getElementById('__tbProbe').textContent='PEBLANK '+((ok)?'OK':'BAD:['+__t.join('|')+']');"],
    expect: ["PEBLANK OK"],
    ref: "第500批：导出必须复用主计算的原始值校验；新销量清空时提示「可填 0，但不能留空」，不得以 +value||0 按零导出。"
  },
  {
    slug: "marketing/marketing-price-elasticity",
    clicks: ["var s=__tbFs.readFileSync(process.cwd()+'/tools/marketing/marketing-price-elasticity.html','utf8');var ok=s.indexOf('这是两期数据的关联，不是因果结论')>=0&&s.indexOf('这是观察到的关联，不是因果结论')>=0&&s.indexOf('raised total revenue; continue on a small scale')<0&&s.indexOf('This adjustment lowered total revenue')<0;document.getElementById('__tbProbe').textContent='PECAUS '+(ok?'OK':'BAD');"],
    expect: ["PECAUS OK"],
    ref: "第500批：收入上升/下降/持平三个分支均须说明是同期观察而非因果，删除「本次调价使总收入上升」「调价导致下降并回退」等因果断言。"
  },
  {
    slug: "marketing/calc-price-elasticity",
    inputs: { p1: "100", q1: "100", p2: "110", q2: "0" },
    expect: ["-21.000"],
    ref: "本批卡：Q2=0 允许计算，Ed=-21.000，收入 10000→0，ΔR=-10,000；旧守卫按 q2<=0 拒绝整页计算。默认 1300 ⇒ 不命中。",
  },
  // ── 广告投放 ROI 测算（marketing/ad-roi）：CPC / CPM 双计费分支 ──
  {
    // CPC 盈利档：非默认（预算 2 万元、CPC 4 元、CTR 2%、CVR 6%、客单 300 元、毛利 40%＋固定成本 1000 元）
    slug: "marketing/ad-roi",
    inputs: { budget: "20000", cpc: "4", ctr: "2", cvr: "6", aov: "300", costRate: "40", fixedCost: "1000" },
    clicks: ["setBuy('cpc');calc();"],
    expect: ["4.50 ROAS", "57.9% 综合 ROI", "250,000 展示量"],
    ref: "CPC 分支：点击 = 20000/4 = 5000；展示 = 点击/CTR = 5000/2% = 250,000；转化 = 5000×6% = 300；"
     + "收入 = 300×300 = 90000；商品成本 = 90000×40% = 36000；总成本 = 20000+36000+1000 = 57000；"
     + "利润 = 33000；ROAS = 90000/20000 = 4.50；ROI = 33000/57000 = 57.89% ⇒ 57.9%。盈亏平衡 ROAS"
     + " = 1/(1−40%) = 1.67，4.50 ≥ 1.67 ⇒ 盈利。默认态（1 万元 / CPC 2 / CTR 3% / CVR 5% /客单 200 /"
     + "毛利 50% / 固定 0）为 −33.3% / ROAS 5.00，三条均不命中。",
  },
  {
    // CPC 亏损档：非默认（预算 5000、CPC 5、CTR 1%、CVR 2%、客单 100、毛利 60%＋固定 200）
    slug: "marketing/ad-roi",
    inputs: { budget: "5000", cpc: "5", ctr: "1", cvr: "2", aov: "100", costRate: "60", fixedCost: "200" },
    clicks: ["setBuy('cpc');calc();"],
    expect: ["0.40 ROAS", "-68.8% 综合 ROI", "13.00%"],
    ref: "点击 = 5000/5 = 1000；展示 = 1000/1% = 100,000；转化 = 20；收入 = 2000；商品成本 = 1200；"
     + "总成本 = 5000+1200+200 = 6400；利润 = −4400；ROAS = 0.40；ROI = −4400/6400 = −68.75% ⇒ −68.8%。"
     + "盈亏平衡 ROAS = 1/40% = 2.50；补亏提示按「转化数×客单价×毛利率 = 预算+固定成本」反推："
     + "(5000+200)/(100×0.4) = 130 单 ⇒ 转化率需提升至 130/1000 = 13.00%（修复前用总成本 6400 作分子得 160 单 / 16.00%，"
     + "把随收入变化的货品成本重复计入）。默认态三条全不命中。",
  },
  {
    // 保本反推不得把货品成本重复计入分子（545 复核失败重做）
    slug: "marketing/ad-roi",
    inputs: { budget: "10000", cpc: "2", ctr: "1", cvr: "1", aov: "200", costRate: "50", fixedCost: "0" },
    clicks: ["setBuy('cpc');calc();var t=String(document.getElementById('tipBox').innerHTML);document.getElementById('__tbProbe').textContent='AR545 '+((t.indexOf('转化率需提升至 2.00%')>=0&&t.indexOf('客单价提升至 400 元')>=0&&t.indexOf('总成本 15,000')<0)?'OK':'BAD:['+t+']');"],
    expect: ["AR545 OK"],
    ref: "545 复核失败重做：预算 10000、CPC 2 ⇒ 点击 5000；CVR 1% ⇒ 50 单、收入 10000、货品成本 5000、总成本 15000、利润 −5000。保本条件为 转化数×客单价×毛利率 = 预算+固定成本 ⇒ 10000/(200×0.5)=100 单 ⇒ 转化率 2.00%，客单价 = 10000/(50×0.5)=400 元。旧实现以 totalCost 15000 作分子 ⇒ 150 单/3.00% 与 600 元，并把提示写成「按总成本 15,000 元计」，重复计入随收入变化的货品成本。探针同时断言新值成立、旧值/旧措辞不出现 ⇒ 零逃生。"
  },
  {
    // CPM 计费分支（buyMode 默认 cpc，用例显式切 cpm）：非默认（预算 8000、CPM 40、CTR 2.5%、CVR 4%）
    slug: "marketing/ad-roi",
    inputs: { budget: "8000", cpm: "40", ctr: "2.5", cvr: "4", aov: "250", costRate: "45", fixedCost: "500" },
    clicks: ["setBuy('cpm');calc();"],
    expect: ["6.25 ROAS", "61.3% 综合 ROI", "200,000 展示量"],
    ref: "CPM 分支：展示 = 8000/40×1000 = 200,000；点击 = 200,000×2.5% = 5000；转化 = 200；收入 ="
     + " 200×250 = 50000；商品成本 = 22500；总成本 = 8000+22500+500 = 31000；利润 = 19000；"
     + "ROAS = 50000/8000 = 6.25；ROI = 19000/31000 = 61.29% ⇒ 61.3%；盈亏平衡 ROAS = 1/55% = 1.82。"
     + "注意 CPC 分支会读 #cpc（默认值 2），本例不参与计算（默认态走 cpc 分支，三条全不命中）。",
  },
  {
    // 零转化边界：CVR=0 ⇒ 转化/收入为 0，CPA 回落 0；客单价补亏项出现 ∞（fmt(Infinity)）
    slug: "marketing/ad-roi",
    inputs: { budget: "1000", cpc: "3", cvr: "0", fixedCost: "300" },
    clicks: ["setBuy('cpc');calc();"],
    expect: ["-100.0% 综合 ROI", "转化率为 0"],
    ref: "点击 = 1000/3 = 333.33 ⇒ 展示 11,111；转化 0、收入 0、商品成本 0；总成本 = 1000+0+300 = 1300；"
     + "利润 = −1300；ROAS = 0；ROI = −1300/1300 = −100.0%。CPA 走 `conversions>0?budget/conversions:0` ⇒ 0。"
     + "亏损建议里「客单价提升至 budget/(clicks×cvr)」在 CVR=0 时原本会算出 ∞，已修复为「—（转化率为 0，无法测算）」"
     + "（页面源码对 clicks*cvr>0 分支才做除法，否则给占位文案），故本条期望收敛到「转化率为 0」而非 ∞。costRate 沿用默认 50%（默认态同值，不参与本条判定）。⚠ 本例不锚"
     + "「0 转化数」—— harness 默认态下各 input 为空串 ⇒ 整条链算出全 0，同样产出「0 转化数」，"
     + "锚它即成逃生项，故只保留 −100.0% 与「转化率为 0」两条。",
  },
  {
    // ⚠ 页面逻辑缺陷（已留档报老板，未擅改）：costRate=100 ⇒ 毛利率 0 ⇒ 盈亏平衡 ROAS 恒 0
    //   ⇒ roasOk 恒真，亏损（利润 −5000、ROI −35.7%）却显示「✓ 盈利」与「当前盈利」
    slug: "marketing/ad-roi",
    inputs: { budget: "5000", cpm: "50", ctr: "2", cvr: "3", aov: "150", costRate: "100", fixedCost: "0" },
    clicks: ["setBuy('cpm');calc();"],
    expect: ["无平衡点", "-35.7%", "任何转化率或客单价都无法覆盖货品成本"],
    ref: "CPM：展示 = 5000/50×1000 = 100,000，点击 2000，转化 60，收入 9000，商品成本 = 9000×100% = 9000，"
     + "总成本 = 5000+9000 = 14000，利润 = −5000 ⇒ ROI = −35.7%、ROAS = 1.80。"
     + "毛利率 = 1−100% = 0 ⇒ 无盈亏平衡 ROAS（旧实现取 0 并输出「0.00 盈亏平衡 ROAS」，且补亏建议给出「转化率需提升至 0.00%」伪结论）；"
     + "现渲染「—（毛利率 ≤ 0，无平衡点）」并提示先下调货品成本率。默认态毛利率 50% ⇒ 平衡点 2.00x，三条均不命中。",
  },
  {
    // S2 预设「抖音千川」：clicks 直调 applyAdRoiPreset，锚依赖预设全部字段（CPM 模式）
    slug: "marketing/ad-roi",
    inputs: {},
    clicks: ["applyAdRoiPreset('qianchuan');"],
    expect: ["26.5%", "利润 8,720 元 · ROAS 4.16"],
    ref: "S2 预设「抖音千川」等价注入（CPM 模式：预算 10000/CPM 45/CTR 1.8%/CVR 4%/客单 260/毛利 45%）："
     + "展示 = 10000/45×1000 = 222,222；点击 = ×1.8% = 4000；转化 = 160；收入 = 160×260 = 41,600；"
     + "商品成本 = 41,600×55% = 22,880；总成本 = 32,880；利润 = 8,720 ⇒ ROI = 26.5%、ROAS = 4.16；"
     + "盈亏平衡 ROAS = 1/45% = 2.22。B 态（clicks 清空）走默认 cpc 分支（ROAS 5.00 / −33.3%），两锚全不命中。",
  },  {
    slug: "marketing/cpc-calculator",
    inputs: { budget: "20000", unitPrice: "4", ctr: "2", cvr: "2.5" },
    clicks: ["setMode('cpc');document.getElementById('budget').value='20000';document.getElementById('unitPrice').value='4';document.getElementById('ctr').value='2';document.getElementById('cvr').value='2.5';calcConvert();"],
    expect: ['250,000', '¥80.00', '¥160.00'],
    ref: 'CPC 模式（unitPrice 即点击单价）：点击 = 20000÷4 = 5000；展示 = 5000÷2% = **250,000**；转化 = 5000×2.5% = 125 ⇒ CPA = 20000÷125 = **¥160.00**、CPM = 20000÷(250000÷1000) = **¥80.00**。三条锚分属「展示反推」「转化率 → CPA」「展示量 → CPM」三个独立系数，默认态（¥50.00 / ¥66.67 / 200,000）全不命中。',
  },
  {
    slug: "marketing/cpc-calculator",
    inputs: { unitPrice: "40", ctr: "5", cvr: "8" },
    clicks: ["setMode('cpm');document.getElementById('unitPrice').value='40';document.getElementById('ctr').value='5';document.getElementById('cvr').value='8';calcConvert();"],
    expect: ['250,000', '¥10.00'],
    ref: 'CPM 模式（unitPrice 改为千次展示单价）：展示 = 10000÷40×1000 = **250,000**；点击 = 250000×5% = 12500；转化 = 12500×8% = 1000 ⇒ CPC = 10000÷12500 = ¥0.80、CPA = 10000÷1000 = **¥10.00**。本条与上一条同预算但走完全不同的反推方向，任一条口径写反都会被另一条抓到。两条教训均来自逃生项：① 首轮锚 CPA `¥50.00` —— harness 兜底无参调用把 `currentMode` 写成非 cpc 值后，另一分支恰好也算出 50；② 点击量 `12,500` —— **inputs 里的赋值在默认态同样生效**（只有模式不同），于是默认态用同一组 40/5 走 cpm 分支也会得到 12,500。',
  },
  {
    slug: "marketing/cpc-calculator",
    inputs: { budget: "15000", unitPrice: "75", ctr: "4", cvr: "5" },
    clicks: ["setMode('cpa');document.getElementById('budget').value='15000';document.getElementById('unitPrice').value='75';document.getElementById('ctr').value='4';document.getElementById('cvr').value='5';calcConvert();"],
    expect: ['100,000', '¥150.00', '¥75.00'],
    ref: 'CPA 模式（unitPrice 即行动单价）：转化 = 15000÷75 = 200；点击 = 200÷5% = 4000；展示 = 4000÷4% = **100,000** ⇒ CPM = 15000÷(100000÷1000) = **¥150.00**、CPC = 15000÷4000 = ¥3.75。三模式的差异只在「哪个量由 unitPrice 直达」，本条 CPA 列恒等于输入单价 ¥75.00。',
  },
  {
    slug: "marketing/cpc-calculator",
    inputs: { totalBudget: "80000" },
    clicks: ["document.getElementById('totalBudget').value='80000';calcBudget();"],
    expect: ['¥34,286', '53,333', '19,048'],
    ref: '预算分配表：总预算 80000，渠道按 ratio 分摊。微信（30%）得 80000×30/70 = 34285.71 ⇒ 千分位化后 **¥34,286**，其点击量 = 34285.71÷1.8 = **19,048**；合计点击 = 5714+19048+28571 = **53,333**。注意 harness 兜底会无参调 `addChannel()` 给渠道清单多加一条 10% 渠道（合计占比 70% 而非 100%），故本条只锚按比例缩放的量，不锚逐渠道转化量；首轮锚的合计 CPA `¥53.16` 也是逃生项——该量与总预算**无关**（转化量与预算同比例缩放），默认态同样命中。',
  },
  {
    slug: "marketing/cpc-calculator",
    inputs: { targetConv: "500", estCpa: "60", estCtr: "2.5", estCvr: "5", estPrice: "299", estMargin: "45" },
    clicks: ["calcEstimate();"],
    expect: ['¥37,275', '124.3%', '400.0K'],
    ref: '预估标签页：预算 = 500×60 = **¥30,000**；收入 = 500×299 = ¥149,500；利润 = 149500×45% − 30000 = 67275 − 30000 = **¥37,275**；点击 = 500÷5% = 10000、展示 = 10000÷2.5% = 400000 ⇒ **400.0K**；ROI = 37275÷30000×100 = 124.25 ⇒ **124.3%**。默认态该页根本不执行 calcEstimate（结果区停留在 HTML 静态占位 ¥39,600 / 49.5%），三条锚全不命中。',
  },
  {
    slug: "marketing/cpc-calculator",
    inputs: { targetConv: "1000", estCpa: "120", estCtr: "2.5", estCvr: "5", estPrice: "299", estMargin: "10" },
    clicks: ["calcEstimate();"],
    expect: ['¥-90,100', '-75.1%', '800.0K'],
    ref: '同式的亏本分支：预算 = 1000×120 = ¥120,000、收入 = 299,000；利润 = 299000×10% − 120000 = 29900 − 120000 = **¥-90,100**（负号与千分位同时出现）；ROI = −90100÷120000×100 = −75.083 ⇒ **−75.1%**；展示 = (1000÷5%)÷2.5% = 800000 ⇒ **800.0K**。与上一条构成同式异参对照：同一批系数，利润由其唯一变量（毛利率 45% vs 10%）决定正负。',
  },

  {
    slug: "marketing/marketing-free-shipping-threshold",
    name: "包邮门槛计算器",
    inputs: { currentCart: "150", freeShipThreshold: "99", shippingFee: "10", avgMargin: "45" },
    expect: ["✅ 已满足包邮条件"],
    ref: '免费门槛：购物车 ¥150 ≥ 阈值 ¥99 ⇒ 已包邮，输出「✅ 已满足包邮条件」。',
  },
  {
    slug: "marketing/marketing-free-shipping-threshold",
    name: "包邮门槛计算器",
    inputs: { currentCart: "50", freeShipThreshold: "99", shippingFee: "12", avgMargin: "40" },
    expect: ["还差 ¥49.00 包邮", "消费者口径", "增量毛利 ¥19.60", "免邮凑单对商家更划算"],
    ref: "差额=99−50=49；商家增量毛利=49×40%=19.60 ≥ 承担运费12 ⇒ 商家口径免邮凑单更划算；消费者额外支付49元买商品，是否值取决于商品价值。两方口径分列，不再用货成本与运费混比。",
  },
  {
    slug: "marketing/marketing-free-shipping-threshold",
    name: "包邮门槛计算器",
    inputs: { currentCart: "80", freeShipThreshold: "99", shippingFee: "8", avgMargin: "50" },
    expect: ["还差 ¥19.00 包邮", "增量毛利 ¥9.50", "免邮凑单对商家更划算"],
    ref: "差额=19；增量毛利=19×50%=9.50 ≥ 运费8 ⇒ 商家口径免邮凑单更划算；货成本=19×(1−50%)=9.50 仅作商家侧列示。",
  },
  {
    slug: "marketing/marketing-free-shipping-threshold",
    name: "包邮门槛计算器",
    inputs: { currentCart: "85", freeShipThreshold: "99", shippingFee: "15", avgMargin: "30" },
    expect: ["还差 ¥14.00 包邮", "增量毛利 ¥4.20", "直接支付运费"],
    ref: "差额=14；增量毛利=14×30%=4.20 < 承担运费15 ⇒ 商家更适合让消费者直接付运费；消费者是否凑单按商品价值自行判断。",
  },
  {
    slug: "marketing/marketing-free-shipping-threshold",
    name: "包邮门槛计算器",
    inputs: { currentCart: "90", freeShipThreshold: "99", shippingFee: "25", avgMargin: "10" },
    expect: ["还差 ¥9.00 包邮", "增量毛利 ¥0.90", "直接支付运费"],
    ref: "差额=9；增量毛利=9×10%=0.90 < 承担运费25 ⇒ 直接付运费；旧口径用货成本 8.10 与 25 混比，现改为毛利对运费。",
  },
  {
    slug: "marketing/marketing-free-shipping-threshold",
    name: "包邮门槛计算器",
    inputs: { currentCart: "30", freeShipThreshold: "50", shippingFee: "5", avgMargin: "60" },
    expect: ["还差 ¥20.00 包邮", "增量毛利 ¥12.00", "免邮凑单对商家更划算"],
    ref: "阈值50：差额=20；增量毛利=20×60%=12.00 ≥ 运费5 ⇒ 商家口径免邮凑单更划算。",
  },
  {
    slug: "marketing/marketing-free-shipping-threshold",
    name: "包邮门槛计算器",
    inputs: { currentCart: "50", freeShipThreshold: "99", shippingFee: "12", avgMargin: "120" },
    expect: ["商品平均毛利率应在 0–100% 之间"],
    ref: '毛利率 120% 原实现照算并给出「凑单成本 = 49×(1−120%) = −¥9.80」的负成本结论；现拦截提示。默认 45% 不出现该提示。',
  },
  {
    slug: "marketing/marketing-free-shipping-threshold",
    name: "包邮门槛计算器",
    inputs: { currentCart: "-50", freeShipThreshold: "99", shippingFee: "12", avgMargin: "40" },
    expect: ["购物车金额、包邮门槛与运费不能为负数"],
    ref: '负购物车原实现算出「还差 ¥149」并给出凑单建议；现拦截提示。默认 78 不出现该提示。',
  },
  {
    slug: "marketing/marketing-engagement-rate",
    name: "社交媒体互动率计算器",
    inputs: { followers: "10000", likes: "300", comments: "120", shares: "60", saves: "20", impressionsEng: "0" },
    expect: ["总互动数：500", "互动率（按粉丝）：5.00%"],
    ref: 'totalEng=300+120+60+20=500（收藏已计入）；按粉丝互动率=500/10000×100=5.00%；impressions=0 ⇒ 无「基于展示」行。',
  },
  {
    slug: "marketing/marketing-engagement-rate",
    name: "社交媒体互动率计算器",
    inputs: { followers: "20000", likes: "500", comments: "100", shares: "80", saves: "40", impressionsEng: "50000" },
    expect: ["总互动数：720", "互动率（按粉丝）：3.60%", "基于展示的互动率：1.44%"],
    ref: 'totalEng=500+100+80+40=720（收藏已计入）；按粉丝=720/20000×100=3.60%；基于展示=720/50000×100=1.44%。',
  },
  {
    slug: "marketing/marketing-engagement-rate",
    name: "社交媒体互动率计算器",
    inputs: { followers: "1000", likes: "80", comments: "30", shares: "20", saves: "20", impressionsEng: "0" },
    expect: ["总互动数：150", "互动率（按粉丝）：15.00%"],
    ref: 'totalEng=80+30+20+20=150（收藏已计入）；按粉丝=150/1000×100=15.00%；impressions=0 无展示行。',
  },
  {
    slug: "marketing/marketing-engagement-rate",
    name: "社交媒体互动率计算器",
    inputs: { followers: "5000", likes: "200", comments: "50", shares: "50", saves: "0", impressionsEng: "10000" },
    expect: ["总互动数：300", "互动率（按粉丝）：6.00%", "基于展示的互动率：3.00%"],
    ref: 'totalEng=200+50+50=300；按粉丝=300/5000×100=6.00%；基于展示=300/10000×100=3.00%。',
  },
  {
    slug: "marketing/marketing-engagement-rate",
    name: "社交媒体互动率计算器",
    inputs: { followers: "1000000", likes: "1000", comments: "200", shares: "100", saves: "0", impressionsEng: "0" },
    expect: ["总互动数：1,300", "互动率（按粉丝）：0.13%"],
    ref: 'totalEng=1000+200+100=1300（千分位 1,300）；按粉丝=1300/1000000×100=0.13%；impressions=0 无展示行。',
  },
  {
    slug: "marketing/marketing-engagement-rate",
    name: "社交媒体互动率计算器",
    inputs: { followers: "30000", likes: "150", comments: "30", shares: "20", saves: "0", impressionsEng: "80000" },
    expect: ["总互动数：200", "互动率（按粉丝）：0.67%", "基于展示的互动率：0.25%"],
    ref: 'totalEng=150+30+20=200；按粉丝=200/30000×100=0.6667⇒0.67%；基于展示=200/80000×100=0.25%。',
  },
  {
    slug: "marketing/marketing-influencer-pricing",
    inputs: { followersInf: "5000", baseCpm: "100", engRateInf: "4", platformFactor: "1.0", contentType: "1.0" },
    expect: ["达人层级：素人/KOC", "参考报价：¥420 - ¥780", "建议报价：¥600"],
    ref: 'f=5000<10000⇒cpmBase=100,素人/KOC；engBonus=1+(4-2)/10=1.2；price=5×100×1.2×1.0×1.0=600；low=420；high=780'
  },
  {
    slug: "marketing/marketing-influencer-pricing",
    inputs: { followersInf: "50000", baseCpm: "200", engRateInf: "5", platformFactor: "1.2", contentType: "1.5" },
    expect: ["达人层级：尾部达人", "参考报价：¥16,380 - ¥30,420", "建议报价：¥23,400"],
    ref: 'f=50000⇒cpmBase=200,尾部达人；engBonus=1.3；price=50×200×1.3×1.2×1.5=23400；low=16380；high=30420'
  },
  {
    slug: "marketing/marketing-influencer-pricing",
    inputs: { followersInf: "300000", baseCpm: "300", engRateInf: "6", platformFactor: "2.0", contentType: "2.5" },
    expect: ["达人层级：腰部达人", "参考报价：¥441,000 - ¥819,000", "建议报价：¥630,000"],
    ref: 'f=300000⇒cpmBase=300,腰部达人；engBonus=1.4；price=300×300×1.4×2.0×2.5=630000；low=441000；high=819000'
  },
  {
    slug: "marketing/marketing-influencer-pricing",
    inputs: { followersInf: "800000", baseCpm: "400", engRateInf: "3", platformFactor: "1.5", contentType: "1.0" },
    expect: ["参考报价：¥369,600 - ¥686,400", "建议报价：¥528,000"],
    ref: 'f=800000⇒cpmBase=400,肩部达人分支；engBonus=1.1；price=800×400×1.1×1.5×1.0=528000；low=369600；high=686400。锚用价格串（bare 预置 500000→肩部同档，纯『达人层级：肩部达人』串会与默认态撞车逃生，故改用依赖全部输入的价格区间串）'
  },
  {
    slug: "marketing/marketing-influencer-pricing",
    inputs: { followersInf: "2000000", baseCpm: "500", engRateInf: "4", platformFactor: "1.0", contentType: "1.5" },
    expect: ["达人层级：头部达人", "参考报价：¥1,260,000 - ¥2,340,000", "建议报价：¥1,800,000"],
    ref: 'f=2000000≥1e6⇒cpmBase=500,头部达人；engBonus=1.2；price=2000×500×1.2×1.0×1.5=1800000；low=1260000；high=2340000'
  },
  {
    slug: "marketing/marketing-influencer-pricing",
    inputs: { followersInf: "200000", baseCpm: "300", engRateInf: "2", platformFactor: "1.2", contentType: "2.5" },
    expect: ["达人层级：腰部达人", "参考报价：¥126,000 - ¥234,000", "建议报价：¥180,000"],
    ref: 'f=200000⇒cpmBase=300,腰部达人；engBonus=1+(2-2)/10=1.0；price=200×300×1.0×1.2×2.5=180000；low=126000；high=234000'
  },
  {
    slug: "marketing/marketing-sales-funnel",
    inputs: { visitors: "10000", leads: "2000", qualified: "800", opportunities: "300", customers: "120" },
    expect: ["整体转化率：1.200%", "转化率: 20.0%"],
    ref: 'v=10000 l=2000 q=800 o=300 c=120；整体=120/10000×100=1.200%；第二锚取本级转化率 20.0%（默认态各级 5.0/40.0/40.0/25.0，不撞车）'
  },
  {
    slug: "marketing/marketing-sales-funnel",
    inputs: { visitors: "50000", leads: "10000", qualified: "4000", opportunities: "1500", customers: "750" },
    expect: ["整体转化率：1.500%", "转化率: 37.5%"],
    ref: 'v=50000 l=10000 q=4000 o=1500 c=750；整体=750/50000×100=1.500%；第二锚取本级转化率 37.5%（默认态各级 5.0/40.0/40.0/25.0，不撞车）'
  },
  {
    slug: "marketing/marketing-sales-funnel",
    inputs: { visitors: "20000", leads: "5000", qualified: "2500", opportunities: "1000", customers: "400" },
    expect: ["整体转化率：2.000%", "转化率: 50.0%"],
    ref: 'v=20000 l=5000 q=2500 o=1000 c=400；整体=400/20000×100=2.000%；第二锚取本级转化率 50.0%（默认态各级 5.0/40.0/40.0/25.0，不撞车）'
  },
  {
    slug: "marketing/marketing-sales-funnel",
    inputs: { visitors: "8000", leads: "2400", qualified: "1200", opportunities: "600", customers: "100" },
    expect: ["整体转化率：1.250%", "转化率: 16.7%"],
    ref: 'v=8000 l=2400 q=1200 o=600 c=100；整体=100/8000×100=1.250%；第二锚取本级转化率 16.7%（默认态各级 5.0/40.0/40.0/25.0，不撞车）'
  },
  {
    slug: "marketing/marketing-sales-funnel",
    inputs: { visitors: "25000", leads: "6000", qualified: "3000", opportunities: "900", customers: "225" },
    expect: ["整体转化率：0.900%", "转化率: 24.0%"],
    ref: 'v=25000 l=6000 q=3000 o=900 c=225；整体=225/25000×100=0.900%；第二锚取本级转化率 24.0%（默认态各级 5.0/40.0/40.0/25.0，不撞车）'
  },
  {
    slug: "marketing/marketing-sales-funnel",
    inputs: { visitors: "120000", leads: "36000", qualified: "12000", opportunities: "4800", customers: "960" },
    expect: ["整体转化率：0.800%", "转化率: 33.3%"],
    ref: 'v=120000 l=36000 q=12000 o=4800 c=960；整体=960/120000×100=0.800%；第二锚取本级转化率 33.3%（默认态各级 5.0/40.0/40.0/25.0，不撞车）'
  },
  {
    slug: "marketing/marketing-google-ads-budget",
    inputs: { avgCpc: "2", targetClicksDay: "80", convRate: "5", avgOrderValue: "200" },
    expect: ["月预估收入：¥24,000", "5.00x"],
    ref: 'cpc=2 clicks=80 cr=5 aov=200；日预算=2×80=160、月预算=4,800；日订单=80×5/100=4.0；日收入=800、月收入=24,000；ROAS=(5/100×200)/2=5.00x（与点击量无关）。锚1 用全键月收入、锚2 用 ROAS，均避开默认串集'
  },
  {
    slug: "marketing/marketing-google-ads-budget",
    inputs: { avgCpc: "5", targetClicksDay: "40", convRate: "4", avgOrderValue: "600" },
    expect: ["月预估收入：¥28,800", "4.80x"],
    ref: 'cpc=5 clicks=40 cr=4 aov=600；日预算=5×40=200、月预算=6,000；日订单=40×4/100=1.6；日收入=960、月收入=28,800；ROAS=(4/100×600)/5=4.80x（与点击量无关）。锚1 用全键月收入、锚2 用 ROAS，均避开默认串集'
  },
  {
    slug: "marketing/marketing-google-ads-budget",
    inputs: { avgCpc: "1.5", targetClicksDay: "200", convRate: "2", avgOrderValue: "150" },
    expect: ["月预估收入：¥18,000", "2.00x"],
    ref: 'cpc=1.5 clicks=200 cr=2 aov=150；日预算=1.5×200=300、月预算=9,000；日订单=200×2/100=4.0；日收入=600、月收入=18,000；ROAS=(2/100×150)/1.5=2.00x（与点击量无关）。锚1 用全键月收入、锚2 用 ROAS，均避开默认串集'
  },
  {
    slug: "marketing/marketing-google-ads-budget",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/marketing/marketing-google-ads-budget.html','utf8');var i=h.indexOf('function __marketing_google_ads_budgetExtras()');var seg=h.slice(i,i+1400);var ok=seg.indexOf('-__marketing_google_ads_budget_last<1000')<0&&seg.indexOf('same&&String(last[rk])===String(res)')>=0&&h.indexOf('导出历史 CSV（最近 10 条）')>=0;document.getElementById('__tbProbe').textContent='GADSHIS '+(ok?'OK':'BAD');"],
    expect: ["GADSHIS OK"],
    ref: "复核失败：历史写入曾有一秒节流，最后一次有效状态可能被丢弃；现移除节流、仅按「同输入同结果」去重，并明确历史导出范围为最近 10 条。"
  },
  {
    slug: "marketing/marketing-google-ads-budget",
    inputs: { avgCpc: "4", targetClicksDay: "120", convRate: "3", avgOrderValue: "800" },
    expect: ["月预估收入：¥86,400", "6.00x"],
    ref: 'cpc=4 clicks=120 cr=3 aov=800；日预算=4×120=480、月预算=14,400；日订单=120×3/100=3.6；日收入=2,880、月收入=86,400；ROAS=(3/100×800)/4=6.00x（与点击量无关）。锚1 用全键月收入、锚2 用 ROAS，均避开默认串集'
  },
  {
    slug: "marketing/marketing-google-ads-budget",
    inputs: { avgCpc: "6", targetClicksDay: "60", convRate: "5", avgOrderValue: "400" },
    expect: ["月预估收入：¥36,000", "3.33x"],
    ref: 'cpc=6 clicks=60 cr=5 aov=400；日预算=6×60=360、月预算=10,800；日订单=60×5/100=3.0；日收入=1,200、月收入=36,000；ROAS=(5/100×400)/6=3.33x（与点击量无关）。锚1 用全键月收入、锚2 用 ROAS，均避开默认串集'
  },
  {
    slug: "marketing/marketing-google-ads-budget",
    inputs: { avgCpc: "10", targetClicksDay: "30", convRate: "8", avgOrderValue: "1000" },
    expect: ["月预估收入：¥72,000", "8.00x"],
    ref: 'cpc=10 clicks=30 cr=8 aov=1000；日预算=10×30=300、月预算=9,000；日订单=30×8/100=2.4；日收入=2,400、月收入=72,000；ROAS=(8/100×1000)/10=8.00x（与点击量无关）。锚1 用全键月收入、锚2 用 ROAS，均避开默认串集'
  },
  {
    slug: "marketing/marketing-ab-test-significance",
    inputs: { visitorsA: "5000", conversionsA: "200", visitorsB: "5000", conversionsB: "270" },
    expect: ["P值：0.0009", "相对提升：+35.00%"],
    ref: 'vA=5000 cA=200 vB=5000 cB=270；pA=4.00% pB=5.40% z=3.3075；P值(双尾)=0.0009；相对提升=+35.00%；显著(p<0.05)。CDF 为页面同款 A&S 26.2.17 近似'
  },
  {
    slug: "marketing/marketing-ab-test-significance",
    inputs: { visitorsA: "8000", conversionsA: "240", visitorsB: "8000", conversionsB: "300" },
    expect: ["P值：0.0086", "相对提升：+25.00%"],
    ref: 'vA=8000 cA=240 vB=8000 cB=300；pA=3.00% pB=3.75% z=2.6267；P值(双尾)=0.0086；相对提升=+25.00%；显著(p<0.05)。CDF 为页面同款 A&S 26.2.17 近似'
  },
  {
    slug: "marketing/marketing-ab-test-significance",
    inputs: { visitorsA: "2000", conversionsA: "40", visitorsB: "2000", conversionsB: "52" },
    expect: ["P值：0.2056", "相对提升：+30.00%", "结果尚不显著"],
    ref: 'vA=2000 cA=40 vB=2000 cB=52；pA=2.00% pB=2.60% z=1.2657；P值(双尾)=0.2056；相对提升=+30.00%；不显著(p≥0.05)。CDF 为页面同款 A&S 26.2.17 近似'
  },
  {
    slug: "marketing/marketing-ab-test-significance",
    inputs: { visitorsA: "12000", conversionsA: "600", visitorsB: "12000", conversionsB: "660" },
    expect: ["P值：0.0825", "相对提升：+10.00%", "结果尚不显著"],
    ref: 'vA=12000 cA=600 vB=12000 cB=660；pA=5.00% pB=5.50% z=1.7365；P值(双尾)=0.0825；相对提升=+10.00%；不显著(p≥0.05)。CDF 为页面同款 A&S 26.2.17 近似'
  },
  {
    slug: "marketing/marketing-ab-test-significance",
    inputs: { visitorsA: "15000", conversionsA: "450", visitorsB: "15000", conversionsB: "560" },
    expect: ["P值：0.0004", "相对提升：+24.44%"],
    ref: 'vA=15000 cA=450 vB=15000 cB=560；pA=3.00% pB=3.73% z=3.5210；P值(双尾)=0.0004；相对提升=+24.44%；显著(p<0.05)。CDF 为页面同款 A&S 26.2.17 近似'
  },
  {
    slug: "marketing/marketing-ab-test-significance",
    inputs: { visitorsA: "6000", conversionsA: "300", visitorsB: "4000", conversionsB: "230" },
    expect: ["P值：0.1010", "相对提升：+15.00%", "结果尚不显著"],
    ref: 'vA=6000 cA=300 vB=4000 cB=230；pA=5.00% pB=5.75% z=1.6400；P值(双尾)=0.1010；相对提升=+15.00%；不显著(p≥0.05)。CDF 为页面同款 A&S 26.2.17 近似'
  },
  {
    slug: "marketing/marketing-ad-budget-allocator",
    inputs: { totalBudget: "200000", roas1: "5", budget1Pct: "50", roas2: "3", budget2Pct: "30", roas3: "1.5", budget3Pct: "20" },
    expect: ["¥740,000", "3.70x", "50.0%"],
    ref: 'total=200000 r1=5 b1=50 r2=3 b2=30 r3=1.5 b3=20；比例和=100（归一化）；预算 100,000/60,000/40,000；收入 500,000/180,000/60,000；总收入=¥740,000；整体ROAS=3.70x（与 total 无关）；渠道1占比=50.0%'
  },
  {
    slug: "marketing/marketing-ad-budget-allocator",
    inputs: { totalBudget: "50000", roas1: "3", budget1Pct: "60", roas2: "2", budget2Pct: "30", roas3: "4", budget3Pct: "10" },
    expect: ["¥140,000", "2.80x", "60.0%"],
    ref: 'total=50000 r1=3 b1=60 r2=2 b2=30 r3=4 b3=10；比例和=100（归一化）；预算 30,000/15,000/5,000；收入 90,000/30,000/20,000；总收入=¥140,000；整体ROAS=2.80x（与 total 无关）；渠道1占比=60.0%'
  },
  {
    slug: "marketing/marketing-ad-budget-allocator",
    inputs: { totalBudget: "150000", roas1: "6", budget1Pct: "30", roas2: "2", budget2Pct: "30", roas3: "3", budget3Pct: "40" },
    expect: ["¥540,000", "3.60x", "30.0%"],
    ref: 'total=150000 r1=6 b1=30 r2=2 b2=30 r3=3 b3=40；比例和=100（归一化）；预算 45,000/45,000/60,000；收入 270,000/90,000/180,000；总收入=¥540,000；整体ROAS=3.60x（与 total 无关）；渠道1占比=30.0%'
  },
  {
    slug: "marketing/marketing-ad-budget-allocator",
    inputs: { totalBudget: "80000", roas1: "4.5", budget1Pct: "45", roas2: "3.5", budget2Pct: "35", roas3: "2.5", budget3Pct: "20" },
    expect: ["¥300,000", "3.75x", "45.0%"],
    ref: 'total=80000 r1=4.5 b1=45 r2=3.5 b2=35 r3=2.5 b3=20；比例和=100（归一化）；预算 36,000/28,000/16,000；收入 162,000/98,000/40,000；总收入=¥300,000；整体ROAS=3.75x（与 total 无关）；渠道1占比=45.0%'
  },
  {
    slug: "marketing/marketing-ad-budget-allocator",
    inputs: { totalBudget: "300000", roas1: "2", budget1Pct: "20", roas2: "5", budget2Pct: "50", roas3: "3", budget3Pct: "30" },
    expect: ["¥1,140,000", "3.80x", "20.0%"],
    ref: 'total=300000 r1=2 b1=20 r2=5 b2=50 r3=3 b3=30；比例和=100（归一化）；预算 60,000/150,000/90,000；收入 120,000/750,000/270,000；总收入=¥1,140,000；整体ROAS=3.80x（与 total 无关）；渠道1占比=20.0%'
  },
  {
    slug: "marketing/marketing-ad-budget-allocator",
    inputs: { totalBudget: "120000", roas1: "3.2", budget1Pct: "10", roas2: "2.8", budget2Pct: "30", roas3: "1.8", budget3Pct: "40" },
    expect: ["¥282,000", "2.35x", "12.5%"],
    ref: 'total=120000 r1=3.2 b1=10 r2=2.8 b2=30 r3=1.8 b3=40；比例和=80（归一化）；预算 15,000/45,000/60,000；收入 48,000/126,000/108,000；总收入=¥282,000；整体ROAS=2.35x（与 total 无关）；渠道1占比=12.5%'
  },
  {
    slug: "marketing/marketing-ad-budget-allocator",
    inputs: { totalBudget: "120000", roas1: "3.2", budget1Pct: "10", roas2: "2.8", budget2Pct: "30", roas3: "1.8", budget3Pct: "40" },
    expect: ["⚠ 输入比例合计 80 %", "与 100% 相差 -20.0 %"],
    ref: "比例合计 80%：旧实现静默归一、不告知用户原始合计偏差；现在结果顶部明确提示合计与差值。默认 40/35/25=100 ⇒ 不命中。"
  },
  {
    slug: "marketing/marketing-ad-budget-allocator",
    inputs: { totalBudget: "100000", roas1: "4", budget1Pct: "-10", roas2: "2.5", budget2Pct: "35", roas3: "2", budget3Pct: "25" },
    expect: ["总预算、分配比例与 ROAS 均须为非负数"],
    ref: "渠道1比例为 −10%：负占比会让该渠道预算为负、收入为负，旧实现照算；现直接拦截。默认全为正 ⇒ 不命中。"
  },
  {
    slug: "marketing/marketing-ad-budget-allocator",
    inputs: { totalBudget: "100000", roas1: "4", roas2: "2.5", roas3: "2", budget1Pct: "40", budget2Pct: "35", budget3Pct: "25", alt1Pct: "20", alt2Pct: "50", alt3Pct: "30" },
    expect: ["¥265,000", "¥-32,500"],
    ref: "915 批复核：基准 40/35/25 收入 297,500；对比 20/50/30 在总预算 100,000 不变下收入 265,000、差异 -32,500（默认对比比例 30/30/40 为 275,000/-22,500，不命中）。旧版无对比表，三条均不命中；ROAS 固定假设与 Google Ads 定义已注明。"
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { m_cost: "21000", m_price: "199", m_impressions: "50000", m_ctr: "3", m_cvr: "4", m_repeat: "25" },
    expect: ["-28.9%", "¥-6,075", "¥350.00"],
    ref: 'cost=21000 price=199 imp=50000 ctr=3 cvr=4 rep=25；clicks=1500 conv=60 复购15 总单75 收入14925 利润-6075；ROI=-28.9%（负号渲染）；CPA=350.00'
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { m_cost: "8100", m_price: "599", m_impressions: "200000", m_ctr: "1.5", m_cvr: "2", m_repeat: "10" },
    expect: ["388.1%", "¥39,534", "¥2.70"],
    ref: 'cost=8100 price=599 imp=200000 ctr=1.5 cvr=2 rep=10；clicks=3000 conv=60 复购6 总单66 收入39534 利润31434；ROI=388.1%；CPC=2.70'
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { a_cost: "30000", a_revenue: "0", a_impressions: "2000", a_clicks: "20000", a_conversions: "400", a_price: "299" },
    clicks: ["calcAdvertising()"],
    expect: ["-100.0%", "¥-30,000", "¥75.00"],
    ref: '收入显式填 0 视为「0 收入」，不再被 revenue || conv×price 回退成 119,600：profit=-30000；ROI=-100.0%；ROAS=0.00；CPA=75.00。旧实现输出 ROAS 3.99 / ROI 298.7% ⇒ 本条即守护「0 当没填」回归。清空收入（而非填 0）才回退折算（见下一条）。'
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { a_cost: "50000", a_impressions: "500", a_clicks: "10000", a_conversions: "200", a_price: "100" },
    clicks: ["document.getElementById('a_revenue').value='';calcAdvertising()"],
    expect: ["-60.0%", "0.40"],
    ref: '收入输入框留空 ⇒ 按 转化量×客单价 折算收入 = 200×100 = 20,000；利润 -30,000，ROI -60.0%，ROAS 0.40。默认收入 80,000 的 ROI 60.0%/ROAS 1.60 不命中。'
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { i_principal: "100000", i_final: "160000", i_years: "2", i_annual: "10" },
    clicks: ["onFinalEdit()"],
    expect: ["60.00%", "26.49%"],
    ref: '修改最终价值触发 onFinalEdit 清空年化输入，从「年化→终值」切回「终值→年化」：160,000/100,000 两年 ⇒ 总 ROI 60.00%、年化 = 1.6^(1/2)−1 = 26.49%。旧实现无法从已知终值反算（年化一填就永久抢占）；按年化 10% 推算会得 121,000/21.00%，两条均不命中。'
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { i_principal: "-100" },
    clicks: ["calcInvestment()"],
    expect: ["⚠ 初始投资须大于 0。"],
    ref: "负本金原实现照样算出终值与负 ROI；现拦截。默认 100000 不出现该提示。本批卡：本金与期限校验拆分，本金非法提示「初始投资须大于 0」。"
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { i_principal: "100000" },
    clicks: ["document.getElementById('i_years').value='';calcInvestment()"],
    expect: ["投资期限须为大于 0 的有效数字"],
    ref: "本批卡：投资期限留空不得静默回退为 1 年；空值/0/非法均拦截并提示所用期限缺失。默认 3 年不命中。"
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { a_cost: "15200", a_revenue: "45000", a_impressions: "500", a_clicks: "8000", a_conversions: "120", a_price: "150" },
    expect: ["2.96", "¥1.90", "1.60%"],
    ref: 'cost=15200 revenue=45000 imp=500 clicks=8000 conv=120 price=150；profit=29800；ROAS=2.96；CPC=1.90；CTR=1.60%'
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { i_principal: "20000", i_annual: "8", i_years: "2" },
    expect: ["¥23,328.00", "16.64%", "8.00%"],
    ref: 'if 分支（i_annual=8 非空）：finalValue=20000×1.08^2=23328.00；总ROI=16.64%；年化=8.00%；收益=¥3,328.00。注：i_principal 先注入时 i_annual 为空走 else 写回，随后 i_annual/i_years 注入使最终态落在 if 分支'
  },
  {
    slug: "marketing/marketing-roi",
    inputs: { i_final: "160000" },
    expect: ["60.00%", "16.96%", "¥60,000.00"],
    ref: 'else 分支（仅注入 i_final=160000，i_principal=100000/i_years=3 用预置值）：finalValue=160000；总ROI=60.00%；年化=(1.6)^(1/3)-1=16.96%；收益=¥60,000.00。单键注入是刻意为之——多键会因 else 写回 i_annual 导致后续 dispatch 翻转到 if 分支'
  },

  // ── 零用例加固（2026-10-06）──────────────────────────
  {
    slug: "marketing/assessor-51",
    inputs: { profit: "8000", contribution: "72", discount: "15", years: "12", d1: "8.5", d2: "8.5", d3: "8.5", d4: "8.5", d5: "8.5", d6: "8.5", d7: "8.5" },
    expect: ["→ 品牌净利润 5760万元", "品牌强度评分：85/100", "调整后折现率：15.75%", "品牌资产价值： 30249万元"],
    ref: "注入非默认(默认 profit=5000/contribution=65/7 维均为 8/8/7/7/7/8/7 ⇒ 强度 0.75/discount=12/years=10)：Interbrand 模型 品牌年净利润 = 8000×0.72 = 5760 万元；7 维均为 8.5 分、权重 25/15/10/25/10/10/5 合计 100% ⇒ 品牌强度 = 8.5/10 = 0.85，强度评分 85/100 ⇒ 顶级品牌；调整后折现率 r = dr/100 + (1−st)×0.05 = 0.15 + 0.15×0.05 = 15.75%；品牌资产价值 = Σ_{i=1..12} 5760/(1.1575)^i = 30249 万元。Python/Node 独立复算逐项吻合。默认态 3250/75/13.25%/17460，四条均不命中。",
  },
  {
    slug: "marketing/assessor-65",
    inputs: { targetPax: "600", actualPax: "510", budget: "60", actualCost: "52", satisfaction: "7.2", achieveRate: "72" },
    expect: ["到场率：85.0%(510/600)", "预算执行率：86.7%(52/60万)", "综合效果评分： 78.2/100", "评估等级： 优秀"],
    ref: "注入非默认(默认 500/450/50/45/8.5/85)：到场率 = 510/600 = 85.0%；预算执行率 = 52/60 = 86.7%；满意度 7.2/10；目标达成率 72% ⇒ 加权综合 78.2 分，落『优秀』（默认 87.3 分『卓越』）。默认态90.0%/90.0%/87.3/卓越，四条均不命中。",
  },
  {"slug": "marketing/email-subject-line-tester", "inputs": {"subject": "Your order #A4821 has shipped — track it in 3 clicks", "previewText": "Track your package"}, "expect": ["52 11 ✓ 完整 52字", "100 优秀 👍 标题质量良好，继续保持！", "✅ 标题长度适中（52字符） 🔢 包含数字，有助于吸引注意力 ✅ 未检测到明显垃圾邮件关键词"], "ref": "独立复算：标题 52 字符（Python len 验证）、按空白切分 11 词；10 ≤ 52 ≤ 70 ⇒ 不扣长度分（不奖不罚）、11 词 ≤ 15 不扣词数分、含数字只加分不扣、无中文垃圾词、无【】括号 ⇒ 四项均不扣分，总分 = 100 ⇒ 标签「优秀」。默认态标题「【限时优惠】夏季新品上市，全场5折起，错过等一年！」= 25 字符、含【】扣 2 分、含垃圾词（限时/优惠类）扣分 ⇒ 总分远低于 100，且「52字符」「11」「52字」三锚均不命中。预览文案由 desktopPreview/mobilePreview 双处回显，同串出现两次，注入值本身不作锚。"},
  {"slug": "marketing/email-subject-line-tester", "inputs": {"subject": "限时秒杀", "previewText": "仅今日"}, "expect": ["4 1 ✓ 完整 4字", "87 优秀 👍 标题质量良好，继续保持！", "💡 标题较短，建议提供更多信息吸引读者 ⚠️ 标题包含垃圾词「限时」，可能影响送达率 🚫 标题包含垃圾词「秒杀」，可能影响送达率"], "ref": "独立复算：标题「限时秒杀」4 字符（< 10 ⇒ 扣 5 分，并输出「标题较短」建议）、1 词；命中垃圾词表两项「限时」「秒杀」，各扣 4 分（warn 级 ⚠️ / 强拦截级 🚫 两档）；4 字无数字加分、无括号 ⇒ 总分 100 − 5 − 4 − 4 = 87。默认态 25 字符、含【】与「限时优惠」类词，总分与建议串均不同；「4 1」「4字」两锚不命中。与上一例互为对照：一条满分无扣分、一条 13 分扣分，同时覆盖「过短」与「适中」两个长度分支及两档垃圾词。"},
  {"slug": "marketing/email-subject-line-tester", "inputs": {"subject": "本周行业简报", "previewText": "限时福利"}, "expect": ["6 1 ✓ 完整 6字", "94 优秀 👍 标题质量良好，继续保持！", "💡 标题较短，建议提供更多信息吸引读者 ⚠️ 预览正文包含垃圾词「限时」，可能影响送达率"], "ref": "独立复算：标题 6 字符（<10 ⇒ 扣 5 分）、1 词、无数字无括号；垃圾词扫描覆盖标题 + 预览正文，预览「限时福利」命中垃圾词「限时」扣 4 分（标题内未命中 ⇒ 提示标注「预览正文」），同时「福利」命中积极词加 3 分 ⇒ 100 − 5 − 4 + 3 = 94。该例专测预览正文参与扫描的分支：若只看标题则总分为 98 且不出现「预览正文包含垃圾词」提示。"},
  {"slug": "marketing/social-media-image-sizes", "inputs": {"searchInput": "竖版封面视频"}, "clicks": ["filterSizes();"], "expect": ["未找到匹配的尺寸"], "ref": "独立判定：关键词「竖版封面视频」在页面 12 个平台 × 各类尺寸的名称/平台名/宽高/比例数据中均无任何子串命中 ⇒ 过滤后集合为空，filterSizes() 走空分支渲染「未找到匹配的尺寸」。默认态（空关键词）全量渲染 12 个平台的全部尺寸卡，blob 无该提示串；兜底无参 filterSizes() 读空 searchInput 同样渲染全量、不会复现空提示 ⇒ 非兜底产物。过滤命中的串（如搜「头像」得 11 条头像卡连排）**不可作锚**：默认态本就全量含这些串，判别器回退 searchInput 后照样命中。搜索词在输入框 value 中回显，不作锚。"},
  {"slug": "marketing/social-media-image-sizes", "inputs": {"searchInput": "LinkedIn"}, "clicks": ["ToolBox.downloadText=function(n,c){document.getElementById('sizesList').textContent=c;};exportSizes();"], "expect": ["LinkedIn,头像,个人头像,400,400,1:1"], "ref": "按平台名搜索后导出（方向 5 导出/屏幕一致性）：屏幕过滤含 p.name，旧导出过滤漏掉 p.name ⇒ 只剩名称里含 LinkedIn 的尺寸，「头像」行缺失。本用例把导出 CSV 写回 sizesList 再锚「平台,类型」行；导出已收敛到 ToolBox.csvCell（RFC 4180 最小引号：无逗号/换行/引号时不加引号），故锚为 `LinkedIn,头像` 而非旧的 `\"Instagram\",\"头像\"`。默认空关键词虽含 LinkedIn 卡，但无 CSV 形态的「LinkedIn,头像」串；且无 p.name 过滤时该行也不存在 ⇒ 双向判别。"},
  {"slug": "marketing/social-media-image-sizes", "inputs": {"searchInput": "微博"}, "clicks": ["ToolBox.downloadText=function(n,c){document.getElementById('sizesList').textContent=c;};exportSizes();"], "expect": ["微博,头像,头像,100,100,1:1"], "ref": "915 批：微博客服公开说明头像大尺寸为 180×180，页面旧数据仍为 200×200。本用例按平台名搜索后导出，锚定 CSV 整行「平台,类型,名称,宽,高,比例」，旧值 200 时整行不匹配；默认态无 CSV 输出，故非回显/默认态逃生。与 LinkedIn 用例同为导出链路但锚定不同平台数据。"},
  {"slug": "marketing/social-media-image-sizes", "inputs": {"searchInput": "频道封面"}, "clicks": ["filterSizes();var t=String(document.getElementById('sizesList').innerHTML);document.getElementById('__tbProbe').textContent='YTSRC '+(t.indexOf('support.google.com/youtube/answer/10456525')>=0&&t.indexOf('朋友圈封面')<0?'OK':'BAD');"], "expect": ["YTSRC OK"], "ref": "915 批来源逐条落地：YouTube 横幅卡展示官方提示链接，且搜索「频道封面」后不出现其他平台卡片；stub 中 innerHTML 写入不联动 textContent，故探针读 innerHTML。旧版无逐条来源、默认全量含其他平台，故注入失败时变红。"},
  {"slug": "marketing/social-media-image-sizes", "inputs": {"searchInput": "频道封面"}, "clicks": ["ToolBox.downloadText=function(n,c){var ok=c.indexOf('support.google.com/youtube/answer/10456525')>=0&&c.indexOf('朋友圈封面')<0;document.getElementById('sizesList').textContent='YTSV '+(ok?'OK':'BAD');};exportSizes();"], "expect": ["YTSV OK"], "ref": "915 批导出覆盖：CSV 新增来源列，按「频道封面」筛选后仅含 YouTube 官方链接且无其他平台行；旧版导出无来源列，默认全量含其他平台，故变红。"}
,
{
    "slug": "marketing/marketing-cpa-calculator",
    "inputs": {
      "totalSpend": "1000",
      "newCustomers": "50",
      "avgOrderValue": "200",
      "grossMargin": "50",
      "clicks": "500",
      "repeatRate": "20"
    },
    "expect": [
      "单次获客成本 CPA ¥20.00"
    ],
    "ref": "CPA = 1000 ÷ 50 = ¥20.00。页面输出 '单次获客成本 CPA ¥20.00'。默认态其他输入不产生 ¥20.00。"
  },

{
    "slug": "marketing/marketing-cpc-calculator",
    "inputs": {
      "spend": "2500",
      "clicks": "500",
      "impressions": "10000"
    },
    "expect": [
      "平均每次点击费用 ¥5.00"
    ],
    "ref": "CPC = 2500 ÷ 500 = ¥5.00。页面输出 '平均每次点击费用 ¥5.00'。默认态其他输入不产生 ¥5.00。"
  },
  {
    "slug": "marketing/marketing-cpc-calculator",
    "inputs": { "spend": "2500", "clicks": "500.5", "impressions": "10000" },
    "expect": ["点击量与曝光量须为正整数（不支持小数次）"],
    "ref": "点击量 500.5：旧实现直接按小数除，得到 ¥4.995 并四舍五入展示，等于承认「半次点击」；现直接拒绝并提示。默认 500 次 ⇒ 不命中。"
  },
  {
    "slug": "marketing/marketing-cpm-calculator",
    "inputs": {
      "spend": "3000",
      "impressions": "12000",
      "clicks": "400"
    },
    "expect": [
      "CPM 千次展示成本 ¥250.00"
    ],
    "ref": "CPM = (3000 ÷ 12000) × 1000 = ¥250.00。页面输出 'CPM 千次展示成本 ¥250.00'。默认态其他输入不产生 ¥250.00。"
  },

{
    "slug": "marketing/marketing-nps-calculator",
    "inputs": {
      "promoters": "70",
      "passives": "20",
      "detractors": "10"
    },
    "expect": [
      "NPS净推荐值 60.0"
    ],
    "ref": "NPS = (推荐者% − 贬损者%) × 100 = (70 − 10) = 60.0。页面输出 'NPS净推荐值 60.0'。默认态 450/350/200 → 25.0，不出现 60.0。"
  },
  {
    "slug": "marketing/marketing-nps-calculator",
    "clicks": ["var __t=[];if(typeof ToolBox==='undefined')ToolBox={};var __o=ToolBox.showToast;ToolBox.showToast=function(s){__t.push(String(s));};document.getElementById('promoters').value='0';document.getElementById('passives').value='0';document.getElementById('detractors').value='0';saveHistory();if(__o)ToolBox.showToast=__o;document.getElementById('__tbProbe').textContent='NPSTOAST '+((__t.length===1&&__t[0].trim().length>0)?'OK':'BAD ['+__t.join('|')+']');"],
    "expect": ["NPSTOAST OK"],
    "ref": "本批卡：三类人数均为 0（总数 0）保存被拒，旧实现无参 i18nText() 返回空串、无任何错误反馈；现用 __npT() 给出非空本地化失败提示。探针拦截 showToast 断言一条非空提示。"
  },

{
    "slug": "marketing/marketing-price-elasticity",
    "inputs": {
      "oldPrice": "100",
      "newPrice": "80",
      "oldQty": "100",
      "newQty": "70"
    },
    "expect": [
      "1.59 类型：富有弹性",
      "新总收入 ¥5,600.00"
    ],
    "ref": "弧弹性中点法：价格变动 = −20/((100+80)/2) = −22.22%，销量变动 = −30/((100+70)/2) = −35.29% ⇒ E = −1.588 ≈ 1.59（|>1| 富有弹性）；原收入 100×100=¥10,000，新收入 80×70=¥5,600。页面输出弹性 1.59、新总收入 ¥5,600.00 与独立复算吻合。HTML 默认 (100→90, 1000→1200) 按中点法为 −1.73，默认态不产生 1.59。"
  },
  {
    "slug": "marketing/estimate-sample-size-confidence",
    "clicks": ["var src=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/marketing/estimate-sample-size-confidence.html','utf8'));var i=src.indexOf('有限总体1万');var seg=i>=0?src.slice(i,i+220):'';var ok=seg.indexOf('\\\"finitePop\\\":\\\"1\\\"')>=0&&seg.indexOf('toggleN();calc()')>=0;document.getElementById('__tbProbe').textContent='FPPRESET '+(ok?'OK':'BAD');"],
    "expect": ["FPPRESET OK"],
    "ref": "「95% ±3% 有限总体1万」预设必须同时勾选有限总体并解除 N 禁用，按 FPC 出修正样本量；旧实现只填 N 不勾选，仍按无限总体计算。"
  },
  {
    "slug": "marketing/estimate-sample-size-confidence",
    "clicks": ["document.getElementById('finitePop').checked=true;toggleN();document.getElementById('N').value='10000';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='SSNFPC '+((h.indexOf('264')>=0&&h.indexOf('370')>=0&&h.indexOf('有限总体修正')>=0)?'OK':'BAD');"],
    "expect": [
      "SSNFPC OK"
    ],
    "ref": "勾选有限总体 + N=10000：90% n₀=271、FPC=264；95% n₀=385、FPC=370（n=n₀/(1+(n₀−1)/N)，独立复算）。旧实现把 N 当阈值、≥100万静默按无限总体；现须显式勾选开关才启用 FPC。默认态未勾选 ⇒ 探针串不出现。"
  },
  {
    "slug": "marketing/estimate-sample-size-confidence",
    "inputs": { "e": "5", "p": "50" },
    "expect": ["按<strong>无限总体</strong>假设估算", "未启用有限总体修正"],
    "ref": "未勾选有限总体时，结果区必须明示「按无限总体假设估算、未启用 FPC」，不能静默套用无限总体。默认 N 输入框为空、checkbox 未勾 ⇒ 该提示在默认态即存在，锚点取提示语本身。"
  },
  {
    "slug": "marketing/estimate-sample-size-confidence",
    "clicks": ["document.getElementById('finitePop').checked=true;toggleN();document.getElementById('N').value='';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='SSNEMPTY '+(h.indexOf('总体规模 N 须为大于 0 的正整数')>=0?'OK':'BAD');"],
    "expect": ["SSNEMPTY OK"],
    "ref": "勾选有限总体但 N 留空 ⇒ 必须拦截并提示 N 为正整数，不得静默回退无限总体。默认态 checkbox 未勾 ⇒ 探针串不出现。"
  },
  {
    "slug": "marketing/estimate-sample-size-confidence",
    "clicks": ["var src=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/marketing/estimate-sample-size-confidence.html','utf8'));var ok=src.indexOf(\"(e.checked?'1':'0')\")>=0&&src.indexOf(\"rec.finitePop==='0'\")>=0;document.getElementById('__tbProbe').textContent='FPSNAP '+(ok?'OK':'BAD');"],
    "expect": ["FPSNAP OK"],
    "ref": "历史快照必须同时保存有限总体复选框的勾选与未勾选状态（1/0），否则先保存无限总体记录、再勾选有限总体后回填，会沿用当前勾选状态、按错误口径重算。"
  },
  {
    "slug": "marketing/marketing-coupon-discount",
    "inputs": {
      "originalPrice": "200",
      "couponAmount": "50",
      "minSpend": "500",
      "extraDiscount": "0",
      "quantity": "2"
    },
    "expect": [
      "最终实付 ¥0.00",
      "未达到满500元门槛"
    ],
    "ref": "商品原价 200 × 数量 2 = ¥400.00；折扣率 0 表示 0 折 ⇒ 折后 0 元，优惠券门槛 500 不满足 ⇒ 最终实付 ¥0.00。原实现 `parseFloat(...)||1` 把合法 0 折当空值，错误输出 ¥400.00（即本条旧期望）；修复后 0 折按 0 计。默认 (299, 券50, 门槛199, 数量1, 折扣1) → 实付 ¥249.00，两条均不命中。"
  },
  {
    "slug": "marketing/marketing-coupon-discount",
    "inputs": {
      "originalPrice": "299",
      "couponAmount": "50",
      "minSpend": "199",
      "extraDiscount": "0.8",
      "quantity": "2"
    },
    "expect": ["¥428.40"],
    "ref": "多件整单券口径：299×2×0.8 − 50 = 428.40；公式框原写 (原价×折扣率−券)×数量 会得 378.40。默认 299×1×1−50 = 249.00，不命中。"
  },
  {
    "slug": "marketing/marketing-coupon-discount",
    "inputs": {
      "originalPrice": "299",
      "couponAmount": "50",
      "minSpend": "199",
      "extraDiscount": "1.5",
      "quantity": "1"
    },
    "expect": ["折扣率应在 0–1 之间"],
    "ref": "折扣率 1.5 越界（原实现 output 448.50、省 −149.50、15.0 折）；现拦截并提示。默认折扣率 1 不出现该提示。"
  },
  {
    "slug": "marketing/marketing-coupon-discount",
    "inputs": {
      "originalPrice": "299",
      "couponAmount": "50",
      "minSpend": "199",
      "extraDiscount": "1",
      "quantity": "-2"
    },
    "expect": ["购买数量需为正整数"],
    "ref": "负数量原实现显示负原价/负节省（299×−2=−598）；现拦截并提示。默认数量 1 不出现该提示。"
  },

  // ── 零用例收敛（2026-10-09）：marketing 8 页中 4 页可收敛 ──
  {
    "slug": "marketing/marketing-keyword-density",
    "inputs": { "keyword": " Toolbox ", "content": "Toolbox tool 是好工具。toolbox 与 ToolBox 混用，测试密度。" },
    "expect": ["58.33%", "3 关键词出现次数", "36 总字符数（中英文数字）", "11 中文字数", "4 英文单词/数字"],
    "ref": "注入英文关键词 Toolbox（两侧带空格，页面 trim）+ 中英混排正文。统一字符口径：去空格/标点后总字符 36；关键词大小写不敏感、整词匹配出现 3 次（tool 不算命中 toolbox）⇒ 密度 = 3×7/36×100% = 58.33%。英文单词/数字按 [a-z0-9]+ 独立识别，纯中文不计入；本正文英文片段 toolbox/tool/toolbox/toolbox 共 4 个。默认态 content 为空 ⇒ 只输出『请输入内容和关键词』，五条均不命中。"
  },
  {
    "slug": "marketing/marketing-keyword-density",
    "inputs": { "keyword": "工具", "content": "这是工具文章，介绍工具使用方法与工具选择建议。" },
    "expect": ["28.57%", "21 中文字数", "21 总字符数（中英文数字）", "0 英文单词/数字"],
    "ref": "中文关键词对照组：去空格/标点后总字符 21，关键词「工具」出现 3 次、每次 2 字 ⇒ 密度 = 3×2/21×100% = 28.57%。正文无英文字母/数字 ⇒ 英文单词/数字数为 0（旧实现按空白切分会把整段中文算成片段）。默认态 content 为空不产生输出，四条均不命中。"
  },
  {
    "slug": "marketing/xiaohongshu-counter",
    "inputs": { "limit": "5", "text": "标题一 #干货 标题二 #干货 #成长 标题三" },
    "expect": ["正文字符数： 23 / 5（超出 18）", "UTF-16 技术计数： 23", "行数： 1", "词数： 6", "话题标签： 3（# 与 ＃ 均计入）", "状态： 超出：正文超出 18 字"],
    "ref": "注入 limit=5 字（默认 1000）+ 三行标题文本（含 3 个话题标签 #干货 #干货 #成长，重复标签按出现次数计）。独立复算：标题一/标题二/标题三 = 3×3 = 9 字；空格分隔（3+1+2+1+3+1+3 = 14）⇒ 正文字符数含空格 23（与 UTF-16 计数一致，无 emoji）；无换行 ⇒ 行数 1；话题标签 3 个。正文上限 5 ⇒ 23 > 5 ⇒ 状态『超出：正文超出 18 字』；标题为空 ⇒ 0/20。默认态 text 为空 ⇒ 全部计数为 0、状态『正常』。判别器实测「标题字数： 0 / 20（剩余 20）」在默认快照也命中（标题默认为空），已删该逃生锚，其余六条均依赖注入文本。"
  },
  {
    "slug": "marketing/xiaohongshu-counter",
    "inputs": { "title": "这是一条超过二十个字的标题用来测试标题上限提示", "limit": "5", "text": "＃秋日穿搭 好看 👨‍👩‍👧‍👦" },
    "expect": ["标题字数： 23 / 20（超出 3）", "正文字符数： 10 / 5（超出 5）", "UTF-16 技术计数： 20", "话题标签： 1（# 与 ＃ 均计入）", "状态： 超出：标题超出 3 字；正文超出 5 字"],
    "ref": "覆盖标题上限与全角标签、emoji 字素计数：标题 23 字 ⇒ 超出 3；正文「＃秋日穿搭 好看 👨‍👩‍👧‍👦」按字素簇 = 5+1+2+1+1 = 10 字，而 UTF-16 码元 = 5+1+2+1+11 = 20；全角 ＃ 被识别 ⇒ 话题标签 1。正文上限 5 ⇒ 超出 5。默认态（标题空、正文空、上限 1000）不含这些串。"
  },
  {
    "slug": "marketing/marketing-utm-builder",
    "inputs": { "url": "https://a.example/p", "source": "weibo", "medium": "social", "campaign": "verifyQ", "term": "", "content": "" },
    "expect": ["https://a.example/p?utm_source=weibo&utm_medium=social&utm_campaign=verifyQ"],
    "ref": "注入非默认三元组（默认 url=https://example.com/landing-page、source=wechat、campaign=summer_promo）。独立复算 UTM 拼接规范（Google Analytics 5 参数、query 顺序 source→medium→campaign→term→content、空值省略）：https://a.example/p?utm_source=weibo&utm_medium=social&utm_campaign=verifyQ。term/content 为空 ⇒ 不出现在链接中（这条本身就是口径验证：若页面错误地输出空值参数，会多出 &utm_term= 尾巴）。默认态生成 example.com/landing-page?…summer_promo，不命中。"
  },
  {
    "slug": "marketing/marketing-utm-builder",
    "inputs": { "url": "", "source": "weibo", "medium": "social", "campaign": "verifyBatch", "term": "", "content": "", "batchUrls": "https://a.example/p1\nhttps://b.example/p2" },
    "expect": ["https://b.example/p2?utm_source=weibo&utm_medium=social&utm_campaign=verifyBatch"],
    "ref": "批量模式：batchUrls 注入两行网址，逐行套用同一组参数。独立复算第二行为 https://b.example/p2?utm_source=weibo&utm_medium=social&utm_campaign=verifyBatch。默认态（batchUrls 为空）只生成单条 example.com 链接，不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/utm-builder",
    "inputs": { "url": "https://shop.example.org/p", "source": "zhihu", "medium": "referral", "campaign": "tb_verify_2026", "term": "k1 k2", "content": "c1" },
    "expect": ["https://shop.example.org/p?utm_source=zhihu&utm_medium=referral&utm_campaign=tb_verify_2026&utm_term=k1+k2&utm_content=c1"],
    "ref": "注入 5 参数齐备的非默认组合（默认 baidu/cpc/summer_sale_2024）。独立复算：本页与 marketing/utm-builder 的差别是 term 的空格编码 —— 用 URLSearchParams/encodeURIComponent 把 `k1 k2` 编为 `k1+k2`（加号）⇒ 完整链接 https://shop.example.org/p?utm_source=zhihu&utm_medium=referral&utm_campaign=tb_verify_2026&utm_term=k1+k2&utm_content=c1。默认态 term/content 为空只输出 3 参数链接，不命中。⚠ term 用含空格值是刻意：能验证编码分支（默认空串走不到 encode）。"
  },
  {
    "slug": "marketing/utm-builder",
    "inputs": { "url": "https://shop.example.org/p?UTM_Source=old&color=red#top", "source": "weibo", "medium": "social", "campaign": "v_dedupe", "term": "", "content": "" },
    "expect": ["https://shop.example.org/p?color=red&utm_source=weibo&utm_medium=social&utm_campaign=v_dedupe#top"],
    "ref": "回归用例（旧 utm_* 去重 + fragment 顺序）：输入已带 `UTM_Source=old` 与 `color=red` 并含 `#top`。页面须大小写不敏感地剔除原 utm_* 参数、保留非 utm 参数、把新参数拼在 fragment 之前 ⇒ https://shop.example.org/p?color=red&utm_source=weibo&utm_medium=social&utm_campaign=v_dedupe#top。旧版不去重会得到 `?UTM_Source=old&color=red&utm_source=weibo…`，且 fragment 位置错误，本串即不命中（0 逃生）。"
  },
  {
    "slug": "marketing/marketing-chinese-hashtag-generator",
    "inputs": { "keyword": "手机", "industry": "数码", "platform": "抖音" },
    "expect": ["#手机", "#抖音爆款", "#短视频"],
    "ref": "注入非默认三元组（默认 keyword=新品/industry=美妆/platform=小红书，生成 #新品 #美妆 #小红书好物 等）。页面把关键词/行业/平台拼入话题模板 ⇒ 锚 #手机（默认绝对无）、#抖音爆款（抖音平台专属，默认小红书无）、#短视频（抖音场景词，默认无）。三条均不在默认态。不锚 #数码好物（美妆→好物 默认也有『#美妆好物』，平台无关共有串）。"
  },
  {
    "slug": "marketing/market-share",
    "inputs": { "metric": "销量" },
    "expect": ["销量（件/台）", "排名 企业 销量(件/台)"],
    "ref": "注入 metric=销量（默认 select 首选项『销售额』）。页面把所选口径名与对应单位拼进输入表头与排名表头 ⇒ 注入态为『销量（件/台）』（全角括号，输入区）与『排名 企业 销量(件/台)』（半角括号，排名区）；默认态两处均为『销售额』⇒ 两串都不出现。⚠ 数值列（4,000/40.00%/HHI 3,000）与口径无关、默认态同样出现 ⇒ 不可作锚；该页 HHI/CR4 结论也不随口径变，只能锚口径名。"
  },
  {
    "slug": "marketing/market-share",
    "clicks": ["comps[0].value=-1000;calc();"],
    "expect": ["份额不能为负数"],
    "ref": "把第一家企业销售额改为 −1000：负份额会让占比为负、饼图反转，旧实现照算；现拦截并清空 HHI/占比条/排名表。默认全为正 ⇒ 不命中。"
  },
  {
    "slug": "marketing/market-share",
    "clicks": ["comps.forEach(function(c){c.value=0;});calc();"],
    "expect": ["合计须大于 0"],
    "ref": "所有企业销售额置 0：合计为 0 时旧实现直接 return，页面残留上一次的占比与 HHI（看起来仍然有效）；现提示合计须大于 0 并清空旧结果。默认合计 10,000 ⇒ 不命中。"
  },
  {
    "slug": "marketing/market-share",
    "clicks": ["comps=[{name:'甲',value:100},{name:'乙',value:100},{name:'其他',value:800}];calc();var h=String(document.getElementById('hhiBox').innerHTML);document.getElementById('__tbProbe').textContent='MS546 '+((h.indexOf('≥ 200')>=0&&h.indexOf('无法判定')>=0&&h.indexOf('下界')>=0&&h.indexOf('竞争型')<0)?'OK':'BAD:['+h+']');"],
    "expect": ["MS546 OK"],
    "ref": "546 复核失败重做：具名企业各 10%、「其他」80%。合并口径内部仍由真实企业组成，平方和 > 0 且可能进入前四 ⇒ 已知部分只是下界。新实现显示「≥ 200」「≥ 20.0%」，市场类型改为「无法判定（需拆分「其他」）」并注明下界；旧实现显示 HHI 200 / CR4 20.0%、判「竞争型」并称「其他视为分散，未计入」——若其他实为一家企业，真实 HHI=6500、CR4=100%。探针同时要求下界标识/无法判定/下界说明出现且「竞争型」不出现 ⇒ 互斥判别。默认输入不含「其他」条目 ⇒ 不命中。"
  },
  {
    "slug": "marketing/assessor-51",
    "clicks": ["document.getElementById('contribution').value='';calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='AC547 '+((t.indexOf('请填写品牌贡献率')>=0&&t.indexOf('品牌资产价值')<0)?'OK':'BAD:['+t+']');"],
    "expect": ["AC547 OK"],
    "ref": "547 复核失败重做：清空品牌贡献率后不得继续出估值。旧实现用一元 + 把空串转 0，0 又在 0–100 区间内 ⇒ 校验放行、按 0% 贡献算出估值；新实现先判 raw===''，提示「请填写品牌贡献率」并清空结果（不再出现「品牌资产价值」）。默认 65 不命中。"
  },
  {
    "slug": "marketing/assessor-51",
    "inputs": { "contribution": "0" },
    "clicks": ["calc();var t=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='AC547Z '+((t.indexOf('品牌资产价值')>=0&&t.indexOf('请填写品牌贡献率')<0)?'OK':'BAD:['+t+']');"],
    "expect": ["AC547Z OK"],
    "ref": "547 对照：贡献率取合法的 0（非空）时必须照常计算，不能被空值校验误伤。若把「0 或空」一并拦截，本用例转红——与上一条形成空值/零值互斥对照。"
  },
  {
    "slug": "marketing/marketing-qr-campaign-tracker",
    "inputs": { "qrSource": "线上广告", "qrCampaign": "618大促" },
    "expect": ["utm_source=%E7%BA%BF%E4%B8%8A%E5%B9%BF%E5%91%8A", "utm_campaign=618%E5%A4%A7%E4%BF%83"],
    "ref": "注入非默认（默认 qrSource=门店海报 / qrCampaign=新店开业）。页面把中文参数按 UTF-8 做 encodeURIComponent 拼进追踪链接：『线上广告』⇒ %E7%BA%BF%E4%B8%8A%E5%B9%BF%E5%91%8A，『618大促』⇒ 618%E5%A4%A7%E4%BF%83（数字不编码）。默认态对应为 %E9%97%A8%E5%BA%97%E6%B5%B7%E6%8A%A5 与 %E6%96%B0%E5%BA%97%E5%BC%80%E4%B8%9A ⇒ 两串均不出现。⚠ 锚取编码后形态而非中文原文：原文同时出现在输入框回显里（零判别力），编码串只出现在结果链接中。"
  },
  {
    "slug": "marketing/assessor-51",
    "inputs": {
      "profit": "42",
      "contribution": "42",
      "discount": "42",
      "years": "42",
      "d1": "4.2",
      "d2": "4.2",
      "d3": "4.2",
      "d4": "4.2",
      "d5": "4.2",
      "d6": "4.2",
      "d7": "4.2"
    },
    "expect": [
      " 品牌资产价值： 39万元 品牌等级： 成长品牌 短板维度（低于 6 分）：领导力 4.2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"profit\":\"42\",\"contribution\":\"42\",\"discount\":\"42\",\"years\":\"42\",\"7 维均 4.2\"}，输出区含「品牌资产价值：39万元 / 品牌等级：弱势品牌 / 短板维度（低于 6 分）：领导力 4.2…」；默认态（输入回退 3250/75/13.25%/17460）不含该串 ⇒ 强判别、零逃生。Node 独立复算：品牌净利润 42×0.42=17.64 万元，强度 0.42，调整后折现率 44.90%，42 年现值 39.29 ⇒ 39 万元。"
  },
  {
    "slug": "marketing/ad-roi",
    "inputs": {
      "budget": "42",
      "cpc": "42",
      "cpm": "42",
      "ctr": "42",
      "cvr": "42",
      "aov": "42",
      "costRate": "42",
      "fixedCost": "42"
    },
    "expect": [
      "-80.7%",
      "按总成本 91 元计",
      "✗ 亏损"
    ],
    "ref": "自动补强（B类零用例）：注入全 42 的非默认输入，页面按「利润 = 收入 − 总成本」判定亏损，输出含「-80.7%」「按总成本 91 元计」「✗ 亏损」；默认态不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/assessor-65",
    "inputs": {
      "targetPax": "42",
      "actualPax": "42",
      "budget": "42",
      "actualCost": "42",
      "satisfaction": "4.2",
      "achieveRate": "42",
      "wAttendance": "25",
      "wBudget": "20",
      "wSat": "30",
      "wAchieve": "25",
      "eventType": "exhibition"
    },
    "expect": [
      "估报告 活动类型：展览 到场率：100.0%(42/42) 预算执行率：100.0%(42/42万) 满意度：4.2",
      "综合效果评分： 68.1/100"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"targetPax\":\"42\",\"actualPax\":\"42\",\"budget\":\"42\",\"actualCost\":\"42\",\"satisfaction\":\"4.2\",\"achieveRate\":\"42\",\"wAttendance\":\"25\",\"wBudget\":\"20\",\"wSat\":\"30\",\"wAchieve\":\"25\",\"eventType\":\"exhibition\"}，输出区含「估报告 活动类型：展览 到场率：100.0%(42/42) 预算执行率：100.…」；复算 100×0.25+100×0.2+42×0.3+42×0.25=68.1 ⇒ 合格。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/assessor-65",
    "inputs": { "targetPax": "100", "actualPax": "80", "budget": "10", "actualCost": "10", "satisfaction": "8", "achieveRate": "90", "wAttendance": "40", "wBudget": "10", "wSat": "20", "wAchieve": "30" },
    "expect": ["权重：到场率 40% / 预算 10% / 满意度 20% / 达成率 30%", "综合效果评分： 85.0/100"],
    "ref": "自定义权重：到场 80×0.4=32、预算贴合 100×0.1=10、满意度 80×0.2=16、达成 90×0.3=27 ⇒ 85.0；默认权重下同一输入为 86.5，与 85.0 不同。判别器实测「评估等级： 卓越」在默认快照也命中，已删该逃生锚，仅留依赖注入权重与数值的两条。"
  },
  {
    "slug": "marketing/calc-1",
    "inputs": {
      "spend": "42",
      "revenue": "42",
      "conversions": "42",
      "costRate": "42"
    },
    "expect": [
      "% 广告 ROI 1.00 ROAS -17.64 净利润（元） 1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"spend\":\"42\",\"revenue\":\"42\",\"conversions\":\"42\",\"costRate\":\"42\"}，输出区含「% 广告 ROI 1.00 ROAS -17.64 净利润（元） 1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-ab-test-significance",
    "inputs": {
      "visitorsA": "42",
      "conversionsA": "42",
      "visitorsB": "42",
      "conversionsB": "42"
    },
    "expect": [
      "两组合并转化率为 0% 或 100%，标准误为 0，无法进行 z 检验（两组转化率相同）。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"visitorsA\":\"42\",\"conversionsA\":\"42\",\"visitorsB\":\"42\",\"conversionsB\":\"42\"}，输出区含「42\n42\n42\n42\nA组转化率：100.00% B组转化率：100.00% …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/calc-price-elasticity",
    "inputs": {
      "p1": "42",
      "q1": "42",
      "p2": "42",
      "q2": "42"
    },
    "expect": [
      "— 弹性系数 Ed — |Ed| 绝对值 0 收入变化（元） 0.00% 收入变化率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p1\":\"42\",\"q1\":\"42\",\"p2\":\"42\",\"q2\":\"42\"}，输出区含「 收入变化 ΔR 0 元（0.00%） 收入不变 弹性判读： 单位弹性（|Ed|…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-ad-budget-allocator",
    "inputs": {
      "totalBudget": "42",
      "roas1": "42",
      "budget1Pct": "42",
      "roas2": "42",
      "budget2Pct": "42",
      "roas3": "42",
      "budget3Pct": "42"
    },
    "expect": [
      "⚠ 输入比例合计 126 %，与 100% 相差 26.0 %","¥42 总预算 ¥1,764 预估总收入 42.00x 整体ROAS"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"totalBudget\":\"42\",\"roas1\":\"42\",\"budget1Pct\":\"42\",\"roas2\":\"42\",\"budget2Pct\":\"42\",\"roas3\":\"42\",\"budget3Pct\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n¥42 总预算 ¥1,764 预估总收…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-break-even-roas",
    "inputs": {
      "price": "42",
      "margin": "42",
      "currentRoas": "42",
      "targetProfit": "42"
    },
    "expect": [
      "最高广告成本 ¥17.64 相关指标联动 42% 毛利率 ¥18 每单毛利 优秀 当前状态"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"price\":\"42\",\"margin\":\"42\",\"currentRoas\":\"42\",\"targetProfit\":\"42\"}，输出区含「最高广告成本 ¥17.64 相关指标联动 42% 毛利率 ¥18 每单毛利 优秀…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/cpc-calculator",
    "inputs": {
      "budget": "42",
      "unitPrice": "42",
      "ctr": "42",
      "cvr": "42",
      "totalBudget": "42",
      "targetConv": "42",
      "estCpa": "42",
      "estCtr": "42",
      "estCvr": "42",
      "estPrice": "42",
      "estMargin": "42"
    },
    "expect": [
      "合计 100.0% ¥42 - 28 1 ¥53.16","⚠ 输入占比合计 70%"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"budget\":\"42\",\"unitPrice\":\"42\",\"ctr\":\"42\",\"cvr\":\"42\",\"totalBudget\":\"42\",\"targetConv\":\"42\",\"estCpa\":\"42\",\"estCtr\":\"42\",\"estCvr\":\"42\",\"estPrice\":\"42\",\"estMargin\":\"42\"}，输出区含「 合计 70% ¥42 - 28 1 ¥53.16\n42\n42\n42\n42\n42…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-discount-rate",
    "inputs": {
      "origPrice": "42",
      "discountPct": "42",
      "origPrice2": "42",
      "salePrice2": "42",
      "origPrice3": "42",
      "saveAmount": "42"
    },
    "expect": [
      "详细数据 原价 ¥42.00 折扣率 100.0% 折数 0.0折 折后价 ¥0.00 节省金额 ¥42.00 力度等级 超"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"origPrice\":\"42\",\"discountPct\":\"42\",\"origPrice2\":\"42\",\"salePrice2\":\"42\",\"origPrice3\":\"42\",\"saveAmount\":\"42\"}，输出区含「详细数据 原价 ¥42.00 折扣率 100.0% 折数 0.0折 折后价 ¥0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-cac-calculator",
    "inputs": {
      "marketingSpend": "42",
      "salesSpend": "42",
      "newCustomers": "42",
      "ltv": "42"
    },
    "expect": [
      "营销端CAC ¥1 销售端CAC 21"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"marketingSpend\":\"42\",\"salesSpend\":\"42\",\"newCustomers\":\"42\",\"ltv\":\"42\"}，输出区含「营销端CAC ¥1 销售端CAC 21」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-cac-calculator",
    "inputs": { "marketingSpend": "8000", "salesSpend": "2000", "newCustomers": "100", "ltv": "1000" },
    "expect": ["3.6 个月"],
    "ref": "CAC = (8000+2000)/100 = 100；回本周期 = CAC ÷ (LTV/36) = 100 ÷ (1000/36) = 3.6 个月。原实现算出 paybackMonths 却从未渲染（深解承诺回收期而结果卡缺失）；默认组 CAC 100 / LTV 500 ⇒ 7.2 个月，不命中。"
  },
  {
    "slug": "marketing/marketing-cac-calculator",
    "inputs": { "marketingSpend": "8000", "salesSpend": "2000", "newCustomers": "100", "ltv": "-100" },
    "expect": ["客户终身价值 LTV 不能为负数"],
    "ref": "显式填写负 LTV 时原实现 hasLTV=false 静默隐藏整块分析；现拦截提示负值（留空仍视为跳过分析；显式 0 合法并提示无法覆盖获客成本）。默认 LTV 500 不出现该提示。"
  },
  {
    "slug": "marketing/marketing-conversion-rate-calculator",
    "inputs": {
      "visitors": "42",
      "conversions": "42",
      "totalCost": "42",
      "avgOrder": "42"
    },
    "expect": [
      "回报率 ROI +4100.0% 收入 ¥1,764 · 成本 ¥42 · 盈利 ¥1,722"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"visitors\":\"42\",\"conversions\":\"42\",\"totalCost\":\"42\",\"avgOrder\":\"42\"}，输出区含「回报率 ROI +4100.0% 收入 ¥1,764 · 成本 ¥42 · 盈利…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-churn-rate",
    "inputs": {
      "startCustomers": "42",
      "endCustomers": "42",
      "newCustomers": "42",
      "arpu": "42",
      "existingLost": "42"
    },
    "expect": [
      "期初客户流失数（cohort） -42", "流失率 100.00%", "留存率 0"
    ],
    "ref": "cohort 口径：期初 42、实际流失 42 ⇒ 流失率 100.00%、留存率 0。旧用例靠「期初+新增−期末」反推流失 42，汇总口径不等同真实流失；现必须显式注入 existingLost，锚点同步换成 cohort 行标签。"
  },
  {
    "slug": "marketing/marketing-ctr-calculator",
    "inputs": {
      "impressions": "42",
      "clicks": "42",
      "cost": "42",
      "conversions": "42"
    },
    "expect": [
      "42\n42\n42\n42\n点击率 CTR 100.00% 等级：优秀 · 42次点击 / 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"impressions\":\"42\",\"clicks\":\"42\",\"cost\":\"42\",\"conversions\":\"42\"}，输出区含「42\n42\n42\n42\n点击率 CTR 100.00% 等级：优秀 · 42次点…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-free-shipping-threshold",
    "inputs": {
      "currentCart": "42",
      "freeShipThreshold": "42",
      "shippingFee": "42",
      "avgMargin": "42"
    },
    "expect": [
      "42\n42\n42\n42\n当前购物车：¥42.00 ✅ 已满足包邮条件"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"currentCart\":\"42\",\"freeShipThreshold\":\"42\",\"shippingFee\":\"42\",\"avgMargin\":\"42\"}，输出区含「42\n42\n42\n42\n当前购物车：¥42.00 ✅ 已满足包邮条件」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-engagement-rate",
    "inputs": {
      "followers": "42",
      "likes": "42",
      "comments": "42",
      "shares": "42",
      "saves": "0",
      "impressionsEng": "42"
    },
    "expect": [
      "总互动数：126 互动率（按粉丝）：300.00%"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"followers\":\"42\",\"likes\":\"42\",\"comments\":\"42\",\"shares\":\"42\",\"impressionsEng\":\"42\"}，输出区含「基于展示的互动率：300.00% 点赞：42 / 评论：42 / 分享：42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-google-ads-budget",
    "inputs": {
      "avgCpc": "42",
      "targetClicksDay": "42",
      "convRate": "42",
      "avgOrderValue": "42"
    },
    "expect": [
      "¥1,764 日预算 ¥52,920 月预算 17.6 日转化数 ¥100.00 CPA"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"avgCpc\":\"42\",\"targetClicksDay\":\"42\",\"convRate\":\"42\",\"avgOrderValue\":\"42\"}，输出区含「42\n42\n42\n42\n¥1,764 日预算 ¥52,920 月预算 17.6 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-markup-margin",
    "inputs": {
      "costMarkup": "42",
      "markupRate": "42",
      "costMargin": "42",
      "marginRate": "42",
      "convMarkup": "42",
      "convMargin": "42"
    },
    "expect": [
      "利润率（售价基数） 29.58% 相关指标 42.0% 加价率 29.6% 利润率 ¥42 单位利润 1.42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"costMarkup\":\"42\",\"markupRate\":\"42\",\"costMargin\":\"42\",\"marginRate\":\"42\",\"convMarkup\":\"42\",\"convMargin\":\"42\"}，换算模式加价率 42% → 利润率 = 42/(1+42/100) = 29.58%（原实现多乘 100 得 2957.75%，数量级错 100 倍）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-ltv-cac-ratio",
    "inputs": {
      "ltv": "42",
      "cac": "42"
    },
    "expect": [
      "3:1参照达成 ¥0 客户净价值 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ltv\":\"42\",\"cac\":\"42\"}，输出区含「3:1参照达成 ¥0 客户净价值 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-influencer-pricing",
    "inputs": {
      "followersInf": "42",
      "engRateInf": "42",
      "platformFactor": "42",
      "contentType": "42"
    },
    "expect": [
      "42\n10\n42\n42\n42\n达人层级：素人/KOC 参考报价：¥2,593 - ¥4,816 建议报价：¥3,704"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"followersInf\":\"42\",\"engRateInf\":\"42\",\"platformFactor\":\"42\",\"contentType\":\"42\"}，输出区含「42\n42\n42\n42\n达人层级：素人/KOC 参考报价：¥25,931 - ¥…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-ltv-calculator",
    "inputs": {
      "arvSimple": "42",
      "freqSimple": "42",
      "lifespanSimple": "42",
      "marginSimple": "42",
      "mrrDetail": "42",
      "churnDetail": "42",
      "marginDetail": "42",
      "cacDetail": "42"
    },
    "expect": [
      ") / 月流失率\n42\n42\n42\n42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"arvSimple\":\"42\",\"freqSimple\":\"42\",\"lifespanSimple\":\"42\",\"marginSimple\":\"42\",\"mrrDetail\":\"42\",\"churnDetail\":\"42\",\"marginDetail\":\"42\",\"cacDetail\":\"42\"}，输出区含「) / 月流失率\n42\n42\n42\n42\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-roas-calculator",
    "inputs": {
      "adSpend": "42",
      "adRevenue": "42"
    },
    "expect": [
      " 广告支出回报率 1.00x 等级：仅倍数（不设通用优劣） · 即 100% 1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"adSpend\":\"42\",\"adRevenue\":\"42\"}，输出区含「 广告支出回报率 1.00x 等级：较差 · 即 100% 1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-roi",
    "inputs": {
      "m_cost": "42",
      "m_price": "42",
      "m_impressions": "42",
      "m_ctr": "42",
      "m_cvr": "42",
      "m_repeat": "42",
      "a_cost": "42",
      "a_revenue": "42",
      "a_impressions": "42",
      "a_clicks": "42",
      "a_conversions": "42",
      "a_price": "42",
      "i_principal": "42",
      "i_final": "42",
      "i_years": "42",
      "i_annual": "42"
    },
    "expect": [
      "248948944.70%",
      "¥104,558,556.78"
    ],
    "ref": "自动补强（B类零用例）：注入全 42 输入（含 i_annual=42），按年化分支计算 finalValue=42×1.42^42=104,558,598.78，总 ROI=248948944.70%、年化收益=¥104,558,556.78。默认态不命中这两个派生值 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/marketing-sales-funnel",
    "inputs": {
      "visitors": "42",
      "leads": "42",
      "qualified": "42",
      "opportunities": "42",
      "customers": "42"
    },
    "expect": [
      "00.0% 线索 42 转化率: 100.0% 合格线索 42 转化率: 100.0% 商机 42 转化率: 10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"visitors\":\"42\",\"leads\":\"42\",\"qualified\":\"42\",\"opportunities\":\"42\",\"customers\":\"42\"}，输出区含「00.0% 线索 42 转化率: 100.0% 合格线索 42 转化率: 100…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "marketing/price-elasticity",
    "inputs": {
      "p1": "42",
      "q1": "42",
      "p2": "42",
      "q2": "42"
    },
    "expect": [
      "价格未变化（P₁ = P₂），需求价格弹性无定义","— 弹性系数 Ed — |Ed| 绝对值 0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p1\":\"42\",\"q1\":\"42\",\"p2\":\"42\",\"q2\":\"42\"}，输出区含「性系数 PED 1,764 元 原收入 1,764 元 新收入 +0 元 (0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  // ── 2026-11-04 口径守卫：负流失 / 超量转化 / CTR>100 / 毛利率越界 / 亏损无平衡点 / 负数折扣 / 漏斗倒挂 ──
  {
    slug: "marketing/marketing-churn-rate",
    inputs: { startCustomers: "1000", endCustomers: "1200", newCustomers: "0", arpu: "50" },
    expect: ["流失人数不能为负"],
    ref: "期初 1000 + 新增 0 < 期末 1200 ⇒ 流失人数 −200；旧实现照算得 −20.00% 流失率与 −40000 收入损失。现拦截并提示口径不一致；默认态 1000/950/80 ⇒ 流失 130，不含该提示。",
  },
  {
    slug: "marketing/marketing-conversion-rate-calculator",
    inputs: { visitors: "100", conversions: "150", totalCost: "5000", avgOrder: "200" },
    expect: ["转化数不能大于访问量"],
    ref: "转化 150 > 访问 100 ⇒ 旧实现输出 150.00% 转化率；现拦截（转化率物理上限 100%）。默认 1000/50 ⇒ 不命中。",
  },
  {
    slug: "marketing/marketing-cpm-calculator",
    inputs: { spend: "3000", impressions: "12000", clicks: "20000" },
    expect: ["点击量须在 0 与展示量之间"],
    ref: "点击 20000 > 展示 12000 ⇒ 旧实现输出 166.7% CTR；现拦截并提示核对口径。默认 5000/200000/500 ⇒ 不命中。",
  },
  {
    slug: "marketing/marketing-cpa-calculator",
    inputs: { totalSpend: "1000", newCustomers: "50", avgOrderValue: "200", grossMargin: "150", clicks: "500", repeatRate: "20" },
    expect: ["毛利率须在 0–100% 之间"],
    ref: "毛利率 150% ⇒ 旧实现给出 LTV=30000、LTV/CAC=30 的伪结果；现拦截。默认毛利率 50% ⇒ 不命中。",
  },
  {
    slug: "marketing/marketing-cpa-calculator",
    inputs: { totalSpend: "1000", newCustomers: "50", avgOrderValue: "200", grossMargin: "50", clicks: "40", repeatRate: "20" },
    expect: ["新增客户数不能大于点击量"],
    ref: "新增客户 50 > 点击 40 ⇒ 隐含转化率 125%，旧实现照算；现拦截。默认 clicks=0 时跳过该守卫 ⇒ 不命中。",
  },
  {
    slug: "marketing/marketing-roas-calculator",
    inputs: { adSpend: "5000", adRevenue: "4500", grossMargin: "0" },
    expect: ["盈亏平衡ROAS（毛利率≤0，无平衡点）"],
    ref: "注入商品毛利率 0 ⇒ 无盈亏平衡点（价值显示「—」）。旧实现把「(收入−广告费)/收入」当作毛利率，收入 4500 < 花费 5000 时得 −11.1%、算出 −9.00x 伪平衡点；"
      + "默认毛利率 40% ⇒ 2.50x，不含该串。",
  },
  {
    slug: "marketing/marketing-discount-rate",
    inputs: { origPrice: "200", discountPct: "20", origPrice2: "100", salePrice2: "120", origPrice3: "200", saveAmount: "40" },
    clicks: ["switchMode('price');"],
    expect: ["折后价不能高于原价"],
    ref: "price 模式 原价 100、折后 120 ⇒ 旧实现折扣率 −20.00%；现拦截。默认 299/209.3 ⇒ 折扣 30%，不命中。",
  },
  {
    slug: "marketing/marketing-sales-funnel",
    inputs: { visitors: "1000", leads: "800", qualified: "900", opportunities: "300", customers: "120" },
    expect: ["「合格线索」人数不能大于「线索」"],
    ref: "合格线索 900 > 线索 800 ⇒ 旧实现输出 112.5% 环节转化率；现拦截并指出倒挂环节。默认 8000/2400/1200 逐级递减 ⇒ 不命中。",
  },
  {
    slug: "marketing/marketing-churn-rate",
    inputs: { startCustomers: "100", endCustomers: "150", newCustomers: "20" },
    expect: ["期末客户数与新增客户数口径不一致"],
    ref: "期末 150 > 期初 100 + 新增 20 ⇒ 流失人数为负、流失率分母（期初）失去意义；现拦截并提示核对口径。默认 1000/900/100 自洽 ⇒ 注入失败不命中。",
  },
  {
    slug: "marketing/marketing-conversion-rate-calculator",
    inputs: { visitors: "1000", conversions: "0", totalCost: "5000", avgOrder: "200" },
    expect: ["本次无转化，CPA 不可计算"],
    ref: "转化数 0 且有花费时旧实现输出「CPA ¥0.00」，会误导为获客免费；现显示「—」并说明不可计算。默认转化数非 0 ⇒ 注入失败不命中。",
  },
  {
    slug: "marketing/marketing-engagement-rate",
    inputs: { followers: "10000", likes: "-10", comments: "0", shares: "0", impressionsEng: "0" },
    expect: ["点赞、评论、分享、收藏与曝光量须为非负数"],
    ref: "点赞为负时旧实现总互动 −10、互动率 −0.10%；现拦截。默认点赞 1200 ⇒ 注入失败不命中。",
  }
,
  {
    slug: "marketing/marketing-discount-rate",
    inputs: { origPrice: "200", discountPct: "" },
    expect: ["请填写原价与折扣率"],
    ref: "折扣率清空 ⇒ 旧实现 parseFloat('')||0 按 0% 无折扣输出 200.00；现提示补录。默认 30% ⇒ 不命中。",
  },
  {
    slug: "marketing/marketing-keyword-density",
    inputs: { keyword: "a", content: "!!!" },
    expect: ["正文不含可统计字符"],
    ref: "正文仅标点 ⇒ 清洗后总字符 0，旧实现密度 0/0 仍给密度建议；现提示无可统计内容。默认 content 为空走另一提示 ⇒ 不命中。",
  }
,
  {
    slug: "marketing/marketing-churn-rate",
    clicks: ["document.getElementById('__tbProbe').textContent='CHURNGUARD '+(typeof __churnErr==='function'&&/__churnErr/.test(String(saveHistory))?'OK':'BAD');"],
    expect: ["CHURNGUARD OK"],
    ref: "源码形态判定：保存路径与计算路径共用 __churnErr（负数客户数、期初+新增<期末不再写入历史）。默认态不设置探针 ⇒ 零逃生。"
  },
  {
    slug: "marketing/marketing-conversion-rate-calculator",
    clicks: ["document.getElementById('__tbProbe').textContent='CONVGUARD '+(typeof __convErr==='function'&&/__convErr/.test(String(saveHistory))?'OK':'BAD');"],
    expect: ["CONVGUARD OK"],
    ref: "源码形态判定：保存路径与计算路径共用 __convErr（负转化数、转化>访问不再写入历史）。默认态不设置探针 ⇒ 零逃生。"
  },
  {
    slug: "marketing/marketing-cpa-calculator",
    clicks: ["document.getElementById('__tbProbe').textContent='CPAGUARD '+(typeof __cpaErr==='function'&&/__cpaErr/.test(String(saveHistory))?'OK':'BAD');"],
    expect: ["CPAGUARD OK"],
    ref: "源码形态判定：保存路径与计算路径共用 __cpaErr（客户>点击、毛利率越界不再写入历史）。默认态不设置探针 ⇒ 零逃生。"
  },
  {
    slug: "marketing/marketing-cpm-calculator",
    clicks: ["document.getElementById('__tbProbe').textContent='CPMGUARD '+(typeof __cpmErr==='function'&&/__cpmErr/.test(String(saveHistory))?'OK':'BAD');"],
    expect: ["CPMGUARD OK"],
    ref: "源码形态判定：保存路径与计算路径共用 __cpmErr（负点击、点击>展示不再写入历史）。默认态不设置探针 ⇒ 零逃生。"
  },
  {
    "slug": "marketing/marketing-cpm-calculator",
    "inputs": { "spend": "0", "impressions": "12000", "clicks": "400" },
    "expect": ["CPM 千次展示成本 ¥0.00"],
    "ref": "零花费且展示量大于 0 时 CPM=0 是合法结果；旧校验把 spend<=0 一律当无效直接拒绝。默认花费 5000 ⇒ 不命中。"
  },
  {
    "slug": "marketing/marketing-cac-calculator",
    "inputs": { "marketingSpend": "0", "salesSpend": "0", "newCustomers": "100", "ltv": "500" },
    "expect": ["分母为 0，均不可计算"],
    "ref": "费用合计 0 ⇒ CAC=0，旧实现仍算 LTV:CAC=Infinity 并给出「健康」结论；现明确不可计算。默认费用 8000/2000 ⇒ 不命中。"
  },
  {
    "slug": "marketing/marketing-cpa-calculator",
    "inputs": { "totalSpend": "0", "newCustomers": "50", "avgOrderValue": "200", "grossMargin": "40", "clicks": "500", "repeatRate": "20" },
    "expect": ["ROI 的分母为 0，不可计算"],
    "ref": "零花费时 CPA=0，旧实现把 ROI 强制为 0 并显示 +0.0%「回本」；现明确不可计算。默认花费 1000 ⇒ 不命中。"
  },
  {
    "slug": "marketing/marketing-conversion-rate-calculator",
    "inputs": { "visitors": "1000", "conversions": "50", "totalCost": "5000", "avgOrder": "0" },
    "expect": ["转化收入 ¥0.00", "-100.0%"],
    "ref": "客单价明确填 0 是合法金额：收入 0、成本 5000 ⇒ ROI=-100%，不再以「无法计算」拒绝；留空仍视为跳过 ROI 分析。"
  },
  {
    "slug": "marketing/marketing-conversion-rate-calculator",
    "inputs": { "visitors": "100", "conversions": "10", "totalCost": "0", "avgOrder": "5" },
    "expect": ["¥0.00", "总花费为 0，ROI 无定义"],
    "ref": "总花费明确填 0 是合法金额：CPA=0、收入 50；ROI 分母为 0 时显示无定义，不再拒绝整页计算。"
  },
  {
    "slug": "marketing/marketing-conversion-rate-calculator",
    "clicks": ["document.getElementById('__tbProbe').textContent='HISTCPA '+(/CPA 不可计算（零转化）/.test(String(renderHistory))?'OK':'BAD');"],
    "expect": ["HISTCPA OK"],
    "ref": "源码形态判定：历史列表对零转化记录明说 CPA 不可计算，而不是把花费除以零得到 Infinity 后静默替换成破折号。默认态不设置探针 ⇒ 零逃生。"
  },
{
    "slug": "marketing/marketing-cpc-calculator",
    "clicks": ["document.getElementById('__tbProbe').textContent='CPCGUARD2 '+(typeof __cpcErr==='function'&&/__cpcErr/.test(String(saveHistory))?'OK':'BAD');"],
    "expect": ["CPCGUARD2 OK"],
    "ref": "源码形态判定：保存路径与计算路径共用 __cpcErr（小数点击、负曝光、点击超展示不再写入历史）。默认态不设置探针 ⇒ 零逃生。"
  },
  {
    "slug": "marketing/marketing-markup-margin",
    "clicks": ["document.getElementById('__tbProbe').textContent='MMGUARD '+(/record.markupRate < 0/.test(String(saveHistory))&&/record.marginRate >= 100/.test(String(saveHistory))&&/__srcRate/.test(String(saveHistory))?'OK':'BAD');"],
    "expect": ["MMGUARD OK"],
    "ref": "源码形态判定：保存路径补齐加价率非负、利润率 0–99、换算模式源值三项与计算一致的守卫；无效比率不再入历史。默认态不设置探针 ⇒ 零逃生。"
  },
  {
    "slug": "marketing/marketing-cac-calculator",
    "clicks": ["document.getElementById('__tbProbe').textContent='CACGUARD '+(typeof __cacErr==='function'&&/__cacErr/.test(String(saveHistory))?'OK':'BAD');"],
    "expect": ["CACGUARD OK"],
    "ref": "源码形态判定：保存路径与计算路径共用 __cacErr（负费用、非正 LTV 不再写入历史并参与分级）。默认态不设置探针 ⇒ 零逃生。"
  },
{
    "slug": "marketing/marketing-ad-budget-allocator",
    "inputs": { "totalBudget": "0", "roas1": "4", "roas2": "2.5", "roas3": "2", "budget1Pct": "40", "budget2Pct": "35", "budget3Pct": "25" },
    "expect": ["预算为 0，不可计算"],
    "ref": "总预算为 0 时各渠道预算与收入均为 0 合法，但整体 ROAS = 0/0；旧实现把 NaN 替换成破折号仍挂着「整体ROAS」标签。默认预算 100000 ⇒ 不命中。"
  },
{
  "slug": "marketing/hashtag-generator",
  "inputs": {
    "text": ""
  },
  "expect": [
    "请输入关键词"
  ],
  "ref": "清空关键词后必须清掉上一次的标签结果（HASHTAGCLEAR）；旧实现走 alert+return，结果区仍留 #99/#99s 旧标签且可被复制"
},

  // 第883批
  {
  slug: "marketing/marketing-keyword-density",
  clicks: ["calc()"],
  inputs: {"content": "营销工具营销工具营销工具", "keyword": "营销工具"},
  expect: ["人工检查是否存在重复片段", "命中位置与上下文"],
  ref: "第883批：密度 100% 时旧文案断言「可能被判定为关键词堆砌」，把经验区间说成排名/处罚结论；现改为高于经验参考区间时提示人工检查重复片段与可读性，不做处罚推断。本批补命中位置区块渲染。默认示例密度约 1.7%，不含该判定。"
},
{
  slug: "marketing/marketing-keyword-density",
  inputs: {"content": "营销工具介绍营销工具的用法。营销工具适合新手。", "keyword": "营销工具"},
  expect: ["57.14%", "3 关键词出现次数", "命中位置与上下文", "分段分布"],
  ref: "本批：命中位置/上下文与分段分布渲染。正文去标点总字符 21，关键词出现 3 次、每次 4 字 ⇒ 密度=12/21×100=57.14%；按句读切段后两段分别命中 2、1 次。默认示例不含该上下文区块标题。"
},
{
  slug: "marketing/marketing-keyword-density",
  inputs: {"content": "工具abc工具 123 混合", "keyword": "工具"},
  expect: ["2 英文单词/数字"],
  ref: "本批：英文/数字独立识别，中英紧邻不并成一个片段。abc 与 123 各计 1 个英文/数字片段 ⇒ 共 2；纯中文「工具」不计入。默认态无英文片段 ⇒ 不命中。"
},
{
  slug: "marketing/marketing-keyword-density",
  inputs: { keyword: "C++", content: "C++ 是常用语言，C++ 高效。" },
  expect: ["2 关键词出现次数"],
  ref: "本批：含符号关键词按字面匹配。C++ 结尾 + 非单词字符，旧整词 \\b 边界不成立导致 0 命中；现非纯字母数字分支走字面子串，命中 2 次。默认态不含该串 ⇒ 不命中。"
},
{
  slug: "marketing/marketing-keyword-density",
  inputs: { keyword: "中文", content: "这是一段纯中文测试内容，没有任何英文单词。" },
  expect: ["0 英文单词/数字"],
  ref: "本批卡1：纯中文正文不计入英文词数；旧正则把中文也并进英文片段导致非 0。中英混合时拉丁词与数字分组单列，中文不计入。"
},
{
  slug: "marketing/marketing-keyword-density",
  inputs: { keyword: "café", content: "café café" },
  expect: ["2 英文单词/数字"],
  ref: "本批卡1：先 NFC 归一，拉丁字母起头、组合标记附着其后；é(U+00E9) 计 1 个拉丁词。两个 café 共 2 个拉丁词。"
},
{
  slug: "marketing/marketing-keyword-density",
  inputs: { keyword: "hello", content: "hello 世界 world 123" },
  expect: ["3 英文单词/数字"],
  ref: "本批卡1：中英混排分列统计；拉丁词 hello、world 各 1，数字组 123 计 1，共 3；中文「世界」不计入英文词数。"
},
{
  slug: "marketing/hashtag-generator",
  inputs: { text: "减肥" },
  clicks: ["generate();var t=__hgLastTags.join(' ');var ok=__hgLastTags.length>0&&t.indexOf('共')<0&&t.indexOf(' ')>=0;document.getElementById('__tbProbe').textContent='HGCP '+(ok?'OK':'BAD');"],
  expect: ["HGCP OK"],
  ref: "本批卡5：复制结果来自留存标签数组、空格连接；不再读结果容器 textContent，避免相邻标签粘连与「共 N 个标签」数量说明混入剪贴板。"
},
{
  slug: "marketing/tagline-generator",
  inputs: { brand: "稻香村" },
  clicks: ["generate();var t=__tgLastLines.join('\\n');var ok=__tgLastLines.length>0&&t.indexOf('候选池')<0&&t.indexOf('\\n')>=0;document.getElementById('__tbProbe').textContent='TGCP '+(ok?'OK':'BAD');"],
  expect: ["TGCP OK"],
  ref: "本批卡5：标语按换行连接复制，独立留存结果数组；不再读容器 textContent，避免标语粘连与「候选池：N 条」数量说明混入。"
},
// ── 2026-12-02 第2批：费用/客单价校验、漏斗零阶段与整数口径、有限总体开关、流失 cohort 拆分、漏斗空输入拦截 ──
{
  slug: "marketing/marketing-conversion-rate-calculator",
  inputs: { visitors: "1000", conversions: "50", totalCost: "-2000", avgOrder: "200" },
  expect: ["总花费不能为负数"],
  ref: "本批卡1：负总花费旧实现参与 CPA/ROI 计算得负成本；现先判有效性再算，拦截给原因，无效结果不进历史。默认花费 5000 ⇒ 不命中。"
},
{
  slug: "marketing/marketing-conversion-rate-calculator",
  inputs: { visitors: "1000", conversions: "50", totalCost: "0", avgOrder: "200" },
  expect: ["CPA ¥0.00", "总花费为 0，ROI 无定义"],
  ref: "明确填 0 花费是合法金额：CPA=0；ROI 分母为 0 时显示无定义，不再拒绝整页计算。默认 5000 ⇒ 不命中。"
},
{
  slug: "marketing/marketing-conversion-rate-calculator",
  inputs: { visitors: "1000", conversions: "50", totalCost: "5000", avgOrder: "-200" },
  expect: ["客单价不能为负数"],
  ref: "本批卡1：负客单价旧实现算出负收入/负 ROI；现拦截。留空仍视为跳过 ROI；默认 299 ⇒ 不命中。"
},
{
  slug: "marketing/marketing-conversion-rate-calculator",
  clicks: ["localStorage.setItem('conversion_history',JSON.stringify([{id:1,visitors:100,conversions:10,totalCost:0,avgOrder:5,cvr:10,time:'x'}]));loadHistory(1);var cost=String(document.getElementById('totalCost').value);var aov=String(document.getElementById('avgOrder').value);document.getElementById('__tbProbe').textContent='CONV0 '+(cost==='0'&&aov==='5'?'OK':'BAD cost='+cost+' aov='+aov);"],
  expect: ["CONV0 OK"],
  ref: "本批卡：回放保存的总花费 0 必须保留为 0，不得被 `item.totalCost || ''` 归成空串；旧实现回放后花费变空，依赖费用的 CPA/ROI 随之改变。客单价 5 作为非零值对照。"
},
{
  slug: "marketing/marketing-sales-funnel",
  inputs: { visitors: "10000", leads: "2000.5", qualified: "800", opportunities: "300", customers: "120" },
  expect: ["非负整数，不允许小数"],
  ref: "本批卡2：人数口径须为非负整数；旧实现允许小数输入、展示时再取整，口径不一致。现拦截小数并提示。默认态各级均为整数 ⇒ 不命中。"
},
{
  slug: "marketing/marketing-sales-funnel",
  inputs: { visitors: "10000", leads: "0", qualified: "0", opportunities: "0", customers: "0" },
  clicks: ["var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='SFZERO '+((h.indexOf('上一阶段人数为 0')>=0&&h.indexOf('NaN')<0&&h.indexOf('Infinity')<0)?'OK':'BAD');"],
  expect: ["SFZERO OK"],
  ref: "本批卡2：上一阶段为 0 时该级转化率未定义，须显示「—」并给原因，不得输出 0.00%/NaN/Infinity。默认态 5000/2000/800/200 逐级非零 ⇒ 探针串不出现。"
},
{
  slug: "marketing/marketing-sales-funnel",
  inputs: { visitors: "0", leads: "0", qualified: "0", opportunities: "0", customers: "0" },
  clicks: ["var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='SFALLZ '+((h.indexOf('整体转化率：—')>=0&&h.indexOf('访客为 0，不可计算')>=0&&h.indexOf('输入不能全为 0')<0&&h.indexOf('NaN')<0&&h.indexOf('Infinity')<0)?'OK':'BAD');"],
  expect: ["整体转化率：—（访客为 0，不可计算）", "SFALLZ OK"],
  ref: "全零人数是合法输入：整体与各级转化率均不可计算显示「—」，不整体拒绝、不输出 NaN/Infinity。"
},
{
  slug: "marketing/marketing-churn-rate",
  inputs: { startCustomers: "1000", endCustomers: "900", newCustomers: "100", arpu: "50" },
  clicks: ["var h=String(document.getElementById('result').innerHTML);var src=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/marketing/marketing-churn-rate.html','utf8'));var ok=h.indexOf('总人数净变动（汇总口径，不等同流失）')>=0&&h.indexOf('客户流失率（分母：期初客户数）')<0&&src.indexOf('汇总口径客户减少数（非流失率）')>=0&&src.indexOf('期初+新增−期末差额')>=0;document.getElementById('__tbProbe').textContent='CHURNNET '+(ok?'OK':'BAD');"],
  expect: ["CHURNNET OK"],
  ref: "本批卡4：只给期初/期末/新增三个汇总数时，无法区分期初客户与新增客户的流失，输出只能标「净变动（不等同流失）」，不得挂流失率/留存率/生命周期结论。填了 existingLost 的 cohort 用例另测 ⇒ 两态互斥。"
},
{
  slug: "marketing/funnel-calculator",
  clicks: ["steps[1].value='';calc();var h=String(document.getElementById('summary').innerHTML);document.getElementById('__tbProbe').textContent='FNLEMPTY '+(h.indexOf('未填写')>=0&&h.indexOf('留空不等于 0')>=0?'OK':'BAD');"],
  expect: ["FNLEMPTY OK"],
  ref: "本批卡5：清空某阶段人数不得回退为 0 参与分析；须单独拦截提示未填写，不生成转化率表。默认五步均有值 ⇒ 探针串不出现。"
},
{
  slug: "marketing/marketing-ab-test-significance",
  inputs: { visitorsA: "1000.5", conversionsA: "35", visitorsB: "1000", conversionsB: "42" },
  expect: ["非负整数"],
  ref: "本批卡1：访客数/转化数须为非负整数，小数输入须拦截提示，不得进入 z 检验。默认整数不命中。"
},
{
  slug: "marketing/marketing-ab-test-significance",
  inputs: { visitorsA: "50", conversionsA: "1", visitorsB: "50", conversionsB: "2" },
  expect: ["样本量偏小"],
  ref: "本批卡1：每组访客 <100 或转化 <5 判为小样本，结果区追加不稳定警告；另附反复查看抬高假阳性的多重比较说明。默认大样本不命中。"
},
{
  slug: "marketing/cpc-calculator",
  clicks: ["channels.forEach(function(c){c.cvr=0;});calcBudget();var h=String(document.getElementById('budgetResult').innerHTML);document.getElementById('__tbProbe').textContent='CPCZERO '+((h.indexOf('无转化')>=0&&h.indexOf('不可计算')>=0)?'OK':'BAD '+h);"],
  expect: ["CPCZERO OK"],
  ref: "本批卡2：渠道 CVR=0 时转化量为 0 属合法输入，CPA 不得显示 ¥0.00；须显示「—（无转化）」并说明 CPA 不可计算。默认有转化不命中。"
},
{
  slug: "marketing/marketing-break-even-roas",
  inputs: { price: "100", margin: "40", currentRoas: "-2" },
  clicks: ["calc()"],
  expect: ["当前 ROAS 不能为负数"],
  ref: "本批卡3：当前 ROAS 留空按不对比处理；填负值须拦截给原因并清结果，不得被 ||0 静默忽略。默认 3 不命中。"
},
{
  slug: "marketing/marketing-break-even-roas",
  inputs: { price: "100", margin: "40", targetProfit: "-5" },
  clicks: ["calc()"],
  expect: ["目标利润率不能为负数"],
  ref: "本批卡3：目标利润率填负值同样拦截；空值才视为不计算目标 ROAS。默认 10 不命中。"
},
  {
    "slug": "marketing/market-share",
    "clicks": ["comps[0].value=null;calc();"],
    "expect": ["请填写所有企业的销售额", "空白不再按 0 处理"],
    "ref": "清空一家企业数值后必须拦截，不能把缺失当 0 照常算份额；明确填 0 仍是合法输入。"
  },
{
  slug: "marketing/utm-builder",
  clicks: ["var cap='';ToolBox.downloadText=function(n,t){cap=String(t);};document.getElementById('batchBaseUrl').value='abc';exportBatch();var ok=(cap==='');document.getElementById('resultUrl').textContent='UTMBATCHBASE '+((ok)?'OK':'BAD '+cap.slice(-60));"],
  expect: ["UTMBATCHBASE OK"],
  ref: "批量导出必须校验基础 URL；非法基础链接整批禁止导出，不生成 CSV（下载入口与生成走同一校验）。"
},
{
  slug: "marketing/utm-builder",
  clicks: ["batchItems=[];document.getElementById('batchPaste').value='baidu\\tcpc\\tsummer\\tbrand\\ttext\\nwechat\\tsocial\\tspring\\t\\timg';importBatchPaste();var ok=(batchItems.length===2&&batchItems[1].source==='wechat'&&batchItems[1].campaign==='spring'&&batchItems[0].content==='text');document.getElementById('resultUrl').textContent='UTMPASTE '+((ok)?'OK':'BAD '+batchItems.length);"],
  expect: ["UTMPASTE OK"],
  ref: "批量粘贴须解析完整五字段（term/content 可空），导入后逐行生成。"
},
{
  slug: "marketing/utm-builder",
  clicks: ["document.getElementById('batchBaseUrl').value='https://shop.example/p?sig=abc';generateBatch();var w=document.getElementById('batchWarn');var ok=(w&&w.style.display!=='none'&&w.textContent.indexOf('签名')>=0);document.getElementById('resultUrl').textContent='UTMSIGN '+((ok)?'OK':'BAD '+(w?w.textContent:'none'));"],
  expect: ["UTMSIGN OK"],
  ref: "批量基础链接带签名参数时须显示重签名提醒，与单条模式一致。"
}

,
{ slug:"marketing/marketing-keyword-density", inputs:{keyword:"C++",content:"C++foo"}, expect:["0 关键词出现次数"], ref:"含符号关键词须有词边界：C++ 后紧跟字母的 C++foo 不计命中，避免把更长标识符的前缀误算。" },
{ slug:"marketing/marketing-keyword-density", inputs:{keyword:"营销工具",content:"营销工具介绍营销工具的用法。"}, clicks:["calc();var h=__tbFs.readFileSync(process.cwd()+'/tools/marketing/marketing-keyword-density.html','utf8');var ok=h.indexOf('kd-hit-jump')>=0&&h.indexOf('__kdJump(this)')>=0&&h.indexOf('setSelectionRange(start,start+len)')>=0;document.getElementById('__tbProbe').textContent='KDJUMP '+((ok)?'OK':'BAD');"], expect:["KDJUMP OK"], ref:"命中位置须可点击跳转：首处命中渲染为按钮并携带原文偏移，点击后在 textarea 选中该片段。" },
{ slug:"marketing/marketing-keyword-density", inputs:{keyword:"工具",content:"工具"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/marketing/marketing-keyword-density.html','utf8');var ok=h.indexOf('if(!opt||!opt.checked){')>=0&&h.indexOf('clearTimeout(__kdHistTimer); __kdHistTimer=null;')>=0;document.getElementById('__tbProbe').textContent='KDHCANCEL '+((ok)?'OK':'BAD');"], expect:["KDHCANCEL OK"], ref:"取消勾选本机保存后必须撤销已排队的尾随保存计时器，否则正文仍会写入历史。" },
{ slug:"marketing/marketing-keyword-density", inputs:{keyword:"Tool",content:"tool Tool toolbox"}, clicks:["__kdCase=true;calc();"], expect:["1 关键词出现次数"], ref:"区分大小写开关：开启后仅精确匹配大写 Tool，小写 tool 与 toolbox 内片段不计；默认关闭即不区分大小写。" },
{ slug:"marketing/marketing-keyword-density", inputs:{keyword:"tool",content:"toolbox tool Tool"}, clicks:["__kdWhole=false;calc();"], expect:["3 关键词出现次数"], ref:"整词开关：关闭后 toolbox 内的 tool 也算命中；整词开启时只命中独立词。判别：开启态 toolbox 不计、关闭态计。" },
{
  slug: "marketing/marketing-nps-calculator",
  clicks: ["localStorage.removeItem(STORAGE_KEY);var msgs=[];var oldToast=ToolBox.showToast;ToolBox.showToast=function(m){msgs.push(String(m));};var oldSet=localStorage.setItem;localStorage.setItem=function(){throw new Error('quota')};document.getElementById('promoters').value='10';document.getElementById('passives').value='5';document.getElementById('detractors').value='2';saveHistory();localStorage.setItem=oldSet;ToolBox.showToast=oldToast;var h=getHistory();document.getElementById('__tbProbe').textContent='NPSSTORE '+((msgs.join('|').indexOf('保存失败')>=0&&h.length===0)?'OK':'BAD '+msgs.join('|')+' n='+h.length)"],
  expect: ["NPSSTORE OK"],
  ref: "本地存储写入抛错（配额/禁用）时，保存必须提示「保存失败…历史未写入」且不得提示成功、不得留下半条历史；存储恢复后历史仍为空。"
},
{
  slug: "marketing/marketing-cpc-calculator",
  clicks: ["localStorage.removeItem(STORAGE_KEY);var msgs=[];var oldToast=ToolBox.showToast;ToolBox.showToast=function(m){msgs.push(String(m));};var oldSet=localStorage.setItem;localStorage.setItem=function(){throw new Error('quota')};document.getElementById('spend').value='100';document.getElementById('clicks').value='10';document.getElementById('impressions').value='1000';saveHistory();localStorage.setItem=oldSet;ToolBox.showToast=oldToast;var h=getHistory();document.getElementById('__tbProbe').textContent='CPCSTORE '+((msgs.join('|').indexOf('保存失败')>=0&&h.length===0)?'OK':'BAD '+msgs.join('|')+' n='+h.length)"],
  expect: ["CPCSTORE OK"],
  ref: "与 NPS 同口径：CPC 历史写入异常时提示保存失败并保持历史为空，不能先报「已保存到历史记录」。"
}
  ,{ slug:"marketing/marketing-cac-calculator", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/marketing/marketing-cac-calculator.html','utf8');var old=/CAC\s*[<＜]\s*100/.test(h)||h.indexOf('100–500')>=0||h.indexOf('通用经验')>=0;var faq=(h.match(/不能只看金额/g)||[]).length;document.getElementById('__tbProbe').textContent='CACNOFIX '+((!old&&faq>=2)?'OK':'BAD old='+old+' faq='+faq);"], expect:["CACNOFIX OK"], ref:"第401批：页面与 FAQ JSON-LD 均不得保留 CAC<100/100–500/>2000 固定档位；至少两处（可见 FAQ + JSON-LD）说明不能只看金额。" },{ slug:"marketing/utm-builder", clicks:["var rows=__utmParseTable('good,email,campaign'+String.fromCharCode(10)+String.fromCharCode(34)+'bad,email,campaign');document.getElementById('__tbProbe').textContent='UTMPART '+((rows.length===1&&rows[0].cells[0]==='good'&&!!rows.error)?'OK':'BAD '+rows.length+'|'+rows.error);"], expect:["UTMPART OK"], ref:"第427批：末行引号未闭合时保留前面已完整解析的有效行，只报告未解析尾部，不再清空全部导入。" },
{ slug:"marketing/marketing-cpa-calculator", clicks:["['avgOrderValue','grossMargin','clicks','repeatRate'].forEach(function(id){document.getElementById(id).value='';});document.getElementById('totalSpend').value='100';document.getElementById('newCustomers').value='2';saveHistory();var h=getHistory()[0];document.getElementById('__tbProbe').textContent='CPANULL '+((h&&h.avgOrder===null&&h.grossMargin===null&&h.clicks===null&&h.repeatRate===null)?'OK':'BAD '+JSON.stringify(h));"], expect:["CPANULL OK"], ref:"第427批：CPA 历史保存选填项留空写 null、明确 0 保留，回放不再把空值变成 0。" },
{ slug:"marketing/marketing-ltv-cac-ratio", inputs:{ltv:'300',cac:'100',lifeMonths:'12'}, clicks:["calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('参照区间')>=0&&t.indexOf('健康')<0&&t.indexOf('危险')<0;document.getElementById('__tbProbe').textContent='LTVBAND '+(ok?'OK':'BAD '+t.slice(0,160));"], expect:["LTVBAND OK"], ref:"第427批：LTV:CAC 只显示比值区间，不再按固定阈值输出健康/良好/偏低/危险结论。" },{ slug:"marketing/calc-1", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/marketing/calc-1.html','utf8');var ok=h.indexOf(\"out[e.id]=v==null?'':v\")>=0&&h.indexOf('for(var k in rec)')>=0;document.getElementById('__tbProbe').textContent='CALCSNAP '+(ok?'OK':'BAD');"], expect:["CALCSNAP OK"], ref:"第427批：历史快照显式保存空串，回放按记录键清空，避免空成本率被旧值 40% 覆盖。" },
{ slug:"marketing/ad-roi", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/marketing/ad-roi.html','utf8');var i=h.indexOf('function __adRoiExport');var seg=h.slice(i,i+4000);var ok=seg.indexOf('__tbInputGuard')>=0&&seg.indexOf('impressions===null')>=0;document.getElementById('__tbProbe').textContent='ADROIEXP '+(ok?'OK':'BAD');"], expect:["ADROIEXP OK"], ref:"第427批：广告 ROI 导出与主计算共用必填守卫，空 CTR 不导出；CTR=0 时展示量输出 — 而不是 0。" },
{ slug:"marketing/marketing-roi", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/marketing/marketing-roi.html','utf8');var ok=(h.match(/留空不会当作 0/g)||[]).length>=2&&h.indexOf('不可计算（点击为0）')>=0;document.getElementById('__tbProbe').textContent='MROIEMPTY '+(ok?'OK':'BAD');"], expect:["MROIEMPTY OK"], ref:"第427批：营销/广告模式必填项留空显式提示，仅明确 0 才按 0 计算并显示不可计算原因。" },
{ slug:"marketing/calc-1", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/marketing/calc-1.html','utf8');var ok=h.indexOf('rec.__tbResult=res')>=0&&h.indexOf('it.d.__tbResult!=null?it.d.__tbResult:it.d[rk]')>=0&&h.indexOf(\"k==='__tbResult'\")>=0;document.getElementById('__tbProbe').textContent='ROIHISTLANG '+(ok?'OK':'BAD');"], expect:["ROIHISTLANG OK"], ref:"复核失败：历史结果按当前语言写 结果/Result 键，中文保存后切英文结果列为空；现写稳定 __tbResult 并兼容旧记录、渲染/还原跳过该字段。" }
,{ slug:"marketing/ad-roi", inputs:{budget:"10000",cpc:"2",cpm:"30",ctr:"3",cvr:"5",aov:"100",costRate:"30",fixedCost:"500"}, clicks:["calc();document.getElementById('budget').value='';calc();var ok=document.getElementById('roiLbl').innerHTML===''&&document.getElementById('dataGrid').innerHTML===''&&document.getElementById('breakEven').innerHTML===''&&document.getElementById('tipBox').innerHTML===''&&document.getElementById('roiVal').textContent==='—';document.getElementById('__tbProbe').textContent='ADROIBLANK '+(ok?'OK':'BAD');"], expect:["ADROIBLANK OK"], ref:"清空广告预算 budget 触发必填守卫时，calc 只把错误写入 resultBox 就返回，roiVal/roiLbl 综合 ROI、dataGrid 六项指标、breakEven 与 tipBox 建议仍保留旧值；现 __adRoiClear 统一清空，cpc/cpm<=0 分支同样复用。默认态不含 ADROIBLANK 串 ⇒ 强判别。" }
,{ slug:"marketing/marketing-ctr-calculator", inputs:{impressions:"100",clicks:"10",conversions:"2",cost:"0"}, clicks:["calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('¥0.00')>=0&&t.indexOf('分母为零')<0&&t.indexOf('CPC单次点击')>=0&&t.indexOf('CPA单次转化')>=0;document.getElementById('__tbProbe').textContent='CTRZERO '+((ok)?'OK':'BAD '+t.slice(0,200));"], expect:["CTRZERO OK"], ref:"复核失败：费用 0 是合法输入，点击/转化分母均非零时 CPC、CPA 应为 ¥0.00，不得因 cost>0 条件误判未定义或隐藏成本卡。默认费用 500 ⇒ 判别。" }
,{ slug:"marketing/marketing-keyword-density", inputs:{keyword:"工具",content:"工具"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/marketing/marketing-keyword-density.html','utf8');var j=JSON.parse(__tbFs.readFileSync(process.cwd()+'/i18n/tools/marketing.json','utf8'))['marketing-keyword-density'];var ok=h.indexOf('堆砌风险')<0&&h.indexOf('描述性统计')>=0&&j['zh-CN'].intro.indexOf('堆砌')<0&&j['en-US'].intro.indexOf('descriptive only')>=0;document.getElementById('__tbProbe').textContent='KDMETA '+((ok)?'OK':'BAD');"], expect:["KDMETA OK"], ref:"复核失败：meta/og/twitter/JSON-LD 描述与 i18n intro 不得再保留「堆砌风险」表述，必须说明密度仅为描述性统计、不代表排名或处罚。" }
,{ slug:"marketing/ad-roi", inputs:{budget:"20000",cpc:"4",ctr:"2",cvr:"6",aov:"300",costRate:"40",fixedCost:"1000"}, clicks:["document.documentElement.lang='en-US';setBuy('cpc');calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='ADROICOPY '+((got.indexOf('Ad ROI: 57.9%')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["ADROICOPY OK"], ref:"英文态复制广告 ROI 须输出英文标签与综合 ROI，不复制中文标签；数值同既有 57.9% 用例。" }
,{ slug:"marketing/price-elasticity", inputs:{p1:"100",q1:"100",p2:"110",q2:"120"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PEDCOPY '+((got.indexOf('Price elasticity |PED| = ')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,160));"], expect:["PEDCOPY OK"], ref:"英文态复制价格弹性须输出英文标签，不复制中文模板。" }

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

  console.log("==== marketing calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
