#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "media/assessor-25",
  "inputs": {
    "sent": "8000",
    "opened": "3200",
    "finished": "2000",
    "interact": "900",
    "readTime": "75",
    "words": "2200"
  },
  "expect": [
    "40.0% 打开率",
    "综合评分： 9/9"
  ],
  "ref": "原 all_default 弱用例（10000/2500/1200/350/45/1500 恰等于页面默认）+ expect「复制到后续内容」是结论文案常量。改为 sent=8000/opened=3200/finished=2000/interact=900/readTime=75/words=2200：打开率 3200/8000 = 40.0%、完读率 2000/3200 = 62.5%、互动率 900/3200 = 28.1%；阅读完成度 = 75s ÷（2200 字 ÷ 300 字/分 × 60 = 440s）= 17%；三项指标全达标 ⇒ 综合评分 9/9「阅读效果优秀」。默认态 25.0% / 48.0% / 14.0% ⇒ 不足 9 分（跨档）"
},
{
  "slug": "media/tester-14",
  "inputs": {
    "aShow": "6000",
    "aClick": "480",
    "bShow": "6000",
    "bClick": "360"
  },
  "expect": [
    "8.00% 方案A CTR",
    "推荐采用方案A"
  ],
  "ref": "原 all_default 弱用例（A 5000/250、B 5000/380 恰等于页面默认）+ expect「建议采用方案」是阈值判定文案。改为 A 480/6000、B 360/6000：CTR 8.00% vs 6.00%，相对提升 (8−6)/8 = 25.0% ⇒ 胜出方翻转为 A（默认态 B 380/5000 = 7.60% > A 250/5000 = 5.00%，胜出方为 B）"
},
{
  "slug": "media/tester-18",
  "inputs": {
    "aShow": "3000",
    "aClick": "250",
    "bShow": "3000",
    "bClick": "150"
  },
  "expect": [
    "8.33% 标题A CTR",
    "推荐采用标题A"
  ],
  "ref": "原 all_default 弱用例（A 3000/120、B 3000/210 恰等于页面默认）+ expect「继续迭代测试」是末尾静态建议文案。改为 A 250/3000、B 150/3000：CTR 8.33% vs 5.00%，相对提升 (8.33−5.00)/8.33 = 40.0% ⇒ 胜出方翻转为标题A（默认态 A 120/3000 = 4.00% < B 210/3000 = 7.00%，B 胜）"
},
{
  "slug": "media/analysis-26",
  "inputs": {
    "data": "物流太慢，包装破损，非常失望\n质量很好，客服耐心，强烈推荐\n一般般，没什么特别感觉"
  },
  "expect": [
    "情感倾向： 整体中性",
    "正面 1 / 负面 1 / 中性 1"
  ],
  "ref": "重做为舆情情感词频：3 条 → 负面1（失望）/正面1（推荐）/中性1（一般般），倾向整体中性（默认 正面2/负面1/中性0 → 偏正面，区分）。非默认输入 + 独立复算。"
},
{
  "slug": "media/analysis-funnel",
  "inputs": {
    "data": "2000,1000,400,120"
  },
  "expect": [
    "6.00%"
  ],
  "ref": "整体转化率 = 末环节/首环节 = 120/2000 = 6.00%（独立手算）"
},
{
  "slug": "media/tester-13",
  "inputs": {
    "title": "震惊！这个方法让你轻松月入过万",
    "platform": "toutiao"
  },
  "expect": [
    "适合今日头条"
  ],
  "ref": "注入 platform=toutiao（默认 wechat）+ 15 字标题。页面按所选平台给字数档位建议：今日头条档判定「字数适中（15字），适合今日头条」，评分 7/9、吸引力强。默认 wechat 档下 15 字属「略长」，输出为「字数略长（15字），建议精简至14字以内」、评分 6/9 ⇒ 判别力成立。⚠ 2026-10-09 harness 修正：selectedOptions[0].text 原取 option 的 value（toutiao），现按 DOM 语义取可见文本（今日头条）⇒ expect 由『适合toutiao』改为『适合今日头条』。"
}
,
{
  "slug": "media/analysis-26",
  "inputs": {"data": "服务很好，很满意\n不满意，很失望\n没有问题\n今天下雨"},
  "expect": ["整体偏正面", "正面 2 / 负面 1", "负：满意、失望", "正：问题", "无法判断"],
  "ref": "否定翻转：满意→正面；不满意被不翻转为负+失望；没有问题被没翻转为正面；今天下雨未命中→无法判断。正面2/负面1，指数=(2−1)/(3)*100≈33。"
},
{
  "slug": "media/assessor-25",
  "inputs": {"sent": "100", "opened": "0", "finished": "0", "interact": "0", "readTime": "0", "words": "500"},
  "expect": ["不可计算 完读率", "综合评分： 0/3（0%）", "仅有效指标参与评分"],
  "ref": "打开数 0：完读/互动/完成度均不可计算，仅打开率 0% 有效；分母 0 不再写 0% 判偏低。"
},
{
  "slug": "media/assessor-25",
  "inputs": {"sent": "100", "opened": "120", "finished": "0", "interact": "0", "readTime": "0", "words": "500"},
  "expect": ["打开数不能大于发送数"],
  "ref": "计数关系校验：打开 120 > 发送 100，清除旧结论并报错。"
},
{
  "slug": "media/tester-14",
  "inputs": {"aShow": "10", "aClick": "1", "bShow": "10", "bClick": "2"},
  "expect": ["未达统计显著", "95% 置信区间包含 0", "暂不推荐胜出"],
  "ref": "10 次曝光 1 vs 2 点击：相对提升 100%，但 z 检验 p=0.531、CI 跨 0，不得称显著或推荐。"
},
{
  "slug": "media/tester-14",
  "inputs": {"aShow": "1000", "aClick": "0", "bShow": "1000", "bClick": "10"},
  "expect": ["不可定义", "绝对差 +1.00", "推荐采用方案B"],
  "ref": "A CTR=0：相对提升分母为 0 显示不可定义；绝对差 +1.00pp，p=0.002 且各 1000 曝光才推荐 B。"
},
{
  "slug": "media/tester-14",
  "inputs": {"aShow": "1000", "aClick": "5", "bShow": "1000", "bClick": "5"},
  "expect": ["两版 CTR 持平", "暂不推荐胜出"],
  "ref": "平局：两版 CTR 相同，不再默认推荐 A。"
},
{
  "slug": "media/tester-18",
  "inputs": {"titleA": "A", "titleB": "B", "aShow": "10", "aClick": "0", "bShow": "10", "bClick": "0"},
  "expect": ["两标题 CTR 持平", "暂不推荐胜出", "不生成新标题"],
  "ref": "平局 + 零基准：不推荐胜出，且明示只对比、不生成标题。"
},
{
  "slug": "media/tester-13",
  "inputs": {"title": "省钱", "platform": "wechat"},
  "expect": ["字数过短（2字）"],
  "ref": "短标题分支：2 字必须判过短，不得出现反向的“字数略长”。"
},
{
  "slug": "media/analysis-funnel",
  "inputs": {"data": "1000,0,10"},
  "expect": ["无法计算", "第 3 环节人数高于上一环节", "1.00%"],
  "ref": "零分母 + 非嵌套：环节2=0 时 2→3 转化不可计算；环节3 高于环节2 提示负流失；整体 10/1000=1.00%。"
},
{
  "slug": "media/analysis-funnel",
  "inputs": {"data": "100,-5,10"},
  "expect": ["第 2 项不是非负整数"],
  "ref": "非法人数：-5 逐项定位报错，不静默丢弃后改变环节对应关系。"
}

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

  console.log("==== media calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
