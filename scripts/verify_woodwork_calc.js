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
{ slug:"woodwork/analysis-cost-price", inputs:{data:"100,100.00001233",ref:"100",warn:"1.234567e-5"}, expect:["0.00001234567%","0.00001233%","未触发"], ref:"阈值与偏离按最多10位有效数字显示：阈值 0.00001234567%、偏离 0.00001233%，显示不再四舍五入到 1.23e-5 后与判断冲突。" },

{
  "slug": "woodworking/moisture-content",
  "clicks": ["document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';calc();var r=__pzRows(__mcCurrent,__pzMap_moisture_content);var src=String(__moisture_contentExport);var ok=r[0][0]==='Item'&&r.some(function(x){return x[0]==='Moisture content (%)';})&&r.some(function(x){return x[0]==='Model assumptions';})&&/exportCsv/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='MCEN '+(ok?'OK':'BAD '+JSON.stringify(r.slice(0,3)));"],
  "expect": ["MCEN OK"],
  "ref": "第302批：含水率导出改为当前快照（输入/树种/FSP/含水率/收缩率/状态/模型假设），英文态表头翻译，不再导出历史表。"
},
{
  "slug": "woodworking/angle-cut",
  "clicks": ["document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';calcMiter();var r=__pzRows([['参数','数值'],['结果明细','x']],__pzMap_angle_cut);var src=String(__angle_cutExport);var ok=r[0][0]==='Parameter'&&r[1][0]==='Result detail'&&/exportCsv/.test(src)&&!/exportTable/.test(src)&&/__acValid/.test(src);document.getElementById('__tbProbe').textContent='ACEN '+(ok?'OK':'BAD '+JSON.stringify(r));"],
  "expect": ["ACEN OK"],
  "ref": "第302批：斜接导出改为当前模式输入+结果明细，按语言表头，校验 __acValid 后才导出；不再导出历史表与文本推断结论。"
},
{
  "slug": "woodwork/calculator-calc-15",
  "clicks": ["if(typeof TBKit==='undefined')globalThis.TBKit={};TBKit.util=TBKit.util||{};TBKit.util.isEn=function(){return true;};document.getElementById('v3').value='double';calc();var r=__c15Current||[];var ok=r[0][0]==='Item'&&r[1][0]==='Tenon type'&&r[1][1]==='Double tenon'&&r.some(function(x){return x[0]==='Total glue area (cm²)';})&&!/[\u4e00-\u9fa5]/.test(JSON.stringify(r));document.getElementById('__tbProbe').textContent='C15EN '+(ok?'OK':'BAD '+JSON.stringify(r.slice(0,4)));"],
  "expect": ["C15EN OK"],
  "ref": "第591批：榫头导出快照按当前语言生成项目名与榫型，英文态不得残留中文列名或榫型；双榫仍输出单枚榫宽与总胶接面。"
}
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
{ slug:"woodwork/convert-30", inputs:{mci:"",mcf:"8",k:"0.26",orig:"100"}, expect:["请填写：初始含水率"], ref:"部分字段留空旧实现按 0 代入得 (-8)*0.26；新实现逐项提示缺失字段名（双语）。" },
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
{ slug:"woodwork/detector-37", inputs:{moisture:"100",knotSize:"0",width:"150",knotCount:"0",bend:"0"}, expect:["无法判定","演示档范围"], ref:"含水率100%、其余缺陷为0：超出演示档6–22%，现输出无法判定并提示超出演示档范围，不再声称不合格。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"22",knotSize:"75",width:"150",knotCount:"8",bend:"7"}, expect:["三等品"], ref:"边界 mc=22%、节径比50%、每米8个、弯曲7：在三等演示档（mc 6–22%、节径比≤60%、节子≤10、弯曲≤8）内，判三等品。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"22.1",knotSize:"0",width:"150",knotCount:"0",bend:"0"}, expect:["无法判定"], ref:"mc=22.1% 刚超22%上限：即便缺陷全为0也不进档，输出无法判定，不再判不合格。" },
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
{ slug:"woodwork/angle-1", inputs:{v0:"30",v1:"18",v2:"circular",v4:"45",v6:"1"}, expect:["按试切实测跑偏大小 1.00 mm","补偿角大小","2.75°","方向未采集"], ref:"第775批：圆锯填入试切实测跑偏大小 1 mm，按 atan(1/行程20.78)=2.75° 只估算补偿角大小；方向未采集，不输出固定 +2.75° 正负补偿或设备设定。" },
{ slug:"woodwork/angle-1", inputs:{v0:"30",v1:"18",v2:"circular",v4:"45"}, expect:["未估算","不套用曲线锯跑偏模型","不代表实际无跑偏"], ref:"第775批：圆锯未填实测时补偿角显示“未估算”而非 0°，明确不套用曲线锯模型且不代表无跑偏；中英文同一口径。" },
{ slug:"woodwork/angle-1", inputs:{v0:"30",v1:"18",v4:"45"}, clicks:["var ok=!!__a1Current&&__a1Current[2][0]==='输入来源'&&__a1Current[__a1Current.length-1][0]==='适用限制';var h=__tbFs.readFileSync(process.cwd()+'/tools/woodwork/angle-1.html','utf8');ok=ok&&h.indexOf('Input source')>=0&&h.indexOf('Compensation magnitude')>=0&&h.indexOf('Suggested compensation')<0;document.getElementById('__tbProbe').textContent='A1SRC '+(ok?'OK':'BAD');"], expect:["A1SRC OK"], ref:"第292批：明细须区分实测试切/经验模型并含适用限制；英文态项目名走英文分支，不再固定中文。" },
{ slug:"woodwork/angle-1", inputs:{v0:"30",v1:"18",v4:"45"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/woodwork/angle-1.html','utf8');var ok=h.indexOf(\"'<strong>+'+compDeg\")<0&&h.indexOf(\"compRowEn='<tr><td>Suggested compensation</td><td>+\")<0&&h.indexOf(\"估算补偿角 +\")<0&&h.indexOf(\"(th+compDeg)\")<0&&h.indexOf('方向未采集')>=0&&h.indexOf('不输出固定正负补偿')>=0&&h.indexOf('为什么补偿角不显示 + 或 −')>=0&&h.indexOf('Compensation magnitude (°; direction by test cut)')>=0;var r=document.getElementById('res').innerHTML;ok=ok&&r.indexOf('补偿角大小')>=0&&r.indexOf('+1.15')<0&&r.indexOf('方向未采集')>=0;document.getElementById('__tbProbe').textContent='A1DIR '+(ok?'OK':'BAD');"], expect:["A1DIR OK"], ref:"第775批：跑偏量只输入非负大小无法判断方向；删除固定 +补偿角/调大建议，仅输出补偿角大小并要求试切决定增大或减小，中文与英文分支同口径。" },
{ slug:"woodwork/calculator-calc-15", inputs:{v0:"18",v1:"60",v3:"through",v4:"20",v5:"6"}, expect:["榫眼内有效胶接长度","19.20","25.92","榫颊总表面积(含伸出段)"], ref:"卡3：贯通榫 T18/W60/Tr20/端肩6，tl=27、伸出7；有效胶接长度取 Tr=20，双面有效胶接面 20×48×2=19.20 cm²；榫颊总表面积 27×48×2=25.92 cm² 另列，伸出段不计胶接。" },
{ slug:"woodwork/detector-32", inputs:{hcho:"0.8",loadForce:"1200",cycles:"10000",stability:"0.15"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/woodwork/detector-32.html','utf8');var bad=['评定质量等级','判定家具质量等级','优等品','一等品','不合格品','应≥0.10','至少10000'];var ok=bad.every(function(x){return h.indexOf(x)<0;});var has=h.indexOf('非标准认证')>=0;document.getElementById('__tbProbe').textContent='D32NARROW '+(ok&&has?'OK':'BAD');"], expect:["D32NARROW OK"], ref:"卡1：源码不得残留标准判级/优等品一等品不合格品/通用阈值宣称；须含“非标准认证”收窄口径。" },
{ slug:"woodwork/detector-32", inputs:{}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/woodwork/detector-32.html','utf8');var ok=h.indexOf('家具四项指标演示核对')>=0&&h.indexOf('质量（标准/检测/认证）保障')<0;document.getElementById('__tbProbe').textContent='D32TITLE '+(ok?'OK':'BAD');"], expect:["D32TITLE OK"], ref:"第484批：隐藏 H1、面包屑、工具标题与 JSON-LD 不得再宣称“质量（标准/检测/认证）保障”，统一为家具四项指标演示核对。" },
{ slug:"woodwork/detector-32", inputs:{}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/woodwork/detector-32.html','utf8');var ok=h.indexOf('if (!__d32Valid) return;')>=0&&h.indexOf(\"rec[en?'Status':'状态']\")>=0;document.getElementById('__tbProbe').textContent='D32HSTATE '+(ok?'OK':'BAD');"], expect:["D32HSTATE OK"], ref:"第485批：缺项/非法输入不写历史；有效记录新增双语状态字段（通过/未通过），不再把无效 0 分与有效不达标混为一类。" }
];
  extraCases.push(
{ slug:"woodwork/convert-30", inputs:{mci:"30",mcf:"8",k:"0",k2:"0.15",orig:"100"}, expect:["0.00 %","100.00 cm","第一方向收缩系数为 0"], ref:"卡⑤：k=0 是合法输入，第一方向 shrink=(30−8)×0=0，尺寸 100.00 cm 不变；不得因零系数拒绝或提示未填写。" },
{ slug:"woodwork/convert-30", inputs:{mci:"",mcf:"8",k:"0.26",k2:"0.15",orig:"100"}, clicks:["globalThis.TBKit={util:{isEn:function(){return true;}}};calc();document.getElementById('__tbProbe').textContent='C30EN '+(document.getElementById('res').innerHTML.indexOf('Please fill in: Initial moisture')>=0&&document.getElementById('res').innerHTML.indexOf('请填写')<0?'OK':'BAD');"], expect:["C30EN OK"], ref:"卡①：英文态清空初始含水率，提示必须英文并列出缺失字段名，不得残留中文缺项提示。" },
{ slug:"woodwork/analysis-cost-price", inputs:{data:"3200 3300元",ref:"3000",warn:"10"}, clicks:["globalThis.TBKit={util:{isEn:function(){return true;}}};calc();document.getElementById('__tbProbe').textContent='ACPEN '+(document.getElementById('res').innerHTML.indexOf('unparsable items')>=0&&document.getElementById('res').innerHTML.indexOf('无法解析')<0?'OK':'BAD');"], expect:["ACPEN OK"], ref:"卡④：英文态输入带单位样本 3300元，解析错误必须英文输出，非法片段经 HTML 转义，不得残留中文。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"",knotSize:"25",width:"150",knotCount:"3",bend:"3"}, clicks:["globalThis.TBKit={util:{isEn:function(){return true;}}};calc();document.getElementById('__tbProbe').textContent='D37EN '+(document.getElementById('res').innerHTML.indexOf('Please fill in: Moisture content')>=0&&document.getElementById('res').innerHTML.indexOf('请填写')<0?'OK':'BAD');"], expect:["D37EN OK"], ref:"卡⑥：英文态清空含水率，缺项提示必须英文并列出 Moisture content，不输出中文提示或等级。" },
{ slug:"woodwork/angle-1", inputs:{v0:"80",v1:"18",v4:"45"}, clicks:["globalThis.TBKit={util:{isEn:function(){return true;}}};calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('angle-svg')>=0&&h.indexOf('Bevel section')>=0&&h.indexOf('倒角')<0&&h.indexOf('刃口')<0&&h.indexOf('cannot cut through')>=0;document.getElementById('__tbProbe').textContent='ANGEN '+(ok?'OK':'BAD '+h.slice(0,120));"], expect:["ANGEN OK"], ref:"卡③：英文态结果必须保留剖面 SVG、图内标注英文化（Chamfer/Travel），超限警告逐条英文带具体数值，不得整块丢图或残留中文标注。" },
{ slug:"woodwork/calculator-calc-15", inputs:{v0:"18",v1:"60",v2:"0.333",v3:"blind",v4:"32",v5:"6"}, clicks:["globalThis.TBKit={util:{isEn:function(){return true;}}};calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('tenon-svg')>=0&&h.indexOf('Mortise-and-tenon section')>=0&&h.indexOf('bottom thickness only 3.0 mm')>=0&&h.indexOf('榫眼深')<0&&h.indexOf('底厚')<0;document.getElementById('__tbProbe').textContent='TENEN '+(ok?'OK':'BAD '+h.slice(0,120));"], expect:["TENEN OK"], ref:"卡⑧：英文态暗榫底厚偏薄警告必须逐条保留具体数值（榫眼深 29.0、底厚 3.0 mm）并配剖面 SVG，不得只留通用提示或吞掉尺寸/中文残留。" },
{ slug:"woodwork/desk-dimensions", inputs:{height:"170",mon:"24",eyeM:"120"}, expect:["105 cm"], ref:"卡⑦：填实测坐姿眼高 120、24″ 屏，屏心由眼高推出 ≈120−15=105 cm，不得直接沿用 120 或忽略眼高。" },
{ slug:"woodwork/desk-dimensions", inputs:{height:"170",mon:"24",eyeM:"120"}, clicks:["globalThis.TBKit={util:{isEn:function(){return true;}}};calcTool();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('105 cm')>=0&&h.indexOf('eye height − panel height/2')>=0&&h.indexOf('屏幕中心')<0;document.getElementById('__tbProbe').textContent='DSKEN '+(ok?'OK':'BAD '+h.slice(0,120));"], expect:["DSKEN OK"], ref:"卡⑦：英文态屏心由实测眼高推出并标注 16:9/半高假设，说明随语言切换，不得残留中文标签。" },
{ slug:"woodwork/angle-1", inputs:{v0:"35",v1:"20",v4:"45"}, clicks:["calc();var r=__a1Current.map(function(x){return x.join('=');}).join('|');var src=String(__angle_1Export);var ok=r.indexOf('刃口行程 (mm)')>=0&&r.indexOf('板面倒角宽 (mm)')>=0&&src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='A1EXP '+(ok?'OK':'BAD '+r);"], expect:["A1EXP OK"], ref:"第19波：斜切导出读当前有效快照 __a1Current（锯型/角度/厚度/行程/跑偏/补偿/切深），不再读限长历史表；无效快照置 null 阻断下载。" },
{ slug:"woodwork/calculator-calc-15", inputs:{v0:"18",v1:"60",v2:"0.333",v3:"blind",v4:"32",v5:"6"}, clicks:["calc();var r=__c15Current.map(function(x){return x.join('=');}).join('|');var src=String(__calculator_calc_15Export);var ok=r.indexOf('榫厚 (mm)')>=0&&r.indexOf('榫长 (mm)')>=0&&r.indexOf('总有效胶接面 (cm²)')>=0&&src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='C15EXP '+(ok?'OK':'BAD '+r);"], expect:["C15EXP OK"], ref:"第19波：榫头导出读 __c15Current 结构化快照（榫型/输入/榫厚榫长榫宽榫眼深/胶接面积），不再读限长历史表。" },
{ slug:"woodwork/detector-32", inputs:{hcho:"",loadForce:"",stability:"",cycles:""}, clicks:["calc();document.getElementById('__tbProbe').textContent='D32V '+( __d32Valid===false?'OK':'BAD '+__d32Valid);"], expect:["D32V OK"], ref:"第19波：缺项失败态 __d32Valid=false，复制守卫不得把错误提示当报告复制。" },
{ slug:"woodwork/detector-32", inputs:{hcho:"5",loadForce:"100",cycles:"100",stability:"0.05"}, clicks:["calc();document.getElementById('__tbProbe').textContent='D32VF '+( __d32Valid===true&&__d32Pass===false?'OK':'BAD v='+__d32Valid+' p='+__d32Pass);"], expect:["D32VF OK"], ref:"第19波：合法但未达标仍是有效报告（__d32Valid=true），不得因未通过而禁止复制；有效性与演示达标分离。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"",knotSize:"25",width:"150",knotCount:"3",bend:"3"}, clicks:["calc();document.getElementById('__tbProbe').textContent='D37V '+( __d37Valid===false?'OK':'BAD '+__d37Valid);"], expect:["D37V OK"], ref:"第19波：缺项失败态 __d37Valid=false，复制守卫拦截错误提示。" },
{ slug:"woodwork/detector-37", inputs:{moisture:"100",knotSize:"0",width:"150",knotCount:"0",bend:"0"}, clicks:["calc();document.getElementById('__tbProbe').textContent='D37VF '+( __d37Valid===true?'OK':'BAD '+__d37Valid);"], expect:["D37VF OK"], ref:"第19波：判不合格品但输入合法，__d37Valid=true 仍允许复制报告；有效性不绑定等级结论。" },
{ slug:"woodwork/desk-dimensions", inputs:{height:"170",mon:"24"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/woodwork/desk-dimensions.html','utf8');var rec=h.indexOf('chairM:chairRaw, elbowM:elbowRaw, eyeM:eyeRaw')>=0;var clr=h.indexOf(\"var ids=['height','mon','scene','chairM','elbowM','eyeM']\")>=0;document.getElementById('__tbProbe').textContent='DDSNAP '+(rec&&clr?'OK':'BAD rec='+rec+' clr='+clr);"], expect:["DDSNAP OK"], ref:"第19波：历史记录显式保留可选字段空值（椅面/肘高/眼高），回放先清空受控字段再恢复，旧记录缺字段按空值不沿用当前值。" },
{ slug:"woodwork/desk-dimensions", inputs:{height:"20",mon:"24"}, clicks:["calcTool();var c=document.getElementById('dsdChart');var h=String(c.innerHTML);var ok=h.indexOf('已隐藏通用趋势图')>=0&&h.indexOf('canvas')<0;document.getElementById('__tbProbe').textContent='DSDINV '+((ok)?'OK':'BAD h='+h.slice(0,60));"], expect:["DSDINV OK"], ref:"第382批：身高 20 超出 50–300 cm 时，通用趋势图必须清空并提示「输入无效，已隐藏通用趋势图」，不得留下可被误读为当前输入结果的旧曲线。" },
{ slug:"woodwork/analysis-cost-price", inputs:{data:"100,200",ref:"100",warn:"10"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/woodwork/analysis-cost-price.html','utf8');var keep=h.indexOf('out[e.id]=(v==null?\\'\\':v)')>=0;var clr=h.indexOf(\"['data','ref','warn','qty','unit','quoteDate'].forEach\")>=0;document.getElementById('__tbProbe').textContent='ACPSNAP '+(keep&&clr?'OK':'BAD keep='+keep+' clr='+clr);"], expect:["ACPSNAP OK"], ref:"第19波：快照保留可选采购数量/单位/报价日期空串，回放先清空再恢复，旧记录空数量不得沿用当前填入的 10。" }
  );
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
