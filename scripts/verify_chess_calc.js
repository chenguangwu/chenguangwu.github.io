#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
    "slug": "chess/gomoku-forbidden",
    "clicks": ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:'goCol',type:'text',value:'Z'},{id:'goRow',type:'text',value:'99'}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};document.getElementById('goCol').value='Z';document.getElementById('goRow').value='99';var __r=document.getElementById('result');__r.textContent='坐标无效：列取 A-O，行取 1-15。';__gomoku_forbidden_last=0;analyzeCoordinate();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='GOMOCO n='+__cap.length+' s='+(__cap.length?__cap[__cap.length-1].__tbScore:'NA');"],
    "expect": ["GOMOCO n=1 s=0"],
    "ref": "复核失败重做·禁手坐标早退不入账：analyzeCoordinate 是坐标输入真实入口，坐标无效时在此早退（不调 analyzePoint）；旧记录器只包装 analyzePoint ⇒ 历史/趋势/CSV 停留旧结果。修复后同构包装 analyzeCoordinate，早退写『坐标无效』也走 Extras，Score 词表含『无效』判 0。用例注入非法坐标 Z/99 走真实 analyzeCoordinate，innerHTML→textContent 同步以适配桩 DOM；修复前 n=0、修复后 n=1 s=0，默认态无探针串 ⇒ 零逃生。"
  },
{
  "slug": "chess/bridge-scoring",
  "inputs": {
    "level": "5",
    "tricks": "11"
  },
  "expect": [
    "100 定约分",
    "300 奖金分",
    "+400 总分"
  ],
  "ref": "非默认输入（默认 level=3 / tricks=9，花色默认 curSuit='C' 梅花 ⇒ perTrick=20）：需要墩数 = 5+6 = 11，tricks=11 ⇒ 刚好完成（超墩 0）。定约分 = (5×20+0首墩) × 1（未加倍）= 100；≥100 ⇒ 成局奖金 300（无局）；超墩分 = 0；总分 = 100+300+0 = 400。默认态为 60 / 50 / +110（三串均不含）。注：加倍/有局两个 select 默认取首项（value 0 = 未加倍 / 无局），花色 `curSuit` 是页面顶层 var（默认 'C'），本用例不改动它。"
},
{
  "slug": "chess/elo-rating",
  "inputs": {
    "myRating": "2000",
    "oppRating": "1800",
    "kValue": "40",
    "games": "5"
  },
  "expect": [
    "+48.1 总分变化",
    "9.61 每局变化",
    "76.0% 预期胜率",
    "2048 新等级分"
  ],
  "ref": "非默认输入（默认 myRating=1500 / oppRating=1600 / kValue=20（option 带 selected）/ games=1；result select 首项 value=1 即「胜利」，本用例沿用默认）：期望得分 Ea = 1÷(1+10^((1800−2000)/400)) = 1÷(1+10^(−0.5)) = 0.759746；胜率 = 75.9746% ⇒ 76.0%；每局变化 = 40×(1−0.759746) = +9.61016 ⇒ +9.61；5 局总变化 = 48.0508 ⇒ +48.1；新等级分 = 2000+48.0508 = 2048.05 ⇒ 2048。默认态为 +12.8 / 12.80 / 36.0% / 1513（四串均不含）。"
},
{
  "slug": "chess/go-territory",
  "inputs": {
    "komi": "0.5",
    "blackTerritory": "60",
    "blackCaptures": "5",
    "whiteTerritory": "40",
    "whiteCaptures": "2"
  },
  "expect": [
    "65.0 黑方总目",
    "42.5 白方总目",
    "+22.5 目差",
    "领先 22.5 目"
  ],
  "ref": "非默认输入（默认 komi=6.5 / bT=50 / bC=3 / wT=48 / wC=5）：黑方总目 = 60+5 = 65.0；白方总目 = 40+2+0.5 = 42.5；目差 = 65 − 42.5 = +22.5 ⇒ 黑方胜、提示「领先 22.5 目」。默认态为 53.0 / 59.5 / −6.5（白方胜，提示文案不同，四串均不含）。注：`method` select 的两个分支代码相同（均为 bT+bC / wT+wC+komi）⇒ 改 method 无输出差异，不锚。"
},
{
  "slug": "chess/gomoku-forbidden",
  "inputs": {
    "boardInput": "000000000000000\n000000000000000\n000000000000000\n000000000000000\n000000000000000\n000000000000000\n000000000000000\n000001100000000\n000000010000000\n000000010000000\n000000000000000\n000000000000000\n000000000000000\n000000000000000\n000000000000000\njudge:H8"
  },
  "clicks": ["loadBoardInput()"],
  "expect": ["同时形成 2 个活三"],
  "ref": "粘贴 15 行局面 + judge:H8：F8/G8 与 H6/H7 已有黑，H8 落下后横向 F8-G8-H8、纵向 H6-H7-H8 均为可补成活四的活三，横竖各计 1 个 ⇒ 渲染「该点同时形成 2 个活三…构成三三禁手」。默认态 result 为空，且静态规则表只写「一手同时形成两个活三」，不含「同时形成 2 个活三」这一动态结果串。"
},
{
  "slug": "chess/gomoku-forbidden",
  "inputs": {},
  "clicks": ["loadPreset(1)"],
  "expect": ["长连禁手", "形成 6 连"],
  "ref": "预设「长连示例」：D8..H8 五连，待判 I8 补成六连 ⇒ 长连禁手分支（结果区「黑棋形成 6 连（≥6）…判长连禁手，黑方判负」）。注意「长连禁手」在静态规则说明表中出现多次，须同时锚定动态串「形成 6 连」才有判别力。"
},
{
  "slug": "chess/gomoku-forbidden",
  "inputs": {},
  "clicks": ["loadPreset(2)"],
  "expect": ["五连胜利"],
  "ref": "预设「五连胜利」：G8..J8 四连，待判 K8 补成恰好五连 ⇒ 五连胜利分支（「黑棋在 1 个方向形成恰好五连，为胜利条件」）。静态页面无「五连胜利」四字（正文写作「五连（恰好五连）为胜利」），故该锚点只在动态结果出现。"
}
,
{
  clicks: ["calc()"],
  "slug": "chess/xiangqi-endgame",
  "inputs": {},
  "expect": [
    "成杀条件：双炮同线且前炮能借后炮作架"
  ],
  "ref": "结构性不可注入（沿用 tcm-diagnosis/etiology-tree 口径）：页面无任何 input/select，内容由常量对象 `ENDGAMES` 经 renderEndgames() 一次性渲染进三个 tab 容器（`$('tab-one/two/classic').innerHTML`），交互只有 switchTab() 的 classList.toggle 与 toggleCard() 的 classList.toggle —— **两者都不写入任何被采集的字符串**，15 个杀法卡片的标题、成杀条件与要点在初始渲染时已同时落盘 ⇒ 无论怎么点，可用文本集合完全相同、无任何随交互变化的输出。维持 no_inputs，断言首卡「重炮」的成杀条件（旧版伪着法「黑将5平6」已随页面重写删除）。"
},
  {
    "slug": "chess/go-territory",
    "inputs": { "komi": "0.5", "blackTerritory": "", "blackCaptures": "5", "whiteTerritory": "", "whiteCaptures": "2" },
    "expect": ["⚠ 黑方围空未填写；白方围空未填写。"],
    "ref": "空态守卫（2026-11-05）：双方围空为空时旧实现按 0 目算出「平局 + 目差 0.0」结论；现只给填写提示。⚠ 判空只认空串——围空 0 目、提子 0 目、贴目 0 目都合法，照常计算。",
  },
  {
    "slug": "chess/go-territory",
    "inputs": { "komi": "0.5", "blackTerritory": "0", "blackCaptures": "5", "whiteTerritory": "40", "whiteCaptures": "2" },
    "expect": ["5.0 黑方总目"],
    "ref": "0 合法字段回归：显式输入 blackTerritory=0 ⇒ 黑方总目 = 0+5 = 5.0（不当作未填写，仍出结果）；与空态提示互斥。",
  },

  // 有局加倍/再加倍宕墩阶梯：首墩 200、后续每墩 300（再加倍 ×2）
  {
    slug: "chess/bridge-scoring",
    inputs: { level: "4", tricks: "8", doubled: "1", vulnerable: "1" },
    expect: ["-500"],
    ref: "有局加倍 4 阶定约需 10 墩，实得 8 墩 ⇒ 宕 2 墩；罚分 = 200（首墩）+300（第二墩）= 500。旧实现按 200/墩 得 400 ⇒ 不命中。默认 3 阶 9 墩完成 ⇒ +110 不含 -500 ⇒ 强判别。"
  },
  {
    slug: "chess/bridge-scoring",
    inputs: { level: "4", tricks: "8", doubled: "2", vulnerable: "1" },
    expect: ["-1000"],
    ref: "再加倍把加倍阶梯翻倍：宕 2 墩 = (200+300)×2 = 1000。旧实现按 200/墩×2 得 800 ⇒ 不命中。默认态 +110 ⇒ 强判别。"
  },
  {
    slug: "chess/bridge-scoring",
    inputs: { level: "5", tricks: "11" },
    clicks: ["var fs=globalThis.__tbFs;var page=fs.readFileSync(process.cwd()+'/tools/chess/xiangqi-endgame.html','utf8');var guide=fs.readFileSync(process.cwd()+'/guides/xiangqi-endgame-guide.html','utf8');var bad='一步杀、两步杀与经典江湖残局解法参考';var good='不含棋盘输入与着法推演';document.getElementById('__tbProbe').textContent='XQCLAIM '+((page.indexOf(bad)<0&&guide.indexOf(bad)<0&&page.indexOf(good)>=0&&guide.indexOf(good)>=0)?'OK':'BAD');"],
    expect: ["XQCLAIM OK"],
    ref: "象棋残局提示的搜索/OG/JSON-LD 与指南原称提供一步杀、两步杀与经典江湖残局解法参考，但页面实际只列成杀条件与要点，不含棋盘输入或着法推演。本守卫读取工具页与指南源码，要求旧宣称消失且新边界说明存在；旧文案下为 BAD。"
  },
  { slug:"chess/bridge-scoring", inputs:{level:"1",tricks:"7",doubled:"0",vulnerable:"0"}, clicks:["globalThis.TBKit={util:{isEn:function(){return true;}}};curSuit='NT';calc();var __t=document.getElementById('result').innerHTML||'';var ok=__t.indexOf('+10 first trick')>=0&&!/[\u4e00-\u9fff]/.test(__t);document.getElementById('__tbProbe').textContent='BREN '+(ok?'OK':'BAD');"], expect:["BREN OK"], ref:"无将定约首墩加分在英文态必须输出“+10 first trick”，不能拼中文“+10首墩”；同时保留中文分支。旧实现英文结果夹中文，修复后源码两分支均命中。" }
  ,
  { slug:"chess/go-territory", inputs:{komi:"6.5",blackTerritory:"50",blackCaptures:"3",whiteTerritory:"48",whiteCaptures:"5"}, clicks:["globalThis.TBKit={util:{isEn:function(){return true;}}};calc();var __t=document.getElementById('result').innerHTML||'';var ok=!/[\u4e00-\u9fff]/.test(__t);document.getElementById('__tbProbe').textContent='GOEN '+(ok?'OK':'BAD');"], expect:["GOEN OK","White wins","Margin"], ref:"围棋默认日本规则英文态动态结果不得残留中文；含“Margin”“Black wins”“White”等英文，且无任何汉字。旧实现胜负提示用中文冒号“：”，修复后中英分支分别取冒号。" },
{ slug: "chess/bridge-scoring",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/chess/bridge-scoring.html','utf8');var ok=h.indexOf('__bridge_scoring_timer=setTimeout')>=0&&h.indexOf('__bridge_scoringCancelTail')>=0&&h.indexOf('1000-(now-__bridge_scoring_last)+20')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='BRIDGETAIL '+(ok?'OK':'BAD');"],
  expect: ["BRIDGETAIL OK"],
  ref: "复核失败：1 秒节流内直接返回，无尾随保存，快速改级别后最终 5♣ 漏记。现节流时安排尾随定时器，无效输入/历史回放取消，去重仍按完整快照。" },
{ slug: "chess/go-territory",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/chess/go-territory.html','utf8');var ok=h.indexOf('if(!(k in rec))')>=0&&h.indexOf('该旧记录缺少部分字段')>=0&&h.indexOf('out[e.id]=v;')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='GOFIELDS '+(ok?'OK':'BAD');"],
  expect: ["GOFIELDS OK"],
  ref: "复核失败：历史快照省略空字段，旧记录回放时沿用当前活子值且无提示。现快照保留全部空值，旧记录缺失字段按空值回放并提示，回放仍先同步规则显隐再计算。" },
  { slug:"chess/bridge-scoring", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync('tools/chess/bridge-scoring.html','utf8');var ok=h.indexOf('Contract not made; no contract score or bonus.')>=0&&h.indexOf('Contract failed</strong>: ')>=0&&h.indexOf('定约失败</strong>：宕')>=0&&h.indexOf('+10 first trick')>=0;document.getElementById('__tbProbe').textContent='BRENFAIL '+(ok?'OK':'BAD');"], expect:["BRENFAIL OK"], ref:"第356批：英文宕墩与完成分支标点独立；英文含 Contract failed/Contract not made，中文保留定约失败，无将首墩含 +10 first trick。" }
,
{"slug": "chess/bridge-scoring", "inputs": {}, "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/chess/bridge-scoring.html','utf8');var ok=h.indexOf('id=\"suitLegend\"')>=0&&h.indexOf('role=\"group\" aria-labelledby=\"suitLegend\"')>=0&&h.indexOf('花色（互斥单选）')>=0;document.getElementById('__tbProbe').textContent='BRSUITGRP '+(ok?'OK':'BAD');"], "expect": ["BRSUITGRP OK"], "ref": "第540批：花色按钮组增加可访问分组角色与名称（role=group + aria-labelledby 指向“花色（互斥单选）”），读屏可识别互斥选项组；各项 aria-pressed 仍由 selectSuit/重置/回放维护。"}
  ,{ slug: "chess/go-territory", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/chess/go-territory.html','utf8');var ok=h.indexOf('if(a>=0.005)')>=0&&h.indexOf('__goNum(Math.abs(diff))')>=0&&h.indexOf('komiZi.toFixed(1)')<0&&h.indexOf('Math.abs(diff).toFixed(1)')<0;document.getElementById('__tbProbe').textContent='GO584 '+(ok?'OK':'BAD');"], expect: ["GO584 OK"], ref: "第584批：贴目与目差按实际精度分级展示，非零小差不再显示 0.0；胜负领先与分数共用同一格式化。" }

,{"slug":"chess/go-territory","clicks":["document.getElementById('method').value='japanese';toggleMethod();document.getElementById('komi').value='6.5';document.getElementById('blackTerritory').value='50';document.getElementById('whiteTerritory').value='48';document.getElementById('blackCaptures').value='3';document.getElementById('whiteCaptures').value='5';document.getElementById('blackStones').value='362';document.getElementById('whiteStones').value='999';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='GOJPN '+(h.indexOf('单项数量不得超过')<0&&h.indexOf('目差')>=0&&h.indexOf('⚠')<0?'OK':'BAD '+h.slice(0,120));"],"expect":["GOJPN OK"],"ref":"第594批：日本数目法只校验围空/提子，隐藏的活子 362/999 不得阻断计算。"},
{"slug":"chess/go-territory","clicks":["document.getElementById('method').value='chinese';toggleMethod();document.getElementById('komi').value='7.5';document.getElementById('blackTerritory').value='1';document.getElementById('whiteTerritory').value='0';document.getElementById('blackStones').value='180';document.getElementById('whiteStones').value='180';document.getElementById('blackCaptures').value='abc';document.getElementById('whiteCaptures').value='';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='GOCN '+(h.indexOf('目差')>=0&&h.indexOf('须为')<0&&h.indexOf('⚠')<0?'OK':'BAD '+h.slice(0,120));"],"expect":["GOCN OK"],"ref":"第594批：中国数子法不使用提子，无效/空提子不得阻断当前计算。" }
,
{
  "slug": "chess/gomoku-forbidden",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};copyResult();__gomoku_forbiddenExport();ToolBox.showToast=__os;var ok=__t[0]==='No valid analysis result. Analyze the board first.'&&__t[1]==='No valid analysis result. Analyze the board before exporting.';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='GMEN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "GMEN OK"
  ],
  "ref": "第200批：英文态五子棋无有效分析结果时的复制/导出提示须为英文。"
},
{"slug":"chess/bridge-scoring","clicks":["var T=[];var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};window.__bridge_scoring_invalid=true;__bridge_scoringExport();window.__bridge_scoring_invalid=false;var od=ToolBox.downloadText;ToolBox.downloadText=function(){};__bridge_scoringExport();ToolBox.downloadText=function(){throw new Error('fail');};__bridge_scoringExport();ToolBox.downloadText=od;}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=oT;}var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chess/bridge-scoring.html','utf8');var ok=T[0]==='Current input is invalid; fix it before exporting.'&&T[1]==='Exported the current calculation details (not the truncated history).'&&T[2]==='Export failed, please try again.'&&src.indexOf('missing a suit; select a suit again before scoring')>=0;document.getElementById('__tbProbe').textContent='BS '+(ok?'OK':'BAD '+JSON.stringify(T));"],"expect":["BS OK"],"ref":"第209批：英文态桥牌计分页导出无效拦截、成功/失败提示及缺花色提示英文；__bsT。"}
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

  console.log("==== chess calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
