#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
  {
    "slug": "express/insurance-fee",
    "inputs": {
      "company": "sf",
      "value": "6000",
      "coverage": "20000"
    },
    "expect": [
      "30.00",
      "5,970.00"
    ],
    "ref": "顺丰0.5% 5000→25元"
  },
  {
    "slug": "express/insurance-fee",
    "inputs": {
      "company": "ems",
      "value": "1000",
      "coverage": "20000"
    },
    "expect": [
      "10.00",
      "990.00"
    ],
    "ref": "EMS 1% 1000→10元"
  },
  {
    "slug": "express/insurance-fee",
    "inputs": { "company": "sf", "value": "5000" },
    "clicks": ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/express/insurance-fee.html','utf8'));var i=s.indexOf('function __insurance_feeExport');var seg=i<0?'':s.slice(i,i+1800);var ok=seg.indexOf('k===inp.key?inp.customRate:null')>=0&&seg.indexOf('说明/适用条件')>=0&&seg.indexOf('理论最高赔付')>=0&&seg.indexOf('实际以快递公司条款为准')>=0;document.getElementById('__tbProbe').textContent='INSEXP '+(ok?'OK':'BAD');"],
    "expect": ["INSEXP OK"],
    "ref": "复核失败：导出对每家公司传 null 忽略选中公司的自定义费率，且缺少适用条件；现选中公司复用 customRate，CSV 增加理论最高赔付、说明/适用条件与参考费率提示。"
  },
  {
    "slug": "express/insurance-fee",
    "inputs": {
      "company": "sf",
      "value": "30000",
      "coverage": "20000"
    },
    "clicks": ["calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='INSUR20K '+((document.getElementById('value').value==='30000'&&r.indexOf('20,000.00')>=0&&r.indexOf('10,000.00')>=0)?'OK':'BAD');"],
    "expect": [
      "INSUR20K OK"
    ],
    "ref": "超上限：理赔封顶2万、超出1万；探针校验注入值，默认态不产生该串"
  },
  {
    "slug": "express/insurance-fee",
    "inputs": {
      "company": "sf",
      "value": "0",
      "coverage": "20000"
    },
    "expect": [
      "请输入有效的声明价值"
    ],
    "ref": "声明价值0→按最低1元"
  },
  {
    "slug": "express/insurance-fee",
    "inputs": {
      "company": "sf",
      "value": "100",
      "coverage": "0"
    },
    "expect": [
      "请输入有效的单票保价上限"
    ],
    "ref": "上限空/0 提示"
  },
  {
    "slug": "express/box-fit",
    "inputs": { "il": "20", "iw": "10", "ih": "5", "bl": "30", "bw": "20", "bh": "15", "qty": "2", "gap": "0", "soft": "0" },
    "expect": ["✅ 可以装入", "10 × 20 × 5 cm", "9 件", "1.00 L", "9.0 L", "22.2 %"],
    "ref": "装箱独立复算：物品 20×10×5、箱 30×20×15、无间隙无缓冲；最优朝向单箱 9 件（3×2×1 组合），单件 1.00 L、箱 9.0 L，2 件利用率=2/9×100=22.2%。边界 gap=0/soft=0 必须合法而非当空值。"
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

  console.log("==== express calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
