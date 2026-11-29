#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "film/aspect-ratio",
  "inputs": {
    "width": "1920",
    "height": "1080",
    "srcWidth": "1920",
    "srcHeight": "1080",
    "ratio": "2.35"
  },
  "expect": [ "2,741,040 px" ],
  "ref": "auto-restore"
},
{
  "slug": "film/editing-timecode",
  "inputs": {
    "tcInput": "01:23:45:12",
    "totalFrames": "181251"
  },
  "expect": [
    "7552.125"
  ],
  "ref": "auto-restore"
},
{
  "slug": "film/render-time",
  "inputs": {
    "totalFrames": "6480",
    "frameTime": "8",
    "nodes": "4",
    "fps": "24",
    "hoursPerDay": "24",
    "retryRate": "5"
  },
  "expect": [
    "54432"
  ],
  "ref": "auto-restore"
},
{
  "slug": "film/vfx-shot",
  "inputs": {
    "shotCount": "180",
    "shotDuration": "5",
    "hoursPerShot": "40",
    "teamSize": "8",
    "dailyRate": "1500"
  },
  "expect": ["60.0 h 总人时： 10800 h", "168.8 工作日", "¥2,025,000"],
  "ref": "auto-restore"
},
{
  "slug": "film/aspect-ratio",
  "inputs": {
    "width": "0"
  },
  "expect": [
    "请填写大于 0 的整数宽度"
  ],
  "ref": "宽度为空时不得渲染 0 × 0 / 0.00 MP（ASPCLR）"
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

  console.log("==== film calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
