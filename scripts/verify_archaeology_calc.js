#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "archaeology/artifact-measurement",
  "inputs": {
    "len": "20",
    "wid": "10",
    "thk": "4",
    "mass": "800",
    "rim": "12",
    "base": "6"
  },
  "expect": [
    "800.0 包围盒体积 cm³",
    "0.40 厚宽比 T/W",
    "2.00 口底比"
  ],
  "ref": "非默认输入（默认 12.0/8.0/3.0/240/9.0/5.0）：近似体积 = 20×10×4 = 800.0 cm³；密度 = 800÷800 = 1.00 g/cm³；长宽比 = 20÷10 = 2.00；厚宽比 = 4÷10 = 0.40；口底比 = 12÷6 = 2.00。默认态为 288.0 / 0.83 / 1.50 / 0.38 / 1.80（三串均不含）。注：材质 select、编号/名称文本框与密度参考行只回显静态值 ⇒ 不锚。"
},
{
  "slug": "archaeology/artifact-measurement",
  "inputs": { "len": "12", "wid": "8", "thk": "3", "mass": "240", "rim": "-1", "base": "5" },
  "clicks": ["calc();"],
  "expect": ["口径须为 0.01–10000 cm 的有限数"],
  "ref": "口径填 -1 时明确报错并清空结果，不再生成负口底比或复制记录；留空仍可计算其他指标。"
},
{
  "slug": "archaeology/artifact-measurement",
  "inputs": { "len": "12", "wid": "8", "thk": "3", "mass": "240", "rim": "", "base": "-2" },
  "clicks": ["calc();"],
  "expect": ["底径须为 0.01–10000 cm 的有限数"],
  "ref": "底径填 -2 时明确报错；口径留空不影响其他指标。"
},
{
  "slug": "archaeology/artifact-measurement",
  "inputs": { "len": "12", "wid": "8", "thk": "3", "mass": "240", "rim": "9", "base": "5", "volMeas": "250" },
  "clicks": ["calc();"],
  "expect": ["实测密度 g/cm³", "参考密度（陶器）", "实测 250.0cm³"],
  "ref": "实测体积 250 cm³ ⇒ 密度 240/250 = 0.96，标记为实测密度，可与参考范围对照；不再使用包围盒 288 cm³ 的表观值。"
},
{
  "slug": "archaeology/artifact-measurement",
  "inputs": { "len": "12", "wid": "8", "thk": "3", "mass": "240" },
  "clicks": ["calc();"],
  "expect": ["表观密度 g/cm³（包围盒估算）", "不能与材料参考密度直接比较", "包围盒估算 288.0cm³"],
  "ref": "未填实测体积时密度明确标为包围盒表观值，并说明不可直接与材质参考密度比较；复制记录同样带估算前提。"
},
{
  "slug": "archaeology/artifact-measurement",
  "inputs": { "len": "0", "wid": "8", "thk": "3", "mass": "240" },
  "clicks": ["calc();var v=window._recordValid;document.getElementById('__tbProbe').textContent='RV '+(v?'BAD':'OK');"],
  "expect": ["RV OK"],
  "ref": "无效输入时记录有效状态为 false，复制函数按状态拒绝，不再依赖中英文提示开头文本；英文提示也不会被当记录复制。"
},
{
  "slug": "archaeology/site-grid",
  "inputs": { "len": "100", "wid": "60", "side": "10", "gap": "2", "mode": "cover" },
  "clicks": ["calc();"],
  "expect": ["54 探方总数", "2020.0 隔梁面积 m²"],
  "ref": "全覆盖：coverL=ceil((100+2)/(10+2))=9、coverW=ceil(62/12)=6 ⇒ 54；占地=(9×10+8×2)×(6×10+5×2)=106×70=7420，发掘=54×100=5400 ⇒ 隔梁 2020.0。旧实现 ceil(100/10)=10 忽略隔梁，得 60 个。"
},
{
  "slug": "archaeology/site-grid",
  "inputs": { "len": "100", "wid": "60", "side": "10", "gap": "2", "mode": "fit" },
  "clicks": ["calc();"],
  "expect": ["40 探方总数", "1452.0 隔梁面积 m²"],
  "ref": "边界内：fitL=floor(102/12)=8、fitW=floor(62/12)=5 ⇒ 40；占地=(8×10+7×2)×(5×10+4×2)=94×58=5452，发掘=4000 ⇒ 隔梁 1452.0；全部位于遗址范围内。"
},
{
  "slug": "archaeology/site-grid",
  "inputs": { "len": "60", "wid": "40", "side": "5", "gap": "" },
  "clicks": ["calc();"],
  "expect": ["请填写隔梁宽度"],
  "ref": "隔梁留空不再按 0 计算，明确提示；无隔梁须显式填 0。"
},
{
  "slug": "archaeology/site-grid",
  "inputs": { "len": "60", "wid": "40", "side": "5", "gap": "-1" },
  "clicks": ["calc();"],
  "expect": ["隔梁宽度不能为负数"],
  "ref": "负隔梁不再静默归零，停止计算并清空结果。"
},
{
  "slug": "archaeology/site-grid",
  "inputs": { "len": "1000", "wid": "1000", "side": "1", "gap": "0", "mode": "cover" },
  "clicks": ["calc();"],
  "expect": ["1000000 探方总数", "仅显示前 2000 个"],
  "ref": "1000×1000、1m 探方共 100 万个；坐标表限制为前 2000 行并提示，避免双重循环生成百万行冻结页面。"
},
{
  "slug": "archaeology/site-grid",
  "inputs": { "len": "3", "wid": "3", "side": "5", "gap": "1", "mode": "fit" },
  "clicks": ["calc();"],
  "expect": ["不足一个探方", "边界内无法布设完整探方"],
  "ref": "遗址小于一个探方（含隔梁）：fitL=fitW=0，边界内无完整探方，提示切换全覆盖或减小规格。"
},
{
  "slug": "archaeology/dating-method",
  "inputs": { "search": "radiocarbon", "grpFilter": "radiocarbon" },
  "clicks": ["render();"],
  "expect": ["碳-14测年", "含碳有机物"],
  "ref": "英文 radiocarbon 与中文“碳十四/碳14/c14”归一为“碳-14”，在放射性碳分组中命中“碳-14测年”；旧示例搜索“碳十四”而数据名为“碳-14测年”，连续字串不匹配返回空。"
},
{
  "slug": "archaeology/pottery-typology",
  "inputs": { "search": "彩陶", "stageFilter": "mid" },
  "clicks": ["render();"],
  "expect": ["仰韶文化", "红山文化", "马家窑文化"],
  "ref": "彩陶预设按标签同义匹配：仰韶“黑彩为主”、马家窑“繁密黑彩”虽不含“彩陶”字样，也必须与红山“彩陶”一并命中；阶段仍限定新石器中期。"
},
{
  "slug": "archaeology/pottery-typology",
  "inputs": { "search": "painted pottery", "stageFilter": "mid" },
  "clicks": ["var hit=DATA.filter(function(d){return __pottery_typologyMatch(d,'painted pottery','mid');}).map(function(d){return d.nameEn;}).sort().join(',');document.getElementById('__tbProbe').textContent='ENZZ '+hit;"],
  "expect": ["ENZZ Dawenkou,Hongshan,Majiayao,Yangshao"],
  "ref": "英文 painted pottery 归一为同一彩陶标签，中期命中仰韶/红山/马家窑/大汶口，不再因中文关键词或英文“painted decoration”措辞漏检。"
},
{
  "slug": "archaeology/pottery-typology",
  "inputs": { "search": "漩涡纹", "stageFilter": "mid" },
  "clicks": ["render();"],
  "expect": ["马家窑文化", "漩涡纹"],
  "ref": "关键词“漩涡纹”在中期文化中唯一命中马家窑文化；旧实现只匹配中文，英文用户无法检索。"
},
{
  "slug": "archaeology/pottery-typology",
  "inputs": {},
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/archaeology/pottery-typology.html','utf8');var ok=src.indexOf('id=\"potteryQuickPresets\"')>=0&&src.indexOf('potteryQuickPresets')>=0&&src.indexOf(\"values:{'search':'','stageFilter':'all'}\")>=0&&src.indexOf('setTimeout(function(){ try{ render(); }')>=0;document.getElementById('__tbProbe').textContent='POTP '+(ok?'OK':'BAD');"],
  "expect": ["POTP OK"],
  "ref": "F85：声明式彩陶预设点击后须刷新列表；默认参数须同时清空搜索词与阶段；源码守卫覆盖容器 id、默认 values 与点击刷新回调。"
},
{
  "slug": "archaeology/stats-density",
  "inputs": { "data": "1,0.4\n2,2" },
  "clicks": ["calc();"],
  "expect": ["第 1 行：0.4000 ㎡ 出土 1 件", "2.50 件/㎡", "合计：3 件 / 2.400 ㎡"],
  "ref": "面积 0.4 ㎡ 不再显示为 0 ㎡：单条保留 4 位小数，密度按原始 0.4 得 2.50；合计面积 2.4 保留精度。"
},
{
  "slug": "archaeology/stats-density",
  "inputs": { "data": "\n10abc,10;20,5" },
  "clicks": ["calc();"],
  "expect": ["第 2 行第 1 条「10abc,10」", "第 2 行第 2 条：5.000 ㎡ 出土 20 件"],
  "ref": "空行不再吞掉行号；同一行用分号分隔的多条分别标为“第 2 行第 1/2 条”，错误定位对应原始输入位置。"
},
{
  "slug": "archaeology/stats-density",
  "inputs": { "data": "-10,10" },
  "clicks": ["calc();"],
  "expect": ["第 1 行「-10,10」", "件数须为≥0的安全整数"],
  "ref": "负件数整条拒绝，提示原始输入与格式要求，不再算出 -1 件/㎡。"
},
{
  "slug": "archaeology/stats-density",
  "clicks": [
    "var got=null;TBKit={util:{isEn:function(){return false;}},export:{csv:function(f,r){got=r;}}};document.getElementById('data').value='12,4\\n6,3\\nABC,2';__stats_densityExport();var ok=!!got&&got.length===5&&got[0][0]==='类型'&&got[1][0]==='明细'&&got[1][2]===12&&Math.abs(parseFloat(got[1][3])-4)<1e-9&&Math.abs(parseFloat(got[1][4])-3)<1e-9&&got[2][2]===6&&got[3][0]==='拒绝'&&got[3][5].indexOf('ABC,2')===0&&got[4][0]==='合计'&&got[4][2]===18&&Math.abs(parseFloat(got[4][3])-7)<1e-9&&Math.abs(parseFloat(got[4][4])-2.57)<0.005;document.getElementById('__tbProbe').textContent='SDEXP '+(ok?'OK':'BAD:'+JSON.stringify(got));"
  ],
  "expect": ["SDEXP OK"],
  "ref": "导出按当前输入逐条输出，含类型列：明细/拒绝/合计；合计行件数列为总件数 18、面积 7、总密度 2.57，拒绝行保留原始输入，不再把“合计”占在件数列致总件数丢失。"
},
{
  "slug": "archaeology/dating-method",
  "clicks": ["document.getElementById('materialFilter').value='有机质';document.getElementById('ageFilter').value='10000';document.getElementById('impactFilter').value='破坏性取样';render();"],
  "expect": ["共 1 种方法", "碳-14测年"],
  "ref": "样品类别=有机质、约 10000 BP、破坏性取样，仅碳-14 满足；不再只按关键词/类别筛选。"
},
{
  "slug": "archaeology/dating-method",
  "clicks": ["document.getElementById('materialFilter').value='沉积物';render();__datingCompareClear();__datingToggleCompare('光释光测年（OSL）',true);__datingToggleCompare('热释光测年（TL）',true);document.getElementById('__tbProbe').textContent='DMC '+document.querySelectorAll('.cmp-table tbody tr').length+' '+document.querySelectorAll('.cmp-table thead th').length;"],
  "expect": ["DMC 2 6"],
  "ref": "对比区最多并排 4 种；选中 OSL 与 TL 后生成 2 行 6 列对比表，含取样影响、精度因素与来源。"
},
{
  "slug": "archaeology/dating-method",
  "clicks": ["document.getElementById('materialFilter').value='火山岩';render();"],
  "expect": ["共 3 种方法", "钾-氩法（K-Ar）", "氩-氩法（⁴⁰Ar/³⁹Ar）", "裂变径迹法"],
  "ref": "火山岩/火山矿物组多对多映射：K-Ar、Ar-Ar（kind 火山岩）与裂变径迹（kind 火山矿物）均应命中；旧实现 kind 严格相等，裂变径迹被漏掉只返回 2 种。"
},
{
  "slug": "archaeology/dating-method",
  "clicks": ["document.getElementById('materialFilter').value='牙釉/贝壳';render();"],
  "expect": ["共 2 种方法", "电子自旋共振（ESR）", "氨基酸外消旋（AAR）"],
  "ref": "牙釉/贝壳组：ESR（kind 牙釉/贝壳）与 AAR（kind 骨/牙/贝壳）均应命中；旧实现严格相等漏掉 AAR，只返回 ESR 1 种。"
},
{
  "slug": "archaeology/dating-method",
  "clicks": ["document.getElementById('materialFilter').value='加热矿物';render();"],
  "expect": ["共 2 种方法", "热释光测年（TL）", "古地磁测年"],
  "ref": "加热矿物组：TL（kind 加热矿物）与古地磁（kind 烧土/沉积岩，跨加热矿物/沉积物两组）均应命中；旧实现严格相等漏掉古地磁。"
},
{
  "slug": "archaeology/dating-method",
  "clicks": ["var captured=null;globalThis.Blob=function(parts){captured=(parts&&parts.join)?parts.join(''):String(parts);};globalThis.URL=globalThis.URL||{};URL.createObjectURL=function(){return 'blob:test';};URL.revokeObjectURL=function(){};TBKit={util:{isEn:function(){return false;}}};__dating_methodExport();var nl=String.fromCharCode(13,10);var rows=captured?captured.split(nl):[];var ok=captured&&captured.indexOf('取样影响')>=0&&captured.indexOf('精度影响因素')>=0&&captured.indexOf('来源')>=0&&captured.indexOf('Reimer et al. 2020')>=0&&captured.indexOf('破坏性取样')>=0&&rows.length===12;document.getElementById('__tbProbe').textContent='DMEXP '+(ok?'OK':'BAD rows='+rows.length+' '+String(captured).slice(0,160));"],
  "expect": ["DMEXP OK"],
  "ref": "CSV 导出按当前筛选输出全部 11 条（+表头共 12 行），表头含取样影响、精度影响因素、来源，与对比表字段一致；旧导出仅名称/类别/范围/材料/原理/精度/备注，缺限制因素与来源。"
},
{
  "slug": "archaeology/stratigraphic-matrix",
  "clicks": ["var u=document.getElementById('smUnits'),r=document.getElementById('smRels');u.value='H1\\nH2\\nH3';r.value='H1 > H2\\nH2 > H3';smRender();document.getElementById('__tbProbe').textContent='SM '+document.querySelectorAll('#smMatrix tbody tr').length+'/'+document.querySelectorAll('#smMatrix td.cell-derived').length+'/'+(document.getElementById('smErrors').style.display||'none');"],
  "expect": ["SM 3/1/none"],
  "ref": "三层序列生成 3×3 矩阵，H1→H3 为传递推导单元格，无错误提示。"
},
{
  "slug": "archaeology/stratum-identify",
  "inputs": { "search": "仰韶文化", "ageFilter": "neo" },
  "clicks": ["render();"],
  "expect": ["仰韶文化", "人面鱼纹彩陶盆"],
  "ref": "仰韶文化属新石器（neo）而非旧石器（paleo）；旧示例把筛选设为 paleo，先过滤后搜索导致无匹配。"
},

  { slug: "archaeology/stats-density", inputs: { data: "1, 0.0000001" }, expect: ["1e-7"], ref: "复核失败：合计面积 toFixed(6) 把 1e-7 舍成 0；改为 HTML 保留有效位、CSV 输出原值。" },
  { slug: "archaeology/artifact-measurement", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/archaeology/artifact-measurement.html','utf8');var ok=h.indexOf('toPrecision(4)')>=0&&h.indexOf('1900-01-01')>=0;document.getElementById('__tbProbe').textContent='AS '+(ok?'OK':'BAD');"], expect: ["AS OK"], ref: "复核失败：fmtSig 丢精度且日期未校验范围；改为 4 位有效数字 + 1900–2100 显式校验。" },

  { slug: "archaeology/site-grid", inputs: { len: "0.3", wid: "0.3", side: "0.1", gap: "0", mode: "cover" }, expect: ["9"], ref: "复核失败：0.3/0.1 浮点 2.9999999996 被 ceil 成 2；加 1e-9 容差后正确布 3×3=9。" },
  { slug: "archaeology/site-grid", inputs: { len: "10", wid: "12", side: "5", gap: "1", mode: "fit" }, expect: ["65.0"], ref: "复核失败：边缘面积用 L×Wd−外接占地会互相抵消；改为遗址与外接矩形的交集差，边界内模式留 65 m²。" },
  { slug: "archaeology/site-grid", inputs: { len: "20.000000005", wid: "20.000000005", side: "10", gap: "0", mode: "cover" }, expect: ["9"], ref: "复核重做：固定 1e-9 容差会把超出 20m 的 5e-9 差量吞掉，覆盖模式只布 2×2；容差收到 1e-12（仅吸收除法 ~1e-16 浮点噪声）后 q=2.0000000005 向上取整为 3，3×3=9。旧码 2×2=4 不命中。" },
  { slug: "archaeology/site-grid", inputs: { len: "19.999999995", wid: "19.999999995", side: "10", gap: "0", mode: "fit" }, expect: ["1"], ref: "复核重做：边界内模式 q=1.9999999995，旧 +1e-9 容差进位成 2，外接 20m 超出遗址；1e-12 容差下 floor=1，仅布 1×1=1。旧码 2×2=4 不命中。" },
  { slug: "archaeology/site-grid", inputs: { len: "20.000000000005", wid: "20.000000000005", side: "10", gap: "0", mode: "cover" }, expect: ["9"], ref: "q=2+5e-13 高于机器精度噪声，覆盖模式必须向上取整为 3×3=9；固定 1e-12 容差会把真实超出量吞掉而只布 2×2。" },
  { slug: "archaeology/site-grid", inputs: { len: "19.999999999995", wid: "19.999999999995", side: "10", gap: "0", mode: "fit" }, expect: ["1"], ref: "q=2−5e-13 虽极接近 2 但仍小于 2，边界内模式只能布 1×1=1；固定 1e-12 容差会误进位成 2、外接长度超出遗址。" },
  { slug: "archaeology/site-grid", inputs: { len: "0.000001", wid: "0.0000001", side: "0.0000001", gap: "0", mode: "cover" }, clicks: ["var rows=window._siteGridRows||[];var xs=rows.slice(1).map(function(r){return r[3];});var uniq=Array.from(new Set(xs));document.getElementById('__tbProbe').textContent='GRIDPREC '+((rows.length>=10&&uniq.length>=10)?'OK':'BAD');"], expect: ["GRIDPREC OK"], ref: "复核失败：边长 1e-7 时固定 6 位小数使坐标重复；改为按步长动态精度。" },
  { slug: "archaeology/stratigraphic-matrix", inputs: {}, clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/archaeology/stratigraphic-matrix.html','utf8');var ok=h.indexOf('d.u!==undefined||d.r!==undefined')>=0&&h.indexOf('__smParseHasErrors')>=0&&h.indexOf('无法解析的行')>=0;document.getElementById('__tbProbe').textContent='SMDRAFT '+(ok?'OK':'BAD');"], expect: ["SMDRAFT OK"], ref: "复核失败：单位为空时草稿不恢复被示例覆盖；编辑矩阵会静默丢弃无效关系行。" },

  { slug: "archaeology/dating-method", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/archaeology/dating-method.html','utf8');var ok=h.indexOf('cb.checked=false')>=0&&h.indexOf('Sampling impact')>=0;__datingCompareNames=DATA.slice(0,4).map(function(d){return d.name;});__datingToggleCompare(DATA[4].name,true);ok=ok&&__datingCompareNames.length===4;document.getElementById('__tbProbe').textContent='DATECMP '+(ok?'OK':'BAD');"], expect: ["DATECMP OK"], ref: "复核失败：选满 4 项后第 5 个复选框仍显示选中且卡片无取样影响；改为回退勾选并补卡片字段。" }


,{ slug:"archaeology/stratigraphic-matrix", inputs:{}, clicks:['var u=["constructor","toString","__proto__","H1"],r=[["constructor","toString"],["__proto__","H1"]],v=smValidateImport({units:u,relations:r}),c=smClosure(u,r),d=c.direct.get("constructor"+String.fromCharCode(0)+"toString"),rv=c.reach.get("constructor"),pv=c.reach.get("__proto__");document.getElementById("__tbProbe").textContent="SMSPEC "+((v.errors.length===0&&d===1&&rv["toString"]===1&&pv["H1"]===1)?"OK":"BAD "+JSON.stringify(v.errors));'], expect:["SMSPEC OK"], ref:"constructor / toString / __proto__ 作为单位名时必须按普通名称处理，不能被对象原型键误判重复或丢失。" },{ slug:"archaeology/stratigraphic-matrix", inputs:{}, clicks:['var a=[];for(var i=1;i<=201;i++)a.push("U"+i);document.getElementById("smUnits").value=a.join(String.fromCharCode(10));document.getElementById("smRels").value="U201 > U200";smRender();document.getElementById("__tbProbe").textContent="SM201 "+((document.getElementById("smErrors").textContent.indexOf("已停止生成")>=0&&document.getElementById("smMatrix").innerHTML===""&&document.getElementById("smUnits").value.split(String.fromCharCode(10)).length===201)?"OK":"BAD");'], expect:["SM201 OK"], ref:"201 个单位时必须在构图前停止，保留原文并提示拆分；旧实现截断 units 但 seen 仍含第 201 个，构图 adj 缺失后抛错。" }
,{ slug:"archaeology/stratigraphic-matrix", inputs:{smUnits:"A\nB\nC",smRels:"A > B\nB > C\nC > A"}, clicks:['smRender();var m=String(document.getElementById("smMatrix").innerHTML),e=String(document.getElementById("smErrors").textContent);document.getElementById("__tbProbe").textContent="SMCYC "+((e.indexOf("循环")>=0&&m.indexOf("已暂停推导关系")>=0&&m.indexOf("⇢")<0&&m.indexOf("↑")>=0)?"OK":"BAD");'], expect:["SMCYC OK"], ref:"存在循环时暂停推导闭包，矩阵只显示直接关系，避免同时呈现互斥的上下层推导。" }
,{ slug:"archaeology/stratigraphic-matrix", inputs:{}, clicks:['var nl=String.fromCharCode(10);document.getElementById("smUnits").value="X"+nl+"Y";document.getElementById("smRels").value="X > Y";var oc=window.confirm;window.confirm=function(){return true;};smSample();var loaded=document.getElementById("smUnits").value;smUndoSample();window.confirm=oc;document.getElementById("__tbProbe").textContent="SMUNDO "+((loaded.indexOf("H1")>=0&&document.getElementById("smUnits").value==="X"+nl+"Y"&&document.getElementById("smRels").value==="X > Y")?"OK":"BAD");'], expect:["SMUNDO OK"], ref:"载入示例必须确认并保留原内容，撤销后原单位与关系完整恢复；旧实现直接覆盖且无撤销。" },{ slug:"archaeology/stratigraphic-matrix", inputs:{smUnits:"A\nB",smRels:"A > B\nBAD"}, clicks:['smRender();var before=document.getElementById("smRels").value;var msg="";alert=function(m){msg+=String(m);};var ret=smWriteRels();document.getElementById("__tbProbe").textContent="SMKEEP "+((ret===false&&before===document.getElementById("smRels").value&&msg.indexOf("不能重写原文")>=0)?"OK":"BAD");'], expect:["SMKEEP OK"], ref:"存在未解析关系行时禁止重写输入框，保留待修原文；旧实现用有效关系覆盖整框，静默删除错误行。" }
,{ slug:"archaeology/stratigraphic-matrix", inputs:{smUnits:"A\nB\nC",smRels:"A > B\nA > B\nB > C"}, clicks:['smRender();smWriteRels();var v=document.getElementById("smRels").value;var n=v.split(String.fromCharCode(10)).filter(function(x){return x==="A > B";}).length;document.getElementById("__tbProbe").textContent="SMDUP "+((n===2&&v.indexOf("B > C")>=0)?"OK":"BAD "+v);'], expect:["SMDUP OK"], ref:"重复关系仅作警告；矩阵编辑/重写时保留重复原始行，不能把草稿静默去重删除，有效关系 B>C 仍保留。" }
,{ slug:"archaeology/stratigraphic-matrix", inputs:{smUnits:"A\nB",smRels:"A > B\nA > B"}, clicks:['smRender();smRemoveRel(0);var v=document.getElementById("smRels").value;document.getElementById("__tbProbe").textContent="SMDEL "+((v.trim()==="")?"OK":"BAD "+v);'], expect:["SMDEL OK"], ref:"重复关系不能导致删除失效：两条 A>B 中仅一条有效，删除有效关系时必须同步移除同对重复原始行，重解析不得再次变回有效关系。" }
,{ slug:"archaeology/stratigraphic-matrix", inputs:{}, clicks:['var v=smValidateImport({units:["A","A"],relations:[["A","B"],[["A"],"B"]]});var c=smValidateImport({units:["A","B"],relations:[["A","B"],["B","A"]]});document.getElementById("__tbProbe").textContent="SMIMP "+((v.errors.length>1&&c.errors.join("").indexOf("循环")>=0)?"OK":"BAD "+JSON.stringify(v.errors));'], expect:["SMIMP OK"], ref:"导入必须在替换前完整校验重复单位、关系形状、缺失端点与循环；旧实现只查数组形状即覆盖草稿。" }
,{ slug:"archaeology/stratigraphic-matrix", inputs:{}, clicks:['var v=smValidateImport({units:null,relations:[]});var ok=v&&Array.isArray(v.errors)&&v.errors.length>0&&Array.isArray(v.units)&&Array.isArray(v.rels);document.getElementById("__tbProbe").textContent="SMIMPSHAPE "+(ok?"OK":"BAD "+JSON.stringify(v));'], expect:["SMIMPSHAPE OK"], ref:"形状非法（units 非数组）必须返回与调用方一致的 {errors,units,rels} 对象；旧实现返回数组，调用方读 v.errors 误判通过，随后 v.units.join 抛错被误报为 JSON 无法解析。" }
,{ slug:"archaeology/stratigraphic-matrix", inputs:{smUnits:"A\nB",smRels:"A > B\nBAD"}, clicks:['smRender();var msg="";alert=function(m){msg+=String(m);};smExportJson();document.getElementById("__tbProbe").textContent="SMEXP "+((msg.indexOf("停止导出")>=0)?"OK":"BAD");'], expect:["SMEXP OK"], ref:"存在未解析行时停止导出，避免导出的有效子集让用户误以为草稿完整。" },
  { slug: "archaeology/artifact-measurement", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/archaeology/artifact-measurement.html','utf8');var g=globalThis.__tbFs.readFileSync(process.cwd()+'/guides/artifact-measurement-guide.html','utf8');var ok=h.indexOf('考古测量规范')<0&&g.indexOf('考古测量规范')<0&&h.indexOf('常用测量字段')>=0;document.getElementById('__tbProbe').textContent='ARCHCLAIM '+(ok?'OK':'BAD');"], expect: ["ARCHCLAIM OK"], ref: "页面与指南不得宣称按某考古测量规范/标准记录；只承诺常用测量字段，具体建档以遗址田野操作规程与文博单位要求为准。" }
];
async function main() {
  const only = process.argv.slice(2);
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  let pass = 0; const fails = [
  { slug: "archaeology/stats-density",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/archaeology/stats-density.html','utf8');var ok=h.indexOf('密度(件/㎡，保留2位)')<0&&h.indexOf('Density (pcs/m2, 2 dp)')<0&&h.indexOf('小非零值取有效数字')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='DENSHDR '+(ok?'OK':'BAD');"],
    expect: ["DENSHDR OK"],
    ref: "复核失败：CSV 表头仍写固定两位小数，与 fmtDensity 对小非零值取有效数字不符。现表头明确常规两位、小非零值有效数字。源码守卫断言。"
  },

  { slug: "archaeology/artifact-measurement",
    inputs: { len: "1.234", wid: "100", thk: "1", mass: "100" },
    clicks: ["calc();"],
    expect: ["0.01234"],
    ref: "复核失败：长宽比 0.01234 结果卡固定两位显示 0.01，记录却是 0.01234。现结果卡改用与记录一致的四位有效数字格式。" },

  { slug: "archaeology/pottery-typology",
    clicks: ["var a=DATA.filter(function(d){return __pottery_typologyMatch(d,'彩陶不存在','all');}).length;var b=DATA.filter(function(d){return __pottery_typologyMatch(d,'彩陶','all');}).length;var c=DATA.filter(function(d){return __pottery_typologyMatch(d,'彩陶 红山','all');}).length;document.getElementById('__tbProbe').textContent='POTKW '+(a===0&&b>0&&c>=0?'OK':'BAD a='+a+' b='+b+' c='+c);"],
    expect: ["POTKW OK"],
    ref: "复核失败：彩陶别名分支丢弃其余关键词，搜「彩陶不存在」仍导出四项。现别名命中后保留剩余关键词继续匹配，列表与导出共用同一函数。" },
  { slug: "archaeology/stratigraphic-matrix",
    clicks: ["var v=smValidateImport({units:['A>B','C>D','E＞F','G→H','I\nJ','正常'],relations:[['A>B','C>D']]});var rej=v.errors.filter(function(e){return e.indexOf('分隔符')>=0||e.indexOf('separator')>=0;}).length;var ok=smValidateImport({units:['A','B'],relations:[['A','B']]});document.getElementById('__tbProbe').textContent='SMIMPORT '+(rej===4&&ok.errors.length===0?'OK':'BAD rej='+rej+' okerr='+ok.errors.length);"],
    expect: ["SMIMPORT OK"],
    ref: "复核失败：导入 JSON 单位名含 >、＞、→ 或换行时，写入逐行文本后会被关系解析拆错；现导入校验拒绝此类名称，关系解析也同步拦截。" },
  { slug: "archaeology/stratum-identify",
    clicks: ["var a=globalThis.__tbFs.readFileSync('tools/archaeology/stratum-identify.html','utf8');var b=globalThis.__tbFs.readFileSync('guides/stratum-identify-guide.html','utf8');var c=globalThis.__tbFs.readFileSync('i18n/tools/content_deepdive.json','utf8');var bad=a.indexOf('被打破的单位晚于打破它的单位')>=0||b.indexOf('被打破的单位晚于打破它的单位')>=0||c.indexOf('被打破的单位晚于打破它的单位')>=0;var ok=a.indexOf('打破者晚于被打破单位')>=0&&a.indexOf('灰坑 B 打破堆积 A')>=0&&b.indexOf('打破者晚于被打破单位')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='STRATORDER '+((ok&&!bad)?'OK':'BAD ok='+ok+' bad='+bad);"],
    expect: ["STRATORDER OK"],
    ref: "复核失败：正文把切割先后写反。现统一为打破者晚于被打破单位，并给出灰坑 B 打破堆积 A、填土 C 晚于 B 的示例；工具页、指南、深度解析数据源均无旧口径。"
  },
  { slug: "archaeology/stratum-identify",
    clicks: ["var h=globalThis.__tbFs.readFileSync('tools/archaeology/stratum-identify.html','utf8');var blocks=h.match(/data-tb-presets='([^']+)'/);var ok=false;if(blocks){try{var list=JSON.parse(blocks[1]);ok=list.length>=2&&list.every(function(p){return p.values&&p.values.regionFilter==='all'&&p.values.evidenceFilter==='all'&&p.values.ageFilter;});}catch(e){}}var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='STRATPRESET '+(ok?'OK':'BAD');"],
    expect: ["STRATPRESET OK"],
    ref: "复核失败：预设只改搜索/时代，残留地域或证据筛选导致空结果。现默认与仰韶两个预设都完整重置 search/ageFilter/regionFilter/evidenceFilter，点击后四项同时生效。"
  }
];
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

  console.log("==== archaeology calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
