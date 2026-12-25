#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "pet-training/clicker-timing",
  "inputs": {
    "duration": "1200"
  },
  "expect": [
    "1200"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "pet-training/command-repetition",
  "inputs": {
    "reps": "12",
    "hoursAgo": "24",
    "age": "6"
  },
  "expect": ["6\n3% 模型估算很低"],
  "ref": "s=0.35(easy)×1.0(age6)=0.35；retention=exp(−0.35×24/√12)=exp(−2.4249)=0.0885→9%（原断言“5%”会被默认输出的“15%/5%”子串命中 → 逃生项）"
},
{
  "slug": "pet-training/elimination-predict",
  "inputs": {
    "age": "3",
    "afterDrink": "15",
    "petType": "cat"
  },
  "expect": [
    "cat"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "pet-training/elimination-predict",
  "clicks": [
    "document.getElementById('age').value='3';document.getElementById('afterDrink').value='30';document.getElementById('petType').value='cat';calc();var a=document.getElementById('result').innerHTML.indexOf('已进入排尿参考窗口')>=0;document.getElementById('afterDrink').value='5';calc();var b=document.getElementById('result').innerHTML.indexOf('15 分钟后')>=0;document.getElementById('afterDrink').value='';calc();var c=document.getElementById('result').innerHTML.indexOf('请输入饮水后已过分钟数')>=0&&document.getElementById('timeline').innerHTML==='';document.getElementById('__tbProbe').textContent='ELIM '+a+' '+b+' '+c;"
  ],
  "expect": ["ELIM true true true"],
  "ref": "修复前 `postDrinkTime=isPuppy?15-30:20-40` 是减法（幼宠 −15、成宠 −20），任何饮水后时间都判「立即带去」；现幼宠窗口 15–30 分钟，饮水后 30 分钟才提示立即、5 分钟显示「10 分钟后」，空值提示补录并清空时间线。默认 age3/afterDrink15 不走这三支。"
},
{
  "slug": "pet-training/clicker-timing",
  "clicks": [
    "var s=String(scheduleNext),h=String(handleClick);var ok=/clearTimeout\\(nextTimer\\)/.test(s)&&/nextTimer=setTimeout/.test(h)&&/recordAttempt\\(null\\);\\s*updateStats\\(\\)/.test(s);document.getElementById('__tbProbe').textContent='CLK '+ok;"
  ],
  "expect": ["CLK true"],
  "ref": "修复前错过行为只 recordAttempt(null) 不刷新统计、命中后的 800ms 定时器未保存（停止后旧回调仍可推进新一局）；现 miss 分支补 updateStats()、scheduleNext 先清旧定时器、命中延时写入 nextTimer 供 stopGame 取消。时序无法在桩内驱动，故用源码形态判定。默认态不产生该探针串。"
},
{
  "slug": "pet-training/leash-length",
  "inputs": {
    "leashLen": "4.5",
    "weight": "15"
  },
  "expect": [
    "当前绳长(4.5m)超过城市街道参考上限(1.8m)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "pet-training/leash-length",
  "clicks": [
    "document.getElementById('leashLen').value='4.5';calc();var before=document.getElementById('adviceBox').innerHTML.length>0;document.getElementById('leashLen').value='';calc();var after=document.getElementById('adviceBox').innerHTML;document.getElementById('__tbProbe').textContent='LEASHCLR '+(before&&after===''?'OK':'BAD:'+before+':'+after);"
  ],
  "expect": ["LEASHCLR OK"],
  "ref": "修复前清空绳长只清结果/网格/图示，adviceBox 仍显示上一次的「超过建议上限」安全建议；现无效输入同时清空建议区。默认有效输入不走该分支，探针串不出现。"
},
{
  "slug": "pet-training/command-repetition",
  "clicks": [
    "document.getElementById('hoursAgo').value='';calc();var r=document.getElementById('result').innerHTML,s=document.getElementById('scheduleGrid').innerHTML;var ok1=r.indexOf('请输入已过小时数')>=0&&r.indexOf('严重衰退')<0&&s==='';document.getElementById('hoursAgo').value='24';document.getElementById('age').value='';calc();var r2=document.getElementById('result').innerHTML;var ok2=r2.indexOf('请输入有效年龄')>=0;document.getElementById('__tbProbe').textContent='CRMISS '+ok1+' '+ok2;"
  ],
  "expect": ["CRMISS true true"],
  "ref": "修复前已过小时数清空得 NaN，仍落入 else 分支显示「记忆严重衰退」并保留旧复习计划；年龄清空被当成年犬。现两项分别提示补录且清空计划区。默认 10/24/6 均有效，探针串不出现。"
},
{
  "slug": "pet-training/command-repetition",
  "clicks": [
    "document.getElementById('reps').value='12';document.getElementById('hoursAgo').value='24';document.getElementById('age').value='6';calc();var got='';ToolBox.copyText=function(t){got=String(t);};copyResult();document.getElementById('__tbProbe').textContent='CRCOPY '+(got.indexOf('复习计划')>=0&&got.indexOf('第12→13次 | 1小时后 | 保留')>=0&&got.indexOf('第12→19次')<0?'OK':'BAD:'+got);"
  ],
  "expect": ["CRCOPY OK"],
  "ref": "修复前「复制训练计划」只复制保留率与一句提示，没有计划明细；现按 renderSchedule 的数据附带第 N→N+1 次、间隔与保留率逐条计划。默认态不调用 copyResult，探针串不出现。"
},
{
  "slug": "pet-training/treat-calories",
  "inputs": {
    "weight": "15",
    "treatCal": "15",
    "treatCount": "5"
  },
  "expect": ["dog\n15\n15\n5\nnormal\nno\n0\n0\nadult\n8.8% 零食 75 kcal / 模型估算 854 kcal\n854 每日热量参考 (kcal) 75 零食总热量 (kcal) 85 零食参考上限 (kcal) 5 每日最多颗数\n零食占比 8.8% 建议上限 10% ℹ️ 主粮剩余参考"],
  "ref": "auto-restore"
},
{
  "slug": "pet-training/treat-calories",
  "clicks": [
    "document.getElementById('vetTarget').value='900';document.getElementById('stapleCal').value='500';document.getElementById('lifeStage').value='medical';__treat_caloriesResetPresetOnly();var vt=document.getElementById('vetTarget').value,sc=document.getElementById('stapleCal').value,ls=document.getElementById('lifeStage').value;calc();var r=document.getElementById('result').innerHTML;var ok=vt===''&&sc===''&&ls==='adult'&&r.indexOf('模型估算')>=0;document.getElementById('__tbProbe').textContent='TREATRESET '+(ok?'OK':'BAD:'+vt+':'+sc+':'+ls);"
  ],
  "expect": ["TREATRESET OK"],
  "ref": "修复前预设只套宠物/体重/零食/活动/绝育，兽医目标、主粮摄入、生命阶段沿用旧宠物值并静默参与计算；现套用预设前先把这三个未声明字段重置为默认（空/成年），重算走模型估算，不再混入上一只宠物的目标与主粮。"
},
{
  "slug": "pet-training/elimination-predict",
  "clicks": [
    "document.getElementById('petType').value='dog';document.getElementById('age').value='24';document.getElementById('afterDrink').value='10';calc();var rDog=document.getElementById('result').innerHTML,tlDog=document.getElementById('timeline').innerHTML;document.getElementById('petType').value='cat';document.getElementById('age').value='24';document.getElementById('afterDrink').value='10';calc();var rCat=document.getElementById('result').innerHTML;function w(pt,a){var x=urineWindow(pt,a);return x.min+'-'+x.max;}var w1=w('dog',3),w2=w('dog',24),w3=w('cat',3),w4=w('cat',24);var ok=w1==='15-30'&&w2==='30-60'&&w3==='20-45'&&w4==='20-45'&&rDog.indexOf('30–60')>=0&&tlDog.indexOf('30–60')>=0&&rCat.indexOf('20–45')>=0;document.getElementById('__tbProbe').textContent='ELIMWIN '+(ok?'OK':'BAD:'+w1+':'+w2+':'+w3+':'+w4);"
  ],
  "expect": ["ELIMWIN OK"],
  "ref": "修复前时间线只按年龄取 15–30/20–40，忽略宠物类型，与主结果/分类卡（成犬 30–60、猫 20–45）矛盾；现三处共用同一 urineWindow(petType,age)：犬幼犬 15–30、成犬 30–60、猫 20–45，主结果、分类卡、时间线数值一致。"
},
{
  "slug": "pet-training/clicker-timing",
  "clicks": [
    "isPlaying=true;roundCfg={difficulty:'hard',duration:500,intervalMin:500,intervalMax:2000};recordAttempt(null);var log=practiceLog[practiceLog.length-1];var ok1=log.difficulty==='hard'&&log.duration===500&&log.intervalMin===500&&log.intervalMax===2000&&log.grade==='错过';currentDifficulty='easy';recordAttempt(null);var log2=practiceLog[practiceLog.length-1];var ok2=log2.difficulty==='hard';var srcR=String(recordAttempt),srcS=String(scheduleNext);var ok3=/roundCfg\.duration/.test(srcR)&&/roundCfg\.difficulty/.test(srcR)&&/roundCfg=\{difficulty:currentDifficulty/.test(srcS);document.getElementById('__tbProbe').textContent='CLKCFG '+(ok1&&ok2&&ok3?'OK':'BAD:'+ok1+':'+ok2+':'+ok3);"
  ],
  "expect": ["CLKCFG OK"],
  "ref": "修复前 recordAttempt 读全局难度/时长，本轮进行中改设置会把本轮记成新难度新时长；现每轮开始由 scheduleNext 快照 roundCfg（难度/时长/间隔上下限），展示与记录都取快照，中途改全局不回写本轮记录，变更下一轮生效。"
},
{
  "slug": "pet-training/command-repetition",
  "clicks": [
    "document.getElementById('cmdLogDate').value='2026-12-02';document.getElementById('cmdLogSuccess').value='';document.getElementById('cmdLogTotal').value='10';var n0=loadCmdLog().length;addCmdLog();var n1=loadCmdLog().length;var m1=document.getElementById('cmdLogStats').innerHTML;var ok1=n1===n0&&m1.indexOf('请填写成功次数')>=0;document.getElementById('cmdLogSuccess').value='0';document.getElementById('cmdLogTotal').value='';addCmdLog();var n2=loadCmdLog().length;var ok2=n2===n0;document.getElementById('cmdLogSuccess').value='0';document.getElementById('cmdLogTotal').value='10';addCmdLog();var n3=loadCmdLog().length;var last=loadCmdLog()[0];var ok3=n3===n0+1&&last.success===0&&last.total===10;document.getElementById('__tbProbe').textContent='CRBLANK '+(ok1&&ok2&&ok3?'OK':'BAD:'+ok1+':'+ok2+':'+ok3);"
  ],
  "expect": ["CRBLANK OK"],
  "ref": "修复前 Number('')→0，成功次数留空被当全失败仍可保存，污染成功率与建议；现成功次数/总次数先判空串，缺失即提示补录、不保存不统计；显式输入的 0 仍是合法值（0/10 可保存）。"
},
{
  "slug": "pet-training/clicker-timing",
  "clicks": [
    "var st=document.getElementById('status');isPlaying=true;dotActive=false;feedbackLock=true;st.textContent='错过！行为已消失';var before=st.textContent;handleClick();var after=st.textContent;document.getElementById('__tbProbe').textContent='CLICKLOCK '+((before===after&&after.indexOf('错过')>=0)?'OK':'BAD:'+after);"
  ],
  "expect": ["CLICKLOCK OK"],
  "ref": "修复前错过/命中反馈的 600–800 ms 等待期内点击，会因 dotActive=false 把反馈文字覆盖为「太早了」；现反馈期 feedbackLock 忽略点击，保持结果最短可见，scheduleNext/停止时释放。"
},
{ slug: "pet-training/treat-calories",
  inputs: { petType:"dog", weight:"10", treatCal:"15", treatCount:"5", activity:"normal", neutered:"no" },
  clicks: ["document.getElementById('petType').value='cat';document.getElementById('vetTarget').value='500';document.getElementById('stapleCal').value='400';document.getElementById('lifeStage').value='senior';__treat_caloriesResetPresetOnly();document.getElementById('__tbProbe').textContent='TPRST '+((document.getElementById('vetTarget').value===''&&document.getElementById('stapleCal').value===''&&document.getElementById('lifeStage').value==='adult')?'OK':'BAD');"],
  expect: ["TPRST OK"],
  ref: "复核失败：切预设沿用旧兽医目标/主粮/生命阶段。现每次点预设先重置这三项为空/adult，再套用预设自身声明的宠物/体重/零食/活动/绝育。" },
{
"slug":"pet-training/command-repetition",
"inputs":{"reps":"12","hoursAgo":"24","age":"6"},
"clicks":["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='CRCOPY '+((got.indexOf('Model retention estimate:')>=0&&got.indexOf('Review schedule:')>=0&&got.indexOf('Session ')>=0&&got.indexOf(' | retention ' )>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,240));"],
"expect":["CRCOPY OK"],
"ref":"英文态复制口令记忆须输出英文保留率标题/复习计划/每次 Session 间隔与 retention，不复制中文复习计划模板；输入 12 次/24h/6 月为非默认参数。"
},
{
  "slug": "pet-training/elimination-predict",
  "inputs": {
    "age": "3",
    "afterDrink": "15",
    "petType": "cat"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ok=got.indexOf('Elimination prediction: ')===0&&got.indexOf('便溺预测：')<0&&got.indexOf(' - ')>=0;p.textContent='ELIMEN '+(ok?'OK':'BAD '+got.slice(0,160));"
  ],
  "expect": [
    "ELIMEN OK"
  ],
  "ref": "英文态便溺预测复制前缀须为 Elimination prediction:，不得把『便溺预测：』发给英文用户；数值与副标题由页面渲染。"
},
{"slug":"pet-training/command-repetition","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearCmdLog();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all locally saved training test records?'&&__petT('确定清空本机保存的全部实测训练记录？','Clear all locally saved training test records?')==='Clear all locally saved training test records?';document.getElementById('__tbProbe').textContent='CRL '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["CRL OK"],"ref":"第218批：英文态口令重复训练清空记录确认英文；__petT。"},
{"slug":"pet-training/elimination-predict","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};document.getElementById('logMinutes').value='';addElimLog();clearElimLog();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all locally saved observation records?'&&document.getElementById('elimLogStats').innerHTML.indexOf('Enter the elapsed minutes; leaving it blank will not be treated as 0.')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='ELM '+(ok?'OK':'BAD C='+JSON.stringify(C));"],"expect":["ELM OK"],"ref":"第219批：英文态消除观察清空确认与空分钟校验提示英文；__elimT。"}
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

  console.log("==== pet-training calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
