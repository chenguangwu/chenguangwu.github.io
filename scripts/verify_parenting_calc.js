#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "parenting/diaper-usage",
  "inputs": {
    "month": "9",
    "price": "1.2",
    "days": "30"
  },
  "expect": [
    "198.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "parenting/feeding-amount-baby",
  "inputs": {
    "month": "7",
    "weight": "6.8",
    "feeds": "6"
  },
  "expect": [
    "800 ml + 辅食",
    "月龄每日奶量参考范围"
  ],
  "ref": "第828批：改为月龄段参考范围口径，7 月龄输出 7–12 月通用参考，不再按体重×150 与 refMap 均值计算 1010 ml 个体奶量。"
},
{
  "slug": "parenting/feeding-schedule",
  "inputs": {
    "month": "6",
    "weight": "6",
    "startTime": "07:00",
    "feeding": "formula"
  },
  "expect": [
    "132"
  ],
  "ref": "auto-restore：配方奶模式 6 月龄 6kg，110ml/kg×6kg÷5 餐 = 132ml/餐。"
},
{
  "slug": "parenting/formula-mixing",
  "inputs": {
    "target": "270",
    "ratio": "30"
  },
  "expect": [ "9 勺 所需奶粉勺数", "不提供温度阈值、杀菌或储存建议" ],
  "ref": "auto-restore"
},
{
  "slug": "parenting/formula-mixing",
  "inputs": { "target": "180", "ratio": "" },
  "expect": [ "请填写：冲调比例" ],
  "ref": "空比例阻断：旧实现 ratio 空 → num('')=0 → ||30 兜底按 30 出固定方案；现比例必填，缺失即提示，不回退默认比例。"
},
{
  "slug": "parenting/formula-mixing",
  "inputs": { "target": "", "ratio": "30" },
  "expect": [ "请填写：目标奶量" ],
  "ref": "空目标量阻断：旧实现 target 空 → 0 落入兜底；现目标量必填。"
},
{
  "slug": "parenting/formula-mixing",
  "inputs": { "target": "180", "ratio": "-5" },
  "expect": [ "冲调比例须为 10–60 ml/勺" ],
  "ref": "负比例阻断：负数不作为有效冲调比例参与计算。"
},
{
  "slug": "parenting/growth-chart",
  "inputs": {
    "month": "18",
    "height": "76",
    "weight": "9.5"
  },
  "expect": [
    "74.9-89.7"
  ],
  "ref": "auto-restore"
},
{
  "slug": "parenting/pumping-plan",
  "inputs": {
    "hours": "14",
    "month": "6",
    "single": "120"
  },
  "expect": [
    "480"
  ],
  "ref": "auto-restore"
},
{
  "slug": "parenting/diaper-usage",
  "inputs": {
    "month": "",
    "price": "1.2",
    "days": "30"
  },
  "expect": [
    "请填写：宝宝月龄"
  ],
  "ref": "空态守卫（A 类）：月龄留空时旧实现 Math.floor(num(''))=0 落入 month<=1 分支 → 按新生儿输出每日 11 片与 NB 码；现前置判空并点名缺失字段。默认 month=6 ⇒ 不命中。"
},
{
  "slug": "parenting/diaper-usage",
  "inputs": {
    "month": "0",
    "price": "1.2",
    "days": "30",
    "weight": "3.2"
  },
  "expect": [
    "11.0 片 每日用量",
    "NB 码 建议尺码"
  ],
  "ref": "显式 0 合法：0 月龄即出生当月，按新生儿每日 11 片、30 天 330 片；体重 3.2kg 落在 NB ≤5kg 区间。判空只看空字符串、不把月龄 0 当缺失。"
},
{
  "slug": "parenting/diaper-usage",
  "inputs": { "month": "6", "price": "-1", "days": "30", "weight": "" },
  "expect": [ "单片均价不能为负数" ],
  "ref": "负价格阻断：旧实现 -1 元直接算出 -210.00 费用；现单价 <0 阻断并提示，不生成费用/尺码结论。"
},
{
  "slug": "parenting/diaper-usage",
  "inputs": { "month": "6", "price": "0", "days": "30", "weight": "" },
  "expect": [ "0.00" ],
  "ref": "价格 0 元合法（免服务费场景），按 0.00 出费用，不当缺失处理。"
},
{
  "slug": "parenting/diaper-usage",
  "inputs": { "month": "3", "price": "1.2", "days": "30", "weight": "" },
  "expect": [ "需结合体重" ],
  "ref": "未填体重时不输出确定尺码：旧实现仅凭月龄给 S 码；现尺码须由体重对照品牌尺码表，无体重只给待确认提示。"
},
{ slug:"parenting/growth-chart", inputs:{"month":"","height":"","weight":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" }
,{
  "slug": "parenting/growth-chart",
  "inputs": { "month": "18", "height": "", "weight": "9.5" },
  "expect": [ "请填写：身高" ],
  "ref": "部分留空阻断：旧实现仅在三项全空时守卫，单项缺失时 NaN 仍落入百分位计算；现逐项判空点名缺失字段。"
},
{
  "slug": "parenting/growth-chart",
  "inputs": { "month": "18", "height": "76", "weight": "-1" },
  "expect": [ "请输入有效的体重" ],
  "ref": "负体重阻断：旧实现负体重直接参与百分位插值；现体重须 2–30 kg。"
},
{
  "slug": "parenting/growth-chart",
  "inputs": { "month": "18", "height": "50", "weight": "9.5" },
  "expect": [ "低于 P3 参考范围，建议就医评估" ],
  "ref": "表外低值不伪造 P3：旧实现 value<=P3 直接返回 3 并显示 P3；现标注低于参考范围、需就医评估，不显示精确百分位。"
},
{
  "slug": "parenting/growth-chart",
  "inputs": { "month": "18", "height": "110", "weight": "9.5" },
  "expect": [ "高于 P97 参考范围，建议就医评估" ],
  "ref": "表外高值不伪造 P97：旧实现 value>=P97 直接返回 97；现标注高于参考范围、需就医评估。"
},
{
  "slug": "parenting/growth-chart",
  "inputs": { "month": "22", "height": "85", "weight": "11" },
  "expect": [ "参考月龄段：24 月龄" ],
  "ref": "就近月龄段：22 月龄旧实现向下截取到 18 月龄参考；现按就近原则归入 24 月龄段并明示参考月龄段。"
}
,{
  "slug": "parenting/feeding-amount-baby",
  "inputs": { "month": "", "weight": "3", "feeds": "8" },
  "expect": [ "请填写：月龄" ],
  "ref": "空月龄阻断：旧实现 month 空 → Math.floor(NaN)=0 按新生儿出 575ml/72ml；现前置判空点名缺失月龄，不回退默认月龄。"
},
{
  "slug": "parenting/feeding-amount-baby",
  "inputs": { "month": "0", "weight": "3", "feeds": "-2" },
  "expect": [ "每日喂奶次数须为 4–12 的整数" ],
  "ref": "负次数阻断：旧实现 feeds=-2 显示「-2 餐」、每餐 0ml；现次数须为 4–12 整数，负数/小数阻断。"
},
{
  "slug": "parenting/feeding-amount-baby",
  "inputs": { "month": "0", "weight": "3", "feeds": "8" },
  "expect": [ "本工具不对新生儿输出固定奶量建议" ],
  "ref": "新生儿模型与参考表冲突：0 月龄不再用 150ml/kg 模型硬算 575ml/72ml（与参考表 90–150ml/15–30ml 矛盾），改为提示遵医嘱 + 仅展示参考范围。"
},
{
  "slug": "parenting/feeding-amount-baby",
  "inputs": { "month": "7", "weight": "-1", "feeds": "6" },
  "expect": [ "请输入有效的正数体重" ],
  "ref": "负体重阻断：旧实现 weight=-1 得负奶量；现体重须为正数。"
},
{
  "slug": "parenting/pumping-plan",
  "inputs": { "hours": "9", "month": "", "single": "0" },
  "expect": [ "请填写：宝宝月龄" ],
  "ref": "空月龄阻断：旧实现 month 空 → 0 落入新生儿 600ml 分支；现月龄必填，缺失即提示，不回退默认月龄。"
},
{
  "slug": "parenting/pumping-plan",
  "inputs": { "hours": "9", "month": "6", "single": "0" },
  "expect": [ "估算单次量" ],
  "ref": "单次 0 与空值同按「无实测量」处理：0 不当实测 0 生成储备建议，标记为估算单次量。"
},
{
  "slug": "parenting/pumping-plan",
  "inputs": { "hours": "9", "month": "6", "single": "-5" },
  "expect": [ "单次吸奶量不能为负数" ],
  "ref": "负单次量阻断：负数不作为实测值参与储备计算。"
},
{
  "slug": "parenting/feeding-schedule",
  "inputs": { "month": "", "weight": "6", "startTime": "07:00", "feeding": "breast" },
  "expect": [ "请填写：月龄" ],
  "ref": "空月龄阻断：旧实现 month 空 → FEEDING[0] 新生儿分支出 900ml；现前置判空。"
},
{
  "slug": "parenting/feeding-schedule",
  "inputs": { "month": "5", "weight": "-1", "startTime": "07:00", "feeding": "formula" },
  "expect": [ "请输入有效的正数体重" ],
  "ref": "负体重阻断：旧实现 weight=-1 得 -120ml/-20ml；现体重须为正数。"
},
{
  "slug": "parenting/feeding-schedule",
  "inputs": { "month": "5.5", "weight": "6", "startTime": "07:00", "feeding": "formula" },
  "expect": [ "月龄按四舍五入归入相邻月龄段" ],
  "ref": "小数月龄归段：5.5 旧实现 FEEDING[5.5] 未命中 → 回退新生儿 FEEDING[0]；现四舍五入到 6 月段并明示归段规则。"
},
{
  "slug": "parenting/feeding-schedule",
  "inputs": { "month": "4", "weight": "6", "startTime": "08:00", "feeding": "breast" },
  "expect": [ "按需", "亲喂无法直接计量" ],
  "ref": "亲喂不计量：母乳模式旧实现仍算每次 120ml/每日 720ml；现亲喂只给按需节奏，不出固定 ml 总量。"
}
,{slug:"parenting/feeding-amount-baby",inputs:{month:"4",weight:"6.8",feeds:"6"},clicks:["var r=document.getElementById('result').textContent;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/parenting/feeding-amount-baby.html','utf8');var ok=r.indexOf('800–1000 ml')>=0&&r.indexOf('120–180 ml')>=0&&r.indexOf('月龄段每日参考范围')>=0&&r.indexOf('1010')<0&&h.indexOf('weight*150')<0&&h.indexOf('refMap')<0&&h.indexOf('(byWeight+ref)/2')<0;document.getElementById('__tbProbe').textContent='FEED828 '+(ok?'OK':'BAD');"],expect:["FEED828 OK","800–1000 ml","120–180 ml"],ref:"第828批：移除未经核验的体重×150 ml/kg 系数与 refMap 均值计算，仅按 4–6 月龄段输出通用参考范围；体重与餐次仅用于校验/历史。" }
  ,{
    "slug": "parenting/formula-mixing",
    "inputs": {"target":"180","ratio":"30"},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/parenting/formula-mixing.html','utf8');var ok=h.indexOf('平勺')<0&&h.indexOf('先加水')<0&&h.indexOf('沸水')<0&&h.indexOf('剩奶勿反复')<0&&h.indexOf('几平勺')<0&&h.indexOf('水量和勺数怎么换算')>=0&&h.indexOf('不提供统一温度阈值或操作指令')>=0;document.getElementById('__tbProbe').textContent='PARINSTR '+(ok?'OK':'BAD');"],
    "expect": ["PARINSTR OK"],
    "ref": "第25批：按第840批产品缩减口径，删除先加水/平勺/沸水/剩奶处理等操作指令，统一交由罐体说明及儿科/医护人员；保留勺数水量换算。"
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

  console.log("==== parenting calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
