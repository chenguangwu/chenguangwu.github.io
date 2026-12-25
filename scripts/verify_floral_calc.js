#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "floral/golden-ratio",
  "inputs": {
    "containerH": "24",
    "containerW": "18"
  },
  "clicks": [
    "currentStyle='cascade';calc()"
  ],
  "expect": [
    "瀑布型 · 理想花艺高度 = 花器×1.25",
    "花器 24cm",
    "30 理想 (cm)"
  ],
  "ref": "clicks 把顶层 var currentStyle 切到 cascade（STYLE_CONFIG.cascade：min 1.0 / ideal 1.25 / max 1.5）⇒ 花器 24 ⇒ 理想 30、最矮 24、最高 36（独立复算）。默认 triangle（ideal 1.5）+ 花器 15 ⇒ 22.5 cm、「三角形 · 理想花艺高度 = 花器×1.5」，三个锚点全不命中。原 expect「花器」是 renderViz 的 SVG 文本常量（默认态同样渲染）⇒ 已替换。"
},
{
  "slug": "floral/price",
  "inputs": {
    "budget": "8800",
    "basketLo": "200",
    "basketHi": "400",
    "wreathLo": "100",
    "wreathHi": "260",
    "share": "50"
  },
  "expect": [
    "花篮 18 个 / 花圈 18 个",
    "数量区间：26 ~ 58 件",
    "合计 8640.00 元",
    "余额 160.00 元"
  ],
  "ref": "独立复算：bAvg=(200+400)/2=300、wAvg=(100+260)/2=180、share=50% ⇒ mix=300×0.5+180×0.5=240；总数=⌊8800/240⌋=36，nB=round(36×0.5)=18、nW=18（锚花篮/花圈18）；合计=18×300+18×180=8640（锚金额）；数量区间 mixLo=200×0.5+100×0.5=150→⌊8800/150⌋=58、mixHi=400×0.5+260×0.5=330→⌊8800/330⌋=26（锚 26~58）。默认 budget5000/单价150-300/80-200/share60 三锚均不命中。"
},
{
  "slug": "floral/spiral-bouquet",
  "inputs": {
    "bouquetSize": "large",
    "bouquetStyle": "cascade",
    "stemLength": "60",
    "mainRatio": "75"
  },
  "clicks": [
    "calc()"
  ],
  "expect": [
    "共需 35 枝花材",
    "大型花束共35枝，瀑布型风格",
    "主花 75%"
  ],
  "ref": "large：SIZE_CONFIG.total=35；mainRatio 75 ⇒ 主花 round(35×0.75)=26、余 9 ⇒ 配花 round(9×0.6)=5、叶材 4（独立复算）；cascade：fillerRatio 0.5 ⇒ 中层 60×0.5=30、outerRatio 0.6 ⇒ 外圈 36、叶材 60×0.75=45。默认 medium(18)/round(60%)/45 ⇒「共需 18 枝花材」「中等花束共18枝，圆球型风格」「主花 60%」，三个锚点全不命中（harness 下 select 回落首个 option small/round，同样不命中）。原 expect「复制清单」是结果区按钮文本常量（每次渲染都带）⇒ 已替换。"
},
{
  // 原为 all_default 弱用例：5 个数字全等于页面默认，expect「备用」是常量文案（逃生项）。
  "slug": "floral/wedding-flowers",
  "inputs": {
    "tables": "30",
    "guests": "200",
    "price": "8",
    "bridesmaidCount": "6",
    "boutonCount": "12"
  },
  "checkIds": [
    "itemBridal",
    "itemBridesmaid",
    "itemBouton",
    "itemCorsage",
    "itemCenter",
    "itemArch",
    "itemAisle",
    "itemWelcome"
  ],
  "clicks": ["calc()"],
  "expect": [
    "桌花×30桌",
    "通道花瓣×20米",
    "1212 枝（基础 1082 + 备用 130）",
    "9696 元"
  ],
  "ref": "桌花数量 = CENTER_FLOWERS[centerStyle] × tables(=30)；通道花瓣米数 = max(5, ceil(guests/10)) = max(5,20) = 20。回退默认（tables=15 / guests=150）→ 「桌花×15桌」「通道花瓣×15米」，两串均不命中。"
},
{
  "slug": "floral/bloom-stage",
  "inputs": {},
  "clicks": ["selectStage(5)"],
  "expect": [
    "部分开始出现花粉",
    "当天使用的花艺作品",
    "此阶段观赏性已达峰值"
  ],
  "ref": "selectStage(grade,el) 的 el 仅用于加 active 样式，省略即可；grade=5 ⇒ STAGES[5] 盛花期。"
     + "锚点只取 resultDetail 独有串：默认态 bloomCards 已渲染全部六张卡片，含「等级 5：盛花期」与"
     + "「完全盛开，花瓣外翻」⇒ 这两个串在默认态即命中、零判别力，必须改锚详情页专属文案。"
     + "原 expect「花瓣展开约1/2至2/3」正是卡片里 grade 3 的 desc。",
},
{
  "slug": "floral/wedding-flowers",
  "inputs": {"tables":"0","guests":"100","price":"5","bridesmaidCount":"4","boutonCount":"8"},
  "checkIds": ["itemCenter"],
  "clicks": ["calc()"],
  "expect": ["勾选桌花时桌数须 ≥1"],
  "ref": "勾选桌花但 tables=0 ⇒ 必须拒绝，不能静默按 0 桌出结果。"
},
{
  "slug": "floral/price",
  "inputs": {"budget":"8800","basketLo":"400","basketHi":"300","wreathLo":"100","wreathHi":"260","share":"50"},
  "clicks": ["calc()"],
  "expect": ["花篮单价上限不能低于下限"],
  "ref": "上限 300 < 下限 400 ⇒ 直接提示，不再静默计算。"
},
{
  "slug": "floral/golden-ratio",
  "inputs": {"containerH":"15","containerW":"0"},
  "clicks": ["calc()"],
  "expect": ["请输入大于 0 的花器高度与直径"],
  "ref": "直径 0 不得进入 SVG，也不能回退为高度。"
},
{
  "slug": "floral/preservative",
  "inputs": {
    "water": "750"
  },
  "clicks": ["calc()"],
  "expect": [
    "15 g",
    "约包数（每包 10 g）"
  ],
  "ref": "500ml 标准包 10g ⇒ 1包；750ml ⇒ 750×10/500=15g、1.5包（独立复算）。默认 500ml ⇒ 10g、1包，两锚均不命中。"
},
{
  "slug": "floral/preservative",
  "inputs": {"water":"750"},
  "clicks": ["document.getElementById('presType').value='custom';toggleCustom();calc()"],
  "expect": ["15 g","每包 10 g"],
  "ref": "自定义 10g/500ml、每包10g，750ml ⇒ 15g、1.5包；验证按包装标签自定义路径。"

},
{
  "slug": "floral/spiral-bouquet",
  "inputs": {"stemLength": "", "mainRatio": "60"},
  "clicks": ["calc();document.getElementById('__tbProbe').textContent='SPINV '+((lastBouquet===null)?'OK':'BAD');"],
  "expect": ["SPINV OK"],
  "ref": "① 清空主花材长度必须置空 lastBouquet；复制/导出不得沿用旧花束清单。修复前 fail 分支虽清结果但导出仍读历史表，空态可冒充当前清单。"
},
{
  "slug": "floral/spiral-bouquet",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/floral/spiral-bouquet.html','utf8');var exp=h.indexOf('function __spiral_bouquetExport()');var ok=h.indexOf('exportCsv',exp)>=0&&h.indexOf('lastBouquet',exp)>=0&&h.indexOf('#spiral_bouquetTable',exp)<0;document.getElementById('__tbProbe').textContent='SPEXP '+(ok?'OK':'BAD');"],
  "expect": ["SPEXP OK"],
  "ref": "① 明细 CSV 必须从当前 lastBouquet 结果生成（主花/配花/叶材/长度/绑扎点同一口径），不再导出最多 10 条、1 秒节流的历史表。"
},
{
  "slug": "floral/bloom-stage",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/floral/bloom-stage.html','utf8');var ok=h.indexOf('__tbm_bloom_history')>=0&&h.indexOf('tcm-history.csv')<0&&h.indexOf('辨证记录历史')<0&&h.indexOf('Bloom Stage View History')>=0&&h.indexOf('__BS_OLD_KEY')>=0;document.getElementById('__tbProbe').textContent='BSHIST '+(ok?'OK':'BAD');"],
  "expect": ["BSHIST OK"],
  "ref": "⑦ 历史由误称的「辨证记录/tcm-history」改为开放阶段查看记录，带阶段名与时间；旧 localStorage 键安全迁移，不丢用户历史。"
},
{
  "slug": "floral/bloom-stage",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/floral/bloom-stage.html','utf8');var ok=h.indexOf('detailEn')>=0&&h.indexOf('USES_EN')>=0&&h.indexOf('非温度测算')>=0&&h.indexOf('瓶插寿命参考')>=0;document.getElementById('__tbProbe').textContent='BSEXP '+(ok?'OK':'BAD');"],
  "expect": ["BSEXP OK"],
  "ref": "②⑧ 导出 CSV 按当前语言取阶段名/说明/用途；参考表口径正名为按阶段定性提示，不再声称按温度估算瓶插寿命。"
},
{
  "slug": "floral/price",
  "inputs": {"budget": "", "basketLo": "150", "basketHi": "300", "wreathLo": "80", "wreathHi": "200", "share": "60"},
  "clicks": ["calc()"],
  "expect": ["请填写预算、单价区间与花篮占比"],
  "ref": "⑤ 预算留空必须走空态守卫，不出 0 元结论；提示与当前语言一致（中文态锚点）。"
},
{
  "slug": "floral/price",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/floral/price.html','utf8');var ok=h.indexOf('Basket/Wreath Budget Estimate')>=0&&h.indexOf('Basket avg (CNY each)')>=0&&h.indexOf('Please enter the budget')>=0;document.getElementById('__tbProbe').textContent='PRIEN '+(ok?'OK':'BAD');"],
  "expect": ["PRIEN OK"],
  "ref": "③⑤ 复制报告与动态结果/校验提示均按当前语言生成，含人民币单位 CNY 与成本项名；英文态不再残留中文。"
},
{
  "slug": "floral/golden-ratio",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/floral/golden-ratio.html','utf8');var ok=h.indexOf('role=\"radiogroup\"')>=0&&h.indexOf('role=\"radio\"')>=0&&h.indexOf('aria-checked')>=0&&h.indexOf('data-style=')>=0&&h.indexOf('aria-pressed')>=0&&h.indexOf('ArrowRight')>=0&&h.indexOf('__grSyncA11y')>=0;document.getElementById('__tbProbe').textContent='GRA11Y '+(ok?'OK':'BAD');"],
  "expect": ["GRA11Y OK"],
  "ref": "⑥ 造型选择补单选组语义：radiogroup + radio + aria-checked/aria-pressed 同步选中态，roving tabindex，键盘方向键/Home/End 可切换；视觉 active 与语义一致。运行时 a11y 由真机 Puppeteer 用例覆盖。"
},
{
  "slug": "floral/golden-ratio",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/floral/golden-ratio.html','utf8');var ok=h.indexOf('padR=100')>=0&&h.indexOf('Vessel ')>=0&&h.indexOf('Floral ')>=0&&h.indexOf('Ideal floral height = vase ×')>=0;document.getElementById('__tbProbe').textContent='GRVIZ '+(ok?'OK':'BAD');"],
  "expect": ["GRVIZ OK"],
  "ref": "④⑨ SVG 按左右留白预留标注宽度，极端比例也不裁切；英文态结果标签与 SVG text（Vessel/Floral、单位 cm）全部英文化。"
}
,{ slug:"floral/preservative", inputs:{water:"750"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PRESCOPY '+((got.indexOf('Preservative solution ratio:')>=0&&got.indexOf('Water: 750 ml')>=0&&got.indexOf('Approx. packets:')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,200));"], expect:["PRESCOPY OK"], ref:"英文态复制保鲜液配比须输出英文标题/类型/水量/用量/提示，不残留中文；商业配方优先使用 nameEn/descEn。" }

,{ slug:"floral/wedding-flowers", inputs:{tables:"30",guests:"200",price:"8",bridesmaidCount:"6",boutonCount:"12"}, checkIds:["itemBridal","itemBridesmaid","itemBouton","itemCorsage","itemCenter","itemArch","itemAisle","itemWelcome"], clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='WEDCOPY '+((got.indexOf('Wedding flower list')>=0&&got.indexOf('Bridal bouquet: 25 stems')>=0&&got.indexOf('Purchase total:')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,200));"], expect:["WEDCOPY OK"], ref:"英文态复制婚礼花材清单须输出英文标题/花材名/合计/费用标签，不残留中文名称；勾选全部花材用例。" }];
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

  console.log("==== floral calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
