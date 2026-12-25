#!/usr/bin node
"use strict";
const fs = require("fs");
const { runCase } = require("./verify_it_calc.js");
const __REAL_EXIT = process.exit.bind(process);
globalThis.__tbFs = fs;
const CASES = [
{
  "slug": "accessibility/braille-translator",
  "inputs": {"srcInput": ""},
  "clicks": ["doTranslate()"],
  "expect": ["请输入文本后再转译。"],
  "ref": "空输入守卫：清空 srcInput 后点转译，必须给输入提示，不得输出「原文：（空）字母 0 个 · 数字 0 个 · 盲文符号 0 格」的伪统计；默认 hello 2026 不含该提示。"
},
{
  "slug": "accessibility/braille-translator",
  "inputs": {"srcInput": "Infinity"},
  "expect": ["Infinity"],
  "forbidden": ["计算结果含无效值"],
  "ref": "本批卡：普通词 Infinity 经转义进入统计/结果 HTML，旧实现对整段 HTML 搜索 Infinity/NaN 子串并误报「计算结果含无效值」；现只在数值字段判有限性，用户文本原样展示。默认 hello 2026 不含 Infinity。"
},
{
  "slug": "accessibility/braille-translator",
  "inputs": {
    "srcInput": "ab",
    "caseSel": "upper"
  },
  "expect": [
    "⠠⠁⠠⠃",
    "原文： AB 字母 2 个 · 数字 0 个 · 盲文符号 4 格"
  ],
  "ref": "盲文翻译：注入 ab + caseSel=upper ⇒ 全部大写模式对每个字母加大写符 ⠠（点6），输出 ⠠⠁⠠⠃，统计 4 格。旧用例期望 ⠁⠃/2 格，正是「全部大写遗漏大写符」的回归锚点，已按修复后语义更新。默认态 hello 2026 不含该串。"
},
{
  "slug": "accessibility/braille-translator",
  "inputs": {"srcInput": "1a"},
  "expect": ["⠼⠁⠰⠁", "4 格"],
  "ref": "数字后接字母边界：1a ⇒ 数字符 ⠼ + 数字 1 的 ⠁ + 字母符 ⠰（点5,6）+ 字母 a 的 ⠁ = ⠼⠁⠰⠁，共 4 格。若不加字母符，第二个 ⠁ 会被误读为数字 1；默认 hello 2026 不含字母符。"
},
{
  "slug": "accessibility/braille-translator",
  "inputs": {"srcInput": "中文"},
  "expect": ["未支持字符", "「中」"],
  "ref": "未支持字符显式提示：输入中文「中文」⇒ 只做拉丁字母/数字/空格映射，结果区列出未支持字符「中」「文」，不把汉字原样混进盲文串。默认 hello 2026 不含该提示。"
},
{
  "slug": "accessibility/braille-translator",
  "inputs": {"srcInput": "A", "caseSel": "keep"},
  "expect": ["⠠⠁"],
  "ref": "保留原样模式：大写 A ⇒ 大写符 ⠠ + a 的 ⠁；小写 a 不应带大写符。与 upper 模式用例共同覆盖三种大小写模式。"
},
{
  "slug": "accessibility/braille-translator",
  "inputs": {
    "srcInput": "12"
  },
  "expect": [
    "⠼⠁⠃",
    "原文： 12 字母 0 个 · 数字 2 个 · 盲文符号 3 格"
  ],
  "ref": "数字点位回归：1→a=⠁、2→b=⠃（不是 c 的 ⠉），数字前加数字符 ⠼ ⇒ ⠼⠁⠃、3 格。深度解析原写「2→⠉」与代码/FAQ 矛盾，已改「2→⠃」。"
},
{
  "slug": "accessibility/sign-language",
  "inputs": {
    "searchInput": "zzzqx"
  },
  "expect": [
    "未找到匹配词汇"
  ],
  "ref": "关键词过滤型：inputs 写 searchInput=zzzqx ⇒ oninput=render() 过滤 43 条词汇得空集 ⇒ 「未找到匹配词汇」。默认态渲染全量 43 条、blob 无该串（已双态核验），故为排他锚点。"
},
{
  "slug": "accessibility/voice-synthesis",
  "inputs": {
    "rate": "1",
    "pitch": "1",
    "vol": "1",
    "text": "abcde",
    "langFilter": "zh"
  },
  "expect": [
    "5 字"
  ],
  "ref": "语音合成：harness 无 speechSynthesis ⇒ supported=false ⇒ loadVoices() 首行即 return，音色列表永远为空、无从锚定；唯一不依赖该分支的派生量是 updateCharCount() 写入的 #charCount（注入 abcde ⇒ 5 字，默认 23 字）。旧锚 expect [\"zh\"] 是 langFilter 输入值回显、零判别力，已替换。"
},
{
  clicks: ["calc()"],
  "slug": "accessibility/ramp-slope",
  "inputs": { "height": "90", "ratio": "10", "sceneSel": "resident" },
  "expect": ["10.80 水平长度(m)", "该坡度下单段最大高差为 75cm"],
  "ref": "注入 height=90（默认 40）+ sceneSel=resident（默认 general）。⚠ ratio 的注入被页面的场景联动覆盖回 1:12（选场景会写回标准坡度比），这是真机 onchange 行为 ⇒ 水平长度按 1:12 算：L = 90×12 = 1080 cm = 10.80 m；斜长 = √(1080²+90²) = 10.84 m；坡度 8.33%（4.76°）。居住区场景单段限高 75 cm ⇒ 90 cm 超限，输出「需设休息平台分段」提示。默认态（40 cm / general）为 4.80 m 且达标无提示，两串均不出现。⚠ 该页原「初始化失败」：页面用 document.createElementNS 建 SVG 示意图，harness 未建模该 API ⇒ 整页不可验证；已补 createElementNS 桩（返回与 createElement 同构节点）。"
},
{
  "slug": "accessibility/ramp-slope",
  "inputs": {"height":"200","ratio":"50"},
  "clicks": ["calc();var h=String(document.getElementById('tipBox').innerHTML);var ok=h.indexOf('单段最大高差为 120cm')>=0&&h.indexOf('需分为 2 段')>=0&&h.indexOf('直线方案整体水平占用约 101.50 m')>=0;document.getElementById('__tbProbe').textContent='RAMP50 '+(ok?'OK':'BAD '+h);"],
  "expect": ["RAMP50 OK"],
  "ref": "第1092批 J2：H=200cm、1:50 → 单段最大高差 120cm 超限，水平 100m；每段水平上限=120×50÷100=60m，平台数=ceil(100/60)−1=1。旧版平台数仅在 X∈[10,20) 计算，X=50 恒为 0 ⇒ 无平台建议，哨兵变红。clicks 里先定场景再覆写 ratio，避免 onScene 联动覆盖。"
},
{
  "slug": "accessibility/ramp-slope",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accessibility/ramp-slope.html','utf8');var ok=h.indexOf('var allowedRun = specMaxH > 0 ? (specMaxH * X / 100) : 0;')>=0&&h.indexOf('msg = needPlatform')>=0&&h.indexOf('每段坡道水平长度超过 9m 或高差超过 0.75m')<0&&h.indexOf('1:20 为 24m')>=0;document.getElementById('__tbProbe').textContent='RAMPFIX '+(ok?'OK':'BAD');"],
  "expect": ["RAMPFIX OK"],
  "ref": "第1092批 J2 源码形态：needPlatform 必须进入提示分支（旧版算后从未使用）；平台上限按坡度×单段高差统一（1:20=24m），旧「超过9m一律设平台」与按 X 分段的两套口径均须消失。"
},
{
  "slug": "accessibility/sign-language",
  "inputs": {"searchInput":"mom"},
  "expect": ["妈妈","一手小指伸出","称谓"],
  "ref": "中文界面用英文别名搜索只能扩大命中范围，不得把结果语言切成英文；mom 命中「妈妈」仍显示中文词名、中文动作说明与「称谓」。默认态 43 条不含该组连续串。"
},
{
  "slug": "accessibility/sign-language",
  "clicks": ["applySignPreset('greet');var a=document.getElementById('searchInput').value;applySignPreset('family');var b=document.getElementById('searchInput').value;applySignPreset('help');var c=document.getElementById('searchInput').value;document.getElementById('searchInput').value='SIGNPRESET '+((a==='你好'&&b==='妈妈'&&c==='医院')?'OK':'BAD '+a+'/'+b+'/'+c);"],
  "expect": ["SIGNPRESET OK"],
  "ref": "三个预设必须与按钮标签一致：问候→你好、家庭称谓→妈妈、医疗求助→医院。旧实现 help 分支写死“谢谢”，探针会红；医院是词表已存在词条，不在本页新造未核验词。"
},
{
  "slug": "accessibility/ramp-slope",
  "clicks": ["document.getElementById('height').value='90';document.getElementById('ratio').value='10';document.getElementById('sceneSel').value='resident';calc();var __tip=document.getElementById('tipBox').textContent;document.getElementById('height').value='';calc();var __r=document.getElementById('result').innerHTML;var __g=document.getElementById('grid').innerHTML;var __s=document.getElementById('rampSvg').innerHTML;var __t=document.getElementById('tipBox').innerHTML;document.getElementById('tipBox').innerHTML='RAMPCLR '+((__g===''&&__s===''&&__t===''&&__r.indexOf('请输入有效')>=0&&__r.indexOf('符合无障碍坡道规范')<0)?'OK':'BAD '+__g+'/'+__s+'/'+__t);"],
  "expect": ["RAMPCLR OK"],
  "ref": "输入失效清空：先用 90/1:10/居住区算出旧提示与图形，再把高差清空并 calc ⇒ 结果区只显示“请输入有效的高差与坡度比”，tipBox、grid、rampSvg 全部清空，旧“符合无障碍坡道规范要求”不得残留。旧实现只替换 #result 后 return，探针必红。"
},
{
  clicks: ["calc()"],
  "slug": "accessibility/ramp-slope",
  "inputs": {"height":"40","ratio":"12","sceneSel":"general"},
  "expect": ["只校核坡度与单段高差", "未校核项：净宽、扶手"],
  "ref": "结论限定：默认 40cm/1:12 的提示只声明坡度与单段高差通过，并列出未校核的净宽、扶手、防滑、平台尺寸、入口衔接等；不得再输出“符合无障碍坡道规范要求”这种整体合规措辞。"
},
{ slug:"accessibility/accessible-restroom", inputs:{}, clicks:["document.documentElement.lang='en';document.getElementById('scopeRegion').value='us';document.getElementById('scopeType').value='home';updateScope();document.getElementById('__tbProbe').textContent='ACCDYN '+document.getElementById('spaceList').textContent+'|'+document.getElementById('fixtureList').textContent+'|'+document.getElementById('checklistBox').textContent+'|'+document.getElementById('layoutSvg').textContent;"], expect:["Clear door opening","Toilet seat height","Acceptance checklist","Home aging-in-place renovation","Toilet"], forbidden:["门洞净宽","坐便器高度","验收清单","住宅适老化改造"], ref:"英文模式下切换地区与项目类型，动态尺寸卡、清单和示意图必须整体英文化，不得残留中文。" },
{ slug:"accessibility/accessible-restroom", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/accessibility/accessible-restroom.html','utf8');var ok=h.indexOf('var EN_T')>=0&&h.indexOf('function L(s)')>=0&&h.indexOf('L(d.n)')>=0&&h.indexOf('L(c)')>=0&&h.indexOf('Proportional sketch')>=0&&h.indexOf('Accessible restroom acceptance checklist')>=0;document.getElementById('__tbProbe').textContent='ACCEN '+(ok?'OK':'BAD');"], expect:["ACCEN OK"], ref:"英文态切换地区/类型后，尺寸卡、来源、清单、示意图与导出都必须使用英文动态文本，不能重新生成中文。" },
{
  "slug": "accessibility/accessible-restroom",
  "clicks": ["document.getElementById('scopeRegion').value='us';updateScope();"],
  "expect": ["32 in", "33–36 in", "60 in"],
  "ref": "地区切换必须作用于卡片与清单：美国 ⇒ 门净宽 ≥32 in（0.815 m）、扶手 33–36 in（0.84–0.91 m）、回转 60 in（1.525 m）。默认中国大陆为 0.80m/0.70m/1.50m，三个串均不出现，强判别。"
},
{
  "slug": "accessibility/accessible-restroom",
  "clicks": ["document.getElementById('scopeRegion').value='other';updateScope();"],
  "expect": ["按当地规范", "本页不提供可直接验收数值"],
  "ref": "其他地区不得继续呈现中国数值：卡片统一显示“按当地规范 / 本页不提供可直接验收数值”，提示“本页数值不适用”。默认中国大陆不出现该串。"
},
{
  "slug": "accessibility/accessible-restroom",
  "clicks": ["document.getElementById('scopeRegion').value='cn';document.getElementById('scopeType').value='home';updateScope();"],
  "expect": ["住宅改造：确认门洞", "住宅改造：紧急呼叫按钮"],
  "ref": "项目类型必须作用于清单：住宅适老化改造追加门洞改造、紧急呼叫响应、照护者试用三条；公共建筑默认不含这些条目。"
},
{
  "slug": "accessibility/accessible-restroom",
  "clicks": ["document.getElementById('scopeRegion').value='cn';document.getElementById('scopeType').value='home';updateScope();exportChecklist();"],
  "expect": ["项目所在地：中国大陆", "项目类型：住宅适老化改造", "页面核验日期：2026-11-27", "核验：待核验"],
  "ref": "导出必须包含选择、限制和核验日期：buildExportText 生成文本后写入 #exportPreview，并由 exportChecklist 复制；文本含地区、项目类型、GB 55019-2021、页面核验日期 2026-11-27、逐项“核验：待核验”。旧实现固定文本且无预览，探针会红。"
},
{
  "slug": "accessibility/voice-synthesis",
  "clicks": ["supported=true;globalThis.speechSynthesis={getVoices:function(){return [{name:'Only English',lang:'en-US',localService:true}];},speaking:false,paused:false,speak:function(){},cancel:function(){},pause:function(){},resume:function(){}};document.getElementById('langFilter').value='zh';loadVoices();var __n=document.getElementById('voiceNotice').textContent;var __d=document.getElementById('voiceSel').disabled;var __o=document.getElementById('voiceSel').textContent;document.getElementById('langFilter').value='';loadVoices();var __all=document.getElementById('voiceSel').value;document.getElementById('__tbProbe').textContent='VOICEFILTER '+((__n.indexOf('没有匹配')>=0&&__n.indexOf('不再静默回退')>=0&&__d&&__o.indexOf('Only English')<0&&__all==='Only English')?'OK':'BAD '+__n+'/'+__o+'/'+__all);"],
  "expect": ["VOICEFILTER OK"],
  "ref": "无匹配不回退：桩只有 en-US 语音，筛选 zh ⇒ 列表显示“没有匹配的中文（zh）语音”并禁用，提示明确不回退为全部；切回“全部”后才出现 Only English 并可主动选择。旧实现静默 filtered=voices，探针会红。"
},
{
  "slug": "accessibility/voice-synthesis",
  "inputs": {"rate": "1", "pitch": "0", "vol": "0", "text": "abcde"},
  "clicks": ["__vsSlider(document.getElementById('pitch'));__vsSlider(document.getElementById('vol'));var s=__vsStat();var rows=__vsRows().map(function(r){return r[0]+'='+r[1];}).join('|');var pv=document.getElementById('pitchVal').textContent;var vv=document.getElementById('volVal').textContent;document.getElementById('__tbProbe').textContent='VSZERO '+((s.pitch===0&&s.vol===0&&s.rate===1&&rows.indexOf('音调=0')>=0&&rows.indexOf('音量=0')>=0&&rows.indexOf('音调=1')<0&&pv==='0'&&vv==='0')?'OK':'BAD '+s.pitch+'/'+s.vol+'/'+rows+'/'+pv+'/'+vv);"],
  "expect": ["VSZERO OK"],
  "ref": "零音调/零音量合法：pitch=0、vol=0 不得被 ||1 吞成 1；统计表行与滑块标签均显示 0，默认 1.0 态不含该组合。旧实现 __vsStat 用 parseFloat||1 ⇒ pitch/vol 恒为 1，探针必红。"
},
{
  "slug": "accessibility/ramp-slope",
  "clicks": ["document.getElementById('height').value='90';document.getElementById('ratio').value='10';document.getElementById('sceneSel').value='resident';calc();document.getElementById('height').value='';calc();var st=__rampSlopeState;var res=__ramp_slopeResText();var r=document.getElementById('result').innerHTML;var ok=st.ok===false&&st.msg===''&&st.segments===1&&res===''&&r.indexOf('请输入有效')>=0&&document.getElementById('grid').innerHTML===''&&document.getElementById('rampSvg').innerHTML==='';document.getElementById('__tbProbe').textContent='RAMPRESET '+(ok?'OK':'BAD '+JSON.stringify(st)+'/'+res+'/'+r);"],
  "expect": ["RAMPRESET OK"],
  "ref": "失效后状态链重置：先算 90/1:10/居住区得到旧校核状态，再清空高差 calc ⇒ __rampSlopeState 复位（ok=false、msg 空、segments=1），ResText 返回空串（错误提示不得进导出/历史），grid 与 SVG 清空。旧实现只清界面不清 state、ResText 仍取旧结论 ⇒ 探针红。"
},
{
  "slug": "accessibility/ramp-slope",
  "clicks": ["document.getElementById('height').value='100000000';document.getElementById('ratio').value='12';calc();var st=__rampSlopeState;var r=document.getElementById('result').innerHTML;var ok=st.ok===false&&st.segments===1&&r.indexOf('请输入有效')>=0&&r.indexOf('1–300')>=0;document.getElementById('__tbProbe').textContent='RAMPRANGE '+(ok?'OK':'BAD '+JSON.stringify(st)+'/'+r);"],
  "expect": ["RAMPRANGE OK"],
  "ref": "范围与有限性校验：高差 1e8 超出 1–300 域 ⇒ 判无效、复位状态、不进入分段/绘图，结果区提示有效域范围。旧实现只判正数 ⇒ segments 约百万级、同步追加 SVG，探针红。"
},
{
  "slug": "accessibility/braille-translator",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accessibility/braille-translator.html','utf8');var fn=src.slice(src.indexOf('function renderAlphaRef'),src.indexOf('renderAlphaRef();'));var ok=fn.indexOf('var dotOrder = [1,4,2,5,3,6]')>=0&&fn.indexOf('dotOrder.length')>=0&&fn.indexOf('for(var i = 1; i <= 6; i++)')<0;document.getElementById('__tbProbe').textContent='BRAILREF '+(ok?'OK':'BAD');"],
  "expect": ["BRAILREF OK"],
  "ref": "对照图行列顺序（源码形态，harness 不解析 innerHTML 子节点）：renderAlphaRef 必须复用结果图同一行主序 [1,4,2,5,3,6]（左列 1/2/3，右列 4/5/6），旧的按 1–6 顺序逐格填充循环必须消失。点位映射表正确性由既有 unicode 输出用例（ab/12/1a/A）端到端覆盖。"
},
{
  "slug": "accessibility/accessible-restroom",
  "clicks": ["globalThis.TBKit=globalThis.TBKit||{};TBKit.util=TBKit.util||{};TBKit.util.isEn=function(){return true;};window.__tbIsEnNow=function(){return true;};document.getElementById('scopeRegion').value='other';document.getElementById('scopeType').value='home';updateScope();var ok1=L(SCOPE_META.other.dims.door)==='Clear door width per local code'&&L(SCOPE_META.other.dims.turn)==='Turning space per local code'&&String(drawLayout).indexOf('L(dims.door)')>=0&&String(drawLayout).indexOf('L(dims.turn)')>=0;var ck=String(document.getElementById('checklistBox').innerHTML||'');var ok2=ck.indexOf('住宅改造：确认门洞')<0&&ck.indexOf('Home renovation: confirm the doorway')>=0;exportChecklist();var ex=String(document.getElementById('exportPreview').value||'');var ok3=ex.indexOf('Limitations: This page does not have the current local clauses')>=0&&ex.indexOf('本页不掌握该地区现行条款')<0&&ex.indexOf('Status: Pending')>=0&&ex.indexOf('核验：')<0;document.getElementById('scopeRegion').value='cn';updateScope();exportChecklist();var ex2=String(document.getElementById('exportPreview').value||'');var ok4=ex2.indexOf('Limitations: GB 50763-2012 is an earlier reference only')>=0&&ex2.indexOf('GB 50763-2012 仅作旧版对照')<0;document.getElementById('__tbProbe').textContent='ACCEN '+((ok1?'DIM_OK ':'DIM_BAD ')+(ok2?'EXTRA_OK ':'EXTRA_BAD ')+(ok3?'OTHER_OK ':'OTHER_BAD ')+(ok4?'CN_OK':'CN_BAD'));"],
  "expect": ["ACCEN DIM_OK EXTRA_OK OTHER_OK CN_OK"],
  "ref": "英文态 accessible-restroom 切换其他地区/住宅改造：示意图标注与 extra 清单走 EN 映射；复制文本 Limits 使用 L(scope.limit) 全量英文且状态为 Pending/Pass 而非中文；切回中国大陆限制说明也为英文。"
},
{"slug":"accessibility/ramp-slope","clicks":["var T=[];var os=ToolBox.showToast;ToolBox.showToast=function(m,k){T.push(String(m));};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var els=document.querySelectorAll('input,select,textarea');for(var i=0;i<els.length;i++){try{if(els[i].type==='checkbox'||els[i].type==='radio')els[i].checked=false;else els[i].value='';}catch(e){}}__ramp_slopeExport();}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=os;}var ok=T[0]==='Please enter a valid height difference and slope ratio and finish calculating';document.getElementById('__tbProbe').textContent='RMP '+(ok?'OK':'BAD '+JSON.stringify(T));"],"expect":["RMP OK"],"ref":"第224批：英文态无障碍坡道导出前空态提示英文。"}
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

  console.log("==== accessibility calc " + pass + "/" + cases.length + " ====");
  __REAL_EXIT(fails.length ? 1 : 0);
}
if (require.main === module) main();
