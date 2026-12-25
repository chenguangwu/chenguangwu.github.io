#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "legal2/compensation-n1",
  "inputs": {
    "avgSalary": "15000",
    "capSalary": "30000"
  },
  "expect": [ "15,000 计算月工资" ],
  "ref": "auto-restore"
},
{
  "slug": "legal2/contract-dates",
  "inputs": {
    "noticeDays": "45"
  },
  "expect": [
    "45"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "legal2/ip-protection",
  "inputs": {
    "ipType": "utility"
  },
  "expect": [
    "10 年 保护期限"
  ],
  "ref": "auto-restore"
},
{
  "slug": "legal2/keyword-extract",
  "inputs": {
    "docInput": "甲公司与乙公司于2025年3月签订设备采购合同，约定交货期限为60日，违约金按日万分之五计算，总价款人民币85万元。乙方逾期交货已构成违约，应依《中华人民共和国民法典》第五百七十七条承担违约责任，并赔偿甲方损失。"
  },
  "checkIds": ["extKeyword", "extDate", "extMoney", "extParty", "extLegal", "extLaw"],
  "clicks": ["extract()"],
  "expect": [
    "21 提取关键词",
    "106 文书字数",
    "违约 3 次"
  ],  "ref": "六类提取开关均为 checkbox（extKeyword/extDate/extMoney/extParty/extLegal/extLaw），"
     + "桩内 checkbox 恒未勾 ⇒ 必须显式声明 checkIds 才会提取。注入文书 106 字 ⇒ 关键词 21、"
     + "法律术语 10、日期 1（2025年3月）、金额 2、当事人 2、法条引用 3；高频词 Top1「违约」3 次。"
     + "原 expect 是 loadSample 示例文书的首句（默认态常量），且 docInput 为空 ⇒ 输出全 0。",
  },
{
  "slug": "legal2/keyword-extract",
  "inputs": {
    "docInput": "原告张三与被告李四买卖合同纠纷，2024年3月15日，人民币50万元，依据《民法典》第577条、第585条，并附《产品购销合同》。"
  },
  "checkIds": ["extKeyword", "extDate", "extMoney", "extParty", "extLegal", "extLaw"],
  "clicks": ["extract();var d=__lgCurrent;var ok=d&&d.dates.length===1&&d.money.length===1&&d.parties.length===2&&d.parties.indexOf('张三')>=0&&d.parties.indexOf('李四')>=0&&d.laws.indexOf('《民法典》第577条')>=0&&d.laws.indexOf('《民法典》第585条')>=0&&d.laws.join('|').indexOf('产品购销合同')<0;document.getElementById('__tbProbe').textContent='LEGALOVER '+(ok?'OK':'BAD '+JSON.stringify(d));"],
  "expect": ["LEGALOVER OK"],
  "ref": "复核失败：日期完整值与年月、金额带币种与裸金额重叠计数；当事人贪婪抓到“张三与被告李”；合同标题被当法条。现按原文区间去重、主体遇到连接词/动词截断、只认法律类文件名并把顿号后的条号关联回前一部法律。"
},
{
  "slug": "legal2/statute-deadline",
  "inputs": {
    "customYears": "3",
    "limitType": "1"
  },
  "expect": [
    "1 年 时效期间"
  ],
  "ref": "auto-restore"
},
{
  "slug": "legal2/keyword-extract",
  "inputs": {
    "docInput": "原告张三与被告李四买卖合同纠纷，2024年3月15日，人民币50万元，依据《民法典》第577条、第585条，并附《产品购销合同》。"
  },
  "checkIds": [
    "extKeyword",
    "extDate",
    "extMoney",
    "extParty",
    "extLegal",
    "extLaw"
  ],
  "clicks": [
    "document.documentElement.lang='en-US';extract();function hc189(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got=String(document.getElementById('result').dataset.copyValue||'');var ok=got.indexOf('Legal keyword extraction results')===0&&got.indexOf('Legal terms: ')>=0&&got.indexOf('Dates: ')>=0&&got.indexOf('Amounts: ')>=0&&got.indexOf('Parties: ')>=0&&got.indexOf('Statutory citations: ')>=0&&got.indexOf('Top keywords: ')>=0&&!hc189(got.split(String.fromCharCode(10))[0]);p.textContent='LEGALKWEN '+(ok?'OK':'BAD '+got.slice(0,160));"
  ],
  "expect": [
    "LEGALKWEN OK"
  ],
  "ref": "英文态法律关键词提取复制须输出英文标题与六类字段标签（Legal terms/Dates/Amounts/Parties/Statutory citations/Top keywords），不得把中文表头发给英文用户；提取值保留原语言。"
},
  {
    "slug": "legal2/keyword-extract",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};__keyword_extractExport();var ok=__t[0]==='Run a valid extraction before exporting the current details';document.getElementById('__tbProbe').textContent='LGEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "LGEN OK"
    ],
    "ref": "第197批：英文态法律关键词未提取即导出提示须为英文；默认中文态不执行该 click。"
  },
{"slug":"legal2/keyword-extract","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};__lgCurrent={text:'abc',items:[],cats:{}};__lgSaveHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='This will save the current document text and extraction results to local browser history, visible only on this device. Save?';document.getElementById('__tbProbe').textContent='LGS '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["LGS OK"],"ref":"第218批：英文态关键词提取保存历史确认英文；__lgT。"},
{"slug":"legal2/keyword-extract","inputs":{},"clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var h=__lgTr('<h3>高频字符片段 Top 2（2–4 字滑动窗口，非分词）</h3><p>按字符窗口统计，可能把跨词组合计入；仅用于人工初筛，不代表实词或法律关键词。</p>');var ok=h.indexOf('Top character fragments 2')>=0&&h.indexOf('high-frequency')<0&&h.indexOf('高频字符片段')<0&&h.indexOf('按字符窗口统计')<0;document.getElementById('__tbProbe').textContent='LGFRAG '+(ok?'OK':'BAD '+h.slice(0,180));"],"expect":["LGFRAG OK"],"ref":"第258批：英文态法律关键词高频字符片段标题与说明须译出，不得残留中文动态段落。"}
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

  console.log("==== legal2 calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
