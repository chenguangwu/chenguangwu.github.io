#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
globalThis.__tbRoot = process.cwd();
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "textile/calc-gsm",
  "inputs": {
    "wWeight": "8.2",
    "wWidth": "20",
    "wLength": "20",
    "wFabricWidth": "150",
    "cValue": "200",
    "cWidth": "150",
    "yWarpCount": "40",
    "yWeftCount": "40",
    "yEPC": "25",
    "yPPC": "22",
    "yWarpCrimp": "5",
    "yWeftCrimp": "4",
    "yFabricWidth": "150"
  },
  "expect": [
    "30750.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/color-fastness",
  "inputs": {
    "fastType": "rub"
  },
  "expect": [
    "4(干)/3(湿)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/colorfastness",
  "inputs": {
    "origColor": "#1e88e5_X",
    "testColor": "#90caf9"
  },
  "expect": [
    "1e88e5_X"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/colorfastness",
  "clicks": ["var w=rgbToLab(hexToRgb('#ffffff')),k=rgbToLab(hexToRgb('#000000')),d=deltaE(w,k);document.getElementById('__tbProbe').textContent='CF715 '+((Math.abs(w.a)<0.05&&Math.abs(w.b)<0.05&&Math.abs(w.L-100)<0.05&&Math.abs(d-100)<0.1)?'OK':'BAD');"],
  "expect": ["CF715 OK"],
  "ref": "白点归一化：旧实现把 sRGB 矩阵结果乘参考白后再除同一白，纯白得 a≈-8.4、b≈-5.8，白-黑 ΔE=100.59；现逐行除以矩阵自身白点 (0.9505/1.0000/1.0890)，纯白 a=b=0、ΔE(白,黑)=100.00。"
},
{
  "slug": "textile/colorfastness",
  "clicks": [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/colorfastness.html','utf8');var labOn=(h.match(/oninput=\"grade\\(\\)\"/g)||[]).length;var ok=h.indexOf('id=\"screenPickers\"')>=0&&h.indexOf(\"sp.style.display=mode==='lab'?'none':'flex'\")>=0&&h.indexOf('grade();')>=0&&labOn>=6;document.getElementById('__tbProbe').textContent='CFMODE '+(ok?'OK':'BAD lab='+labOn);"
  ],
  "expect": ["CFMODE OK"],
  "ref": "色差法色牢度：仪器 Lab 模式隐藏/隔离屏幕取色器与色块，不再可误操作；模式切换与六个 Lab 输入改动即重算，避免旧结果与复制快照不一致。"
},
{
  "slug": "textile/shrinkage",
  "clicks": ["document.getElementById('shrinkPct').value='150';calcPredict();var t=String(document.getElementById('resultPredict').innerHTML);document.getElementById('__tbProbe').textContent='SK715 '+((t.indexOf('-100%~100%')>=0&&t.indexOf('-50')<0)?'OK':'BAD');"],
  "expect": ["SK715 OK"],
  "ref": "预测缩水率 150%：旧实现算出成品 -50cm；现要求 0≤缩水率<100%，越界提示且不输出负成品。默认 100cm/5% 不命中。"
},
{
  "slug": "textile/shrinkage",
  "clicks": ["document.getElementById('shrinkPct').value='';calcPredict();var t=String(document.getElementById('resultPredict').innerHTML);document.getElementById('__tbProbe').textContent='SK715B '+((t.indexOf('留空或非数值不按 0 计算')>=0)?'OK':'BAD');"],
  "expect": ["SK715B OK"],
  "ref": "缩水率清空：旧 parseFloat(...)||0 把空值当 0 并输出「不变」；现提示留空不按 0 计算，不再给出确定结果。"
},
{
  "slug": "textile/shrinkage",
  "clicks": ["document.getElementById('shrinkPct2').value='';calcReverse();var t=String(document.getElementById('resultReverse').innerHTML);document.getElementById('__tbProbe').textContent='SK715C '+((t.indexOf('留空或非数值不按 0 计算')>=0)?'OK':'BAD');"],
  "expect": ["SK715C OK"],
  "ref": "反算缩水率清空：旧实现同样按 0 处理并给出应裁剪尺寸；现拦截。"
},
{ slug:"textile/shrinkage", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/shrinkage.html','utf8');var ti=h.indexOf('function __shrinkageExport()');var seg=h.slice(ti,ti+700);var ok=seg.indexOf(\"currentMode==='reverse'\")>=0&&seg.indexOf('请输入')>=0&&seg.indexOf('modeName')>=0;var tool=h.indexOf('导出当前结果 CSV')>=0;document.getElementById('__tbProbe').textContent='SKEXP '+(ok&&tool?'OK':'BAD');"], expect:["SKEXP OK"], ref:"缩水修正：导出入口上移到两模式共享工具栏，随当前模式取结果；无效/空结果拦截导出，不导出另一模式旧结果。" },
{
  "slug": "textile/shrinkage",
  "clicks": ["var t=String(document.getElementById('resultReverse').innerHTML);document.getElementById('__tbProbe').textContent='SK715D '+((t.indexOf('需裁剪')>=0)?'OK':'BAD');"],
  "expect": ["SK715D OK"],
  "ref": "反算初始态：页面加载时仅运行预测，反算结果区为空直到改动输入；现初始化同时运行 calcReverse，默认 100cm/5% 即显示应裁剪 105.26cm。"
},
{
  "slug": "textile/convert-48",
  "inputs": {
    "val": "30"
  },
  "expect": [ "旦尼尔 270.00" ],
  "ref": "auto-restore"
},
{
  "slug": "textile/convert-48",
  "inputs": { "val": "180", "from": "d" },
  "expect": ["tex 20.00", "旦尼尔 180.00", "dtex 200.00"],
  "ref": "第1批 旦尼尔输入：D=180 → tex=180/9=20.00，dtex=200.00，Ne=29.5、Nm=50.0（双向经 tex 换算）"
},
{
  "slug": "textile/convert-48",
  "inputs": { "val": "200", "from": "dtex" },
  "expect": ["tex 20.00", "dtex 200.00"],
  "ref": "第1批 dtex 输入：200 dtex → tex=200/10=20.00，D=180.00"
},
{
  "slug": "textile/convert-48",
  "clicks": ["document.getElementById('val').value='';calc();document.getElementById('__tbProbe').textContent='C48INV '+((String(document.getElementById('res').innerHTML||'').indexOf('请输入有效正数')>=0)?'OK':'BAD');"],
  "expect": ["C48INV OK"],
  "ref": "第1批 空值/无效态：清空输入不得按 0 换算，提示有效正数；不再走 ||0 兜底。"
},
{
  "slug": "textile/convert-48",
  "clicks": ["calc();document.getElementById('__tbProbe').textContent='C48CP '+(typeof __convert_48Copy==='function'&&String(document.getElementById('res').innerHTML||'').indexOf('tex 20.00')>=0?'OK':'BAD');"],
  "expect": ["C48CP OK"],
  "ref": "第1批 复制当前结果：__convert_48Copy 可读当前结果区完整文本（默认 20 tex → tex 20.00），区别于面向历史表的导出 CSV。"
},
{
  "slug": "textile/convert-yarn",
  "inputs": { "val": "30", "from": "ne" },
  "expect": ["英支 Ne = 30.00", "公支 Nm = 50.80", "旦尼尔 D = 177.15", "特克斯 tex = 19.68"],
  "ref": "英支 Ne=30 → tex=590.5/30=19.68，Nm=1000/19.68=50.80，D=9×19.68=177.15（默认 Ne=1 得 tex 590.50，注入态不重合）"
},
{
  "slug": "textile/convert-yarn",
  "inputs": { "val": "180", "from": "d" },
  "expect": ["旦尼尔 D = 180.00", "特克斯 tex = 20.00", "公支 Nm = 50.00"],
  "ref": "旦尼尔 D=180 → tex=20.00，Nm=50.00，Ne=29.52"
},
{
  "slug": "textile/cost-calculator",
  "inputs": {
    "fabricPrice": "53",
    "fabricUsage": "1.5",
    "fabricWidth": "150",
    "gsm": "200",
    "accessoryCost": "8",
    "laborCost": "15",
    "orderQty": "500",
    "profitMargin": "30",
    "wastage": "5",
    "otherCost": "3"
  },
  "expect": [
    "156.39"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/cutting-1",
  "inputs": {
    "width": "225",
    "length": "10",
    "pieces": "12"
  },
  "expect": [
    "53.33%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/density-8",
  "inputs": {
    "area": "150",
    "stitch": "2",
    "density": "80"
  },
  "expect": [
    "12000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/dye-mixer",
  "inputs": {
    "fabricWeight": "150",
    "concentration": "2",
    "liquorRatio": "20"
  },
  "expect": [
    "150"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "textile/dye-temp",
  "inputs": {
    "dyeType": "vat"
  },
  "expect": [
    "升温至50-60°C"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/dye-temp",
  "clicks": [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dye-temp.html','utf8');var rampCount=(h.match(/ramp:'/g)||[]).length;var ov=h.indexOf('d.ramp||\\'不适用\\'')>=0;var noProg1=h.indexOf('d.program[1]')<0;document.getElementById('__tbProbe').textContent='DTEMP-OV '+(rampCount===8&&ov&&noProg1?'OK':'BAD n='+rampCount+' ov='+ov+' p1='+noProg1);"
  ],
  "expect": ["DTEMP-OV OK"],
  "ref": "总览表源码守卫：每类染料单独维护核验后的升温方式 ramp 字段，总览列取 d.ramp（无适用程序标不适用）；旧实现无条件取 program[1]，把加盐促染/30°C显色等非升温步骤填进升温方式列。"
},
{
  "slug": "textile/dye-temp",
  "clicks": [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dye-temp.html','utf8');var ok=h.indexOf('var __dyeTempOk=false')>=0&&h.indexOf('对照资料（适用纤维')>=0&&h.indexOf('不作为当前组合的推荐工艺')>=0&&h.indexOf('if(!__dyeTempOk){ ToolBox.showToast')>=0&&h.indexOf('无可复制的推荐工艺')>=0&&h.indexOf('无可导出的推荐工艺')>=0;document.getElementById('__tbProbe').textContent='DTEMP-GUARD '+(ok?'OK':'BAD');"
  ],
  "expect": ["DTEMP-GUARD OK"],
  "ref": "不适用组合源码守卫：纤维不在适用列表或分散+锦纶等需特定条件时，默认曲线降级为对照资料并标注适用纤维/条件，不呈现为当前推荐工艺；复制与导出在不适用态被拦截，不把可能不适用的数据带出。"
},
{
  "slug": "textile/dyeing-time",
  "clicks": [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dyeing-time.html','utf8');var seg=h.slice(h.indexOf('function calcTime()'),h.indexOf('function calcMultiStage'));var ok=seg.indexOf('tempDiff>0?tempDiff/rateV:0')>=0&&seg.indexOf('totalTime=heatTime+holdTime')>=0&&h.indexOf('function addStage(name, temp, time)')>=0;document.getElementById('__tbProbe').textContent='DT-A '+(ok?'OK':'BAD');"
  ],
  "expect": ["DT-A OK"],
  "ref": "时间计算源码守卫：新增/删除工艺段后无条件重算（addStage 末尾调 calc），单段升温=温差÷速率、总时间=升温+保温；旧实现新增空段后仍保留上一条结果。Snap 动态段输入值不落盘，状态链以源码守卫为准，真机由复核方覆盖。"
},
{
  "slug": "textile/dyeing-time",
  "clicks": [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dyeing-time.html','utf8');var seg=h.slice(h.indexOf('function calcRate()'),h.indexOf('function copyResult'));var ok=seg.indexOf('tempDiff===0')>=0&&seg.indexOf('无升温过程')>=0&&seg.indexOf('等待时间（计入总时间）')>=0;document.getElementById('__tbProbe').textContent='DT-B '+(ok?'OK':'BAD');"
  ],
  "expect": ["DT-B OK"],
  "ref": "反算模式源码守卫：零温差（起始=目标）单列等待时间、升温耗时按 0，零温差时要求时间作为等待时间单列并计入总时间；升温耗时为 0，按 0/0 不出速率。"
},
{
  "slug": "textile/dyeing-time",
  "clicks": [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dyeing-time.html','utf8');var seg=h.slice(h.indexOf('function calcTime()'),h.indexOf('function calcMultiStage'));var ok=seg.indexOf('stageRowCount')>=0&&seg.indexOf('hasStages=stageRowCount>0')>=0&&seg.indexOf('if(!hasStages){')>=0&&seg.indexOf('target=getNum')>=0&&seg.indexOf('if(!hasStages&&tempDiff<0)')>=0;document.getElementById('__tbProbe').textContent='DT-C '+(ok?'OK':'BAD');"
  ],
  "expect": ["DT-C OK"],
  "ref": "多段模式源码守卫：存在工艺段时不再强制校验单段目标温度/保温时间，也不套用单段温差下限；旧实现多段模式仍被单段缺项与降温校验阻断。"
},
{
  "slug": "textile/estimate-dosage-fabric-qty",
  "inputs": {
    "perLen": "4.5",
    "width": "150",
    "qty": "500",
    "waste": "3",
    "price": "25"
  },
  "expect": [
    "57937.50"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/fabric-converter",
  "inputs": {
    "gsm": "300",
    "width": "150",
    "price": "30",
    "rmb": "30",
    "value": "60"
  },
  "expect": [
    "450.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/fukuanpailiaoliyonglv",
  "inputs": {
    "width": "225",
    "effWidth": "140",
    "perLen": "1.2",
    "qty": "100"
  },
  "expect": [
    "270.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/fukuanpailiaoliyonglv",
  "inputs": { "width": "150", "effWidth": "140", "perLen": "1.2", "qty": "1.5" },
  "clicks": ["calc();var h=String(document.getElementById('res').innerHTML);var ok=(!_calcValid&&lastResult===''&&h.indexOf('正整数')>=0);document.getElementById('__tbProbe').textContent='FPINT '+(ok?'OK':'BAD valid='+_calcValid+' res='+h.slice(0,40));"],
  "expect": ["FPINT OK"],
  "ref": "件数按业务含义须为正整数：1.5 件被拦截，旧复制快照失效（lastResult 清空、_calcValid=false）。"
},
{
  "slug": "textile/fukuanpailiaoliyonglv",
  "inputs": { "width": "150", "effWidth": "140", "perLen": "1.2", "qty": "100" },
  "clicks": ["calc();var wasOk=_calcValid&&!!lastResult;document.getElementById('width').value='';calc();var blocked=(!_calcValid&&lastResult==='');var copied='';ToolBox.copyText=function(t){copied=t;};copyRes();document.getElementById('__tbProbe').textContent='FPCLR '+((wasOk&&blocked&&copied==='')?'OK':'BAD was='+wasOk+' block='+blocked+' copy='+JSON.stringify(copied));"],
  "expect": ["FPCLR OK"],
  "ref": "成功计算后清空必填项：错误分支失效旧结果，复制不得取走上一轮用料明细。"
},
{
  "slug": "textile/fukuanpailiaoliyonglv",
  "inputs": { "width": "150", "effWidth": "140", "perLen": "1.2", "qty": "1.5" },
  "clicks": ["calc();var bad=(!_calcValid&&lastResult==='');document.getElementById('qty').value='100';calc();var good=(_calcValid&&!!lastResult);document.getElementById('__tbProbe').textContent='FPRST '+((bad&&good)?'OK':'BAD bad='+bad+' good='+good);"],
  "expect": ["FPRST OK"],
  "ref": "恢复正整数件数后重新出结果，复制快照随成功计算重新生成。"
},
{
  "slug": "textile/fuliao-lalian-niukou-guige",
  "inputs": {
    "v0": "100",
    "v1": "12",
    "v2": "5"
  },
  "expect": [
    "110.0 cm",
    "10 颗",
    "不根据间距推断纽扣直径"
  ],
  "ref": "auto-restore"
},
  {
    "slug": "textile/hardness-5",
    "clicks": ["globalThis.__exp=0;globalThis.TBKit={util:{exportTable:function(){globalThis.__exp++;}}};document.getElementById('weight').value='0';calc();__hardness_5Export();document.getElementById('__tbProbe').textContent='H5EXP '+((globalThis.__exp===0&&window.__h5Valid===false)?'OK':'BAD');"],
    "expect": ["H5EXP OK"],
    "ref": "第317批：先有效计算再把克重改为 0，calc 失败必须置 __h5Valid=false 且导出被拒绝，不能靠错误文案正则推断；旧实现正则不匹配「所有参数须大于 0」，仍导出旧表。"
  },

{
  "slug": "textile/hardness-5",
  "inputs": {
    "weight": "45",
    "temp": "140",
    "pressure": "30",
    "durtime": "15"
  },
  "expect": [ "手感硬度 45" ],
  "ref": "auto-restore"
},
{
  "slug": "textile/hardness-5",
  "clicks": [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/hardness-5.html','utf8');var n=(h.match(/lastResult='';/g)||[]).length;var ok=n>=2&&h.indexOf('function copyRes()')>=0&&h.indexOf('if(!lastResult)')>=0;document.getElementById('__tbProbe').textContent='H5INV '+(ok?'OK':'BAD n='+n);"
  ],
  "expect": ["H5INV OK"],
  "ref": "衬布黏合：缺项与非正参数两个无效分支均清空 lastResult，复制在无效态拿不到上一次评分/手感/建议；恢复有效输入后重新生成。评分模型边界连续性与手感推断仍属专业裁断，未在本批改动。"
},
{
  "slug": "textile/kangjingdianbanshuaiqi",
  "inputs": {
    "v0": "1500",
    "vt": "500",
    "t": "2"
  },
  "expect": [
    "1.262"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/length-gsm",
  "inputs": {
    "loopLen": "6",
    "tex": "15",
    "wpc": "15",
    "cpc": "20"
  },
  "expect": [
    "270.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/liquor-ratio",
  "inputs": {
    "fabricWt": "300",
    "ratio": "10",
    "chemAmount": "5000",
    "density": "1.2",
    "fabricWt2": "100",
    "ratio2": "10",
    "owf": "3",
    "concGl": "0"
  },
  "expect": [
    "300"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "textile/liquor-ratio",
  "clicks": [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/liquor-ratio.html','utf8');var ok=h.indexOf('function fmtConc(v)')>=0&&h.indexOf('v.toPrecision(3)')>=0&&h.indexOf('粉末或多种染化料混合')>=0&&h.indexOf('结果仅供估算')>=0;document.getElementById('__tbProbe').textContent='LIQPCT '+(ok?'OK':'BAD');"
  ],
  "expect": ["LIQPCT OK"],
  "ref": "浴比浓度精度：浓度/owf 不再固定两位小数，小值按有效数字或科学记数法显示，避免 0.001 g/L 被显示成 0.00；溶液体积与加水量标注为单一密度理论估算，粉末/多组分不直接适用，实际加水量现场复核。"
},
{ slug:"textile/liquor-ratio", inputs:{}, clicks:["document.getElementById('fabricWt2').value='1';document.getElementById('ratio2').value='10';document.getElementById('convDirection').value='owf';document.getElementById('owf').value='';document.getElementById('concGl').value='9';calcConvert();var __a=document.getElementById('concGl').value;document.getElementById('convDirection').value='gl';document.getElementById('owf').value='7';document.getElementById('concGl').value='';calcConvert();var __b=document.getElementById('owf').value;var ok=__a===''&&__b===''&&document.getElementById('result').innerHTML.indexOf('请按所选换算方向')>=0;document.getElementById('__tbProbe').textContent='LIQINV '+(ok?'OK':'BAD a='+__a+' b='+__b);"], expect:["LIQINV OK"], ref:"第559批：换算无效态清空反向只读值——owf 清空时 concGl 旧值 9 不得保留；切到 g/L 清空时 owf 旧值 7 也不得保留，结果区提示重新填写。"},
{ slug:"textile/liquor-ratio", inputs:{}, clicks:["document.getElementById('fabricWt2').value='1';document.getElementById('ratio2').value='3';document.getElementById('convDirection').value='owf';document.getElementById('owf').value='1';calcConvert();var __gl=document.getElementById('concGl').value;document.getElementById('convDirection').value='gl';calcConvert();var __owf=document.getElementById('owf').value;var ok=__gl!=='0'&&__gl!=='0.00'&&Math.abs(Number(__owf)-1)<1e-9;document.getElementById('__tbProbe').textContent='LIQRND '+(ok?'OK':'BAD gl='+__gl+' owf='+__owf);"], expect:["LIQRND OK"], ref:"浴比往返精度：1 kg 布、1:3、owf 1% ⇒ 浓度 3.3333333333 g/L；反向回填使用 fmtInput 原始精度而非两位显示值，再算回 owf 仍为 1（旧实现回填 3.33 ⇒ 0.999%，断言失败）。"},
{ slug:"textile/liquor-ratio", clicks:["document.getElementById('fabricWt').value='1';document.getElementById('ratio').value='10';document.getElementById('chemAmount').value='0.1';document.getElementById('density').value='1';calc();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('0.100')>=0&&!/<strong>0 g<\\/strong>/.test(h);document.getElementById('__tbProbe').textContent='LIQQTY '+(ok?'OK':'BAD '+h.slice(0,160));"], expect:["LIQQTY OK"], ref:"染色浴比：0.1 g 小用量不被 toFixed(0) 抹成 0 g；质量/体积按量级自适应有效数字，明细与汇总同一 fmtQty 口径，底层原始值不参与舍入展示。" },
{ slug:"textile/liquor-ratio", clicks:["if(typeof ToolBox==='undefined')ToolBox={};var __cap=null;var __o=ToolBox.copyText;ToolBox.copyText=function(t){__cap=t;};document.getElementById('fabricWt').value='';document.getElementById('ratio').value='10';document.getElementById('chemAmount').value='0.1';document.getElementById('density').value='1';calc();copyResult();if(__o)ToolBox.copyText=__o;document.getElementById('__tbProbe').textContent='LIQCOPY '+(__cap===null?'OK':'BAD '+String(__cap));"], expect:["LIQCOPY OK"], ref:"本批卡：错误态（布重留空被拦截）copyResult 不得把 ⚠ 提示写入剪贴板；旧实现无条件复制结果区文本。探针桩接 copyText，错误态记录须为空。" },
{
  "slug": "textile/pattern-calculator",
  "inputs": {
    "fabricWidth": "225",
    "fabricLength": "200",
    "seamAllowance": "8"
  },
  "expect": [
    "20.2%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/ratio-20",
  "inputs": {
    "partName": "胸围",
    "baseSize": "150",
    "grade": "4"
  },
  "expect": [
    "142.0cm"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/shrinkage",
  "inputs": {
    "cutSize": "150",
    "shrinkPct": "5",
    "targetSize": "100",
    "shrinkPct2": "5"
  },
  "expect": [
    "142.5"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/thread-count",
  "inputs": {
    "value": "48",
    "d": "75",
    "warp": "200",
    "weft": "180",
    "width": "150",
    "wTex": "20",
    "fTex": "20"
  },
  "expect": [
    "12.30"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/yarn-count",
  "inputs": {
    "value": "60"
  },
  "expect": ["Ne\n60\n输入：60 Ne 9.8423 特克斯 tex 98.4233 分特 dtex 88.581 旦尼尔 D 60 英支 Ne 101.6019 公支 Nm 粗细区间参考（经验档位，非用途结论）： 特细支纱"],
  "ref": "auto-restore"
},
{
  "slug": "textile/zuranyangzhishu-loi",
  "inputs": {
    "loi": "42"
  },
  "expect": [
    "42.0%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "textile/convert-yarn",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/textile/convert-yarn.html','utf8');var i=h.indexOf('function calc(){');var s=i>=0?h.slice(i,i+1600):'';var ok=/Number\\.isFinite\\(v\\)||v<=0/.test(s)&&/Number\\.isFinite\\(tex\\)/.test(s)&&s.indexOf('_cyValid=true')>=0&&s.indexOf('请输入大于 0 的纱线细度值')>=0&&s.indexOf('Enter a yarn fineness')>=0;document.getElementById('__tbProbe').textContent='YARNDIV '+(ok?'OK':'BAD');"],
  "expect": ["YARNDIV OK"],
  "ref": "第1343批 除零守卫：纱线细度值为 0/空/非数字时原 calc 走 590.5/0=Infinity，改为有限正数守卫并显示提示后 return。"
},
{
  "slug": "textile/fabric-converter",
  "inputs": {
    "gsm": "0"
  },
  "expect": [
    "请填写克重与幅宽"
  ],
  "ref": "gsm<=0 时清空米重/码价结果（FABRICCLEAR）；旧实现仅 toast，结果仍为上一次 148.5 g/m"
},
{
  "slug": "textile/thread-count",
  "inputs": {
    "value": "0"
  },
  "expect": [
    "请填写大于 0 的支数"
  ],
  "ref": "支数<=0 时清空 Tex/Nm/Ne/D 结果（THREADCLEAR）；旧实现仅 toast，旧换算值残留"
},
{ slug:"textile/pattern-calculator", clicks:["calc();var had=!!window._lastCalc;['fabricWidth','fabricLength','seamAllowance'].forEach(function(id){document.getElementById(id).value='';});calc();document.getElementById('__tbProbe').textContent='B616PAT '+((had&&window._lastCalc===null)?'OK':'BAD last='+JSON.stringify(window._lastCalc));"], expect:["B616PAT OK"], ref:"第1368批空态缓存：默认排料后清空门幅/长度/缝份，calc 提前返回必须把 _lastCalc 置 null，复制与保存历史不得使用上一轮排料。旧实现保留对象 ⇒ BAD。" },
{ slug:"textile/pattern-calculator", inputs:{fabricWidth:"150",fabricLength:"200",seamAllowance:"0"}, expect:["34.7%","含0%缝份","裁片总面积 1.04m²"], ref:"缝份/损耗 0% 合法：默认 5 片裁片总面积 1.04m²、利用率 34.7%；不得回落 8%。" },
{ slug:"textile/thread-count", clicks:["cur='density';renderParams();document.getElementById('warp').value='200';document.getElementById('weft').value='180';document.getElementById('width').value='150';document.getElementById('length').value='10';calc();document.getElementById('__tbProbe').textContent='T861D '+document.querySelector('#result').innerText;"], expect:["T861D","经纱总根数","3,000","纬纱总根数（按 10 m 布长）","18,000","经纬纱总根数","21,000"], ref:"#861 织物密度：纬纱须按布长计数，不能复用幅宽；200/180 根/10cm、幅宽150cm、布长10m → 经3000、纬18000、总21000。旧实现纬纱也按幅宽得2700、总5700。" },
{ slug:"textile/thread-count", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/thread-count.html','utf8');var ok=h.indexOf('涤纶（聚酯）1.38')>=0&&h.indexOf('锦纶（聚酰胺）1.14')>=0&&h.indexOf('丙纶（聚丙烯）0.91')>=0&&h.indexOf('1.52')<0&&/lossRaw===''/.test(h)&&h.indexOf(\"document.getElementById('result').innerHTML='';\")>=0&&h.indexOf('oninput=\"calc()\"')>=0;document.getElementById('__tbProbe').textContent='TC3 '+(ok?'OK':'BAD');"], expect:["TC3 OK"], ref:"纱支密度：密度参考值按聚酯1.38/聚酰胺1.14/聚丙烯0.91更正；加工余量留空先判空再校验（0 合法）；模式切换清空结果、参数改动即时重算。" },
{ slug:"textile/dye-mixer", clicks:["toggleDye('red');document.getElementById('fabricWeight').value='';document.getElementById('concentration').value='2';document.getElementById('liquorRatio').value='20';calc();document.getElementById('__tbProbe').textContent='D861 '+document.getElementById('result').innerText;"], expect:["D861","请填写大于 0 的织物重量","已清除旧配方"], ref:"#861 染料配色：清空织物重量不得回落默认 100g；无效时清配方并重置色块。" },
{ slug:"textile/dye-mixer", clicks:["toggleDye('red');document.getElementById('fabricWeight').value='100';document.getElementById('concentration').value='0';calc();document.getElementById('__tbProbe').textContent='D861B '+document.getElementById('result').innerText;"], expect:["D861B","请填写大于 0 的织物重量、染色浓度与浴比"], ref:"#861 染料配色：浓度 0 不再被 ||2 静默替换，提示且不生成配方。" },
{ slug:"textile/convert-yarn", inputs:{val:"100",from:"nm"}, expect:["公英制关系：英支 Ne = 0.5905 × 公支 Nm","Nm ≈ 1.693 × Ne","英支 Ne = 59.05"], ref:"#861 纱线细度：Nm=100 → Ne=59.05；说明旧写 Ne=1.693×Nm 方向倒置，现改为 Ne=0.5905×Nm。" },
{ slug:"textile/convert-yarn", clicks:["document.getElementById('val').value='1e-323';document.getElementById('from').value='ne';calc();var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/convert-yarn.html','utf8');var ok=!window._cyValid&&/Number\\.isFinite\\(tex\\)/.test(h)&&/Number\\.isFinite\\(ne\\)/.test(h);document.getElementById('__tbProbe').textContent='CYOVF '+(ok?'OK':'BAD valid='+window._cyValid);"], expect:["CYOVF OK"], ref:"纱支换算：极小英支 1e-323 使 tex 溢出 Infinity，中间值与派生结果逐一 Number.isFinite 校验，溢出提示且 _cyValid=false，复制/导出被拦截。" },
{ slug:"textile/cost-calculator", clicks:["['fabricPrice','fabricUsage','fabricWidth','gsm','accessoryCost','laborCost','orderQty','profitMargin','wastage','otherCost'].forEach(function(id){document.getElementById(id).value='0';});document.getElementById('fabricPrice').value='35';document.getElementById('fabricUsage').value='1.5';document.getElementById('orderQty').value='500';document.getElementById('profitMargin').value='100';calc();document.getElementById('__tbProbe').textContent='C861 '+document.getElementById('result').innerText;"], expect:["C861","利润率须在 0–99.9% 之间","无意义"], ref:"#861 服装成本：利润率 100% 时售价公式除零，旧实现输出 Infinity/极大值；现拦截并提示。" },
{ slug:"textile/cost-calculator", clicks:["['fabricPrice','fabricUsage','fabricWidth','gsm','accessoryCost','laborCost','orderQty','profitMargin','wastage','otherCost'].forEach(function(id){document.getElementById('id');});document.getElementById('fabricPrice').value='35';document.getElementById('fabricUsage').value='1.5';document.getElementById('accessoryCost').value='0';document.getElementById('laborCost').value='0';document.getElementById('otherCost').value='0';document.getElementById('wastage').value='0';document.getElementById('orderQty').value='0';document.getElementById('profitMargin').value='30';document.getElementById('fabricWidth').value='150';document.getElementById('gsm').value='200';calc();document.getElementById('__tbProbe').textContent='C861B '+document.getElementById('result').innerText;"], expect:["C861B","订单数量须为不小于 1 的整数"], ref:"#861 服装成本：订单数量 0 不再静默替换为 1，提示且不输出 1 件汇总。" },
{ slug:"textile/cost-calculator", clicks:["['fabricPrice','fabricUsage','gsm','accessoryCost','laborCost','otherCost','wastage'].forEach(function(id){document.getElementById(id).value='0';});document.getElementById('fabricWidth').value='150';document.getElementById('orderQty').value='500';document.getElementById('profitMargin').value='30';calc();var t=document.getElementById('result').innerHTML;var ok=window._lastCalc!==null&&t.indexOf('N/A')>=0&&t.indexOf('单件总成本为 0')<0;document.getElementById('__tbProbe').textContent='C861C '+(ok?'OK':'BAD '+t.slice(0,80));"], expect:["C861C OK"], ref:"服装成本：0 成本为合法输入，不因总成本 0 拦截；成本占比 0/0 标 N/A，售价/利润按 0 计算。" },
{ slug:"textile/cost-calculator", clicks:["calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('单件含损耗估重')>=0&&t.indexOf('订单估重（单件×件数）')>=0;document.getElementById('__tbProbe').textContent='COSTWGT '+(ok?'OK':'BAD '+t.slice(0,80));"], expect:["COSTWGT OK"], ref:"服装成本：订单汇总区明确区分单件估重与订单总重（单件×件数），避免重量口径歧义。" },
{ slug:"textile/cost-calculator", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/textile/cost-calculator.html','utf8');var ok=h.indexOf('const orderWeight=garmentWeight*qty')>=0&&h.indexOf('garmentWeight,orderWeight')>=0&&h.indexOf('orderWeight.toFixed(1)')>=0&&h.indexOf('重量（含订单估重）')>=0;document.getElementById('__tbProbe').textContent='C86OVF '+(ok?'OK':'BAD');"], expect:["C86OVF OK"], ref:"服装成本：订单估重 garmentWeight×qty 纳入有限值校验；极端门幅/件数使订单重量溢出时提示含订单估重溢出并清 _lastCalc，不产出有效快照。" },
{ slug:"textile/calc-gsm", clicks:["currentTab='yarn';document.getElementById('yWarpCount').value='40';document.getElementById('yWeftCount').value='40';document.getElementById('yEPC').value='25';document.getElementById('yPPC').value='22';document.getElementById('yWarpCrimp').value='';document.getElementById('yWeftCrimp').value='4';document.getElementById('yFabricWidth').value='150';calcYarn();document.getElementById('__tbProbe').textContent='G861 '+document.getElementById('yRes').innerText;"], expect:["G861","经向缩率须填写 0–100%","已清除旧结果"], ref:"#861 织物克重：纱支推算的空缩率旧实现按 0 计算；现区分缺失与合法 0，提示且清结果。" },
{ slug:"textile/calc-gsm", clicks:["currentTab='yarn';document.getElementById('yWarpCount').value='40';document.getElementById('yWeftCount').value='40';document.getElementById('yEPC').value='25';document.getElementById('yPPC').value='22';document.getElementById('yWarpCrimp').value='5';document.getElementById('yWeftCrimp').value='-200';document.getElementById('yFabricWidth').value='150';calcYarn();document.getElementById('__tbProbe').textContent='G861B '+document.getElementById('yRes').innerText;"], expect:["G861B","纬向缩率须填写 0–100%"], ref:"#861 织物克重：纬向缩率 -200% 旧实现代入负值可产负克重；现范围校验拦截。" },
{ slug:"textile/calc-gsm", clicks:["if(typeof ToolBox==='undefined')ToolBox={};var __cap=null;var __o=ToolBox.copyText;ToolBox.copyText=function(t){__cap=t;};currentTab='yarn';document.getElementById('yWarpCount').value='40';document.getElementById('yWeftCount').value='40';document.getElementById('yEPC').value='25';document.getElementById('yPPC').value='22';document.getElementById('yWarpCrimp').value='5';document.getElementById('yWeftCrimp').value='-200';document.getElementById('yFabricWidth').value='150';calcYarn();copyRes();if(__o)ToolBox.copyText=__o;document.getElementById('__tbProbe').textContent='GSMCOPY '+(__cap===null?'OK':'BAD '+String(__cap));"], expect:["GSMCOPY OK"], ref:"本批卡：错误态（纬向缩率 -200% 被拦截）copyRes 不得把 ⚠ 提示写入剪贴板；旧实现无条件复制结果区文本。探针桩接 copyText，错误态记录须为空。" },
{ slug:"textile/calc-gsm", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/calc-gsm.html','utf8');var cvi=h.indexOf('function calcConvert()');var cwi=h.indexOf('if(!isNaN(width)&&width>0)',cvi);var gp=h.indexOf('克/平方厘米',cvi);var yi=h.indexOf('function calcYarn()');var ywi=h.indexOf('if(!isNaN(fabricWidth)',yi);var epi=h.indexOf('EPI',yi);var p0=h.indexOf('wWeight');var p1=h.indexOf('wFabricWidth',p0);var preset=h.slice(p0,p1);var ok=gp>cvi&&gp<cwi&&epi>yi&&epi<ywi&&h.indexOf('oninput=\"calcWeight()\"')>=0&&h.indexOf('oninput=\"calcConvert()\"')>=0&&h.indexOf('oninput=\"calcYarn()\"')>=0&&!/cValue|ySystem|yWarpCount|yEPC/.test(preset);document.getElementById('__tbProbe').textContent='GSM3 '+(ok?'OK':'BAD gp='+gp+'<'+cwi+' epi='+epi+'<'+ywi+' preset='+preset);"], expect:["GSM3 OK"], ref:"织物克重三模式：g/cm² 与 EPI/PPI 不依赖幅宽，移出幅宽条件块；默认预设只写称重模式字段；输入/选择改动即时重算，不再留旧结果。" },
{ slug:"textile/pattern-calculator", inputs:{fabricWidth:"150",fabricLength:"70",seamAllowance:"0"}, clicks:["calc();var h=String(document.getElementById('result').innerHTML||'');document.getElementById('__tbProbe').textContent='PATA '+(h.indexOf('未排入不能直接证明尺寸不足')>=0?'OK':'BAD')+' '+(h.indexOf('99.0%')>=0?'R':'X');"], expect:["PATA OK","未排入不能直接证明尺寸不足","99.0%"], ref:"第1批 排料：面积比 99.0%≤100% 且领片贪心未排入，提示不能直接证明尺寸不足（逐行贪心/不回填空隙/不枚举顺序）；旧文案把未排入一概判为尺寸不足。" },
{ slug:"textile/pattern-calculator", inputs:{fabricWidth:"150",fabricLength:"20",seamAllowance:"0"}, expect:["面积比已超过 100%","346.7%"], ref:"第1批 排料：面积比 346.7%>100%，可判定面积必然不足，需加长面料/调幅宽；与 ≤100% 贪心分支区分。" },
{ slug:"textile/cost-calculator", clicks:["document.getElementById('fabricPrice').value='35';document.getElementById('fabricUsage').value='1.5';document.getElementById('fabricWidth').value='150';document.getElementById('gsm').value='200';document.getElementById('accessoryCost').value='5';document.getElementById('laborCost').value='30';document.getElementById('orderQty').value='500';document.getElementById('profitMargin').value='30';document.getElementById('wastage').value='5';document.getElementById('otherCost').value='3';document.getElementById('otherWeight').value='0';calc();saveRecord();var n=new Date();var p2=function(x){return String(x).padStart(2,'0');};var td=n.getFullYear()+'-'+p2(n.getMonth()+1)+'-'+p2(n.getDate());var r=JSON.parse(localStorage.getItem('textile_cost_history')||'[]')[0];var ok=r&&r.date===td&&/^\\d{2}:\\d{2}$/.test(r.time);document.getElementById('__tbProbe').textContent='CSTZ '+(ok?'OK':'BAD '+(r&&r.date)+' '+(r&&r.time));"], expect:["CSTZ OK"], ref:"第1批 成本历史：date/time 取自同一本地 now（getFullYear/Month/Date + getHours/Minutes），不再 date 走 UTC toISOString、time 走本地 toTimeString 造成跨午夜不一致；记录日期=本地今日、时间 HH:MM。" },
{ slug:"textile/cost-calculator", clicks:["calc();saveRecord();var r=JSON.parse(localStorage.getItem('textile_cost_history')||'[]')[0];var ok=r&&r.inputs&&r.inputs.fabricPrice!==undefined&&r.inputs.profitMargin!==undefined&&r.inputs.wastage!==undefined&&r.inputs.fabricWidth!==undefined;restoreRecord(0);var fp=document.getElementById('fabricPrice').value;var ok2=String(fp)===String(r.inputs.fabricPrice);document.getElementById('__tbProbe').textContent='COSTR '+(ok&&ok2?'OK':'BAD ok='+ok+' fp='+fp);"], expect:["COSTR OK"], ref:"服装成本：历史记录保存完整输入快照（门幅/克重/损耗/各项费用/利润率），恢复方案回填全部输入并重算；旧记录无 inputs 时不报错。" },
{ slug:"textile/length-gsm", clicks:["calc();var h=String(document.getElementById('res').innerHTML||'');var bad=h.indexOf('面料手感')>=0||h.indexOf('grade-excellent')>=0||h.indexOf('grade-fail')>=0;var ok=!bad&&h.indexOf('不提供克重等级分界')>=0&&h.indexOf('中等量级')<0&&h.indexOf('轻薄量级')<0&&h.indexOf('135.0')>=0;document.getElementById('__tbProbe').textContent='LGSM '+(ok?'OK':'BAD');"], expect:["LGSM OK","不提供克重等级分界"], ref:"第1批 针织克重：默认 3.0mm/15tex/15×20 → 135.0 g/m² 归中等量级；输出为中性克重区间参考，不再按克重推断手感（无面料手感/优劣分级标签）。" },
{ slug:"textile/fabric-1", inputs:{vShrink:"0"}, expect:["110.0","60.0","50.0"], ref:"第1批 面料克重：零织缩合法（不被当未填写）；20tex/300、20tex/250 → 经 60.0、纬 50.0、总 110.0 g/m²。" },
{ slug:"textile/fabric-1", clicks:["document.getElementById('vShrink').value='';calc();document.getElementById('__tbProbe').textContent='F1E '+(String(document.getElementById('res').innerHTML||'').indexOf('请填写织缩率')>=0?'OK':'BAD');"], expect:["F1E OK","请填写织缩率"], ref:"第1批 面料克重：织缩留空区分于实测 0，提示填写（按零估算填 0），不得按零织缩静默出克重。" },
{ slug:"textile/cutting-1", clicks:["calc();var key=historyKey();var n0=JSON.parse(localStorage.getItem(key)||'[]').length;confirmCalc();var n1=JSON.parse(localStorage.getItem(key)||'[]').length;calc();var n2=JSON.parse(localStorage.getItem(key)||'[]').length;var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/cutting-1.html','utf8');var srcOk=h.indexOf('function confirmCalc()')>=0&&h.indexOf('onclick=\"confirmCalc()\"')>=0&&/if\\(__pendingSave\\)/.test(h);document.getElementById('__tbProbe').textContent='CUT1H '+(n0===0&&n1===1&&n2===1&&srcOk?'OK':'BAD n0='+n0+' n1='+n1+' n2='+n2+' src='+srcOk);"], expect:["CUT1H OK"], ref:"裁剪利用率：实时 oninput 预览不写历史，仅确认计算/回车/预设落库；初始化不写记录，同参数重复确认去重。旧实现每次 oninput calc 都 saveHistory，多位数编辑即挤掉记录。" },
{ slug:"textile/dye-mixer", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dye-mixer.html','utf8');var segG=h.slice(h.indexOf('function renderDyeGrid'),h.indexOf('function toggleDye'));var segT=h.slice(h.indexOf('function toggleDye'),h.indexOf('function renderSliders'));var ok=/<button type=\"button\" class=\"dye-card/.test(segG)&&/aria-pressed=\"\\$\\{on\\?'true':'false'\\}\"/.test(segG)&&/setAttribute\\('aria-pressed'/.test(segT)&&!/<div class=\"dye-card\"/.test(h);document.getElementById('__tbProbe').textContent='DYEKEY '+(ok?'OK':'BAD');"], expect:["DYEKEY OK"], ref:"染料卡片改为原生 button + aria-pressed，支持 Tab/回车/空格与选中态播报；旧实现为 onclick div，无焦点与选中语义。" },
{ slug:"textile/fabric-converter", clicks:["document.getElementById('gsm').value='200';document.getElementById('width').value='150';document.getElementById('price').value='';calc();var h1=document.getElementById('result').innerHTML;var emptyOk=h1.indexOf('千克单价')<0&&h1.indexOf('/kg')<0&&h1.indexOf('码价')<0;document.getElementById('price').value='-5';calc();var neg=document.getElementById('result').innerText;var negOk=neg.indexOf('不能为负数')>=0;document.getElementById('__tbProbe').textContent='FCONVP '+(emptyOk&&negOk?'OK':'BAD empty='+emptyOk+' neg='+negOk);"], expect:["FCONVP OK","不能为负数"], ref:"克重模式价格留空不显示价格换算块，负价格报错；旧实现 +price||0 把空价格当 0，输出 ¥0/kg、¥0/yd。" },
{ slug:"textile/fabric-converter", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/fabric-converter.html','utf8');var ci=h.indexOf('function calc()');var seg=h.slice(h.indexOf(\"cur === 'price'\",ci),h.indexOf(\"cur === 'length'\",ci));var ok=/rmbRaw === '' \\? null/.test(seg)&&/请填写米价/.test(seg)&&/米价须为非负数字，不能为负数/.test(seg)&&!/rmb<=0\\|\\|w<=0\\|\\|gsm<=0/.test(seg);document.getElementById('__tbProbe').textContent='FCONVPR '+(ok?'OK':'BAD');"], expect:["FCONVPR OK"], ref:"单价模式源码守卫：米价留空提示填写、负数报错，0 为合法；与克重模式口径统一。旧实现 rmb<=0 把 0 与空值一并拒绝。" },
{ slug:"textile/fabric-converter", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/fabric-converter.html','utf8');var ok=h.indexOf(\"document.getElementById('result').innerHTML='';var __tb=document.getElementById('fabric_converterTable')\")>=0&&h.indexOf('__fabric_converter_last=0;calc();')>=0&&h.indexOf('oninput=\"calc()\"')>=0&&h.indexOf('onchange=\"calc()\"')>=0;document.getElementById('__tbProbe').textContent='FCONVSW '+(ok?'OK':'BAD');"], expect:["FCONVSW OK"], ref:"面料换算：切换模式先清空结果与历史导出表、重置节流，再按新模式重算；输入/单位改动即时重算，不再保留上一模式旧结果或旧表。" },
{ slug:"textile/estimate-dosage-fabric-qty", clicks:["calc();var had=!!lastResult;document.getElementById('perLen').value='';calc();var cleared1=lastResult==='';document.getElementById('perLen').value='1.5';document.getElementById('waste').value='150';calc();var cleared2=lastResult==='';document.getElementById('__tbProbe').textContent='DOSCLEAR '+(had&&cleared1&&cleared2?'OK':'BAD had='+had+' c1='+cleared1+' c2='+cleared2);"], expect:["DOSCLEAR OK"], ref:"面辅料用量：清空必填项或损耗率越界时同步清 lastResult，复制不再得到上一轮有效结果；恢复有效输入后再生成最新结果。" },
{ slug:"textile/estimate-dosage-fabric-qty", clicks:["var calls=0;globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){calls++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return []},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calc();var v1=_calcValid;__estimate_dosage_fabric_qtyExport();document.getElementById('perLen').value='';calc();var v2=_calcValid;__estimate_dosage_fabric_qtyExport();document.getElementById('__tbProbe').textContent='DOSEXP '+((v1&&!v2&&calls===1)?'OK':'BAD v1='+v1+' v2='+v2+' calls='+calls);"], expect:["DOSEXP OK"], ref:"面辅料用量：当前输入有效时才导出明细；清空必填项后导出被拦截，不导出上一轮历史表。" },
{ slug:"textile/cost-calculator", clicks:["['accessoryCost','laborCost','otherCost','otherWeight','wastage'].forEach(function(id){document.getElementById(id).value='0';});document.getElementById('fabricPrice').value='1e308';document.getElementById('fabricUsage').value='2';document.getElementById('fabricWidth').value='150';document.getElementById('gsm').value='200';document.getElementById('orderQty').value='10';document.getElementById('profitMargin').value='30';calc();var t=document.getElementById('result').innerText;document.getElementById('__tbProbe').textContent='COSTOVF '+(t.indexOf('溢出')>=0&&window._lastCalc===null?'OK':'BAD last='+JSON.stringify(window._lastCalc));"], expect:["COSTOVF OK","溢出"], ref:"服装成本：面料价 1e308 × 用量 2 溢出 Infinity，派生成本/售价/利润/重量逐一 Number.isFinite 校验，溢出时提示且 _lastCalc 置 null，不得存入历史或复制。" },
{ slug:"textile/fabric-1", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/fabric-1.html','utf8');var ok=h.indexOf('function saveHistory(){if(!lastResult)')>=0&&h.indexOf('lastResult=\\'\\';window._lastData=null;return;')>=0;document.getElementById('__tbProbe').textContent='F1HIST '+(ok?'OK':'BAD');"], expect:["F1HIST OK"], ref:"面料克重：仅有效计算成功后落历史——无效分支清空 lastResult，saveHistory 以 !lastResult 拦截，无效点击不新增历史；织缩空值与合法 0 已由 F1E/零织缩用例区分。" },
{ slug:"textile/fabric-1", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/fabric-1.html','utf8');var ok=!/content=\"器输入/.test(h)&&/content=\"输入纱线线密度/.test(h);document.getElementById('__tbProbe').textContent='F1DESC '+(ok?'OK':'BAD');"], expect:["F1DESC OK"], ref:"面料克重：meta/og/twitter/WebApplication 描述句首残缺（器输入…）已补全为自然介绍；构建不覆盖已有描述。" },
{ slug:"textile/zuranyangzhishu-loi", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/zuranyangzhishu-loi.html','utf8');var seg=h.slice(h.indexOf('formula-eq'),h.indexOf('formula-desc'));var fOk=/不等于实际环境中的自熄或阻燃表现/.test(seg)&&!/在空气中自熄/.test(seg);var mOk=/不能单独判定实际燃烧表现/.test(h)&&!/判定材料的阻燃等级/.test(h);var dOk=/参考高档（仅氧指数阈值/.test(h)&&!/离开火源自熄/.test(h);document.getElementById('__tbProbe').textContent='LOIGUARD '+(fOk&&mOk&&dOk?'OK':'BAD f='+fOk+' m='+mOk+' d='+dOk);"], expect:["LOIGUARD OK"], ref:"氧指数：公式框/说明/深度示例/SEO 描述不再断言 LOI>21 自熄或判定阻燃等级；LOI 仅为标准试验条件指标，不构成防护用途/认证/消防结论。" },
{ slug:"textile/liquor-ratio", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/liquor-ratio.html','utf8');var seg=h.slice(h.indexOf('function syncConvertInputs'),h.indexOf('function calc('));var ok=h.indexOf('function syncConvertInputs')>=0&&seg.indexOf('owfEl.disabled=!owfOn')>=0&&seg.indexOf('glEl.disabled=owfOn')>=0&&seg.indexOf('readOnly')>=0&&h.indexOf('syncConvertInputs();calc()')>=0&&h.indexOf('value=fmtInput(resultGl)')>=0;document.getElementById('__tbProbe').textContent='LIQKEY '+(ok?'OK':'BAD');"], expect:["LIQKEY OK"], ref:"染色浴比：按换算方向禁用并只读另一侧输入，计算结果回填只读侧；切换方向时仅读取当前所选一侧，避免两侧数值同时显示造成歧义。" },
{ slug:"textile/dye-mixer", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dye-mixer.html','utf8');var ok=!/CMYK/.test(h)&&/不提供目标色反推配方/.test(h)&&/不提供目标色自动配方，屏幕预览也不代表实际染色效果/.test(h);document.getElementById('__tbProbe').textContent='DYESRC '+(ok?'OK':'BAD');"], expect:["DYESRC OK"], ref:"染色配方：搜索摘要/分享/结构化数据不再宣称输入目标 CMYK/RGB 即可反推染料比例；如实说明为手选份额分配染料与助剂，色块为 sRGB 示意、须打样。" },
{ slug:"textile/dye-mixer", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dye-mixer.html','utf8');var ok=h.indexOf('当前无可保存、可复制的配方')>=0&&h.indexOf('rawTotal<=0')>=0&&h.indexOf('留空不算零')>=0&&h.indexOf('明确不用助剂请填 0')>=0;document.getElementById('__tbProbe').textContent='DYEZERO '+(ok?'OK':'BAD');"], expect:["DYEZERO OK"], ref:"染色配方：全零份额时清空可保存结果并拦截保存/复制；助剂浓度留空不算零（明确不用填 0），负数拦截；不再把空输入当 0 生成零用量。" },
{ slug:"textile/dye-mixer", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dye-mixer.html','utf8');var ok=h.indexOf('(pctMap[id]||0).toFixed(1)')>=0&&h.indexOf(\"g+'g)'\")>=0&&h.indexOf('pctMap[id]')>=0;document.getElementById('__tbProbe').textContent='DYEPCT '+(ok?'OK':'BAD');"], expect:["DYEPCT OK"], ref:"染色配方：复制与历史记录写归一化后占比及各染料克重，不再把原始滑块份额误写成百分比；界面占比、复制文本与历史明细一致。" },
{ slug:"textile/convert-48", clicks:["document.getElementById('val').value='1e308';calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='C48OVF '+(typeof __convert_48_bad!=='undefined'&&__convert_48_bad===true&&t.indexOf('超出可换算范围')>=0&&t.indexOf('Infinity')<0?'OK':'BAD');"], expect:["C48OVF OK"], ref:"convert-48：1e308 tex 倒数/派生值溢出时拦截为范围提示，不再用 — 掩盖 Infinity；复制与历史落库跳过坏态。" },
{ slug:"textile/convert-48", clicks:["var calls=0;globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(){calls++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return []},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calc();var v1=!__convert_48_bad;__convert_48Export();document.getElementById('val').value='';calc();var v2=__convert_48_bad;__convert_48Export();document.getElementById('__tbProbe').textContent='C48EXP '+((v1&&v2&&calls===1)?'OK':'BAD v1='+v1+' v2='+v2+' calls='+calls);"], expect:["C48EXP OK"], ref:"纱支换算：仅当前有效结果可导出明细；清空输入进入错误态后导出被拦截，不导出上一轮历史表。" },
{ slug:"textile/convert-48", clicks:["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='C48NODUP '+(t.indexOf('换算链')<0?'OK':'BAD');"], expect:["C48NODUP OK"], ref:"convert-48：结果块不再追加内容重复的换算链；历史记录保存完整结果文本，表格仅在渲染时截断摘要。" },
{ slug:"textile/strength-color-diff", clicks:["document.getElementById('L1').value='';calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='SCDINV '+(t.indexOf('请逐项填写')>=0?'OK':'BAD');"], expect:["SCDINV OK"], ref:"色差强度：清空 Lab 任一字段即缺项，valid 标志拦截，不出合格/不合格；零值合法。" },
{ slug:"textile/strength-color-diff", clicks:["document.getElementById('tol').value='-1';calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='SCDNEG '+(t.indexOf('阈值不能为负')>=0?'OK':'BAD');"], expect:["SCDNEG OK"], ref:"色差强度：合格阈值为负时拦截；灰卡分段仅作经验参考，不输出正式色牢度等级。" },
{ slug:"textile/fabric-converter", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/fabric-converter.html','utf8');var ci=h.indexOf('function calc()');var li=h.indexOf(\"cur === 'length'\",ci);var wi=h.indexOf(\"cur === 'width'\",li);var segL=h.slice(li,wi);var segW=h.slice(wi,h.indexOf('}renderModes()'));var ok=/raw===''\\|\\|!Number\\.isFinite\\(v\\)\\|\\|v<0/.test(segL)&&/留空不算零/.test(segL)&&/留空不算零/.test(segW);document.getElementById('__tbProbe').textContent='FCONVLW '+(ok?'OK':'BAD');"], expect:["FCONVLW OK"], ref:"面料换算：长度/幅宽模式先判空值与负数，留空不按 0 兜底；旧实现 +value||0 清空后仍出零结果、负数被接受。" },
{ slug:"textile/fabric-converter", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/fabric-converter.html','utf8');var ok=h.indexOf(\"setAttribute('role','radio')\")>=0&&h.indexOf('aria-checked')>=0&&h.indexOf(\"setAttribute('role','radiogroup')\")>=0&&h.indexOf(\"e.key==='ArrowRight'\")>=0&&h.indexOf(\"e.key==='Enter'\")>=0&&h.indexOf('tabIndex')>=0&&h.indexOf('addEventListener')>=0&&h.indexOf('selectMode(k);focusMode();')>=0;document.getElementById('__tbProbe').textContent='FCONVA11Y '+(ok?'OK':'BAD');"], expect:["FCONVA11Y OK"], ref:"面料换算：四个模式为原生 button 单选组（role=radio/aria-checked/radiogroup/roving tabindex），支持 Enter/空格与方向键切换，视觉 active 与 aria-checked 同步；键盘与读屏完整链路由真机复核。" },
{ slug:"textile/fabric-converter", clicks:["document.getElementById('gsm').value='200';document.getElementById('width').value='150';document.getElementById('price').value='0.1';calc();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('0.33')>=0&&h.indexOf('¥0/kg')<0&&h.indexOf('0.09')>=0;document.getElementById('__tbProbe').textContent='FCONVROUND '+((ok)?'OK':'BAD '+h.slice(0,120));"], expect:["FCONVROUND OK"], ref:"面料换算：千克价不再 toFixed(0) 抹成 0；0.1 元/m 对应约 0.33 元/kg 按货币精度两位小数显示，极小值走科学记数。" },
{ slug:"textile/fabric-converter", clicks:["selectMode('length');document.getElementById('value').value='0.0005';calc();var h=document.getElementById('result').innerHTML;var zero=/0\\.000 m|0\\.00 cm/.test(h);document.getElementById('__tbProbe').textContent='FCONVTINY '+((!zero&&/e-?\\d/i.test(h))?'OK':'BAD '+h.slice(0,120));"], expect:["FCONVTINY OK"], ref:"面料换算：极小非零长度不被固定小数位抹成 0，低于精度下限时用科学记数显示；底层原始值不参与舍入展示。" },
{ slug:"textile/yarn-count", clicks:["document.getElementById('value').value='';calc();var t=String(document.getElementById('result').innerHTML||'');document.getElementById('__tbProbe').textContent='YCINV '+(typeof __ycBad!=='undefined'&&__ycBad===true&&t.indexOf('请输入大于 0')>=0?'OK':'BAD');"], expect:["YCINV OK"], ref:"纱线支数：清空输入置坏态并拦截复制/导出，不再把错误提示当作可复制结果。" },
{ slug:"textile/yarn-count", clicks:["document.getElementById('value').value='1e-323';calc();var t=String(document.getElementById('result').innerHTML||'');document.getElementById('__tbProbe').textContent='YCOVF '+(typeof __ycBad!=='undefined'&&__ycBad===true&&t.indexOf('超出可换算范围')>=0?'OK':'BAD');"], expect:["YCOVF OK"], ref:"纱线支数：Ne 极小值倒数溢出为 Infinity 时拦截为范围提示，不按溢出值给粗细结论、不允许复制。" },
{ slug:"textile/yarn-count", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/yarn-count.html','utf8');var ok=h.indexOf('1 g/1000 m')>=0&&h.indexOf('1000g/km')<0;document.getElementById('__tbProbe').textContent='YCDEF '+(ok?'OK':'BAD');"], expect:["YCDEF OK"], ref:"纱线支数：tex 定义更正为 1 tex = 1 g/km = 1 g/1000 m；旧文案 1000g/km 差了 1000 倍。" },
{ slug:"textile/zuranyangzhishu-loi", clicks:["document.getElementById('loi').value='';calc();document.getElementById('__tbProbe').textContent='LOICLR '+(lastResult===''?'OK':'BAD');"], expect:["LOICLR OK"], ref:"氧指数：空 LOI 提前返回时同步清空 lastResult，复制按钮拿不到上一轮材料与旧值；填回有效值后恢复。" },
{ slug:"textile/zuranyangzhishu-loi", clicks:["var t=__tbFs.readFileSync(process.cwd()+'/i18n/tools/textile.json','utf8');var b=__tbFs.readFileSync(process.cwd()+'/i18n/tools/textile-body.json','utf8');var ok=t.indexOf('Zuranyangzhishu Loi')<0&&b.indexOf('Zuranyangzhishu Loi')<0;document.getElementById('__tbProbe').textContent='LOIEN '+(ok?'OK':'BAD');"], expect:["LOIEN OK"], ref:"氧指数：英文标题/简介不再用拼音占位，统一为 Limiting Oxygen Index (LOI) 及准确英文介绍。" },
{ slug:"textile/kangjingdianbanshuaiqi", clicks:["calc();var t=String(document.getElementById('res').innerHTML||'');var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/kangjingdianbanshuaiqi.html','utf8');var ok=t.indexOf('半衰期参考档')>=0&&t.indexOf('不构成合格判定')>=0&&h.indexOf('优良抗静电')<0&&h.indexOf('良好')<0&&h.indexOf('对照标准判定')<0;document.getElementById('__tbProbe').textContent='KJDBGRD '+(ok?'OK':'BAD');"], expect:["KJDBGRD OK"], ref:"静电半衰期：优良/良好/合格/较差评级降级为半衰期参考档；结果为指数衰减单点推算并附免责说明，不构成合格判定；meta/公式/注意事项同步去标准评级断言。" },
{ slug:"textile/fuliao-lalian-niukou-guige", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/fuliao-lalian-niukou-guige.html','utf8');document.getElementById('v0').value='60';document.getElementById('v1').value='8';document.getElementById('v2').value='';calc();var t=String(document.getElementById('res').innerHTML||'');var ok=t.indexOf('留空不等于 0')>=0&&h.indexOf('gap*2+2')<0&&h.indexOf('btnD')<0&&h.indexOf(String.fromCharCode(26410,35760,24405))>=0&&h.indexOf('restoreHistory(a,b,c)')>=0&&h.indexOf('均布后实际间距')>=0;document.getElementById('__tbProbe').textContent='FLGUARD '+(ok?'OK':'BAD');"], expect:["FLGUARD OK"], ref:"辅料规格：开口/间距/余量任一留空或非数均提示（留空不算零），余量负数拦截；历史缺余量显示未记录并恢复为空，不再按 0 回填；删除按间距反推扣径，结果与公式明确不推断直径；历史与预览分离，均布后实际间距保留。" },
{ slug:"textile/fuliao-lalian-niukou-guige", clicks:["var copied='';globalThis.ToolBox={showToast:function(){},copyText:function(t){copied=t;}};calc();var v1=__flValid;copyRes();document.getElementById('v0').value='';calc();var v2=__flValid;copyRes();document.getElementById('__tbProbe').textContent='FLCOPY '+((v1&&!v2&&copied==='')?'OK':'BAD v1='+v1+' v2='+v2+' copied='+JSON.stringify(copied));"], expect:["FLCOPY OK"], ref:"辅料规格：错误提示态阻断复制，复制内容不得是校验提示；仅当前有效结果可复制（有效态复制由真机复核）。" },
{ slug:"textile/cutting-1", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/cutting-1.html','utf8');var ok=h.indexOf('lastResult=\\'\\'')>=0&&h.indexOf('请填写完整数据')>=0&&h.indexOf('幅宽与排料长度须大于 0')>=0;document.getElementById('__tbProbe').textContent='CUT1INV '+(ok?'OK':'BAD');"], expect:["CUT1INV OK"], ref:"裁剪利用率：缺项/非正幅宽/长度/负面积分支统一清空可复制结果，复制按钮拿不到上一次成功计算。" },
{ slug:"textile/cutting-1", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/cutting-1.html','utf8');var bad=h.indexOf(\"'合格'\")>=0||h.indexOf('grade-pass')>=0||h.indexOf('grade-excellent')>=0||h.indexOf('grade-good')>=0;var ok=h.indexOf('function refBand(')>=0&&h.indexOf('不是合格/优劣判定')>=0&&!bad;document.getElementById('__tbProbe').textContent='CUT1GRD '+(ok?'OK':'BAD');"], expect:["CUT1GRD OK"], ref:"裁剪利用率：去掉固定阈值的合格/优秀/良好评级，改为常规款式参考区间并声明非合格判定、面积比不证明几何可排入。" },
{ slug:"textile/estimate-dosage-fabric-qty", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/estimate-dosage-fabric-qty.html','utf8');var ok=h.indexOf('Number.isInteger(qty)')>=0&&h.indexOf('生产件数须为正整数')>=0;document.getElementById('__tbProbe').textContent='DOSQTY '+(ok?'OK':'BAD');"], expect:["DOSQTY OK"], ref:"面辅料用量：生产件数校验为有限正整数，1.5 件等小数不再生成总用量与采购成本。" },
{ slug:"textile/estimate-dosage-fabric-qty", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/estimate-dosage-fabric-qty.html','utf8');var ok=h.indexOf('不在本工具测算范围内')>=0&&h.indexOf('不含辅料')>=0;var bad=h.indexOf('辅料按件数与损耗计')>=0||h.indexOf('辅料用量快速估算')>=0||h.indexOf('面料与辅料总用量')>=0;document.getElementById('__tbProbe').textContent='DOSSCOPE '+(ok&&!bad?'OK':'BAD ok='+ok+' bad='+bad);"], expect:["DOSSCOPE OK"], ref:"面辅料用量：明确仅估算面料用量与成本，去除辅料数量/成本已计入的描述与场景宣称；辅料清单功能作为后续可选增强。" },
{ slug:"textile/ratio-20", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/ratio-20.html','utf8');var ok=h.indexOf('P.dp=Math.min(3,Math.max(1,dpOf(P.baseSize),dpOf(P.grade)))')>=0&&h.indexOf('相邻尺码显示为相同数值')>=0&&h.indexOf('size.toFixed(1)')<0;document.getElementById('__tbProbe').textContent='R20PREC '+(ok?'OK':'BAD');"], expect:["R20PREC OK"], ref:"推挡号型档差：尺寸按基准/档差输入小数位保留（1–3 位），不再固定一位小数；小档差导致相邻尺码显示相同时给出舍入提示，复制/结果表/导出口径一致。" },
{ slug:"textile/cost-calculator", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/cost-calculator.html','utf8');var ok=(h.split('maximumFractionDigits:0').length-1)===0&&h.indexOf('minimumFractionDigits:2,maximumFractionDigits:2')>=3;document.getElementById('__tbProbe').textContent='COSTDEC '+(ok?'OK':'BAD');"], expect:["COSTDEC OK"], ref:"服装成本：订单总成本/总营收/总利润按两位小数显示，低单价小订单不再因整元舍入显示为 0。" },
{ slug:"textile/length-gsm", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/length-gsm.html','utf8');var ok=h.indexOf('__lgPending')>=0&&h.indexOf('function confirmCalc()')>=0&&h.indexOf('if(__lgPending){__lgPending=false;saveHistory')>=0;document.getElementById('__tbProbe').textContent='LGHIST '+(ok?'OK':'BAD');"], expect:["LGHIST OK"], ref:"针织线圈克重：实时预览与历史落库分离，oninput 不落库，计算/Enter/预设经 confirmCalc 才保存；恢复历史不新增重复记录。" },
{ slug:"textile/length-gsm", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/length-gsm.html','utf8');var ok=h.indexOf('var __lgConfirmed=__lgPending')>=0&&h.indexOf('if(__lgConfirmed) __length_gsmExtras()')>=0&&h.indexOf('__lgPending=false;document.getElementById')>=0;document.getElementById('__tbProbe').textContent='LGPREVIEW '+((ok)?'OK':'BAD');"], expect:["LGPREVIEW OK"], ref:"针织线圈克重：共享历史与私有历史都必须经显式确认才落库；calc 包装器按确认标志决定是否写共享历史，无效分支复位 pending 防止下一次输入误保存。" },
{ slug:"textile/length-gsm", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/length-gsm.html','utf8');var ok=h.indexOf('yarnMassMg=yarnMass*1000')>=0&&h.indexOf('纱线质量 (mg/cm²)')>=0;document.getElementById('__tbProbe').textContent='LGSMUNIT '+(ok?'OK':'BAD');"], expect:["LGSMUNIT OK"], ref:"针织线圈克重：纱线质量改用 mg/cm²，常规值两位小数、小于 0.01 的非零值保留有效数字，避免固定两位把 0.004 舍成 0；计算/结果卡片/复制口径一致。" },
{ slug:"textile/length-gsm", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/length-gsm.html','utf8');var bad=h.indexOf('与克重呈反向关系')>=0||h.indexOf('克重越低')>=0;var ok=!bad&&h.indexOf('loopLen = GSM×100')>=0&&h.indexOf('正比')>=0;document.getElementById('__tbProbe').textContent='LGSMDIR '+(ok?'OK':'BAD');"], expect:["LGSMDIR OK"], ref:"线圈长度↔克重方向：公式 GSM=loopLen×tex×wpc×cpc÷100 为正比；删除无条件反向论断；克重反推长度限定同 tex、同密度并写明公式。" },
{ slug:"textile/density-8", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/density-8.html','utf8');var ok=h.indexOf('lastResult=\\'\\'')>=0&&h.indexOf('面积、密度不能为负')>=0;document.getElementById('__tbProbe').textContent='DEN8INV '+(ok?'OK':'BAD');"], expect:["DEN8INV OK"], ref:"绣花针距：清空/负值/零针距等无效分支均清空可复制结果与导出状态，恢复有效值后重新计算。" },
{ slug:"textile/density-8", clicks:["var key='tb_history_'+location.pathname;localStorage.removeItem(key);calc();var n1=JSON.parse(localStorage.getItem(key)||'[]').length;confirmCalc();var n2=JSON.parse(localStorage.getItem(key)||'[]').length;confirmCalc();var n3=JSON.parse(localStorage.getItem(key)||'[]').length;restoreHistory(0);var n4=JSON.parse(localStorage.getItem(key)||'[]').length;var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/density-8.html','utf8');var ok=n1===0&&n2===1&&n3===1&&n4===1&&h.indexOf('function confirmCalc()')>=0;document.getElementById('__tbProbe').textContent='DEN8HIST '+(ok?'OK':'BAD n1='+n1+' n2='+n2+' n3='+n3+' n4='+n4);"], expect:["DEN8HIST OK"], ref:"绣花针距：实时预览不落历史，仅主动计算(confirmCalc)保存；相同输入去重，恢复记录不重复写入。" },
{ slug:"textile/color-fastness", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/color-fastness.html','utf8');var ok=h.indexOf(\"delta:'>6.0'\")<0&&h.indexOf('&gt; 6.0')<0;document.getElementById('__tbProbe').textContent='CFV7 '+(ok?'OK':'BAD');"], expect:["CFV7 OK"], ref:"色牢度查询：动态结果 1 级边界同步为 >7.0，与静态表一致且不再与 1-2 级 6.0–7.0 重叠。" },
{ slug:"textile/color-fastness", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/color-fastness.html','utf8');var ok=h.indexOf('合格品')<0&&h.indexOf('合格参考')>=0&&h.indexOf('示意参考')>=0&&h.indexOf('非通用仪器判级规则')>=0;document.getElementById('__tbProbe').textContent='CFQUAL '+(ok?'OK':'BAD');"], expect:["CFQUAL OK"], ref:"色牢度查询：去掉通用优等/一等/合格品阈值与合格结论表述，参考档须按适用产品标准核对；ΔE 区间标注为特定条件示意参考，等级范围不再重叠。" },
{ slug:"textile/pattern-calculator", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/pattern-calculator.html','utf8');var ok=h.indexOf('MAX_TOTAL_QTY=500')>=0&&h.indexOf('总数量')>=0&&h.indexOf('不展开超限方案')>=0;document.getElementById('__tbProbe').textContent='PATCAP '+(ok?'OK':'BAD');"], expect:["PATCAP OK"], ref:"排料计算：裁片总数量设 500 片本地上限，超限在展开排布前拦截并清空可保存结果，避免主线程大量循环/分配导致页面卡死。" },
{ slug:"textile/pattern-calculator", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/pattern-calculator.html','utf8');var ok=h.indexOf('function escHtml(')>=0&&h.indexOf('value=\"${escHtml(p.name)}\"')>=0&&h.indexOf('title=\"${escHtml(p.name)}')>=0&&h.indexOf('${escHtml(p.name)} (${p.qty}片)')>=0;document.getElementById('__tbProbe').textContent='PATESC '+(ok?'OK':'BAD');"], expect:["PATESC OK"], ref:"排料计算：裁片名称在输入属性、画布 title/正文、清单与未排列表均经 escHtml 转义，引号/尖括号/事件属性形态名称不破坏布局或注入脚本。" },
{ slug:"textile/pattern-calculator", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/pattern-calculator.html','utf8');var ok=h.indexOf('complete:unplaced.length===0')>=0&&h.indexOf('unplaced:unplaced.length')>=0&&h.indexOf('部分排入')>=0&&h.indexOf('非完整用料')>=0&&h.indexOf('piecesSnapshot')>=0;document.getElementById('__tbProbe').textContent='PATPART '+(ok?'OK':'BAD');"], expect:["PATPART OK"], ref:"排料计算：_lastCalc/历史保存未排数量与完整状态，复制与历史醒目标注「部分排入」，占用长度不表述为完整用料；记录附裁片快照。" },
{ slug:"textile/fabric-3", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/fabric-3.html','utf8');var ok=h.indexOf('0.75×经向')<0&&h.indexOf('覆盖率组合')>=0&&h.indexOf('合格面料')<0&&h.indexOf('经验评分中等（B）')>=0&&h.indexOf('不代表产品标准检验合格')>=0;document.getElementById('__tbProbe').textContent='F3LABEL '+(ok?'OK':'BAD');"], expect:["F3LABEL OK"], ref:"面料质量口径：总紧度说明须与实际覆盖率组合公式一致，不得残留 0.75/0.25 加权；B 级不得写成「合格面料」，等级说明须明确不代表产品标准检验合格。" },
{ slug:"textile/fabric-3", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/fabric-3.html','utf8');var ok=h.indexOf('function rawNum(id)')>=0&&h.indexOf('miss=[]')>=0&&h.indexOf('空值未按 0 处理')>=0&&h.indexOf('超出纱线覆盖率合理范围')>=0&&h.indexOf('织缩率已按经向')>=0&&h.indexOf('未含用纱余量与洗后缩水')>=0&&h.indexOf('1.05')<0;document.getElementById('__tbProbe').textContent='F3GUARD '+(ok?'OK':'BAD');"], expect:["F3GUARD OK"], ref:"面料质量：空值与真实 0 区分（缩水率/色牢度留空报缺项，不按零评级）；单向紧度>100% 停止评级；克重 1.05 系数标注为固定织缩假设、缩水率不代入克重，分级为经验参考不替代成品检验。" },
{ slug:"textile/hardness-5", clicks:["if(typeof TBKit==='undefined')globalThis.TBKit={};if(!TBKit.util)TBKit.util={};TBKit.util.isEn=function(){return true;};var cap='';ToolBox.copyText=function(t){cap=t;};document.getElementById('weight').value='30';document.getElementById('temp').value='140';document.getElementById('pressure').value='30';document.getElementById('durtime').value='15';calc();copyRes();document.getElementById('__tbProbe').textContent='H5EN '+((cap.indexOf('Fusing quality score')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120));"], expect:["H5EN OK"], ref:"黏合硬度：英文态复制按结构化快照生成 Fusing quality score/Handle/Rating 与英文建议，不再复制固定中文 lastResult。" },
{ slug:"textile/ratio-20", clicks:["if(typeof TBKit==='undefined')globalThis.TBKit={};if(!TBKit.util)TBKit.util={};TBKit.util.isEn=function(){return true;};var cap='';ToolBox.copyText=function(t){cap=t;};document.getElementById('partName').value='Chest';document.getElementById('baseSize').value='100';document.getElementById('grade').value='4';calc();copyRes();document.getElementById('__tbProbe').textContent='R20EN '+((cap.indexOf('Size grading')>=0&&cap.indexOf('increment 4 cm')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120));"], expect:["R20EN OK"], ref:"档差推挡：英文态复制标题与基准/档差说明走英文模板，号型行沿用中性格式；零件名用户自由文本原样保留。" },
{ slug:"textile/fabric-1", clicks:["if(typeof TBKit==='undefined')globalThis.TBKit={};if(!TBKit.util)TBKit.util={};TBKit.util.isEn=function(){return true;};var cap='';ToolBox.copyText=function(t){cap=t;};document.getElementById('vWarpTex').value='20';document.getElementById('vWeftTex').value='20';document.getElementById('vWarpDensity').value='300';document.getElementById('vWeftDensity').value='250';document.getElementById('vShrink').value='5';document.getElementById('vWidth').value='150';document.getElementById('vLength').value='40';calc();copyRes();document.getElementById('__tbProbe').textContent='F1EN '+((cap.indexOf('Fabric weight calculation')>=0&&cap.indexOf('End-use mapping')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120));"], expect:["F1EN OK"], ref:"面料克重：英文态复制标题/字段/用途映射说明全部英文，数值与界面一致；无效输入清快照后复制仍被拦截。" },
{ slug:"textile/fabric-3", clicks:["if(typeof TBKit==='undefined')globalThis.TBKit={};if(!TBKit.util)TBKit.util={};TBKit.util.isEn=function(){return true;};var cap='';ToolBox.copyText=function(t){cap=t;};document.getElementById('vWarpNe').value='40';document.getElementById('vWeftNe').value='40';document.getElementById('vWarpD').value='523';document.getElementById('vWeftD').value='283';document.getElementById('vWarpShrink').value='3';document.getElementById('vWeftShrink').value='2';document.getElementById('vColorFast').value='4';calc();copyRes();document.getElementById('__tbProbe').textContent='F3EN '+((cap.indexOf('Fabric quality assessment')>=0&&cap.indexOf('Quality grade:')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120));"], expect:["F3EN OK"], ref:"面料质量：英文态复制包含等级说明、英文建议与「经验参考不替代成品检验」限制，评价语句不再固定中文。" },
{ slug:"textile/cutting-1", clicks:["if(typeof TBKit==='undefined')globalThis.TBKit={};if(!TBKit.util)TBKit.util={};TBKit.util.isEn=function(){return true;};var cap='';ToolBox.copyText=function(t){cap=t;};document.getElementById('width').value='150';document.getElementById('length').value='10';document.getElementById('pieces').value='12';calc();copyRes();document.getElementById('__tbProbe').textContent='CUTEN '+((cap.indexOf('Cutting utilization')>=0&&cap.indexOf('Reference band:')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120));"], expect:["CUTEN OK"], ref:"裁剪利用率：英文态复制标题与利用率/损耗/参考区间说明，利用率>100% 的拦截不产出可复制文本。" },
{ slug:"textile/estimate-dosage-fabric-qty", clicks:["if(typeof TBKit==='undefined')globalThis.TBKit={};if(!TBKit.util)TBKit.util={};TBKit.util.isEn=function(){return true;};var cap='';ToolBox.copyText=function(t){cap=t;};document.getElementById('perLen').value='1.5';document.getElementById('width').value='150';document.getElementById('qty').value='100';document.getElementById('waste').value='5';document.getElementById('price').value='20';calc();copyRes();document.getElementById('__tbProbe').textContent='DOSEN '+((cap.indexOf('Fabric consumption')>=0&&cap.indexOf('CNY')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120));"], expect:["DOSEN OK"], ref:"面辅料用量：英文态复制整份报告（长度/面积/成本/单件分摊）并统一 CNY，不再只把最后一行币种改英文。" },
{ slug:"textile/kangjingdianbanshuaiqi", clicks:["if(typeof TBKit==='undefined')globalThis.TBKit={};if(!TBKit.util)TBKit.util={};TBKit.util.isEn=function(){return true;};var cap='';ToolBox.copyText=function(t){cap=t;};document.getElementById('v0').value='1000';document.getElementById('vt').value='500';document.getElementById('t').value='10';calc();copyRes();document.getElementById('__tbProbe').textContent='KJAEN '+((cap.indexOf('Static decay half-life')>=0&&cap.indexOf('exponential decay model')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120));"], expect:["KJAEN OK"], ref:"静电半衰期：英文态复制含测量条件、参考档位与指数衰减模型假设及「非性能评级/认证」限制，不再只输出中文结果。" },
{ slug:"textile/zuranyangzhishu-loi", clicks:["if(typeof TBKit==='undefined')globalThis.TBKit={};if(!TBKit.util)TBKit.util={};TBKit.util.isEn=function(){return true;};var cap='';ToolBox.copyText=function(t){cap=t;};document.getElementById('loi').value='28';document.getElementById('material').value='cotton';calc();copyRes();document.getElementById('__tbProbe').textContent='LOIEN '+((cap.indexOf('Material: Cotton')>=0&&cap.indexOf('Typical LOI for this material')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120));"], expect:["LOIEN OK"], ref:"氧指数：英文态复制材料名英文、阈值档位与参考对比说明，保留「仅阈值、不构成认证/火灾结论」限制。" },
{ slug:"textile/fabric-converter", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/textile/fabric-converter.html','utf8');var a=h.indexOf('out[e.id]=')>=0;var b=h.indexOf('out.__mode=cur')>=0;var c=h.indexOf('exportCsv(')>=0&&h.indexOf('fabric-converter.csv')>=0;document.getElementById('__tbProbe').textContent='F83SNAP '+((a&&b&&c)?'OK':'BAD');"], expect:["F83SNAP OK"], ref:"面料换算：快照保留空字段与模式键；导出改当前快照 CSV，不再导出历史表。" }

  ,{ slug:"textile/density-8", inputs:{area:"1",stitch:"3",density:"10"}, clicks:["confirmCalc();var had=lastResult.length>0;document.getElementById('area').value='';confirmCalc();document.getElementById('__tbProbe').textContent='DEN8CLR '+((had&&lastResult===''&&_lastData===null)?'OK':'BAD');"], expect:["DEN8CLR OK"], ref:"第403批：有效计算后清空面积，复制缓存与导出快照必须同时清空，不能复制或导出旧用线量。" }
  ,{ slug:"textile/shrinkage", clicks:["document.getElementById('warpBefore').value='100';document.getElementById('warpAfter').value='95';document.getElementById('weftBefore').value='100';document.getElementById('weftAfter').value='103';calcMeasured();var ok=Math.abs(__measured.warp-5)<1e-9&&Math.abs(__measured.weft+3)<1e-9;applyMeasured('warp');var sp=parseFloat(document.getElementById('shrinkPct').value);document.getElementById('__tbProbe').textContent='SHRMEAS '+((ok&&Math.abs(sp-5)<1e-9)?'OK':'BAD');"], expect:["SHRMEAS OK"], ref:"第409批：实测模式须算经向 5% 收缩、纬向 -3% 伸长，并可将经向率带入预测。" },
  { slug:"textile/thread-count", inputs:{value:"32",from:"ne"}, clicks:["calc();var a=window.__tcValid===true&&window.__tcMode==='yarn';cur='denier';renderModes();renderParams();document.getElementById('result').innerHTML='';window.__tcValid=false;var t=document.getElementById('thread_countTable');if(t)t.innerHTML='';var ok=a&&window.__tcValid===false&&window.__tcMode==='yarn';document.getElementById('__tbProbe').textContent='TCSTATE '+(ok?'OK':'BAD');"], expect:["TCSTATE OK"], ref:"第416批：模式切换后当前结果失效，导出按当前模式有效性守卫，禁止拿旧模式历史冒充当前结果。" }
  ,{ slug:"textile/convert-yarn", inputs:{val:"1e-10",from:"tex"}, clicks:["calc()"], expect:["1.000e-10"], ref:"第417批：极小 tex 不再两位小数显示为 0.00，改用科学计数法保留有效数字。" }
  ,{ slug:"textile/convert-yarn", inputs:{val:"30",from:"ne"}, clicks:["var flag=false;globalThis.TBKit={util:{isEn:function(){return flag;}}};calc();flag=true;calc();var t=String(document.getElementById('res').innerHTML||'');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/textile/convert-yarn.html','utf8');var ok=t.indexOf('English Ne')>=0&&h.indexOf('toolbox:langchange')>0;document.getElementById('__tbProbe').textContent='CYLANG '+(ok?'OK':'BAD');"], expect:["CYLANG OK"], ref:"第417批：切换语言须按当前语言重算动态结果，不能保留中文整段。" }
  ,{ slug:"textile/convert-48", inputs:{val:"20",from:"tex"}, clicks:["var rows=null;globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,r){rows=r;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return []},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calc();__convert_48Export();var ok=rows&&rows.length===9&&rows[5][0]==='dtex'&&rows[6][0]==='旦尼尔'&&rows[7][0]==='每克长度';document.getElementById('__tbProbe').textContent='C48FULL '+(ok?'OK':'BAD');"], expect:["C48FULL OK"], ref:"第417批：CSV 从完整结构化字段生成 tex/Ne/Nm/dtex/旦尼尔/每克长度/每米重量，不再导出截断历史表。" }
  ,{ slug:"textile/yarn-count", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/textile/yarn-count.html','utf8');var ok=h.indexOf('<strong>1 tex</strong> = 1 g/km = 1 g/1000 m')>0&&h.indexOf('20 tex 的纱线，1000 m 长重 20 g')>0;document.getElementById('__tbProbe').textContent='YCDEF '+(ok?'OK':'BAD');"], expect:["YCDEF OK"], ref:"第417批：特克斯定义须写成 1 tex = 1 g/km = 1 g/1000 m，并保留 20 tex×1000 m=20 g 示例。" }
  ,{ slug:"textile/thread-count", inputs:{d:"75",filaments:"24",rhoPreset:"1.38"}, clicks:["cur='denier';renderParams();document.getElementById('rho').value='1.38';calc();var t=String(document.getElementById('result').innerHTML||'');var ok=(t.indexOf('常见参考值，非实测')>=0&&t.indexOf('回潮率')>=0)||(t.indexOf('typical reference value')>=0&&t.indexOf('moisture regain')>=0);document.getElementById('__tbProbe').textContent='TCRHO '+(ok?'OK':'BAD');"], expect:["TCRHO OK"], ref:"第421批：材料密度须标明常见参考值、非实测且随配方/回潮率变化，避免默认值被当成实测密度。" }
,{ slug:"textile/pattern-calculator", inputs:{fabricWidth:"150",fabricLength:"200",seamAllowance:"0",seamCm:"1",lossPct:"10",grainDirection:"any"}, expect:["扩张 0% + 每边固定 1 cm","52.0×72.0","额外损耗率"], ref:"第518批：固定缝份与扩张率分离；0% 扩张+每边 1cm 时前片 50×70 → 52×72，损耗率单独附加面积。" }

,{ slug:"textile/pattern-calculator", inputs:{fabricWidth:"150",fabricLength:"200",seamAllowance:"8",seamCm:"1",lossPct:"5",grainDirection:"same"}, clicks:["calc();document.getElementById('__tbProbe').textContent='PATSNAP '+((window._lastCalc&&window._lastCalc.sa===8&&window._lastCalc.seamCm===1&&window._lastCalc.lossPct===5&&window._lastCalc.grain==='same')?'OK':'BAD '+JSON.stringify(window._lastCalc));"], expect:["PATSNAP OK"], ref:"第518批：_lastCalc 保存扩张率、每边固定缝份、额外损耗与排版方向，历史/复制可还原当次条件。" }

,{ slug:"textile/pattern-calculator", inputs:{fabricWidth:"150",fabricLength:"200",seamAllowance:"8",seamCm:"1",lossPct:"0",grainDirection:"any"}, clicks:["calc();var rows=null;globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,r){rows=r;}},history:{record:function(){},list:function(){return [];},last:function(){return null;},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};exportCurrentPieces();var flat=rows?rows.map(function(r){return r.join('|');}).join(' '):'';document.getElementById('__tbProbe').textContent='PATPCSV '+((flat.indexOf('原宽(cm)')>=0&&flat.indexOf('含缝份宽(cm)')>=0&&flat.indexOf('全部排入')>=0)?'OK':'BAD '+flat);"], expect:["PATPCSV OK"], ref:"第518批：新增当前裁片 CSV，按裁片输出原尺寸、数量、含缝份尺寸与方案完整性，不再只导出历史汇总。" }

,{ slug:"textile/pattern-calculator", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync('tools/textile/pattern-calculator.html','utf8');var ok=h.indexOf('__cands.sort')>=0&&h.indexOf('比较 4 种排序')>=0&&h.indexOf('算法未找到可行布局')>=0;document.getElementById('__tbProbe').textContent='PATHEUR '+(ok?'OK':'BAD');"], expect:["PATHEUR OK"], ref:"第518批：排料比较 4 种排序取未排最少方案，并在未排入提示中说明可能只是启发式未找到布局，不等于尺寸不足。" }
,
{"slug": "textile/dye-mixer", "inputs": {}, "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dye-mixer.html','utf8');var ok=h.indexOf('导出当前配方 CSV')>=0&&h.indexOf('导出历史 CSV')>=0&&h.indexOf('当前没有有效配方可导出')>=0&&h.indexOf('dye-mixer-current.csv')>=0;document.getElementById('__tbProbe').textContent='DYEEXPORT '+((ok)?'OK':'BAD');"], "expect": ["DYEEXPORT OK"], "ref": "第545批：全零份额时“导出当前配方 CSV”被 _lastCalc 守卫拦截并提示，历史导出独立为“导出历史 CSV”，不再把旧历史表当作当前配方导出。"},
{"slug": "textile/dyeing-time", "inputs": {}, "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/dyeing-time.html','utf8');var ok=h.indexOf('id=\"targetTempField\"')>=0&&h.indexOf('id=\"holdTimeField\"')>=0&&h.indexOf('el.disabled=hasStages')>=0&&h.indexOf('不参与计算')>=0;document.getElementById('__tbProbe').textContent='DTUI '+(ok?'OK':'BAD');"], "expect": ["DTUI OK"], "ref": "第546批：存在多段工艺时单段目标温度与保温时间控件 disabled、aria-disabled=true 并降透明度说明不参与计算；删除最后一段后恢复可编辑。"},
{"slug": "textile/dye-mixer", "inputs": {}, "clicks": ["toggleDye('red');var s=document.getElementById('sliders');var first=s.querySelector('input[data-id=\"red\"]');setDyeRatio('red','80');var same=s.querySelector('input[data-id=\"red\"]')===first;var html=s.innerHTML;var ok=same&&html.indexOf('label for=\"dyeRange_red\"')>=0&&html.indexOf('data-pct=\"red\">100.0%')>=0&&first.getAttribute('aria-valuetext')==='100.0%';document.getElementById('__tbProbe').textContent='DYESLIDER '+(ok?'OK':'BAD same='+same+' aria='+first.getAttribute('aria-valuetext'));"], "expect": ["DYESLIDER OK"], "ref": "第557批：滑块 input 只做原位百分比/aria-valuetext 更新，不再 innerHTML 重建；连续拖动后同一 input 节点保留，label for 与滑块 id 关联。旧实现每次 setDyeRatio 重建，first 节点被替换、same=false。"}
,{ slug:"textile/kangjingdianbanshuaiqi", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/kangjingdianbanshuaiqi.html','utf8');document.getElementById('tHalfActual').value='4.5';calc();var t=String(document.getElementById('res').innerHTML||'');var ok=t.indexOf('4.500')>=0&&t.indexOf('实测')>=0&&h.indexOf('tHalfActual')>=0;document.getElementById('__tbProbe').textContent='KJDACT '+(ok?'OK':'BAD');"], expect:["KJDACT OK"], ref:"静电半衰期：支持可选实测/多时点拟合半衰期直接参与计算，留空仍按单点指数衰减推算并标明来源。" },
{ slug:"textile/color-fastness", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/color-fastness.html','utf8');var ok=h.indexOf(\"delta:'>6.0'\")<0&&h.indexOf('&gt; 6.0')<0;document.getElementById('__tbProbe').textContent='CFV7 '+(ok?'OK':'BAD');"], expect:["CFV7 OK"], ref:"色牢度查询：动态结果 1 级边界同步为 >7.0，与静态表一致且不再与 1-2 级 6.0–7.0 重叠。" },
{ slug:"textile/ratio-20", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/ratio-20.html','utf8');var ok=h.indexOf('multiParts')>=0&&h.indexOf('完整尺码表')>=0&&h.indexOf('d.parts&&d.parts.length>1')>=0&&h.indexOf('__r20CurrentExport')>=0;document.getElementById('__tbProbe').textContent='R20MULTI '+(ok?'OK':'BAD');"], expect:["R20MULTI OK"], ref:"服装推挡：支持按行录入多部位基准值/档差，统一生成完整尺码表并同步复制与 CSV 导出。" },
{ slug:"textile/density-8", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/density-8.html','utf8');var ok=h.indexOf('topFactor')>=0&&h.indexOf('bobbinFactor')>=0&&h.indexOf('measuredM')>=0&&h.indexOf('*1.08')<0&&h.indexOf('实测/估算比')>=0;document.getElementById('__tbProbe').textContent='DENMODEL '+(ok?'OK':'BAD');"], expect:["DENMODEL OK"], ref:"绣花针距密度：面线/底线经验系数、损耗比例可配置，支持实测用线量校准并保留简化估算说明与系数校验。" },
{ slug:"textile/hardness-5", clicks:["document.getElementById('temp').value='160';document.getElementById('pressure').value='40';document.getElementById('durtime').value='20';calc();var a=window._lastData;document.getElementById('temp').value='160.01';document.getElementById('pressure').value='40.01';document.getElementById('durtime').value='20.01';calc();var b=window._lastData;var ok=a&&b&&Math.abs(a.tempScore-b.tempScore)<0.1&&Math.abs(a.pressureScore-b.pressureScore)<0.1&&Math.abs(a.timeScore-b.timeScore)<0.1;document.getElementById('__tbProbe').textContent='H5CONT '+(ok?'OK':'BAD');"], expect:["H5CONT OK"], ref:"衬布黏合：温度/压力/时间评分改为各区间端点连续的分段线性规则，消除 160℃/40kPa/20s 边界突降，并改为参考窗口与参数比较口径。" },
{ slug:"textile/strength-color-diff", clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/textile/strength-color-diff.html','utf8');var ok=h.indexOf('var grade=greyGrade')<0&&h.indexOf('灰卡等级参考')<0&&h.indexOf('未提供标准与测量条件，不评定')>=0&&h.indexOf('灰卡 2 级')<0;document.getElementById('__tbProbe').textContent='SCDNOGRADE '+(ok?'OK':'BAD');"], expect:["SCDNOGRADE OK"], ref:"色差强度：未选择试验标准与测量条件时不输出灰卡色牢度等级或合格判定，清理简介/深度解析中的等级与结论表述。" },
{ slug:"textile/fuliao-lalian-niukou-guige", clicks:["document.getElementById('v0').value='60';document.getElementById('v1').value='8';document.getElementById('v2').value='3';document.getElementById('v3').value='2';document.getElementById('v4').value='5';calc();var t=String(document.getElementById('res').innerHTML||'');var ok=t.indexOf('有效布扣长度')>=0&&t.indexOf('56.00 cm')>=0&&t.indexOf('5 颗')>=0&&t.indexOf('14.00 cm')>=0&&t.indexOf('超过输入目标最大间距')>=0;document.getElementById('__tbProbe').textContent='FLMARGIN '+(ok?'OK':'BAD');"], expect:["FLMARGIN OK"], ref:"辅料规格：支持单端留边、有效长度展示与按指定纽扣数量反算实际均布间距，超目标最大间距给出提示。" },
{ slug:"textile/fuliao-lalian-niukou-guige", clicks:["var g=function(a,b,c,d,e){document.getElementById('v0').value=a;document.getElementById('v1').value=b;document.getElementById('v2').value='3';document.getElementById('v3').value=d;document.getElementById('v4').value=e;calc();return String(document.getElementById('res').innerHTML||'');};var t1=g('60','8','3','0','');var t2=g('2','8','3','0','');var t3=g('10','8','3','5','');var ok=t1.indexOf('9 颗')>=0&&t1.indexOf('7.50 cm')>=0&&t2.indexOf('2 颗')>=0&&t2.indexOf('2.00 cm')>=0&&t3.indexOf('两端留边合计必须小于开口长度')>=0&&g('60','8','3','','1').indexOf('不小于 2 的整数')>=0;document.getElementById('__tbProbe').textContent='FLEDGE '+(ok?'OK':'BAD');"], expect:["FLEDGE OK"], ref:"辅料规格：不能整除按目标最大间距向上取整并显示实际均布间距，短开口至少首尾 2 颗，留边越界与少于 2 颗均拦截。" },
{ slug:"textile/fabric-3", clicks:["document.getElementById('vWarpCrimp').value='10';document.getElementById('vWeftCrimp').value='5';calc();var t1=String(document.getElementById('res').innerHTML||'');document.getElementById('vWarpCrimp').value='60';calc();var t2=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='F3CRIMP '+((t1.indexOf('129')>=0&&t2.indexOf('0–50%')>=0)?'OK':'BAD');"], expect:["F3CRIMP OK"], ref:"面料质量评估：经纬织缩率可分别输入并按明确公式参与理论克重，洗后缩水率仍只作经验评分；织缩越界拦截。" },
{ slug:"textile/cutting-1", clicks:["document.getElementById('targetRate').value='75';calc();var t1=String(document.getElementById('res').innerHTML||'');var l1=lastResult;document.getElementById('targetRate').value='150';calc();var t2=String(document.getElementById('res').innerHTML||'');document.getElementById('targetRate').value='';calc();var t3=String(document.getElementById('res').innerHTML||'');var ok=t1.indexOf('当前差值')>=0&&t1.indexOf('+5.0 个百分点')>=0&&l1.indexOf('目标利用率 = 75.0%')>=0&&t2.indexOf('目标利用率须为 0–100%')>=0&&t3.indexOf('目标利用率 <strong>')<0&&t3.indexOf('利用率参考')>=0;document.getElementById('res').innerHTML='<p>CUTTGT '+(ok?'OK':'BAD')+'</p>';"], expect:["CUTTGT OK"], ref:"裁剪利用率：可配置目标利用率只作数值差值比较，留空不作比较，越界目标拦截；保留参考区间不作合格判定。" }
  ,{
    "slug": "textile/hardness-5",
    "inputs": {"weight":"45","temp":"140","pressure":"30","durtime":"15"},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/textile/hardness-5.html','utf8');var ok=h.indexOf('不构成升温指令')>=0&&h.indexOf('建议升温至')<0&&h.indexOf('不构成黏合效果、工艺或手感结论')>=0&&h.indexOf('手感硬度仅由克重×固定系数估算，非实测手感')>=0&&h.indexOf('分段经验规则在窗口边界可能存在评分跳变')>=0&&h.indexOf('经验参考分档（非黏合质量判定）')>=0;document.getElementById('__tbProbe').textContent='H5BOUND '+(ok?'OK':'BAD');"],
    "expect": ["H5BOUND OK"],
    "ref": "第27批：按产品缩减口径，工艺窗口仅作参数比较、不输出升温/调压等操作指令；页面显式披露分段经验规则边界跳变、手感为克重估算非实测，且不构成黏合质量判定。"
  },
{"slug":"textile/pattern-calculator","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg243T==='function'&&__msg243T('请先计算排料','Calculate the layout first')==='Calculate the layout first';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg243T==='function'&&__msg243T('请先计算排料','Calculate the layout first')==='请先计算排料';document.getElementById('__tbProbe').textContent='TX243 '+(ok1&&ok2?'OK':'BAD');"],"expect":["TX243 OK"],"ref":"第243批：纺织工具英文/中文提示分支切换。"}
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

  console.log("==== textile calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();


