#!/usr/bin/env node
/**
 * 共享脚本全局符号 + 首页快捷标签兜底 回归门禁。
 *
 * 背景（2026-12-10 线上回归，两条）：
 *  ① /zh-tw/tools/life/birthday-paradox.html 点「匯出明細 CSV」报
 *     `Can't find variable: csvCell`：js/common.js 整体包在 IIFE 里，csvCell /
 *     downloadText / formatNumber 只挂在 ToolBox 上，而 38 个历史工具页直接按顶层
 *     函数名调用 ⇒ 导出/下载整条链路在真机必崩（单元桩测不出来）。
 *  ② /zh-tw/index.html 点「熱門工具」报 `Can't find variable: showHotTools`：
 *     showHotTools 由 defer 的 js/app.js 提供，在其执行完前（或 app.js 因缓存/网络
 *     未就绪时）点击内联 onclick 就会抛错。
 *
 * 本门禁用 jsdom 真执行共享脚本与首页内联脚本（不外链加载，天然复现「app.js 未就绪」）：
 *  A. js/common.js 执行后 window.csvCell / downloadText / formatNumber 必须可用且行为正确；
 *  B. 裸调这三个名字的工具页必须引用 /js/common.js（否则全局也补不上）；
 *  C. index.html 必须带 showXxxTools 兜底，且兜底脚本早于 js/app.js；
 *  D. js/app.js 必须消费 __tbPendingView（兜底记录下来的视图请求要真正渲染）。
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
const BARE_NAMES = ["csvCell", "downloadText", "formatNumber"];
const TABS = ["showHotTools", "showRecentTools", "showFavTools"];

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

/* A. 共享脚本执行后的全局符号 */
function checkCommonGlobals() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    runScripts: "outside-only",
    url: "http://localhost/",
  });
  const problems = [];
  try {
    dom.window.eval(read("js/common.js"));
  } catch (e) {
    return { ok: false, got: "js/common.js 执行抛错: " + e.message };
  }
  const w = dom.window;
  for (const n of BARE_NAMES) {
    if (typeof w[n] !== "function") problems.push(`window.${n} 缺失`);
  }
  if (w.ToolBox && typeof w.ToolBox.csvCell === "function" && w.csvCell !== w.ToolBox.csvCell) {
    problems.push("window.csvCell 与 ToolBox.csvCell 不是同一实现");
  }
  if (typeof w.csvCell === "function") {
    if (w.csvCell("=1+1") !== "'=1+1") problems.push("csvCell 未做公式注入防护（= 开头未加单引号）");
    if (w.csvCell('a"b') !== '"a""b"') problems.push("csvCell 未做引号转义");
    if (w.csvCell("plain") !== "plain") problems.push("csvCell 对普通值多余加引号");
  }
  return {
    ok: problems.length === 0,
    got: problems.length ? problems.join(" | ") : `${BARE_NAMES.length} 个全局导出可用且行为正确`,
  };
}

/* B. 裸调用页面必须引 common.js */
function checkBareCallers() {
  const files = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".html")) files.push(p);
    }
  })(path.join(ROOT, "tools"));
  if (files.length === 0) return { ok: false, got: "未扫描到任何工具页（tools 目录缺失或为空）" };

  const callers = [];
  const missingCommon = [];
  for (const f of files) {
    const html = fs.readFileSync(f, "utf8");
    const bare = BARE_NAMES.filter((n) => new RegExp(`(^|[^.\\w$])${n}\\s*\\(`).test(html));
    if (!bare.length) continue;
    callers.push(f);
    if (!/js\/common\.js/.test(html)) missingCommon.push(`${path.relative(ROOT, f)} (${bare.join(",")})`);
  }
  // 防空跑假绿：一个裸调用页都没有，说明扫描口径失效
  if (callers.length === 0) return { ok: false, got: "未发现任何裸调用页，扫描口径可能失效" };
  return {
    ok: missingCommon.length === 0,
    got: missingCommon.length
      ? `裸调用但未引 common.js: ${missingCommon.slice(0, 5).join(" | ")}`
      : `${callers.length} 个裸调用页全部引用 /js/common.js`,
  };
}

/* C. 首页快捷标签兜底 */
function checkIndexTabFallback() {
  const html = read("index.html");
  const problems = [];
  const stubIdx = html.indexOf("__tbPendingView");
  const appIdx = html.indexOf('<script src="js/app.js');
  if (stubIdx < 0) problems.push("index.html 缺少 showXxxTools 兜底脚本");
  if (appIdx < 0) problems.push("index.html 未引用 js/app.js（口径变化需更新本门禁）");
  if (stubIdx >= 0 && appIdx >= 0 && stubIdx > appIdx) {
    problems.push("兜底脚本必须早于 js/app.js（否则点击仍会先抛 ReferenceError）");
  }
  if (problems.length) return { ok: false, got: problems.join(" | ") };

  // 外链脚本在 jsdom 默认不加载 ⇒ 精确复现「app.js 未就绪」时点标签
  const dom = new JSDOM(html, { runScripts: "dangerously", url: "http://localhost/" });
  const w = dom.window;
  const behavior = [];
  for (const n of TABS) {
    if (typeof w[n] !== "function") { behavior.push(`${n} 兜底缺失`); continue; }
    try {
      w[n]();
    } catch (e) {
      behavior.push(`${n}() 抛错: ${e.message}`);
    }
  }
  if (!behavior.length && !w.__tbPendingView) behavior.push("兜底调用未记录 __tbPendingView");
  return {
    ok: behavior.length === 0,
    got: behavior.length ? behavior.join(" | ") : `${TABS.length} 个快捷标签兜底可调用且记录待渲染视图`,
  };
}

/* D. app.js 消费兜底记录 */
function checkAppConsumesPending() {
  const src = read("js/app.js");
  const problems = [];
  if (!/__tbPendingView/.test(src)) problems.push("js/app.js 未消费 __tbPendingView");
  for (const n of TABS) {
    if (!new RegExp(`function\\s+${n}\\s*\\(`).test(src)) problems.push(`js/app.js 缺 ${n} 实现`);
  }
  return {
    ok: problems.length === 0,
    got: problems.length ? problems.join(" | ") : "app.js 覆盖 3 个快捷视图并消费待渲染请求",
  };
}

const CHECKS = [
  ["common.js 全局导出", checkCommonGlobals],
  ["裸调用页引用 common.js", checkBareCallers],
  ["首页快捷标签兜底", checkIndexTabFallback],
  ["app.js 消费待渲染视图", checkAppConsumesPending],
];

let pass = 0;
const failures = [];
for (const [name, fn] of CHECKS) {
  let r;
  try {
    r = fn();
  } catch (e) {
    r = { ok: false, got: "THROWN: " + (e && e.message) };
  }
  if (r.ok) {
    pass++;
    console.log(`✅ ${name}: ${r.got}`);
  } else {
    failures.push(name);
    console.log(`❌ ${name}: ${r.got}`);
  }
}
console.log(`==== shared globals ${pass}/${CHECKS.length} ====`);
if (failures.length) process.exit(1);
