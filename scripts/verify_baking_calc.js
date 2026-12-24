#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  // FT-N10：百分比输入不再整表重绘。flour=600、目标 900，水从 65 改为连续键入 12：
  // 断言派生汇总（总百分比 115.5%、面团总重 693g）与「tbody 未被重建」标记。
  "slug": "baking/baker-percentage",
  "inputs": {
    "flourWeight": "600",
    "targetTotal": "900"
  },
  "clicks": [
    "var body=document.getElementById('ingBody');var before=body.innerHTML;document.getElementById('pct-1').value='1';updatePct(1,'1');document.getElementById('pct-1').value='12';updatePct(1,'12');document.getElementById('localUpdateCheck').textContent=(body.innerHTML===before?'LOCAL_UPDATE_OK':'REBUILT');"
  ],
  "expect": [
    "LOCAL_UPDATE_OK",
    "115.5%",
    "693 g"
  ],
  "ref": "独立复算：flour=600、水 12%、盐 2%、酵母 1.5% ⇒ 重量 600/72/12/9g、总百分比 115.5%、面团总重 693g（默认 500/65 为 168.5% / 842.5g，不命中）。连续输入用同一 input 两次调用 updatePct，若仍整表重建则 tbody innerHTML 改变 ⇒ 标记为 REBUILT 而失配。"
},
{
  // 改非默认面粉/目标重量，断言由两者派生的缩放比例与新面粉重量（独立 Python 复算）。
  "slug": "baking/baker-percentage",
  "inputs": {
    "flourWeight": "600",
    "targetTotal": "1000"
  },
  "expect": [
    "缩放比例： ×0.989",
    "新面粉重量： 593.5 g"
  ],
  "ref": "配料表百分比和 totalPct=100+65+2+1.5=168.5；newFlour = 1000/168.5×100 = 593.4718 → fmtNum 取 1 位小数 = 593.5；ratio = 593.4718/600 = 0.98912 → fmtNum 取 3 位小数 = 0.989。回退默认（500/800）→ ×0.95 / 474.8 g，两串均不命中。"
},
{
  "slug": "baking/convert-28",
  "inputs": {
    "flour": "750",
    "pct": "72"
  },
  "expect": [
    "540.0 g",
    "1 : 1.389",
    "1290.00 g"
  ],
  "ref": "非默认输入（默认 500/60）：配料重 = 750 × 72 ÷ 100 = 540 ⇒ 主行「540.0 g」；主料与配料合计 = 750 + 540 = 1290 ⇒ 换算链「1290.00 g」；粉水比例 = 100 ÷ 72 = 1.389 ⇒「1 : 1.389」。默认态为 300.0 g / 800.00 g / 1 : 1.667。"
},
{
  "slug": "baking/convert-temp",
  "inputs": {
    "val": "200",
    "from": "1",
    "to": "2",
    "comp": "17"
  },
  "expect": [
    "392.0 ℉",
    "风炉等效 375.0 ℃"
  ],
  "ref": "200℃→℉: 200×9/5+32=392.0；风炉等效=392−17=375.0℃（风炉比平炉低17℃经验值）。默认 val=180 from=1 to=2 comp=17 → 356.0℉/339.0℃ 不命中"
},
{
  "slug": "baking/dough-hydration",
  "inputs": {
    "flour": "800",
    "water": "400"
  },
  "expect": [
    "极低含水量",
    "紧实干硬，难以揉制 · 适合贝果、椒盐脆饼"
  ],
  "ref": "非默认输入（默认 500/350 ⇒ 70%）：含水量 = 400 ÷ 800 × 100 = 50%（hydVal 显示 50%，但页面静态参考表已含「50%」故不锚）；50 < 56 落 getHydInfo 首分支 ⇒ grade「极低含水量」、desc「紧实干硬，难以揉制 · 适合贝果、椒盐脆饼」（默认 70% 落 <73 的「较高含水量」分支）。"
},
{
  "slug": "baking/fermentation-time",
  "inputs": {
    "baseTime": "40",
    "actualTemp": "17",
    "actualHumidity": "75",
    "fermType": "cold"
  },
  "expect": [
    "100 分钟",
    "修正系数 ×0.4",
    "约 1.7 小时（基准 40 分钟）"
  ],
  "ref": "非默认输入（默认 60/24/70/yeast）：fermType=cold ⇒ q10 = 2.5；tempFactor = 2.5^((17−27)/10) = 2.5^(−1) = 0.4；humFactor = 1 + (75−75)×0.008 = 1；totalFactor = 0.4 ⇒ 实际时长 = 40 ÷ 0.4 = 100 分钟；小时 = 100/60 = 1.667 ⇒ 显示「约 1.7 小时（基准 40 分钟）」；系数徽标「修正系数 ×0.4」。默认态为 76.9 分钟 / ×0.8。"
},
{
  "slug": "baking/fermentation-time",
  "inputs": {
    "baseTime": "60",
    "actualTemp": "0",
    "actualHumidity": "75",
    "fermType": "yeast"
  },
  "expect": [
    "389.9",
    "修正系数 ×0.1539"
  ],
  "ref": "0℃ 是合法冷藏温度：2^((0−27)/10)=2^(−2.7)=0.1539、60÷0.1539=389.9 分钟。修复前 `!temp` 把 0 当空值直接拒绝。"
},
{
  "slug": "baking/fermentation-time",
  "inputs": {
    "baseTime": "60",
    "actualTemp": "55",
    "actualHumidity": "75",
    "fermType": "yeast"
  },
  "expect": [
    "超过 35℃ 已超出模型适用范围"
  ],
  "ref": "≥55℃ 参考表明确「酵母死亡」，修复前仍按公式算出约 8.4 分钟；现停止给值并提示降温。"
},
{
  "slug": "baking/fermentation-time",
  "inputs": {
    "yeastAmount": "30",
    "yeastType": "active"
  },
  "expect": [
    "鲜酵母 90.00 g",
    "即发酵母 22.50 g"
  ],
  "ref": "2026-10-27 新增「🍞 酵母鲜干换算」模块：注入 yeastAmount=30、yeastType=active（活性干酵母）→ fresh = 30×3 = 90.00 g、instant = 30×0.75 = 22.50 g。默认态 yeastAmount=15、yeastType=fresh ⇒ 鲜酵母 15.00 g、即发酵母 3.75 g，两条锚均不命中 ⇒ 强判别、零逃生。换算比 鲜:活性干:即发 ≈ 3:1:0.75 为经验值，页面已注明品牌活性差异以包装标注为准。"
},
{
  "slug": "baking/mold-volume",
  "clicks": [
    "document.getElementById('fromD').value='15';document.getElementById('fromH').value='4';document.getElementById('toD').value='20';document.getElementById('toH').value='10';calc()"
  ],
  "expect": [
    "× 4.44",
    "707 原模具容积 (ml)",
    "3142 目标模具容积 (ml)",
    "2042 建议填充量 (ml)"
  ],
  "ref": "**坏用例重写**（原 inputs 键是生成器模板串残留 `\"'+side+'D\"`、expect 只有静态标签词「高度」，页面无此 id ⇒ 判别器与 selfcheck 双双漏判）。该页静态无任何 input，控件由 `renderInputs(side)` 运行期拼 innerHTML 生成、`calcVolume(side)` 再按 id 读取 ⇒ 只能用 clicks 在同一次求值内赋值。两模具均为默认 round 形状：from D=15、H=4 ⇒ 容积 = π×(15/2)²×4 = 706.86 ml ⇒ fmtNum 取整「707」；to D=20、H=10 ⇒ π×10²×10 = 3141.59 ml ⇒「3142」；缩放比 = 3141.59 ÷ 706.86 = 4.4445 ⇒ 显示「× 4.44」；建议填充量 = 3141.59 × 0.65 = 2042.03 ⇒「2042」（ratio > 1.1 落「目标模具更大」分支）。未注入时 harness 读不到运行期生成的 D ⇒ 体积 0 ⇒ 渲染「请输入有效的模具尺寸」，四串均不含。"
},
{
  // FT-N12 放大分支：ratio 1.494 ⇒ 文案必须是「调整至 149%（即增加 49%）」，
  // 而非旧实现误写的「需增加 149%」。
  "slug": "baking/mold-volume",
  "clicks": [
    "applyMoldPreset('toast')"
  ],
  "expect": [
    "调整至原配方的 149%",
    "增加 49%"
  ],
  "ref": "独立复算：吐司盒 22×12×7=1848 ml，6寸圆模 π×7.5²×7=1236.98 ml ⇒ ratio=1848/1236.98=1.49399 ⇒ fmtNum「1.49」，ratio×100=149.4→「149」，增加=(ratio−1)×100=49.4→「49」。默认态 6寸→8寸 ratio=1.78 输出 178%/78%，两串均不命中。"
},
{
  // FT-N12 缩小分支口径：ratio 0.884 ⇒「调整至 88%」，与放大分支统一为「调整至」。
  "slug": "baking/mold-volume",
  "clicks": [
    "applyMoldPreset('round2square')"
  ],
  "expect": [
    "调整至原配方的 88%"
  ],
  "ref": "独立复算：圆模 D18×H6 ⇒ π×9²×6=1526.81 ml；方模 15×15×6=1350 ml ⇒ ratio=1350/1526.81=0.88420 ⇒ ratio×100=88.42→「88」（ratio<0.9 落「目标模具更小」分支）。默认态 ratio=1.78 输出 178%，不命中。"
},
{
  // 原 expect「请输入有效温度」由零参兜底调用 convertTemp() 触发（两个温度框皆空）→ 与注入无关的逃生项。
  // 改断言双向换算结果 + 按摄氏值分档的标签；回退默认（tempC=180、tempF 空）会落到错误分支，故必失配。
  "slug": "baking/oven-temp",
  "inputs": {
    "tempC": "160",
    "tempF": "320"
  },
  "expect": [
    "160°C = 320°F",
    "中低温 - 蛋糕、饼干"
  ],
  "ref": "160°C → f = 160×9/5+32 = 320°F；getTempLabel(160)：140 ≤ c < 170 → 「中低温 - 蛋糕、饼干」。回退默认 tempC=180 → 「180°C = 356°F」+「中温 - 面包、披萨（常用）」，且 tempF 变空后落到「请输入有效温度」分支，两串均不命中。"
},
{
  "slug": "baking/recipe-scaler",
  "inputs": {
    "factor": "4.5",
    "rows": "面粉=200g\\n糖=100g\\n鸡蛋=2个\\n牛奶=150ml\\n黄油=50g"
  },
  "expect": [
    "900g"
  ],
  "ref": "auto-restore"
},
{
  // 5 行配料真实换行 + 非默认倍数：任一行解析失败即缺后续锚点。
  "slug": "baking/recipe-scaler",
  "inputs": {
    "factor": "2.5",
    "rows": "面粉=240g\n糖=90g\n鸡蛋=3个\n牛奶=180ml\n黄油=60g"
  },
  "expect": [
    "225g",
    "7.5个",
    "450ml"
  ],
  "ref": "5 行配料 ×2.5：面粉 240→600g、糖 90→225g、鸡蛋 3→7.5个、牛奶 180→450ml、黄油 60→150g。锚点取后 3 行（默认/单行解析均不产生），避免首行 600g 在「只解析 1 行」缺陷态下仍命中；**不再锚「150g」** —— 默认样例 ×1.5 的糖 100g 同样得 150g，注入失败时仍 PASS（逃生）。"
},
{
  // 兼容用户粘贴的字面量 \\n：解析前应归一为真实换行。
  "slug": "baking/recipe-scaler",
  "inputs": {
    "factor": "2",
    "rows": "面粉=240g\\n糖=90g\\n鸡蛋=3个\\n牛奶=180ml\\n黄油=60g"
  },
  "expect": [
    "180g",
    "6个",
    "360ml",
    "120g"
  ],
  "ref": "字面量 \\n 分隔的 5 行 ×2：面粉 240→480g、糖 90→180g、鸡蛋 3→6个、牛奶 180→360ml、黄油 60→120g。后 4 行锚点区分「字面 \\n 未归一 ⇒ 整段只解析首行」的缺陷态。"
}
,
{
  "slug": "baking/recipe-scaler",
  "inputs": {"factor": ""},
  "clicks": ["calcTool()"],
  "expect": ["请填写缩放倍数后再计算。"],
  "ref": "空倍数：先判存在性（trim 后为空），不再走 +''||0，直接提示、不渲染「×0」配方；默认 1.5 ⇒ 正常配方，不命中。"
},
{
  "slug": "baking/recipe-scaler",
  "inputs": {"factor": "2", "rows": ""},
  "clicks": ["calcTool()"],
  "expect": ["请填写原料清单"],
  "ref": "空原料清单：倍数有效但 rows 为空 ⇒ 提示先填清单，不输出空配方；默认 rows 含 4 行 ⇒ 正常配方，不命中。"
},
{
  "slug": "baking/fermentation-time",
  "inputs": {
    "baseTime": "60",
    "actualTemp": "50",
    "actualHumidity": "75",
    "fermType": "yeast"
  },
  "expect": [
    "超过 35℃ 已超出模型适用范围"
  ],
  "ref": "50℃：参考表 40℃ 已「过热，酵母开始失活」、55℃+「酵母死亡」，旧代码在 41–54.9℃ 仍按 Q10 给出约 12 分钟的确定值；现 >40℃ 一律不给时间并说明模型不再适用。默认 24℃ 正常出值，不命中。"
},
{ slug:"baking/convert-temp", inputs:{val:"-300",comp:"17",from:"1",to:"1"}, expect:["低于绝对零度"], ref:"第十四批：摄氏换算后低于 −273.15℃ 必须阻断，不得输出负绝对温度。" },
{ slug:"baking/convert-temp", inputs:{val:"180",comp:"",from:"1",to:"1"}, expect:["请填写：风炉补偿","缺失项不按 0 计算"], ref:"第十四批：补偿清空不得按 0 计算，须区分缺失与合法零。" },
{ slug:"baking/convert-temp", inputs:{val:"180",comp:"17",from:"1",to:"2"}, expect:["356.0 ℉","风炉等效 163.0 ℃ / 325.4 ℉"], ref:"第十四批：目标华氏时风炉补偿按摄氏温差扣除，不能从 356℉ 直接减 17 并标℃。" },
{ slug:"baking/oven-temp", inputs:{tempF:"350"}, clicks:["convertTemp('F');document.getElementById('fanMode').checked=true;convertTemp(lastSource);document.getElementById('__tbProbe').textContent='OF '+document.getElementById('tempF').value;"], expect:["OF 350"], ref:"第十四批：切换热风模式不得用四舍五入后的摄氏值改写用户输入的华氏温度。" },
{ slug:"baking/oven-temp", inputs:{tempF:"350"}, clicks:["convertTemp('F');var f=document.getElementById('tempF');f.value='-500';convertTemp('F');document.getElementById('fanMode').checked=true;convertTemp(lastSource);document.getElementById('__tbProbe').textContent='OF2 '+f.value;"], expect:["OF2 -500"], ref:"第501批：最近编辑方向为华氏且当前值低于绝对零度时，切换热风模式仍须保留华氏输入框原值，不能被旧摄氏来源清掉；结果区同时提示范围错误。" },
// 第十七批：−260℃ 合法主换算，但热风补偿 −280℃ 低于绝对零度，须抑制无效补偿并提示，不得给出 −280℃/−472℉ 建议。
{ slug:"baking/oven-temp", inputs:{tempC:"-260"}, clicks:["document.getElementById('fanMode').checked=true;convertTemp('C');var h=document.getElementById('fanResult').innerHTML;document.getElementById('__tbProbe').textContent='OFAN '+(h.indexOf('低于绝对零度')>=0&&h.indexOf('-280')<0&&h.indexOf('472')<0?'OK':'BAD '+h);"], expect:["OFAN OK"], ref:"独立复算：fanTemp=-260-20=-280℃ < -273.15；旧实现无条件减 20 并显示 −280℃/−472℉。主温度换算仍保留，仅阻断补偿建议。" },
// 第十七批：摄氏 1e308 派生华氏溢出（Infinity），须进入无效分支并明确提示，不得再进温度分类/热风建议。
{ slug:"baking/oven-temp", inputs:{tempC:"1e308"}, clicks:["convertTemp('C');var m=document.getElementById('tempMain').textContent,s=document.getElementById('tempSub').textContent;document.getElementById('__tbProbe').textContent='OOF '+(m==='--'&&s.indexOf('超出可计算范围')>=0?'OK':'BAD '+m+'|'+s);"], expect:["OOF OK"], ref:"独立复算：f=1e308×9/5+32=Infinity；旧实现只查输入有限，溢出后仍进分类与热风建议。" },
// 第十七批：历史快照保存输入来源与原始字符串，恢复时按来源温标换算（harness 无 TBKit 历史桩，用源码锚点）。
{ slug:"baking/oven-temp", clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/baking/oven-temp.html','utf8');var ok=src.indexOf('snap.__source=lastSource')>=0&&src.indexOf('snap.__raw=')>=0&&src.indexOf('convertTemp(src)')>=0&&src.indexOf('rec.__raw')>=0;document.getElementById('__tbProbe').textContent='ORESTORE '+(ok?'OK':'BAD');"], expect:["ORESTORE OK"], ref:"修复前恢复无参 convertTemp() 默认摄氏来源，把舍入后的摄氏值当新输入重算，华氏 101℉ 被改成 100℉；修复后记录 __source/__raw，恢复按来源回灌原始串再换算。" },
{ slug:"baking/fermentation-time", inputs:{baseTime:"60",actualTemp:"24",actualHumidity:"120",fermType:"yeast"}, expect:["相对湿度须为 0–100%"], ref:"第十四批：湿度越界不得参与修正并给具体时间。" },
{ slug:"baking/fermentation-time", inputs:{baseTime:"60",actualTemp:"36",actualHumidity:"70",fermType:"yeast"}, expect:["超过 35℃ 已超出模型适用范围"], ref:"第十四批：高温边界统一为 35℃，超出不再给定量时间，避免与高温酵母活性下降提示矛盾。" },
// 第十七批：酵母换算微量不得显示为 0.00 g：鲜酵母 0.001g ⇒ 活性干 0.00033g、即发 0.00025g，保留有效数字。
{ slug:"baking/fermentation-time", inputs:{yeastAmount:"0.001",yeastType:"fresh"}, expect:["0.00033 g","0.00025 g"], ref:"独立复算：active=0.001/3≈0.000333、instant=0.001×0.25=0.00025；旧固定两位小数三项均显 0.00 g。默认 15g fresh ⇒ 15.00/5.00/3.75，不命中。" },
// 第十七批：导出与辅助视图共用主计算校验：36℃/湿度 101% 属无效态，禁止生成估计 CSV；扫描曲线裁剪到模型区间 ≤35℃（harness 无 TBKit 桩，源码锚点）。
{ slug:"baking/fermentation-time", clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/baking/fermentation-time.html','utf8');var ok=src.indexOf('function __fermValid(')>=0&&src.indexOf('if(!__fermValid(d)){ToolBox.showToast')>=0&&src.indexOf('for(var t=10;t<=35;t+=2)')>=0&&src.indexOf('temp>40')<0;document.getElementById('__tbProbe').textContent='FEV '+(ok?'OK':'BAD');"], expect:["FEV OK"], ref:"修复前 __fermExport 独立校验 0–40℃ 且不查湿度；__fermRenderExtras 上限 40℃、曲线延伸到 40℃。修复后导出先过 __fermValid，辅助视图同口径，扫描上限 35℃。" },
{ slug:"baking/recipe-scaler", inputs:{factor:"0.1",rows:"酵母=0.01g"}, expect:["0.001g"], ref:"第十四批：0.01g × 0.1 不得舍入为 0g。" },
{ slug:"baking/recipe-scaler", inputs:{factor:"1",rows:"Infinity flour=100g"}, expect:["Infinity flour"], ref:"第十四批：配料名称中的 Infinity 是合法文本，不得被数值守卫替换为破折号。" },
{ slug:"baking/recipe-scaler", inputs:{factor:"1",rows:"面粉=1.2.3g"}, expect:["无法解析"], ref:"第十四批：多小数点数字必须判格式错误，不得 parseFloat 截取 1.2。" },
{ slug:"baking/recipe-scaler", inputs:{factor:"1",rows:"面粉=100<img src=x onerror=alert(1)>"}, expect:["&lt;img"], ref:"第十四批：单位必须转义后按文本输出，不能注入结果 HTML。" },
{ slug:"baking/recipe-scaler", inputs:{factor:"2",rows:"盐=1/2茶匙"}, expect:["1茶匙"], ref:"普通分数 1/2 茶匙 ×2：0.5×2=1 ⇒ 1茶匙；旧正则把数量识别为 1、单位为 /2茶匙，输出 2/2茶匙。" },
{ slug:"baking/recipe-scaler", inputs:{factor:"2",rows:"面粉=1 1/2杯"}, expect:["3杯"], ref:"带分数 1 1/2=1.5 ×2=3 ⇒ 3杯；混合分数须整体参与乘法。" },
{ slug:"baking/recipe-scaler", inputs:{factor:"2",rows:"盐=1/2/3茶匙"}, expect:["分数格式错误"], ref:"1/2/3 多余分数线：旧版把 1/2 当数量、/3茶匙 当单位继续输出；现识别单位以 / 开头即按格式错误报行号拒绝。" },
// 第十七批：阈值附近自适应精度，0.01×1.5=0.015 g（旧 toFixed(2) 显示 0.01 g，相对误差约 -33%）。
{ slug:"baking/recipe-scaler", inputs:{factor:"1.5",rows:"盐=0.01g"}, expect:["0.015g"], ref:"独立复算：0.01×1.5=0.015；旧 fmtQty 在 ≥0.01 段 toFixed(2) ⇒ 0.01 g。默认 200g×1.5=300g 不命中。" },
// 第十七批：0.01×1.6=0.016 g（旧 toFixed(2) 显示 0.02 g，相对误差约 +25%）。
{ slug:"baking/recipe-scaler", inputs:{factor:"1.6",rows:"盐=0.01g"}, expect:["0.016g"], ref:"独立复算：0.01×1.6=0.016；阈值两侧精度不突变。" },
// 第十七批：数量范围双端分别缩放，鸡蛋=1-2个 ×2 ⇒ 2-4个（旧解析只缩放首端 ⇒ 2-2个）。
{ slug:"baking/recipe-scaler", inputs:{factor:"2",rows:"鸡蛋=1-2个"}, expect:["2-4个"], ref:"独立复算：低端 1×2=2、高端 2×2=4；旧正则只取首个数量，-2个 原样保留 ⇒ 2-2个，不命中。" },
// 第十七批：导出取当前有效明细快照（#recipe_scalerExportTable / __rsCurrent），不再读截断后的历史表 #recipe_scalerTable。
{ slug:"baking/recipe-scaler", clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/baking/recipe-scaler.html','utf8');var ok=src.indexOf('__rsCurrent')>=0&&src.indexOf(\"#recipe_scalerExportTable\")>=0&&src.indexOf('exportTable(\\'#recipe_scalerExportTable\\'')>=0&&src.indexOf('exportTable(\\'#recipe_scalerTable')<0;document.getElementById('__tbProbe').textContent='RSE '+(ok?'OK':'BAD');"], expect:["RSE OK"], ref:"harness 正常路径 TBKit 未注入、导出桩 no-op，故用源码锚点：修复前 __recipe_scalerExport 读历史表 #recipe_scalerTable（结果文本 slice(0,2000) 截断、原料未按行）；修复后明细来自 __rsCurrent 当前快照并导出隐藏明细表。" },
{ slug:"baking/baker-percentage", inputs:{flourWeight:"500"}, clicks:["ingredients.push({name:'微量',pct:0.00008,locked:false});renderTable();document.getElementById('__tbProbe').textContent='BS '+document.getElementById('w-4').textContent;"], expect:["BS 0.0004 g"], ref:"第十四批：微量配料不得因三位小数显示为 0。" },
{ slug:"baking/baker-percentage", inputs:{flourWeight:"500"}, clicks:["ingredients.push({name:'Infinity flour',pct:1,locked:false});renderTable();document.getElementById('__tbProbe').textContent='BN '+(document.getElementById('ingBody').innerHTML.indexOf('Infinity flour')>=0?'OK':'BAD');"], expect:["BN OK"], ref:"第十四批：配料名含 Infinity 不得触发整表无效守卫。" },
{ slug:"baking/convert-28", inputs:{}, clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/baking/convert-28.html','utf8');var t=src.indexOf('一次计算一种配料')>=0&&src.indexOf('支持复制和下载结果')<0;document.getElementById('__tbProbe').textContent='C28 '+(t?'OK':'BAD');"], expect:["C28 OK"], ref:"第十四批：描述须与实际单配料控件一致，删除复制承诺并引导多配料表。" },
{ slug:"baking/dough-hydration", inputs:{}, clicks:["document.getElementById('flour').value='500';document.getElementById('water').value='0';calc();document.getElementById('__tbProbe').textContent='DZ '+document.getElementById('hydVal').textContent+' '+document.getElementById('hydGrade').textContent;"], expect:["DZ 0% 极低含水量"], ref:"第十五批：水 0g 是合法 0% 含水量，不得按空值拒绝。" },
{ slug:"baking/dough-hydration", inputs:{}, clicks:["document.getElementById('flour').value='';document.getElementById('water').value='350';calc();copyResult();document.getElementById('__tbProbe').textContent='DC '+document.getElementById('hydDesc').textContent;"], expect:["DC 缺少：主面团面粉","当前没有有效结果可复制"], ref:"第十五批：面粉清空时复制不得按 0 计算或复制旧值。" },
{ slug:"baking/dough-hydration", inputs:{}, clicks:["document.getElementById('flour').value='';document.getElementById('water').value='350';calc();__doughExport();document.getElementById('__tbProbe').textContent='DE '+document.getElementById('hydDesc').textContent;"], expect:["DE 缺少：主面团面粉","当前没有有效结果可导出"], ref:"第十五批：无效输入不得导出空值/旧值 CSV。" },
{ slug:"baking/mold-volume", inputs:{}, clicks:["document.getElementById('fromD').value='';calc();document.getElementById('__tbProbe').textContent='MI '+document.getElementById('fromVol').textContent+' '+document.getElementById('scaleResult').innerHTML;"], expect:["MI --","请输入大于 0 的模具尺寸"], ref:"第十五批：原模具尺寸清空后不得保留旧图表，须清空结果。" },
{ slug:"baking/mold-volume", inputs:{}, clicks:["applyMoldPreset('round2square');document.getElementById('__tbProbe').textContent='MF '+document.getElementById('scaleResult').innerHTML;"], expect:["按相同填充比例的容积比估算，不等同相同填充深度"], ref:"第十五批：65% 填充量须标为假设，接近容积也不得绝对判定不调整。" },
// 第十七批：极小比例不得显示为 0：φ50×5 与 φ2×5，容积比=(2/50)²=0.0016 ⇒ ×0.0016、0.16%（旧 toFixed(2)/整数百分比 ⇒ ×0.00、0%）。
{ slug:"baking/mold-volume", inputs:{}, clicks:["document.getElementById('fromD').value='50';document.getElementById('fromH').value='5';document.getElementById('toD').value='2';document.getElementById('toH').value='5';calc();document.getElementById('__tbProbe').textContent='MVSMALL '+document.getElementById('scaleResult').innerHTML;"], expect:["× 0.0016","0.16%"], ref:"独立复算：(π×1²×5)/(π×25²×5)=1/625=0.0016，百分比 0.16%；旧固定两位小数 ⇒ ×0.00、0%，误导为无需面糊。" },
// 第十七批：深度模式比例接近 1 时结论须为「面糊量比例接近」，不得按整模容积接近下结论（两模整模容积相差一倍）。
{ slug:"baking/mold-volume", inputs:{}, clicks:["document.getElementById('fromD').value='10';document.getElementById('fromH').value='5';document.getElementById('toD').value='10';document.getElementById('toH').value='10';document.getElementById('fromDepth').value='2';document.getElementById('toDepth').value='2';calc();var h=document.getElementById('scaleResult').innerHTML;document.getElementById('__tbProbe').textContent='MVDC '+(h.indexOf('面糊量比例接近 1')>=0&&h.indexOf('两个模具容积接近')<0?'OK':'BAD '+h);"], expect:["MVDC OK"], ref:"两圆模同径、高 5/10cm，深度均 2cm ⇒ 面糊量比=1，但整模容积 393/785ml 差一倍；旧 close 分支直接称容积接近。" },
// 第十七批：形状按钮须有 aria-pressed 语义状态与可访问分组名，切换后同步视觉与语义（harness 桩不渲染 querySelectorAll 子节点，用源码锚点）。
{ slug:"baking/mold-volume", clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/baking/mold-volume.html','utf8');var ok=src.indexOf('role=\"group\"')>=0&&src.indexOf('aria-label=\"原模具形状\"')>=0&&src.indexOf('aria-label=\"目标模具形状\"')>=0&&src.indexOf(\"setAttribute('aria-pressed'\")>=0&&src.indexOf('__mvSyncShape(side)')>=0;document.getElementById('__tbProbe').textContent='MVAR '+(ok?'OK':'BAD');"], expect:["MVAR OK"], ref:"两组容器 role=group 并以 aria-label 区分原模/目标模；__mvSyncShape 在 setShape/预设/撤销/场景切换路径同步 active 类与 aria-pressed=true|false。旧实现只切 active 类、无 aria-pressed 与组名。" },
{ slug:"baking/baker-percentage", inputs:{}, clicks:["document.getElementById('flourWeight').value='';scaleTo();document.getElementById('__tbProbe').textContent='BF '+document.getElementById('scaleResult').innerHTML;"], expect:["BF 请输入有效的目标重量、面粉重量"], ref:"第十五批：原面粉清空时不得继续渲染缩放配方。" },
{ slug:"baking/baker-percentage", inputs:{}, clicks:["updatePct(1,'');document.getElementById('__tbProbe').textContent='BP '+document.getElementById('totalStat').innerHTML+' | '+document.getElementById('scaleResult').innerHTML;"], expect:["BP 有配料百分比为空","空值不按 0 计算"], ref:"第十五批：清空配料比例不得按 0 计入总百分比或继续缩放。" },
{ slug:"baking/convert-temp", inputs:{}, clicks:["document.getElementById('val').value='';document.getElementById('comp').value='17';calc();document.getElementById('__tbProbe').textContent='CT '+document.getElementById('res').innerHTML;"], expect:["请填写：温度值"], ref:"第十五批：温度值单项清空不得按 0 计算。" },
{ slug:"baking/convert-28", inputs:{}, clicks:["document.getElementById('flour').value='500';document.getElementById('pct').value='';calc();document.getElementById('__tbProbe').textContent='C0 '+document.getElementById('res').innerHTML;"], expect:["请填写：配料百分比","缺失项不按 0 计算"], ref:"第十六批：配料百分比清空不得按 0 计算并输出 0g。" },
{ slug:"baking/convert-28", inputs:{flour:"500",pct:"0"}, expect:["面粉:配料 = 1 : 0"], ref:"第十六批：0% 配料应显示面粉:配料 1:0，不得显示 1:∞。" },
// 第十七批：微量配料 500g × 0.001% = 0.005g，旧固定一位小数显示 0.0 g；现自适应有效数字保留 0.005 g，比例 1:1.00e-5。
{ slug:"baking/convert-28", inputs:{flour:"500",pct:"0.001"}, expect:["0.005 g","1 : 1.00e-5"], ref:"独立复算：w=500×0.001÷100=0.005g；ratio=0.001÷100=1e-5。旧实现 toFixed(1) ⇒ 0.0 g、ratio toFixed(3) ⇒ 1:0，两串均不命中；默认 500/60 ⇒ 300.0 g / 1:0.6。" },
// 第十七批：清空面粉属无效态，不得写入历史/明细/CSV；探针自建 history 桩捕获记录数，修复前守卫缺失会写入 1 条。
{ slug:"baking/convert-28", clicks:["var __cap=[];TBKit={util:{isEn:function(){return false},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};document.getElementById('flour').value='';document.getElementById('pct').value='72';calc();__convert_28Extras();document.getElementById('__tbProbe').textContent='C28H hist='+__cap.length;"], expect:["C28H hist=0"], ref:"无效输入（面粉清空）走缺项分支：__c28State.valid=false，Extras 在 record 前提前 return。旧实现无有效态守卫，节流后提示文本会进历史并可能被评分判通过；默认态有效 ⇒ hist≥1 不命中。" },
// 第十七批：有限但派生结果溢出（1e308 × 1000% = 1e309 = Infinity）须给范围提示，不得拼出 Infinity g。
{ slug:"baking/convert-28", inputs:{flour:"1e308",pct:"1000"}, expect:["超出可计算范围"], ref:"独立复算：w=1e308×1000÷100=1e309=Inf，total 同样 Inf；旧代码不查有限性直接拼 Infinity g。默认 500/60 正常出值，不命中。" },
{ slug:"baking/dough-hydration", inputs:{flour:"500",water:"350"}, clicks:["document.getElementById('targetHyd').value='75';calc();document.getElementById('__tbProbe').textContent='DT '+document.getElementById('hydDesc').textContent;"], expect:["目标总水量","需增加"], ref:"第十六批：目标含水率须反算目标总水量与增减量。" },
{ slug:"baking/dough-hydration", inputs:{flour:"500",water:"350"}, clicks:["document.getElementById('preWeight').value='100';document.getElementById('preHyd').value='100';calc();document.getElementById('__tbProbe').textContent='DP '+document.getElementById('hydDesc').textContent;"], expect:["总面粉 550 g，总水 400 g"], ref:"第十六批：100g、100% 水合预发酵面团应拆为 50g 面粉+50g 水，计入总量。" },
{ slug:"baking/fermentation-time", inputs:{baseTime:"60",actualTemp:"36",actualHumidity:"70",fermType:"yeast"}, clicks:["copyResult();document.getElementById('__tbProbe').textContent='FC '+document.getElementById('fermTip').textContent;"], expect:["没有有效结果可复制"], ref:"第十六批：超温无效状态不得复制 -- 结论。" },
{ slug:"baking/fermentation-time", inputs:{}, clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/baking/fermentation-time.html','utf8');var ok=src.indexOf('q10^((temp−refTemp)÷10)')>=0&&src.indexOf('适用 4–35℃')>=0;document.getElementById('__tbProbe').textContent='FF '+(ok?'OK':'BAD');"], expect:["FF OK"], ref:"第十六批：公式括号须与代码 q10^((temp-refTemp)/10) 一致，并写明适用范围。" },
{ slug:"baking/mold-volume", inputs:{}, clicks:["document.getElementById('fromD').value='17';document.getElementById('fromH').value='6';setShape('from','square',document.querySelector('#fromShapes button:nth-child(2)'));setShape('from','round',document.querySelector('#fromShapes button:nth-child(1)'));document.getElementById('__tbProbe').textContent='MS '+document.getElementById('fromD').value+' '+document.getElementById('fromH').value;"], expect:["MS 17 6"], ref:"第十六批：形状往返不得重置用户尺寸。" },
// 第十七批：酸种方案英文复制须整体英文，不得残留「酸种喂养方案」等固定中文。
{ slug:"baking/dough-hydration", clicks:["var __cap='';ToolBox.copyText=function(t){__cap=t;};if(typeof TBKit==='undefined'||!TBKit){TBKit={};}TBKit.util=TBKit.util||{};TBKit.util.isEn=function(){return true;};sdCalc();sdCopy();document.getElementById('__tbProbe').textContent='SDC '+((__cap.indexOf('Sourdough feed plan')>=0&&__cap.indexOf('fed total')>=0&&!/酸种喂养方案|加粉|加水/.test(__cap))?'OK':'BAD '+__cap);"], expect:["SDC OK"], ref:"默认 20g 酵种/100% 水合/40g 粉/40g 水：修复前 sdCopy 固定拼中文方案全文，英文剪贴板整段中文；修复后按当前语言生成。" },
// 第十七批：简中酸种复制回归，首行仍为「酸种喂养方案」。
{ slug:"baking/dough-hydration", clicks:["var __cap='';ToolBox.copyText=function(t){__cap=t;};sdCalc();sdCopy();document.getElementById('__tbProbe').textContent='SDCZ '+(__cap.indexOf('酸种喂养方案：现有 20g')>=0?'OK':'BAD '+__cap);"], expect:["SDCZ OK"], ref:"简中路径回归：默认配方复制须保留中文方案句式；resolver 误转英文则失配。" },
// 第十七批：主结果复制不可达分支（目标低于预发酵水）简中不得混入英文 main-dough/target below 串。
{ slug:"baking/dough-hydration", clicks:["document.getElementById('flour').value='100';document.getElementById('water').value='0';document.getElementById('preWeight').value='200';document.getElementById('preHyd').value='100';document.getElementById('targetHyd').value='10';calc();var __cap='';ToolBox.copyText=function(t){__cap=t;};copyResult();document.getElementById('__tbProbe').textContent='DHC '+((__cap.indexOf('目标已低于预发酵已有水')>=0&&!/main-dough water target|target below pre-ferment/.test(__cap))?'OK':'BAD '+__cap);"], expect:["DHC OK"], ref:"预发酵 200g/100% ⇒ 预含水 100g，目标 10% 总水 20g 不可达；旧 zh 分支不可达提示直接拼英文固定串，简中复制中英混杂。" },
{ slug:"baking/oven-temp", inputs:{}, clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/baking/oven-temp.html','utf8');document.getElementById('__tbProbe').textContent='OK '+((src.indexOf('<button type=\"button\" class=\"oven-item\"')>=0)?'BUTTON':'BAD');"], expect:["OK BUTTON"], ref:"第十六批：常用温度卡须为原生按钮以支持键盘。" },

{
  "slug": "baking/convert-temp",
  "clicks": ["document.getElementById('val').value='-270';document.getElementById('comp').value='17';document.getElementById('from').value='1';document.getElementById('to').value='1';calc();"],
  "expect": ["补偿后的风炉等效温度低于绝对零度"],
  "ref": "输入 −270℃ 本身高于绝对零度，但减 17℃ 补偿后为 −287℃，必须拒绝输出等效温度；默认 180/17 不触发。"
},
{ slug:"baking/convert-temp", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/baking/convert-temp.html','utf8');var ok=h.indexOf('补偿率 = 补偿值')<0&&h.indexOf('不折算为百分比')>=0;document.getElementById('__tbProbe').textContent='CTRATE '+(ok?'OK':'BAD');"], expect:["CTRATE OK"], ref:"公式说明移除无明确定义的「热风补偿率 = 补偿值 ÷ 目标温度 ×100%」；补偿按摄氏温差直接相减、不折算百分比，切换显示单位不改变等效温度。" },
{
  "slug": "baking/oven-temp",
  "clicks": ["document.getElementById('tempC').value='180';convertTemp('C');document.getElementById('tempC').value='';convertTemp('C');document.getElementById('__tbProbe').textContent='OVF ['+document.getElementById('tempF').value+']';"],
  "expect": ["OVF []"],
  "ref": "先由 180℃ 得到 356℉，再清空摄氏输入；另一侧华氏框必须同步清空，不能保留旧派生值。"
},
{
  "slug": "baking/dough-hydration",
  "clicks": ["document.getElementById('flour').value='100';document.getElementById('water').value='0';document.getElementById('preWeight').value='220';document.getElementById('preHyd').value='120';calc();document.getElementById('__tbProbe').textContent='DH '+document.getElementById('hydVal').textContent;"],
  "expect": ["DH 60%"],
  "ref": "预发酵 220g、120% 水合率 = 100g 面粉 + 120g 水；再加主面粉 100g、主水 0g，总 200g/120g = 60%，旧上限 100% 会拒绝该输入。"
},
{
  "slug": "baking/dough-hydration",
  "clicks": ["document.getElementById('flour').value='100';document.getElementById('water').value='0';document.getElementById('preWeight').value='200';document.getElementById('preHyd').value='100';document.getElementById('targetHyd').value='10';calc();document.getElementById('__tbProbe').textContent='DHT '+document.getElementById('hydDesc').textContent;"],
  "expect": ["仅减少主面团水无法达到"],
  "ref": "预发酵已含水 100g，目标总水量 20g（10%×200g 总粉）低于预发酵水；不能建议减少主水，必须提示调整预发酵或目标。"
},
{
  "slug": "baking/recipe-scaler",
  "clicks": ["document.getElementById('rows').value='盐=1/2茶匙';document.getElementById('factor').value='2';calcTool();document.getElementById('__tbProbe').textContent='RS '+document.getElementById('result').textContent;"],
  "expect": ["盐 ：1茶匙"],
  "ref": "1/2 茶匙 ×2 应为 1 茶匙；旧解析把 1 当数量、/2茶匙 当单位，输出 2/2茶匙。"
},
{
  "slug": "baking/recipe-scaler",
  "clicks": ["document.getElementById('rows').value='盐=1/0茶匙';document.getElementById('factor').value='2';calcTool();document.getElementById('__tbProbe').textContent='RS0 '+document.getElementById('result').textContent;"],
  "expect": ["分母为 0"],
  "ref": "零分母必须按行号提示并拒绝，不得产生 Infinity。"
},
{
  "slug": "baking/dough-hydration",
  "clicks": ["document.getElementById('__tbProbe').textContent='SD '+document.getElementById('sdTotal').textContent+' '+document.getElementById('sdDesc').textContent;"],
  "expect": ["SD 100 g"],
  "ref": "默认 20g/100% 酵种 + 40g 面粉 + 40g 水 = 喂养后 100g、水合率 100%；酸种规划核心示例。"
},
{
  "slug": "baking/mold-volume",
  "clicks": ["document.getElementById('fromD').value='15';document.getElementById('fromH').value='7';document.getElementById('toD').value='20';document.getElementById('toH').value='10';document.getElementById('fromDepth').value='3';document.getElementById('toDepth').value='3';calc();document.getElementById('__tbProbe').textContent='MD '+document.getElementById('scaleResult').textContent;"],
  "expect": ["× 1.78"],
  "ref": "两侧都填 3cm 实际深度：目标/原底面积 = 20²/15² = 1.777…，比例应为 ×1.78；若按整模容积（高度 10/7）会得到 2.54，可判别。"
},
{
  "slug": "baking/baker-percentage",
  "clicks": ["document.getElementById('flourWeight').value='200';document.getElementById('targetTotal').value='300';ingredients[1].name='Infinity';scaleTo();document.getElementById('__tbProbe').textContent='BP '+document.getElementById('scaleResult').textContent;"],
  "expect": ["Infinity","缩放比例："],
  "ref": "配料名称为 Infinity 时名称仅作文本转义，缩放表格仍须正常输出；旧整段 HTML 扫描会把它误判为无效数值。"
},
{
  "slug": "baking/fermentation-time",
  "clicks": ["var src=__tbFs.readFileSync(process.cwd()+'/tools/baking/fermentation-time.html','utf8');var ok=src.indexOf('Lower estimate (−10%)')>=0&&src.indexOf('Upper estimate (+10%)')>=0&&src.indexOf('示意下沿')<0&&src.indexOf('示意上沿')<0;document.getElementById('__tbProbe').textContent='FT '+(ok?'OK':'BAD');"],
  "expect": ["FT OK"],
  "ref": "英文动态范围标签直接输出 Lower/Upper estimate，不依赖一次性静态翻译；源码不得残留中文示意下沿/上沿。"
},
{ slug:"baking/mold-volume", clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/baking/mold-volume.html','utf8');var ok=src.indexOf('function __mvApply(i){')>=0&&src.indexOf(\"captureDims('from'); captureDims('to');\")>=0&&src.indexOf('__mvPresetUndo={')>=0&&src.indexOf('depthMode')>=0&&src.indexOf('按实际深度面糊量')>=0;document.getElementById('__tbProbe').textContent='MOLDP3B '+(ok?'OK':'BAD');"], expect:["MOLDP3B OK"], ref:"p3b：顶部场景预设套用前同样捕获两侧草稿并建撤销快照；实际深度模式下结果提示/复制/CSV 标注按深度口径分流，不再统称 65% 假设填充。" },
// 第十七批：英文态复制缩放配方，默认配料名须按当前语言输出 Flour/Water/Salt/Yeast，不得残留固定中文。
{ slug:"baking/baker-percentage", clicks:["var __cap='';ToolBox.copyText=function(t){__cap=t;};if(typeof TBKit==='undefined'||!TBKit){TBKit={};}TBKit.util=TBKit.util||{};TBKit.util.isEn=function(){return true;};var tp=ingredients.reduce(function(s,x){return s+(+x.pct||0);},0);var nf=parseFloat(document.getElementById('targetTotal').value)/tp*100;copyScaled(nf);document.getElementById('__tbProbe').textContent='BPC '+((__cap.indexOf('Flour')>=0&&__cap.indexOf('Water')>=0&&__cap.indexOf('Salt')>=0&&__cap.indexOf('Yeast')>=0&&!/面粉|水|盐|酵母/.test(__cap))?'OK':'BAD '+__cap);"], expect:["BPC OK"], ref:"独立复算：默认 800g 面团、totalPct=168.5 ⇒ newFlour=474.776，水=308.6g。修复前 copyScaled 固定拼中文「面粉/水/盐/酵母」，英文剪贴板整段中文；自定义配料名须按原文保留。harness 的 ToolBox.copyText 为空桩，探针直接覆盖采集；TBKit 在桩环境可能不存在，需先兜底建对象。" },
// 第十七批：中文态复制仍为中文配料名，语言切换不破坏简中复制路径。
{ slug:"baking/baker-percentage", clicks:["var __cap='';ToolBox.copyText=function(t){__cap=t;};var tp=ingredients.reduce(function(s,x){return s+(+x.pct||0);},0);var nf=parseFloat(document.getElementById('targetTotal').value)/tp*100;copyScaled(nf);document.getElementById('__tbProbe').textContent='BPCZ '+((__cap.indexOf('面粉 474.8g')>=0&&__cap.indexOf('水 308.6g')>=0)?'OK':'BAD '+__cap);"], expect:["BPCZ OK"], ref:"简中回归：默认配方复制首行「面粉 474.8g」、水行「水 308.6g」；若 resolver 误把中文名转英文则失配。" },
// 第十七批：convert-temp 英文态复制按当前语言生成，不得携带「风炉等效」等固定中文串。
{ slug:"baking/convert-temp", clicks:["var __cap='';ToolBox.copyText=function(t){__cap=t;};if(typeof TBKit==='undefined'||!TBKit){TBKit={};}TBKit.util=TBKit.util||{};TBKit.util.isEn=function(){return true;};calc();copyRes();document.getElementById('__tbProbe').textContent='CTC '+((__cap.indexOf('Convection equivalent')>=0&&__cap.indexOf('Absolute temperature')>=0&&__cap.indexOf('Rankine')>=0&&!/风炉等效|兰金|绝对温度/.test(__cap))?'OK':'BAD '+__cap);"], expect:["CTC OK"], ref:"180℃/补偿17℃：结构化结果在复制时按 en 生成 Convection equivalent / Absolute temperature / Rankine；修复前 __ctState.text 在计算时固定拼中文，切换语言不改变已拼好的字符串。" },

// 酸种喂养规划：正向 20g/100% 保留 20g + 40g 面粉 + 40g 水 = 100g、100%
{ slug:"baking/sourdough-feeding", clicks:["document.getElementById('__tbProbe').textContent='SF '+document.getElementById('res').textContent;"], expect:["100.0 g","100.0 %","0.0 g"], ref:"正向默认：保留 20g、加粉 40g、加水 40g，总量 100g、水合率 100%、丢弃 0g。若水合率被忽略会偏离。" },
// 酸种喂养规划：反算目标 120g、1:1:1 需要保留 40g，现有 20g 须提示缺口 20g
{ slug:"baking/sourdough-feeding", clicks:["document.getElementById('mode').value='reverse';modeChanged();document.getElementById('targetTotal').value='120';document.getElementById('flourPerStarter').value='1';document.getElementById('feedHydration').value='100';calc();document.getElementById('__tbProbe').textContent='SFR '+document.getElementById('res').textContent;"], expect:["40.0 g","20.0 g","库存缺口","60.0 g"], ref:"反算 120g 目标，总量系数 3 ⇒ 需保留 40g；现有 20g 缺口 20g，现有库存最大可做 60g；不得虚构酵种或把缺口当 0。" },
  { slug:"baking/sourdough-feeding", clicks:["document.getElementById('mode').value='reverse';document.getElementById('currentStarter').value='20';document.getElementById('currentHydration').value='100';document.getElementById('targetTotal').value='120';document.getElementById('flourPerStarter').value='1';document.getElementById('feedHydration').value='100';var rr=compute();var hyd=String(rr&&rr.newHydration);localStorage.removeItem(STORE_KEY);setRecords([{t:'2026-01-01T00:00:00Z',mode:'reverse',total:50,newHydration:null}]);renderCompare({ok:true,total:100,newHydration:50});var nul=document.getElementById('compareBox').innerHTML;var tail=nul.slice(nul.indexOf('水合率'));var ok=hyd.indexOf('100')>=0&&tail.indexOf('—')>=0&&tail.indexOf('>0.0<')<0;localStorage.removeItem(STORE_KEY);document.getElementById('__tbProbe').textContent='SFREV '+(ok?'OK':'BAD hyd='+hyd+' nul='+nul);"], expect:["SFREV OK"], ref:"反算方案按保留酵种水合率与加粉/加水计算新水合率（40g 100% 酵种+40g 粉+40g 水→100%），对比表不得把历史 null 未计算渲染成 0.0%。" }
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

  console.log("==== baking calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
