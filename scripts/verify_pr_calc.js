#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "pr/analysis-6",
  "inputs": {
    "txt": "入手三天就出现卡顿和失灵，客服态度敷衍，物流还延误了两天，申请退款也拖沓，体验很差，完全不值这个价格。"
  },
  "expect": [
    "-100.00",
    "17.78"
  ],
  "ref": "情感词频：总词量 45、负向命中 8 次且无正向命中 → 极性指数 −100.00%，情感词密度 8÷45=17.78%（默认正向文本为 +100.00%/16.67%，注入失败即不命中）"
},
{
  "slug": "pr/analysis-assessor",
  "inputs": { "data": "冠名权益,800000,300000\n现场展位,250000,120000\n媒体曝光,420000,150000\n社交传播,180000,60000" },
  "expect": [
    "媒体价值合计： 1650000.00",
    "投入合计： 630000.00",
    "赞助 ROI： 161.90%"
  ],
  "ref": "媒体价值 800000+250000+420000+180000=1650000；投入 300000+120000+150000+60000=630000；ROI=(1650000−630000)/630000=161.90%（默认两项 400000/210000/90.48%，避开；价值最高项默认与测试同为冠名权益，故不作断言）"
},
{
  "slug": "pr/analysis-density-1",
  "inputs": {
    "text": "人工智能助力医疗影像诊断，人工智能提升基层问诊效率，技术在药物研发中发挥作用。",
    "kw": "人工智能"
  },
  "expect": [
    "5.56",
    "出现 2 次"
  ],
  "ref": "关键词密度：正文中文字符 36 个、英文单词 0 个，总词数 36；关键词「人工智能」出现 2 次，密度=2÷36=5.56%（独立复算；默认正文绿色低碳出现 3 次/密度 3.45%、Smart Manufacturing 出现 1 次，注入失败即不命中）"
},
{
  "slug": "pr/assessor-56",
  "inputs": {
    "a1": "4"
  },
  "expect": [
    "97%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "pr/assessor-57",
  "inputs": {
    "a1": "4"
  },
  "expect": [
    "96%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "pr/assessor-58",
  "inputs": {
    "k1": "15",
    "k6": "5",
    "k7": "100"
  },
  "expect": [
    "0.33元"
  ],
  "ref": "auto-restore"
},
{
  "slug": "pr/assessor-59",
  "inputs": {
    "p1": "75",
    "p2": "10",
    "p3": "100"
  },
  "expect": [
    "13%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "pr/assessor-manager-2",
  "inputs": {
    "r1": "4"
  },
  "expect": [
    "96%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "pr/assessor-risk",
  "inputs": {
    "s1": "5", "i1": "4", "s2": "1", "i2": "1", "s3": "1", "i3": "1", "s4": "1", "i4": "1", "s5": "1", "i5": "1"
  },
  "clicks": ["calc();"],
  "expect": [
    "极高风险",
    "高风险项数： 1 / 5"
  ],
  "ref": "非默认输入：s1=5,i1=4→r=20≥16 极高风险、highCount=1；其余四组=1 低风险。页面 onchange 触发 calc 但 harness 不自动跑，clicks 显式调一次。默认全 1→低风险、「高风险项数： 0 / 5」，故「高风险项数： 1 / 5」可区分。"
},
{
  "slug": "pr/media-invite",
  "inputs": {
    "mediaType": "paper"
  },
  "expect": [
    "paper"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "pr/press-conference",
  "inputs": {
    "startTime": "14:00",
    "eventType": "press"
  },
  "expect": [
    "85"
  ],
  "ref": "auto-restore → 收紧：eventType=press 时 7 环节总时长 85 分（默认 product 为 135 分）。原 expect「25」取环节单行时长，回退默认仍可命中（逃生项），改锚定总时长「85」（product 为 135 → 失配）。"
},
{
  "slug": "pr/risk-assessment",
  "clicks": ["render()"],
  "expect": ["请先添加风险项后再评估。"],
  "ref": "空风险清单不得输出 0 风险总数/0 低风险/平均 0.0 的伪评估；默认 3 条风险项不含该提示。"
},
{
  "slug": "pr/risk-assessment",
  "inputs": {"riskName":"X","riskProb":"2.5","riskImpact":"3"},
  "clicks": ["addRisk();document.getElementById('__tbProbe').textContent='ADDZZ '+risks.length;"],
  "expect": ["ADDZZ 0"],
  "ref": "概率 2.5 不是 1–5 整数，必须拒绝添加；旧实现会截断/接受小数，风险进入汇总却不出现在整数矩阵。"
},
{
  "slug": "pr/risk-assessment",
  "inputs": {"riskName":"X","riskProb":"","riskImpact":"3"},
  "clicks": ["addRisk();document.getElementById('__tbProbe').textContent='ADDBLANK '+risks.length;"],
  "expect": ["ADDBLANK 0"],
  "ref": "概率留空不再静默变成 3，必须提示并拒绝添加，避免用户未填概率却得到默认中风险。"
},
{
  "slug": "pr/risk-assessment",
  "inputs": {
    "riskName": "供应链中断",
    "riskProb": "4",
    "riskImpact": "5"
  },
  "clicks": ["addRisk()"],
  "expect": [
    "平均风险值： 20.0",
    "（极高风险）",
    "1 高/极高"
  ],
  "ref": "风险值=概率×影响=4×5=20 ⇒ 极高风险；仅 1 项 ⇒ 平均=20.0。"
     + "原 expect「(12)」出自 loadSample 样本项（P:3 I:4），默认态列表为空、走兜底 addRisk() 也会命中 ⇒ 逃生项。"
     + "注：兜底阶段无参 addRisk() 会再追加一项，故断言须落在 click 阶段产物（已实测默认态 FAIL）。"
},
{
  "slug": "pr/assessor-58",
  "inputs": { "k1": "15", "k6": "7", "k7": "250" },
  "expect": ["28.00", "0.47元"],
  "ref": "CPM 量纲：费用 7 万元、曝光 250 万次 ⇒ 70000÷2500000×1000 = 28.00 元/千次；CPE = 7÷15 = 0.47 元/粉。旧实现 ×10000 得 280.00 元，不含 28.00 串；默认 5 万/100 万次 ⇒ 50.00 元，注入失败即不命中。"
},
{
  "slug": "pr/assessor-59",
  "inputs": { "p1": "10", "p2": "20", "p3": "100" },
  "expect": ["核心媒体报道数不能大于报道总篇数"],
  "ref": "核心报道 20 > 总报道 10 ⇒ 旧实现输出 200% 占比却无提示；现拦截。默认 50/10 自洽 ⇒ 注入失败不命中。"
},
{
  "slug": "pr/assessor-59",
  "inputs": { "p1": "", "p2": "10", "p3": "100" },
  "expect": ["请填写报道篇数与预估曝光量"],
  "ref": "总篇数留空 ⇒ 旧实现 +''||0 按 0 计算并给出占比 0%；现提示补录并清空复制值。默认态字段均有值 ⇒ 不命中。"
}
,
{
  "slug": "pr/analysis-assessor",
  "inputs": { "data": "冠名权益,800000,0" },
  "expect": ["投入合计需大于 0"],
  "ref": "投入合计为 0 ⇒ 旧实现 roi 按 0 输出并显示「基本回本」；现拒绝计算。默认两项投入 210000 ⇒ 不命中。"
},
{
  "slug": "pr/analysis-assessor",
  "inputs": { "data": "冠名权益,800000,300000\n坏行,abc,def" },
  "expect": ["第 2 行数据无效"],
  "ref": "第二行后两列非数字 ⇒ 旧实现静默丢弃且无任何说明；现列出跳过行号。默认态无坏行 ⇒ 不命中。"
},
{
  "slug": "pr/analysis-density-1",
  "inputs": { "text": "Apple apple", "kw": "Apple" },
  "expect": ["出现 2 次", "100.00%"],
  "ref": "统一大小写计数：Apple/apple 共 2 次；总词数 en=2、cn=0 ⇒ 密度 2÷2×100=100.00%。旧实现大小写敏感只命中 1 次（50.00%）⇒ 两条均不命中。默认正文为绿色低碳中文 ⇒ 不命中。"
},
{
    "slug": "pr/press-conference",
    "inputs": { "startTime": "", "eventType": "press" },
    "expect": ["开始时间未设置"],
    "ref": "清空开始时间时旧实现静默按 14:00 排程且结果卡仍显示 14:00，用户会误以为是自己的排期；现明确提示未设置并标注占位。默认 14:00 ⇒ 不命中。"
  },
{
    "slug": "pr/media-invite",
    "clicks": ["document.getElementById('__tbProbe').textContent='INVITEGUARD '+(typeof undoOverwrite==='function'&&/undoMedias/.test(String(loadSample))&&/medias.length===0/.test(String(__media_inviteBoot))&&/saveMedias/.test(String(renderList))?'OK':'BAD');"],
    "expect": ["INVITEGUARD OK"],
    "ref": "源码形态判定：名单持久化（renderList 调 saveMedias）、示例/清空覆盖前留存 undoMedias 且可撤销、启动时已有名单不再被示例覆盖。默认态不设置探针 ⇒ 零逃生。"
  },
{
    "slug": "pr/press-conference",
    "clicks": ["document.getElementById('__tbProbe').textContent='FLOWEDIT '+(typeof toggleStepEdit==='function'&&/flowEditor/.test(String(renderSteps))&&!/flowEditor/.test(String(render))&&/editingSteps/.test(String(renderSteps))?'OK':'BAD');"],
    "expect": ["FLOWEDIT OK"],
    "ref": "源码形态判定：环节编辑表单改由 flowEditor 承载且默认收起（editingSteps=false 时不渲染内联 oninput 表单），时间表仍由 render 写 flowList，不再互相覆盖。默认态不设置探针 ⇒ 零逃生。"
  },
{
    "slug": "pr/press-conference",
    "clicks": ["document.getElementById('__tbProbe').textContent='TPLUNDO '+(typeof undoTemplate==='function'&&/undoSteps/.test(String(loadTemplate))&&/undoSteps/.test(String(renderSteps))?'OK':'BAD');"],
    "expect": ["TPLUNDO OK"],
    "ref": "源码形态判定：模板切换前留存原步骤、编辑容器提供撤销入口，不再静默覆盖用户已编辑的流程。默认态不设置探针 ⇒ 零逃生。"
  },

  { slug: "pr/analysis-6", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pr/analysis-6.html','utf8');var ok=h.indexOf('无法处理否定（如「不好」）')<0&&h.indexOf('支持有限的前置否定')>=0&&h.indexOf('双重否定')>=0;document.getElementById('__tbProbe').textContent='PRNEG '+(ok?'OK':'BAD');"], expect: ["PRNEG OK"], ref: "复核失败：FAQ 称不能处理否定，但页面已做词前 3 字否定翻转；改为有限前置否定并说明双重否定/反讽局限。" }

,
{ slug:"pr/risk-assessment", inputs:{riskName:"NaN",riskProb:"4",riskImpact:"5"}, clicks:["addRisk()"], expect:["NaN","平均风险值： 20.0"], ref:"风险名合法为 NaN 时不得命中整段 HTML 的 NaN 守卫；只校验概率/影响数值，名称原样转义展示。" },
{ slug:"pr/risk-assessment", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pr/risk-assessment.html','utf8');var ok=h.indexOf('else{addRisk();}')<0&&h.indexOf('该历史记录不含风险清单快照')>=0;document.getElementById('__tbProbe').textContent='PRHISTRG '+(ok?'OK':'BAD');"], expect:["PRHISTRG OK"], ref:"旧历史无 __risks 快照时不得调用 addRisk() 产生添加副作用，应提示无法回放。" },
{ slug:"pr/risk-assessment", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pr/risk-assessment.html','utf8');var ok=h.indexOf('预设只填表单，不自动添加')>=0&&h.indexOf('},function(){ addRisk(); })')<0;document.getElementById('__tbProbe').textContent='PRPRESET '+(ok?'OK':'BAD');"], expect:["PRPRESET OK"], ref:"预设只填表单不自动添加风险，并清空责任人/措施/日期，避免沿用旧值。" },
  {
    slug: "pr/assessor-56",
    inputs: { a1: "4" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ok=got.indexOf('Event campaign weighted score: ')===0&&got.indexOf('/')>0&&got.indexOf('%, ')>0&&(got.indexOf('Excellent)')>0||got.indexOf('Good)')>0||got.indexOf('Pass)')>0||got.indexOf('Fail)')>0)&&!hasCjk(got);document.getElementById('__tbProbe').textContent='PR56EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"],
    expect: ["PR56EN OK"],
    ref: "英文态活动全案评分复制须输出英文标题、英文评级与加权数值，不得复制中文模板；沿用 a1=4 非默认输入。"
  },
  {
    slug: "pr/assessor-57",
    inputs: { a1: "4" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ok=got.indexOf('CSR project weighted score: ')===0&&got.indexOf('/')>0&&got.indexOf('%, ')>0&&(got.indexOf('Excellent)')>0||got.indexOf('Good)')>0||got.indexOf('Pass)')>0||got.indexOf('Fail)')>0)&&!hasCjk(got);document.getElementById('__tbProbe').textContent='PR57EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"],
    expect: ["PR57EN OK"],
    ref: "英文态 CSR 项目评分复制须输出英文标题/评级与加权数值；沿用 a1=4 非默认输入。"
  },
  {
    slug: "pr/assessor-58",
    inputs: { k1: "15", k6: "5", k7: "100" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ok=got.indexOf('KOL evaluation: ')===0&&got.indexOf(NL+'Followers: 15 x10k CPM (estimated impressions): 50.00 CNY')>0&&got.indexOf(NL+'Cost per existing follower: 0.33 CNY/follower')>0&&got.indexOf('New follower acquisition cost: new follower count not provided')>0&&!hasCjk(got);document.getElementById('__tbProbe').textContent='PR58EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"],
    expect: ["PR58EN OK"],
    ref: "英文态 KOL 评估复制须输出英文评级/CPM/单粉丝摊销与未填新增粉丝提示；15 万粉、5 万元、100 万曝光下 CPM=50.00、CPE=0.33。"
  },
  {
    slug: "pr/assessor-59",
    inputs: { p1: "75", p2: "10", p3: "100" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ok=got.indexOf('PR performance evaluation')===0&&got.indexOf(NL+'Coverage: 75 reports, 10 core media reports, 100 x10k impressions; coverage status: Reported coverage present')>0&&!hasCjk(got);document.getElementById('__tbProbe').textContent='PR59EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"],
    expect: ["PR59EN OK"],
    ref: "英文态公关效果评估复制须输出英文覆盖状态与报道/核心媒体/曝光数值；75/10/100 为既有非默认用例。"
  },
  {
    slug: "pr/assessor-manager-2",
    inputs: { r1: "4" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ok=got.indexOf('Reputation evaluation: ' )===0&&got.indexOf('(Excellent reputation)')>0&&got.indexOf(NL+'Brand awareness: 4/5')>0&&got.indexOf(NL+'Public trust: ')>0&&got.indexOf(NL+'Online reputation: ')>0&&!hasCjk(got);document.getElementById('__tbProbe').textContent='PRM2EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"],
    expect: ["PRM2EN OK"],
    ref: "英文态声誉评估复制须输出英文评级、五个英文维度名与分值；r1=4 非默认输入下总分为 24/25，对应 Excellent reputation。"
  }
,
{
  "slug": "pr/risk-assessment",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};document.getElementById('riskProb').value='0';document.getElementById('riskImpact').value='3';addRisk();document.getElementById('riskProb').value='3';document.getElementById('riskName').value='';addRisk();risks=[];exportRiskCsv();ToolBox.showToast=__os;var ok=__t[0]==='Probability and impact must be whole numbers from 1 to 5'&&__t[1]==='Enter a risk description'&&__t[2]==='No risk items to export';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PREN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "PREN OK"
  ],
  "ref": "第203批：英文态风险评估概率/影响校验、风险描述必填与无风险可导出提示须为英文。"
},
{"slug":"pr/media-invite","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};medias=[{name:'A',type:'tv',contact:'',status:'invited',note:'',id:1}];clearMedia();loadSample();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear the current media list? You can undo this action.'&&C[1]==='Loading the sample will overwrite the current list. Continue?';document.getElementById('__tbProbe').textContent='MI '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["MI OK"],"ref":"第210批：英文态媒体邀请名单清空与加载示例覆盖确认英文；__miT。"},
{"slug":"pr/risk-assessment","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};risks=[{name:'A',prob:2,impact:3,owner:'',measure:'',review:'',id:1}];clearRisks();loadSample();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all risk items? You can undo this action.'&&C[1]==='Loading the sample will overwrite the current risk items. Continue?';document.getElementById('__tbProbe').textContent='RAC '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["RAC OK"],"ref":"第216批：英文态风险评估清空与加载示例覆盖确认英文；__prT。"}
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

  console.log("==== pr calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
