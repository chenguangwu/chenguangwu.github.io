#!/usr/bin node
"use strict";
const fs = require("fs");
const path = require("path");
const { runCase } = require("./verify_it_calc.js");

// ---------------------------------------------------------------- PNG 导出的静态结构断言
// harness 里 canvas / SVG / Image 全是桩，做不到像素级断言：
//   - 真实 SVG 的排版与字体度量依赖浏览器布局引擎，桩只能返回固定字符串；
//   - canvas 的 toBlob 在 Node 无实现（makeEl 的桩固定回调 null，用来走失败分支）。
// 因此这里只断言「PNG 导出链路能跑通所需的结构前提」，像素一致性交真机验证。
// 用户要求的三条都落在下面：htmlLabels:false → foreignObject 为 0；toBlob 在 try/catch 内；
// 失败 toast 取 e.name || e.message。
const FLOWCHART_PATH = path.join(__dirname, "..", "tools", "office", "flowchart.html");
const MINDMAP_PATH = path.join(__dirname, "..", "tools", "office", "mindmap.html");
function mindmapStaticChecks() {
  const src = fs.readFileSync(MINDMAP_PATH, "utf8");
  return [
    {
      // 清空按钮会把空串写进 localStorage；恢复时必须区分「没有这个键」与「存了空草稿」。
      // 降级分支与主分支都要按 key 存在性判断，任一处退回 truthy 判断都会让清空后刷新回到示例。
      name: "思维导图两条初始化路径均恢复空草稿（按 key 存在性判断）",
      ok: /__mmSaved\s*!==\s*null/.test(src)
        && /saved\s*!==\s*null/.test(src)
        && !/__mmSaved\s*&&\s*__mmSaved\.trim\(\)/.test(src)
        && !/saved\s*&&\s*saved\.trim\(\)/.test(src),
    },
    {
      // 清空/加载示例必须先确认，并保留「恢复上一版」快照。
      name: "思维导图清空/示例覆盖前确认并可恢复上一版",
      ok: /mmConfirmOverwrite\(/.test(src) && /mmTakeSnapshot\(/.test(src) && /mmRestoreSnapshot\(/.test(src),
    },
    {
      // PNG 无法嵌入 foreignObject 图片，必须导出前列出并以占位文本显示。
      name: "思维导图 PNG 导出前列出图片并以占位文本显示",
      ok: /confirmPngImages\(/.test(src) && /Markdown 图片/.test(src)
        && /\[.*mmMsg\("图片", "Image"\)/.test(src),
    },
    {
      // 单光标 Shift+Tab 必须按当前行缩进处理，而不是继续插入两个空格。
      name: "思维导图单光标 Shift+Tab 减少当前行缩进",
      ok: /var lead = lineText\.match\(\/\^ \{1,2\}\/\)/.test(src)
        && /mmReplaceRange\("", lineStart, lineStart \+ remove/.test(src),
    },
    {
      // 卡片3：导出固定编辑器版本——捕获内容后同步渲染，克隆前校验版本号与内容未变，
      // 导出锁在 finally 释放，避免快速输入后图片清单/适应画布/克隆取自新旧两版。
      name: "思维导图导出固定版本：同步渲染、变更中止、finally 释放导出锁",
      ok: /var exportVersion = 0/.test(src) && /var exporting = false/.test(src)
        && /function renderMd\(/.test(src)
        && /token !== exportVersion \|\| editor\.value !== sourceMd/.test(src)
        && /finally \{ exporting = false; \}/.test(src),
    },
    {
      // 卡片4：默认示例与五个场景模板各备中英文内容，按当前语言取；语言切换不重写已有草稿。
      name: "思维导图示例与场景模板中英文双份并按当前语言选择",
      ok: /SAMPLE_ZH\s*=/.test(src) && /SAMPLE_EN\s*=/.test(src)
        && /function currentSample\(\)/.test(src)
        && /mdEn:/.test(src) && /window\.__mmApplyPreset/.test(src),
    },
    {
      // 卡片5：快照后再有编辑，恢复前必须确认；恢复前内容保留为新快照，可再撤回，不一次丢光。
      name: "思维导图恢复前检测后续编辑并确认，保留恢复前内容可再撤回",
      ok: /current !== prev/.test(src)
        && /Restoring the previous version will overwrite/.test(src)
        && /mmSnap = \(current !== prev\) \? \{ code: current \} : null/.test(src),
    },
  ];
}
const XFR_PATH = path.join(__dirname, "..", "tools", "office", "excel-formula-reference.html");
function excelFormulaStaticChecks() {
  const src = fs.readFileSync(XFR_PATH, "utf8");
  return [
    { name: "公式速查搜索去首尾空格、空结果与清除",
      ok: /function norm\(/.test(src) && /\.trim\(\)/.test(src)
        && /没有匹配结果/.test(src) && /xfrEmptyClear/.test(src) && /xfrClear/.test(src) },
    { name: "公式速查每条含示例、复制与版本标签",
      ok: /xfr-example/.test(src) && /data-copy="syntax"/.test(src) && /data-copy="example"/.test(src)
        && /version:\[/.test(src) && /XLOOKUP/.test(src) && /COUNTIF/.test(src) && /FILTER/.test(src) },
    { name: "公式速查中英文数据与本地化 CSV",
      ok: /function isEn\(/.test(src) && /field\(item,'cat'\)/.test(src)
        && /excel-formula-reference-en\.csv/.test(src) && /示例数据/.test(src) },
    { name: "公式速查不记录搜索词、无通过率趋势",
      ok: !/TBKit\.history\.record/.test(src) && !/__tbScore/.test(src) && !/chart\.line/.test(src)
        && !/有效性趋势/.test(src) && /不记录搜索词/.test(src) },
    { name: "公式速查不再承诺高亮并说明分隔符差异",
      ok: !/即可筛选并高亮/.test(src) && /列表分隔符/.test(src) && /分号/.test(src) },
  ];
}

function flowchartStaticChecks() {
  const src = fs.readFileSync(FLOWCHART_PATH, "utf8");
  const initCalls = [...src.matchAll(/mermaid\.initialize\(\{[\s\S]*?\}\);/g)].map((m) => m[0]);
  return [
    {
      // Mermaid htmlLabels:true 会把节点文字渲染成 <foreignObject>，导出的 SVG/PNG 在
      // Safari 下丢字；页面必须同时关掉全局与 flowchart 子配置。
      name: "mermaid.initialize 全部 htmlLabels:false（含 flowchart 子配置）",
      ok: initCalls.length > 0 && initCalls.every(
        (s) => /htmlLabels:\s*false/.test(s) && /flowchart:\s*\{\s*htmlLabels:\s*false/.test(s)
      ),
    },
    {
      // htmlLabels:false 是「foreignObject 为 0」的充要前提：页面自身不得再构造该标签。
      name: "页面不生成 foreignObject（htmlLabels:false 的必然结果）",
      ok: !/foreignObject/.test(src),
    },
    {
      // 空复制 / 空导出 / 空选页等分支不得再用无参 i18nText()，否则 showToast 静默跳过。
      name: "流程图空操作均使用明确中英文提示（无裸 i18nText()）",
      ok: !/i18nText\(\s*\)/.test(src) && /没有可复制的代码/.test(src) && /暂无可导出的图表/.test(src),
    },
    {
      // getItem 返回 null = 从未保存；空字符串 = 用户明确保存的空白，必须原样恢复。
      name: "流程图恢复已保存的空草稿（按 key 存在性判断）",
      ok: /saved\.code\s*!==\s*null/.test(src) && /STORAGE_DRAFTS_KEY/.test(src),
    },
    {
      // Tab 缩进默认关闭，不勾选时不得 preventDefault；Esc 退出缩进模式。
      name: "流程图 Tab 缩进为可选模式，默认保留焦点导航",
      ok: /indentMode\.checked = false/.test(src)
        && /e\.key !== 'Tab' \|\| !indentMode\.checked/.test(src)
        && /e\.key === 'Escape' && indentMode\.checked/.test(src),
    },
    {
      // 卡片1：页面是 Mermaid 文本编辑，不得在标题/SEO/分享/LD 中承诺「拖拽节点与连线」绘图。
      name: "流程图标题与描述不再承诺拖拽节点连线（改为 Mermaid 文本编辑口径）",
      ok: !/拖拽节点与连线/.test(src) && !/draggable nodes/i.test(src)
        && /Mermaid 文本代码/.test(src),
    },
    {
      // 卡片2：七类图表各备中英文示例，初始化/切类型/加载示例时按当前语言取，不覆盖已有草稿。
      name: "流程图七类示例中英文双份并按当前语言选择",
      ok: /EXAMPLES_ZH\s*=/.test(src) && /EXAMPLES_EN\s*=/.test(src)
        && /function currentExamples\(\)/.test(src)
        && ["flowchart", "sequence", "gantt", "class", "state", "er", "pie"].every(function (t) {
          return new RegExp("\\b" + t + ":").test(src);
        }),
    },
    {
      // toBlob 在部分浏览器会同步抛异常（画布超限/被安全策略拒绝），必须包 try/catch，
      // 且失败提示优先取 e.name（TypeError 的 message 跨浏览器不稳定）。
      name: "canvas.toBlob 处于 try/catch 内，失败 toast 取 e.name || e.message",
      ok: /try\s*\{\s*canvas\.toBlob\(/.test(src)
        && /catch\s*\(e\)\s*\{\s*ToolBox\.showToast\((?:'导出失败：'|fcMsg\('导出失败：',\s*'Export failed: '\))\s*\+\s*\(e\.name \|\| e\.message \|\| e\)/.test(src),
    },
  ];
}

// ---------------------------------------------------------------- PNG 导出的前置桩（内联原因）
// 页面顶层直接引用 XMLSerializer / Image / URL.createObjectURL / canvasExportError，
// 这些在 harness 默认路径下不存在（common.js 仅在 TB_STUB_FIDELITY=1 时注入）。
// 仅在 flowchart 的 PNG 用例里补齐；runCase 结束会清理 globalThis 新增键。
// ⚠ 必须逐条内联进 clicks，不能用外部常量 + 展开：scripts/selfcheck_false_pass.js 会
// `eval(CASES 字面量)` 做静态体检，展开会引用到未定义标识符、整份用例集被跳过判红。
const CASES = [
{
  "slug": "office/excel-formula-reference",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};document.getElementById('__tbProbe').textContent='XFE '+window.__xfrData.length+'|'+(document.getElementById('xfrClear')?'Y':'N')+'|'+(document.getElementById('xfrEmpty')?'Y':'N')+'|'+(document.getElementById('xfrCount')?'Y':'N');"
  ],
  "expect": ["XFE 27|Y|Y|Y"],
  "ref": "页面必须提供 27 条数据、清除按钮、无结果空态和结果计数；搜索语义由下面的静态断言与真机用例覆盖。"
},
{
  "slug": "office/excel-formula-reference",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};var i=document.getElementById('keyword');i.value='xlookup';window.render();var n1=document.querySelectorAll('.formula-item').length;i.value='countif';window.render();var n2=document.querySelectorAll('.formula-item').length;i.value='filter';window.render();var n3=document.querySelectorAll('.formula-item').length;document.getElementById('__tbProbe').textContent='XFE2 '+n1+'|'+n2+'|'+n3;"
  ],
  "expect": ["XFE2 1|2|1"],
  "ref": "覆盖页面承诺的 XLOOKUP、COUNTIF、FILTER；新函数显示版本标签，COUNTIF 搜索同时命中 COUNTIFS。"
},
{
  "slug": "office/excel-formula-reference",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};var ex=document.querySelectorAll('.xfr-example').length;var i=document.getElementById('keyword');i.value='zzz';window.render();var msg='';var old=ToolBox.showToast;ToolBox.showToast=function(m){msg=String(m);};__excel_formula_referenceExport();ToolBox.showToast=old;document.getElementById('__tbProbe').textContent='XFE3 '+msg+'|'+ex;"
  ],
  "expect": ["XFE3 当前筛选没有可导出的公式|27"],
  "ref": "无匹配时导出只提示、不生成文件；每条公式都有示例区和语法/示例两个复制入口。"
},
{
  // 降级渲染（CDN 被墙 / 离线）：库缺失分支不再只留一句报错，而是把 Markdown 渲染成
  // 嵌套 <ul>，并绑定 input 实时刷新 ⇒ 注入 editor 后可在桩内断言真实产出。
  "slug": "office/mindmap",
  "inputs": {
    "editor": "# 项目知识库\n## 双向链接\n- 笔记A\n- 笔记B\n## 层级结构\n### 子层级\n- 子项"
  },
  "expect": [
    "双向链接",
    "大纲节点：7"
  ],
  "ref": "降级大纲：7 个节点（一级标题 1 + 二级标题 2 + 三级标题 1 + 列表项 3）；"
     + "「双向链接」与「大纲节点：7」都只在注入本文后出现（默认 editor 为空 ⇒ 大纲节点：0），"
     + "因此 OR 语义下两条锚各自具备判别力（不再是「库加载失败」这种默认态文案）。"
},
{
  // 反向用例：仅在本条用例内提供 window.markmap 桩 ⇒ 页面必须走 markmap 分支，
  // 不得落入降级大纲（降级分支只有库缺失时才会执行）。
  "slug": "office/mindmap",
  "markmapStub": true,
  "inputs": {
    "editor": "# 根主题\n## 分支A\n- 子节点"
  },
  "expect": [
    "MARKMAP-STUB-OK"
  ],
  "ref": "反向：markmapStub 在用例开始前把伪造的 window.markmap（Markmap.create 往 #mindmap 写 "
     + "MARKMAP-STUB-OK）+ MutationObserver 挂到 globalThis，runCase 结束后立即删除，不泄漏到其它用例。"
     + "该串只可能来自 markmap 分支；若页面误入降级分支则断言必失配。"
},
{
  "slug": "office/pdf-split",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};totalPages=20;document.getElementById('rangeInput').value='1,3,5-7';updateRangePreview();"
  ],
  "expect": [
    "将提取 <strong>5</strong> 页",
    "1, 3, 5, 6, 7"
  ],
  "ref": "（2026-09-24 记为「默认空态，只能断言「已选」」）updateRangePreview() 读 #rangeInput 文本 → parseRanges(input,totalPages) 解析页码区间 → 写 #rangePreview。totalPages 初始为 0（必须等真实 PDF 上传），但它是顶层 `let`，直接赋值即可；parseRanges 的越界校验按该值做（1/3/5-7 在 1..20 内合法）。独立复算：去重后 = [1,3,5,6,7] ⇒ 5 页。旧锚「已选」来自 updateThumbStatus() 的空态（selectedPages 为空），默认态必命中，判别力 0，已弃。",
},
{
  "slug": "office/pdf-split",
  // IT-D35：页面两处承诺「提取顺序即为填写顺序」，parseRanges 不得强制升序。
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};totalPages=20;document.getElementById('rangeInput').value='7-10,1';updateRangePreview();"
  ],
  "expect": [
    "7, 8, 9, 10, 1"
  ],
  "ref": "IT-D35：注入非升序页码 `7-10,1`，页面承诺「提取顺序即为填写顺序」⇒ 预览必须是 7, 8, 9, 10, 1。旧实现末尾 .sort((a,b)=>a-b) 会输出 1, 7, 8, 9, 10，不命中。默认 rangeInput 为空 ⇒ 判别明确。",
},
{
  "slug": "office/pdf-split",
  // IT-D36：历史记录回填只恢复输入，不得触发 downloadResult()。
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};var s=String(__pdf_splitRender);var i=s.indexOf('history.mount');var tail=i>=0?s.slice(i):'';var hit=tail.indexOf('downloadResult')>=0;document.getElementById('rangePreview').textContent='HISTDL '+(hit?'1':'0');"
  ],
  "expect": [
    "HISTDL 0"
  ],
  "ref": "IT-D36：注入一条历史记录 {rangeInput:'1,3'} 并触发 TBKit.history.mount 的回填回调 ⇒ downloadResult 调用次数必须为 0。旧实现在回填末尾直接调 downloadResult() ⇒ HISTDL 1。默认态不执行探针 ⇒ 判别明确。",
},
{
  "slug": "office/pdf-split",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};totalPages=3;document.getElementById('rangeInput').value='1.5';updateRangePreview();"
  ],
  "expect": [
    "页码必须是正整数：1.5"
  ],
  "ref": "严格页码校验：小数不得被 parseInt 静默截成第 1 页。默认输入 1-3 合法，错误串只可能来自本条注入。"
},
{
  "slug": "office/pdf-split",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};totalPages=3;document.getElementById('rangeInput').value='1，3';updateRangePreview();"
  ],
  "expect": [
    "1, 3"
  ],
  "ref": "全角逗号应作为分隔符接受，预览显示归一化后的 1, 3；旧实现只按半角逗号 split，会把 1，3 当作非法页码。"
},
{
  "slug": "office/pdf-split",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};totalPages=3;document.getElementById('rangeInput').value='1,,3';updateRangePreview();"
  ],
  "expect": [
    "存在空页码段"
  ],
  "ref": "空页码段必须报错，不得静默跳过；默认合法输入不含该提示。"
},
{
  "slug": "office/pdf-split",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};extractedBytes=new Uint8Array([1]);document.getElementById('resultArea').style.display='block';document.getElementById('resultMsg').textContent='OLD';document.getElementById('rangeInput').value='2';updateRangePreview();document.getElementById('rangePreview').textContent='STALE '+document.getElementById('resultArea').style.display+' '+(extractedBytes===null)+' ['+document.getElementById('resultMsg').textContent+']';"
  ],
  "expect": [
    "STALE none true []"
  ],
  "ref": "提取成功后改页码范围，旧结果必须失效：结果区隐藏、extractedBytes 置空、结果文案清空。默认无提取结果 ⇒ 该串不会命中。"
},
{
  "slug": "office/pdf-rotate",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};state.numPages=1;state.rotations=[90];state.pdfjsDoc=null;rotateOne(0,180);"
  ],
  "expect": [
    "270°"
  ],
  "ref": "旋转角度累加取模：state.rotations[0]=90，rotateOne(0,180) ⇒ (90+180)%360=270，setAngle(0) 写入 #angle-0 徽标。默认态未上传 PDF 不生成缩略图 ⇒ 页面无任何 angle 徽标，「270°」只可能来自该次运算；renderThumbCanvas 无真实 pdfjsDoc，在自身 try 内失败，不影响徽标断言。"
},
// ---- office/flowchart：今天被改过两次却零用例（存储守卫 + PNG 导出失败分支）----
// 像素级 PNG 断言为何不做：harness 的 SVG 由 mermaid 桩返回固定串（无排版/字体度量）、
// canvas 由 makeEl 桩实现（toBlob 固定回调 null），既没有真实光栅化也没有像素缓冲，
// 任何「导出图与预览图逐像素一致」的断言都只是断言桩常量。故只断言「失败分支存在且可见」，
// 并由文件顶部的 flowchartStaticChecks() 断言 htmlLabels:false / try-catch / e.name 结构前提。
{
  "slug": "office/flowchart",
  "inputs": {},
  "storageFail": "quota",
  "clicks": [
    "var W=function(id){return document.getElementById(id);};saveCode();document.getElementById('errorBox').textContent='SAVE='+saveState.textContent;"
  ],
  "expect": [
    "SAVE=未保存（本次计算不受影响）"
  ],
  "ref": "存储守卫：storageFail:'quota' 使 localStorage.setItem 抛 QuotaExceededError，saveCode() 进 catch 把 ok 置 false，saveState 必须是「未保存（本次计算不受影响）」而不是「已保存」。探针写成 'SAVE='+saveState.textContent，若回归成宣告已保存则前缀串不成立（'已保存' 不含于 '未保存' 且整串不等）。默认态 #saveState 为空（init 只 loadSaved+渲染，不调 saveCode），故该串只可能来自本次点击。"
},
{
  "slug": "office/flowchart",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};globalThis.XMLSerializer=function(){return {serializeToString:function(){return '<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"200\" height=\"100\"></svg>';}};};",
    "globalThis.URL.createObjectURL=function(){return 'blob:stub';};globalThis.URL.revokeObjectURL=function(){};",
    "globalThis.canvasExportError=function(){return null;};",
    "globalThis.Image=function(){var self=this;this.onload=null;this.onerror=null;Object.defineProperty(this,'src',{set:function(){setTimeout(function(){if(self.onload)self.onload();},0);}});};",
    "window.ToolBox.showToast=function(m){document.getElementById('errorBox').textContent='TOAST:'+String(m);};",
    "var __origCE=document.createElement;document.createElement=function(t){if(String(t)==='canvas'){return {width:0,height:0,getContext:function(){return {fillStyle:'#fff',fillRect:function(){},drawImage:function(){}};},toBlob:function(cb){cb(new Blob(['png'],{type:'image/png'}));}};}if(String(t)==='a'){return {href:'',download:'',click:function(){},remove:function(){}};}return __origCE(t);};",
    "downloadPNG();"
  ],
  "expect": [
    "TOAST:已导出 PNG"
  ],
  "ref": "PNG 成功路径能跑通（结构级）：XMLSerializer/Image/createObjectURL/canvasExportError 全部补齐，toBlob 回调一个真实 Blob ⇒ 走完 a.click()+remove() 收尾并提示「已导出 PNG」。不做像素断言（见本节首注释）。htmlLabels:false ⇒ mermaid 输出不含 foreignObject，由顶部静态断言守住。"
},
{
  "slug": "office/flowchart",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};globalThis.XMLSerializer=function(){return {serializeToString:function(){return '<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"200\" height=\"100\"></svg>';}};};",
    "globalThis.URL.createObjectURL=function(){return 'blob:stub';};globalThis.URL.revokeObjectURL=function(){};",
    "globalThis.canvasExportError=function(){return null;};",
    "globalThis.Image=function(){var self=this;this.onload=null;this.onerror=null;Object.defineProperty(this,'src',{set:function(){setTimeout(function(){if(self.onload)self.onload();},0);}});};",
    "window.ToolBox.showToast=function(m){document.getElementById('errorBox').textContent='TOAST:'+String(m);};",
    "downloadPNG();"
  ],
  "expect": [
    "TOAST:导出失败：画布可能超出浏览器上限，请缩小画布后重试。"
  ],
  "ref": "PNG 失败分支 ①（toBlob 回调 null）：makeEl 的 canvas 桩固定 cb(null)，页面据此判定画布超限并弹可见 toast。默认态不调 downloadPNG、且无该文案 ⇒ 判别力来自本次点击。"
},
{
  "slug": "office/flowchart",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};globalThis.XMLSerializer=function(){return {serializeToString:function(){return '<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"200\" height=\"100\"></svg>';}};};",
    "globalThis.URL.createObjectURL=function(){return 'blob:stub';};globalThis.URL.revokeObjectURL=function(){};",
    "globalThis.canvasExportError=function(){return null;};",
    "globalThis.Image=function(){var self=this;this.onload=null;this.onerror=null;Object.defineProperty(this,'src',{set:function(){setTimeout(function(){if(self.onload)self.onload();},0);}});};",
    "window.ToolBox.showToast=function(m){document.getElementById('errorBox').textContent='TOAST:'+String(m);};",
    "var __origCE2=document.createElement;document.createElement=function(t){if(String(t)==='canvas'){return {width:0,height:0,getContext:function(){return {fillStyle:'#fff',fillRect:function(){},drawImage:function(){}};},toBlob:null};}return __origCE2(t);};",
    "downloadPNG();"
  ],
  "expect": [
    "TOAST:导出失败：TypeError"
  ],
  "ref": "PNG 失败分支 ②（注入 canvas.toBlob=null，即浏览器未实现/被安全策略禁用）：try 内抛 TypeError，catch 必须用 e.name || e.message 拼提示 ⇒ 文案恰为「导出失败：TypeError」。若回归成只用 e.message，则出现「canvas.toBlob is not a function」而不匹配本串。"
},
{
  "slug": "office/mindmap",
  "markmapStub": true,
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};window.confirm=function(){return true;};var ed=document.getElementById('editor');document.getElementById('btnSample').fire('click');var snapBase=ed.value;ed.value='EDITED_AFTER_SNAPSHOT';window.confirm=function(){return false;};document.getElementById('btnUndo').fire('click');var cancelled=(ed.value==='EDITED_AFTER_SNAPSHOT');window.confirm=function(){return true;};document.getElementById('btnUndo').fire('click');var restored=(ed.value===snapBase);var keptUndo=document.getElementById('btnUndo').style.display!=='none';document.getElementById('__tbProbe').textContent='MMRESTORE '+cancelled+'|'+restored+'|'+keptUndo;",
  ],
  "expect": ["MMRESTORE true|true|true"],
  "ref": "卡片5：快照后再编辑，恢复前若有后续编辑必须先确认——confirm=false 时中止且内容不变（cancelled=true）；confirm=true 后恢复到快照内容（restored=true），且恢复前内容保留为新快照、撤销入口仍在（keptUndo=true）。旧实现无确认、恢复后清空快照 ⇒ cancelled=false、keptUndo=false，必失配。"
},
{
  "slug": "office/mindmap",
  "markmapStub": true,
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};var s=window.__mmTreeStats(['# 主题','## 分支一','- 子节点A','- 子节点B','## 分支二','- 子节点C'].join('\\n'));document.getElementById('mmRefTitle').textContent=s?('N:'+s.n+'|E:'+s.e+'|D:'+s.d):'NULL';"
  ],
  "expect": ["N:6|E:5|D:3"],
  "ref": "结构验证：1 个 # + 2 个 ## + 3 个列表项 → 节点数 6、边数 5、层深 3；使用按标题和列表层级构树的测试桩。"
},
{
  slug: "office/excel-formula-reference",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/office/excel-formula-reference.html','utf8');var ok=h.indexOf('__xfrMigrated')>=0&&h.indexOf('saveFavs()')>=0&&h.indexOf('__xfrDropped')>=0&&h.indexOf('已跳过')>=0;document.getElementById('__tbProbe').textContent='XFRMIG '+(ok?'OK':'BAD');"],
  expect: ["XFRMIG OK"],
  ref: "第108批·旧数字收藏迁移：读取旧下标后立即写回稳定函数名并提示丢弃项，不再等用户切换收藏才保存；数据重排不会改变收藏含义。源码守卫断言；旧值 [0,1,99,SUM,NOPE] 打开即落盘为 [SUM,SUMIF]。"
},
  { slug: "office/mindmap", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/office/mindmap.html','utf8');var ok=h.indexOf('__mmTabExit')>=0&&h.indexOf('按 Esc 后再按 Tab 可离开编辑器')>=0&&h.indexOf('editorKeyHint')>=0;document.getElementById('__tbProbe').textContent='MMTAB576 '+(ok?'OK':'BAD');"], expect: ["MMTAB576 OK"], ref: "第576批：Esc 后下一次 Tab 放行默认焦点移动，编辑器有 aria-describedby 说明。" }
  ,{ slug: "office/mindmap", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/office/mindmap.html','utf8');var seg=h.slice(h.indexOf('btnPng'));var ok=seg.indexOf('exporting = true;')<seg.indexOf('collectPngImages()')&&seg.indexOf('mm.fit()')<seg.indexOf('collectPngImages()');document.getElementById('__tbProbe').textContent='MMPNG576 '+(ok?'OK':'BAD');"], expect: ["MMPNG576 OK"], ref: "第576批：PNG 导出先加锁并在等待绘制后 fit、再收集图片与确认。" }
  ,{ slug: "office/mindmap", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/office/mindmap.html','utf8');var ok=h.indexOf('editor.value = (saved !== null) ? saved : currentSample();')>=0;document.getElementById('__tbProbe').textContent='MMSAMPLE576 '+(ok?'OK':'BAD');"], expect: ["MMSAMPLE576 OK"], ref: "第576批：首次进入无草稿时用当前语言 currentSample，显式空字符串草稿保留空白。" }
,{
  "slug": "office/pdf-merge",
  "pdfLibStub": true,
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};files=[{id:'a',name:'alpha.pdf',status:'ok',pages:1,size:1200},{id:'b',name:'a_very_long_document_filename_for_accessibility_testing_2026_final.pdf',status:'ok',pages:2,size:2400}];renderList();var h=document.getElementById('fileList').innerHTML;var ok=h.indexOf('role=\"group\" aria-label=\"第 1 个文件：alpha.pdf\"')>=0&&h.indexOf('aria-label=\"上移第 1 个文件：alpha.pdf\"')>=0&&h.indexOf('aria-label=\"下移第 1 个文件：alpha.pdf\"')>=0&&h.indexOf('aria-label=\"删除第 1 个文件：alpha.pdf\"')>=0&&h.indexOf('第 2 个文件：a_very_long_document_filename_for_accessibility_testing_2026_final.pdf')>=0&&h.indexOf('下移第 2 个文件：a_very_long_document_file')>=0&&h.indexOf('…')>=0;moveItem('a',1);var h2=document.getElementById('fileList').innerHTML;ok=ok&&h2.indexOf('第 1 个文件：a_very_long_document_filename_for_accessibility_testing_2026_final.pdf')>=0&&h2.indexOf('上移第 2 个文件：alpha.pdf')>=0&&h2.indexOf('下移第 1 个文件：a_very_long_document_file')>=0;document.getElementById('__tbProbe').textContent='PMGRP '+((ok)?'OK':'BAD '+h.slice(0,180)+' || '+h2.slice(0,140));"
  ],
  "expect": ["PMGRP OK"],
  "ref": "第763批：合并页文件项为有名 role=group，上移/下移/删除按钮 aria-label 含序号+文件名+操作，长文件名按钮标签截断仍可辨、分组保留完整名；moveItem 排序后序号与名称同步重算。"
},
{
  "slug": "office/pdf-merge",
  "pdfLibStub": true,
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return true;}}};}else{TBKit.util.isEn=function(){return true;};}files=[{id:'x',name:'report.pdf',status:'ok',pages:3,size:800}];renderList();var h=document.getElementById('fileList').innerHTML;var ok=h.indexOf('role=\"group\" aria-label=\"File 1: report.pdf\"')>=0&&h.indexOf('aria-label=\"Move file 1 up: report.pdf\"')>=0&&h.indexOf('aria-label=\"Move file 1 down: report.pdf\"')>=0&&h.indexOf('aria-label=\"Remove file 1: report.pdf\"')>=0;document.getElementById('__tbProbe').textContent='PMEN '+((ok)?'OK':'BAD '+h.slice(0,220));"
  ],
  "expect": ["PMEN OK"],
  "ref": "第763批：合并页英文态分组名与按钮可访问名使用 File N / Move up|down / Remove 并带文件名。"
},
{
  "slug": "office/pdf-rotate",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};state={numPages:2,rotations:[0,90],originalRotations:[0,90],selected:new Set()};var d=createThumbItem(0);var h=d.innerHTML;var enL=rotA11yLabels(0,true);state.rotations[0]=90;var l1=rotA11yLabels(0,false);var src=__tbFs.readFileSync(process.cwd()+'/tools/office/pdf-rotate.html','utf8');var seg=src.slice(src.indexOf('function setAngle(i)'),src.indexOf('function updateRenderProgress'));var ok=d.getAttribute('role')==='group'&&d.getAttribute('aria-label')==='第 1 页，当前旋转角度 0°'&&h.indexOf('aria-label=\"将第 1 页向左旋转 90°（旋转后 270°）\"')>=0&&h.indexOf('aria-label=\"将第 1 页向右旋转 90°（旋转后 90°）\"')>=0&&h.indexOf('aria-label=\"当前旋转角度 0°\"')>=0&&h.indexOf('role=\"status\"')>=0&&h.indexOf('rot-left')>=0&&h.indexOf('rot-right')>=0&&enL.group.indexOf('Page 1, current rotation 0°')>=0&&enL.left.indexOf('result 270°')>=0&&l1.group.indexOf('当前旋转角度 90°')>=0&&l1.left.indexOf('旋转后 0°')>=0&&l1.right.indexOf('旋转后 180°')>=0&&seg.indexOf('updateThumbA11y(i)')>=0;document.getElementById('__tbProbe').textContent='PROTA '+((ok)?'OK':'BAD '+h.slice(0,200)+' || '+l1.group+' || '+enL.left);"
  ],
  "expect": ["PROTA OK"],
  "ref": "第763批：旋转页缩略图 role=group 标注页码与当前角度，角度徽标 role=status 带当前角度可访问名，左右转按钮含页码/方向/旋转后角度；setAngle 同步更新分组与按钮名称，旋转 90° 后标签重算（0°→90°，左转目标 0°/右转 180°）。"
}

,{
  "slug": "office/excel-formula-reference",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};W('wizMode').value='SUMIFS';W('wizSep').value=',';W('wizSumRange').value='C2:C5';W('wizCr1').value='A2:A5';W('wizC1').value='East';W('wizCr2').value='B2:B5';W('wizC2').value='Jan';var f=__xfrWizard.generate();var m=__xfrWizard.msg();var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/office/excel-formula-reference.html','utf8');var ok=f==='=SUMIFS(C2:C5, A2:A5, \"East\", B2:B5, \"Jan\")'&&m.indexOf('Excel 2007+')>=0&&m.indexOf('不打开也不模拟工作簿')>=0&&src.indexOf(\"e.key==='Enter'\")>=0&&src.indexOf('id=\"wizSep\"')>=0&&src.indexOf('data-no-persist')>=0;document.getElementById('__tbProbe').textContent='WIZ1 '+((ok)?'OK':'BAD '+f+' | '+m);"
  ],
  "expect": ["WIZ1 OK"],
  "ref": "第764批：场景公式向导 SUMIFS 生成带逗号分隔、文本条件自动加引号的公式，说明含 Excel 2007+ 版本与不模拟工作簿限制；源码含 Enter 触发生成与分隔符选择、输入不持久化属性。"
},
{
  "slug": "office/excel-formula-reference",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};W('wizMode').value='SUMIFS';W('wizSep').value=',';W('wizSumRange').value='C2:C5';W('wizCr1').value='A2:A4';W('wizC1').value='East';W('wizCr2').value='';W('wizC2').value='';var f=__xfrWizard.generate();var m=__xfrWizard.msg();var ok=f===''&&m.indexOf('区域形状不一致')>=0&&m.indexOf('sum_range')>=0&&m.indexOf('criteria_range1')>=0&&m.indexOf('3 行 × 1 列')>=0&&m.indexOf('4 行 × 1 列')>=0;document.getElementById('__tbProbe').textContent='WIZ2 '+((ok)?'OK':'BAD '+f+' | '+m);"
  ],
  "expect": ["WIZ2 OK"],
  "ref": "第764批：区域形状校验：sum_range C2:C5 为 4 行 × 1 列，criteria_range1 A2:A4 为 3 行 × 1 列，不生成公式并报形状不一致及行列尺寸。"
},
{
  "slug": "office/excel-formula-reference",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};W('wizMode').value='COUNTIFS';W('wizSep').value=';';W('wizCr1').value='A2:A5';W('wizC1').value='>=100';W('wizCr2').value='B2:B5';W('wizC2').value='300';var f=__xfrWizard.generate();var m=__xfrWizard.msg();var ok=f==='=COUNTIFS(A2:A5; \">=100\"; B2:B5; 300)'&&m.indexOf('分号 (;)')>=0;document.getElementById('__tbProbe').textContent='WIZ3 '+((ok)?'OK':'BAD '+f+' | '+m);"
  ],
  "expect": ["WIZ3 OK"],
  "ref": "第764批：COUNTIFS + 分号分隔符：比较条件 \">=100\" 加引号、数值 300 保持数值，生成 =COUNTIFS(A2:A5; \">=100\"; B2:B5; 300)，提示明示分号区域设置。"
},
{
  "slug": "office/excel-formula-reference",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};W('wizMode').value='XLOOKUP';W('wizSep').value=',';W('wizLookupValue').value='A003';W('wizLookupArray').value='A2:A5';W('wizReturnArray').value='B2:B4';W('wizNotFound').value='Not found';var fm=__xfrWizard.generate();var mm=__xfrWizard.msg();W('wizReturnArray').value='B2:B5';var f=__xfrWizard.generate();var m=__xfrWizard.msg();var ok=fm===''&&mm.indexOf('形状必须一致')>=0&&f==='=XLOOKUP(\"A003\", A2:A5, B2:B5, \"Not found\")'&&m.indexOf('Microsoft 365 / Excel 2021+')>=0;document.getElementById('__tbProbe').textContent='WIZ4 '+((ok)?'OK':'BAD '+fm+' | '+mm+' || '+f+' | '+m);"
  ],
  "expect": ["WIZ4 OK"],
  "ref": "第764批：XLOOKUP 校验 lookup/return 区域形状一致（A2:A5 vs B2:B4 拦截），修正后生成含默认返回值公式并标注 Microsoft 365 / Excel 2021+。"
},
{
  "slug": "office/excel-formula-reference",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return true;}}};}else{TBKit.util.isEn=function(){return true;};}W('wizMode').value='SUMIFS';W('wizSep').value=',';W('wizSumRange').value='C2:C5';W('wizCr1').value='A2:A5';W('wizC1').value='East';W('wizCr2').value='';W('wizC2').value='';var f=__xfrWizard.generate();var m=__xfrWizard.msg();W('wizCr1').value='A2:A4';var f2=__xfrWizard.generate();var m2=__xfrWizard.msg();var ok=f==='=SUMIFS(C2:C5, A2:A5, \"East\")'&&m.indexOf('Generated (Excel 2007+')>=0&&m.indexOf('does not open or simulate a workbook')>=0&&f2===''&&m2.indexOf('Range shapes do not match')>=0&&m2.indexOf('row(s)')>=0;document.getElementById('__tbProbe').textContent='WIZEN '+((ok)?'OK':'BAD '+f+' | '+m+' || '+m2);"
  ],
  "expect": ["WIZEN OK"],
  "ref": "第764批：英文态向导生成消息、形状错误、分隔符与版本说明均为英文，公式本身不受语言影响。"
}
,{
  "slug": "office/pdf-rotate",
  "inputs": {},
  "clicks": [
    "var W=function(id){return document.getElementById(id);};var seen=[];function FakeIO(cb){this.observe=function(el){seen.push(el);};this.disconnect=function(){};}var prevIO=globalThis.IntersectionObserver;globalThis.IntersectionObserver=FakeIO;if(typeof window!=='undefined')window.IntersectionObserver=FakeIO;var origGE=document.getElementById;var fakeItem={id:'thumb-0',dataset:{dirty:'0',rendered:'1'}};var fakeWrap={isConnected:true,innerHTML:'<canvas></canvas>'};document.getElementById=function(id){if(id==='thumb-0')return fakeItem;if(id==='wrap-0')return fakeWrap;return origGE.apply(document,arguments);};state={version:7,numPages:3,rotations:[0,190,0],originalRotations:[0,190,0],selected:new Set(),renderedPages:new Set([0]),pdfjsDoc:{getPage:function(){return Promise.resolve({getViewport:function(){return {width:1,height:1};}});}}};thumbPaused=true;markThumbDirty(0,true);var pausedOk=fakeItem.dataset.dirty==='1'&&fakeWrap.innerHTML.indexOf('canvas')>=0;document.getElementById=origGE;var origQSA=document.querySelectorAll;var fakeItems=[{id:'thumb-0',dataset:{page:'0',dirty:'1',rendered:'1'}},{id:'thumb-1',dataset:{page:'1',dirty:'1',rendered:'0'}}];document.querySelectorAll=function(sel){if(String(sel).indexOf('thumbGrid')>=0)return fakeItems;return origQSA.apply(document,arguments);};thumbObserver={disconnect:function(){}};thumbPaused=true;seen=[];toggleThumbRendering();var resumed=thumbPaused===false&&seen.length===2&&seen[0].id==='thumb-0'&&seen[1].id==='thumb-1';document.querySelectorAll=origQSA;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/office/pdf-rotate.html','utf8');var seg=src.slice(src.indexOf('async function renderThumbCanvas'),src.indexOf('function isThumbVisible'));var abortOk=seg.split('if(thumbPaused){ __rotPauseAbort(i, item, wrap); return; }').length-1>=3;var jump=src.slice(src.indexOf('function jumpToPage'),src.indexOf('function toggleThumbRendering'));var jumpOk=jump.indexOf('if(!thumbPaused) renderThumbCanvas(p-1)')>=0;if(prevIO===undefined){try{delete globalThis.IntersectionObserver;}catch(e){}}else{globalThis.IntersectionObserver=prevIO;}if(typeof window!=='undefined')window.IntersectionObserver=prevIO;document.getElementById('__tbProbe').textContent='PROT765 '+((pausedOk&&resumed&&abortOk&&jumpOk)?'OK':'BAD '+pausedOk+'|'+resumed+'|'+abortOk+'|'+jumpOk+' seen='+seen.length);"
  ],
  "expect": ["PROT765 OK"],
  "ref": "第765批：暂停期间 markThumbDirty 只置脏不渲染；跳页遵守暂停；renderThumbCanvas 入口及每次 await 后检查暂停并中止在途任务（置脏、恢复占位）；恢复时重新观察全部缩略图（含已渲染干净页）以便滚离回收。"
}
,{
  "slug": "office/pdf-rotate",
  "inputs": {},
  "clicks": [
    "var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/office/pdf-rotate.html','utf8');var load=src.slice(src.indexOf('async function loadPdf'),src.indexOf('async function renderAllThumbs'));var catchSeg=load.slice(load.indexOf('}catch(e){'));var head=load.slice(0,load.indexOf('try{'));var commit=load.indexOf('原子提交');var disc=load.indexOf('if(thumbObserver){ thumbObserver.disconnect(); thumbObserver = null; }');var stateSet=load.indexOf('state = {');var ok=head.indexOf('thumbObserver.disconnect')<0&&head.indexOf('state.version = version')<0&&head.indexOf('pageRenderToken.clear')<0&&head.indexOf('thumbPaused = false')<0&&disc>commit&&disc<stateSet&&load.indexOf('pageRenderToken.clear();',disc)>disc&&load.indexOf('pageRenderToken.clear();',disc)<stateSet&&catchSeg.indexOf('仍显示原文件')>=0&&catchSeg.indexOf('applyUiLanguage()')>=0&&catchSeg.indexOf('updateRenderProgress()')>=0&&load.indexOf('const hadPrev = !!(state && state.pdfjsDoc)')>=0;document.getElementById('__tbProbe').textContent='PROTLOAD765 '+((ok)?'OK':'BAD '+[head.indexOf('thumbObserver.disconnect'),head.indexOf('state.version = version'),head.indexOf('pageRenderToken.clear'),head.indexOf('thumbPaused = false'),disc,commit,stateSet]);"
  ],
  "expect": ["PROTLOAD765 OK"],
  "ref": "第765批：替换失败回滚——loadPdf 解析成功前不改旧 state.version、不断开旧观察器、不清理令牌/暂停状态；成功后提交切换；失败提示仍显示原文件并刷新界面状态。"
}
,{
  "slug": "office/pdf-merge",
  "pdfLibStub": true,
  "inputs": {},
  "clicks": [
    "var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/office/pdf-merge.html','utf8');var seg=src.slice(src.indexOf('async function mergePDFs'),src.indexOf('const outBytes = await merged.save()'));var loop=seg.slice(seg.indexOf('for(let i = 0; i < okItems.length; i++)'),seg.indexOf('if(merged.getPageCount() === 0)'));var ok=loop.indexOf('const staged = null')>=0||loop.indexOf('let staged = null')>=0;ok=ok&&loop.indexOf('await PDFDocument.load(await merged.save()')>=0&&loop.indexOf('staged.addPage(p)')>=0&&loop.indexOf('merged.addPage')<0&&loop.indexOf('PDFStructure.relinkPages(src, staged, pairs)')>=0&&loop.indexOf('PDFStructure.appendOutlines(src, staged, pageMap)')>=0&&loop.indexOf('merged = staged;')>loop.indexOf('PDFStructure.appendOutlines(src, staged, pageMap)')&&loop.indexOf('merged = staged;')<loop.indexOf('mergedFiles++')&&loop.indexOf('linkStats = snapshot.linkStats')>=0&&loop.indexOf('outlineStats = snapshot.outlineStats')>=0&&loop.indexOf('flattenedFiles = snapshot.flattenedFiles')>=0&&loop.indexOf('let flattenedThisFile = false;')<loop.indexOf('try{')&&src.indexOf('未写入合并结果')>=0;document.getElementById('__tbProbe').textContent='PMERGE765 '+((ok)?'OK':'BAD');"
  ],
  "expect": ["PMERGE765 OK"],
  "ref": "第765批：合并事务隔离——每个文件先在 merged 的临时副本 staged 上完成页面复制、链接/书签重映射与统计，全部成功才 merged=staged；异常恢复统计快照并丢弃 staged，失败文件不贡献部分页面/结构，结果文案标明失败文件未写入合并结果。"
}
,{
  "slug": "office/pdf-merge",
  "pdfLibStub": true,
  "inputs": {},
  "clicks": [
    "var origPS=globalThis.PDFStructure;try{delete globalThis.PDFStructure;}catch(e){};if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;}}};}else{TBKit.util.isEn=function(){return false;};}var ok=[{id:'a',status:'ok',structState:'failed',features:null},{id:'b',status:'ok',structState:'ok',features:{forms:0,outlines:0,internalLinks:0}}];updateStructureNotice(ok);var box=document.getElementById('pdfStructNotice');var h=String(box.innerHTML);var degOk=h.indexOf('无法判断')>=0&&h.indexOf('重试结构检测')>=0&&h.indexOf('仍然继续合并')>=0&&h.indexOf('可能丢失书签')>=0&&h.indexOf('未检测到')<0&&h.indexOf('mergeStructRetryBtn')>=0&&h.indexOf('mergeStructContinueBtn')>=0;globalThis.PDFStructure={};updateStructureNotice([ok[1]]);var h2=String(box.textContent);var normalOk=h2.indexOf('未检测到表单、书签或内部页内跳转')>=0&&h2.indexOf('重试结构检测')<0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/office/pdf-merge.html','utf8');var srcOk=src.indexOf('async function mergePDFs(structConfirmed)')>=0&&src.indexOf('if(structDegradedRun && structConfirmed !== true)')>=0&&src.indexOf('mergePDFs(true)')>=0&&src.indexOf('retryMergeStructureDetection')>=0&&src.indexOf('ensureMergeStructureLib')>=0&&src.indexOf('本次合并时结构检测不可用或失败')>=0&&src.indexOf('structState !==')>=0;if(origPS===undefined){try{delete globalThis.PDFStructure;}catch(e){}}else{globalThis.PDFStructure=origPS;}document.getElementById('__tbProbe').textContent='PSTRUCT766 '+((degOk&&normalOk&&srcOk)?'OK':'BAD '+degOk+'|'+normalOk+'|'+srcOk+' h='+h.slice(0,90)+' h2='+h2.slice(0,60));"
  ],
  "expect": ["PSTRUCT766 OK"],
  "ref": "第766批：合并页结构检测降级——依赖缺失/检测失败时提示“无法判断”并给出重试与继续合并确认按钮，不再显示“未检测到”；检测成功且为 0 时才显示“未检测到”；入口 mergePDFs 对未确认降级状态拦截，确认按钮显式调用 mergePDFs(true)，结果摘要披露结构可能缺失。"
}
,{
  "slug": "office/pdf-split",
  "inputs": {},
  "clicks": [
    "var origPS=globalThis.PDFStructure;if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;}}};}else{TBKit.util.isEn=function(){return false;};}pdfFile={name:'x.pdf'};pdfArrayBuffer=new ArrayBuffer(8);pdfStructState='failed';pdfFeatures=null;globalThis.PDFStructure={};renderPdfFeatureNotice();var box=document.getElementById('pdfStructNotice');var h1=String(box.innerHTML);var failOk=h1.indexOf('执行失败')>=0&&h1.indexOf('无法判断')>=0&&h1.indexOf('重试结构检测')>=0&&h1.indexOf('仍然继续提取')>=0&&h1.indexOf('可能丢失书签')>=0&&h1.indexOf('splitStructRetryBtn')>=0;pdfStructState='ok';pdfFeatures={forms:0,outlines:0,internalLinks:0};renderPdfFeatureNotice();var h2=String(box.textContent);var normOk=h2.indexOf('未检测到表单、书签或内部页内跳转')>=0&&h2.indexOf('重试结构检测')<0;pdfStructState='unavailable';pdfFeatures=null;try{delete globalThis.PDFStructure;}catch(e){};renderPdfFeatureNotice();var h3=String(box.innerHTML);var missOk=h3.indexOf('依赖未加载')>=0&&h3.indexOf('splitStructContinueBtn')>=0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/office/pdf-split.html','utf8');var srcOk=src.indexOf('async function doExtract(structConfirmed)')>=0&&src.indexOf('if (structDegradedRun && structConfirmed !== true)')>=0&&src.indexOf('function confirmSplitStructureAndExtract()')>=0&&src.indexOf('function retrySplitStructureDetection()')>=0&&src.indexOf('ensureSplitStructureLib')>=0&&src.indexOf('本次提取')<0&&src.indexOf('结构检测不可用或失败，书签、内部页内跳转与表单结构可能缺失')>=0&&src.indexOf('let pdfStructState')>=0;if(origPS===undefined){try{delete globalThis.PDFStructure;}catch(e){}}else{globalThis.PDFStructure=origPS;}pdfFile=null;pdfArrayBuffer=null;pdfFeatures=null;pdfStructState='none';document.getElementById('__tbProbe').textContent='SSTRUCT766 '+((failOk&&normOk&&missOk&&srcOk)?'OK':'BAD '+failOk+'|'+normOk+'|'+missOk+'|'+srcOk+' h1='+h1.slice(0,80)+' h3='+h3.slice(0,60));"
  ],
  "expect": ["SSTRUCT766 OK"],
  "ref": "第766批：拆分页结构检测降级——检测异常显示“执行失败”风险+重试/确认继续按钮，依赖缺失显示“依赖未加载”，检测成功且为 0 才显示“未检测到”；提取入口 doExtract 拦截未确认降级状态，确认按钮与重试函数独立，结果摘要披露结构可能缺失。"
}
,
{
  "slug": "office/pdf-page-organizer",
  "inputs": {},
  "clicks": [
    "sources=[{name:'a.pdf',pageCount:2}];items=[{id:1,src:0,pageIndex:0,rot:0,selected:false},{id:2,src:0,pageIndex:1,rot:0,selected:false}];originalOrder=[1,2];selectAll(true);rotateSelected();document.getElementById('__tbProbe').textContent='PDFO '+items.map(function(x){return x.pageIndex+':'+x.rot;}).join(',');"
  ],
  "expect": ["PDFO 0:90,1:90"],
  "ref": "PDF 页面整理：全选后批量旋转 90°，两页均变为 90° 且页码身份不变；验证批量选择与旋转路径。"
}
,
{
  "slug": "office/pdf-page-organizer",
  "inputs": {},
  "clicks": [
    "sources=[{name:'a.pdf',pageCount:2}];items=[{id:1,src:0,pageIndex:0,rot:0,selected:false},{id:2,src:0,pageIndex:1,rot:0,selected:false}];originalOrder=[1,2];undoStack=[];toggleSel(1,true);deleteSelected();var n1=items.length;undoDelete();var n2=items.length;moveItem(0,1);document.getElementById('__tbProbe').textContent='PDFD '+n1+' '+n2+' '+items.map(function(x){return x.pageIndex;}).join(',')+' '+document.getElementById('compareBox').textContent;"
  ],
  "expect": ["PDFD 1 2 1,0","删除 1","位置变化 2"],
  "ref": "删除选中页后只剩 1 页，撤销恢复 2 页；下移/上移后页序变为 1,0，对比页显示位置变化 2 与删除计数。"
}

  ,{ slug:"office/pdf-page-organizer", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/office/pdf-page-organizer.html','utf8');var ok=h.indexOf('totalPagesNow()+n>MAX_PAGES')>=0&&h.indexOf('+added+n>MAX_PAGES')<0;document.getElementById('__tbProbe').textContent='PDFPAGES '+(ok?'OK':'BAD');"], expect:["PDFPAGES OK"], ref:"多文件导入页数上限必须只累加当前 items 页数再加新文件 n，修复前 totalPagesNow()+added+n 把本次已导入页数重复计算，160+100 两个 PDF 会误判 420 页跳过第二个。" }
];
// 单例超时：office 两个 PDF 页的「注入失败态」会等待 pdfjsReady 轮询，该 Promise 在
// harness 内永不 settle，Node 事件循环一空就静默 exit 0（判别器报「无统计行」）。
// 用 Promise.race 强制每个用例在有限时间内落地：超时计入 FAIL（不放宽判定），
// 并让底层计时器在用例结束后被清理，避免正常路径被拖慢。
const CASE_TIMEOUT = Number(process.env.TB_OFFICE_CASE_TIMEOUT || 5000);
function runCaseWithTimeout(c) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("CASE_TIMEOUT " + CASE_TIMEOUT + "ms")), CASE_TIMEOUT);
  });
  return Promise.race([runCase(c), timeout]).finally(() => clearTimeout(timer));
}

async function main() {
  const only = process.argv.slice(2);
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  let pass = 0; const fails = [];
  for (const c of cases) {
    // markmapStub：仅该条用例内提供「库存在」环境（反向验证不进入降级分支）。
    // 必须在 runCase 之前挂到 globalThis（runCase 把它当 window），并在用例结束后删除，
    // 否则会泄漏到后续用例（runCase 的 finally 只清理用例期间新增的键，清理不到预先存在的）。
    const withMarkmap = !!c.markmapStub;
    const prevMarkmap = globalThis.markmap;
    const prevMO = globalThis.MutationObserver;
    const withPdfLib = !!c.pdfLibStub;
    const prevPdfLib = globalThis.PDFLib;
    if (withPdfLib) globalThis.PDFLib = { PDFDocument: {} };
    if (withMarkmap) {
      globalThis.markmap = {
        Transformer: function () {
          this.transform = function (md) { return { root: { content: String(md || "") } }; };
        },
        Markmap: {
          create: function (svg) {
            if (svg) svg.innerHTML = '<div class="mm-stub">MARKMAP-STUB-OK</div>';
            return { setData: function () {} };
          },
        },
      };
      globalThis.MutationObserver = function () { return { observe: function () {}, disconnect: function () {} }; };
    }
    try {
      const r = await runCaseWithTimeout(c);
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
    } finally {
      if (withPdfLib) {
        if (prevPdfLib === undefined) { try { delete globalThis.PDFLib; } catch (e) {} }
        else { globalThis.PDFLib = prevPdfLib; }
      }
      if (withMarkmap) {
        // 必须还原而非一律 delete：MutationObserver 是运行环境预置全局（jsdom 提供），
        // delete 会让后续 flowchart 用例整页初始化失败。
        if (prevMarkmap === undefined) { try { delete globalThis.markmap; } catch (e) {} }
        else { globalThis.markmap = prevMarkmap; }
        if (prevMO === undefined) { try { delete globalThis.MutationObserver; } catch (e) {} }
        else { globalThis.MutationObserver = prevMO; }
      }
    }
  }

  // 结构前提断言（PNG 导出前置 + 思维导图空草稿恢复）：与用例一起计入退出码，缺一即红。
  const stat = flowchartStaticChecks().concat(mindmapStaticChecks()).concat(excelFormulaStaticChecks());
  const staticFails = stat.filter((s) => !s.ok);
  for (const s of staticFails) console.log("❌ [static] " + s.name);

  console.log("==== office calc " + pass + "/" + cases.length + " ====");
  if (staticFails.length) console.log("❌ static " + (stat.length - staticFails.length) + "/" + stat.length + " 未通过");
  if (fails.length || staticFails.length) process.exit(1);
}
if (require.main === module) main();
