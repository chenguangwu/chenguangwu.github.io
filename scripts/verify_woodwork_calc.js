#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "woodwork/analysis-cost-price",
  "inputs": {
    "data": "3200,3300,3100,3400,3500",
    "ref": "3000",
    "warn": "10"
  },
  "expect": [
    "3300.00",
    "158.11",
    "4.79%",
    "3500.00",
    "+16.67%"
  ],
  "ref": "非默认输入+独立复算：均价3300、样本标准差158.11、CV4.79%、最新价3500、相对基准3000偏离+16.67%"
},
{
  "slug": "woodwork/angle-1",
  "inputs": {
    "v0": "45",
    "v1": "18",
    "v4": "45"
  },
  "expect": [
    "18×tan(45.0°)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "woodwork/calculator-calc-15",
  "inputs": {
    "v0": "27",
    "v1": "60",
    "v4": "20",
    "v5": "6"
  },
  "expect": ["榫眼深 42.5 mm 已超过接合件厚度 20.0 mm"],
  "ref": "auto-restore"
},
{
  "slug": "woodwork/convert-30",
  "inputs": { "mci": "30", "mcf": "12", "k": "0.26", "orig": "100" },
  "expect": ["4.68 %", "95.32 cm"],
  "ref": "初始 30%、终了 12%、收缩系数 0.26 → 线干缩率=(30−12)×0.26=4.68%，原 100cm 收缩后 ≈95.32cm（默认 30/8/0.26 → 5.72%/94.28，注入态不重合）"
},
{
  "slug": "woodwork/convert-30",
  "inputs": { "mci": "45", "mcf": "8", "k": "0.15", "orig": "100" },
  "clicks": ["document.getElementById('k').value='0.15';calc()"],
  "expect": ["3.30 %", "96.70 cm", "初始含水率高于纤维饱和点"],
  "ref": "初始 45%、终了 8%、径向系数 0.15 → (45−8)×0.15=5.55%，原 100cm→94.45cm"
},
{
  "slug": "woodwork/desk-dimensions",
  "inputs": {
    "height": "255",
    "mon": "24"
  },
  "expect": [ "椅面高度 181" ],
  "ref": "auto-restore"
},
{
  "slug": "woodwork/detector-32",
  "inputs": {
    "hcho": "3.8",
    "loadForce": "1200",
    "cycles": "10000",
    "stability": "0.15"
  },
  "expect": [ "3.8 mg/L", "存在不达标项目" ],
  "ref": "auto-restore"
},
{
  "slug": "woodwork/detector-37",
  "inputs": {
    "moisture": "21",
    "knotSize": "25",
    "width": "150",
    "knotCount": "3",
    "bend": "3"
  },
  "expect": [
    "21%"
  ],
  "ref": "auto-restore"
},
{ slug:"woodwork/detector-32", inputs:{"hcho":"","loadForce":"","stability":"","cycles":""}, expect:["请填写：甲醛释放量","耐久次数"], ref:"核心检测值留空不得给出合格/优秀评级（DETCLR）；缺项提示按字段逐项列出缺失项，中英文分支。" }
,
{ slug:"woodwork/analysis-cost-price", inputs:{data:"100,100.00001233",ref:"100",warn:"1.234567e-5"}, expect:["0.00001234567%","0.00001233%","未触发"], ref:"阈值与偏离按最多10位有效数字显示：阈值 0.00001234567%、偏离 0.00001233%，显示不再四舍五入到 1.23e-5 后与判断冲突。" }

];
async function main() {
  const only = process.argv.slice(2);
  let pass = 0; const extraCases = [{ slug:"woodwork/angle-1", inputs:{v0:"100",v1:"18",v4:"45"}, expect:["目标斜切角须在 0–89.9°"], ref:"100° 旧实现静默截断到 89.9 并生成结果；新实现直接拒绝。默认 45° 不含提示。" },
{ slug:"woodwork/angle-1", inputs:{v0:"45",v1:"0",v4:"45"}, expect:["本计算的分母，不能为 0"], ref:"厚度 0 旧实现倒角/行程为 0 仍出结果；新实现拒绝 ≤0 厚度。" },
{ slug:"woodwork/angle-1", inputs:{v0:"0",v1:"18",v4:"45"}, expect:["0.0°"], ref:"0° 直切是合法输入，θ=0 时倒角宽 0、行程=t，不能被范围守卫误拦。" },
{ slug:"woodwork/analysis-cost-price", inputs:{data:"100xyz,200",ref:"100",warn:"10"}, expect:["无法解析的项"], ref:"parseFloat('100xyz') 旧实现静默取 100；新实现严格逐项校验并列出坏样本。" },
{ slug:"woodwork/analysis-cost-price", inputs:{data:"100,200",ref:"0",warn:"10"}, expect:["本计算的分母，不能为 0"], ref:"基准价 0 旧实现偏离率除零得 Infinity；新实现拒绝。" },
{ slug:"woodwork/analysis-cost-price", inputs:{data:"0,0",ref:"100",warn:"10"}, expect:["不适用（均价为 0）"], ref:"两个样本均为 0（合法）时均价 0，CV 标不适用而不是除零；偏离率仍可算。" },
{ slug:"woodwork/calculator-calc-15", inputs:{v0:"27",v1:"100",v4:"20",v5:"-10"}, expect:["端部榫肩不能为负"], ref:"宽 100、端肩 -10 旧实现得 120 mm 榫宽；新实现拒绝负肩，不给尺寸。" },
{ slug:"woodwork/calculator-calc-15", inputs:{v0:"27",v1:"100",v3:"through",v4:"20",v5:"50"}, expect:["榫宽 ≤ 0"], ref:"两肩 100 mm 等于工件宽度，旧实现榫宽 0、面积 0 仍展示；新实现阻断并提示。" },
{ slug:"woodwork/convert-30", inputs:{mci:"",mcf:"8",k:"0.26",orig:"100"}, expect:["请填写全部五项"], ref:"部分字段留空旧实现按 0 代入得 (-8)*0.26；新实现逐项提示缺失。" },
{ slug:"woodwork/convert-30", inputs:{mci:"0",mcf:"0",k:"0.26",orig:"100"}, expect:["0.00 %","100.00 cm"], ref:"显式 0% 含水率是合法输入，干缩率 0%、尺寸不变；不能把 0 当空值拦截。" },
{ slug:"woodwork/convert-30", inputs:{mci:"8",mcf:"20",k:"0.26",orig:"100"}, expect:["3.12 %","103.12 cm","膨胀","3.12 cm"], ref:"终了含水率 20% 高于初始 8%：线膨胀率 (8−20)×0.26 的绝对值为 3.12%，尺寸 103.12 cm，变化量显示非负 3.12 cm 并标注膨胀。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"14",knotSize:"-5",width:"150",knotCount:"3",bend:"3"}, expect:["节子尺寸须在 0–材宽"], ref:"负节子尺寸旧实现满足 ≤15% 判特等；现拒绝且不输出等级。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"14",knotSize:"25",width:"0",knotCount:"3",bend:"3"}, expect:["材宽须为大于 0"], ref:"材宽 0 会使节径比除零；必须拒绝。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"14",knotSize:"25",width:"150",knotCount:"-1",bend:"3"}, expect:["每米节子数须为 ≥ 0 的整数"], ref:"负节子数量旧实现满足 ≤2 判特等；现拒绝。" },
{ slug:"woodwork/desk-dimensions", inputs:{height:"170",mon:"24",scene:"computer"}, clicks:["__desk_dimensionsExtras();document.getElementById('__tbProbe').textContent=document.getElementById('desk_dimensionsTable').innerText;"], expect:["桌高","推荐视距","输入：身高"], ref:"导出/明细表必须含桌高、推荐视距与输入，不能只列椅高/屏幕中心/桌深。" },
{ slug:"woodwork/desk-dimensions", inputs:{height:"175"}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/woodwork/desk-dimensions.html','utf8');var ok=h.indexOf('sceneNameEn')>=0&&h.indexOf('sceneLabel')>=0;document.getElementById('__tbProbe').textContent='DESKEN '+(ok?'OK':'BAD');"], expect:["DESKEN OK"], ref:"英文态场景名必须用 sceneNameEn / sceneLabel，明细与导出不得混入中文场景名。" },
{ slug:"woodwork/analysis-cost-price", inputs:{data:"3200,3300,3100,3400,3500",ref:"3000",warn:"15"}, expect:["3300.00","3500.00","+16.67%","触发"], ref:"默认连贯演示样本：均价3300.00、最新价3500.00、偏离基准3000为+16.67%，严格大于15%阈值触发预警；样本与基准价同口径同量级。" },
{ slug:"woodwork/convert-30", inputs:{mci:"8",mcf:"8",k:"0.26",orig:"100"}, expect:["0.00 %","100.00 cm","无变化","尺寸不变"], ref:"初始/终了含水率相等（8→8）：有效差为0，收缩率0、尺寸不变，三态应显示“无变化/尺寸不变”，不得再写“尺寸减小”。" },
{ slug:"woodwork/convert-30", inputs:{mci:"35",mcf:"40",k:"0.26",orig:"100"}, expect:["0.00 %","100.00 cm","无变化"], ref:"两者均高于纤维饱和点（35→40）：min 后有效含水率均为30，差为0，尺寸不变，不输出收缩/膨胀。" },
{ slug:"woodwork/convert-30", inputs:{mci:"30",mcf:"12",k:"0.26",orig:"100"}, expect:["正方形截面面积估算"], ref:"截面面积按等边（正方形）假设标注：两方向同取原尺寸；结果行不得再出现“矩形截面面积估算”。" },
{ slug:"woodwork/detector-32", inputs:{hcho:"0.8",loadForce:"",stability:"",cycles:""}, expect:["请填写：加载力","稳定性系数"], ref:"部分缺项：仅填甲醛时，缺项提示只列出未填的加载力/稳定性/耐久次数，不把已填字段列入。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"100",knotSize:"0",width:"150",knotCount:"0",bend:"0"}, expect:["不合格品","演示档范围"], ref:"含水率100%、其余缺陷为0：超出演示档6–22%上限，旧实现仅判 mc≥6 即落入三等品；新实现判不合格并提示超出演示档范围，不给出等级。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"22",knotSize:"75",width:"150",knotCount:"8",bend:"7"}, expect:["三等品"], ref:"边界 mc=22%、节径比50%、每米8个、弯曲7：在三等演示档（mc 6–22%、节径比≤60%、节子≤10、弯曲≤8）内，判三等品。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"22.1",knotSize:"0",width:"150",knotCount:"0",bend:"0"}, expect:["不合格品"], ref:"mc=22.1% 刚超22%上限：即便缺陷全为0也不进三等档，判不合格。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"6",knotSize:"0",width:"150",knotCount:"0",bend:"0"}, expect:["二等品"], ref:"边界 mc=6%：在演示档6–22%内，缺陷为0落入二等品演示档。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"18",knotSize:"0",width:"150",knotCount:"0",bend:"0"}, expect:["特等品"], ref:"边界 mc=18%：在8–18%达标区间内，缺陷为0落入特等品演示档。" },
{ slug:"woodwork/calculator-calc-15", inputs:{v0:"18",v1:"60",v2:"0.333",v3:"double",v4:"60",v5:"6"}, expect:["21.00","(W−2×端肩−中间榫肩)÷2"], ref:"双榫 T18/W60/比例0.333/端肩6：tt=5.994，单枚 tw=(60−12−5.994)/2=21.00 mm；结果表公式须含除以2。" },
{ slug:"woodwork/desk-dimensions", inputs:{height:"170",scene:"standing",mon:"24",elbowM:"72",eyeM:"120"}, expect:["105 cm","162 cm","坐姿肘高/眼高不适用于站立场景"], ref:"站立场景忽略坐姿肘高72/眼高120，按站姿比例：桌高170×0.62=105、屏心170×0.95=162；结果须出现站姿提示，不得沿用72/120。" },
{ slug:"woodwork/desk-dimensions", inputs:{height:"170",mon:"24"}, clicks:["var r=document.getElementById('result'),c=document.getElementById('dsdChart');document.getElementById('__tbProbe').textContent='DSDVIS '+(c.style.display==='none'&&r.style.display!=='none'?'OK':'BAD');"], expect:["DSDVIS OK"], ref:"默认优先展示计算结果区，趋势图作为辅助视图默认隐藏；计算后结果/错误可见。" },
{ slug:"woodwork/analysis-cost-price", inputs:{data:"100,100.05",ref:"100",warn:"0.00001"}, expect:["0.00001","0.05%","触发"], ref:"阈值 0.00001% 按输入精度回显 0.00001（不得四舍五入成 0.0000%）；偏离 0.05%，严格大于阈值触发。" },
{ slug:"woodwork/analysis-cost-price", inputs:{data:"100,101",ref:"100",warn:"1e-5"}, expect:["0.00001"], ref:"科学计数法阈值 1e-5 不得显示为整数 0；按 10 位有效数字回显为 0.00001，不得显示为整数 0。" },
{ slug:"woodwork/analysis-cost-price", inputs:{data:"100,102.5",ref:"100",warn:"2.5"}, expect:["2.50%","未触发"], ref:"偏离 2.5% 等于阈值 2.5%，严格大于不成立，不触发。" },
{ slug:"woodwork/angle-1", inputs:{v0:"30",v1:"18",v4:"45"}, clicks:["document.getElementById('v5').value='90';document.getElementById('v6').value='2';var s=snap();document.getElementById('__tbProbe').textContent='SNAPV56 '+((s.v5==='90'&&s.v6==='2')?'OK':'BAD '+JSON.stringify(s));"], expect:["SNAPV56 OK"], ref:"卡2：历史快照必须存齐实测切深 v5 与试切跑偏 v6；旧快照只存 v0–v4，回放丢实测参数。" },
{ slug:"woodwork/angle-1", inputs:{v0:"30",v1:"18",v4:"45"}, clicks:["document.getElementById('v5').value='90';document.getElementById('v6').value='2';resetAll();document.getElementById('__tbProbe').textContent='RSTV56 '+document.getElementById('v5').value+'/'+document.getElementById('v6').value;"], expect:["RSTV56 /"], ref:"卡2：重置必须把实测切深/跑偏一并复位为空；旧重置只清 v0–v4，残留实测值。" },
{ slug:"woodwork/angle-1", inputs:{v0:"30",v1:"18",v4:"45"}, clicks:["document.getElementById('v5').value='90';document.getElementById('v6').value='2';localStorage.setItem(historyKey(),JSON.stringify([{t:1,name:'old',s:{v0:'30',v1:'18',v2:'jigsaw',v3:'standard',v4:'45'}}]));restoreHistory(0);document.getElementById('__tbProbe').textContent='RESTV56 '+document.getElementById('v5').value+'/'+document.getElementById('v6').value;"], expect:["RESTV56 /"], ref:"卡2：旧历史缺 v5/v6 字段时回放安全回退为空，不能沿用当前输入的实测值。" },
{ slug:"woodwork/angle-1", inputs:{v0:"30",v1:"18",v2:"circular",v4:"45",v6:"1"}, expect:["按试切实测跑偏 1.00 mm 估算","+2.75°"], ref:"卡4：圆锯填入试切实测跑偏 1 mm，同一模型按 atan(1/行程20.78)=2.75° 估算补偿；中文不再固定显示 0°/无需补偿。" },
{ slug:"woodwork/angle-1", inputs:{v0:"30",v1:"18",v2:"circular",v4:"45"}, expect:["0°","曲线锯跑偏模型未计入"], ref:"卡4：圆锯未填实测时补偿 0°，口径为模型未计入，不再写无条件“无需补偿”。" },
{ slug:"woodwork/calculator-calc-15", inputs:{v0:"18",v1:"60",v3:"through",v4:"20",v5:"6"}, expect:["榫眼内有效胶接长度","19.20","25.92","榫颊总表面积(含伸出段)"], ref:"卡3：贯通榫 T18/W60/Tr20/端肩6，tl=27、伸出7；有效胶接长度取 Tr=20，双面有效胶接面 20×48×2=19.20 cm²；榫颊总表面积 27×48×2=25.92 cm² 另列，伸出段不计胶接。" },
{ slug:"woodwork/detector-32", inputs:{hcho:"0.8",loadForce:"1200",cycles:"10000",stability:"0.15"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/woodwork/detector-32.html','utf8');var bad=['评定质量等级','判定家具质量等级','优等品','一等品','不合格品','应≥0.10','至少10000'];var ok=bad.every(function(x){return h.indexOf(x)<0;});var has=h.indexOf('非标准认证')>=0;document.getElementById('__tbProbe').textContent='D32NARROW '+(ok&&has?'OK':'BAD');"], expect:["D32NARROW OK"], ref:"卡1：源码不得残留标准判级/优等品一等品不合格品/通用阈值宣称；须含“非标准认证”收窄口径。" }
];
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

  console.log("==== woodwork calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
