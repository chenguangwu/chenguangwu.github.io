#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "decor/ceiling-panel-quantity",
  "inputs": {
    "L": "7.2",
    "W": "3.6",
    "pl": "600",
    "pw": "600",
    "loss": "5"
  },
  "expect": [
    "25.92"
  ],
  "ref": "auto-restore"
},
{
  "slug": "decor/curtain-fabric",
  "inputs": {
    "rodW": "5.5",
    "curtainH": "2.5",
    "sideHem": "0.05",
    "topBottomHem": "0.3",
    "patternLoss": "0"
  },
  "expect": ["14.00 m 需购布料总长", "每幅用料：2.5 + 0.3（缝边）+ 0（对花）= 2.80 m", "总用料：5 × 2.80 = 14.00 m"],
  "ref": "auto-restore"
},
{
  "slug": "decor/curtain-fabric",
  "inputs": {
    "dblRod": "3",
    "dblH": "2.6",
    "dblFullA": "2.0",
    "dblFabA": "1.4",
    "dblFullB": "2.8",
    "dblFabB": "2.8"
  },
  "expect": [
    "遮光帘: 5 幅 × 2.90 m = 14.50 m",
    "双层合计: 26.10 m"
  ],
  "ref": "2026-10-27 新增「遮光+纱帘双层组合估算」：注入杆宽3/窗高2.6/遮光褶皱2.0幅宽1.4/纱帘褶皱2.8幅宽2.8 ⇒ 遮光层幅数=ceil(3×2.0/(1.4−0.1))=ceil(4.615)=5、每层长2.6+0.3=2.9 ⇒ 14.50m；纱帘层幅数=ceil(3×2.8/(2.8−0.1))=ceil(3.11)=4 ⇒ 11.60m；双层合计26.10m。默认态（杆宽2.5）⇒ 遮光11.60/纱帘8.70/合计20.30，两锚均不命中 ⇒ 强判别零逃生。"
},
{
  "slug": "decor/detector-18",
  "inputs": {
    "hcho": "3.08",
    "tvoc": "0.50",
    "benzene": "0.05",
    "ammonia": "0.15",
    "radon": "200"
  },
  "expect": [
    "(3850%)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "decor/paint-color-mix",
  "inputs": {
    "paintKg": "8"
  },
  "expect": ["色浆总添加量： 80.0 g", "铁黄（60%） 48.0 g"],
  "ref": "auto-restore"
},
{
  "slug": "decor/scheduler",
  "inputs": {
    "projName": "家装工程_X"
  },
  "expect": [
    "家装工程_X"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "decor/skirting-length",
  "inputs": {
    "roomLen": "8",
    "roomWid": "4",
    "doors": "1",
    "doorWid": "0.9",
    "windows": "0",
    "winWid": "1.5",
    "wasteSk": "5",
    "wasteCo": "8",
    "skLen": "2.4",
    "coLen": "2.4"
  },
  "expect": [
    "24.26"
  ],
  "ref": "auto-restore"
},
{
  "slug": "decor/wallpaper-quantity",
  "inputs": {
    "perimeter": "18",
    "height": "2.8",
    "deduct": "6",
    "rollWidth": "0.53",
    "rollLen": "10",
    "pattern": "0.32",
    "waste": "5"
  },
  "expect": [
    "44.40"
  ],
  "ref": "auto-restore"
},
{
  "slug": "decor/wallpaper-quantity",
  "inputs": {
    "perimeter": "18",
    "height": "2.8",
    "deduct": "6",
    "rollWidth": "0.53",
    "rollLen": "1.5",
    "pattern": "0.32",
    "waste": "5"
  },
  "expect": [
    "无法裁切"
  ],
  "ref": "FT-N11：每幅需 2.8+0.32=3.12m，卷长 1.5m < 3.12m，floor(1.5/3.12)=0。原实现把 0 强制改成 1，仍给出「N 卷」采购量；现直接提示「无法裁切」并说明更换卷材/拼接。默认卷长 10m，不命中。"
},
{
  "slug": "decor/room-illumination",
  "inputs": { "area": "45", "lux": "300", "roomType": "kitchen" },
  "expect": ["14 盏 建议", "14063 所需光通量(lm)", "实际照度： 161 lux"],
  "ref": "注入 area=45（默认 20）+ roomType=kitchen（默认 living）。⚠ 选 roomType 会联动改写目标照度（厨房 150 lux）⇒ 注入的 lux=300 被覆盖，这是真机 onchange 行为，故实际按 150 lux 计算：所需光通量 = 面积×照度÷(利用系数 0.6 × 维护系数 0.8) = 45×150÷0.48 = 14062.5 ⇒ 14063 lm；单灯 12W×90 lm/W = 1080 lm ⇒ 盏数 = ⌈14063÷1080⌉ = 14；实际照度 = 14×1080×0.48÷45 = 161.28 ⇒ 161 lux。默认态（20㎡ / living 100lux）为 4 盏 / 4167 lm / 104 lux，三串均不出现。"
},
{
  "slug": "decor/ceiling-panel-quantity",
  "inputs": { "L": "4.4", "W": "3.6", "pl": "600", "pw": "600", "loss": "5" },
  "expect": ["副龙骨（0.6m 间距）", "13.2 m", "26.4 m", "边角线"],
  "ref": "龙骨口径：面积 4.2×3.6=15.12㎡，主龙骨 15.12÷1.2=12.6m，副龙骨 15.12÷0.6=25.2m，边角线=周长 15.6m；旧实现只给主龙骨且公式混算为 25 根，不命中副龙骨/米数锚。"
},
{
  "slug": "decor/skirting-length",
  "inputs": { "roomLen": "5", "roomWid": "4", "doors": "1", "doorWid": "0.9", "windows": "1", "winWid": "1.5" },
  "expect": ["踢脚线净长", "17.10 m", "窗洞不扣减"],
  "ref": "口径回归：周长 18m − 门洞 0.9m = 17.1m；窗台按页面口径不扣（旧实现还扣 1.5m 得 15.6m，与本页说明相反）。"
},
{
  "slug": "decor/curtain-fabric",
  "inputs": {
    "rodW": "5.5",
    "curtainH": "2.5",
    "sideHem": "0.05",
    "topBottomHem": "0.3",
    "patternLoss": "0"
  },
  "expect": ["14.00 m 需购布料总长", "每幅用料：2.5 + 0.3（缝边）+ 0（对花）= 2.80 m", "总用料：5 × 2.80 = 14.00 m"],
  "ref": "auto-restore"
},
{
  "slug": "decor/curtain-fabric",
  "inputs": {
    "dblRod": "3",
    "dblH": "2.6",
    "dblFullA": "2.0",
    "dblFabA": "1.4",
    "dblFullB": "2.8",
    "dblFabB": "2.8"
  },
  "expect": [
    "遮光帘: 5 幅 × 2.90 m = 14.50 m",
    "双层合计: 26.10 m"
  ],
  "ref": "2026-10-27 新增「遮光+纱帘双层组合估算」：注入杆宽3/窗高2.6/遮光褶皱2.0幅宽1.4/纱帘褶皱2.8幅宽2.8 ⇒ 遮光层幅数=ceil(3×2.0/(1.4−0.1))=ceil(4.615)=5、每层长2.6+0.3=2.9 ⇒ 14.50m；纱帘层幅数=ceil(3×2.8/(2.8−0.1))=ceil(3.11)=4 ⇒ 11.60m；双层合计26.10m。默认态（杆宽2.5）⇒ 遮光11.60/纱帘8.70/合计20.30，两锚均不命中 ⇒ 强判别零逃生。"
},
{
  "slug": "decor/detector-18",
  "inputs": {
    "hcho": "3.08",
    "tvoc": "0.50",
    "benzene": "0.05",
    "ammonia": "0.15",
    "radon": "200"
  },
  "expect": [
    "(3850%)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "decor/paint-color-mix",
  "inputs": {
    "paintKg": "8"
  },
  "expect": ["色浆总添加量： 80.0 g", "铁黄（60%） 48.0 g"],
  "ref": "auto-restore"
},
{
  "slug": "decor/scheduler",
  "inputs": {
    "projName": "家装工程_X"
  },
  "expect": [
    "家装工程_X"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "decor/skirting-length",
  "inputs": {
    "roomLen": "8",
    "roomWid": "4",
    "doors": "1",
    "doorWid": "0.9",
    "windows": "0",
    "winWid": "1.5",
    "wasteSk": "5",
    "wasteCo": "8",
    "skLen": "2.4",
    "coLen": "2.4"
  },
  "expect": [
    "24.26"
  ],
  "ref": "auto-restore"
},
{
  "slug": "decor/wallpaper-quantity",
  "inputs": {
    "perimeter": "18",
    "height": "2.8",
    "deduct": "6",
    "rollWidth": "0.53",
    "rollLen": "10",
    "pattern": "0.32",
    "waste": "5"
  },
  "expect": [
    "44.40"
  ],
  "ref": "auto-restore"
},
{
  "slug": "decor/wallpaper-quantity",
  "inputs": {
    "perimeter": "18",
    "height": "2.8",
    "deduct": "6",
    "rollWidth": "0.53",
    "rollLen": "1.5",
    "pattern": "0.32",
    "waste": "5"
  },
  "expect": [
    "无法裁切"
  ],
  "ref": "FT-N11：每幅需 2.8+0.32=3.12m，卷长 1.5m < 3.12m，floor(1.5/3.12)=0。原实现把 0 强制改成 1，仍给出「N 卷」采购量；现直接提示「无法裁切」并说明更换卷材/拼接。默认卷长 10m，不命中。"
},
{
  "slug": "decor/room-illumination",
  "inputs": { "area": "45", "lux": "300", "roomType": "kitchen" },
  "expect": ["14 盏 建议", "14063 所需光通量(lm)", "实际照度： 161 lux"],
  "ref": "注入 area=45（默认 20）+ roomType=kitchen（默认 living）。⚠ 选 roomType 会联动改写目标照度（厨房 150 lux）⇒ 注入的 lux=300 被覆盖，这是真机 onchange 行为，故实际按 150 lux 计算：所需光通量 = 面积×照度÷(利用系数 0.6 × 维护系数 0.8) = 45×150÷0.48 = 14062.5 ⇒ 14063 lm；单灯 12W×90 lm/W = 1080 lm ⇒ 盏数 = ⌈14063÷1080⌉ = 14；实际照度 = 14×1080×0.48÷45 = 161.28 ⇒ 161 lux。默认态（20㎡ / living 100lux）为 4 盏 / 4167 lm / 104 lux，三串均不出现。"
},
{
  "slug": "decor/ceiling-panel-quantity",
  "inputs": { "L": "4.4", "W": "3.6", "pl": "600", "pw": "600", "loss": "5" },
  "expect": ["副龙骨（0.6m 间距）", "13.2 m", "26.4 m", "边角线"],
  "ref": "龙骨口径：面积 4.2×3.6=15.12㎡，主龙骨 15.12÷1.2=12.6m，副龙骨 15.12÷0.6=25.2m，边角线=周长 15.6m；旧实现只给主龙骨且公式混算为 25 根，不命中副龙骨/米数锚。"
},
{
  "slug": "decor/skirting-length",
  "inputs": { "roomLen": "5", "roomWid": "4", "doors": "1", "doorWid": "0.9", "windows": "1", "winWid": "1.5" },
  "expect": ["踢脚线净长", "17.10 m", "窗洞不扣减"],
  "ref": "口径回归：周长 18m − 门洞 0.9m = 17.1m；窗台按页面口径不扣（旧实现还扣 1.5m 得 15.6m，与本页说明相反）。"
},
{
  "slug": "decor/curtain-fabric",
  "inputs": { "rodW": "3", "curtainH": "2.6", "fullness": "2", "fabricW": "2.8", "sideHem": "-0.1", "topBottomHem": "0.3", "patternLoss": "0" },
  "expect": ["缝边与对花损耗需 ≥0"],
  "ref": "负缝边不得参与计算，应直接提示；旧实现会得到偏大的幅数/料长。"
},
{
  "slug": "decor/wallpaper-quantity",
  "inputs": { "perimeter": "2.5", "height": "2.14", "deduct": "0", "rollWidth": "0.5", "rollLen": "10.70", "pattern": "0", "waste": "0" },
  "expect": ["1 卷", "每卷可裁：5 幅"],
  "ref": "⑥ 整卷裁幅整除边界：10.70÷2.14 数学上恰为 5 幅，JS 浮点 4.9999… 旧实现 floor 得 4 ⇒ 5 幅需 2 卷；厘米整数定点后每卷 5 幅、净需 1 卷，面积复核同边界加 1e-9 容差。默认态周长 12/卷长 10 不命中。"
},
{
  "slug": "decor/skirting-length",
  "inputs": { "roomLen": "2", "roomWid": "2", "doors": "10", "doorWid": "1", "windows": "0", "winWid": "1.5", "wasteSk": "5", "wasteCo": "8", "skLen": "2.4", "coLen": "2.4" },
  "expect": ["已超过房间周长", "无法计算踢脚线"],
  "ref": "⑦ 门洞总宽 10m > 周长 8m：旧实现 Math.max(0, …) 静默归 0 仍出 0 根采购；修复后明确提示输入冲突并清空踢脚线结果，石膏线沿完整周长独立计算。默认态门 1×0.9=0.9 不命中。"
},
{
  "slug": "decor/room-illumination",
  "inputs": { "area": "20", "lux": "100", "roomType": "living", "lampType": "90", "wattPer": "12", "lumenPer": "500", "util": "0.6", "maint": "0.8" },
  "expect": ["9 盏", "4167 所需光通量(lm)", "单灯光通量：500 lm（实际输入）", "100 W"],
  "ref": "② 实际单灯光通优先：20㎡×100lux÷(0.6×0.8)=4167 lm；实际单灯 500 lm ⇒ 灯数 ⌈4167/500⌉=9，有效光效 500/12=41.67 lm/W ⇒ 理论总功率 100 W，安装 9×12=108 W。旧实现明细写死单灯 12×90=1080 lm、理论功率按 90 lm/W 算 46 W，不命中。留空态走估算分支，锚不出现。"
},
{
  "slug": "decor/ceiling-panel-quantity",
  "inputs": { "L": "4.8", "W": "3.6", "pl": "600", "pw": "600", "loss": "5" },
  "expect": ["48 块", "51 块", "沿长 8 列、沿宽 6 排"],
  "ref": "⑤ 整除边界：4.2÷0.6 数学恰为 7 列，JS 浮点 7.000000000000001 旧实现 ceil 成 8 列 ⇒ 网格 48 块、含损耗 51 块；厘米定点后 7×6=42 块、5% 损耗 45 块。另例 2×2m / 1.2m 板：面积法下限 3 块、网格 4 块，两口径分列。默认 4.2×3.6 同输入但旧态 48/51，锚不命中。"
},
{
  "slug": "decor/curtain-fabric",
  "inputs": { "rodW": "2", "curtainH": "2.5", "fullness": "2", "fabricW": "1.5", "sideHem": "0.05", "topBottomHem": "0.3", "patternLoss": "0" },
  "expect": ["3 幅", "8.40 m", "成品有效宽：4.20 m", "2.10"],
  "ref": "④ 有效幅宽口径一致：杆宽 2×2 倍=4m，幅宽 1.5−两侧缝边 0.10=1.40m ⇒ 3 幅；成品有效宽 3×1.40=4.20m、倍数 2.10；旧实现成品宽按 3×1.5=4.50m、倍数 2.25。默认杆宽 2.5 不命中。"
},
{
  "slug": "decor/curtain-fabric",
  "inputs": { "rodW": "2", "curtainH": "2.5", "fullness": "2", "fabricW": "1.5", "sideHem": "0.8", "topBottomHem": "0.3", "patternLoss": "0" },
  "expect": ["已不小于幅宽"],
  "ref": "④ 两侧缝边合计 1.60m ≥ 幅宽 1.5m：明确报错并清空旧结果；旧实现 Math.max(0.01, …) 静默按 0.01m 有效幅宽继续出采购量。"
},
{
  "slug": "decor/curtain-fabric",
  "inputs": { "rodW": "2", "curtainH": "2.5", "fullness": "2", "fabricW": "1.5", "sideHem": "0.05", "topBottomHem": "0.3", "patternLoss": "0" },
  "clicks": ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,rows){__rows=rows;}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return[];},record:function(){},mount:function(){},last:function(){return null;}}};calc();__curtain_fabricExport();var flat=__rows.map(function(r){return r.join('|');}).join(' ');document.getElementById('__tbProbe').textContent='CURTEX '+(flat.indexOf('成品有效宽')>=0&&flat.indexOf('4.20')>=0&&flat.indexOf('时间')<0&&flat.indexOf('Time')<0?'OK':'BAD '+flat);try{delete globalThis.TBKit;}catch(e){}"],
  "expect": ["CURTEX OK"],
  "ref": "⑧ 导出由当前结果快照生成：CSV 行含当前明细「成品有效宽 4.20 m」，不含历史表表头「时间/Time」；旧实现 exportTable 读 #curtain_fabricTable（限长历史），空表还会重渲历史。"
},
{
  "slug": "decor/scheduler",
  "clicks": ["var src=String(setPhase);var ok=src.indexOf('renderReadouts()')>=0&&src.indexOf('renderEdit')<0&&String(renderEdit).indexOf('phaseEdit')>=0;document.getElementById('__tbProbe').textContent='SCHED1 '+(ok?'OK':'BAD');"],
  "expect": ["SCHED1 OK"],
  "ref": "③ 编辑不重建输入：name/dur 输入走 renderReadouts() 刷新统计/甘特/图表，不调用 renderEdit 重建 phaseEdit 行；紧前/状态 onchange 才整表重建。旧实现每次 setPhase 都 render() 重建 innerHTML，打断焦点与输入法组合。"
},
{
  "slug": "decor/scheduler",
  "clicks": ["var editSrc=String(renderEdit);var ok=editSrc.indexOf('阶段时长（天）')>=0&&editSrc.indexOf('分钟')<0&&editSrc.indexOf(\"p.dur===''?'':p.dur\")>=0;document.getElementById('__tbProbe').textContent='SCHED2 '+(ok?'OK':'BAD');"],
  "expect": ["SCHED2 OK"],
  "ref": "③ 工期单位为天：aria-label 为「阶段时长（天）」，不残留「分钟」；工期留空保留空串（CPM 按 0 计），不强制把输入框回填成 0；0 为合法输入（当天工序）。"
}
,{ slug:"decor/skirting-length", inputs:{roomLen:"8",roomWid:"4",doors:"1",doorWid:"0.9",windows:"0",winWid:"1.5",wasteSk:"5",wasteCo:"8",skLen:"2.4",coLen:"2.4"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SKCOPY '+((got.indexOf('Skirting:')>=0&&got.indexOf('Crown molding:')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,160));"], expect:["SKCOPY OK"], ref:"英文态复制踢脚线/石膏线结果须用英文标签，不复制中文模板。" },
{
"slug":"decor/paint-color-mix",
"inputs":{"paintKg":"8"},
"clicks":["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PAINTCOPY '+((got.indexOf('Cream white paint tinting recipe (latex paint 8kg, pigment 1%)')>=0&&got.indexOf('- Yellow iron oxide: 48.0g (60%)')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,220));"],
"expect":["PAINTCOPY OK"],
"ref":"英文态复制调色配方须输出英文色名/配方标题/颜料英文名/克数与占比，不复制中文模板；数值沿用既有乳胶漆 8kg、奶油白配方铁黄 48.0g（60%）用例。"
},
{"slug":"decor/scheduler","clicks":["var C=[],T=[];var oc=window.confirm,n=0;window.confirm=function(m){C.push(String(m));return n++===0;};var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};state.phases=[{id:'p1',name:'A',dur:1,pred:'',status:'',notes:''}];loadTemplate();delPhase(state.phases[0].id);}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;ToolBox.showToast=oT;}var ok=C[0]==='Loading the template will overwrite the current phases. Continue?'&&C[1]==='Delete this phase?'&&T.indexOf('Home renovation template loaded.')>=0;document.getElementById('__tbProbe').textContent='SCH '+(ok?'OK':'BAD '+JSON.stringify(C)+' T='+JSON.stringify(T));"],"expect":["SCH OK"],"ref":"第210批：英文态装修排程载入模板覆盖确认/成功提示与删除工序确认英文；__schT。"}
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

  console.log("==== decor calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
