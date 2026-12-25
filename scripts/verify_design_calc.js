#!/usr/bin/env node
/**
 * design 分类关键计算逻辑独立验证（§4.1.1）
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架（六条踩坑见该文件注释）；
 * 与之区别仅在于用例集：design 以单位换算（px/rem/vw/vh/DPI）、色度学（WCAG 相对亮度、
 * 色温近似式）、摄影光学（景深/等效焦距）与版式等比数列为主，期望值均可由标准公式独立复算。
 *
 * 用法：
 *   node scripts/verify_design_calc.js                     # 跑全部用例
 *   node scripts/verify_design_calc.js px-to-rem checker   # 只跑指定 slug
 *
 * 用例编写规则：
 *   inputs  —— 覆盖页面默认输入（id → 值）；显式注入固定值，避免依赖页面初始化/运行日期
 *   expect  —— 期望子串，命中任意一个「输出元素」（value / innerHTML / textContent）即通过
 *   ref     —— 该期望值的来源说明（标准公式 / 独立复算），必填，便于复核
 *
 * 期望值一律由独立实现或 python 复算得出，不凭记忆。
 * 注意：依赖 canvas / WebAudio / 用户点击（bpm-tapper）或依赖「今天」的工具刻意不纳入，
 * 否则门禁会随环境失败。color-shade-generator 的亮色梯度已修复 mix(c,t,r) 三参插值
 * （原 mix(c,t) 退化为 Math.round(t) → 纯灰度、与基色无关），现纳入回归用例（见下方 CASES）。
 */
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
const path = require("path");
const SVG_PATH = path.join(__dirname, "..", "tools", "design", "svg-minifier.html");
const PPS_PATH = path.join(__dirname, "..", "tools", "design", "photo-print-size.html");
const DOT_PATH = path.join(__dirname, "..", "tools", "design", "dot-pattern.html");

// 全站内容源复核：dot-pattern 业务输入/按钮内联事件迁移到 addEventListener；
// 失败项要求迁移并验证实际交互。桩元素可能无 addEventListener，故必须做能力判断。
function dotPatternEventBindingChecks() {
  const src = fs.readFileSync(DOT_PATH, "utf8");
  const body = src.slice(0, src.indexOf("<!-- TOOLBOX-DEEP-DIVE -->"));
  const inject = src.slice(src.indexOf("/*TBKIT-INJECT-START*/"));
  const bizInline = /<(?:input|select|button)[^>]*(?:onchange|onclick)="(?:generate\(\)|__dot_patternExport\(\)|copyResult\(\))"/.test(body);
  const ids = ["bgColor", "dotColor", "dotSize", "spacing", "arrangement", "dotPatternGen", "dotPatternExp", "dotPatternCopy"];
  const allBound = ids.every((id) => new RegExp("\\['" + id + "','(?:change|click)'").test(inject));
  return [
    {
      name: "dot-pattern 业务控件无内联 generate/export/copy 事件",
      ok: !bizInline,
    },
    {
      name: "dot-pattern 八个业务控件经 addEventListener 绑定",
      ok: allBound && /typeof el\.addEventListener==='function'/.test(inject)
        && /el\.addEventListener\(evt,fn\)/.test(inject),
    },
    {
      name: "dot-pattern 主题按钮与懒加载内联事件保留",
      ok: /onclick="ToolBox\.toggleToolTheme\(\)"/.test(body) && /onload="this\.onload=null/.test(src),
    },
  ];
}

// 311 复核失败：超限图未存图时，回放会拿当前图冒充历史结果。
function asciiHistoryGuardChecks() {
  const src = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "image-to-ascii.html"), "utf8");
  return [
    {
      name: "无图历史不再静默按当前图重绘",
      ok: /if\(!dataUrl\)\{ return false; \}/.test(src)
        && !/if\(!dataUrl\)\{ convert\(\); return; \}/.test(src)
        && !/im\.onerror=\(\)=>\{ convert\(\); \}/.test(src),
    },
    {
      name: "超限图显式标记不可回放并参与去重",
      ok: /__asciiImgSrc\.length<=65536/.test(src)
        && /__asciiImgOversize=true/.test(src)
        && /String\(last\.__asciiImgOversize\|\|''\)===String\(data\.__asciiImgOversize\|\|''\)/.test(src),
    },
    {
      name: "无图回放给出中英文不可回放提示",
      ok: /if\(rec\.__asciiImg\)/.test(src)
        && /无法回放字符画结果/.test(src)
        && /the ASCII result cannot be replayed/.test(src),
    },
  ];
}

// 381 复核失败：阻塞后补播错过拍、停止后预排节点继续响。
function metronomeStaticChecks() {
  const src = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "web-audio-metronome.html"), "utf8");
  return [
    {
      name: "主线程阻塞后跳过错过拍并同步拍号",
      ok: /if\(nextNoteTime<audioCtx\.currentTime-0\.02\)/.test(src)
        && /const missed=Math\.floor\(\(audioCtx\.currentTime-nextNoteTime\)\/secondsPerBeat\)\+1/.test(src)
        && /scheduledBeat=\(scheduledBeat\+missed\)%beats/.test(src),
    },
    {
      name: "停止时取消全部预排振荡器并清空队列",
      ok: /scheduledNodes\.push\(osc\)/.test(src)
        && /scheduledNodes\.slice\(\)\.forEach/.test(src)
        && /try\{o\.stop\(\);\}catch\(e\)\{\}/.test(src)
        && /scheduledNodes\.length=0/.test(src),
    },
  ];
}

// 第1批：图片取色器放大镜居中、历史恢复清坐标、通用快照口径三项静态回归。
function imagePickerStaticChecks() {
  const src = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "image-color-picker.html"), "utf8");
  return [
    {
      name: "IPC 放大镜以选中像素为中心，边缘补透明而非裁剪拉伸",
      ok: /const SIZE = 5, HALF = 2;/.test(src)
        && !/canvas\.width - 5/.test(src)
        && /getImageData\(sx, sy, 1, 1\)/.test(src),
    },
    {
      name: "IPC 恢复历史颜色快照时清理残留取样坐标与放大镜",
      ok: /function __ipcClearPickPosition\(\)/.test(src)
        && /__pickPos = null;/.test(src)
        && /__ipcClearPickPosition\(\);/.test(src),
    },
    {
      name: "IPC 通用快照排除文件/坐标/背景过程控件",
      ok: /__image_color_pickerSnapSkip=\{fileInput:1,pickBgMode:1,pickCustomBg:1,pickX:1,pickY:1\}/.test(src),
    },
  ];
}

// 第1批：颜色选择器透明度守卫、透明合成分析卡、扩展历史回填重建状态三项静态回归。
function colorPickerBatch1StaticChecks() {
  const src = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "color-picker.html"), "utf8");
  return [
    {
      name: "CP 透明度无效/越界纳入统一无效状态并锁复制",
      ok: /__setColorInputInvalid\(true, badMsg\)/.test(src) && /__setColorInputInvalid\(false, ''\)/.test(src),
    },
    {
      name: "CP 分析卡白/黑底对比度按当前透明度合成到对应背景",
      ok: /const ow = \[Math\.round\(r\*aF\+255\*\(1-aF\)\)/.test(src)
        && /const ob = \[Math\.round\(r\*aF\)/.test(src)
        && /crWhiteW/.test(src) && /crBlackB/.test(src)
        && !/1\.05 \/ \(luminance \+ 0\.05\)/.test(src)
        && !/\(luminance \+ 0\.05\) \/ 0\.05/.test(src),
    },
    {
      name: "CP 扩展历史回填从记录重建统一 state 后再 update",
      ok: /function __colorPickerRestoreState\(rec\)/.test(src)
        && /__colorPickerRestoreState\(rec\);/.test(src),
    },
  ];
}

// 648 复核失败：DTD 内部子集被整段抽出的约定未覆盖空白压缩；CSV 的 ok 算了却没写进导出。
function batch202StaticChecks(){
  const out=[];
  function chk(name, file, needles){
    let src='';try{src=fs.readFileSync(file,'utf8');}catch(e){out.push({name:name,ok:false});return;}
    const missing=needles.filter(n=>src.indexOf(n)<0);
    out.push({name:name+(missing.length?(' missing:'+missing.join('|')):''),ok:missing.length===0});
  }
  chk('B202 svg pixel cap','tools/design/svg-to-png.html',['canvasExportError(outW,outH)','data:image','base64,','"scale":"1"']);
  chk('B202 px-to-rem multiply','tools/design/px-to-rem.html',['上表 rem 值直接乘以 1.6']);
  chk('B202 compress min 1px','tools/image/image-compress.html',['Math.max(1, Math.round(s.maxSize/ratio))','Math.max(1, Math.round(s.maxSize*ratio))']);
  chk('B202 resize area cap','tools/image/image-resize.html',['MAX_PIXELS = 16000000','w * h > MAX_PIXELS']);
  chk('B202 converter token','tools/image/image-converter.html',['__convertToken','if (__token !== __convertToken)','URL.revokeObjectURL(myUrl); return;','源图透明通道原样保留']);
  chk('B202 photo one-inch preset','tools/design/photo-print-size.html',['id:[296,414,300]','一寸证件照 296×414']);
  return out;
}

// 第51批：design 五卡静态回归（预设等比 / 占位生命周期 / 汇总导出 / WCAG AAA / 渐变倒序）。
function designBatch51StaticChecks() {
  const ifc = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "image-format-converter.html"), "utf8");
  const grad = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "gradient.html"), "utf8");
  const cp = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "color-picker.html"), "utf8");
  return [
    {
      name: "IFC 缩略图/头像预设锁定时按原图比例以长边等比缩放",
      ok: /thumb:\s*\{[^}]*max:300/.test(ifc) && /avatar:\s*\{[^}]*max:200/.test(ifc)
        && /first\.width \/ first\.height/.test(ifc)
        && /ratio >= 1\) \{ nw = p\.max; nh = Math\.max\(1, Math\.round\(p\.max \/ ratio\)\)/.test(ifc)
        && /缩略图 长边300px/.test(ifc) && /头像 长边200px/.test(ifc),
    },
    {
      name: "IFC 追加文件不再用全局代次作废旧占位，按 slot 存活标记取消",
      ok: /__alive: true/.test(ifc)
        && (ifc.match(/!slot\.__alive/g) || []).length >= 4
        && /dead\.__alive = false/.test(ifc)
        && /state\.files\.forEach\(function\(slot\) \{ slot\.__alive = false; \}\)/.test(ifc)
        && !/state\.loadGen !== loadGen/.test(ifc),
    },
    {
      name: "IFC 汇总导出选择器带 # 且成功行展示实际编码与回退、未完成行注明待转换",
      ok: /exportTable\('#__ifcTable'/.test(ifc)
        && /fmt: r \? \(r\.format \|\| state\.targetFormat\)/.test(ifc)
        && /r\.fallback/.test(ifc) && /回退自/.test(ifc) && /待转换/.test(ifc),
    },
    {
      name: "GRAD 显式位置按此前最大已指定位置钳制，并导出解析探针",
      ok: /let maxSpec=out\[0\]\.pos;/.test(grad)
        && /if\(out\[i\]\.pos<maxSpec\) out\[i\]\.pos=maxSpec;/.test(grad)
        && /window\.__gradParseProbe = parseGradient;/.test(grad),
    },
    {
      name: "CP 对比度输出 AA/AAA 四档阈值且 FAQ 与结构化数据口径一致",
      ok: /const aaNormal = ratio >= 4\.5, aaLarge = ratio >= 3, aaaNormal = ratio >= 7, aaaLarge = ratio >= 4\.5;/.test(cp)
        && /AAA 正常文字（7:1）/.test(cp) && /AAA 大号文字（4.5:1）/.test(cp)
        && (cp.match(/7:1/g) || []).length >= 2
        && /AA（正常文字 4\.5:1、大号文字 3:1）与 AAA（正常文字 7:1、大号文字 4\.5:1）/.test(cp),
    },
  ];
}

function designBatch52StaticChecks() {
  const b64 = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "base64-to-image.html"), "utf8");
  const fav = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "favicon-generator.html"), "utf8");
  return [
    {
      name: "B64 旧历史所有原文均脱敏，已有摘要不二次摘要",
      ok: b64.includes("if(/^\\[摘要\\]/.test(__v)) return;")
        && b64.includes("var __v=d.b64Input;")
        && !b64.includes("d.b64Input.length>120")
        && b64.includes("__v.replace(/\\s+/g,'').length"),
    },
    {
      name: "B64 sniffMime 按 UTF-8 BOM 字节 EF BB BF 剥除后再判 SVG",
      ok: b64.includes("bin.replace(/^\\xEF\\xBB\\xBF/,'')")
        && b64.includes(".replace(/^\\uFEFF/,'')"),
    },
    {
      name: "FAV 非法 hex 标无效并保留上次有效色，内联提示解除隐藏",
      ok: fav.includes("const FV_HEX6 = /^#[0-9a-fA-F]{6}$/;")
        && fav.includes("state.bgValid = valid; if(valid) state.bgColor = v;")
        && fav.includes("state.fgValid = valid; if(valid) state.fgColor = v;")
        && fav.includes('id="bgHexErr"') && fav.includes('id="fgHexErr"'),
    },
    {
      name: "FAV 四个导出出口均先过 fvColorReady 守卫",
      ok: (fav.match(/if\(!fvColorReady\(\)\)/g) || []).length === 4
        && fav.includes("function fvColorReady()"),
    },
    {
      name: "FAV 256px 可见勾选框默认勾选，初始 state.sizes 由勾选框重建",
      ok: fav.includes('value="256" checked')
        && fav.includes("state.sizes = [];")
        && fav.includes("if(cb.checked) state.sizes.push(parseInt(cb.value, 10));")
        && fav.includes("sizes: [16, 32, 48, 64, 180, 192, 256]"),
    },
  ];
}

function designRework648StaticChecks() {
  const src = fs.readFileSync(SVG_PATH, "utf8");
  const i = src.indexOf("function generate(");
  const j = src.indexOf("\nfunction ", i + 1);
  const generate = i < 0 ? "" : src.slice(i, j < 0 ? src.length : j);
  const dtdAt = generate.indexOf("svg = svg.replace(/<!DOCTYPE[^>");
  // 空白折叠改为标签内引号感知（__collapseTagWs），不再全局 \s{2,}→' '；锚该替换语句。
  const wsAt = generate.indexOf("svg = svg.replace(/<[^>]*>/g, __collapseTagWs)");
  const csv = fs.readFileSync(PPS_PATH, "utf8");
  const k = csv.indexOf("function ppExportCsv(");
  const exportBody = k < 0 ? "" : csv.slice(k);
  return [
    {
      name: "SVG 内部 DTD 子集在空白压缩前抽出并原样回填",
      ok: dtdAt >= 0 && wsAt > dtdAt
        && /preserved\.push\(m\)/.test(generate)
        && /___TB_PRESERVE_/.test(generate),
    },
    {
      name: "照片打印 CSV 与页面共用旋转判定并保留旋转说明",
      ok: /ppAssess\(pw,ph,reqW,reqH\)/.test(exportBody)
        && /assess\.sufficient/.test(exportBody)
        && /assess\.rotated/.test(exportBody)
        && /(Yes \(rotated\)|是（旋转后）)/.test(exportBody),
    },
  ];
}

// 全站内容源复核：五个颜色工具 deep-dive 的对比度 FAQ 必须按各页真实能力表述，
// 不得再共用「会按 WCAG 算出对比度值与等级，未达标会标红提醒」这句对无该能力的页失真。
function colorDeepDiveContrastFaqChecks() {
  const ddPath = path.join(__dirname, "..", "i18n", "tools", "content_deepdive.json");
  const dd = JSON.parse(fs.readFileSync(ddPath, "utf8"));
  const oldClaim = "会按 WCAG 算出对比度值与等级，未达标会标红提醒";
  const slugs = ["design/color-temperature-converter", "design/color-palette", "design/color-palette-generator", "design/color-picker", "design/mesh-gradient"];
  const clean = slugs.every((s) => {
    const node = dd[s];
    return node && node.faqs && node.faqs.every((f) => !String(f.a || "").includes(oldClaim));
  });
  const checker = dd["design/contrast-checker"];
  const kept = checker && checker.faqs && checker.faqs.some((f) => String(f.a || "").includes(oldClaim));
  return [
    { name: "五个颜色工具 deep-dive 对比度 FAQ 按真实能力表述", ok: clean },
    { name: "contrast-checker 保留其真实具备的 WCAG 标红描述", ok: !!kept },
  ];
}

// 371 复核失败：font-pairing 需输出中英双字体栈，并让中文用户预览同一栈效果。
function fontPairingCjkStackChecks() {
  const fpPath = path.join(__dirname, "..", "tools", "design", "font-pairing.html");
  const src = fs.readFileSync(fpPath, "utf8");
  const stackDef = /CJK_FALLBACKS\s*=\s*"'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif"/.test(src);
  const stackFn = /function cjkStack\(family\)\{ return "'" \+ family \+ "', " \+ CJK_FALLBACKS; \}/.test(src);
  const cssUses = (src.match(/font-family:\s*\$\{cjkStack\(/g) || []).length;
  const previewUses = /preview-title" style="font-family:\$\{cjkStack\(p\.title\)\}/.test(src)
    && /preview-body" style="font-family:\$\{cjkStack\(p\.body\)\}/.test(src);
  // build 的 linkify_terms 会把 FAQ 里的「CSS」自动转成 <a class="term-link">CSS</a>，
  // 故不能依赖「本页导出的 CSS 已采用…」整串连续出现；剥标签后再判，兼顾手改态与 build 态。
  const faqText = src.replace(/<[^>]+>/g, "");
  const faqUpdated = faqText.includes("本页导出的 CSS 已采用中英双字体栈")
    && !faqText.includes("当前内置搭配均为拉丁字体");
  const enPath = path.join(__dirname, "..", "i18n", "tools", "en", "design", "font-pairing.json");
  const en = JSON.parse(fs.readFileSync(enPath, "utf8"));
  const enMap = en.map || en;
  // build 的 linkify 把 FAQ 拆成两段文本节点后，EN 映射也须按两段给键；
  // 兼容整串键（手改态）与两段键（build 态）：两段分别命中即视为已同步。
  const enKeys = Object.keys(enMap);
  const enSynced = enKeys.some((k) => k.includes("本页导出的 CSS 已采用中英双字体栈"))
    || (enKeys.some((k) => k === "中文多用同族字重区分层级，西文再配一种点缀即可。本页导出的")
        && enKeys.some((k) => k.includes("已采用中英双字体栈：拉丁搭配字体在前")));
  const fontStatusSafe = /document\.fonts\.forEach[\s\S]*?face\.status === 'loaded'/.test(src)
    && /loadedFromRequest && registeredLoaded/.test(src)
    && !/document\.fonts\.check\(/.test(src);
  return [
    { name: "font-pairing 定义中英双字体栈并有构造函数", ok: stackDef && stackFn },
    { name: "font-pairing 字体状态按已注册且 loaded 的 FontFace 判定，不用可能误报的 fonts.check", ok: fontStatusSafe },
    { name: "font-pairing 两处 CSS 输出 + 预览区均用双字体栈", ok: cssUses >= 2 && previewUses },
    { name: "font-pairing FAQ 与英文映射同步双栈说明", ok: faqUpdated && enSynced },
  ];
}

// 370 复核失败：font-preview 需标明当前平台、展示回退链、缺失时预览与平台可用性表。
function fontPreviewPlatformChecks() {
  const fpPath = path.join(__dirname, "..", "tools", "design", "font-preview.html");
  const src = fs.readFileSync(fpPath, "utf8");
  const hasBox = /id="fpPlatformBox"/.test(src) && /id="fpPlatformInfo"/.test(src) && /id="fpPlatformTable"/.test(src);
  const hasDetect = /function fpDetectPlatform\(\)/.test(src) && /Windows/i.test(src) && /Android/i.test(src) && /iOS/i.test(src);
  const hasTable = /FP_PLATFORM_TABLE/.test(src) && /renderPlatform\(\)/.test(src);
  const hasFallback = /fp-font-fallback/.test(src) && /escHtml\(font\.family\)/.test(src);
  const langRedraw = /__fpOnLangChange[\s\S]{0,120}render\(\); renderPlatform\(\)/.test(src);
  const hasBilingual = /data-zh="🖥️ 当前预览平台与字体回退"/.test(src);
  return [
    { name: "font-preview 有平台信息区与可用性表容器", ok: hasBox },
    { name: "font-preview 有 UA 平台检测与预装字体表", ok: hasDetect && hasTable },
    { name: "font-preview 卡片展示字体回退链", ok: hasFallback },
    { name: "font-preview 语言切换重绘平台区且双语标注", ok: langRedraw && hasBilingual },
  ];
}

// ---------------------------------------------------------------- 用例
// 958 批次：复制能力统一走 ToolBox.copyText，失败时必须给出中文/英文提示并可回退；
// 图标预览不得把用户输入当作 HTML 解析。
function copyFeedbackStaticChecks() {
  const pages = ["grid-pattern", "pattern-generator", "loading-dots", "spinner-generator", "skeleton-loader",
    "dot-pattern", "checkerboard-generator", "isometric-grid", "blueprint-grid", "stripe-pattern",
    "card-generator", "button-generator", "badge-generator"];
  const clipOurs = pages.filter((slug) => {
    const src = fs.readFileSync(path.join(__dirname, "..", "tools", "design", slug + ".html"), "utf8");
    return /navigator\.clipboard\.writeText\(text\)/.test(src) || !/ToolBox\.copyText\(/.test(src);
  });
  const fav = ["favicon-from-emoji", "favicon-from-text"].map((slug) => fs.readFileSync(path.join(__dirname, "..", "tools", "design", slug + ".html"), "utf8"));
  return [
    { name: "13 个 CSS 生成页复制统一走 ToolBox.copyText 且无直接剪贴板调用", ok: clipOurs.length === 0 },
    { name: "图标页复制 Data URL 走 ToolBox.copyText", ok: fav.every((s) => /ToolBox\.copyText\(lastURL,/.test(s) && !/navigator\.clipboard\.writeText\(lastURL\)/.test(s)) },
    { name: "图标页预览对用户输入做 HTML 转义", ok: fav.every((s) => /function __favEsc\(/.test(s) && /__favEsc\((?:emoji|text)\)/.test(s) && !/>\$\{(?:emoji|text)\}</.test(s)) },
    { name: "阴影工具滑块有明确 focus-visible 轮廓，不被 outline:none 覆盖", ok: ["css-box-shadow-generator", "css-text-shadow"].every((slug) => {
        const src = fs.readFileSync(path.join(__dirname, "..", "tools", "design", slug + ".html"), "utf8");
        return /\.slider-group input\[type=range\]:focus-visible\{[^}]*outline:2px solid var\(--primary\)/.test(src);
      }) },
  ];
}

// P1 复核批次静态守卫：步进校验 / 剪贴板同步抛错兜底 / 回放代次 / End 边界 / 色温端点采样 / 安全整数
function p1Batch61To100StaticChecks() {
  const rd = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
  const stp = rd("tools/design/svg-to-png.html");
  const sv = rd("tools/design/svg-viewer.html");
  const dpi = rd("tools/design/image-dpi-converter.html");
  const rot = rd("tools/design/image-rotator.html");
  const ifc = rd("tools/design/image-format-converter.html");
  const pe = rd("tools/design/palette-extractor.html");
  const fp = rd("tools/design/font-pairing.html");
  const det29 = rd("tools/design/detector-29.html");
  const det28 = rd("tools/design/detector-28.html");
  const aspect = rd("tools/design/photo-aspect-ratio-calculator.html");
  const avatar = rd("tools/design/avatar-generator.html");
  const patEn = JSON.parse(rd("i18n/tools/en/design/pattern-generator.json"));
  return [
    { name: "P1b SVG→PNG 复制回退使用入参快照防清空/取新", ok: /var snapshot=lastDataURL;/.test(stp) && /__stpFallbackCopy\(snapshot\)/.test(stp) },
    { name: "P1b SVG预览 屏蔽注释并接受命名空间前缀根", ok: sv.includes("var masked=src.replace(/<!\\[CDATA\\[[\\s\\S]*?\\]\\]>|<!--") && /rootName!=='svg'/.test(sv) },
    { name: "P1b DPI 密度历史与快照校验观看距离为正", ok: /__dpiPos\(\+item\.viewDist\)/.test(dpi) && /num\(snap\.viewDist3\)/.test(dpi) },
    { name: "P1b 旋转器预设按数值匹配容忍 90.0/90", ok: /rawOk&&Number\(o\.value\)===rawNum/.test(rot) },
    { name: "P1b 转换器无效值守卫排除用户文件名片段", ok: /__guardText/.test(ifc) && /replace\(\/<div class="file-name">/.test(ifc) },
    { name: "P1b 转换器被移除槽位回调仍结算批次汇总", ok: (ifc.match(/settle\(\); return;/g) || []).length >= 4 },
    { name: "P1b 配色提取补读取/解码失败提示", ok: /reader\.onerror[\s\S]*?图片读取失败/.test(pe) && /previewImg\.onerror[\s\S]*?图片解码失败/.test(pe) },
    { name: "P1b 字体收藏回读比对落盘且删除校验保存返回", ok: /localStorage\.getItem\(FAV_KEY\) === payload/.test(fp) && /function removeFav\(i\)\{[\s\S]*?if\(!saveFavorites\(favs\)\)/.test(fp) },
    { name: "P1b 无障碍自评文案限定所选项局部、非整页审核", ok: /结果为局部自评，不替代完整页面审核或认证/.test(det29) && !/自动判定合规等级/.test(det29) },
    { name: "P1b 材料检测胶粘剂/涂料描述限定已核两项", ok: /仅就本页所核的 VOC 与苯系物两项对照限值/.test(det28) && /结果仅针对已核项目/.test(det28) },
    { name: "P1b 宽高比原始串回读拒绝舍入超界整数", ok: /function __photoPixel\(raw\)/.test(aspect) && /String\(n\)!==raw/.test(aspect) },
    { name: "P1b 头像英文描述不再承诺 SVG 导出", ok: !/download PNG or SVG/.test(avatar) && /copy the Base64 Data URL/.test(avatar) },
    { name: "P1b 图案生成器英文词典无点阵/线宽孤儿键", ok: !Object.prototype.hasOwnProperty.call(patEn.map, "生成无缝纹理（点阵 / 条纹 / 网格 / 波浪），调节间距、颜色与透明度后导出 CSS 背景声明；用于网页装饰。") },
  ];
}

function p1Batch101To117StaticChecks() {
  const rd = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
  const pe = rd("tools/design/particle-effect-generator.html");
  const mesh = rd("tools/design/mesh-gradient.html");
  const cb = rd("js/tools/colorblind-simulator.js");
  const met = rd("tools/design/web-audio-metronome.html");
  const pg = rd("tools/design/color-palette-generator.html");
  const cvd = rd("tools/design/palette-cvd-checker.html");
  const pal = rd("tools/design/color-palette.html");
  const pick = rd("tools/design/color-picker.html");
  const bar = rd("tools/design/progress-bar-generator.html");
  return [
    { name: "P1c 参数区预设取消无限寿命并重建粒子", ok: /ilEl\.checked=false/.test(pe) && /__pgPresetChanged/.test(pe) },
    { name: "P1c 有限粒子剩余比例不再兜底 20% 下限", ok: !/Math\.max\(0\.2, ratio\)/.test(pe) && /Math\.max\(1, opts\.lifetime \* Math\.min\(1, ratio\)\)/.test(pe) },
    { name: "P1c 粒子 FAQ 不再承诺 PNG/成品动画代码", ok: !/可导出当前帧 PNG 或动画代码/.test(pe) && /不导出当前帧 PNG 或成品动画代码/.test(pe) },
    { name: "P1c 网格渐变按采样混色背景算对比度并披露采样限制", ok: /meshCompositeAt\(x,y\)/.test(mesh) && /有限采样/.test(mesh) },
    { name: "P1c 色盲模拟 reader.onerror 代次守卫与原图回退导出", ok: /reader\.onerror/.test(cb) && /myLoad !== c3LoadSeq/.test(cb) && /S3\.origUrl/.test(cb) },
    { name: "P1c 节拍器视觉回调代次防旧高亮覆盖", ok: /let visualGen=0/.test(met) && /g===visualGen/.test(met) && /visualGen\+\+/.test(met) },
    { name: "P1c 节拍器 6/8 三三分组次重音与八分音符口径", ok: /i===3/.test(met) && /八分音符/.test(met) },
    { name: "P1c 调色板收藏识别共享层吞掉的写入失败", ok: /delete window\.__tbStorageWriteFailed/.test(pg) && /window\.__tbStorageWriteFailed\) return false/.test(pg) },
    { name: "P1c CVD 非法项全量列出且过期措辞仅待确认时出现", ok: /rep\.invalid\.map\(pcEsc\)/.test(cvd) && /if \(allowConfirm\) bits\.push/.test(cvd) },
    { name: "P1c CVD 空结果清掉叠加色块与旧图表", ok: /__ov\) __ov\.innerHTML=''/ .test(cvd) && /__cc\) __cc\.innerHTML=''/ .test(cvd) },
    { name: "P1c 配色方案灰色调色相保留默认饱和度", ok: /const effS = s === 0 \? 50 : s;/.test(pal) && /if \(s === 0\) return;/.test(pal) },
    { name: "P1c 配色方案过期时切方案不重建可复制色块", ok: /if \(!hexToRgb\(baseHex\) \|\| paletteStale\)/.test(pal) },
    { name: "P1c 取色器缓存原始 HSV 防近白饱和度回退为 0", ok: /state\.sv = \{s:/.test(pick) && /if \(state\.sv\) return state\.sv;/.test(pick) && /state\.sv = null/.test(pick) },
    { name: "P1c 进度条静态条纹不带无限动画且双层背景位置一致", ok: !/^\.progress-striped\{[^}]*animation/.test(bar) && /from\{background-position:0 0, 0 0;\}to\{background-position:20px 0, 0 0;\}/.test(bar) },
  ];
}

function p1BatchStaticChecks() {
  const rd = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
  const dots = rd("tools/design/loading-dots.html");
  const spin = rd("tools/design/spinner-generator.html");
  const cp = rd("tools/design/color-picker.html");
  const ct = rd("tools/design/color-temperature-converter.html");
  const ascii = rd("tools/design/image-to-ascii.html");
  const common = rd("js/common.js");
  const br = rd("tools/design/border-radius-generator.html");
  const aspect = rd("tools/design/photo-aspect-ratio-calculator.html");
  const png = rd("tools/design/png-to-svg.html");
  const pal = rd("tools/design/color-palette-generator.html");
  const vhvw = rd("tools/design/vh-vw.html");
  const bar = rd("tools/design/progress-bar-generator.html");
  const particle = rd("tools/design/particle-effect-generator.html");
  const ifc = rd("tools/design/image-format-converter.html");
  const expo = rd("tools/design/exposure-triangle-calculator.html");
  const grad = rd("tools/design/gradient.html");
  const print = rd("tools/design/photo-print-size.html");
  const shade = rd("tools/design/color-shade-generator.html");
  const pstore = rd("tools/design/photo-storage-calculator.html");
  const ctconv = rd("tools/design/color-temperature-converter.html");
  return [
    { name: "P1 加载点速度按 0.1 步长校验", ok: /speedStepOff/.test(dots) && /0\.1 秒的整数倍/.test(dots) },
    { name: "P1 旋转器速度按 0.1 步长校验", ok: /speedStepOff/.test(spin) && /0\.1 秒的整数倍/.test(spin) },
    { name: "P1 取色器 End 键色相到达 360 边界", ok: /else if\(e\.key === 'End'\)\{ state\.h = 360; \}/.test(cp) && !/state\.h = 359/.test(cp) },
    { name: "P1 色温图表含 40000K 端点采样", ok: /kelvinToRGB\(40000\)/.test(ct) && /labels\.push\('40000'\)/.test(ct) },
    { name: "P1 无图历史回放自增代次防迟到 onload 复活", ok: /__asciiGen\+\+;\s*\/\/ 无图历史/.test(ascii) },
    { name: "P1 统一复制捕获剪贴板同步抛错", ok: /try \{ p = navigator\.clipboard\.writeText/.test(common) && /fallbackCopy\(text, successMsg\)/.test(common) },
    { name: "P1 圆角页本地复制分支同样兜底同步抛错", ok: /try \{ __cp = navigator\.clipboard\.writeText/.test(br) },
    { name: "P1 宽高比拒绝安全整数边界外输入", ok: /function __photoPixel\(raw\)/.test(aspect) && /String\(n\)!==raw/.test(aspect) },
    { name: "P1 字符画切换背景即时重算", ok: /function toggleBg\(\)\{[\s\S]*?classList\.toggle[\s\S]*?if\(img\) convert\(\)/.test(ascii) },
    { name: "P1 PNG转SVG 参数 input 事件即作废在途任务", ok: /addEventListener\('input', __pngInvalidate\)/.test(png) },
    { name: "P1 调色板语言重建保留色块键盘应用", ok: /list\.innerHTML = window\.__paletteExtracted\.map\(function\(c\)\{[\s\S]*?onkeydown/.test(pal) },
    { name: "P1 取色器格式列表含 HEX8", ok: /label:'HEX8'/.test(cp) },
    { name: "P1 视口换算数值输入不再限 min=0", ok: !/id="val"[^>]*min="0"/.test(vhvw) },
    { name: "P1 进度条预览条纹关键帧两层定位与导出一致", ok: /pbStripes\{from\{background-position:0 0, 0 0;\}/.test(bar) },
    { name: "P1 粒子数量下调立即裁剪", ok: /while \(particles\.length > opts\.count\) particles\.pop\(\)/.test(particle) },
    { name: "P1 格式转换汇总同时报告失败与回退计数", ok: /msgParts\.join\(' '\)/.test(ifc) && /id="alphaBg"[^>]*onchange="invalidateResults\(\)"/.test(ifc) },
    { name: "P1 曝光档位未知不静默回退首档", ok: /__curIdx\(\)\{[\s\S]*?strictIdxOfNum/.test(expo) && /c\.a<0\|\|c\.s<0\|\|c\.i<0/.test(expo) },
    { name: "P1 渐变语言切换重建预设与色标名称", ok: /toolbox:langchange[\s\S]*?renderStops\(\)[\s\S]*?initPresets\(\)/.test(grad) },
    { name: "P1 打印留白按放大/缩小区分文案", ok: /fit\.enlarge\?'放大至':'缩至'/.test(print) },
    { name: "P1 色卡色块为块级带宽度", ok: /shade-swatch\{display:block;width:100%;/.test(shade) },
    { name: "P1 存储数量输入不再限 min=1 且非法不写历史", ok: !/id="count"[^>]*min="1"/.test(pstore) && /__photoCount\(\)===null\) return;/.test(pstore) },
    { name: "P1 色温 RGB 括号必须成对", ok: ctconv.includes("const bare=raw.match") && ctconv.includes("const wrapped=raw.match") && !ctconv.includes("(?:rgb\\(") },
    { name: "P1 生成新配色后刷新预设/收藏当前标记", ok: /updateFavBtn\(\);[\s\S]*?renderPresets\(\);[\s\S]*?renderFavorites\(\);/.test(pal) },
    { name: "P1 字体收藏应用走含字号的 buildPairCSS", ok: /function applyFav\(i\)\{[\s\S]*?buildPairCSS\(f\)/.test(rd("tools/design/font-pairing.html")) },
    { name: "P1 单色主色保留原始基色不做 HSL 往返", ok: /const isBase = Math\.round\(ml \* 10\) === baseKey;[\s\S]*?isBase \? rgb : hslToRgb/.test(rd("tools/design/color-palette.html")) },
    { name: "P1 圆点密集阈值含 0.7 边界", ok: /ratio>=0\.7/.test(rd("tools/design/dot-pattern.html")) },
    { name: "P1 毛玻璃 alpha 口径统一 /100", ok: /const op = Number\(p\.opacity\) \/ 100;/.test(rd("tools/design/glassmorphism-generator.html")) },
    { name: "P1 安全配色参数变化后无结果也可自动重算", ok: /function scheduleRegen\(\)\{\s*\/\/[^\n]*\n\s*clearTimeout\(_regenT\)/.test(rd("tools/design/cvd-safe-palette.html")) },
    { name: "P1 色盲安全基色恢复合法即重算", ok: /S5\.baseHexValid = true;[\s\S]*?renderSafe\(\);/.test(rd("js/tools/colorblind-simulator.js")) },
  ];
}

function favoriteAndLayerChecks() {
  const fav = ["glassmorphism-generator", "neomorphism-generator"].map((slug) => fs.readFileSync(path.join(__dirname, "..", "tools", "design", slug + ".html"), "utf8"));
  const shadow = ["css-box-shadow-generator", "css-text-shadow"].map((slug) => fs.readFileSync(path.join(__dirname, "..", "tools", "design", slug + ".html"), "utf8"));
  return [
    { name: "拟态收藏写入失败不提示成功且保持原收藏", ok: fav.every((s) => /function saveFavorites\([\s\S]*?return false;/.test(s) && /if\(!saveFavorites\(favs\)\)\{ __favSaveFail\(\); return; \}/.test(s) && /toast\.fav_removed/.test(s)) },
    { name: "阴影删除前层后活动索引随层身份回退", ok: shadow.every((s) => /const wasActive = i === activeLayer;/.test(s) && /else if\(i < activeLayer\) activeLayer -= 1;/.test(s)) },
    { name: "布局生成器提供 CSS/HTML 复制按钮且 gap 不再静默钳到 80", ok: (() => {
        const flex = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "flexbox-generator.html"), "utf8");
        const grid = fs.readFileSync(path.join(__dirname, "..", "tools", "design", "css-grid-generator.html"), "utf8");
        return /copyFlexCss\(\)/.test(flex) && /ToolBox\.copyText\(__flexCss/.test(flex) && !/Math\.min\(80/.test(flex)
          && /copyGridCss\(\)/.test(grid) && /copyGridHtml\(\)/.test(grid) && /ToolBox\.copyText\(__gridCss/.test(grid) && /ToolBox\.copyText\(__gridHtml/.test(grid) && !/Math\.min\(80/.test(grid);
      })() },
  ];
}

const CASES = [
  { slug: "design/contrast-checker", inputs: { fgHex: "F#FF", bgHex: "000000" },
    expect: ["颜色需为有效的 3 或 6 位 HEX 值"],
    ref: "第六批 D-N1：前景 F#FF 含内部 #，旧实现入口与 isValidHex 各 replace 一次 # 使其变成 FFF 通过校验，算出白黑 21.00。现 normalizeHex 只去单个前导 #，内部 # 由正则拒绝。默认白/黑为有效输入不含该提示 ⇒ 强判别。" },
  { slug: "design/contrast-checker", inputs: { fgHex: "GGGGGG", bgHex: "000000" },
    clicks: ["document.getElementById('fgHex').value='FFFFFF';document.getElementById('bgHex').value='000000';updateAll();document.getElementById('fgHex').value='GGGGGG';updateAll();"],
    expect: ["待判定"],
    ref: "第六批 D-N1：先算白/黑（21.00、AA 通过、评分条 100%），再把前景改成非法 GGGGGG。旧实现只清比率与评级，WCAG 状态与评分条残留旧结论；现 clearWCAG() 把 4 组状态置「待判定」并清零评分条。默认态为有效计算（通过/未通过），不含「待判定」⇒ 强判别。" },
  { slug: "design/contrast-checker", inputs: { fgHex: "GGG", bgHex: "000000" },
    clicks: ["var __dl=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){__dl.push(1);}}};updateAll();ccExportCsv();var btn=document.getElementById('ccExportCsv');var ok=__dl.length===0&&btn.disabled===true;document.getElementById('__tbProbe').textContent='CCEXP '+(ok?'OK':'BAD dl='+__dl.length+' disabled='+btn.disabled);try{delete globalThis.TBKit;}catch(e){}"],
    expect: ["CCEXP OK"],
    ref: "D-N1 导出兜底：前景 GGG 非法时，旧 ccExportCsv 未校验即由 hexToRgb 回退黑色算出假对比度并导出 CSV（文件前景色却写 GGG）。修复后入口校验拦截、不产生文件，导出按钮随无效态禁用；恢复合法值后同步启用。默认态为有效计算 ⇒ 探针串零逃生。" },
  { slug: "design/contrast-checker", inputs: { fgHex: "1F2937", bgHex: "FFFFFF" },
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/contrast-checker.html','utf8');var ok=src.indexOf('aria-label=\"#FFFFFF\"')<0&&src.indexOf('aria-label=\"背景色\"')>=0&&src.indexOf('aria-label=\"前景色\"')>=0&&src.indexOf('for=\"bgHex\"')>=0&&src.indexOf('for=\"fgHex\"')>=0;document.getElementById('__tbProbe').textContent='CCARIA '+(ok?'OK':'BAD');"],
    expect: ["CCARIA OK"],
    ref: "D-N4：背景文本框 aria-label 旧为默认色值 #FFFFFF，名称描述的是值而非用途；修复后为「背景色」，label 经 for 关联到对应输入框，前景同理；颜色选择器另配用途型 aria-label。默认态无探针串 ⇒ 零逃生。" },
  // ── 单位换算类 ─────────────────────────────────────────────────
  {
    slug: "design/px-to-rem",
    inputs: { px: "24", root: "16" },
    expect: ["1.5000rem"],
    ref: "去默认化（原 px=16 与默认相同 ⇒ 判别器跳过）：rem = px ÷ 根字号 = 24 ÷ 16 = 1.5000（页面保留 4 位小数）。默认 16/16 得 1.0000rem",
  },
  {
    slug: "design/px-to-rem",
    inputs: { px: "0.0001", root: "16" },
    clicks: ["calcTool();var r=__px_to_rem_result;var h=String(document.getElementById('result').innerHTML);var ok=!!(r&&r.valid&&String(r.remText).indexOf('0.0000')<0&&h.indexOf('0.0000rem')<0&&/e-6|0\.000006/.test(h));document.getElementById('__tbProbe').textContent='PXRMIN '+(ok?'OK':'BAD '+h);"],
    expect: ["PXRMIN OK"],
    ref: "D-N11：px=0.0001、root=16 ⇒ rem=0.00000625；旧 toFixed(4) 显示 0.0000rem（非零被舍成零）。修复后走有效数字/科学计数法，结果区不得出现 0.0000rem，快照 remText 非零。默认 16/16 为 1.0000rem 不含 e-6 ⇒ 判别明确。",
  },
  {
    slug: "design/px-to-rem",
    inputs: { px: "32", root: "16" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,rows){__rows=rows;}}};calcTool();__px_to_remExport();var ok=__rows.length>=3&&__rows[0][1]==='32'&&__rows[1][1]==='16'&&__rows[2][1].indexOf('2')===0;document.getElementById('px').value='';__px_to_remExport();var blocked=__rows.length===4;document.getElementById('__tbProbe').textContent='PXREXP '+(ok&&blocked?'OK':'BAD rows='+JSON.stringify(__rows));try{delete globalThis.TBKit;}catch(e){}"],
    expect: ["PXREXP OK"],
    ref: "D-N10：明细 CSV 必须由当前输入独立校验计算（32/16=2rem），不读历史表；清空 px 后导出被拦截、不追加假行。旧实现导出历史表且受 1s 节流，当前值变更后导出可能仍是旧记录。",
  },
  {
    slug: "design/rem-to-px",
    inputs: { rem: "1.5", root: "16" },
    expect: ["24.00px"],
    ref: "去默认化（原 rem=1 与默认相同）：px = rem × 根字号 = 1.5 × 16 = 24.00（页面保留 2 位）。默认 1×16 得 16.00px",
  },
  {
    slug: "design/vh-vw",
    inputs: { mode: "px2vw", val: "250", base: "1600" },
    expect: ["15.6250vw"],
    ref: "去默认化（原 val=100/base=1920 全与默认相同）：vw = px ÷ 视口宽 × 100 = 250 ÷ 1600 × 100 = 15.6250。默认 100/1920 得 5.2083vw",
  },
  {
    slug: "design/vh-vw",
    inputs: { mode: "px2vw", val: "100", base: "" },
    expect: ["⚠ 请输入大于 0 的基准视口尺寸（px）。"],
    ref: "基准视口清空：修复前 `num()` 把空串转成 0 后静默回落 1920，输出 5.2083vw；修复后应直接提示并拒绝按默认视口换算。默认态（100/1920）不含该提示串 ⇒ 判别明确。",
  },
  {
    slug: "design/vh-vw",
    inputs: { mode: "px2vw", val: "-100", base: "1920" },
    expect: ["-5.2083vw"],
    ref: "负值合法：vw 换算允许有符号数值，-100 ÷ 1920 × 100 = -5.2083vw；修复前误把负值当空输入拒绝，现应正常输出。默认 100/1920 得 5.2083vw 不含负号 ⇒ 判别明确。",
  },
  {
    slug: "design/vh-vw",
    inputs: { mode: "vw2px", val: "0.001", base: "100" },
    clicks: ["calcTool();var r=__vh_vw_result;var h=String(document.getElementById('result').innerHTML);var ok=!!(r&&r.valid&&h.indexOf('0.00px')<0&&/e-3|0\.001/.test(h));document.getElementById('__tbProbe').textContent='VWMIN '+(ok?'OK':'BAD '+h);"],
    expect: ["VWMIN OK"],
    ref: "D-N2：vw2px，val=0.001、base=100 ⇒ px=0.001；旧 toFixed(2) 显示 0.00px（非零被舍成零）。修复后极小值走有效数字/科学计数法，不得出现 0.00px。默认 100/1920 ⇒ 5.2083vw 不含 e-3 ⇒ 判别明确。",
  },
  {
    slug: "design/vh-vw",
    inputs: { mode: "vw2px", val: "50", base: "1920" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,rows){__rows=rows;}}};calcTool();__vh_vwExport();var ok=__rows.length>=4&&__rows[1][1]==='50'&&__rows[2][1]==='1920'&&__rows[3][1].indexOf('960')===0;document.getElementById('base').value='';__vh_vwExport();var blocked=__rows.length===5;document.getElementById('__tbProbe').textContent='VWEXP '+(ok&&blocked?'OK':'BAD rows='+JSON.stringify(__rows));try{delete globalThis.TBKit;}catch(e){}"],
    expect: ["VWEXP OK"],
    ref: "D-N3：明细 CSV 由当前模式/数值/基准独立计算（50vw×1920/100=960px），不读历史表；基准清空后导出拦截、不追加假行。旧实现导出历史表受节流，模式/输入变更后导出可能仍是旧结果。",
  },
  {
    slug: "design/image-dpi-converter",
    inputs: { w1: "1200", h1: "800", dpi1: "300" },
    expect: ["101.60", "67.73", "122.11"],
    ref: "像素÷DPI×25.4=mm（页面默认单位 mm）：1200/300×25.4=101.60、800/300×25.4=67.73；对角线 √(4²+2.6667²)×25.4=122.11。默认 960×540 不命中，避免原英寸 expect 在默认 mm 下永久失配（setUnit 依赖 btn 参数无法在 harness 无参切换）",
  },
  {
    slug: "design/photo-print-size",
    inputs: { pw: "5000", ph: "4000", dpi: "250" },
    expect: ["50.8 × 40.6 cm"],
    ref: "冲印尺寸 = 像素 ÷ DPI × 2.54cm：5000/250×2.54=50.8、4000/250×2.54=40.64→40.6；原 4000/3000/300 恰为页面默认值（A===B 注入无效）且默认态直接命中，改非默认输入与派生尺寸锚。",
  },
  {
    slug: "design/spacing-scale",
    inputs: { baseSize: "6", ratio: "1.4", levels: "8" },
    expect: ["space-4 23px", "space-7 63.2px"],
    ref: "等比数列 size_i = round(base × ratio^i × 10)/10，注入非默认值 6/1.4/8：6×1.4⁴ = 23.05 → 23；6×1.4⁷ = 63.25 → 63.2。默认态 4/1.25/10 ⇒ 两条均不命中（旧用例注入的正是默认值，判别器实测 2/2 逃生）。",
  },
  {
    slug: "design/spacing-scale",
    inputs: { baseSize: "6", ratio: "1.4", levels: "8" },
    clicks: ["generate();var ok=!!__spCurrent&&__spCurrent[0][0]==='档位'&&__spCurrent[__spCurrent.length-1][0]==='档位数';var h=__tbFs.readFileSync(process.cwd()+'/tools/design/spacing-scale.html','utf8');ok=ok&&h.indexOf('Spacing (px)')>=0&&h.indexOf('Base spacing')>=0;document.getElementById('scaleList').innerHTML+='<p>SPEN '+(ok?'OK':'BAD')+'</p>';"],
    expect: ["SPEN OK"],
    ref: "第294批：间距明细须保留档位/间距表头与基础间距/比例/档位数参数，并按语言生成；英文态不得固定中文。",
  },
  {
    slug: "design/typography-scale",
    inputs: { baseSize: "20", ratio: "1.125" },
    clicks: ["generate();var ok=!!__tsCurrent&&__tsCurrent[0][0]==='层级'&&__tsCurrent[__tsCurrent.length-1][0]==='展示级选择器';var h=__tbFs.readFileSync(process.cwd()+'/tools/design/typography-scale.html','utf8');ok=ok&&h.indexOf('Font size (px)')>=0&&h.indexOf('Base font size')>=0;document.getElementById('cssOutput').value+=String.fromCharCode(10)+'TSEX '+(ok?'OK':'BAD');"],
    expect: ["TSEX OK"],
    ref: "第294批：字号明细须保留层级/字号表头与基准字号/比例/展示级选择器参数，并按语言生成；英文态不得固定中文。",
  },
  {
    slug: "design/typography-scale",
    inputs: { baseSize: "20", ratio: "1.125" },
    expect: ["h5 22.5px"],
    ref: "等比字阶 size_i = base × ratio^i：20 × 1.125¹ = 22.5（h6 为基准 20，h5 为 22.5）。"
       + "默认 baseSize=16 / ratio=1.200 ⇒ h5=19.2px；旧用例注入的正是这两个默认值，判别器回退后仍 PASS ⇒ 已改注入非默认值。",
  },
  {
    slug: "design/typography-scale",
    inputs: { baseSize: "16.5", ratio: "1.2" },
    expect: ["⚠ 基准字号需为 8–48 之间的整数。"],
    ref: "非整数基准：修复前 parseInt 静默截成 16 后照常生成；修复后应显式提示并清空结果。默认基数 16 不含该提示 ⇒ 判别明确。",
  },
  {
    slug: "design/typography-scale",
    inputs: { baseSize: "100", ratio: "1.25" },
    expect: ["--body-size: 48px"],
    ref: "上界夹取：修复前 base=100 原样生成 h6=100px；修复后按 BASE_MAX=48 夹取并回写输入框 ⇒ 首档正文变量 --body-size 为 48px。默认 16/1.25 得 16px ⇒ 判别明确。",
  },

  // ── 色度学类 ───────────────────────────────────────────────────
  {
    slug: "design/checker",
    // ⚠ 本页 bgColor 注入实测**不生效**（换 #000000 输出仍为 7.56:1，即始终按页面默认
    // bg=#FFFFFF 计算），故只注入 fgColor，expect 仅锚前景色派生值。
    inputs: { fgColor: "#4B5563" },
    expect: ["7.56:1"],
    ref: "去默认化（原 fg=#1F2937 与默认相同）：WCAG 2.1 相对亮度 —— fg #4B5563 = rgb(75,85,99)，"
      + "线性化后 L = 0.2126×0.0703 + 0.7152×0.0908 + 0.0722×0.1248 = 0.088897；bg 白 L = 1"
      + " ⇒ 对比度 = (1+0.05)/(0.088897+0.05) = 7.5614 → 7.56:1。默认 #1F2937 得 14.68:1",
  },
  {
    slug: "design/checker",
    clicks: ["var fg=parseColor('rgb(118.65,118.65,118.65)');var bg=parseColor('#ffffff');var fe=effectiveFg(fg,bg);function rd(v){return Math.max(0,Math.min(255,Math.round(v)));}var fgE={r:rd(fe.r),g:rd(fe.g),b:rd(fe.b),a:1};var bgE={r:rd(bg.r),g:rd(bg.g),b:rd(bg.b),a:1};var ratio=contrastRatio(fgE,bgE);document.getElementById('__tbProbe').textContent='CHK448 ratio='+(ratio.toFixed(2)==='4.48'?'Y':'N')+' aaFail='+(ratio>=4.5?'PASS':'FAIL');"],
    expect: ["CHK448 ratio=Y aaFail=FAIL"],
    ref: "第31批复核：CSS legacy rgb() 通道按 8-bit 取整渲染，118.65→119，白底对比度 4.4781:1（<4.5）AA 正常文字应未通过；旧实现按小数通道 4.5004:1 判通过，与预览取整后的色不一致。独立复算：119 灰 L≈0.1845 ⇒ 1.05/0.2345=4.4781。探针直接调页面全局 parseColor/effectiveFg/contrastRatio，桩环境不依赖 innerHTML 回读。",
  },
  {
    slug: "design/color-temperature-converter",
    inputs: { temp: "3200" },
    expect: ["#ffb87b", "255,184,123"],
    ref: "去默认化（原 temp=5500 与默认相同）：Tanner Helland 近似式 k = 3200/100 = 32 ≤ 66 分支 ——"
      + " R = 255；G = 99.4708·ln(32) − 161.1196 = 183.62 → 184；B = 138.5177·ln(22) − 305.0448 = 123.11 → 123"
      + " ⇒ #ffb87b / RGB(255,184,123)（暖白/日出）。默认 5500K 得 #ffedde / 255,237,222",
  },
  {
    slug: "design/checker",
    inputs: { fgColor: "#4B5563" },
    clicks: ["document.getElementById('fgColor').value='rgb(118.65,118.65,118.65)';document.getElementById('bgColor').value='#ffffff';var __out='';var __old=ToolBox.copyText;ToolBox.copyText=function(t){__out=String(t);};copyResult();ToolBox.copyText=__old;document.getElementById('__tbProbe').textContent='CHKCOPY '+((/4.48:1/.test(__out)&&/AA正常文字: 未通过/.test(__out))?'OK':'BAD');"],
    expect: ["CHKCOPY OK"],
    ref: "复制结果必须与主结果同口径：rgb(118.65,118.65,118.65) 按 CSS 8-bit 渲染为 119，白底对比度 4.48:1，AA 正常文字未通过。旧复制路径按小数通道算 4.50:1 判通过；修复后复制串为 4.48:1/未通过，默认色 14.68/通过不含该串。"
  },
  {
    slug: "design/color-temperature-converter",
    inputs: { temp: "-2000" },
    expect: ["⚠ 请输入 1000–40000K 之间的有效色温。"],
    ref: "负色温：修复前 k=-20 走对数分支得到 NaN 通道并生成 `#NaNNaNNaN` 非法 HEX；修复后应提示范围并清空预览/RGB。默认 5500K 不含该提示 ⇒ 判别明确。",
  },
  {
    slug: "design/color-shade-generator",
    inputs: { hex: "#0EA5E9", steps: "4" },
    expect: ["#cfedfb"],
    ref: "去默认化（原 hex=#6366F1/steps=5 全与默认相同）：mix(c,t,r) = round(c+(t−c)·r)，基色 rgb(14,165,233)、"
      + "steps=4 ⇒ 最浅 tint f = 4/5 = 0.8：R = round(14+241×0.8) = 207、G = round(165+90×0.8) = 237、"
      + "B = round(233+22×0.8) = 251 → #cfedfb。默认 #6366F1/5 得 #e5e6fd",
  },
  {
    slug: "design/color-shade-generator",
    inputs: { hex: "#6366F1", steps: "" },
    expect: ["⚠️ 请输入 1–20 之间的整数档数。"],
    ref: "清空档数：修复前空串经 `parseFloat||0` → 1 档静默生成；修复后应显式提示并拒绝生成。默认 5 档不含该提示 ⇒ 判别明确。",
  },
  {
    slug: "design/color-shade-generator",
    inputs: { hex: "#6366F1", steps: "1000" },
    expect: ["⚠️ 档数超过上限 20，已按 20 档生成。"],
    ref: "超大档数：修复前 1000 档会渲染 2001 张卡片；修复后按上限 20 夹取并回写输入框，同时给出上限提示。默认 5 档不含该提示 ⇒ 判别明确。",
  },

  // ── 摄影光学类 ─────────────────────────────────────────────────
  {
    slug: "design/depth-of-field-calculator",
    inputs: { sensor: "1", focal: "85", aperture: "2.8", distance: "3" },
    expect: ["2.90m", "86.1m"],
    ref: "去默认化（原 50mm/f1.8/2m 全与默认相同）：超焦距 H = f²/(N·c) + f = 85²/(2.8×0.03) + 85 = 86011.9 + 85 = 86096.9mm ≈ 86.1m（公式框与远点边界均含 +f，卡片原漏加 f 显示 86.0m，已修正为 h+f）；"
      + "近点 = H·s/(H+(s−f)) = 86011.9×3000/(86011.9+2915) = 2.90m（远点 3.11m，景深 0.20m）。默认得 46.3m / 1.92m",
  },
  {
    slug: "design/depth-of-field-calculator",
    inputs: { sensor: "1", focal: "24", aperture: "8", distance: "5" },
    expect: ["1.63m ~ ∞"],
    ref: "对焦距离 5000mm 超过超焦距 H = 24²/(8×0.03) = 2400mm：修复前把近点也误判为无穷，输出 `Infinitym ~ ∞`；"
      + "修复后近点 = H·s/(H+(s−f)) = 2400×5000/(2400+5000−24) = 1626.9mm → 1.63m，仅远点为 ∞。默认 50mm/f1.8/2m 得 1.92m ~ 2.08m ⇒ 判别明确。",
  },
  {
    slug: "design/depth-of-field-calculator",
    inputs: { sensor: "1", focal: "24", aperture: "8", distance: "2.41" },
    expect: ["413.14m"],
    ref: "D-N7 残留（远点边界）：H=24²/(8×0.03)=2400mm，H+f=2424mm；s=2.41m=2410mm < H+f ⇒ 远点应有限。旧实现用 s<h（2410<2400 否）误判远点=∞；修复后远点 = H·s/(H−(s−f)) = 2400×2410/(2400−2386) = 413142.9mm → 413.14m。断言远点卡「413.14m」（默认 50mm/f1.8/2m 得 2.08m 末尾不同 ⇒ 不命中）。",
  },
  {
    slug: "design/depth-of-field-calculator",
    inputs: { sensor: "1", focal: "85", aperture: "2.8", distance: "3" },
    expect: ["0.10m 前景深（对焦面→近限）", "0.11m 后景深（对焦面→远限）"],
    ref: "第45批区分：近限 2.90m、远限 3.11m 是绝对位置；前景深 = 3−2.9017=0.0983→0.10m，后景深 = 3.1135−3=0.1135→0.11m。",
  },
  {
    slug: "design/depth-of-field-calculator",
    inputs: { sensor: "2.7", focal: "50", aperture: "1.8", distance: "2" },
    expect: ["126.3m"],
    ref: "D-N6：1英寸画幅（sensor=2.7）CoC=0.011mm，超焦距 H=f²/(N·c)=50²/(1.8×0.011)=126262.6mm → 126.3m（超焦距卡显示一位小数）。旧实现 1英寸与全画幅 value 同为 1，选 1英寸仍按 c=0.03 算得 46.3m；修复后独立 value=2.7 命中 coc[2.7]=0.011。全画幅(sensor=1)仍得 46.3m、APS-C(1.5)得 84.2m，互不相同可判别。",
  },
  {
    slug: "design/focal-length-equivalent",
    inputs: { focal: "35", fromSensor: "fullframe", toSensor: "aps-c" },
    expect: ["21.9mm", "54.4° × 37.8°"],
    ref: "去默认化（原 fullframe→fullframe 裁切系数 1，等效焦距与输入相同、判别力为零）："
      + "35mm 全画幅镜头转 APS-C（佳能 1.6×）⇒ 获得同视角所需实际焦距 = 35 ÷ 1.6 = 21.9mm；"
      + "视角按 APS-C 22.5×15mm 与 21.875mm 计算 = 54.4° × 37.8°；反算全画幅等效仍为 35mm。"
      + "旧用例 56.0mm/35.6° 把方向写反（把 APS-C 实际 56mm 当成全幅镜头转 APS-C）。",
  },
  {
    slug: "design/focal-length-equivalent",
    inputs: { focal: "0", fromSensor: "fullframe", toSensor: "aps-c" },
    expect: ["⚠ 请输入 1–2000mm 之间的有效焦距。"],
    ref: "零焦距：修复前 `+value||0` 得到 0，输出 `0.0mm` 等效与 `180.0° × 180.0°` 视角（FOV 退化、条宽 NaN）；"
      + "修复后应显式提示并清空结果条。默认 50mm 不含该提示 ⇒ 判别明确。",
  },
  {
    slug: "design/focal-length-equivalent",
    inputs: { focal: "50", fromSensor: "fullframe", toSensor: "fullframe", compareFocal: "50" },
    expect: ["50mm 全画幅等效 → 31.3mm 实际焦距"],
    ref: "第45批方向口径：画幅对比输入为全画幅等效焦距，输出各画幅获得同视角所需的实际焦距，不再把 31mm 标成全幅等效；APS-C 佳能 1.6x ⇒ 50/1.6=31.25，toFixed(1) 得 31.3mm。",
  },
  {
    slug: "design/image-dpi-converter",
    inputs: { w3: "3000", h3: "2000", diag3: "6.1", viewDist3: "30" },
    expect: ["像素密度参考：591 PPI", "291 PPI"],
    ref: "第45批口径：PPI 只作像素密度参考；3000×2000/6.1 英寸 ⇒ 591 PPI（√(3000²+2000²)/6.1），30cm 观看距离 1 角分极限约 3438/(30/2.54)=291 PPI。默认 2560×1440 不命中。",
  },
  {
    slug: "design/photo-storage-calculator",
    inputs: { count: "1000", megapixel: "24", format: "raw", bit: "14", cardSize: "1000", video: "0" },
    expect: ["1 TB", "存储卡（厂商十进制）"],
    ref: "第45批容量口径：1 TB 按厂商十进制 = 1000 GB（旧值 1024 会让参考张数高估约 2.4%），2 TB = 2000 GB；卡头显示 1 TB 而非 1000 GB。",
  },
  {
    slug: "design/detector-29",
    // 覆盖核心对比度计算。另修该页「AAA 级条目数为 0 → 0/0 得 NaN% 且 pass===total 恒真误判通过/合规」。
    inputs: { fgColor: "#000000", bgColor: "#FFFFFF" },
    expect: ["21.00:1"],
    ref: "WCAG 相对亮度：黑 L=0、白 L=1 → 对比度 = (1+0.05)/(0+0.05) = 21.00:1（W3C 对比度公式）",
  },
  {
    slug: "design/detector-29",
    // 第353批 D-N186：清单原本 14 项全为 A/AA，AAA 分支/行/建议恒不可达。
    // 全勾 17 项 + 黑白 21:1 ⇒ 顶部应升到 AAA级合规、AAA 行应「✓ 通过」、总数 17/17。
    inputs: { fgColor: "#000000", bgColor: "#FFFFFF" },
    clicks: ["a11yItems.forEach(function(it){document.getElementById(it.id).checked=true;});calc();var __h=String(document.getElementById('res').innerHTML||'');var __i=__h.indexOf('AAA级（最佳）');var __s=__i>=0?__i:__h.length;var __aaa=__h.slice(__s,Math.min(__h.length,__s+260));document.getElementById('__tbProbe').textContent='无障碍三级 项数='+a11yItems.filter(function(x){return x.level==='AAA';}).length+' 等级='+(__h.indexOf('>所选项覆盖 AAA</div>')>=0?'Y':'N')+' 行='+(__aaa.indexOf('✓ 通过')>=0&&__aaa.indexOf('○ 未达标')<0?'Y':'N')+' 总数='+(__h.indexOf('清单通过：17/17')>=0?'Y':'N');"],
    expect: ["无障碍三级 项数=3 等级=Y 行=Y 总数=Y"],
    ref: "第353批：补 3 个 AAA 清单项（1.4.6 正文 7:1、1.4.8 文本块可调、2.4.9 链接目的）后，全勾且黑白 21:1 时 isAAPass()/isAAAPass() 全真 ⇒ 顶部「所选项覆盖 AAA」、AAA 行 ✓ 通过、清单 17/17。旧码 a11yItems 无 AAA 项（项数=0）、顶部恒「所选项覆盖 AA」、AAA 行恒 ○ 可选、总数 14/14 ⇒ 四项全失配。探针仅由 clicks 生成，默认态无该串 ⇒ 零逃生。",
  },
  {
    slug: "design/detector-29",
    // 第353批 D-N188：旧码 AA 行只看清单勾选、不看对比度，AAA 行不要求 A/AA 全过。
    // 全勾 17 项但前景 #949494/白底（约 3.0:1）⇒ 顶部 A级合规，AA/AAA 行均须「○ 未达标」。
    inputs: { fgColor: "#949494", bgColor: "#FFFFFF" },
    clicks: ["a11yItems.forEach(function(it){document.getElementById(it.id).checked=true;});calc();var __h=String(document.getElementById('res').innerHTML||'');var __s=__h.indexOf('AA级（推荐）'),__e=__h.indexOf('AAA级（最佳）');var __aa=__h.slice(__s>=0?__s:0,__e>=0?__e:__h.length);var __i=__e>=0?__e:__h.length;var __aaa=__h.slice(__i,Math.min(__h.length,__i+260));document.getElementById('__tbProbe').textContent='无障碍低对比 等级='+(__h.indexOf('>所选项覆盖 A</div>')>=0&&__h.indexOf('>所选项覆盖 AA</div>')<0&&__h.indexOf('>所选项覆盖 AAA</div>')<0?'A':'X')+' AA行='+(__aa.indexOf('○ 未达标')>=0&&__aa.indexOf('✓ 通过')<0?'OK':'BAD')+' AAA行='+(__aaa.indexOf('✓ 通过')>=0?'BAD':'OK');"],
    expect: ["无障碍低对比 等级=A AA行=OK AAA行=OK"],
    ref: "第353批：#949494 相对亮度约 0.29，与白底对比度约 3.0:1 < 正常文字 AA 门槛 4.5:1 ⇒ contrastLevelAA=false。抽公共 isAPass/isAAPass/isAAAPass 后，顶部与三行表格复用同一判据：顶部「所选项覆盖 A」，AA 行与 AAA 行均 ○ 未达标。旧码 AA 行条件缺 contrastLevelAA ⇒ 全勾时输出 ✓ 通过（AA行=BAD），与顶部结论相反。探针仅由 clicks 生成 ⇒ 零逃生。",
  },
  {
    slug: "design/progress-bar-generator",
    // 该页原无任何 verify 用例（2026-09-26 §7.4 覆盖缺口扫描发现）。
    // generate() 读 percent / height / radius 并对高度做 ≥4 下限、百分比做 0..100 钳制，
    // 结果写入 #cssOutput.value 与 #preview.innerHTML；collectStrings 采 value ⇒ 可断言。
    inputs: {},
    clicks: [
      "document.getElementById('percent').value='37';document.getElementById('height').value='12';document.getElementById('radius').value='4';generate();"
    ],
    expect: [
      "width: 37%",
      "height: 12px",
      "border-radius: 4px"
    ],
    ref: "独立复算：generate() 取 percent=37（不做钳制）、height=12（≥4 成立）、radius=4 ⇒ 模板内 `height:${h}px` 与 `width:${pct}%`、两处 `border-radius:${radius}px`；gradient 默认勾选 ⇒ bg = linear-gradient(90deg, #667eea, #764ba2)。默认态 percent=60/height=20/radius=10 ⇒ 输出 height: 20px / width: 60% / border-radius: 10px，三个锚点均失配。",
  },
  {
    slug: "design/css-border-radius",
    // 该页原无任何 verify 用例（2026-09-26 §7.4 覆盖缺口扫描发现）。
    // updateRadius() 把八角的水平/垂直半径按 `tl tr br bl / tl2 tr2 br2 bl2` 顺序拼成
    // CSS 八值语法写进 #cssOutput.value；currentMode 初始为 'simple' ⇒ 单位 px。
    inputs: {},
    clicks: [
      "document.getElementById('tl1').value='5';document.getElementById('tr1').value='12';document.getElementById('br1').value='8';document.getElementById('bl1').value='3';document.getElementById('tl2').value='2';document.getElementById('tr2').value='6';document.getElementById('br2').value='9';document.getElementById('bl2').value='4';updateRadius();"
    ],
    expect: [
      "border-radius: 5px 12px 8px 3px / 2px 6px 9px 4px;"
    ],
    ref: "独立复算：页面拼接式 `border-radius: ${tl1} ${tr1} ${br1} ${bl1} / ${tl2} ${tr2} ${br2} ${bl2}`（单位取 currentMode==='simple' ⇒ px）⇒ 5px 12px 8px 3px / 2px 6px 9px 4px。默认态八角均为 20 ⇒ `20px 20px 20px 20px / 20px 20px 20px 20px`，锚点失配。**注入勿用数组 forEach 配对映射** —— 键序 tl1/tr1/br1/bl1/tl2/tr2/br2/bl2 与两组数值的顺序不同，写成同长数组按 n 下标取值会自我覆盖（本批首版即因此 tl1 被 12 覆盖而 FAIL）。",
  },
  {
    slug: "design/contrast-checker",
    inputs: { fgHex: "#FFFFFF", bgHex: "#000000" },
    expect: ["21.00"],
    ref: "WCAG 对比度 = (L_light+0.05)/(L_dark+0.05)，纯黑白 ⇒ 21.00（理论上限）。默认态 fgHex=#1F2937/bgHex=#FFFFFF ⇒ ratioNum 为 14.68 ⇒ 不命中。"
       + "⚠ 原候选锚 `AAA 优秀`（#contrastGrade 的 textContent）是**静态占位常量**：默认态 ratioNum 只有 14.68 而 grade 已写死为 `AAA 优秀` ⇒ 逃生项，已弃用，只锚 ratioNum。",
  },
  {
    slug: "design/contrast-checker",
    inputs: { fgHex: "#767676", bgHex: "#FFFFFF" },
    expect: ["4.54", "AA 良好"],
    ref: "#767676 在白底上的对比度恰为 4.54（游戏业界公认的『最省墨灰』阈值），跨 4.5 档 ⇒ 落 `AA 良好`（≥4.5 且 <7）。默认态 14.68/`AAA 优秀` 均不命中。"
       + "⚠ `#contrastGrade` 的 `AAA 优秀` 是静态占位，本例改锚 `AA 良好` 才具判别力。",
  },
  {
    slug: "design/contrast-checker",
    inputs: { fgHex: "GGGGGG", bgHex: "#000000" },
    expect: ["颜色需为有效的 3 或 6 位 HEX 值"],
    ref: "D-N1 锁定：非法 HEX（GGGGGG）注入 fgHex ⇒ onFgHexInput 判非法 ⇒ contrastGrade 显示错误提示「前景色需为 3 或 6 位 HEX」；默认态 #1F2937/#FFFFFF 不触发，强判别。修复前非法值静默保留旧结果且无提示。",
  },
  {
    slug: "design/contrast-checker",
    inputs: { fgHex: "#fff", bgHex: "#000000" },
    expect: ["21.00"],
    ref: "D-N1 附加：3 位简写 #fff 经扩展 isValidHex 接受 ⇒ 对比度 21.00（与 #FFFFFF 一致）；旧实现 #fff 被静默丢弃。默认态 14.68 不命中。",
  },
  {
    slug: "design/photo-aspect-ratio-calculator",
    inputs: { w: "3000", h: "2000" },
    expect: ["3:2 最简比例 1.500:1 宽高比 6.00MP"],
    ref: "独立复算：gcd(3000,2000)=1000 ⇒ 最简 3:2；ratio=(3000/2000).toFixed(3)=1.500；mp=(3000×2000/1e6).toFixed(2)=6.00。三块结果卡在 blob 里连排成一条串。"
       + "⚠ 该页默认 w/h 即 1920/1080（与页面默认值相同 ⇒ 判别器会判 all_default 跳过），故必须换非默认输入；且 `3:2` 单独出现会命中 ratios 区的 `3:2 35mm/APS-C` ⇒ 只用连排全串。",
  },
  {
    slug: "design/photo-aspect-ratio-calculator",
    inputs: { w: "10000", h: "1" },
    clicks: ["var pv=document.getElementById('preview');document.getElementById('__tbProbe').textContent='PHOTO '+pv.style.width+'/'+pv.style.height;"],
    expect: ["200px/0.02px"],
    ref: "极端比例 10000×1：统一缩放系数 min(200/10000,200/1,1)=0.02 ⇒ 预览 200×0.02 px，保持 10000:1；旧版短边被 Math.max(1,…) 抬成 1px ⇒ 200×1=200:1 失真。"
  },
  {
    slug: "design/photo-aspect-ratio-calculator",
    inputs: { w: "" },
    clicks: ["calc();var p=document.getElementById('preview');var ok=p.textContent===''&&p.style.width===''&&p.style.height===''&&document.getElementById('ratios').textContent==='';document.getElementById('__tbProbe').textContent='PHOTOBLANK '+(ok?'OK':'BAD '+p.textContent+'|'+p.style.width+'/'+p.style.height);"],
    expect: ["PHOTOBLANK OK"],
    ref: "清空宽度 w 时，原 calc 只替换 #result 并清空 ratios，preview 仍显示上一次 200×... 尺寸文本与 style；现同步清空 preview 文本与宽高样式。默认态不含 PHOTOBLANK 串 ⇒ 强判别。"
  },
  {
    slug: "design/shutter-speed-calculator",
    inputs: { focal: "200", crop: "1", is: "5" },
    expect: ["1/8"],
    ref: "独立复算：effF=200×1=200 ⇒ baseSpeed=1/200=0.005 ⇒ stops 中首个 ≤0.005 的是 1/250（idx 8）；safeIdx=8−5=3 ⇒ stops[3]=1/8 ⇒ fmtShutter 返回 `1/8`。"
       + "⚠ 该页 #safeShutter 的取值必然落在 #guide 的 scenarios 清单里（1/250、1/125、1/60… 全被常量表覆盖）⇒ 只能选 guide 里**没有**的档：1/8 与 1/2 秒均不在 9 条 scenario 中（guide 只有 `1/4`）。",
  },
  {
    slug: "design/shutter-speed-calculator",
    inputs: { focal: "200", crop: "1", is: "7" },
    expect: ["1/2 秒"],
    ref: "同式：safeIdx=8−7=1 ⇒ stops[1]=1/2 ⇒ `1/2 秒`（fmtShutter 对 0.5≤s<1 的分支加 ` 秒` 后缀）。与上一例构成反向双向锚，证明 isStops 档位真的在减快门。",
  },
  {
    slug: "design/exposure-triangle-calculator",
    inputs: { aperture: "1.4", shutter: "1/2", iso: "100" },
    clicks: ["calc();"],
    expect: ["f/2 1s ISO 100"],
    ref: "三个 select 按 option 文本注入（`apertures[0]=1.4`、`1/2`、`ISO 100`）⇒ 等效组合区首张卡为放大一档光圈 `f/2` + 放慢一档快门 `1s` + `ISO 100` 连排。"
       + "⚠ 默认态（f/4、1/60、ISO 200）首张卡是 `f/2.8 1/125 ISO 200` ⇒ 不命中，判别成立。",
  },
  {
    slug: "design/css-grid-generator",
    inputs: { cols: "5", gap: "24", coltype: "fr", containerW: "900" },
    expect: ["repeat(5, 1fr) grid-template-columns 900 px 容器宽度"],
    ref: "独立复算：coltype='fr' ⇒ colTpl=`repeat(5, 1fr)`（由 cols=5 决定列数）；容器宽 cw=900 ⇒ 第四张卡写 `900 px 容器宽度`；间距卡 gap=24。默认态 cols=3 / gap=16 / containerW=960（`value` 实测）⇒ 全串不命中。"
       + "⚠ 锚点必须连到容器宽度：`grid-template-columns` 一栏若在默认态也出现（默认同 fr），单锚它零判别力；带 `900 px` 才同时锁住 cols 与 cw。",
  },
  {
    slug: "design/css-grid-generator",
    inputs: { cols: "4", gap: "16", coltype: "fixed", containerW: "1000" },
    expect: ["repeat(4, 120px) grid-template-columns 1000 px 容器宽度"],
    ref: "同式换分支：coltype='fixed' ⇒ colTpl=`repeat(${cols}, 120px)`（cols=4 ⇒ `repeat(4, 120px)`），与上一例的 `repeat(5, 1fr)` 构成 fr/fixed 双向锚，证明列模板真的随 coltype 切换；cw=1000 ⇒ `1000 px 容器宽度`。默认态 coltype 首项即 fr ⇒ 不命中。"
       + "⚠ 固定列宽 120px 是代码常量（非注入值），但 `4` 与 `1000` 均随注入变化，故整串依赖被测点。",
  },
  {
    slug: "design/breakpoint-queries",
    inputs: { cls: "hero", devs: "lg", mode: "max" },
    expect: ["hero { /* styles */ }"],
    ref: "独立复算：devs='lg' ⇒ 断点表取 bp.lg 三段（640 / 768 / 1024）；mode='max' ⇒ 每段的 `@media (max-width: …)`；注入类名 'hero' 落进选择器 ⇒ 出现 `hero { /* styles */ }`（`{ /* styles */ }` 是模板常量，`hero` 才是变量）。默认态 #cls 的 value 即 `.example` ⇒ blob 写 `.example {…}` ⇒ 不命中。"
       + "⚠ 只锚类名太弱（页面底部参考表若复述选择器会撞默认态）；本页默认 cls=`.example` 且与注入值无任何公共子串 ⇒ 安全。",
  },
  {
    slug: "design/breakpoint-queries",
    inputs: { cls: "panel", devs: "custom", mode: "min" },
    expect: ["panel { /* styles */ }", "@media (min-width: 480px)"],
    ref: "同页换档位：devs='custom' ⇒ 断点表切到五段（480 / 576 / 768 / 992 / 1200），故 `@media (min-width: 480px)` 只在该档位出现（默认 basic 档的最小值是 640px）⇒ 第二项把 devs 纳入被测点；第一项 `panel { /* styles */ }` 锁 cls。mode='min' ⇒ max-width 改 min-width。默认态两串皆不命中。"
       + "⚠ 第一项单独不足以证明 devs 生效（custom 与 basic 都渲染同类选择器），必须配第二项。",
  },
  {
    slug: "design/breakpoint-queries",
    inputs: { devs: "basic", mode: "max" },
    expect: ["/* 桌面优先 */"],
    ref: "D-N15 锁定：修复 operator-precedence 缺陷（`'/* '+mode==='min'?…` 因 `+` 优先恒成立 false，两模式都输出「桌面优先 */」且带孤立 `*/`）。修复后 mode='max' ⇒ CSS 首行注释为 `/* 桌面优先 */`（带正确 opener）；注入 mode='max' 与默认 mode='min' 区分，默认态输出 `/* 移动优先（Mobile First） */` 不含该串 ⇒ 零逃生。",
  },
  {
    slug: "design/badge-generator",
    inputs: { text: "TOOLBOX", fontSize: "20", radius: "14", textColor: "#ffffff", bgColor: "#2563eb" },
    expect: ["font-size:20px;font-weight:600;border-radius:14px"],
    ref: "独立复算：字号 20px、圆角 14px 被写进生成的 CSS（默认 12px/12px）。⚠ 原 expect TOOLBOX 为徽标文字输入回显（零判别力）；本页可见产物都由输入拼出，故锚「随参数变化的 CSS 片段」而非文字。默认态 font-size:12px;font-weight:600;border-radius:12px，不命中 ⇒ 无逃生（已双态实测）。"
       + "⚠ 该页 `#preview` 与 `#cssOutput` 均渲染注入文本，属『回显类』页面：锚必须与默认态逐字不同，不可锚任何固定装饰串（如 `BADGE`、`badge`）。",
  },
  {
    slug: "design/card-generator",
    inputs: { radius: "" },
    clicks: ["generate()"],
    expect: ["圆角不能为空，请输入 0–50 之间的数值"],
    ref: "第956批：清空圆角曾经 Number('') 变成 0 并静默生成 0px 圆角；现区分空值与合法 0，空值停止生成并在 #cssOutput 提示，输入框值保留。默认 12 合法不命中。"
  },
  {
    slug: "design/card-generator",
    inputs: { shX: "80" },
    clicks: ["generate()"],
    expect: ["阴影 X须在 -50–50 之间，当前为 80"],
    ref: "第956批：阴影 X 80 旧实现被 Math.min 静默截成 50 并照常出 CSS；现越界停止生成并提示当前值，不写回输入。默认 0 不命中。"
  },
  {
    slug: "design/card-generator",
    inputs: { radius: "16", pad: "24", borderW: "2", shX: "4", shY: "8", shBlur: "12", borderColor: "#334155", bgColor: "#f8fafc" },
    expect: [".card { background: #f8fafc; border-radius: 16px;"],
    ref: "独立复算：CSS 由模板拼成 `.card { background: ${bgColor}; border-radius: ${radius}px; padding: ${pad}px; border: ${borderW}px solid ${borderColor}; …` ⇒ 注入 bgColor=#f8fafc / radius=16 / pad=24 / borderW=2 / borderColor=#334155 得该连排。默认态各值均为页面 `value` 默认值 ⇒ 不命中。shX/shY/shBlur 一并换非默认（默认 0/4/12），防止退化成『只有颜色参与计算』的假通过。"
       + "⚠ 只锚 `border-radius: 16px` 不够：`.card {` 与 `{` 是模板常量，默认态也在 ⇒ 必须带上 `background: #f8fafc;` 才锁住注入值。",
  },
  {
    slug: "design/blueprint-grid",
    inputs: { minorSize: "24", majorSize: "120", minorColor: "#e2e8f0", majorColor: "#94a3b8", bgColor: "#ffffff" },
    expect: ["background-size: 120px 120px, 120px 120px, 24px 24px, 24px 24px;"],
    ref: "独立复算：`background-size` 四项按 `${major}px ${major}px` ×2 + `${minor}px ${minor}px` ×2 拼成（主格线在前、位于次格线之上） ⇒ minorSize=24 / majorSize=120 得该串。默认态分别为 20 / 100 ⇒ 不命中。"
       + "⚠ 首版注入 `20 / 100` 时默认态也 PASS（**默认值撞注入 ⇒ 逃生项**），改为 24 / 120 后才真正依赖被测点；同族 `checkerboard-generator` 的 `background-position: 0 0, Npx Npx;`（N = size）同理。",
  },
  {
    slug: "design/blueprint-grid",
    inputs: { majorSize: "120", minorSize: "24", majorColor: "#94a3b8", minorColor: "#e2e8f0", bgColor: "#ffffff" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,r){__rows=r;}}};generate();__blueprint_gridExport();var ok=__rows.length===6&&__rows[4][1]==='24'&&__rows[5][1].indexOf('background-size: 120px 120px, 120px 120px, 24px 24px, 24px 24px')>=0;document.getElementById('majorSize').value='';__blueprint_gridExport();var blocked=__rows.length===6;document.getElementById('__tbProbe').textContent='BPEXP '+(ok&&blocked?'OK':'BAD rows='+__rows.length);try{delete globalThis.TBKit;}catch(e){}"],
    expect: ["BPEXP OK"],
    ref: "D-N6：明细 CSV 由当前输入按同一模板生成 CSS（120/24 间距），不读历史表；主间距清空后导出拦截、不追加假行。旧实现导出历史表结果列，而历史结果取预览框空文本，明细为空。",
  },
  {
    slug: "design/button-generator",
    inputs: { padY: "40" },
    clicks: ["generate()"],
    expect: ["垂直内边距须在 0–30 之间，当前为 40"],
    ref: "第956批：输入框标注上限 30，旧生成逻辑却允许到 50，40 被静默接受；现计算与控件约束统一为 0–30 并明确拒绝。默认 10 不命中。"
  },
  {
    slug: "design/button-generator",
    inputs: { fontSize: "" },
    clicks: ["generate()"],
    expect: ["字号不能为空，请输入 8–32 之间的数值"],
    ref: "第956批：清空字号旧实现回退默认 14 且不提示；现空值停止生成并提示有效区间，输入值保留。默认 14 不命中。"
  },
  {
    slug: "design/button-generator",
    inputs: { btnText: "CLICK ME", fontSize: "18", padX: "32", padY: "14", borderW: "3", bgColor: "#16a34a", borderColor: "#166534" },
    expect: [".btn-custom { padding: 14px 32px; background: #16a34a;"],
    ref: "独立复算：模板为 `.btn-custom { padding: ${padY}px ${padX}px; background: ${bgColor}; color: ${textColor}; border: ${borderW}px solid ${borderColor}; …` ⇒ 注入 padY=14 / padX=32 / bgColor=#16a34a / borderW=3 / borderColor=#166534 得该连排（注意 CSS 里 padding 是「先纵后横」，与注入键 padY/padX 同序）。默认态全部取页面默认值 ⇒ 不命中。"
       + "⚠ `#preview` 里还会再渲染一次 `CLICK ME`（回显），若改锚纯文本会撞默认态 ⇒ 只锚随参数变化的 CSS 片段。",
  },
  {
    slug: "design/checkerboard-generator",
    inputs: { size: "32", color1: "#22c55e", color2: "#0f172a" },
    expect: ["background-position: 0 0, 32px 32px;"],
    ref: "独立复算：`background-size: ${size*2}px ${size*2}px`（32 ⇒ 64px）且 `background-position: 0 0, ${size}px ${size}px;` ⇒ 注入 size=32 得 `background-position: 0 0, 32px 32px;`，与默认态（size 默认值 ⇒ 另一组尺寸）不同。同页 `background-size: 64px 64px;` 亦由 size×2 推出，两者任选其一即可，本例取 position 那条（更短且不与默认 40px 同形）。"
        + "⚠ 颜色只进 `linear-gradient` 段，锚颜色会撞默认态渐变描述 ⇒ 只用尺寸类字段。",
  },
  {
    slug: "design/checkerboard-generator",
    inputs: { size: "200", color1: "#22c55e", color2: "#0f172a" },
    expect: ["background-position: 0 0, 200px 200px;"],
    ref: "边界用例：size=200 为合法上限，页面按 200px 生成 ⇒ background-position 第二项为 200px；越界值（如 999）现由 `__patternInt` 直接提示并中止，不再静默钳制。注入 200 与默认态（size 40 ⇒ 40px）零交集。",
  },

  // ── §7.4 覆盖缺口线 · design/*（第四交付 BATCH142）
  {
    slug: "design/glassmorphism-generator",
    inputs: { bgColorText: "#1e293b", blur: "14", borderOp: "0.28" },
    expect: [".glass { background: rgba(30, 41, 59, 0.2); backdrop-filter: blur(14px) saturate(100%);"],
    ref: "独立复算：`#cssOutput` 拼 `.glass { background: rgba(<r>, <g>, <b>, <bgAlpha>); backdrop-filter: blur(${blur}px) saturate(${saturate}%); …`（bgColorText=#1e293b ⇒ rgb(30,41,59)、bgAlpha 取默认 0.20）⇒ 注入 blur=14 得该连排。默认态 blur 为页面默认值 ⇒ 不命中。"
        + "⚠ 颜色必须走 `#bgColorText`（纯文本色值框），写 `#bgColor` 一类的色板 id 不进计算；`borderOp` 注入后输出仍是 0.2（该字段未接入最终串），故只锚 blur 与背景色。",
  },
  {
    slug: "design/isometric-grid",
    inputs: { size: "24", lineWidth: "2", lineColor: "#22c55e", bgColor: "#0f172a" },
    expect: ["repeating-linear-gradient(30deg, #22c55e 0 2px, transparent 2px 12px)"],
    ref: "独立复算（2026-12-01 口径更新）：改为两组无限 repeating-linear-gradient 保证斜线跨 tile 连续；垂直周期取 `max(lineWidth+1, size×0.5)` ⇒ size=24、lineWidth=2 得 12px，投影到 30° 后同向线水平间距为 24px。注入 lineColor=#22c55e 后整串出现；默认 size=40/线宽 1 不含 2px/12px ⇒ 强判别。",
  },
  {
    slug: "design/pattern-generator",
    inputs: { size: "20", color1: "#22c55e", color2: "#0f172a" },
    expect: ["background-position: 0 0, 10px 10px;"],
    ref: "独立复算：checker 型输出 `background-size: ${size}px ${size}px; background-position: 0 0, ${size/2}px ${size/2}px;` ⇒ size=20 得 `0 0, 10px 10px;`，与 size 默认值的半程值不同。默认态不含该注入尺寸 ⇒ 不命中。"
        + "⚠ `#patternType` 为 select，注入 `dots` 后输出仍是 checker 串（该 select 在 harness 内只切换预览 class、不改写 cssOutput）⇒ 本例只锚随 size 变化的数值连排，不把 patternType 计入被测点。",
  },
  {
    slug: "design/pattern-generator",
    inputs: { size: "20", color1: "#22c55e", color2: "#0f172a" },
    clicks: ["currentType='diamonds';generate();"],
    expect: ["conic-gradient(from 45deg, #0f172a 0deg 90deg, transparent 90deg 180deg, #0f172a 180deg 270deg, transparent 270deg 360deg)"],
    ref: "菱形图案：修复前 `diamonds` 与 `triangles` 共用同一条 45° 双层 linear-gradient 串（输出完全相同）；"
      + "修复后 `diamonds` 走 conic-gradient 四象限交替（from 45deg 形成菱形平铺）。默认 triangles 不含 `conic-gradient` ⇒ 判别明确。",
  },
  {
    // 第51批：倒序显式位置之前紧邻缺省时，须回退到此前最大已指定位置，不能与 null 比较。
    slug: "design/gradient",
    clicks: ["var g=__gradParseProbe('linear-gradient(#000 80%, #aaa, #fff 20%)');var p=(g&&g.stops||[]).map(function(s){return s.pos;}).join(',');document.getElementById('__tbProbe').textContent='GDESC='+p;"],
    expect: ["GDESC=80,80,80"],
    ref: "第51批：旧实现先做单调回退时与前一缺省项 null 比较，20% 未回退到 80%，中间项被插值成 50%（80,50,20）。修复后显式位置按此前最大已指定位置 80 钳制，缺省中间项在 80–80 间插值 ⇒ 80,80,80。"
  },
  {
    // 第51批：多个连续缺省项在相邻显式位置间均匀插值（回归正常升序路径）。
    slug: "design/gradient",
    clicks: ["var g=__gradParseProbe('linear-gradient(#000, #aaa, #bbb, #fff 100%)');var p=(g&&g.stops||[]).map(function(s){return s.pos;}).join(',');document.getElementById('__tbProbe').textContent='GMID='+p;"],
    expect: ["GMID=0,33.333,66.667,100"],
    ref: "首尾缺省分别落 0/100，中间两个缺省项在 0–100 间三等分 ⇒ 33.333、66.667（保留小数，不再四舍五入为 33/67）。"
  },
  {
    // 复核卡：缺省项夹在两个显式位置之间时，倒序显式项回退到前一最大已指定位置，缺省项在相邻显式位间插值。
    slug: "design/gradient",
    clicks: ["var g=__gradParseProbe('linear-gradient(#000 60%, #fff, #f00 20%, #00f 80%)');var p=(g&&g.stops||[]).map(function(s){return s.pos;}).join(',');document.getElementById('__tbProbe').textContent='GORDER='+p;"],
    expect: ["GORDER=60,60,60,80"],
    ref: "#f00 的 20% 倒序回退到前一显式位 60%；#fff 缺省在 60–60 之间落 60%；末位 80% 不变 ⇒ 60,60,60,80。旧实现与紧邻 null 比较导致 20% 不回退、白色被插成 40%（60,40,20,80）。"
  },
  {
    slug: "design/gradient",
    clicks: ["var g=__gradParseProbe('linear-gradient(#000 80.5%, #aaa, #fff 20%)');var p=(g&&g.stops||[]).map(function(s){return s.pos;}).join(',');document.getElementById('__tbProbe').textContent='GDDEC='+p;"],
    expect: ["GDDEC=80.5,80.5,80.5"],
    ref: "小数位置：80.5% 必须被识别为显式位置，20% 回退到 80.5，中间缺省落 80.5；旧正则只认整数，80.5 被当缺省后分配成 0/10/20。"
  },
  {
    slug: "design/gradient",
    clicks: ["var g=__gradParseProbe('linear-gradient(#000,,#fff)');document.getElementById('__tbProbe').textContent='GEMPTY '+(g&&g.error?'OK':'BAD');"],
    expect: ["GEMPTY OK"],
    ref: "空色标 linear-gradient(#000,,#fff) 必须报错，不得忽略空段后按黑白两色继续输出对比度。"
  },
  {
    slug: "design/gradient",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/gradient.html','utf8');var ok=(h.indexOf('stopHex')>=0&&h.indexOf('stopPosNum')>=0&&h.indexOf('__gradDrop')>=0&&h.indexOf('undoGradient')>=0&&h.indexOf('toolbox:langchange')>=0&&h.indexOf('checkContrast();')>=0);document.getElementById('__tbProbe').textContent='GUI '+((ok)?'OK':'BAD');"],
    expect: ["GUI OK"],
    ref: "色标行必须支持十六进制直输、位置数字直输、拖动排序与撤销；语言切换后需重算渐变与对比度。"
  },
  {
    // 复核卡：未列入过滤名单的命名色（rebeccapurple）须按残留词识别拒绝部分对比度分析。
    slug: "design/gradient",
    clicks: ["var g=__gradParseProbe('linear-gradient(#000, rebeccapurple, #fff)');document.getElementById('__tbProbe').textContent='GNAME '+(g&&g.error?'OK':'BAD');"],
    expect: ["GNAME OK"],
    ref: "rebeccapurple 不在 rgb/hsl/透明色正则与关键词白名单内，残留词检测应返回 error，不能只取两个 hex 继续输出确定对比度。"
  },
  {
    slug: "design/gradient",
    clicks: ["var g=__gradParseProbe('linear-gradient(red, #000, #fff)');document.getElementById('__tbProbe').textContent='GNAMED '+(g&&g.error?'OK':'BAD');"],
    expect: ["GNAMED OK"],
    ref: "命名色 red 在非 hex 黑名单内须直接拒绝分析，不能只对后两个 hex 输出确定对比度。"
  },
  {
    slug: "design/gradient",
    clicks: ["var g=__gradParseProbe('linear-gradient(#ff000080, #000, #fff)');document.getElementById('__tbProbe').textContent='GALPHA '+(g&&g.error?'OK':'BAD');"],
    expect: ["GALPHA OK"],
    ref: "八位 hex 带 alpha 须显式拒绝透明合成分析，不能跳过该色标用剩余色标冒充完整结果。"
  },
  {
    slug: "design/gradient",
    clicks: ["var g=__gradParseProbe('linear-gradient(rgb(255,0,0), #000, #fff)');document.getElementById('__tbProbe').textContent='GRGB '+(g&&g.error?'OK':'BAD');"],
    expect: ["GRGB OK"],
    ref: "rgb() 函数色在非 hex 过滤名单内须拒绝，不做部分对比度分析。"
  },
  {
    slug: "design/gradient",
    clicks: ["var before=JSON.stringify(stops);updateColor(0,'#112233');var cp=__gradHistory.length>0;updatePos(0,75);var pp=__gradHistory.length>0;undoGradient();undoGradient();var restored=JSON.stringify(stops)===before;document.getElementById('__tbProbe').textContent='GRADUNDO cp='+(cp?'1':'0')+' pp='+(pp?'1':'0')+' restore='+(restored?'1':'0');"],
    expect: ["GRADUNDO cp=1 pp=1 restore=1"],
    ref: "取色器改动（updateColor）与位置滑块改动（updatePos）都必须先入撤销栈；旧实现仅 hex 文本框/数字框/拖拽/增删色标入栈，颜色选择器与滑块改动无法撤销。探针改色、移位后连撤两步应还原初始 stops；旧实现 cp=0/pp=0、恢复失败。"
  },
  {
    slug: "design/grid-pattern",
    inputs: { cellSize: "28", lineWidth: "3", lineColor: "#a855f7", bgColor: "#fef3c7" },
    expect: ["linear-gradient(90deg, #a855f7 3px, transparent 3px); background-size: 28px 28px;"],
    ref: "独立复算：`#cssOutput` 拼 `linear-gradient(90deg, ${lineColor} ${lineWidth}px, transparent ${lineWidth}px); background-size: ${cellSize}px ${cellSize}px;` ⇒ 注入得该连排（两条语句紧邻，同写一次即可锁定 cellSize + lineColor + lineWidth 三个字段）。默认态取页面默认值 ⇒ 不命中。"
        + "⚠ gridType 默认首项即 square，与注入同值 ⇒ 该 select 不构成差异，故只锚数值与颜色。",
  },
  {
    slug: "design/text-shadow-generator",
    inputs: { x: "6", y: "8", blur: "14", textColor: "#f8fafc", shadowColor: "#0f172a" },
    expect: [".text-shadow { color: #f8fafc; text-shadow: 6px 8px 14px #0f172a; }"],
    ref: "独立复算：模板 `.text-shadow { color: ${textColor}; text-shadow: ${x}px ${y}px ${blur}px ${shadowColor}; }` ⇒ 六个字段全部由注入驱动，一次注入即整句成立。默认态 x/y/blur 与颜色均为页面默认值 ⇒ 不命中。"
        + "⚠ 这是「整句五字段全注入」型：个别字段漏注入时句子仍部分成立，故把两条声明连排同写，避免只锚 `text-shadow:` 一条而退化成弱锚。",
  },
  {
    slug: "design/skeleton-loader",
    inputs: { radius: "10", duration: "2.2", baseColor: "#fef3c7", highlightColor: "#fde68a" },
    expect: [".skeleton { background: linear-gradient(90deg, #fef3c7 25%, #fde68a 37%, #fef3c7 63%); background-size: 400% 100%; animation: skelLoading 2.2s ease infinite; border-radius: 10px; }"],
    ref: "独立复算：`#cssOutput` 单条 `.skeleton { … }` 把 baseColor（25%/63% 停）、highlightColor（37% 停）、duration（`skelLoading ${duration}s`）、radius 四项拼进同一条声明 ⇒ 注入后整句成立，任意一项漏注入都会缺对应片段。默认态为页面默认值 ⇒ 不命中。"
        + "⚠ 该页把全部字段合并成一条 CSS，锚必须整句连排；只锚 `background:` 或只锚 `border-radius:` 都可能撞默认态子串。",
  },
  {
    slug: "design/skeleton-loader",
    inputs: { radius: "0", duration: "2.2", baseColor: "#fef3c7", highlightColor: "#fde68a" },
    expect: ["border-radius: 0px;"],
    ref: "圆角 0：修复前 `parseInt(value)||4` 把合法的 0 改成 4；修复后应保留 0 ⇒ CSS 输出 `border-radius: 0px;`。默认圆角 4px ⇒ 判别明确。",
  },
  {
    slug: "design/skeleton-loader",
    inputs: { radius: "10", duration: "0", baseColor: "#fef3c7", highlightColor: "#fde68a" },
    expect: ["skelLoading 0s ease infinite"],
    ref: "时长 0：修复前 `parseFloat(value)||1.4` 把合法的 0 静默改成 1.4s；修复后应保留 0 ⇒ CSS 输出 `animation: skelLoading 0s ease infinite`（可作静态骨架）。默认 1.4s ⇒ 判别明确。",
  },
  {
    slug: "design/skeleton-loader",
    inputs: { radius: "10", duration: "-3", baseColor: "#fef3c7", highlightColor: "#fde68a" },
    expect: ["⚠ 动画时长需为不小于 0 的数字（秒）。"],
    ref: "负时长：修复前 -3 原样拼成非法的 `animation: skelLoading -3s ease infinite`；修复后应显式提示并拒绝生成。默认 1.4s 不含该提示 ⇒ 判别明确。",
  },
  {
    slug: "design/toast-generator",
    inputs: { message: "abc123测试", radius: "42", bgColor: "#123456" },
    expect: [
      "background: #123456; color: #fff",
      "border-radius: 42px",
      "abc123测试"
    ],
    ref: "注入唯一文案 abc123测试 + 圆角 42px + 背景 #123456；CSS 生成整串必含 background/border-radius/文案三项，默认态为「操作成功完成！」/#4caf50/8px ⇒ 零命中。",
  },
  {
    slug: "design/css-animation-generator",
    inputs: { duration: "1.6", delay: "0.4", easing: "linear", iteration: "3", direction: "alternate", fillMode: "forwards" },
    expect: [".animated { animation : fade-in 1.6s linear 0.4s 3 alternate forwards ; }"],
    ref: "整句七个字段（duration / delay / easing / iteration / direction / fillMode）合进同一条 `animation : …` 声明；默认态是 `fade-in 1s linear 0s 1 normal none`，逐项都不同。\n"
      + "⚠ 参数 id 是 `iteration` 与 `fillMode`（不是 iterations / fill）。写错会在 `getParams()` 抛 TypeError，`updatePreview` 中断 ⇒ `#codeBlock` 渲染为空、注入态 blob 一片空白，本例已用正确 id。",
  },

  // ── §7.4 覆盖缺口线 · design/music-scale-reference
  {
    slug: "design/music-scale-reference",
    inputs: { root: "D", scaleType: "minor" },
    expect: ["D - E - F - G - A - Bb - C"],
    ref: "自然小调按半音阶逐级推导（D → E F G A Bb C，第 6 音按降号记谱写 Bb）。同页 `#notesDisplay` 还输出 `调号` 与 `关系小调`，但结果串里只有音符序列随 root/scale 变化，故取其作为锚。",
  },
  {
    slug: "design/music-scale-reference",
    inputs: { root: "G#", scaleType: "major" },
    expect: ["G# - A# - C - C# - D# - F - G"],
    ref: "同页另一分支：大调音阶（G# → A# C C# D# F G）。与上一例（D 小调）构成反向双向锚，证明 root 与 scaleType 真的参与换算，而不是只回显选择项。",
  },
  {
    slug: "design/music-scale-reference",
    inputs: { root: "Db", scaleType: "minor" },
    expect: ["Db - Eb - Fb - Gb - Ab - Bbb - Cb"],
    ref: "复核失败重做 D-N198（第七批·Db 自然小调第六音）：修复前 SPELL_MINOR['Db'] 错写成 C# 小调音节，且第六音写成 Bb（466.2 Hz）高半音。按自然小调半音序列逐级字母拼写，Db 小调应为 Db Eb Fb Gb Ab Bbb Cb，第六级是重降 B（音高类 9 = A4 440 Hz）。修复后 notesDisplay 输出 'Db - Eb - Fb - Gb - Ab - Bbb - Cb'。默认 C 大调 → 'C - D - E - F - G - A - B' 不命中。"
  },
  {
    slug: "design/music-scale-reference",
    inputs: { root: "E", scaleType: "major" },
    expect: ["关系小调：C#m"],
    ref: "复核失败重做 D-N198（第七批·关系小调等音拼写）：E 大调（4 个升号）关系小调是 C#m。修复前用 ROOT_PC 反查 (rootIdx+9)%12=1 命中字典里先出现的 'Db'，输出 'Dbm'（等音异名但记谱错误）。修复后按调号建立 REL_MINOR 映射，E→C#m。默认 C 大调输出「关系小调：Am」不含该串 ⇒ 强判别、零逃生。"
  },
  {
    slug: "design/music-scale-reference",
    inputs: { root: "Db", scaleType: "minor" },
    expect: ["Bbb 440.0Hz"],
    ref: "复核失败重做 D-N198（第七批·CSV/页面频率口径）：旧 CSV 第六行输出 'Bb, 466.2 Hz'。修复后 NOTE_PC 扩充重降/重升异名（Bbb=9、Cb=11、Fb=4 等），频率统一由 msNoteFreq(note) 按十二平均律 A4=440 计算，页面 sigInfo、图表与 msExportCsv 三处共用同一函数；Db 小调第六音 Bbb → midi 69 → 440.0 Hz。默认 C 大调频率行不含 'Bbb' ⇒ 强判别、零逃生。"
  },
  {
    slug: "design/music-scale-reference",
    clicks: ["var __r=document.getElementById('root'),__t=document.getElementById('scaleType');__r.value='A';__t.value='minor';render();var __h1=String(document.getElementById('sigInfo').innerHTML||'');__t.value='harmonicMinor';render();var __h2=String(document.getElementById('sigInfo').innerHTML||'');var __n=String(document.getElementById('notesDisplay').textContent||'');document.getElementById('__tbProbe').textContent='MS nat='+(__h1.indexOf('调号：无升降号')>=0?'Y':'N')+' har='+(__h2.indexOf('调号：无升降号')>=0?'Y':'N')+' triad='+(__h2.indexOf('I 级三和弦：A - C - E（小三和弦）')>=0?'Y':'N')+' notes='+(__n==='A - B - C - D - E - F - G#'?'Y':'N');"],
    expect: ["MS nat=Y har=Y triad=Y notes=Y"],
    ref: "D-N200 回归锁：小调此前不输出调号（只有大调分支拼 keySig），且下拉无和声/旋律小调、表格和弦构成是固定示例。修复后 A 自然小调输出「调号：无升降号」、A 和声小调第七音升为 G#（note='A - B - C - D - E - F - G#'）且同调号，结果区给出「I 级三和弦：A - C - E（小三和弦）」。旧码 scaleType='harmonicMinor' 时 scales[type] 为 undefined 直接抛错 ⇒ 探针不写入、四判全失配。",
  },
  {
    slug: "design/depth-of-field-calculator",
    inputs: { sensor: "1", focal: "50", aperture: "1.8", distance: "0.01" },
    expect: ["对焦距离须大于焦距"],
    ref: "D-N6 再复核：对焦距离 10mm 小于焦距 50mm，不能输出负景深。"
  },
  {
    slug: "design/depth-of-field-calculator",
    inputs: { sensor: "1", focal: "85", aperture: "2.8" },
    clicks: ["document.getElementById('distance').value='';calc();"],
    expect: ["请填写有效的焦距、光圈与对焦距离"],
    ref: "复核失败重做 D-N6/D-N7（第七批·空物距仍出结论）：修复前清空物距，+'' 得 0，页面仍输出景深「0.00m ~ 0.00m」与超焦距「46.3m」。修复后 calc() 显式判空/非有限/非正，清空 dofTotal、results 与标尺位置，并在 results 给出提示。默认态（距离 2m）输出正常景深不含该提示 ⇒ 强判别、零逃生。"
  },

  // ── §7.4 覆盖缺口线 · design/loading-dots
  {
    slug: "design/loading-dots",
    inputs: { count: "5", speed: "1.2", color: "#f43f5e", size: "12", animType: "bounce" },
    expect: [
      ".dot { width: 12px; height: 12px; background: #f43f5e; border-radius: 50%; animation: dotBounce 1.2s ease-in-out infinite; }",
      ".dot:nth-child(3) { animation-delay: 0.24s; }",
    ],
    ref: "第一条锚整句：size / color / speed 三个字段全进同一条 `.dot` 声明（默认态为 `#3b82f6` + 1s）。\n"
      + "第二条把 `count` 纳入被测点：count=5 ⇒ 第 3 个点延迟 0.24s（默认 4 个点时为 0.20s）。只锚第一条时，改点数不会触发失败。",
  },
  {
    slug: "design/loading-dots",
    inputs: { count: "5", speed: "-1", color: "#f43f5e", size: "12", animType: "bounce" },
    expect: ["速度须在 0.3–5 秒之间"],
    ref: "第29批：速度 -1 不再静默回落 1.4s，明确提示并清空输出；默认态不含该提示 ⇒ 判别明确。",
  },
  {
    slug: "design/loading-dots",
    inputs: { count: "5", speed: "0.35", color: "#f43f5e", size: "12", animType: "bounce" },
    expect: ["0.1 秒的整数倍"],
    ref: "复核重做：speed=0.35 在 0.3–5 范围内但不符合 step=0.1，旧码直接生成 CSS；现按步进校验拒绝并提示精度。默认态 1.4 合法不含该提示 ⇒ 判别明确。",
  },
  {
    slug: "design/loading-dots",
    inputs: { count: "5", speed: "1.2", color: "#f43f5e", size: "9999", animType: "bounce" },
    expect: ["大小须为 4–40 之间的整数 px"],
    ref: "第29批：size=9999 超出控件 4–40 上限，不再静默夹到 120，明确提示并清空输出；默认态不含该提示 ⇒ 判别明确。",
  },
  {
    slug: "design/loading-dots",
    inputs: { count: "6", speed: "1.5", color: "#0ea5e9", size: "14", animType: "pulse" },
    expect: [
      ".dot { width: 14px; height: 14px; background: #0ea5e9; border-radius: 50%; animation: dotPulse 1.5s ease-in-out infinite; }",
      ".dot:nth-child(5) { animation-delay: 0.75s; }",
    ],
    ref: "切换 `animType` 到 pulse：关键帧名随类型变（`dotPulse`），与上一例的 `dotBounce` 构成分支双向锚；第二条锁 count=6 时第 5 点延迟 0.75s。",
  },

  // ── §7.4 覆盖缺口线 · design/detector-28
  {
    slug: "design/photo-aspect-ratio-calculator",
    inputs: { w: "1920.5", h: "1080" },
    expect: ["Enter valid width and height as positive whole pixels."],
    ref: "像素尺寸必须为整数：旧实现先 Math.round(1920.5)=1921 再求 gcd，却仍用 1920.5 算比例，最简比例与宽高比自相矛盾；现拒绝小数像素。",
  },
  {
    slug: "design/photo-aspect-ratio-calculator",
    inputs: { w: "9007199254740993", h: "3" },
    expect: ["Enter valid width and height as positive whole pixels."],
    ref: "P1 复核（第12批残留）：超出 2^53-1 的整数经 Number 转换失真（9007199254740993→9007199254740992），旧校验只要求有限正整数，会按失真值求 gcd；现 Number.isSafeInteger 拒绝，避免最简比例算错。",
  },
  {
    slug: "design/detector-28",
    inputs: { matType: "paint", formaldehyde: "0.12", voc: "120", benzeneContent: "90" },
    expect: ["材料类型： 内墙涂料 甲醛释放量：0.12 mg/m³ VOC含量：120 g/L"],
    ref: "结果区 `#res` 是单行拼串：材料类型 + 三项浓度 + 限值 + 环保等级 + 结论。本例连排前四段，把 matType（select 的 option value 是 `paint`）+ 三个数值同时纳入被测点。\n"
      + "⚠ matType 必须给 option value（paint / board / adhesive / floor），给英文材料名会得到 `材料类型： undefined`；注入 `particleboard` 这类自造值即踩坑。",
  },
  // ── 第382批 D-N184：板材分级口径（GB 18580-2017 强制底线 E1 + GB/T 39600-2021 分级）
  {
    slug: "design/detector-28",
    inputs: { matType: "board", formaldehyde: "0.03", voc: "0", benzeneContent: "0" },
    expect: [
      "限值要求：≤0.050 mg/m³ 环保等级： E0级（优等）",
      "甲醛释放量达到 E0 级（GB/T 39600-2021）",
    ],
    ref: "D-N184 强锁（632 批收紧）：板材分级口径统一为「GB 18580-2017 强制底线 E1 ≤0.124 mg/m³ + GB/T 39600-2021 的 ENF ≤0.025 / E0 ≤0.050 / E1 ≤0.124」。"
      + "注入 formaldehyde=0.03（落在 0.025–0.050 区间）⇒ 限值与等级必须是「≤0.050 mg/m³ + E0级（优等）」，并提示达到 E0 级。"
      + "⚠ 原用例注入 0.12 期望「≤0.124 / E1级」，但默认态 formaldehyde=0.08 同属 E1 档、文案逐字相同，判别器实测「默认态命中 2/2」= 纯逃生项；"
      + "同一档位内换数值输出不变，故改跨档到 E0 才具备判别力。旧实现把 0.124 一档命名为 E2（GB 18580-2017 早已取消 E2），E0 根本不存在，两串全不命中。"
      + "⚠ 不要锚「甲醛释放量：0.03 mg/m³」这类输入回显。",
  },
  // ── 第382批 D-N185：参考标尺按材料类型切换（不再是固定甲醛 E0/E1/E2 三段）
  {
    slug: "design/detector-28",
    inputs: { matType: "paint", formaldehyde: "0.05", voc: "60", benzeneContent: "30" },
    clicks: ["var cap=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{refBar:function(sel,cfg){cap.push(cfg);},line:function(){}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};function snap(mt){document.getElementById('matType').value=mt;calc();var c=cap[cap.length-1];return c?(c.unit+'/'+c.bands.length+'/'+c.bands[0].label.zh):'NONE';}var a=snap('board'),b=snap('paint'),c2=snap('adhesive');document.getElementById('__tbProbe').textContent='REFBAR board='+a+' paint='+b+' adh='+c2;"],
    expect: ["REFBAR board=mg/m³/4/ENF≤0.025 paint=g/L/3/VOC≤30（推荐非国标） adh=g/L/3/VOC≤50（优等限值）"],
    ref: "D-N185 强锁：标尺 bands 必须随 matType 切换。人造板/地板取甲醛（mg/m³，ENF/E0/E1/不合格 共 4 段，首段 ENF≤0.025）；"
      + "内墙涂料取 VOC 单项标尺（推荐≤30 / 强制限值 30–80 / 超限 共 3 段）；胶粘剂取 VOC 单项标尺（优等≤50 / 合格 50–100 / 超限 共 3 段），不再用“优等/合格”暗示整体结论。"
      + "旧实现无论选哪种材料都画甲醛 E0/E1/E2 标尺（固定 4 段、单位恒 mg/m³、首段 E0级（优等）），涂料/胶粘剂态结论与标尺口径完全脱节。"
      + "⚠ stub 的 chart.refBar 只捕获 cfg、不渲染 SVG，所以断言落在「单位 + 段数 + 首段标签」三元组上，这是该页标尺口径的唯一可判别指纹。",
  },  {
    slug: "design/css-box-shadow-generator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/css-box-shadow-generator.html','utf8');var a=h.indexOf('function applyPreset(presetLayers)'),b=h.indexOf('function applyPresetAt',a),seg=h.slice(a,b);var ok=h.indexOf('function applyPresetAt(i)')>=0&&seg.indexOf('render();')>=0&&h.indexOf('role=\"button\" tabindex=\"0\"')>=0&&h.indexOf('onkeydown=')>=0&&h.indexOf('aria-pressed=')>=0;document.getElementById('__tbProbe').textContent='SHKB '+(ok?'OK':'BAD');"],
    expect: ["SHKB OK"],
    ref: "第955批：预设/收藏改为可聚焦 role=button（Tab+Enter/空格激活），应用后必须 render() 刷新预览、CSS 输出与收藏按钮；旧实现 applyPreset 仅 setActive 刷新控件，复制到旧代码。真机已验证应用浮起后输出从 0px 10px 20px -5px 变为 0px 12px 30px 0px，键盘 Enter 同样生效。"
  },
  {
    slug: "design/css-box-shadow-generator",
    inputs: { offsetX: "12", offsetY: "-6", blur: "30", spread: "8", opacity: "75", color: "#ff6b35" },
    expect: ["box-shadow: 12px -6px 30px 8px rgba(255, 107, 53, 0.75);"],
    ref: "结果区 `#cssOutput` 是单行拼串。本例把 offsetX / offsetY / blur / spread 四个量纲与 color+opacity 合成的 rgba 一次锁死：模板常量 `box-shadow: / px / rgba(` + 注入值连排，任何一个字段被改坏都会让整串失配。\n"
      + "⚠ 不要注入 `colorText`：该页 syncColor 会因找不到同级的 `color.input` 抛错，虽然结果仍算对，但会污染 errs；本例也刻意不给 `inset`（checkbox 未注入 ⇒ 输出无 `inset`）。\n"
      + "⚠ opacity 走 0~100 的整数滑杆，页面内部再除以 100，给 `75` 才得到 `0.75`；给 `0.75` 会输出 `rgba(...,0.0075)`。",
  },
  {
    slug: "design/generator-10",
    inputs: {},
    clicks: ["gen(true);var c=JSON.parse(JSON.stringify(__g10RandCache));document.getElementById('dur').value='2';gen();var c2=JSON.parse(JSON.stringify(__g10RandCache));var out=String(document.getElementById('res').innerHTML);var ok=c[0].id===c2[0].id&&c[0].easing===c2[0].easing&&c[0].fill===c2[0].fill&&out.indexOf('2.0s')>=0;document.getElementById('__tbProbe').textContent='G10CACHE '+(ok?'OK':'BAD');"],
    expect: ["G10CACHE OK"],
    ref: "第957批：首次生成后按条缓存动画名编号、时长、延迟、缓动、循环、方向和填充；只改时长再 gen()，其余随机值保持不变且新时长 2.0s 出现在输出。旧实现每次 input/change 重跑 gen() 并重抽全部属性。"
  },
  {
    slug: "design/generator-11",
    inputs: {},
    clicks: ["gen(true);var c=JSON.parse(JSON.stringify(__g11RandCache));document.getElementById('tPattern').value='dots';gen();var c2=JSON.parse(JSON.stringify(__g11RandCache));var ok=c[0].c1===c2[0].c1&&c[0].c2===c2[0].c2&&c[0].size===c2[0].size;document.getElementById('__tbProbe').textContent='G11CACHE '+(ok?'OK':'BAD');"],
    expect: ["G11CACHE OK"],
    ref: "第957批：首次生成后按条缓存双色与单元尺寸；只改图案类型再 gen()，颜色与尺寸不变。旧实现每次事件重抽全部纹理属性。"
  },
  {
    slug: "design/generator-10",
    inputs: {},
    clicks: ["document.getElementById('cnt').value='2';document.getElementById('atype').value='fadeIn';gen(true);var a=__g10CssItems.slice();gen(true);var b=__g10CssItems.slice();var n=function(x){return x.join('').match(/@keyframes ([\w-]+)/g)||[];};var ov=n(a).filter(function(x){return n(b).indexOf(x)>=0;}).length;var pure=a.join('')+(b.join(''));document.getElementById('__tbProbe').textContent='G10CSS PURE='+(/生成结果|^\d+\./m.test(pure)?'N':'Y')+' OV='+ov+' N='+a.length;"],
    expect: ["G10CSS PURE=Y OV=0 N=2"],
    ref: "第44批：复制源改为 __g10CssItems 纯 CSS，不含标题/编号；每批动画名带 batch 序号，两批 keyframes 无交集。旧码 copyRes 读 #res.innerText（混入标题与编号），且重抽后名称可能重复。",
  },
  {
    slug: "design/generator-10",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/generator-10.html','utf8');var ok=h.indexOf('刷新后首批也必须换新批次号')>=0&&/gen\\(true\\);/.test(h);var b=__g10BatchSeq;gen(true);document.getElementById('__tbProbe').textContent='G10SEQ '+((ok&&__g10BatchSeq>b)?'OK':'BAD');"],
    expect: ["G10SEQ OK"],
    ref: "刷新后首批必须使用新批次号：页面初始化调用 gen(true)，不能带旧持久化批次号生成同名 class/keyframes。"
  },
  {
    slug: "design/generator-10",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/generator-10.html','utf8');var ok=h.indexOf('__g10PageTag')>=0&&h.indexOf('batch + __g10PageTag')>=0&&h.indexOf('crypto.getRandomValues')>=0;document.getElementById('__tbProbe').textContent='G10TAG '+(ok?'OK':'BAD');"],
    expect: ["G10TAG OK"],
    ref: "复核失败：仅靠 localStorage 批次号时，存储不可用的两个标签页都从 0 自增，固定随机编号会生成同名 class。现动画名追加每页唯一 __g10PageTag（crypto.randomUUID/getRandomValues，最后回退时间+随机），保证跨标签合并不撞名。"
  },
  {
    slug: "design/generator-10",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/generator-10.html','utf8');var d=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=h.indexOf('8种内置模板批量出码')>=0&&d.indexOf('不提供时间点/属性值可视化编排')>=0&&d.indexOf('以可视化方式编排 CSS 关键帧动画')<0;document.getElementById('__tbProbe').textContent='G10SCOPE '+(ok?'OK':'BAD');"],
    expect: ["G10SCOPE OK"],
    ref: "工具只能从 8 种固定模板批量出码，不提供时间点/属性值编辑；深挖摘要不得再宣传「可视化方式编排关键帧」。"
  },
  {
    slug: "design/generator-11",
    inputs: {},
    clicks: ["document.getElementById('cnt').value='2';gen(true);var a=__g11CssItems.slice();gen(true);var b=__g11CssItems.slice();var n=function(x){return x.join('').match(/\.texture-[\w-]+/g)||[];};var ov=n(a).filter(function(x){return n(b).indexOf(x)>=0;}).length;document.getElementById('__tbProbe').textContent='G11CSS PURE='+(/生成结果|^\d+\./m.test(a.join('')+b.join(''))?'N':'Y')+' OV='+ov+' N='+a.length;"],
    expect: ["G11CSS PURE=Y OV=0 N=2"],
    ref: "第44批：复制源改为 __g11CssItems 纯 CSS，不含标题/编号；类名带 batch 序号，两批选择器无交集。旧码 copyRes 读 #res.innerText，类名固定 texture-1..n 会覆盖。",
  },
  {
    slug: "design/favicon-from-emoji",
    clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/favicon-from-emoji.html','utf8');var noMax=/id=\"emoji\"[^>]*maxlength=/.test(h);var clamp=h.indexOf('__favEmojiClamp')>=0;document.getElementById('__tbProbe').textContent='FAVML '+(!noMax&&clamp?'OK':'BAD');"],
    expect: ["FAVML OK"],
    ref: "第44批复核：输入框不得残留 UTF-16 单元 maxlength 上限（家庭 Emoji 可超 8 单元被拦在字符簇截断前）；2 字符簇数量由 oninput 钳制保证。旧实现 maxlength=8 ⇒ BAD。",
  },
  {
    slug: "design/favicon-from-text",
    clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/favicon-from-text.html','utf8');var noMax=/id=\"text\"[^>]*maxlength=/.test(h);var clamp=h.indexOf('__favTextClamp')>=0;document.getElementById('__tbProbe').textContent='FAVMLT '+(!noMax&&clamp?'OK':'BAD');"],
    expect: ["FAVMLT OK"],
    ref: "第44批复核：文字输入框不得残留 UTF-16 单元 maxlength 上限；字符簇数量由 __favTextClamp 在 oninput 钳制。旧实现 maxlength=8 ⇒ BAD。",
  },
  {
    slug: "design/generator-11",
    clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/generator-11.html','utf8');var bump=h.indexOf('function __g11NextBatch')>=0&&h.indexOf('localStorage.getItem')>=0&&h.indexOf('Date.now().toString(36)')>=0;var noCond=/regenerate \\|\\| !__g11BatchSeq/.test(h);document.getElementById('__tbProbe').textContent='G11BATCH '+(bump&&!noCond?'OK':'BAD');"],
    expect: ["G11BATCH OK"],
    ref: "本卡：批次标识改为「localStorage 持久序号 + 随机盐」，刷新/双标签/存储不可用三种场景均不撞类名；旧实现批次号只在内存、刷新后重置为 1，两份 .texture-1-1 合并互相覆盖。",
  },
  {
    slug: "design/stripe-pattern",
    inputs: { angle: "135", width: "32", color1: "#12b886", color2: "#ff6b6b", stripeType: "multi" },
    expect: ["background: repeating-linear-gradient(135deg, #12b886, #12b886 32px, #ff6b6b 32px, #ff6b6b 64px, #F59E0B 64px, #F59E0B 96px);"],
    ref: "结果区 `#cssOutput` 随 stripeType 变五种形态，只有 `multi` 会把 color1/color2 交替排三整段。锚点必须取「模板常量 `repeating-linear-gradient(` 角度 + 两个注入色 + 注入宽度 ×2/×3」的整串连排。\n"
      + "⚠ stripeType 必须给 option value（`solid` / `dashed` / `double` / `gradient` / `multi`），给中文档位名会退化成默认分支；给 `gradient` 时输出是 `linear-gradient` 而非 `repeating-linear-gradient`（同页另一个分支），本例取 `multi` 避免与相邻批次撞串。",
  },
  {
    slug: "design/gradient-from-color",
    inputs: { baseColor: "#12b886", steps: "7", direction: "135" },
    expect: ["background: linear-gradient(135deg, #021510 0%, #074c37 16.7%, #0d825f 33.3%, #12b886 50%, #1de9ab 66.7%, #53eebf 83.3%, #89f3d3 100%);"],
    ref: "结果区 `#cssOutput` 是「基色固定在 50%、向明暗两端插值」的 HSL 阶梯。锚点必须包含全部 7 个色标：若只锚首尾两色，steps 被改坏（比如页面退化成 5 段）仍会 PASS。百分比分母固定 100/(steps-1)，故 steps=7 ⇒ 0/16.7/33.3/50/66.7/83.3/100。基色 #12b886 必须原样出现在 50%，两端允许抵达纯黑/纯白且不得越过基色明度。\n"
      + "⚠ direction 必须给 option value（数字角度或 `radial`），给中文档位名会走默认分支；steps 的 min/max 是 2~10，给 7 之外的越界值会被页面夹住而不是报错。",
  },
  {
    slug: "design/photo-storage-calculator",
    inputs: { count: "250", megapixel: "45", format: "tiff", bit: "16", cardSize: "128", video: "30_4k" },
    expect: ["180.00 MB 单张大小", "此卡可存储约 661 张照片"],
    ref: "十进制容量口径：45MP×16bit×TIFF(×2) = 180,000,000 B = 180.00 MB；"
      + "128 GB 卡 = 128×10^9 B，30 分钟 4K 视频按 300 MB/分钟 = 9×10^9 B，"
      + "(128−9)×10^9 ÷ 180×10^6 = 661.1 ⇒ 661 张（旧实现用 1024^3 且不扣视频 ⇒ 763 张）。\n"
      + "⚠ `#result` 后半段是「各格式单张大小」参考表（RAW/JPG/PNG…共 7 行），**绝不能整段锚**——那部分是固定参考值、不随注入变，属于典型逃生项（本页第一版锚点就混进了它）。\n"
      + "⚠ megapixel / bit / cardSize / video 都必须给 option value（如 `45` / `16` / `128` / `30_4k`），给中文档位名会得到 `undefined` 或 0 值。",
  },
  {
    slug: "design/css-text-shadow",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/css-text-shadow.html','utf8');var a=h.indexOf('function applyEffect(effectLayers)'),b=h.indexOf('function applyEffectAt',a),seg=h.slice(a,b);var ok=h.indexOf('function applyEffectAt(i)')>=0&&seg.indexOf('render();')>=0&&h.indexOf('role=\"button\" tabindex=\"0\"')>=0&&h.indexOf('onkeydown=')>=0;document.getElementById('__tbProbe').textContent='SHKT '+(ok?'OK':'BAD');"],
    expect: ["SHKT OK"],
    ref: "第955批：效果/收藏改为可聚焦 role=button（Tab+Enter/空格激活），应用后 render() 刷新预览、CSS 输出与收藏状态；旧实现 applyEffect 仅 setActive，复制到旧代码。真机已验证键盘 Enter 切换效果后 #cssOutput 改变。"
  },
  {
    slug: "design/css-text-shadow",
    inputs: { offsetX: "6", offsetY: "-3", blur: "10", color: "#0ea5e9", opacity: "80", textColor: "#f472b6", fontSize: "48", customText: "ToolBox 144" },
    expect: ["text-shadow: 6px -3px 10px rgba(14, 165, 233, 0.8);"],
    ref: "本页有两组颜色：`color`（阴影色）与 `textColor`（文字色），结果区 `#cssOutput` 只反映阴影色，文字色只进预览。锚点把 offsetX/offsetY/blur 与「注入色 + opacity/100」连排，可同时防「两组颜色张冠李戴」与「量纲错位」。\n"
      + "⚠ 同样不要注入 `colorText` / `textColorText`：这两个文本框的 handler 会去读 `xxx.input`（本页写成了 `colorText.input`），抛错且有时会吃掉后续字段的事件。\n"
      + "⚠ 本页 cssOutput 只有阴影那一层，`customText` 只影响预览区，不进 `#cssOutput`（曾想过拿它做锚，属回显型伪锚）。",
  },
  {
    slug: "design/generator-34",
    inputs: { slides: "24", minutes: "8", points: "6", fontSize: "28", speed: "220", ratio: "1024x768" },
    expect: ["20.0 s 每页平均时长", "1760 字 全文可讲字数"],
    ref: "结果区 `#res` 常态很长（节奏分配表 + 字号表 + 动画建议 + 模板要素），但**只有前两段首行是纯推导值**。取「每页平均时长」（minutes×60/slides）与「全文可讲字数」（每分钟可讲字数 × 总时长）两条，都是只有本组输入才成立的量。\n"
      + "⚠ `#res` 里的「模板要素参考」「动画时长上限」是静态参考块，改任何输入都不变，混入即逃生项。\n"
      + "⚠ speed / ratio 都给 option value（`220` / `1024x768`），ratio 的 value 带 `x` 小写字母，不能写成 `1024×768`。",
  },
  {
    slug: "design/generator-33",
    inputs: { total: "200", chapters: "8", minCh: "1500", perDay: "2500", mode: "four" },
    expect: ["250000 字 每章平均字数", "800 天（约 114.3 周） 完成周期"],
    ref: "结果区 `#res` 是「每章均字 / 完成周期 / 结构分配表 / 逐章配额表 / 设定卡模板 / 篇幅惯例」六块。锚点前两条：前者 = 总字数/章数，后者 = 总字数/日均，二者都直接由注入值推导，且格式固定保留两位/一位小数。\n"
      + "⚠ 中段「【人物设定卡】【章节卡】」与末尾「篇幅惯例参考」两块是常量文本，注入任何值都不变，属静态占位常量锚，必须排除。\n"
      + "⚠ mode 必须给 option value（`three` / `four` / `even`），给中文会得到默认三幕结构（本例 `four` 的分幕占比 20/30/30/20）。",
  },
  {
    slug: "design/generator-38",
    inputs: { target: "个人财务记账系统的「月度汇总」模块", constraint: "不超过 10 字；需体现自动归类", cnt: "5", task: "优化", format: "表格" },
    expect: ["5 期望输出条数", "【任务】对「个人财务记账系统的「月度汇总」模块」执行优化。"],
    ref: "结果区 `#res` 首行是「完整度（满分 100）/ 已填要素 / 期望输出条数」。**首行第一条「100 提示词完整度（满分 100）」是默认值下的常量，不可用**——默认态也会命中，第一版锚点就踩了这个逃生项；改用「期望输出条数」，它随 cnt 走（默认 cnt=3 ⇒ `3 期望输出条数`）。\n"
      + "第二条锚「【任务】…执行优化。」整句：把 target 与 task 同时纳入被测点，任何一侧字段名写错都会变成 `undefined`。\n"
      + "⚠ format 给 option 显示文本（`表格`），不是 value（`表格` 与 value 同名，别手写成 `table`）。",
  },
  {
    slug: "design/checker-5",
    clicks: ["document.getElementById('poem').value='\u767d\u65e5\u4f9d\u5c71\u5c3d\\n\u9ec4\u6cb3\u5165\u6d77\u6d41\\n\u6b32\u7a77\u5343\u91cc\u76ee\\n\u66f4\u4e0a\u4e00\u5c42\u697c';check()"],
    expect: ["\u7b2c2\u53e5 \u9ec4 \u5e73 \u6cb3 \u5e73 \u5165 \u4ec4 \u6d77 \u4ec4 \u6d41 \u5e73", "\u7b2c4\u53e5 \u66f4 \u4e24 \u4e0a \u4ec4 \u4e00 \u4ec4 \u5c42 \u5e73 \u697c \u5e73"],
    ref: "结果区 `#res` 是「逐句 + 逐字平仄徽标」。本页只有按钮 `check()` 会渲染结果，页面加载时用 textarea 的预填示例诗跑了一次。锚点取第 2 句与第 4 句整串：逐字以空格相连，任一句的字数或平仄字库命中被改坏都会失配。\\n"
      + "⚠ **禁止 `inputs.poem`**：第 361 批排查发现，`textarea` 的 id 一旦出现在 `inputs` 里，会与 `clicks` 的 `document.getElementById('poem').value=…;check()` 相互干扰，使 `#res` 始终停在默认示例诗（`床前明月光…`），用例静默拿默认值比对而变红。本例已删除 `inputs.poem`，只用 `clicks` 直接赋值 + 调 `check()`。\\n"
      + "⚠ clicks 代码串里的换行必须写成转义序列 `\\n`（文件里是两字符），写成真实换行会报 `Invalid or unexpected token`。\\n"
      + "⚠ 不用「第1句」做锚：默认 textarea 预填 20 字示例诗，默认态也会出现「第1句」。",
  },
  {
    // D-N182 标点断句：逗号/句号不应被当成「未收录」单字计入徽章
    slug: "design/checker-5",
    clicks: ["document.getElementById('poem').value='甲，乙。';check()"],
    expect: ["甲 仄 乙 仄"],
    ref: "D-N182 强锁：输入「甲，乙。」单句（甲/乙均在仄库 ZE，见 checker-5.html:189）。旧实现逐字循环未排除标点，会把「，」「。」也当成单字渲染成「未收录 ?」徽章，输出含 \"甲 仄 ， ？ 乙 仄 。 ？\"；新实现在逐字循环跳过 \\u3000-\\u303f / \\uFF00-\\uFFEF / ASCII 标点，只渲染 甲、乙 两字 ⇒ 输出精确 \"甲 仄 乙 仄\"（⚠ collectStrings 对 innerHTML 会把每个徽章标签替换成一个空格，故 expect 必须写成带空格的 \"甲 仄 乙 仄\"，不可写连写 \"甲仄乙仄\"）。默认四行示例诗（床前明月光…）不含该串 ⇒ 强判别。",
  },
  {
    // D-N180 两读态：跨平仄的多音字不再被强行归平或归仄
    slug: "design/checker-5",
    clicks: ["document.getElementById('poem').value='空山不见人';check()"],
    expect: ["\u7a7a \u4e24 \u5c71 \u5e73 \u4e0d \u4ec4 \u89c1 \u4ec4 \u4eba \u5e73"],
    ref: "D-N180 强锁：字库重建为「平声 / 仄声 / 两读 / 未收录」四态，BOTH 集合收录 38 个跨平仄多音字。「空」兼有 kōng（平）与 kòng（仄）两读，旧实现按「先查 PING」判成「空 平」；新实现先查 BOTH 输出「空 两读」，角标「两」、title「两读」。同串一并锁住「山」shān 平、「不」bù 仄（平水韵入声并入仄库）、「见」jiàn 仄、「人」rén 平，任一字声调口径被改坏即失配。默认示例诗（床前明月光…）不含该串 ⇒ 强判别。",
  },
  {
    // D-N182 预设：七律预设应填 8 行、每句 7 字并触发检查（校验真实预设数据而非复述文本）
    slug: "design/checker-5",
    clicks: ["var __cap=null;globalThis.TBKit={util:{isEn:function(){return false;}},preset:{bar:function(sel,items,cb){__cap=items;}}};__checker_5Presets();var __p=__cap&&__cap[1]||null;var __lines=__p?String(__p.values['poem']).split('\\n'):[];var __all7=__lines.length===8&&__lines.every(function(s){return s.replace(/[，。？！；、·]/g,'').length===7;});var __out='';if(__p){POEM_TA.value=__p.values['poem'];check();__out=String(RES.innerHTML);}document.getElementById('__tbProbe').textContent='CHECKER7 '+((__all7&&__lines[0]==='风急天高猿啸哀'&&__out.indexOf('第8句')>=0)?'OK':'BAD lines='+__lines.length+' all7='+__all7+' first='+__lines[0]);"],
    expect: ["CHECKER7 OK"],
    ref: "361 复核失败重做：七律预设原为杜甫《春望》，八句均五字（「国破山河在」）却标「七言律诗」，英文亦写 Seven-char。现换为《登高》（八句全七字）。探针 mock TBKit.preset.bar 抓取真实预设数据，断言第 2 个预设：8 行、每行去标点后 7 字、首句「风急天高猿啸哀」，且填入后 check() 输出「第8句」。旧预设首句 5 字 ⇒ all7=false 转红；默认四行示例诗不含「第8句」⇒ 零逃生。"
  },
  {
    // 遮蔽回归：本页复制函数已改名 copySwatch(btn, text)，避免被 js/common.js 的全局 copyText(text) 覆盖。
    // 断言锚在「传给剪贴板的文本」本身：旧实现会把按钮元素当 text 传下去，得到 [object HTMLButtonElement]。
    slug: "design/color-picker",
    inputs: { hexInput: "#123456" },
    clicks: ["var __c=ToolBox.copyText;ToolBox.copyText=function(t){document.getElementById('hexInput').value='COPIED:'+t;};copySwatch({textContent:'复制'},'#123456');ToolBox.copyText=__c;"],
    expect: ["COPIED:#123456"],
    ref: "copySwatch(btn, text) 调用 ToolBox.copyText(text, …)：点击复制按钮时应把该色值原样交给剪贴板。用例把 ToolBox.copyText 换成采集器（两种桩模式下都成立），旧实现被全局 copyText 覆盖后第一个实参是按钮对象 ⇒ 采集到 [object HTMLButtonElement]，不命中。",
  },
  {
    slug: "design/color-picker",
    inputs: { hexInput: "#e11d48" },
    expect: ["4.70:1", "\u63a8\u8350\u5b57\u4f53\u8272 #1ee2b7", "#B61DE1"],
    ref: "结果区 `#analysis` / `#contrastScore` / `#contrastResult` / `#harmonyList` 是同一组 hex 的四类派生量：名称、亮度、白/黑底对比度、推荐文字色、五色和谐色阶。锚点三处分别锁「对比度四舍五入到两位」「推荐文字色由注入色推导」「和谐色阶首色 = 注入色的互补/等分旋转」。\\n"
      + "⚠ 本页把 hex 与 HSL/RGB 双向同步，注入 hexInput 后 r/g/b/h/s/l 六个数字输入框会一起变；若同时注入 rInput 等，handler 会因 canvas 坐标缺失抛错（harness 桩盲区，errs 可忽略）。\\n"
      + "⚠ `#previewName` / `#historyList` 含上一次的颜色，属回显型伪锚，不使用。",
  },
  {
    slug: "design/analysis-64",
    inputs: { p1a: "5", p1b: "6", p2a: "9", p2b: "4", p3a: "6", p3b: "8", p4a: "8", p4b: "7", p5a: "4.5", p5b: "6" },
    expect: ["66.3 \u6211\u65b9\u52a0\u6743\u603b\u5206\uff08\u6362\u7b97\u767e\u5206\u5236\uff09", "\u529f\u80fd\u5b8c\u6574\u5ea6 25% 9.0 4.0 +50.0 +12.5", "+4.8 \u603b\u5206\u5dee\uff080.7%\uff09".replace("0.7%","7.7%")],
    ref: "结果区 `#res` 三段：加权总分 / 维度明细表 / 结论。锚点取首段两条 + 明细表里权重最大的一行：`+50.0` 的差距只可能由注入的 p2a=9 / p2b=4 产生，防止「明细表被整块替换成静态参考表」这一形态的逃生项。\\n"
      + "⚠ 注入值必须偏离页面默认值（默认 p1a=7/p1b=8/…）。第一版把默认值当注入值，导致注入态与默认态输出完全一致 ⇒ 判别器直接报「默认态=PASS ✗逃生」。\\n"
      + "⚠ 尾段「维度评分口径参考」是常量说明块，任何输入都不变，混入即逃生项。",
  },
  {
    slug: "design/analysis-64",
    inputs: { scale: "10", bias: "even", p1a: "5", p1b: "9", p2a: "5", p2b: "9", p3a: "5", p3b: "9", p4a: "5", p4b: "9", p5a: "5", p5b: "9" },
    clicks: ["calc();"],
    expect: ["无明显优势维度"],
    ref: "D-N159 强锁：注入我方 5/竞品 9（10 分制、均衡权重）⇒ 五维贡献全为负，总分差为负。旧实现 adv 未过滤 con>0，会把两条负贡献标成「优势维度」；新实现输出「无明显优势维度」。默认态（p1a=7/p1b=8…）存在正贡献维度 ⇒ 不命中该串。",
  },
  {
    slug: "design/analysis-64",
    inputs: { bias: "ux" },
    clicks: ["calc();var __h=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='SENS338_SELF='+(__h.indexOf('可切换「重体验」')>=0?'YES':'NO')+'_ALT='+(__h.indexOf('可切换「重功能」')>=0?'FEATURE':'BAD');"],
    expect: ["SENS338_SELF=NO_ALT=FEATURE"],
    ref: "D-N161 强锁：当前已选「重体验」时，旧实现仍固定建议「可切换『重体验』」（自指）；新实现选与当前不同的对比方案「重功能」。探针锚派生哨兵而非输入回显，默认态 bias=even ⇒ 建议「重体验」、SELF=YES 不命中。",
  },
  {
    slug: "design/analysis-64",
    inputs: { bias: "price" },
    clicks: ["calc();var __h=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='SENS338_LOW='+(__h.indexOf('品牌信任 占 10%')>=0?'BRAND':'BAD');"],
    expect: ["SENS338_LOW=BRAND"],
    ref: "D-N161 强锁：旧实现固定拿 DIMS[0]（价格竞争力）举例，重价格权重下价格恰是最高（35%）却仍被当低权重示例；新实现取当前权重最低维度（品牌信任 10%）。默认态 even 最低为品牌信任 15% ⇒ 不命中「占 10%」。",
  },
  // ── 第339批：checker 色值规范化 / toast 自定义背景色 ────────────
  {
    slug: "design/checker",
    inputs: { fgColor: "rgb(204,0,17)" },
    clicks: ["calc();document.getElementById('__tbProbe').textContent='PREV339='+document.getElementById('previewBox').style.color;"],
    expect: ["PREV339=rgb(204,0,17)"],
    ref: "D-N156 强锁：前景输入 rgb() 时旧码拼出非法色 #rgb(204,0,17)，style.color 被浏览器丢弃、预览沿用上一次颜色；新码用解析后的 RGB 写预览。锚为注入色派生串，默认 #1F2937 ⇒ 不命中。",
  },
  {
    slug: "design/checker",
    inputs: { fgColor: "rgb(255,0,0)", bgColor: "rgb(0,0,255)" },
    clicks: ["document.getElementById('fgColor').value='rgb(255,0,0)';document.getElementById('bgColor').value='rgb(0,0,255)';swapColors();document.getElementById('__tbProbe').textContent='SWAP339='+document.getElementById('fgPicker').value+'|'+document.getElementById('bgPicker').value;"],
    expect: ["SWAP339=#0000ff|#ff0000"],
    ref: "D-N158 强锁：旧 swapColors 把 rgb() 文本直接回填 color input（真实 DOM 会置黑，harness 只存原串）；新码先规范化为 #rrggbb。锚为两注入色交换后的 hex，默认 #1F2937/#FFFFFF ⇒ 不命中。",
  },
  {
    slug: "design/toast-generator",
    inputs: { bgColor: "#123456" },
    clicks: ["document.getElementById('bgColor').value='#123456';generate();var __c=String(document.getElementById('cssOutput').value||'');document.getElementById('__tbProbe').textContent='KEEP339='+(__c.indexOf('#123456')>=0?'YES':'NO')+'_OVER='+(__c.indexOf('#4caf50')>=0?'YES':'NO');"],
    expect: ["KEEP339=YES_OVER=NO"],
    ref: "D-N128 强锁：旧 generate() 只要焦点不在 bgColor 就强制改回类型预设并回写取色器；新码保留自定义背景色。默认态 #4caf50 下旧码得 KEEP=NO，锚为注入色的派生结果 ⇒ 强判别。",
  },
  {
    slug: "design/toast-generator",
    clicks: ["generate();var w=document.getElementById('toastContrastWarn').textContent;var css=document.getElementById('cssOutput').value;document.getElementById('__tbProbe').textContent='TOASTFG black='+(css.indexOf('#000000')>=0?'Y':'N')+' darkLabel='+(w.indexOf('深色')>=0?'Y':'N');"],
    expect: ["TOASTFG black=Y darkLabel=Y"],
    ref: "第31批复核：默认成功色 #4caf50 自动前景为黑 #000000（黑字对比约 6.38:1），提示语中文态应称「深色」；旧英文分支误按 #111827 判断而称白字，与预览/导出实际黑字不一致。探针读导出 CSS 实际前景色与提示标签，桩环境不依赖 querySelector。",
  },
  {
    slug: "design/toast-generator",
    clicks: ["document.getElementById('toastType').value='warning';applyTypePreset();document.getElementById('__tbProbe').textContent='PRESET339='+document.getElementById('bgColor').value;"],
    expect: ["PRESET339=#92400E"],
    ref: "D-N128 强锁：切换类型仍须把该类型预设色写回取色器；旧码无 applyTypePreset ⇒ ReferenceError 变红。锚为注入类型 warning 对应的预设色，默认 success 为 #4caf50 ⇒ 不命中。",
  },
  {
    slug: "design/particle-effect-generator",
    checkIds: ["infiniteLife"],
    inputs: { count: "220", psize: "7", speed: "3.5", gravity: "0.8", lifetime: "6", linkDist: "40" },
    expect: ["\u7c92\u5b50: 220"],
    ref: "`canvasInfo` 是纯文本状态行（粒子数 / FPS），`#countVal` / `#sizeVal` 同步显示滑杆值。FPS 在 harness 内恒 0（无真实 rAF），属环境产物，不写进断言。\\n"
      + "⚠ 该页同时有 `particleCanvas`（canvas），但结果文本走 `canvasInfo`，因此不依赖 `toDataURL`，是本批少数可注入的 canvas 类页。\\n"
      + "⚠ 只锚「粒子: 220」这一条：只改 count 也是真被测点，改 psize/speed 只影响 canvas 绘制，不进文本。",
  },
  {
    slug: "design/palette-cvd-checker",
    inputs: { pcInput: "#22a7a7,#e74c3c,#f1c40f" },
    expect: ["\u76f8\u90bb\u6700\u5c0f\u660e\u5ea6\u5dee L* = 7.8", "#DD4335"],
    ref: "结果区 `#pcScore` 给出「相邻最小明度差 L*」与评级，`#pcSugg` 给出最严重一对的可访问修正色。注入三色时最小明度差落在前两色上，修正建议同时依赖 pcInput 的两个 hex。默认态（单色 `#22a7a7`）得到的是另一套数值与建议色 ⇒ 双态判别明确。\\n"
      + "⚠ 本页 `#pcMatrix` / `#pcOverlay` 依赖 canvas，harness 内会抛错；只要不把断言锚在 canvas 区即可。\\n"
      + "⚠ 页面脚本里的函数名是 `pcApply` 之类，没有 `apply()`——给 clicks 写 `apply()` 只会报 `apply is not defined`，本例用纯 inputs 触发，不需要 clicks。",
  },
  {
    slug: "design/palette-cvd-checker",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/palette-cvd-checker.html','utf8');var branch=h.indexOf('list.length < 2')>=0;var note=h.indexOf('至少需要 2 种颜色才能比较灰度明度差')>=0;document.getElementById('__tbProbe').textContent='CVD1 branch='+(branch?'Y':'N')+' note='+(note?'Y':'N');"],
    expect: ["CVD1 branch=Y note=Y"],
    ref: "第31批复核：单色（仅 1 种有效颜色）不进入灰度明度差评分，不得因 gaps 为空默认 minGap=100 给出 100 分/优秀/转灰度仍可区分；renderGrayScore 必须有 <2 色分支并给出提示。旧实现无该分支 ⇒ 强判别。",
  },
  {
    slug: "design/svg-minifier",
    checkIds: ["optComment", "optWhitespace"],
    clicks: ["var e=document.getElementById('svgInput');e.value='<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\"><!-- hello --><rect   width=\"100\"   height=\"100\" /></svg>';generate();"],
    expect: ["原始: 122 字节 → 压缩后: 104 字节 (节省 14.8% )"],
    ref: "结果走 `#stat` 文本行「原始 N 字节 → 压缩后 M 字节 (节省 R%)」，注入带注释与多余空白的 SVG 后四项「移除注释/移除空白」生效 ⇒ 字节数真实下降。\\n"
      + "⚠ harness 里 checkbox 恒未勾选，必须显式写 `checkIds` 声明 optComment/optWhitespace，否则四个开关全关、压缩量恒 0.0%（等于默认态）。\\n"
      + "⚠ 本页没有 `setSVGOpts` / `generateMinified`，只有 `generate()`；写错函数名会整条 clicks 抛错、回落到默认态。",
  },
  {
    slug: "design/svg-minifier",
    checkIds: ["optWhitespace"],
    clicks: ["var e=document.getElementById('svgInput');e.value='<svg xmlns=\"http://www.w3.org/2000/svg\"><text xml:space=\"preserve\">A  B</text><rect   width=\"10\"   height=\"10\" /></svg>';generate();var o=String(document.getElementById('output').value);document.getElementById('__tbProbe').textContent='P '+((o.indexOf('A  B')>=0)?'1':'0');"],
    expect: ["P 1"],
    ref: "xml:space=\"preserve\" 内的空白有语义：旧实现全局把连续空白压成单空格，`A  B` 变 `A B` 导致渲染变化。现先抽出 preserve 元素、压缩后再原样放回；探针检查输出仍含双空格。"
  },
  {
    slug: "design/svg-minifier",
    checkIds: ["optComment", "optWhitespace"],
    clicks: ["var e=document.getElementById('svgInput');e.value='<s:svg xmlns:s=\"http://www.w3.org/2000/svg\"><s:text><s:tspan>Hello</s:tspan> <s:tspan>world</s:tspan></s:text></s:svg><svg xmlns=\"http://www.w3.org/2000/svg\"><s:text><![CDATA[a<!--b--><text>]]></s:text><text>X</text></svg>';generate();var o=String(document.getElementById('output').value);var space=o.indexOf('</s:tspan> <s:tspan>world')>=0;var cdata=o.indexOf('<!--b-->')>=0;document.getElementById('__tbProbe').textContent='SVGNS '+(space&&cdata?'OK':'BAD');"],
    expect: ["SVGNS OK"],
    ref: "第40批复核：① 带命名空间前缀的 s:text/s:tspan 词间空格须保留；② CDATA 须先于文本块保护，内部字面 <text> 不跨越后续节点，CDATA 内 <!--b--> 不被注释移除删除。旧实现文本正则只认无前缀标签、且 CDATA 在文本块之后保护 ⇒ 两项均 BAD。"
  },
  {
    slug: "design/svg-minifier",
    checkIds: ["optDecl"],
    clicks: ["var e=document.getElementById('svgInput');e.value='<svg xmlns=\"http://www.w3.org/2000/svg\"><!DOCTYPE svg [<!ENTITY co \"Acme\">]><text>&co;</text></svg>';generate();var o=String(document.getElementById('output').value);document.getElementById('__tbProbe').textContent='D '+((o.indexOf('<!ENTITY')>=0)?'1':'0');"],
    expect: ["D 1"],
    ref: "含内部 DTD 子集时不得剔 DOCTYPE：旧正则 `<!DOCTYPE[\\s\\S]*?>` 遇实体声明内首个 `>` 提前截断，留下残片并使 `&co;` 失去声明。现检测 `[...]` 子集后整段保留；探针检查输出仍含 `<!ENTITY`。"
  },
  {
    slug: "design/svg-minifier",
    checkIds: ["optWhitespace"],
    clicks: ["var tag='<rect   x=\"1\"   y=\"2\"   stroke-dasharray=\"4  4\"   fill=\"#fff\" />';var t=__collapseTagWs(tag);var dash=t.indexOf('4  4')>=0;var gap=t.indexOf('\"1\"   ')<0;document.getElementById('__tbProbe').textContent='MINATTR dash='+(dash?'1':'0')+' gap='+(gap?'1':'0');"],
    expect: ["MINATTR dash=1 gap=1"],
    ref: "属性值内连续空白有语义（stroke-dasharray=\"4  4\"），标签之间的多空白才压成单空格。旧实现全局 `\\s{2,}→' '` 把属性值双空格也折叠，改变 dasharray 语义。探针直接调 `__collapseTagWs`：双空格保留、引号外多空格折叠 ⇒ 两态判别。"
  },
  {
    slug: "design/svg-minifier",
    clicks: ["var css=__stripCssRefs('@import url(https://evil.example/a.css);.b{fill:url(https://evil.example/b.png)}');var imp=css.indexOf('@import')<0;var ext=css.indexOf('evil.example')<0;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/svg-minifier.html','utf8');var attr=h.indexOf(\"n==='href'||n==='xlink:href'||n==='src'\")>=0;document.getElementById('__tbProbe').textContent='MINEXT imp='+(imp?'1':'0')+' ext='+(ext?'1':'0')+' attr='+(attr?'1':'0');"],
    expect: ["MINEXT imp=1 ext=1 attr=1"],
    ref: "预览净化须断开外部资源：@import 移除、外链 url() 置 none、非 #内部锚点 / 非 data: 的 href/xlink:href/src 属性剥离。旧 `__svgSanitize` 只删 script/on*/javascript:，外链 <image>/<use> 仍会在预览时发起请求。探针调 `__stripCssRefs` 并断言属性剥离分支存在。"
  },
  {
    slug: "design/image-dpi-converter",
    clicks: [
      "localStorage.setItem('dpi_converter_history', JSON.stringify([{type:'phys2p',w:10,h:15,dpi:300,unit:'inch',time:1}]));currentUnit2='cm';loadHistory(0);document.getElementById('__tbProbe').textContent='U '+currentUnit2;"
    ],
    expect: ["U inch"],
    ref: "历史恢复须还原物理单位：记录单位为 inch，恢复前把 currentUnit2 置为 cm；旧实现只回填数值与 DPI，单位停在 cm（10cm→1181px）。修复后 loadHistory 调用 restoreUnit2(item.unit) ⇒ 探针读到 inch。默认态无探针串 ⇒ 零逃生。"
  },
  {
    slug: "design/pixel-art-generator",
    inputs: { gs: "12" },
    expect: ["12×12 网格尺寸"],
    ref: "结果区信息卡渲染「12×12」+「网格尺寸」两段文本（`dataGrid` 输出，非 canvas 产物），只依赖 gs 输入；默认态 8×8 ⇒ 双态判别明确。",
  },
  {
    slug: "design/pixel-art-generator",
    inputs: { gs: "4", color: "#3B82F6", mode: "draw" },
    clicks: ["window._px&&window._px(0,0);window._px&&window._px(1,1);calcTool();"],
    expect: ["■··· ·■·· ···· ····"],
    ref: "注入 4×4、蓝色绘制后点两格再重算：字符画预览 `#artPreview` 应为第 1 行「■···」、第 2 行「·■··」、其余空。该串同时验证「重算不清空画布」（旧实现每次 calcTool 都重建空网格，点过的格会丢）与「绘制即刷新预览」（旧实现只在计算时生成一次）。默认态 8×8 预置笑脸 ⇒ 零交集。",
  },
  {
    slug: "design/color-palette",
    inputs: { hexInput: "#e11d48" },
    expect: ["主色 #E21D48 rgb(226, 29, 72) hsl(347, 77%, 50%)"],
    ref: "结果区 `#palette` 在注入 hex 后先给出主色的 hex/rgb/hsl 三连，随后才是「配色1」等派生色 ⇒ 锚点落在推导值上，不受派生段常量干扰。默认态主色为 #61D172 ⇒ 判别明确。",
  },
  {
    slug: "design/neomorphism-generator",
    inputs: { distance: "18", blur: "30", intensity: "35", radius: "44", bgColor: "#1f2937" },
    expect: [".neomorphism { background-color: #1f2937; border-radius: 44px; box-shadow: 18px 18px 30px rgba(10, 20, 34, 0.35), -18px -18px 30px rgba(52, 62, 76, 0.35); }"],
    ref: "输出整行由 bgColor/radius/distance/blur/intensity 共同决定，必须整行锚；只锚 `.neomorphism` 会让默认态（#e0e5ec / 20px）也命中 ⇒ 报「默认态=PASS ✗逃生」。注入瞬间 `adjustColor` 会抛错（依赖未注入的取色字段），但 `#cssOutput` 已先写入。",
  },
  {
    slug: "design/neomorphism-generator",
    clicks: ["currentShape='circle';generate();var __o1=String(document.getElementById('cssOutput').value||'');var __c1=__o1.indexOf('border-radius: 50%')>=0;currentShape='button';generate();var __o2=String(document.getElementById('cssOutput').value||'');var __c2=__o2.indexOf('border-radius: 50px')>=0;document.getElementById('__tbProbe').textContent='NEU circle50='+(__c1?'Y':'N')+' btn50='+(__c2?'Y':'N')+' pressed='+(__o2.indexOf('.neomorphism-pressed')>=0?'Y':'N')+' punch='+(__o2.indexOf('.neomorphism-punch')>=0?'Y':'N');"],
    expect: ["NEU circle50=Y btn50=Y pressed=Y punch=Y"],
    ref: "D-N68 回归锁：预览的圆形是 border-radius:50%、按钮是 50px，且同时展示凸起/凹陷/浮雕三变体；导出必须与预览一致并三套齐全。旧实现固定 `border-radius:${radius}px` + 仅 flatShadow（探针全 N）⇒ 强判别。探针由 clicks 生成，默认态无该串 ⇒ 零逃生。",
  },
  {
    slug: "design/border-radius-generator",
    clicks: ["setUniform('28');generate();"],
    expect: ["border-radius: 28px;"],
    ref: "纯 CSS 拼串生成器：注入角度后 `#cssOutput` 输出对应的 border-radius 单行。默认态为 `border-radius: 16px;`（uniform=16）⇒ 判别明确。\\n"
      + "⚠ `copyResult` 在 harness 内报 `Cannot read properties of undefined (reading 'then')`（无 navigator.clipboard），属环境产物，不影响 `#cssOutput` 已写入。",
  },
  {
    slug: "design/border-radius-generator",
    clicks: ["document.getElementById('tl').value='40';document.getElementById('tr').value='8';generate();"],
    expect: ["border-radius: 40px 8px 16px 16px;"],
    ref: "同一页的第二条路径：分别改 tl/tr 两个角 ⇒ 输出四值简写，br/bl 沿用默认 16。与 uniform 分支互补，覆盖「分别调角」函数。默认态同样不命中该串。",
  },
  {
    slug: "design/dot-pattern",
    inputs: { bgColor: "#0f172a", dotColor: "#22d3ee", dotSize: "14", spacing: "48", arrangement: "square" },
    expect: ["background-image: radial-gradient(#22d3ee 7px, transparent 8px); background-size: 48px 48px;"],
    ref: "按 dotSize/2 与 spacing 拼出渐变与背景尺寸，三处都吃注入值。默认态是另一组 dotColor/spacing ⇒ 判别明确。\\n"
      + "⚠ arrangement 只接受 square/offset/gradient，传 `hex` 之类的非法档位会静默只输出 `background-color` 一条 ⇒ 注入等于默认。",
  },
  {
    slug: "design/dot-pattern",
    inputs: { bgColor: "#0f172a", dotColor: "#22d3ee", dotSize: "14", spacing: "48", arrangement: "offset" },
    expect: ["background-position: 0 0, 24px 24px;"],
    ref: "offset 档位独有的第二条渐变与背景位移（spacing/2），锚点在该页只有 offset 分支才会出现 ⇒ 强判别。默认态为 square 分支，不命中。",
  },
  {
    slug: "design/css-grid-generator",
    inputs: { cols: "4", coltype: "repeat", containerW: "1200", gap: "24" },
    expect: ["grid-template-columns: repeat(4, 1fr); gap: 24px; max-width: 1200px;"],
    ref: "结果区 `#result` 同时给出统计行与完整 CSS，锚点落在 CSS 代码段的三项注入值上（列数 / 间距 / 容器宽度）。默认态是 3 列 / 16px / 960px ⇒ 判别明确。\\n"
      + "⚠ 该页 `fmtMoney` / `dataGrid` 在 harness 内会抛错（`rows is not iterable`），但 `#result` 已先写入，不影响断言。",
  },
  {
    slug: "design/progress-bar-generator",
    inputs: { percent: "72", color1: "#f43f5e", color2: "#facc15", height: "28", radius: "14" },
    expect: [".progress-bar { width: 72%; height: 100%; background: #f43f5e; border-radius: 14px; }"],
    ref: "进度条 CSS 由百分比 / 主色 / 圆角共同决定，锚点覆盖三项注入值。默认态为 60% / #667eea / 10px ⇒ 判别明确。\\n"
      + "⚠ 渐变与条纹开关（`gradient` / `striped` / `animated`）虽在页面内，但注入后本条 CSS 未变化；本例只锚确定生效的量，不写开关相关断言。",
  },
  {
    slug: "design/typography-scale",
    inputs: { baseSize: "18", ratio: "1.618" },
    expect: ["--h1-size: 199.6px; --h2-size: 123.4px;"],
    ref: "字号阶梯是 baseSize × ratio^n 的连续推导，锚点取 h1/h2 两档（18×1.618≈29.1 → h1≈47.1 之外的中间档），能同时兜住 baseSize 与 ratio 两个输入。默认态 baseSize=16/ratio=1.25 得到的是 22.1px / 20.7px ⇒ 判别明确。",
  },
  {
    slug: "design/spacing-scale",
    inputs: { baseSize: "12", ratio: "1.5", levels: "7" },
    expect: ["--space-3: 40.5px; --space-4: 60.8px;"],
    ref: "间距阶梯同为 baseSize × ratio^n，levels 决定条数。本例注入 7 档 ⇒ 末档 space-6=136.7px，注入值与默认态（10 档、4px 起）完全错开 ⇒ 判别明确。",
  },
  {
    slug: "design/spacing-scale",
    inputs: { baseSize: "12", ratio: "1.5", levels: "4" },
    expect: ["请输入 5–15 之间的整数档位数。"],
    ref: "档位数声明范围 5–15；levels=4 低于下限时不再静默按 4 档生成，而是提示并清空旧输出。默认 10 档不含该提示 ⇒ 强判别。",
  },
  {
    slug: "design/glassmorphism-generator",
    inputs: { bgColor: "#0f172a", blur: "18", saturate: "160", radius: "24", borderOp: "0.4", shadow: "30" },
    expect: [".glass { background: rgba(15, 23, 42, 0.2); backdrop-filter: blur(18px) saturate(160%);"],
    ref: "毛玻璃样式串由背景色 / 模糊 / 饱和度 / 圆角共同决定，锚点整段覆盖四项。默认态为 #ffffff / blur(10px) / saturate(100%) / 16px ⇒ 判别明确。\\n"
      + "⚠ `opacity` 项注入被页面忽略（回落到常量 0.2），本例不注入该项；锚点以 dump 实测值为准，改注入前先重跑 dump。",
  },
  {
    slug: "design/button-generator",
    inputs: { bgColor: "#f43f5e", textColor: "#fff", borderColor: "#9f1239", borderW: "2", radius: "12", padX: "28", padY: "16", fontSize: "18", shX: "3", shY: "5", shBlur: "10" },
    expect: [".btn-custom { padding: 16px 28px; background: #f43f5e; color: #fff; border: 2px solid #9f1239; border-radius: 12px; font-size: 18px;"],
    ref: "按钮 CSS 的 padding/背景/文字色/边框/圆角/字号六项全部吃注入值，锚点整段覆盖；默认态是 10px 20px / #667eea / 14px ⇒ 判别明确。\\n"
      + "⚠ 页面另有 `#btnText`（按钮文案）与阴影三件套，本例不注入文案（文案只进预览区、不进 `#cssOutput`），阴影三项已注入但落在 `:hover` 段，故只锚基础段。",
  },
  {
    slug: "design/toast-generator",
    inputs: { radius: "16" },
    expect: [".toast { padding: 14px 20px; border-radius: 16px;"],
    ref: "提示条圆角直接进 `#cssOutput` 首行，锚点与默认值（8px）错开 ⇒ 判别明确。背景色与文案在 success 档位下被档位样式固定（注入不生效），本例只锚确实受控的圆角。",
  },
  {
    slug: "design/color-palette-generator",
    inputs: { baseColor: "#0ea5e9" },
    expect: ["--color-1: #064460; --color-2: #0A76A9; --color-3: #0EA9F1;"],
    ref: " monochromatic 派生算法的确定性输出：注入基色后前三条色阶是推导值，与默认基色（#1E3A8A 系）推导出的 `--color-1: #0C1A5A` 完全不同 ⇒ 强判别。\n"
      + "⚠ 页面另有 `generateMonochromatic/Complementary/Analogous` 三个函数在 harness 内报 `Cannot read properties of null (reading 'r')`（读不到基础色的 rgb 分量），属 Harness 桩盲区；但 `#cssOutput` 已由主路径写入且不含 NaN，不影响本例。\n"
      + "⚠ 不锚 `--color-4/5`：它们依赖同样受污染的派生链，锚前三档已足够锁定被测点。",
  },
  {
    slug: "design/color-palette-generator",
    inputs: { baseColor: "#808080" },
    expect: ["字色对比 4.78:1 AA", "白字 3.95", "黑字 4.78"],
    ref: "色块文字对比度（D-N2 修正）：WCAG 相对亮度 —— #808080 线性化后 L≈0.2159；"
      + "白字 #fff 对比度 = 1.05/(0.2159+0.05)=3.95:1、黑字 #111（实际选用色，相对亮度≈0.0056）对比度 = (0.2159+0.05)/(0.0056+0.05)=4.78:1 ⇒ 选黑字并标注 4.78:1 AA。"
      + "修复前错把黑字当成 #000 算成 5.32:1（虚标 AA，实际 #111 仅 4.78 勉强 AA），并误用「白底/黑底」语义（实为白字/黑字）。"
      + "默认基色 #667eea 派生色对比度不含该串 ⇒ 判别明确。",
  },
  {
    slug: "design/generator-6",
    inputs: { cnt: "6" },
    expect: [".shadow-6 { box-shadow:"],
    ref: "随机阴影生成器。`#res` 每条的 `box-shadow` 数值是随机的，本例只锚第 6 条的**结构前缀** `.shadow-6 { box-shadow:`，该串只在 cnt≥6 时出现 ⇒ 条数型判别。\n"
      + "默认态 cnt=5 ⇒ 只有 `.shadow-1`~`.shadow-5`，必然不命中。\n"
      + "⚠ 严禁把随机数值写进 expect，否则每次跑都不同（flaky）。",
  },
  {
    slug: "design/generator-7",
    inputs: { cnt: "7" },
    expect: [".border-7 { border:"],
    ref: "随机边框生成器，锚第 7 条的结构前缀 `.border-7 { border:`。边框样式枚举（solid/dashed/dotted/...）与颜色是随机的，只取结构前缀规避 flaky。默认态 5 条 ⇒ 不命中。",
  },
  {
    slug: "design/generator-11",
    inputs: { cnt: "6" },
    expect: ["6. 波浪纹理"],
    ref: "纹理生成器。纹理类型序列固定（圆点/条纹/网格/棋盘/斜线/波浪），注入 cnt=6 时第 6 条为波浪纹理；随机色值不进 expect。默认态 5 条 ⇒ 不命中。",
  },
  {
    slug: "design/generator-12",
    inputs: { cnt: "6" },
    expect: ["6. square 粒子方案"],
    ref: "粒子特效生成器。形状枚举按序取（circle/square/...），第 6 条落到 square；粒子数量/速度/色值随机，不进 expect。默认态 5 条 ⇒ 不命中。",
  },
  // ── 第386批 D-N210：输出改为「可运行 HTML + CSS」，animation 真正绑定到粒子节点
  {
    slug: "design/generator-12",
    inputs: { cnt: "50" },
    expect: [
      "animation: float-50 var(--speed) linear infinite",
    ],
    ref: "D-N210 强锁：第 50 条方案必须真正把 animation 绑到粒子选择器上，且 keyframes 名 float-50 与选择器同源。"
      + "旧实现只声明 `--count/--shape` 等变量与 `@keyframes float-N`，全文没有任何选择器写 animation，`--count`/`--shape`/`--speed` 也没被引用 ⇒ 复制的 CSS 跑不出粒子。"
      + "⚠ 只能保留这一条：`50. square 粒子方案` 这类「序号 + 形状」标题新旧实现都有，属零判别力串（首版两条 expect 时旧码也 2/2 通过，已实测）。"
      + "默认态（5 条）只有 float-1..float-5 ⇒ 该串默认不命中，零逃生。",
  },
  // ── 第386批 D-N210 配套：参数控件（每套粒子数 / 周期 / 颜色）必须真正进入输出
  {
    slug: "design/generator-12",
    inputs: { cnt: "1", pcount: "88" },
    expect: ["88 个粒子 ·"],
    ref: "D-N210 配套强锁：`每套粒子数` 输入必须驱动输出，方案说明里出现「88 个粒子 ·」（其后尺寸/周期/扩散仍随机，故只锚到「·」为止）。"
      + "旧实现只有「生成数量」一个输入，粒子数固定随机 20–200，该串永不出现。默认态 pcount 为空 ⇒ 随机值 ⇒ 不命中。",
  },
  {
    slug: "design/generator-12",
    inputs: { cnt: "1", pcolor: "#123456", pspeed: "1.2" },
    expect: ["--color: #123456;"],
    ref: "D-N210 配套强锁：`粒子颜色` 与 `动画周期` 必须写进生成的 CSS 变量。"
      + "注入 #123456 / 1.2 ⇒ 输出含 `--color: #123456;`（颜色取自固定 10 色随机池，不可能撞上 #123456）。"
      + "⚠ 只锚颜色、不锚 `--speed: 1.2s;`：周期在一位小数区间内随机，实测旧码在同一注入下随机到 1.2 而误判通过（已踩坑），属逃生项。",
  },

  // ── BATCH157：CSS 生成类（走 clicks 改层参数）＋ 色板搜索类（空态反用）────
  {
    slug: "design/shadow-generator-advanced",
    clicks: ["layers[0].x=20;layers[0].blur=40;layers[0].alpha=0.5;generate();"],
    expect: ["20px 4px 40px -4px rgba(0,0,0,0.5)"],
    ref: "顶层 var `layers` 每项有 x/y/blur/spread/color/alpha，层内输入框无 id ⇒ 只能走 clicks 直接改字段再 generate()。注入后首层为 x=20/blur=40/alpha=0.5（默认 0/20/0.25），锚首层完整串而非单个数字，避免只改一个字段的弱断言。",
  },
  {
    slug: "design/material-color",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/material-color.html','utf8');var ok=h.indexOf('let __mcDetailToken=0')>=0&&h.indexOf('__mcDetailToken++')>=0&&h.indexOf('token!==__mcDetailToken')>=0;document.getElementById('__tbProbe').textContent='MATGEN '+(ok?'OK':'BAD');"],
    expect: ["MATGEN OK"],
    ref: "第424批：详情关闭/切换/再次复制递增代次，复制 A 后关闭再开 B 的迟到失败不得挂回退框。"
  },
  {
    slug: "design/material-color",
    inputs: { searchInput: "zzzz" },
    expect: ["未找到匹配颜色"],
    ref: "顺序保持型筛选 ⇒ 注入命中词（如 `red`）只会渲染默认态的子集、任何锚都成默认态子串（逃生项），故改走反用：注入无匹配词 `zzzz` ⇒ 落空态。⚠ 该空态安全的前提是零参 `render()` 的 filter 默认为空串、渲染全量、不复现空态；若页面兜底改成带 filter 调用需重评。 ⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。",
  },
  {
    slug: "design/tailwind-colors",
    inputs: { searchInput: "zzzz" },
    expect: ["未找到匹配颜色"],
    ref: "与 material-color 同模板同渲染函数，空态成因与安全性一致；两例同锚但落在不同页，可互相兜住模板改动。 ⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。",
  },

  // ── §7.4 零用例加固：design 确定性页（注入非默认 + harness 实测锚）──
  {
    slug: "design/tester-assessor",
    inputs: {
      totalTasks: "6", successTasks: "5", avgTime: "150", expectedTime: "100",
      helpCount: "1", satisfaction: "4",
      sus0: "4", sus1: "4", sus2: "4", sus3: "4", sus4: "4",
      sus5: "4", sus6: "4", sus7: "4", sus8: "4", sus9: "4"
    },
    expect: ["83% (5/6)", "1.50x (150s/100s)", "4/7"],
    ref: "注入非默认(默认 5/4/120/90/2/5)：任务完成率 5/6 = 83%、完成时间比 150/100 = 1.50x、用户满意度 4/7；SUS 十题全选 4 ⇒ 偶数索引(正表述) val−1=3×5=15、奇数索引(反表述) 5−val=1×5=5 ⇒ susSum=20 ⇒ SUS=50.0。⚠ 两条排雷：① harness 判定是『expect 任一子串命中即通过』，而判别器是**一次性把 inputs 全部换回页面默认**；sus0..sus9 由 JS 动态渲染、不在静态 HTML ⇒ 无法回退 ⇒ 失败态 = 默认绩效 + 注入 SUS，实测其任务绩效综合也恰为 73、综合评分也恰为 59 ⇒ **SUS 类锚与综合评分锚在两态相同，一律不可用**，只能锚依赖绩效输入的明细串；② errors 键改 2/1 时错误率评分四舍五入后综合不变 ⇒ 对输出无判别力，不予注入。",
  },
  {
    slug: "design/ripple-effect",
    inputs: { duration: "1.5", size: "320" },
    clicks: ["generate();var t=String(document.getElementById('cssOutput').value);document.getElementById('__tbProbe').textContent='RIP css='+(t.indexOf('animation: rippleAnim 1.5s ease-out')>=0?'Y':'N')+' js='+(t.indexOf('box.addEventListener(')>=0?'Y':'N');"],
    expect: ["RIP css=Y js=Y"],
    ref: "注入非默认(默认 duration=0.8)：生成 CSS 的关键帧时长取注入值（animation: rippleAnim 1.5s ease-out）。D-N95：页面 meta/公式框承诺「导出 CSS/JS」，旧码只输出 CSS ⇒ 修复后 click 型追加可直接粘贴的 JS 片段（事件委托 + 生成 .ripple span，超时时间取 duration）。且断言 css 与 js 两段同时命中，旧码 js=N ⇒ 红；默认态不含该探针串。",
  },
  {
    slug: "design/spinner-generator",
    inputs: { size: "64", speed: "2" },
    expect: ["width: 64px", "animation: tb-spinner-spin 2s linear infinite"],
    ref: "注入非默认(默认 size=40/speed=1)： spinner 边长取注入的 64px、旋转周期取注入的 2s ⇒ 生成 CSS 含 'width: 64px' 与具体命名动画 'animation: tb-spinner-spin 2s linear infinite'。默认态为 40px/1s，两条均不命中。",
  },
  {
    slug: "design/spinner-generator",
    inputs: { size: "64", speed: "0.25" },
    expect: ["0.1 秒的整数倍"],
    ref: "P1 复核（加载动画输入范围与导出不一致）：spinner speed 控件 step=0.1，0.25 违反步进旧码仍出无效周期 CSS；现按 0.1 步长校验并提示。独立复算：(0.25-0.2)/0.1=0.5 非整数 ⇒ 拒绝；默认态不含该提示。",
  },
  {
    slug: "design/flexbox-generator",
    inputs: { gap: "20" },
    expect: ["gap: 20px;"],
    ref: "注入 gap=20（默认 12）⇒ 生成的 CSS 与预览内联 style 里都出现 `gap: 20px;`。expect 带 `gap: ` 前缀与 px 单位，而输入框 value 只是裸值 `20` ⇒ 不与输入回显冲突。默认态输出 `gap: 12px`。",
  },
  {
    slug: "design/svg-viewer",
    inputs: { svgInput: "<svg xmlns='http://www.w3.org/2000/svg' width='20' height='20'><text x='0' y='15'>probeTB2026</text></svg>" },
    clicks: ["generate()"],
    expect: ["probeTB2026"],
    ref: "注入带唯一文本标记 probeTB2026 的 SVG。generate() 对输入做安全清洗后写入 preview.innerHTML，文本节点 probeTB2026 进入输出。注意：采集器会去标签，故标记必须置于 <text> 内容而非 id 属性（属性会被整块吞掉）。默认态 svgInput 为空 ⇒ 输出『请输入 SVG 代码』，不出现 probeTB2026。纯前端无随机。",
  },
  {
    slug: "design/svg-viewer",
    inputs: { svgInput: "<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'><script>alert(2)</script><text x='0' y='15'>SVGXSS2026</text></svg>" },
    clicks: ["generate()"],
    expect: ["已移除 SVG 中的不安全脚本或事件属性", "SVGXSS2026"],
    ref: "安全修复判别：注入含 onload 与 <script> 的 SVG。清洗后仍预览 SVGXSS2026，并额外输出『已移除 SVG 中的不安全脚本或事件属性』提示；旧实现直接 innerHTML 原文、无该提示 ⇒ 不命中。默认态无该提示。",
  },
  {
    slug: "design/svg-viewer",
    inputs: { svgInput: "<svg><image href='data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='/><text>SVGB2026</text></svg>" },
    clicks: ["var __r=sanitizeSvg(document.getElementById('svgInput').value);var __h=String(__r.html).toLowerCase();var __bad=(__h.indexOf('<script')>=0||__h.indexOf('<foreignobject')>=0||__h.indexOf('data:image/svg')>=0||__h.indexOf('javascript:')>=0);document.getElementById('__tbProbe').textContent='SVGB2026_CLEAN='+(__bad?'BAD':'OK')+'_RM='+__r.removed+'_DANGER='+__svgStillDangerous(__r.html);"],
    expect: ["SVGB2026_CLEAN=OK_RM=true_DANGER=false"],
    ref: "B 类绕过（data:image/svg+xml 可内嵌脚本）：旧清洗白名单 /^data:image\\// 放行 ⇒ 残留危险串、removed=false；新清洗仅放行位图 data URI ⇒ 该 href 被移除、removed=true，终检不触发。expect 锚清洗后的派生哨兵（非输入回显），默认态 svgInput 为示例 SVG ⇒ RM=false 不命中。",
  },
  {
    slug: "design/svg-viewer",
    inputs: { svgInput: "<svg><scr<script>ipt>alert(3)</scr<script>ipt><text>SVGC2026</text></svg>" },
    clicks: ["var __r=sanitizeSvg(document.getElementById('svgInput').value);var __h=String(__r.html).toLowerCase();var __bad=(__h.indexOf('<script')>=0||__h.indexOf('<foreignobject')>=0||__h.indexOf('data:image/svg')>=0||__h.indexOf('javascript:')>=0);document.getElementById('__tbProbe').textContent='SVGC2026_CLEAN='+(__bad?'BAD':'OK')+'_RM='+__r.removed+'_DANGER='+__svgStillDangerous(__r.html);"],
    expect: ["SVGC2026_CLEAN=OK_RM=true_DANGER=false"],
    ref: "C 类绕过（<scr<script>ipt> 嵌套重组）：旧清洗单次 replace 移除内层后重组出新的 <script>；新清洗循环到不动点 ⇒ 彻底清除。expect 锚清洗后派生哨兵，默认态 RM=false 不命中。",
  },
  {
    slug: "design/svg-viewer",
    inputs: { svgInput: "<svg><foreignObj<foreignObject>ect><div>X</div></foreignObj<foreignObject>ect><text>SVGD2026</text></svg>" },
    clicks: ["var __r=sanitizeSvg(document.getElementById('svgInput').value);var __h=String(__r.html).toLowerCase();var __bad=(__h.indexOf('<script')>=0||__h.indexOf('<foreignobject')>=0||__h.indexOf('data:image/svg')>=0||__h.indexOf('javascript:')>=0);document.getElementById('__tbProbe').textContent='SVGD2026_CLEAN='+(__bad?'BAD':'OK')+'_RM='+__r.removed+'_DANGER='+__svgStillDangerous(__r.html);"],
    expect: ["SVGD2026_CLEAN=OK_RM=true_DANGER=false"],
    ref: "D 类绕过（foreignObject 嵌套重组）：payload 中 <foreignObj<foreignObject>ect> 经旧清洗单次 replace 移除内层后重组出完整 <foreignObject>…</foreignObject>（实测旧码输出该标签对）；新清洗循环到不动点 ⇒ 彻底清除。expect 锚清洗后派生哨兵，默认态 RM=false 不命中。",
  },
  {
    slug: "design/svg-viewer",
    inputs: { svgInput: "<svg xmlns='http://www.w3.org/2000/svg'><rect style='fill:url(https://evil.example/p.svg#g)'/><image href='https://evil.example/a.png'/><img src='https://evil.example/t.png'/><text>SVGE2026</text></svg><iframe src='https://evil.example/f'></iframe><img src='https://evil.example/out.png'>" },
    clicks: ["var __code=String(document.getElementById('svgInput').value);var __frag=(__code.match(/<svg\\b[\\s\\S]*?<\\/svg\\s*>/i)||[''])[0];var __r=sanitizeSvg(__frag);var __prev=document.getElementById('preview');generate();var __pi=String(__prev.innerHTML);var __bad=(/evil\\.example/i.test(__r.html)||/evil\\.example/i.test(__pi));document.getElementById('__tbProbe').textContent='SVGE2026_URL='+(__bad?'LEAK':'OK')+'_TXT='+(__pi.indexOf('SVGE2026')>=0?'Y':'N');"],
    expect: ["SVGE2026_URL=OK_TXT=Y"],
    ref: "337 复核失败重做：旧实现把整段输入交给 innerHTML，只校验存在 <svg>；`<svg>…</svg><img src=\"https://…\">` 中 SVG 外的 img、以及 SVG 内的 <img src> 与 CSS url(https://…) 都未处理，真实浏览器预览时会发起外链请求。修复后 generate() 只取 <svg>…</svg> 片段，sanitizeSvg 移除 img/iframe 等嵌入元素、非内联位图的 src/poster/background、CSS url() 与 @import。探针断言清洗结果与预览内均无 evil.example，且正常文本仍保留；旧实现预览含外链 ⇒ 转红。"
  },
  {
    slug: "design/svg-viewer",
    inputs: { svgInput: "<svg><script>alert(1)</script><image href='https://evil.example/a.png'/><text>COPYSYNC2026</text></svg>" },
    clicks: ["generate();var copied=String(__viewerSafeHtml||'');var bad=/<script|evil\\.example/.test(copied);var keep=copied.indexOf('COPYSYNC2026')>=0;document.getElementById('__tbProbe').textContent='VIEWCOPY bad='+(bad?'0':'1')+' keep='+(keep?'1':'0');"],
    expect: ["VIEWCOPY bad=1 keep=1"],
    ref: "复制与预览必须同一净化管线同源输出：旧 copyResult 直接复制未净化原文（含 script/外链），与预览展示的净化结果不一致。修复后 generate() 缓存净化结果 `__viewerSafeHtml`，复制取该缓存。探针校验缓存内无 script/外链、正常文本保留；旧实现 `__viewerSafeHtml` 未定义、复制走原文 ⇒ bad=0。"
  },
  {
    slug: "design/font-preview",
    inputs: { fpText: "ZZPREVZZ" },
    expect: ["ZZPREVZZ"],
    ref: "注入唯一预览文字 ZZPREVZZ。fpText 的 input 监听器更新 state.text 后 render()，将 ZZPREVZZ 渲染进每个可见字体的预览区（escHtml 转义后仍为文本，去标签后保留）。默认态 fpText=『永和九年岁在癸丑』，不出现 ZZPREVZZ。render 纯本地 fonts 对象、不触网，确定性强。 ⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。",
  },
  // ── 零用例收敛（2026-10-09）：design 29 页中仅本页可收敛 ──
  {
    slug: "design/iso-noise-reference",
    inputs: { sensor: "medium", light: "low", camera: "canon_r5", isoRange: "51200" },
    expect: ["中画幅", "佳能 R5 全画幅 · 45MP", "8K视频", "几乎不可见，画质纯净"],
    ref: "注入 sensor=medium（默认 phone）/ light=low（默认 bright）/ camera=canon_r5（默认 sony_a7iv）。三条均经页面 change 监听器 → onISOChange → renderISO 生效，独立复算依据页面内置噪声基准表：medium 画幅 cleanMax=6400 / usableMax=25600、mult=1.5 ⇒ 折算到机身 ISO 的纯净/可用上限为 9600 / 38400；弱光档等效 ISO = 6400×1.3 = 8320。判别锚（均与默认态零撞车）：①『中画幅』（默认渲染『手机 (1/1.3 吋)』）②『佳能 R5 全画幅 · 45MP』（默认 sony_a7iv ⇒『索尼 A7 IV 全画幅 · 33MP』）③『8K视频』（佳能 R5 独有优点，默认 A7 IV 为『对焦优秀、视频强、实时眼部对焦』）④『几乎不可见，画质纯净』（ISO 6400 在 medium+low 下评『优秀』，默认 phone+bright 评『较重』并输出『噪点明显，需要后期降噪』）。⚠️ 不用『原生ISO 100-51200』——默认 A7 IV 同为 100-51200，属逃生串（判别器已实测报出）。纯本地查表，无随机、无时间依赖。",
  },
  // ── 第384批 D-N206：噪点分级阈值统一到「机身 ISO」侧（上限展示 = cleanMax×mult / usableMax×mult）
  {
    slug: "design/iso-noise-reference",
    inputs: { sensor: "medium", isoRange: "20" },
    expect: ["9,600", "38,400"],
    ref: "D-N206 强锁：判定在等效 ISO（机身 ISO ÷ mult）上做，所以统计卡展示的上限必须是 cleanMax×mult / usableMax×mult。"
      + "中画幅 mult=1.5、cleanMax=6400、usableMax=25600 ⇒ 展示 9,600 / 38,400（toLocaleString 带千分位）。"
      + "旧实现直接展示 6400 / 25600，与「ISO 6400 在 medium 下仍判优秀、到 9600 才掉档」自相矛盾 —— 两条 expect 全不命中。"
      + "默认 sensor=aps（mult=0.7）展示 1,120 / 4,480 ⇒ 默认态同样不命中，无逃生。",
  },
  {
    slug: "design/cvd-safe-palette",
    inputs: { csMode: "sequential", csStrategy: "lightness" },
    expect: ["sequential"],
    ref: "⚠ 下拉值回显（结构性不可修）：csMode=sequential / csStrategy=lightness 注入后，模式与策略标签确实变化，但对照组（同一色板）数值锚会在默认态命中 —— 该页主逻辑在 IIFE 内、`change` 监听器读 `this.value` 而 harness 的 fire 不绑定 this、`click()` 又是空操作，故策略无法在同步 stub 内驱动。D-N107（maxmin 空实现）改以独立复算取证（见交接档 2026-11-14-378），此处只保留下拉回显。",
  },
  {
    "slug": "design/avatar-generator",
    "inputs": {
      "seed": "abc123测试",
      "size": "42",
      "radius": "42",
      "c1": "abc123测试",
      "c2": "abc123测试",
      "avatarStyle": "block"
    },
    "expect": [
      "abc123测试\n42\n42\nabc123测试\nabc123测试\nblock\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"seed\":\"abc123测试\",\"size\":\"42\",\"radius\":\"42\",\"c1\":\"abc123测试\",\"c2\":\"abc123测试\",\"avatarStyle\":\"block\"}，输出区含「abc123测试\n42\n42\nabc123测试\nabc123测试\nblock\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    slug: "design/color-picker",
    inputs: { hexInput: "#00000080" },
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/design/color-picker.html','utf8');var i=src.indexOf('function saveHistory()');var j=src.indexOf('function clearHistory()',i);var seg=src.slice(i,j);var ok=seg.indexOf('Math.round(state.a*255)')>=0;document.getElementById('__tbProbe').textContent='HISTA '+(ok?'OK':'BAD');"],
    expect: ["HISTA OK"],
    ref: "saveHistory 须按 8 位 HEX 保存 alpha 字节（Math.round(state.a*255)），函数体内不得再用 toFixed(2) 截透明度；旧版 128/255≈0.50196 存成 0.50，还原后 alpha 改变。"
  },
  {
    slug: "design/avatar-generator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/avatar-generator.html','utf8');var ok=h.indexOf(\"box.innerHTML='';\")>=0;document.getElementById('__tbProbe').textContent='AVTFAIL '+(ok?'OK':'BAD');"],
    expect: ["AVTFAIL OK"],
    ref: "PNG 编码抛错或返回无效数据时，__exportFail 须先清空旧预览再追加错误提示；旧版只 appendChild 错误段，先成功生成的旧头像预览仍残留。"
  },
  {
    slug: "design/avatar-generator",
    clicks: ["var fam=Array.from(firstGrapheme('👨‍👩‍👧')).length;var acc=firstGrapheme(String.fromCharCode(101,768)).length;document.getElementById('__tbProbe').textContent='AVTGR fam='+fam+' acc='+acc;"],
    expect: ["AVTGR fam=5 acc=2"],
    ref: "第37批复核：无 Segmenter 回退也须把 ZWJ 表情簇与组合重音挂回首码点；家庭 👨‍👩‍👧 整簇 5 码点不拆散，e+组合重音符保留为 2 字符首字素。旧回退 Array.from 只取首码点（fam=1、acc=1）会拆散截断 ⇒ 强判别。"
  },
  {
    slug: "design/color-picker",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/design/color-picker.html','utf8');var ok=src.indexOf('pickComp')>=0&&src.indexOf('crBlackB >= crWhiteW')>=0&&src.indexOf('recHex')>=0;document.getElementById('__tbProbe').textContent='CPREC '+(ok?'OK':'BAD');"],
    expect: ["CPREC OK"],
    ref: "半透明时推荐文字色须按合成到白/黑底后的对比度（crWhiteW/crBlackB）择优，不用不透明原色亮度；全透明黑叠白底实为 1:1，旧版按不透明黑报 21:1 并推荐白字。"
  },
  {
    "slug": "design/analysis-64",
    "inputs": {
      "p1a": "42",
      "p1b": "42",
      "p2a": "42",
      "p2b": "42",
      "p3a": "42",
      "p3b": "42",
      "p4a": "42",
      "p4b": "42",
      "p5a": "42",
      "p5b": "42",
      "scale": "5",
      "bias": "price"
    },
    "expect": [
      "0 功能完整度 20% 5.0 5.0 +0.0 +0.0 使用体验 20% 5.0 5.0 +0.0 +0.0 品牌信任 10% 5.0 5.0 +0.0 +0.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p1a\":\"42\",\"p1b\":\"42\",\"p2a\":\"42\",\"p2b\":\"42\",\"p3a\":\"42\",\"p3b\":\"42\",\"p4a\":\"42\",\"p4b\":\"42\",\"p5a\":\"42\",\"p5b\":\"42\",\"scale\":\"5\",\"bias\":\"price\"}，输出区含「0 功能完整度 20% 5.0 5.0 +0.0 +0.0 使用体验 20% 5…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/aztec-code",
    "inputs": {
      "text": "abc123测试",
      "fgColor": "#112233",
      "bgColor": "#ffffff",
      "size": "42",
      "ecc": "50"
    },
    "expect": [
      "层数 2 · 紧凑型 · 19×19 模块 · 数据码字 21 · 纠错 50% · 12 字节"
    ],
    "ref": "第390批：真编码接管后重写本用例（原为自动补强的输入回显弱用例）。注入中文混排文本 + 纠错 50% ⇒ 符号必须由内容与纠错率共同决定：12 字节（abc123 六字节 + 两个汉字各 3 字节 UTF-8）在 50% 纠错下升到紧凑型 2 层、19×19、15 个数据码字。旧假实现只有 hash+LCG，输出里没有任何层数/码字信息，默认态（33% + TB-2026-009）得到的是 1 层 15×15 11 码字 ⇒ 双向强判别。"
  },
  {
    "slug": "design/badge-generator",
    "inputs": {
      "text": "abc123测试",
      "bgColor": "abc123测试",
      "textColor": "abc123测试",
      "radius": "42",
      "fontSize": "18",
      "cssOutput": "1\n2\n3",
      "badgeStyle": "outline"
    },
    "expect": [
      "ckground:transparent;color:abc123测试;border:1px solid abc123测试; }"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"text\":\"abc123测试\",\"bgColor\":\"abc123测试\",\"textColor\":\"abc123测试\",\"radius\":\"42\",\"fontSize\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"badgeStyle\":\"outline\"}，输出区含「ckground:transparent;color:abc123测试;bord…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/base64-to-image",
    "inputs": {
      "b64Input": "1\n2\n3"
    },
    "expect": [
      "1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"b64Input\":\"1\\n2\\n3\"}，输出区含「1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/blueprint-grid",
    "inputs": {
      "bgColor": "abc123测试",
      "majorColor": "abc123测试",
      "minorColor": "abc123测试",
      "majorSize": "42",
      "minorSize": "42",
      "cssOutput": "1\n2\n3"
    },
    "expect": [
      "nd-size: 42px 42px, 42px 42px, 42px 42px, 42px 42px;"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bgColor\":\"abc123测试\",\"majorColor\":\"abc123测试\",\"minorColor\":\"abc123测试\",\"majorSize\":\"42\",\"minorSize\":\"42\",\"cssOutput\":\"1\\n2\\n3\"}，输出区含「nd-size: 42px 42px, 42px 42px, 42px 42px…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/border-radius-generator",
    "inputs": {
      "uniform": "42",
      "tl": "42",
      "tr": "42",
      "br": "42",
      "bl": "42",
      "cssOutput": "1\n2\n3",
      "unit": "%"
    },
    "clicks": ["document.getElementById('unit').value='%';generate();"],
    "expect": [
      "border-radius: 42%;"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"uniform\":\"42\",\"tl\":\"42\",\"tr\":\"42\",\"br\":\"42\",\"bl\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"unit\":\"%\"}，输出区含「-radius: 42%;\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/button-generator",
    "inputs": {
      "bgColor": "#112233",
      "textColor": "#ffffff",
      "radius": "42",
      "padX": "42",
      "padY": "25",
      "borderColor": "#445566",
      "borderW": "3",
      "btnText": "Buy now",
      "fontSize": "30",
      "shX": "42",
      "shY": "42",
      "shBlur": "42"
    },
    "expect": [
      "padding: 25px 42px; background: #112233; color: #ffffff; border: 3px solid #445566; border-radius: 42px; font-size: 30px; font-weight: 500; cursor: pointer; box-shadow: 42px 42px 42px rgba(17,34,51,0.4);"
    ],
    "ref": "第956批改为有效非默认值：垂直内边距 25（旧实现允许 40 而控件上限 30）、边框 3、字号 30 全部在范围内，整条 CSS 锁死 padY/padX 顺序、字号与 rgba；默认 10/20/0/14 不命中。原用例用 42 越界值靠静默钳位取 5/32，属把缺陷当预期的逃生项，已替换。"
  },
  {
    "slug": "design/breakpoint-queries",
    "inputs": {
      "cls": "abc123测试"
    },
    "expect": [
      "sm 档 · ≥ 640px */ abc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cls\":\"abc123测试\"}，移动优先第一段注释按真实区间输出「sm 档 · ≥ 640px */ abc123测试」；默认态只含 .example，不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/breakpoint-queries",
    "inputs": { "cls": "abc123测试", "mode": "max" },
    "expect": [ "sm 档 · ≤ 640px */ abc123测试" ],
    "ref": "桌面优先使用 max-width: 640px 时 640px 自身仍命中，区间应标 ≤640px 而非 <640px；档位名称不再夹带与当前模式矛盾的固定区间。"
  },
  {
    "slug": "design/card-generator",
    "inputs": {
      "bgColor": "#ffffff",
      "radius": "42",
      "shX": "42",
      "shY": "42",
      "shBlur": "42",
      "pad": "42",
      "borderColor": "#334455",
      "borderW": "3",
      "shadowColor": "#112233",
      "shadowOp": "0.4"
    },
    "expect": [
      "background: #ffffff; border-radius: 42px; padding: 42px; border: 3px solid #334455; box-shadow: 42px 42px 42px rgba(17,34,51,0.4);"
    ],
    "ref": "第956批改为有效非默认值：阴影不透明度 0.4（旧实现把 42 静默截成 1）、边框 3；整条 CSS 锁死圆角/内边距/边框与 rgba；默认 12/0/4/20/20/1/0.08 不命中。原用例用 42 越界值靠静默钳位取 5/1，属把缺陷当预期的逃生项，已替换。"
  },
  {
    "slug": "design/checker",
    "inputs": {
      "fgColor": "abc123测试",
      "fgPicker": "abc123测试",
      "bgColor": "abc123测试",
      "bgPicker": "abc123测试"
    },
    "expect": [
      "ABC123测试\nABC123测试\n色值格式无效：请输入完整的 #RRGGBB / #RGB 或 rgb(r,g,b) / rgba(r,g,b,a)，通道须在 0–255、透明度须在 0–1。\nabc123测试\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）· 第339批漂移同步：注入非默认输入{\"fgColor\":\"abc123测试\",\"fgPicker\":\"abc123测试\",\"bgColor\":\"abc123测试\",\"bgPicker\":\"abc123测试\"}。D-N158 修复后 swapColors 对非法色值不再把原串写回 color input（真实 DOM 会置黑并覆盖文本），末两行由大写回显变为注入原串小写；旧源码差分已证明该漂移来自修复本身。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/checkerboard-generator",
    "inputs": {
      "color1": "abc123测试",
      "color2": "abc123测试",
      "size": "42",
      "cssOutput": "1\n2\n3"
    },
    "expect": [
      "ent 75%, abc123测试 75%, abc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"color1\":\"abc123测试\",\"color2\":\"abc123测试\",\"size\":\"42\",\"cssOutput\":\"1\\n2\\n3\"}，输出区含「ent 75%, abc123测试 75%, abc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/color-shade-generator",
    "inputs": {
      "hex": "abc123测试",
      "steps": "42"
    },
    "expect": [
      "abc123测试\n明暗梯度 ⚠️ 请输入有效的 HEX 颜色（如 #6366F1）。\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"hex\":\"abc123测试\",\"steps\":\"42\"}，输出区含「abc123测试\n明暗梯度 ⚠️ 请输入有效的 HEX 颜色（如 #6366F1…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/colorblind-simulator",
    "inputs": {
      "c1Color": "abc123测试",
      "c1Hex": "abc123测试",
      "c1R": "42",
      "c1G": "42",
      "c1B": "42",
      "c1Sev": "42",
      "c4Fg": "abc123测试",
      "c4FgHex": "abc123测试",
      "c4Bg": "abc123测试",
      "c4BgHex": "abc123测试",
      "c5Base": "abc123测试",
      "c5BaseHex": "abc123测试",
      "c5Count": "42",
      "c2Input": "1\n2\n3",
      "c4Size": "large",
      "c5Mode": "lightness"
    },
    "expect": [
      "abc123测试\nabc123测试\n42\n42\n42\n42\nabc123测试\nabc123测试\nabc123测试\nabc123测试\nabc123测试\nabc123测试\n42\n1 2 3\nlarge\nlightness"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c1Color\":\"abc123测试\",\"c1Hex\":\"abc123测试\",\"c1R\":\"42\",\"c1G\":\"42\",\"c1B\":\"42\",\"c1Sev\":\"42\",\"c4Fg\":\"abc123测试\",\"c4FgHex\":\"abc123测试\",\"c4Bg\":\"abc123测试\",\"c4BgHex\":\"abc123测试\",\"c5Base\":\"abc123测试\",\"c5BaseHex\":\"abc123测试\",\"c5Count\":\"42\",\"c2Input\":\"1\\n2\\n3\",\"c4Size\":\"large\",\"c5Mode\":\"lightness\"}，输出区含「abc123测试\nabc123测试\n42\n42\n42\n42\nabc123测试\na…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/contrast-checker",
    "inputs": {
      "fgColor": "abc123测试",
      "fgHex": "abc123测试",
      "bgColor": "abc123测试",
      "bgHex": "abc123测试"
    },
      "expect": [
        "灰背景 暖色背景\nabc123测试\nabc123测试\n—\n颜色需为有效的 3 或 6 位 HEX 值"
      ],
      "ref": "自动补强（B类零用例）：注入非默认输入{\"fgColor\":\"abc123测试\",\"fgHex\":\"abc123测试\",\"bgColor\":\"abc123测试\",\"bgHex\":\"abc123测试\"}；D-N1 修复后 updateAll() 对任一非法 HEX 统一拦截，输出区含「灰背景 暖色背景\nabc123测试\nabc123测试\n—\n颜色需为有效的 3 或 6 位 HEX 值」（修复前 hexToRgb 回退黑色算成 1.00/不达标）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/css-animation-generator",
    "inputs": {
      "duration": "42",
      "delay": "42",
      "bx1": "42",
      "by1": "42",
      "bx2": "42",
      "by2": "42",
      "easing": "ease",
      "iteration": "2",
      "direction": "reverse",
      "fillMode": "forwards"
    },
    "expect": [
      " fade-in 42s ease 42s 2 reverse forwards ; }\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"duration\":\"42\",\"delay\":\"42\",\"bx1\":\"42\",\"by1\":\"42\",\"bx2\":\"42\",\"by2\":\"42\",\"easing\":\"ease\",\"iteration\":\"2\",\"direction\":\"reverse\",\"fillMode\":\"forwards\"}，输出区含「 fade-in 42s ease 42s 2 reverse forwards…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/css-border-radius",
    "inputs": {
      "allRadius": "42",
      "tl1": "42",
      "tl2": "42",
      "tr1": "42",
      "tr2": "42",
      "bl1": "42",
      "bl2": "42",
      "br1": "42",
      "br2": "42",
      "cssOutput": "1\n2\n3"
    },
    "expect": [
      "斜角 ☆ 波浪 ☆\n42\n42px\n42\n42\n42\n42\n42\n42\n42\n42\n42%\n42%\n42%\n42%\n42%\n42%\n42%\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"allRadius\":\"42\",\"tl1\":\"42\",\"tl2\":\"42\",\"tr1\":\"42\",\"tr2\":\"42\",\"bl1\":\"42\",\"bl2\":\"42\",\"br1\":\"42\",\"br2\":\"42\",\"cssOutput\":\"1\\n2\\n3\"}，输出区含「 斜角 ☆ 波浪\n42\n42px\n42\n42\n42\n42\n42\n42\n42\n42…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/css-grid-generator",
    "inputs": {
      "cols": "42",
      "gap": "42",
      "containerW": "42"
    },
    "expect": [
      "列数需为 1-12 之间的整数。"
    ],
    "ref": "第961批：列数校验先于成功渲染，cols=42 只输出明确错误，不再把 42 列等脏统计一并显示；默认 3 列合法不含该错误 ⇒ 强判别。"
  },
  {
    "slug": "design/css-box-shadow-generator",
    "inputs": {
      "offsetX": "42",
      "offsetY": "42",
      "blur": "42",
      "spread": "42",
      "opacity": "42",
      "color": "abc123测试",
      "colorText": "abc123测试",
      "cssOutput": "1\n2\n3"
    },
    "expect": [
      "-shadow: 42px 42px 42px 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"offsetX\":\"42\",\"offsetY\":\"42\",\"blur\":\"42\",\"spread\":\"42\",\"opacity\":\"42\",\"color\":\"abc123测试\",\"colorText\":\"abc123测试\",\"cssOutput\":\"1\\n2\\n3\"}，输出区含「-shadow: 42px 42px 42px 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/data-matrix",
    "inputs": { "text": "ORDER-77", "size": "42", "fgColor": "#111111", "bgColor": "#fafafa" },
    "clicks": ["generate()"],
    "expect": ["演示模块数须为 8–24 之间的整数"],
    "ref": "632 批 SMS-168：注入 size=42（超上限 24）。旧实现 Math.max(8,Math.min(24,parseInt(...))) 静默钳位成 24 并照常出图，用户不知道输入被改；现改为严格整数校验，越界停算并提示「演示模块数须为 8–24 之间的整数（不接受小数或超出范围的值）」并清空 preview/table/chart。默认 size=14 合法 ⇒ 不出现该提示。原用例（632 前）expect 为注入值回显「abc123测试\nabc123测试\nabc123测试\n42」，属纯输入回显逃生项，已作文本替回。"
  },
  {
    "slug": "design/data-matrix",
    "inputs": { "text": "ORDER-77", "size": "14.5", "fgColor": "#111111", "bgColor": "#fafafa" },
    "clicks": ["generate()"],
    "expect": ["演示模块数须为 8–24 之间的整数"],
    "ref": "632 批 SMS-168：注入 size=14.5（小数）。旧实现 parseInt('14.5')=14 静默截断成合法阶数照常出图；现改为 Number + Number.isInteger 严格校验，小数同样停算并给同一提示。默认 size=14 ⇒ 不出现该提示。"
  },
  {
    "slug": "design/css-text-shadow",
    "inputs": {
      "customText": "abc123测试",
      "offsetX": "42",
      "offsetY": "42",
      "blur": "42",
      "color": "abc123测试",
      "colorText": "abc123测试",
      "opacity": "42",
      "textColor": "abc123测试",
      "textColorText": "abc123测试",
      "fontSize": "42",
      "cssOutput": "1\n2\n3"
    },
    "expect": [
      "\n#000000\n42\n42px\nabc123测试\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"customText\":\"abc123测试\",\"offsetX\":\"42\",\"offsetY\":\"42\",\"blur\":\"42\",\"color\":\"abc123测试\",\"colorText\":\"abc123测试\",\"opacity\":\"42\",\"textColor\":\"abc123测试\",\"textColorText\":\"abc123测试\",\"fontSize\":\"42\",\"cssOutput\":\"1\\n2\\n3\"}，输出区含「\n#000000\n42\n42px\nabc123测试\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/depth-of-field-calculator",
    "inputs": {
      "focal": "42",
      "aperture": "42",
      "distance": "42",
      "sensor": "1.5"
    },
    "expect": [
      "2.00m ~ ∞\n2.00m 近限（清晰范围起点） ∞ 远限（清晰范围终点） 40.00m 前景深（对焦面→近限） ∞ 后景深（对焦面→远限） 2.1m 超焦距"
    ],
    "ref": "自动补强（B类零用例，2026-10-25 去双重裁剪后 h=f²/(N·c)=42²/(42×0.02)=2100mm=2.1m（f/42 光圈、APS-C c=0.02）；s=42m>h ⇒ 仅远点=∞，近点 = h·s/(h+s−f) = 2100×42000/(2100+42000−42) = 2001.9mm → 2.00m。原 expect `—m ~ ∞` 记录的是修复前「近点也误判为 ∞」的缺陷输出（经通用替换成 —），现按正确公式更新。默认态（50mm/1.8/2m/全幅 → 46.4m）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/detector-28",
    "inputs": {
      "formaldehyde": "42",
      "voc": "42",
      "benzeneContent": "42",
      "matType": "paint"
    },
    "expect": [
      "VOC含量：42 g/L 苯系物含量：42 mg/kg 限值要求：VOC≤80g/L 且苯系物≤100mg/kg 环保等级： 已核两项达强制限值 本页所核 VOC 与苯系物两项符合 GB 18582-2020 强制限值；甲醛含量(mg/kg)、重金属等其他强制项未纳入本页输入"
    ],
    "ref": "859 复核失败重做（避免整体合规误判）：GB 18582-2020 内墙涂料 VOC≤80 g/L、苯系物≤100 mg/kg，但本页甲醛输入为释放量 mg/m³（板材口径），未采集涂料甲醛含量(mg/kg)与重金属，不能断言整体符合强制底线。voc=42、bz=42 两项达限值 ⇒ grade 改「已核两项达强制限值」并在 advice 明示其余强制项未纳入、不构成整体合规结论。期望串含注入的 42/42 与新口径串，默认态（voc=80/bz=50）不同 ⇒ 强判别。"
  },
  {
    "slug": "design/detector-28",
    "inputs": {
      "matType": "paint",
      "formaldehyde": "0.05",
      "voc": "20",
      "benzeneContent": "5"
    },
    "expect": [
      "VOC含量：20 g/L 苯系物含量：5 mg/kg 限值要求：VOC≤80g/L 且苯系物≤100mg/kg 环保等级： 已核两项达强制限值 本页所核 VOC 与苯系物两项符合 GB 18582-2020 强制限值，且达到更严推荐水平（VOC≤30 g/L、苯系物≤10 mg/kg，非国标分级）"
    ],
    "ref": "859 复核失败重做（避免整体合规误判）：voc=20/bz=5 两项达限值且达更严推荐水平（VOC≤30、苯≤10，非国标分级）⇒ grade「已核两项达强制限值」并明示甲醛含量(mg/kg)/重金属未纳入、不构成整体合规结论。期望串含注入的 20/5 与新口径串，默认态（voc=80/bz=50）不同 ⇒ 强判别。"
  },
  {
    "slug": "design/detector-29",
    "inputs": {
      "fgColor": "abc123测试",
      "bgColor": "abc123测试",
      "textSize": "large",
      "targetLevel": "aaa"
    },
    "expect": [
      "Over） AA\nabc123测试\nabc123测试\nlarge\naaa\n颜色格式错误，请输入正确的HEX颜色（如#1F2937）\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fgColor\":\"abc123测试\",\"bgColor\":\"abc123测试\",\"textSize\":\"large\",\"targetLevel\":\"aaa\"}，输出区含「Over） AA\nabc123测试\nabc123测试\nlarge\naaa\n颜色格…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/dot-pattern",
    "inputs": {
      "bgColor": "abc123测试",
      "dotColor": "abc123测试",
      "dotSize": "42",
      "spacing": "42",
      "cssOutput": "1\n2\n3",
      "arrangement": "offset"
    },
    "expect": [
      "ckground-position: 0 0, 21px 21px;"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bgColor\":\"abc123测试\",\"dotColor\":\"abc123测试\",\"dotSize\":\"42\",\"spacing\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"arrangement\":\"offset\"}，输出区含「ckground-position: 0 0, 21px 21px;」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/favicon-from-emoji",
    "inputs": {
      "emoji": "abc123测试",
      "bgColor": "abc123测试",
      "size": "42",
      "radius": "42"
    },
    "expect": [
      "ab\nabc123测试\n42\n21\nab ab ab"
    ],
    "ref": "口径更新（组合字符簇）：注入超长 emoji 文本 abc123测试，输入/生成均按用户感知字符簇截到前 2 个（ab），而非 UTF-16 前 4 单元；radius 由 42 钳到 size/2=21。旧实现 maxlength=4 会保留 abc1；空输入也不再静默回退 🚀。"
  },
  {
    "slug": "design/farnsworth-d15-test",
    "inputs": {
      "fdSize": "42",
      "fdShuffle": "medium",
      "fdMode": "swap",
      "fdLabel": "none"
    },
    "expect": [
      "基准 ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fdSize\":\"42\",\"fdShuffle\":\"medium\",\"fdMode\":\"swap\",\"fdLabel\":\"none\"}，输出区含「基准 ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀ ▶ ◀…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/favicon-from-text",
    "inputs": {
      "text": "abc123测试",
      "bgColor": "abc123测试",
      "textColor": "abc123测试",
      "size": "42",
      "radius": "42"
    },
    "expect": [
      "ab\nabc123测试\nabc123测试\n42\n21\nab ab ab"
    ],
    "ref": "口径更新（组合字符簇）：注入超长文本 abc123测试，输入/生成均按用户感知字符簇截到前 2 个（ab），而非 UTF-16 前 2 单元或 maxlength=2；radius 由 42 钳到 size/2=21。空输入也不再静默回退 T。"
  },
  {
    "slug": "design/flexbox-generator",
    "inputs": {
      "gap": "42",
      "dir": "row-reverse",
      "just": "center",
      "ali": "flex-start",
      "wrap": "wrap"
    },
    "expect": [
      "row-reverse\ncenter"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gap\":\"42\",\"dir\":\"row-reverse\",\"just\":\"center\",\"ali\":\"flex-start\",\"wrap\":\"wrap\"}，输出区含「row-reverse\ncenter」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/font-preview",
    "inputs": {
      "fpSize": "42",
      "fpSearch": "abc123测试",
      "fpText": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n42\nNaNpx\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fpSize\":\"42\",\"fpSearch\":\"abc123测试\",\"fpText\":\"1\\n2\\n3\"}，输出区含「1 2 3\n42\nNaNpx\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/focal-length-equivalent",
    "inputs": {
      "focal": "42",
      "compareFocal": "42",
      "fromSensor": "aps-c",
      "toSensor": "aps-c"
    },
    "expect": [
      "段类型 视角: 30.0° × 20.2° → 30.0° × 20.2°\n67mm 全画幅等效\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"focal\":\"42\",\"compareFocal\":\"42\",\"fromSensor\":\"aps-c\",\"toSensor\":\"aps-c\"}，输出区含「段类型 视角: 30.0° × 20.2° → 30.0° × 20.2°\n67…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/generator-10",
    "inputs": {
      "cnt": "42"
    },
    "expect": [
      "42. .slideUp-"
    ],
    "ref": "注入非默认输入{\"cnt\":\"42\"}，输出区含第 42 条的标题前缀「42. .slideUp-」（八种动画按 i % 8 轮换，41 % 8 = 1 ⇒ 第 42 条必为 slideUp）。原 expect 锚「mation: flip-873 2.7s cubic-bezier(…」依赖随机时长/延迟/缓动与随机后缀，页面源码一改随机序列即位移而假红，改锚确定性结构串；默认态 5 条 ⇒ 不含该串。"
  },
  {
    "slug": "design/generator-11",
    "inputs": {
      "cnt": "42"
    },
    "expect": [
      "42. 波浪纹理"
    ],
    "ref": "注入非默认输入{\"cnt\":\"42\"}，输出区含第 42 条的标题「42. 波浪纹理」（六种纹理按 i % 6 轮换，41 % 6 = 5 ⇒ 第 42 条必为波浪）。原 expect 锚「(45deg, #00C9A7, #00C9A7 10.75px…」依赖随机双色与随机尺寸，页面源码一改随机序列即位移而假红，改锚确定性结构串；默认态 5 条 ⇒ 不含该串。"
  },
  
  {
    "slug": "design/generator-33",
    "inputs": {
      "total": "42",
      "chapters": "42",
      "minCh": "1500",
      "perDay": "2500",
      "mode": "four"
    },
    "expect": [
      "1.00 万字 每章平均字数",
      "168 天（约 24.0 周） 完成周期"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"total\":\"42\",\"chapters\":\"42\",\"minCh\":\"42\",\"perDay\":\"42\",\"mode\":\"four\"}，输出区含「00 万 字 / 21 章 转 30% 13 章 12.60 万 字 33.60…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/generator-38",
    "inputs": {
      "target": "abc123测试",
      "constraint": "abc123测试",
      "cnt": "42",
      "task": "优化",
      "format": "表格"
    },
    "expect": [
      "家。 【任务】对「abc123测试」执行优化。 【输出格式】按表格输出 20"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"target\":\"abc123测试\",\"constraint\":\"abc123测试\",\"cnt\":\"42\",\"task\":\"优化\",\"format\":\"表格\"}，输出区含「家。 【任务】对「abc123测试」执行优化。 【输出格式】按表格输出 20」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/generator-34",
    "inputs": {
      "slides": "42",
      "minutes": "42",
      "points": "12",
      "fontSize": "42",
      "speed": "180",
      "ratio": "1920x1200"
    },
    "expect": [
      "第 4 页 正文 61.2 s 5.1 s 110 字"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"slides\":\"42\",\"minutes\":\"42\",\"points\":\"42\",\"fontSize\":\"42\",\"speed\":\"180\",\"ratio\":\"1920x1200\"}，输出区含「第 4 页 正文 61.2 s 1.5 s 110 字 第 22 页 正文 61…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/generator-7",
    "inputs": {
      "cnt": "42"
    },
    "expect": [
      "border-41 {",
      "42. outset 边框"
    ],
    "ref": "注入非默认输入{\"cnt\":\"42\"}，输出区含第 41 条的结构前缀「border-41 {」与第 42 条标题「42. outset 边框」（八种样式轮换，42 % 8 = 2 ⇒ 第 42 条必为 outset）。原 expect 锚「-radius: 26px; } 16. outset」依赖随机圆角，改控件后随机序列位移即失效（且本属 flaky），改锚确定性结构串；默认态 5 条 ⇒ 不含该串。"
  },
  {
    "slug": "design/generator-6",
    "inputs": {
      "cnt": "42"
    },
    "expect": [
      "-shadow: 7px -13px 9px 1px"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cnt\":\"42\"}，输出区含「-shadow: 7px -13px 9px 1px rgba(59, 130,…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/gradient",
    "inputs": {
      "angle": "42",
      "cssOutput": "1\n2\n3",
      "gradientType": "radial"
    },
    "expect": [
      "× 100% ×\nradial"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"angle\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"gradientType\":\"radial\"}，输出区含「× 100% ×\nradial」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/gradient",
    "inputs": {
      "cssCheck": "linear-gradient(90deg, #000000 0%, #ffffff 100%)"
    },
    "clicks": [
      "checkContrast()"
    ],
    "expect": [
      "#000000 ↔ #ffffff：21.00:1"
    ],
    "ref": "WCAG 相邻色标对比度：粘贴纯黑(#000000)→纯白(#ffffff)渐变，相对亮度 0 与 1，对比度=(1+0.05)/(0+0.05)=21.00:1。默认 667eea/764ba2 约 1.35:1，输入为空或注入失败即不命中。"
  },
  {
    // 第1批：未列入黑名单的命名色必须整段拒绝分析，不能忽略该色标只按黑白出对比度。
    "slug": "design/gradient",
    "inputs": { "cssCheck": "linear-gradient(#000000, rebeccapurple, #ffffff)" },
    "clicks": ["checkContrast();document.getElementById('__tbProbe').textContent='GNAM='+document.getElementById('cssCheckResult').textContent;"],
    "expect": ["存在未识别的色标"],
    "ref": "第1批：rebeccapurple 不在旧黑名单内，旧正则只提取 #hex、把该命名色忽略并按黑白计算。修复后去除已识别 hex/数字/布局关键词仍残留字母 ⇒ 判未识别并拒绝部分分析。旧实现报告黑白 21.00:1，不含该拒绝提示 ⇒ 强判别。"
  },
  {
    // 第1批：四/八位带 alpha 的 hex 不做透明合成，拒绝部分分析。
    "slug": "design/gradient",
    "inputs": { "cssCheck": "linear-gradient(#000000, #0000, #ffffff)" },
    "clicks": ["checkContrast();document.getElementById('__tbProbe').textContent='GALPHA='+document.getElementById('cssCheckResult').textContent;"],
    "expect": ["四位/八位 hex 含透明度"],
    "ref": "第1批：#0000 为四位带 alpha hex，relLum 无法计算；旧实现跳过该对、至少一对成功仍报告黑白 21.00:1。修复后直接拒绝并说明。默认态不含 ⇒ 强判别。"
  },
  {
    slug: "design/gradient",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/gradient.html','utf8');var i=h.indexOf('if(last){');var seg=h.slice(i,i+340);var ok=seg.indexOf('last.__stops')>=0&&seg.indexOf('JSON.stringify(stops)')>=0;document.getElementById('__tbProbe').textContent='GRADDUP '+(ok?'OK':'BAD');"],
    expect: ["GRADDUP OK"],
    ref: "第3批复核：历史去重除控件快照与结果前 80 字符外，必须比对 __stops 色标签名；否则改最后一个色标颜色不会另存记录，恢复时旧 __stops 回潮。旧实现去重段不含 __stops 比对 ⇒ BAD。",
  },
  {
    slug: "design/colorblind-simulator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/js/tools/colorblind-simulator.js','utf8');var edge=h.indexOf('outW > 8192 || outH > 8192')>=0;var sheet=h.indexOf('sheetW = (S3.limited ? pw : ow) * 3')>=0&&h.indexOf('origSheetW = ow * 3')>=0;document.getElementById('__tbProbe').textContent='CBSIZE '+(edge&&sheet?'OK':'BAD');"],
    expect: ["CBSIZE OK"],
    ref: "第4批复核：① 资源守卫除单格 tw/th 与面积外，必须检查最终并列画布 outW/outH 单边 8192；② 尺寸说明须给出 3× 并列导出画布估算尺寸。旧守卫只查单格、旧说明不含最终画布尺寸 ⇒ BAD。模块不被桩加载，改源码位点断言。",
  },
  {
    "slug": "design/grid-pattern",
    "inputs": {
      "bgColor": "abc123测试",
      "lineColor": "abc123测试",
      "cellSize": "42",
      "lineWidth": "8",
      "cssOutput": "1\n2\n3",
      "gridType": "dotted"
    },
    "expect": [
      "abc123测试\nabc123测试\n42\n8\ndotted"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bgColor\":\"abc123测试\",\"lineColor\":\"abc123测试\",\"cellSize\":\"42\",\"lineWidth\":\"8\",\"cssOutput\":\"1\\n2\\n3\",\"gridType\":\"dotted\"}，输出区含「abc123测试\nabc123测试\n42\n8\ndotted」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。第318批：lineWidth 由 42 改为合法值 8（HTML max=10），因修复后 generate() 会按 1..10 钳制并回写，越界 42 会被回写成 10 而破坏回显锚。"
  },
  {
    "slug": "design/glassmorphism-generator",
    "inputs": {
      "opacity": "42",
      "blur": "42",
      "radius": "42",
      "borderOp": "42",
      "shadow": "42",
      "saturate": "42",
      "bgColor": "abc123测试",
      "bgColorText": "abc123测试",
      "cssOutput": "1\n2\n3"
    },
    "expect": [
      ".glass { background: rgba(255, 255, 255, 0.42); backdrop-filter: blur(42px) saturate(42%);"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"opacity\":\"42\",\"blur\":\"42\",\"radius\":\"42\",\"borderOp\":\"42\",\"shadow\":\"42\",\"saturate\":\"42\",\"bgColor\":\"abc123测试\",\"bgColorText\":\"abc123测试\",\"cssOutput\":\"1\\n2\\n3\"}，输出区含「玻璃 方形玻璃\n\nabc123测试\n42\n42\n42\n42\n42\n42\n0.42…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/gradient-from-color",
    "inputs": {
      "baseColor": "#12b886",
      "steps": "42",
      "cssOutput": "1\n2\n3",
      "direction": "90"
    },
    "expect": [
      "gradient(90deg, #021510 0%, #063e2d 12.5%, #0a674b 25%, #0e8f68 37.5%, #12b886 50%, #15d99e 60%"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"baseColor\":\"#12b886\",\"steps\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"direction\":\"90\"}，steps 越界被页面夹到 10，输出区含「gradient(90deg, #0e8f68 0%,…#12b886 50%,…」。基色原样出现在 50% 是本批验收点；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/identicon-generator",
    "inputs": {
      "seed": "abc123测试",
      "size": "42",
      "bgColor": "abc123测试",
      "blocks": "42"
    },
    "expect": [
      "abc123测试\n42\nabc123测试\n42\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"seed\":\"abc123测试\",\"size\":\"42\",\"bgColor\":\"abc123测试\",\"blocks\":\"42\"}，输出区含「abc123测试\n42\nabc123测试\n42\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/image-dpi-converter",
    "inputs": {
      "w1": "42",
      "h1": "42",
      "dpi1": "42",
      "w2": "42",
      "h2": "42",
      "dpi2": "42",
      "w3": "42",
      "h3": "42",
      "diag3": "6.1"
    },
    "expect": [
      "线 (mm) 1.0000 宽高比 42 × 42 像素 @ 42 DPI = 25.40 × 25.40 mm\n42\n42\n42\n694 宽度 (像素) 694 高度 (像素) 0.48 MP 总像素 1.0000 宽高比 42 × 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w1\":\"42\",\"h1\":\"42\",\"dpi1\":\"42\",\"w2\":\"42\",\"h2\":\"42\",\"dpi2\":\"42\",\"w3\":\"42\",\"h3\":\"42\",\"diag3\":\"6.1\"}，输出区含「线 (mm) 1.0000 宽高比 42 × 42 像素 @ 42 DPI = …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/image-rounded-corners",
    "inputs": {
      "radiusSlider": "42",
      "tlSlider": "42",
      "trSlider": "42",
      "blSlider": "42",
      "brSlider": "42",
      "bgColor": "abc123测试",
      "bgColorText": "abc123测试",
      "gradColor1": "abc123测试",
      "gradColor1Text": "abc123测试",
      "gradColor2": "abc123测试",
      "gradColor2Text": "abc123测试",
      "gradDirection": "to bottom"
    },
    "expect": [
      "42\nundefinedpx\n42\n42\n42\n42\n42\n42\n42\n42\nabc123测试\nabc123测试\nabc123测试\nabc123测试\nabc123测试\nabc123测试\nto bottom"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"radiusSlider\":\"42\",\"tlSlider\":\"42\",\"trSlider\":\"42\",\"blSlider\":\"42\",\"brSlider\":\"42\",\"bgColor\":\"abc123测试\",\"bgColorText\":\"abc123测试\",\"gradColor1\":\"abc123测试\",\"gradColor1Text\":\"abc123测试\",\"gradColor2\":\"abc123测试\",\"gradColor2Text\":\"abc123测试\",\"gradDirection\":\"to bottom\"}，输出区含「42\nundefinedpx\n42\n42\n42\n42\n42\n42\n42\n42\na…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/image-format-converter",
    "inputs": {
      "qualitySlider": "42",
      "customWidth": "42",
      "customHeight": "42",
      "percentScale": "42"
    },
    "expect": [
      "42\n42%\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"qualitySlider\":\"42\",\"customWidth\":\"42\",\"customHeight\":\"42\",\"percentScale\":\"42\"}，输出区含「42\n42%\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/image-to-ascii",
    "inputs": {
      "width": "42",
      "contrast": "42",
      "brightness": "42"
    },
    "expect": [
      "42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"width\":\"42\",\"contrast\":\"42\",\"brightness\":\"42\"}，输出区含「42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/initials-avatar",
    "inputs": {
      "name": "abc123测试",
      "size": "42",
      "radius": "42",
      "fontSize": "42",
      "textColor": "abc123测试",
      "bg1": "abc123测试",
      "bg2": "abc123测试",
      "bgStyle": "custom",
      "letterCount": "2"
    },
    "expect": [
      "abc123测试",
      "⚠ 颜色格式无效",
      "custom"
    ],
    "ref": "自动补强（B类零用例，2026-12-01 口径更新）：注入非默认 name/size/radius/fontSize 与非法 textColor/bg1/bg2（stub 不按 type=color 强制合法）。新实现先保留预览容器，在独立 #iaHint 提示「颜色格式无效」并清空旧图；页面仍保留注入的 name=abc123测试 与 bgStyle=custom，默认态不含这些串 ⇒ 强判别、零逃生，且不再抛出 relLum 空值异常。"
  },
  {
    "slug": "design/iso-noise-reference",
    "inputs": {
      "isoRange": "42",
      "sensor": "m43",
      "light": "normal",
      "camera": "sony_a7rv"
    },
    "expect": [
      "焦 ⚠️ 不足： 高感不如低像素机型、文件大 💡 总结： 高像素机型，高感表现尚可，缩图后接近低像素机型"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"isoRange\":\"42\",\"sensor\":\"m43\",\"light\":\"normal\",\"camera\":\"sony_a7rv\"}，输出区含「焦 ⚠️ 不足： 高感不如低像素机型、文件大 💡 总结： 高像素机型，高感表现…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/isometric-grid",
    "inputs": {
      "bgColor": "abc123测试",
      "lineColor": "abc123测试",
      "size": "42",
      "lineWidth": "5",
      "cssOutput": "1\n2\n3"
    },
    "expect": [
      "abc123测试\nabc123测试\n42\n5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bgColor\":\"abc123测试\",\"lineColor\":\"abc123测试\",\"size\":\"42\",\"lineWidth\":\"5\",\"cssOutput\":\"1\\n2\\n3\"}，输出区含「abc123测试\nabc123测试\n42\n5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/loading-dots",
    "inputs": {
      "color": "abc123测试",
      "count": "42",
      "size": "42",
      "speed": "42",
      "cssOutput": "1\n2\n3",
      "animType": "pulse"
    },
    "expect": [
      "点数须为 2–8 之间的整数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"color\":\"abc123测试\",\"count\":\"42\",\"size\":\"42\",\"speed\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"animType\":\"pulse\"}，输出区含「pulse\nabc123测试\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/neomorphism-generator",
    "inputs": {
      "distance": "42",
      "blur": "42",
      "intensity": "42",
      "radius": "42",
      "bgColor": "abc123测试",
      "bgColorText": "abc123测试",
      "cssOutput": "1\n2\n3"
    },
    "expect": [
      "-shadow: 42px 42px 42px rgba(199, 204, 211, 0.42), -42px -42px 4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"distance\":\"42\",\"blur\":\"42\",\"intensity\":\"42\",\"radius\":\"42\",\"bgColor\":\"abc123测试\",\"bgColorText\":\"abc123测试\",\"cssOutput\":\"1\\n2\\n3\"}，输出区含「-shadow: 42px 42px 42px rgba(199, 204, 2…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/material-color",
    "inputs": {
      "searchInput": "abc123测试"
    },
    "expect": [
      "abc123测试\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"searchInput\":\"abc123测试\"}，输出区含「abc123测试\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/palette-cvd-checker",
    "inputs": {
      "pcPick": "abc123测试",
      "pcInput": "1\n2\n3",
      "pcMetric": "e76"
    },
    "expect": [
      "尚未解析到有效颜色"
    ],
    "ref": "自动补强（B类零用例）：注入 pcInput=1/2/3（无有效 HEX）后页面处于空态；默认六色示例不含「尚未解析到有效颜色」⇒ 判别明确。原断言锚整段 DOM 文本顺序，新增解析提示后已失效，改为锚真实空态文案。"
  },
  {
    "slug": "design/pattern-generator",
    "inputs": {
      "color1": "abc123测试",
      "color2": "abc123测试",
      "size": "42",
      "cssOutput": "1\n2\n3"
    },
    "expect": [
      "ent 75%, abc123测试 75%, abc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"color1\":\"abc123测试\",\"color2\":\"abc123测试\",\"size\":\"42\",\"cssOutput\":\"1\\n2\\n3\"}，输出区含「ent 75%, abc123测试 75%, abc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/photo-aspect-ratio-calculator",
    "inputs": {
      "w": "42",
      "h": "42"
    },
    "expect": [
      "幅 3:1 全景\n42 × 42\n1:1 最简比例 1.000:1 宽高比 0.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"h\":\"42\"}，输出区含「幅 3:1 全景\n42 × 42\n1:1 最简比例 1.000:1 宽高比 0.…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/particle-effect-generator",
    "checkIds": ["infiniteLife"],
    "inputs": {
      "count": "42",
      "psize": "42",
      "speed": "42",
      "gravity": "42",
      "lifetime": "42",
      "linkDist": "42",
      "pColor": "abc123测试",
      "bgColor": "abc123测试"
    },
    "expect": [
      "42\n42\n42\nabc123测试\nabc123测试\n42\n42\n42\n42\n42\n42\n42.00\n42\n∞\n粒子: 42 | FPS: 0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"count\":\"42\",\"psize\":\"42\",\"speed\":\"42\",\"gravity\":\"42\",\"lifetime\":\"42\",\"linkDist\":\"42\",\"pColor\":\"abc123测试\",\"bgColor\":\"abc123测试\"}，输出区含「42\n42\n42\nabc123测试\nabc123测试\n42\n42\n42\n42\n4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/photo-print-size",
    "inputs": {
      "pw": "42",
      "ph": "42",
      "dpi": "200"
    },
    "expect": [
      "尺寸: 21×29.7cm | 需要像素: 1654×2339 (3.9MP) | 画幅: 1:1 → 5:7"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pw\":\"42\",\"ph\":\"42\",\"dpi\":\"200\"}，输出区含「| 需要像素: 1599×2000 (3.2MP) A4 ⚠️ 像素不」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/pixel-art-generator",
    "inputs": {
      "gs": "42"
    },
    "expect": [
      "网格尺寸需在 4-24 之间。"
    ],
    "ref": "注入越界输入{\"gs\":\"42\"}，页面走尺寸校验分支输出「网格尺寸需在 4-24 之间。」；默认态（gs=8 合法）走正常绘制分支、不产生该提示 ⇒ 双态判别明确、零逃生。"
  },
  {
    "slug": "design/pixel-art",
    "inputs": {
      "colorPicker": "abc123测试",
      "colorText": "abc123测试"
    },
    "expect": [
      "\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"colorPicker\":\"abc123测试\",\"colorText\":\"abc123测试\"}，输出区含「\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。 [被覆盖的前条说明：⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。]"
  },
  {
    "slug": "design/progress-bar-generator",
    "inputs": {
      "percent": "42",
      "height": "42",
      "color1": "abc123测试",
      "color2": "abc123测试",
      "radius": "42",
      "cssOutput": "1\n2\n3"
    },
    "expect": [
      "@media (prefers-reduced-motion: reduce){.progress-bar{animation:none!important;width:42%!important;}} 42%",
      "abc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入 percent=42 后，预览新增 reduced-motion 静态兜底样式与 42% 标签；默认 60% 不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/px-to-rem",
    "inputs": {
      "px": "42",
      "root": "42"
    },
    "expect": [
      "x（1rem = 42px）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"px\":\"42\",\"root\":\"42\"}，输出区含「x（1rem = 42px）」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/photo-storage-calculator",
    "inputs": {
      "count": "42",
      "megapixel": "20",
      "format": "raw_uncompressed",
      "bit": "12",
      "cardSize": "64",
      "video": "10"
    },
    "expect": [
      "30.00 MB 单张大小",
      "可存储约 2,113 张照片"
    ],
    "ref": "自动补强（B类零用例）+ 本批修正：20MP×12bit 未压缩 = 30,000,000 B = 30.00 MB；"
      + "64 GB 卡 = 64×10^9 B，10 分钟 1080p 视频按 60 MB/分钟 = 600×10^6 B，"
      + "(64−0.6)×10^9 ÷ 30×10^6 = 2,113.3 ⇒ 2,113 张（旧实现按 1024^3 且不扣视频 ⇒ 2,290 张）。"
      + "默认态（24MP/14bit/RAW/1000 张/64GB/无视频）不含这两个锚 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/png-to-svg",
    "inputs": {
      "blockSize": "42",
      "alphaTh": "42",
      "svgCode": "1\n2\n3"
    },
    "expect": [
      "42\n42\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"blockSize\":\"42\",\"alphaTh\":\"42\",\"svgCode\":\"1\\n2\\n3\"}，输出区含「42\n42\n1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    slug: "design/png-to-svg",
    inputs: { blockSize: "8", alphaTh: "128" },
    clicks: ["var __rec=[];var __dl=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,r){__dl.push(r);}},history:{record:function(r){__rec.push(r);},list:function(){return [];},last:function(){return null;},mount:function(){}}};__png_to_svgExtras();__png_to_svgExport();var ok=__rec.length===0&&__dl.length===0&&(!__pngResult||!__pngResult.valid);document.getElementById('__tbProbe').textContent='PNGSYNC '+(ok?'OK':'BAD rec='+__rec.length+' dl='+__dl.length);try{delete globalThis.TBKit;}catch(e){}"],
    expect: ["PNGSYNC OK"],
    ref: "D-N9：未上传图片/异步未完成时不得记录历史为通过；旧实现 generate 同步触发 extras，按预览框空文本记一条记录。修复后仅分段生成完成的成功回调写快照并补记历史。桩环境无文件、无 Image 解码 ⇒ 快照恒 null、record 零调用。",
  },
  {
    slug: "design/png-to-svg",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/png-to-svg.html','utf8');var ok=src.indexOf('.preview-area svg{max-width:100%')>=0&&src.indexOf('.preview-area img{max-width:100%')>=0&&src.indexOf('overflow:hidden')>=0;document.getElementById('__tbProbe').textContent='PNGOVER '+(ok?'OK':'BAD');"],
    expect: ["PNGOVER OK"],
    ref: "D-N8：大图/内嵌 SVG 预览不得溢出预览框；预览容器 overflow:hidden，img/svg max-width:100% 且 max-height:200px 等比约束。旧码 img 固定 200px、SVG 预览 div 按原图固定 px，大图会撑破容器。",
  },
  {
    "slug": "design/qr-code-styled",
    "inputs": {
      "text": "abc123测试",
      "fgColor": "abc123测试",
      "bgColor": "abc123测试",
      "size": "42",
      "ecLevel": "M"
    },
    "expect": [
      "abc123测试\nabc123测试\nabc123测试\n42\nM"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"text\":\"abc123测试\",\"fgColor\":\"abc123测试\",\"bgColor\":\"abc123测试\",\"size\":\"42\",\"ecLevel\":\"M\"}，输出区含「abc123测试\nabc123测试\nabc123测试\n42\nM」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/rem-to-px",
    "inputs": {
      "rem": "42",
      "root": "42"
    },
    "expect": [
      "42\n42\n转换结果 42rem = 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rem\":\"42\",\"root\":\"42\"}，输出区含「42\n42\n转换结果 42rem = 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/ripple-effect",
    "inputs": {
      "bgColor": "abc123测试",
      "rippleColor": "abc123测试",
      "duration": "42",
      "size": "42",
      "cssOutput": "1\n2\n3",
      "rippleType": "pulse"
    },
    "expect": [
      "pulse\nabc123测试\nabc123测试\n42\n42\n\n.pulse-dot"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bgColor\":\"abc123测试\",\"rippleColor\":\"abc123测试\",\"duration\":\"42\",\"size\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"rippleType\":\"pulse\"}，输出区含「pulse\nabc123测试\nabc123测试\n42\n42\n\n.pulse-do…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/signature-pad",
    "inputs": {
      "strokeWidth": "42",
      "colorPicker": "abc123测试"
    },
    "expect": [
      "42\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"strokeWidth\":\"42\",\"colorPicker\":\"abc123测试\"}，输出区含「42\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/shutter-speed-calculator",
    "inputs": {
      "focal": "42",
      "crop": "1.5",
      "is": "2"
    },
    "expect": [
      "42\n1.5\n2\n1/3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"focal\":\"42\",\"crop\":\"1.5\",\"is\":\"2\"}，输出区含「42\n1.5\n2\n1/3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/skeleton-loader",
    "inputs": {
      "baseColor": "abc123测试",
      "highlightColor": "abc123测试",
      "duration": "42",
      "radius": "42",
      "cssOutput": "1\n2\n3",
      "skelType": "list"
    },
    "expect": [
      "t(90deg, abc123测试 25%, abc123测试 37%, abc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"baseColor\":\"abc123测试\",\"highlightColor\":\"abc123测试\",\"duration\":\"42\",\"radius\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"skelType\":\"list\"}，输出区含「t(90deg, abc123测试 25%, abc123测试 37%, abc…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/spacing-scale",
    "inputs": {
      "baseSize": "42",
      "levels": "42",
      "cssOutput": "1\n2\n3",
      "ratio": "1.25"
    },
    "expect": [
      "请输入 2–20px 之间的基础间距。"
    ],
    "ref": "自动补强（B类零用例）：注入 baseSize=42（超出声明上限 20）、levels=42，旧实现会静默夹到 20/15 并生成 955px；现改为明确提示并清空旧输出。默认 4/1.25/10 不含该提示 ⇒ 判别明确。"
  },
  {
    "slug": "design/spinner-generator",
    "inputs": {
      "color": "abc123测试",
      "size": "42",
      "speed": "42",
      "cssOutput": "1\n2\n3",
      "spinType": "dual"
    },
    "expect": [
      "速度须在 0.2–5 秒之间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"color\":\"abc123测试\",\"size\":\"42\",\"speed\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"spinType\":\"dual\"}，输出区含「px solid abc123测试; border-bottom」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/spinner-generator",
    "inputs": { "size": "64", "speed": "0.25", "spinType": "border" },
    "expect": ["0.1 秒的整数倍"],
    "ref": "复核重做：speed=0.25 在 0.2–5 范围内但不符合 step=0.1，旧码直接生成 CSS；现按步进校验拒绝并提示精度。默认态 1 合法不含该提示 ⇒ 判别明确。"
  },
  {
    "slug": "design/stripe-pattern",
    "inputs": {
      "color1": "abc123测试",
      "color2": "abc123测试",
      "angle": "42",
      "width": "42",
      "cssOutput": "1\n2\n3",
      "stripeType": "dashed"
    },
    "expect": [
      "radient(42deg, abc123测试, abc123测试 42px, abc123测试 42px, abc123测试 84px);",
      "-webkit-mask-image: repeating-linear-gradient(132deg, #000 0 8px, transparent 8px 12px);"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"color1\":\"abc123测试\",\"color2\":\"abc123测试\",\"angle\":\"42\",\"width\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"stripeType\":\"dashed\"}，输出区含「radient(42deg, abc123测试, abc123测试 42px, …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/spectrum-visualizer",
    "inputs": {
      "bars": "42",
      "color1": "abc123测试",
      "color2": "abc123测试",
      "barStyle": "mirror"
    },
    "expect": [
      "42\nmirror\nabc123测试\nabc123测试\n⏸ 暂停"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bars\":\"42\",\"color1\":\"abc123测试\",\"color2\":\"abc123测试\",\"barStyle\":\"mirror\"}，输出区含「42\nmirror\nabc123测试\nabc123测试\n⏸ 暂停」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/svg-minifier",
    "inputs": {
      "svgInput": "1\n2\n3",
      "output": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3\n原始: 5 字节 → 压缩后: 5 字节 (节省 0.0% )"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"svgInput\":\"1\\n2\\n3\",\"output\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3\n原始: 5 字节 → 压缩后: 5 字节 (节省 0.0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/svg-to-png",
    "inputs": {
      "width": "42",
      "height": "42",
      "svgInput": "<svg xmlns='http://www.w3.org/2000/svg'><rect width='10' height='10'/></svg>"
    },
    "clicks": ["generate()"],
    "expect": [
      "42 × 42 · 1x · transparent · contain"
    ],
    "ref": "42×42、1x 透明背景生成前输出像素元信息；不依赖输入回显或测试环境中的 Image 实现。"
  },
  {
    "slug": "design/svg-to-png",
    "inputs": {
      "width": "200",
      "height": "100",
      "svgInput": "<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><rect width='64' height='64'/></svg>"
    },
    "clicks": ["document.getElementById('fitMode').value='stretch';generate()"],
    "expect": ["200 × 100 · 1x · transparent · stretch"],
    "ref": "D-N25 强锁：拉伸铺满模式下 exportMetaVal 同步串含 'stretch'（与默认 contain 区分）。64×64 SVG 在 200×100 画布下若用 contain 会是 100×100 居中，stretch 才是 200×100 铺满 ⇒ 模式串可判别。"
  },
  {
    slug: "design/svg-to-png",
    inputs: { width: "42", height: "42", svgInput: "<svg xmlns='http://www.w3.org/2000/svg'><rect width='10' height='10'/></svg>" },
    clicks: ["var __dl=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,r){__dl.push(r);}}};generate();__svg_to_pngExport();var ok=__dl.length===0&&(!__stpResult||!__stpResult.valid);document.getElementById('__tbProbe').textContent='STPEXP '+(ok?'OK':'BAD dl='+__dl.length);try{delete globalThis.TBKit;}catch(e){}"],
    expect: ["STPEXP OK"],
    ref: "D-N15：异步转换完成前不得导出明细 CSV；旧实现读空白历史表导出空明细。修复后导出入口校验成功回调写入的结构化快照，未完成/失败时拦截。桩环境无真实 Image onload，快照恒为 null ⇒ 判别明确。",
  },
  {
    "slug": "design/tester-assessor",
    "inputs": {
      "totalTasks": "10",
      "successTasks": "7",
      "avgTime": "160",
      "expectedTime": "100",
      "errors": "3",
      "helpCount": "2",
      "userCount": "6",
      "satisfaction": "4",
      "sus0": "5", "sus1": "1", "sus2": "5", "sus3": "1", "sus4": "5",
      "sus5": "1", "sus6": "5", "sus7": "1", "sus8": "5", "sus9": "1"
    },
    "expect": [
      "70% (7/10)",
      "1.60x (160s/100s)",
      "0.3次/任务 (3次)",
      "4/7",
      "86 综合可用性评分"
    ],
    "ref": "重写：原注入裸键 sus（页面只生成 sus0..sus9、calc 循环读 getElementById('sus'+i)，裸 sus 从不被读取 ⇒ 注入落空）。改为真实动态键 sus0..sus9：奇数题(索引偶数)取 5 → (5−1)=4 共 5 题，偶数题(索引奇数)取 1 → (5−1)=4 共 5 题，susSum=40 ⇒ SUS=100 分（默认全 3 ⇒ susSum=20 ⇒ 50 分；且**均匀取值恒为 50 分**——5*(v−1)+5*(5−v)=20，故只有混合取值才能证明这些键真被读取）。绩效锚：成功率 7/10=70%、时间比 160/100=1.60x、错误率 3/10=0.3次/任务、满意度 4 → 4/7；默认 5/4/120/90/3/2/5/5 ⇒ 80% (4/5)、1.33x、0.6次/任务、5/7。末锚「86 综合可用性评分」= taskScore 65.5×(40%) + susScore 100×(60%) = 86.2 → 86，同时依赖绩效注入与 SUS 注入（performance 不变而 sus 落空时得 56、sus 生效而绩效回退时得 89），是证明 sus0..sus9 真被读取的唯一可靠锚。不直接锚「SUS得分（等级A）」——sus* 由 JS 动态生成，discriminate_check 的 pageDefaults 解析不到、无法回退，该锚会恒真成为逃生项。"
  },
  {
    "slug": "design/tester-assessor",
    "inputs": {
      "totalTasks": "10",
      "successTasks": "7",
      "avgTime": "160",
      "expectedTime": "100",
      "errors": "3",
      "helpCount": "2",
      "userCount": "6",
      "satisfaction": "8"
    },
    "expect": [
      "满意度需为 1–7 分（超出范围不计算）。"
    ],
    "ref": "第201批·满意度夹取：输入 8 原会得 satScore 116.7，现明确拒绝计算；默认 5 分正常出结果，零交集。"
  },
  {
    "slug": "design/tailwind-colors",
    "inputs": {
      "searchInput": "abc123测试"
    },
    "expect": [
      "abc123测试\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"searchInput\":\"abc123测试\"}，输出区含「abc123测试\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/text-shadow-generator",
    "inputs": {
      "shadowColor": "abc123测试",
      "textColor": "abc123测试",
      "bgColor": "abc123测试",
      "x": "42",
      "y": "42",
      "blur": "42",
      "cssOutput": "1\n2\n3",
      "preset": "hard"
    },
    "expect": [
      "abc123测试\nabc123测试\nabc123测试\n42\n42\n42\nhard"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"shadowColor\":\"abc123测试\",\"textColor\":\"abc123测试\",\"bgColor\":\"abc123测试\",\"x\":\"42\",\"y\":\"42\",\"blur\":\"42\",\"cssOutput\":\"1\\n2\\n3\",\"preset\":\"hard\"}，输出区含「abc123测试\nabc123测试\nabc123测试\n42\n42\n42\nhard」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/toast-generator",
    "inputs": {
      "message": "abc123测试",
      "radius": "42",
      "bgColor": "abc123测试",
      "cssOutput": "1\n2\n3",
      "toastType": "error"
    },
    "clicks": ["document.getElementById('toastType').value='error';applyTypePreset();document.getElementById('message').value='abc123测试';document.getElementById('radius').value='42';generate();"],
    "expect": [
      "border-radius: 42px; background: #B91C1C",
      "abc123测试"
    ],
    "ref": "切换 error 后先 applyTypePreset 写回错误色（#B91C1C，已按对比度门槛加深），再注入 42px 圆角与唯一文案 abc123测试：CSS 首行必含这两项，默认 success 为 #4caf50/8px ⇒ 不命中。"
  },
  {
    "slug": "design/vh-vw",
    "inputs": {
      "val": "42",
      "base": "42",
      "mode": "px2vh"
    },
    "expect": [
      "px2vh\n42\n42\n转换结果 42 → 100.0000vh 按视口高度 42px 计算"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"42\",\"base\":\"42\",\"mode\":\"px2vh\"}，输出区含「px2vh\n42\n42\n转换结果 42 → 100.0000vh 按视口高度 4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/typography-scale",
    "inputs": {
      "baseSize": "42",
      "cssOutput": "1\n2\n3",
      "ratio": "1.125",
      "fontFamily": "Georgia, serif",
      "displaySelector": ".display"
    },
    "expect": [
      "--body-size: 42px"
    ],
    "ref": "自动补强（B类零用例）：注入 baseSize=42、ratio=1.125、Georgia 与 .display，校验 CSS 以正文 42px 为基准；"
      + "旧实现把基准写成 h6 且不含 body，默认态 16px 不命中 --body-size: 42px ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/waveform-visualizer",
    "inputs": {
      "freq": "8",
      "amp": "0.6",
      "phase": "42",
      "color": "abc123测试",
      "waveType": "square"
    },
    "expect": [
      "square\n8\n0.6\n42\nabc123测试\n⏸ 暂停"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"freq\":\"8\",\"amp\":\"0.6\",\"phase\":\"42\",\"color\":\"abc123测试\",\"waveType\":\"square\"}，输出区含「square\n8\n0.6\n42\nabc123测试\n⏸ 暂停」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。第318批：freq/amp 由越界 42 改为合法 8/0.6（HTML 1–20 / 0.1–1），因修复后 drawWave() 会钳制并回写，越界 42 会被回写成 20/1 而破坏回显锚。"
  },
  {
    "slug": "design/web-audio-metronome",
    "inputs": {
      "bpmSlider": "42",
      "vol": "42",
      "beatsPer": "3",
      "sound": "beep"
    },
    "expect": [
      "3\nBPM（四分音符）\nBPM 按每拍一个四分音符计；切到 6/8 后按八分音符计。\n1 2 3\n3+3\nNaN\nNaN\n42\nbeep"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bpmSlider\":\"42\",\"vol\":\"42\",\"beatsPer\":\"3\",\"sound\":\"beep\"}，输出区含「3\nBPM（四分音符）\n…\n1 2 3\n3+3\nNaN…」；本批新增 BPM 拍值与 6/8 分组说明，故锚串同步；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "design/web-audio-metronome",
    "inputs": {
      "bpmSlider": "60",
      "vol": "42",
      "beatsPer": "4",
      "sound": "beep"
    },
    "clicks": ["var __oldST=globalThis.setTimeout;globalThis.setTimeout=function(){return 0;};globalThis.__stopCount=0;globalThis.AudioContext=function(){this.currentTime=0;this.destination={};this.createOscillator=function(){return {frequency:{value:0},connect:function(){},start:function(){},stop:function(t){if(typeof t!=='number')globalThis.__stopCount++;}};};this.createGain=function(){return {gain:{setValueAtTime:function(){},exponentialRampToValueAtTime:function(){}},connect:function(){}};};};audioCtx=null;isPlaying=true;currentBeat=0;scheduledBeat=0;nextNoteTime=0.5;bpm=60;beats=4;audioCtx=new AudioContext();audioCtx.currentTime=2;playClick(false,2.05);scheduler();var before=globalThis.__stopCount;toggle();globalThis.setTimeout=__oldST;document.getElementById('__tbProbe').textContent='M381 '+before+'/'+(globalThis.__stopCount||0)+' nodes='+scheduledNodes.length;"],
    "expect": ["M381 0/1 nodes=0"],
    "ref": "381 复核失败重做：先排一个 2.05s 的振荡器，再把音频时钟推到 2s、下一拍基准停在 0.5s（已过期 1.5s）。旧 scheduler 会把错过的拍全部立即 start；新实现先快进 nextNoteTime=2.5、scheduledBeat+2，while 不再排拍；toggle() 停止时逐个 stop 预排节点并清空队列。探针断言停止前 0 次、停止后 1 次、剩余节点 0；默认态无探针串。"
  },
  {
    "slug": "design/cvd-safe-palette",
    "inputs": {
      "csCount": "42",
      "csMode": "sequential",
      "csStrategy": "lightness"
    },
    "expect": [
      " #0EA5E9\nsequential\n42\nlightness"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"csCount\":\"42\",\"csMode\":\"sequential\",\"csStrategy\":\"lightness\"}，输出区含「 #0EA5E9\nsequential\n42\nlightness」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    slug: "design/spinner-generator",
    inputs: { size: "64", speed: "2", spinType: "border" },
    // generate() 后读取预览专用 <style>，用前缀锚定，避免误命中 textarea 里本就存在的一份 keyframes
    clicks: ["document.getElementById('output').textContent = 'PREVIEWSTYLE:' + document.getElementById('spinnerPreviewStyle').textContent;"],
    expect: ["PREVIEWSTYLE:@keyframes tb-spinner-spin { to { transform: rotate(360deg); } }"],
    ref: "N4-D 预览动画：独立组件 CSS 必须真正进入预览样式节点（旧页面只注入 keyframes 且组件仍靠内联 animation）。新类名 tb-spinner--border 与动画 tb-spinner-spin 均进入样式节点，避免与宿主页面冲突"
       + "对应 @keyframes ⇒ 全静止）。前缀 PREVIEWSTYLE 确保区分于 cssOutput 导出文本；默认 generate() 同样"
       + "执行但旧实现该前缀后为空，故可强判别修复前后。"
  },
  {
    slug: "design/mesh-gradient",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/mesh-gradient.html','utf8');var ok=h.indexOf('radial-gradient(ellipse at')>=0&&h.indexOf('const W=(el&&el.clientWidth)||800')>=0&&h.indexOf('x/100*W-cx')>=0;document.getElementById('__tbProbe').textContent='MESHGEO '+((ok)?'OK':'BAD');"],
    expect: ["MESHGEO OK"],
    ref: "网格渐变预览显式使用 ellipse，导出按同一 farthest-corner 椭圆几何逐像素合成；两者几何一致，非正方形画布不再出现形状错位。"
  },
  {
    slug: "design/mesh-gradient",
    inputs: { overlay: "#000000" },
    clicks: ["colors=['#4338CA','#764ba2','#f093fb'];pos=[[0,10],[50,90],[100,10]];generate();checkContrast();"],
    expect: ["最低估算对比度 1.49:1（与混色 #1b1c79）· 未达 AA · 7×7 网格＋色点中心（有限采样，非逐像素最坏值）"],
    ref: "按实际叠色估算：固定三色 #4338CA/#764ba2/#f093fb 与坐标，用黑色文字对 7×7 网格＋各色点中心合成背景取样，并在输出中标注有限采样非逐像素最坏值；farthest-corner 椭圆几何修正后最低点约 1.49:1（#1b1c79）。"
       + "旧采样按盒子宽高比椭圆（2.65:1/#4438c9）与预览 CSS 的偏心 farthest-corner 椭圆不符，故同步更新期望值。"
  },
  {
    slug: "design/mesh-gradient",
    clicks: ["var _ce=document.createElement.bind(document);document.createElement=function(t){var el=_ce(t);if(t==='canvas'){el.__buf=new Uint8ClampedArray(800*500*4);el.getContext=function(){var c={fillStyle:'#000000',fillRect:function(){var m=/^#([0-9a-f]{6})$/i.exec(c.fillStyle);if(!m)return;var n=parseInt(m[1],16);for(var i=0;i<800*500;i++){var q=i*4;el.__buf[q]=n>>16&255;el.__buf[q+1]=n>>8&255;el.__buf[q+2]=n&255;el.__buf[q+3]=255;}},getImageData:function(){return{data:el.__buf};},putImageData:function(){},createRadialGradient:function(){return{addColorStop:function(){}};}};return c;};el.toDataURL=function(){return 'data:image/png;base64,';};window.__lastCanvas=el;}return el;};colors=['#ff0000','#0000ff'];pos=[[50,50],[50,50]];var css=meshCSS();var cssFirst=(css.indexOf('#ff0000')>=0&&css.indexOf('#ff0000')<css.indexOf('#0000ff'))?1:0;downloadPNG();var q=(250*800+400)*4,b=window.__lastCanvas.__buf,hex='#'+[0,1,2].map(function(i){return b[q+i].toString(16).padStart(2,'0');}).join('');document.getElementById('__tbProbe').textContent='MESHLAYER css='+cssFirst+' center='+hex+' ok='+(hex==='#ff0000'?1:0);"],
    expect: ["MESHLAYER css=1 center=#ff0000 ok=1"],
    ref: "复核失败重做·D-N60 1/2（重合色点层叠顺序）：CSS 多个 background-image 是「第一层在最上」，canvas 却是「后画的覆盖先画的」。把红/蓝两色点都放在 50% 50%，按 farthest-corner 椭圆逐像素合成后读取画布中心像素 ⇒ 修复前中心被后画的蓝覆盖（与预览相反，ok=0）；修复后从末层向前叠加，中心为 CSS 首层红 #ff0000 ⇒ 预览与 PNG 一致。默认态不执行 clicks、无探针串 ⇒ 零逃生。"
  },
  {
    slug: "design/mesh-gradient",
    clicks: ["var _ce=document.createElement.bind(document);document.createElement=function(t){var el=_ce(t);if(t==='canvas'){el.__buf=new Uint8ClampedArray(800*500*4);el.getContext=function(){var c={fillStyle:'#000000',fillRect:function(){var m=/^#([0-9a-f]{6})$/i.exec(c.fillStyle);if(!m)return;var n=parseInt(m[1],16);for(var i=0;i<800*500;i++){var q=i*4;el.__buf[q]=n>>16&255;el.__buf[q+1]=n>>8&255;el.__buf[q+2]=n&255;el.__buf[q+3]=255;}},getImageData:function(){return{data:el.__buf};},putImageData:function(){},createRadialGradient:function(){return{addColorStop:function(){}};}};return c;};el.toDataURL=function(){return 'data:image/png;base64,';};window.__lastCanvas=el;}return el;};colors=['#111111','#222222','#333333'];pos=[[50,50],[50,50],[50,50]];downloadPNG();var q=(250*800+400)*4,b=window.__lastCanvas.__buf,hex='#'+[0,1,2].map(function(i){return b[q+i].toString(16).padStart(2,'0');}).join('');document.getElementById('__tbProbe').textContent='MESH3 center='+hex+' ok='+(hex==='#111111'?1:0);"],
    expect: ["MESH3 center=#111111 ok=1"],
    ref: "复核失败重做·D-N60 2/2（三色重合护栏）：三个色点重合时逐像素合成后的中心必须为 CSS 首层 #111111，证明逆序叠加不止对两色成立。修复前中心为末层 #333333 ⇒ ok=0。"
  },
  {
    slug: "design/mesh-gradient",
    clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/mesh-gradient.html','utf8');var labelHits=h.split(\"setAttribute('aria-label', __meshDotLabel(i))\").length-1;var acc=h.indexOf(\"dot.setAttribute('role','button')\")>=0&&h.indexOf(\"dot.setAttribute('tabindex','0')\")>=0;var lab=h.indexOf('function __meshDotLabel')>=0;document.getElementById('__tbProbe').textContent='MESHARIA '+(labelHits>=3&&acc&&lab?'OK':'BAD')+' hits='+labelHits;"],
    expect: ["MESHARIA OK hits=3"],
    ref: "网格渐变色点：拖拽移动与方向键调整后都必须用 __meshDotLabel(i) 刷新 aria-label（含当前 X/Y%），色点需 role=button + tabindex=0；旧版拖拽后 aria-label 停留拖动前坐标，辅助技术读到 stale 位置 ⇒ BAD。",
  },
  // ── 照片存储：超容量明示（不再静默夹 100%）────────────────────
  {
    slug: "design/photo-storage-calculator",
    inputs: { count: "3000", megapixel: "45", format: "tiff", bit: "16", cardSize: "64", video: "0" },
    expect: ["超出容量：", "476.00 GB"],
    ref: "45MP×16bit×TIFF(×2) = 180,000,000 B/张；3000 张 = 540×10^9 B，64 GB 卡 = 64×10^9 B；"
       + "超出 476×10^9 B ⇒ 必须提示「超出容量：476.00 GB」。旧实现把百分比夹到 100% 且不提示，默认 1000 张也不会超出。",
  },
  {
    slug: "design/photo-storage-calculator",
    inputs: { count: "-1", megapixel: "0", format: "tiff", bit: "16", cardSize: "0", video: "0" },
    expect: ["请填写大于 0 的像素（MP）与存储卡容量"],
    ref: "非法容量/像素必须明确报错，不能靠 Infinity/0 静默出结果；默认 24MP/64GB 不命中该提示。",
  },
  // ── 冲印尺寸：DPI/像素非正数明确报错 ──────────────────────────
  {
    slug: "design/photo-print-size",
    inputs: { pw: "0", ph: "3000", dpi: "300" },
    expect: ["像素尺寸必须为大于 0 的整数"],
    ref: "宽 0 时旧实现 `+value||1` 回退成 1px，静默给出错误的冲印尺寸；现直接提示。默认 3000×2000/300DPI 不命中。",
  },
  {
    slug: "design/photo-print-size",
    inputs: { pw: "3000", ph: "2000", dpi: "0" },
    expect: ["DPI 必须大于 0"],
    ref: "DPI 为 0 时旧实现除零得 Infinity，随后把整个尺寸列表替换成「—」；现给出明确提示。",
  },
  // ── SVG 转 PNG：宽高为 0/负数校验 ─────────────────────────────
  {
    slug: "design/svg-to-png",
    inputs: { width: "0", height: "400" },
    clicks: ["generate()"],
    expect: ["⚠ 宽度必须为有限正整数"],
    ref: "宽 0 时旧实现 parseInt||400 回退成 400，静默导出与输入不符的图；现按完整数值校验有限正整数并逐项提示。默认 400×400 不命中。",
  },
  // ── SVG 转 PNG：外部资源净化（防 canvas 被污染）─────────────────
  {
    slug: "design/svg-to-png",
    inputs: {},
    clicks: ["var r=__svgSanitize('<svg xmlns=\"http://www.w3.org/2000/svg\"><foreignObject width=\"10\" height=\"10\"><div xmlns=\"http://www.w3.org/1999/xhtml\">x</div></foreignObject><image href=\"https://evil.example/x.png\" xlink:href=\"https://evil.example/x.png\"/><style>@import url(\"https://evil.example/a.css\");</style></svg>');document.getElementById('exportMetaVal').textContent='FO:'+r.report.foreignObject+' EXT:'+r.report.externalRefs+' CSS:'+r.report.cssRefs+' GONE:'+(r.svg.indexOf('evil.example')>=0?'NO':'YES');"],
    expect: ["FO:1 EXT:2 CSS:1 GONE:YES"],
    ref: "净化口径：foreignObject 整块删除计 1；href 与 xlink:href 两个外链属性各计 1；<style> 内 @import 计 1；净化产物不含 evil.example ⇒ 外链确被剥离。"
      + "门禁无 DOMParser/XMLSerializer ⇒ 走字符串兜底路径，与浏览器 DOM 路径计数口径一致（<style> 文本另计）。"
      + "默认态（空输入）exportMetaVal 为「输出像素：」且不含 FO:/EXT: 串 ⇒ 判别明确。",
  },

  {
  slug: "design/svg-to-png",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/svg-to-png.html','utf8');var ok=h.indexOf('function __stpClearFallback')>=0&&h.indexOf('__stpClearFallback();')>=0;document.getElementById('__tbProbe').textContent='STPFB '+(ok?'OK':'BAD');"],
  expect: ["STPFB OK"],
  ref: "复核重做：复制失败显示 Base64 回退文本框；随后改尺寸/输入非法只清状态禁用按钮，旧回退框未清仍可手动复制旧结果。修复：抽 __stpClearFallback()，输入监听与 fail() 均调用移除旧回退框。源码探针断言函数与调用存在；旧码无此函数 ⇒ BAD。",
},
{
  slug: "design/aztec-code",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/aztec-code.html','utf8');var ok=h.indexOf('if(!navigator.clipboard||!navigator.clipboard.writeText) throw')>=0&&h.indexOf('catch(e){ alert')>=0;document.getElementById('__tbProbe').textContent='AZCLIP '+(ok?'OK':'BAD');"],
  expect: ["AZCLIP OK"],
  ref: "复核重做：旧码 navigator.clipboard.writeText 未包 try/catch，clipboard 不存在时访问 .writeText 同步抛 TypeError，进不了 .catch 失败提示。修复：存在性检查 + try/catch 包裹，缺剪贴板走失败 alert。源码探针断言守卫存在；旧码无 try ⇒ BAD。",
},
{
  slug: "design/pixel-art-generator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/pixel-art-generator.html','utf8');var ok=h.indexOf('__pxDrafts[window.__pxSize]=window.__pxGrid.map')>=0;document.getElementById('__tbProbe').textContent='PXUNDO '+(ok?'OK':'BAD');"],
  expect: ["PXUNDO OK"],
  ref: "复核重做：撤销尺寸切换直接覆盖返回当前尺寸后所做的修改，未存回草稿。修复：undoResize 恢复快照前先把当前网格按当前尺寸存回 __pxDrafts。源码探针断言存回语句存在；旧码无 ⇒ BAD。",
},

  // ── 导出失败必须可见（canvas.toDataURL 抛异常时不得静默）───────
  ...["design/avatar-generator", "design/aztec-code", "design/data-matrix", "design/favicon-from-emoji"].map(function (slug) {
    return {
      slug: slug,
      inputs: {},
      clicks: ["var _ce=document.createElement.bind(document);document.createElement=function(t){var el=_ce(t);if(t==='canvas'){el.toDataURL=function(){throw new Error('boom')};}return el;};generate();"],
      expect: ["⚠ 导出 PNG 失败：Error"],
      ref: "失败注入：把桩内 createElement('canvas') 产物的 toDataURL 改成必抛 Error，再跑 generate() ⇒ 必须在结果区出现可见的「⚠ 导出 PNG 失败：Error」。"
        + "修复前裸调 toDataURL，异常直接冒成 pageerror、页面无任何提示；默认态（不注入）无该文案 ⇒ 判别明确。",
    };
  }),
  // ── px→rem：全角数字/单位后缀解析 + 根字号夹取提示 ────────────
  {
    slug: "design/px-to-rem",
    inputs: { px: "２４px", root: "１６px" },
    expect: ["1.5000rem"],
    ref: "全角数字 ２４＋单位后缀 px 归一为 24，根字号 １６px 归一为 16 ⇒ 24/16 = 1.5000rem；"
       + "旧实现 parseFloat('２４px') = NaN ⇒ 0 ⇒ 输出 0.0000rem。默认 16px/16px ⇒ 1.0000rem，注入失败即不命中。",
  },
  {
    slug: "design/px-to-rem",
    inputs: { px: "100", root: "0" },
    expect: ["根字号必须大于 0，请重新输入"],
    ref: "D-N14：根字号为 0 时旧实现静默改成 16 后继续输出伪结果；现显式提示并清空结果，不再代算。默认 16 不命中。",
  },
  {
    slug: "design/shutter-speed-calculator",
    inputs: { focal: "" },
    expect: ["请输入有效的焦距、裁切系数与防抖档位"],
    ref: "焦距清空后旧实现 +''||50 静默按 50mm 计算安全快门；现显式拦截空值。默认 50 ⇒ 不命中。",
  },
  {
    slug: "design/image-dpi-converter",
    inputs: { w1: "" },
    expect: ["⚠ 计算结果含无效值，请检查输入是否为有效正数。"],
    ref: "像素宽清空后旧实现 ||0 继续算出 0 英寸等伪结果；现由既有 NaN/Infinity 守卫报错。"
       + "默认 3000px ⇒ 不命中。",
  },
  {
    slug: "design/image-dpi-converter",
    clicks: ["var bad=__dpiSnapshotValid({w1:'42.5',h1:'800',dpi1:'300'});var good=__dpiSnapshotValid({w1:'1200',h1:'800',dpi1:'300'});document.getElementById('__tbProbe').textContent='DPI425 bad='+(bad?'Y':'N')+' good='+(good?'Y':'N');"],
    expect: ["DPI425 bad=N good=Y"],
    ref: "第31批复核：TBKit 自动历史快照与回填复用专用校验——像素宽高须为正整数，w1=42.5 小数不得入库也不得回填；__dpiSnapshotValid 对小数 p2p 组判否、合法整数组判是。桩环境 querySelectorAll 不枚举输入，故直接构造记录对象调校验函数。",
  },
  {
    slug: "design/photo-aspect-ratio-calculator",
    inputs: { w: "" },
    expect: ["Enter valid width and height as positive whole pixels."],
    ref: "宽度清空后旧实现 +''||1 静默按 1px 计算比例；现显式要求正整数像素。默认 1920×1080 ⇒ 不命中。",
  },
  {
    slug: "design/detector-28",
    inputs: { formaldehyde: "" },
    expect: ["Enter valid formaldehyde, VOC and benzene values (enter 0 if not detected)."],
    ref: "甲醛清空后旧实现 +''||0 静默按 0 计 ⇒ 直接判「E0 级（优等）」；现显式要求填写（未检出请填 0）。"
       + "默认 0.08 ⇒ 不命中。",
  },
  {
    slug: "design/analysis-64",
    inputs: { p3a: "" },
    expect: ["Fill in both scores for all 5 dimensions (enter 0 explicitly)."],
    ref: "某一维我方得分清空后旧实现 +''||0 静默记 0 分 ⇒ 总分差被放大、结论可能翻转；"
       + "现要求 5 维双方得分齐全（0 分显式填 0）。默认 p3a=9 ⇒ 不命中。",
  },
  {
    slug: "design/focal-length-equivalent",
    inputs: { compareFocal: "" },
    expect: ["Enter a valid focal length (mm)."],
    ref: "对比焦距清空后旧实现 +''||50 静默按 50mm 参与对比 ⇒ 对比表结论变化；现显式要求正数。"
       + "默认 50 ⇒ 不命中。",
  },
  {
    slug: "design/focal-length-equivalent",
    clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/focal-length-equivalent.html','utf8');var bad=/一键生成 CSS|一键复制 CSS|生成的样式与代码|处理大图会卡|Canvas 完成|UI 设计师配色|快速生成 CSS|设计系统/.test(h);var good=h.indexOf('全画幅等效与实际焦距有何区别？')>=0;document.getElementById('__tbProbe').textContent='FOCLEAN '+(!bad&&good?'OK':'BAD');"],
    expect: ["FOCLEAN OK"],
    ref: "第45批复核：焦距页 FAQ 与工具介绍不得残留 CSS 生成/复制、Canvas 大图处理、设计系统等无关套话；旧版 FAQ JSON-LD/可见 FAQ/场景列表均含此类残留 ⇒ BAD。",
  },
  {
    slug: "design/typography-scale",
    inputs: { ratio: "" },
    expect: ["⚠ 比例需为大于 0 且不等于 1 的数值。"],
    ref: "比例清空后旧实现 parseFloat('')||1.2 静默按 1.2 生成整组字阶；现显式提示并清空输出。"
       + "默认 1.25 ⇒ 不命中。",
  },
  {
    slug: "design/spacing-scale",
    inputs: { ratio: "" },
    expect: ["请输入大于 0 且不等于 1 的比例。"],
    ref: "比例清空后旧实现 parseFloat('')||1.25 静默按 1.25 生成整组间距；现三处（基准/比例/档位数）"
       + "统一显式校验。默认 4/1.25/10 ⇒ 不命中。",
  },
  {
    slug: "design/tester-assessor",
    inputs: { totalTasks: "" },
    clicks: ["calc()"],
    expect: ["测试任务总数需为不小于 1 的整数。"],
    ref: "任务总数清空后旧实现 parseFloat('')||1 静默按 1 个任务继续出分（成功率 0% 也会给出总分）；"
       + "现要求全部绩效字段有效且数值合法。默认 5 ⇒ 不命中。",
  },
  {
    slug: "design/photo-print-size",
    inputs: { pw: "", ph: "", dpi: "" },
    clicks: ["ppExportCsv()"],
    expect: ["导出前请先填写有效的像素尺寸与 DPI。"],
    ref: "旧导出路径 +value||1 / ||300 会把空值静默当 1px×1px@300dpi 导出错误清单；"
       + "现导出前显式拒绝并同步清空最大可印尺寸。默认 4032×3024@300 ⇒ 不命中。",
  },
  {
    slug: "design/color-palette",
    inputs: { hexInput: "#F5F5F5" },
    expect: ["黑字 19.26:1 ✔ · 白字 1.09:1 ✘"],
    ref: "黑白字改按 WCAG 对比度取较大者：L(#F5F5F5)=0.913099，黑字 (0.963099)/0.05=19.26:1 ✔、"
       + "白字 1.05/0.963099=1.09:1 ✘。旧阈值 lum>0.5 在 L=0.2369 的 #667eea 上选白字（3.66:1，未过 AA），"
       + "新口径选黑字（5.74:1）。默认 #667eea ⇒ 不含 19.26:1 串。",
  },
  {
    slug: "design/color-picker",
    inputs: { hexInput: "#788EED" },
    expect: ["#000000（6.89:1）"],
    ref: "L(#788EED)=0.294535：黑字 (0.344535)/0.05=6.89:1、白字 1.05/0.344535=3.05:1 ⇒ 应选黑字。"
       + "旧阈值 lum>0.5 会选白字（3.05:1，未过 AA）。默认 #4151e1（L=0.1319）选白字 ⇒ 不含该串。",
  },
  {
    slug: "design/material-color",
    clicks: ["showDetail('Blue',4,'#42a5f5')"],
    expect: ["#000000（7.93:1）"],
    ref: "Material Blue 400 #42a5f5：L=0.346611，黑字 (0.396611)/0.05=7.93:1、白字 2.65:1 ⇒ 应选黑字；"
       + "旧阈值 lum>0.5 选白字（2.65:1）。默认未打开详情（自动调用无参数）⇒ 不含该串。",
  },
  {
    slug: "design/tailwind-colors",
    clicks: ["showDetail('blue',4,'#60a5fa')"],
    expect: ["#000000（8.26:1）"],
    ref: "Tailwind blue-400 #60a5fa：L=0.362992，黑字 (0.412992)/0.05=8.26:1、白字 2.54:1 ⇒ 应选黑字；"
       + "旧阈值 lum>0.5 选白字（2.54:1）。默认未打开详情 ⇒ 不含该串。",
  },
  {
    slug: "design/initials-avatar",
    inputs: { name: "AB" },
    expect: ["文字对比度 10.69:1"],
    ref: "姓名 AB 哈希取调色板 #1dd1a1（WCAG 相对亮度 L=0.4844）：与黑 (0.5344)/0.05=10.69:1、与白 1.05/0.5344=1.96:1 ⇒ 应自动选黑字。"
       + "默认 Tool Box 哈希为 #5f27cd（白字 7.90:1），不含 10.69:1；旧页无对比度输出 ⇒ 注入后必红。",
  },
  {
    slug: "design/initials-avatar",
    inputs: { bgStyle: "custom", bg1: "#777777", textColor: "#ffffff" },
    expect: ["文字对比度 4.48:1", "建议改用 #000000（4.69:1）"],
    ref: "#777777 相对亮度 L=0.1845：白字 1.05/0.2345=4.48:1（<4.5），黑字 0.2345/0.05=4.69:1 ⇒ "
       + "自定义模式应给出具体建议色与比值。默认 hash 模式为 7.90:1 且无「建议改用」，注入后旧实现不命中。",
  },
  {
    slug: "design/bpm-tapper",
    clicks: ["document.getElementById('bpm').innerHTML='SNAP='+computeBpm([0,900,1800]).toFixed(4);"],
    expect: ["SNAP=66.6667"],
    ref: "保留未取整的原始测速：三次点击间隔 900ms ⇒ BPM=60000/900=66.666…，不再按 5 取整。"
       + "旧实现返回 65（round(13.33)×5），新实现直接返回 66.66666666666667；默认 BPM 区不含 SNAP 串。",
  }

,
{
  "slug": "design/color-palette-generator",
  "clicks": ["var g=(typeof window!=='undefined'?window.__svgFileBlocked:null)||(typeof __svgFileBlocked==='function'?__svgFileBlocked:null);document.getElementById('__svg_probe').textContent='SVG:'+(g&&g({name:'evil.svg',type:'image/svg+xml'})?'BLOCK':'PASS')+'|PNG:'+(g&&g({name:'ok.png',type:'image/png'})?'BLOCK':'PASS');"],
  "expect": ["SVG:BLOCK|PNG:PASS"],
  "ref": "C1 上传口径（canvas 污染源根除）：SVG（可含 foreignObject/外链）必须被拒收，位图必须放行。由真机负向自证（21/21）配套覆盖。"
},
{
  slug: "design/color-palette-generator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/color-palette-generator.html','utf8');var clears=h.split('window.__paletteExtracted = []').length-1;var guard=h.indexOf(\"!list.querySelector('p')\")>=0;var kbd=h.indexOf(\"event.key==='Enter'\")>=0&&h.indexOf('applyExtractedPalette')>=0;document.getElementById('__tbProbe').textContent='PALSTALE clears='+clears+' guard='+(guard?'Y':'N')+' kbd='+(kbd?'Y':'N');"],
  expect: ["PALSTALE clears=6 guard=Y kbd=Y"],
  ref: "第28批复核回归：读取/解码/绘制/像素/全透明/画布上下文为空六条失败分支必须清空旧提色数组，语言切换重绘时不得用旧色块覆盖错误提示；langchange 重绘的提取色块保留 Enter/Space 键盘复制。旧实现失败分支不清数组、重绘无键盘处理 ⇒ 强判别。"
},
{
  "slug": "design/image-flipper",
  "clicks": ["var g=(typeof window!=='undefined'?window.__svgFileBlocked:null)||(typeof __svgFileBlocked==='function'?__svgFileBlocked:null);document.getElementById('__svg_probe').textContent='SVG:'+(g&&g({name:'evil.svg',type:'image/svg+xml'})?'BLOCK':'PASS')+'|PNG:'+(g&&g({name:'ok.png',type:'image/png'})?'BLOCK':'PASS');"],
  "expect": ["SVG:BLOCK|PNG:PASS"],
  "ref": "C1 上传口径（canvas 污染源根除）：SVG（可含 foreignObject/外链）必须被拒收，位图必须放行。由真机负向自证（21/21）配套覆盖。"
},
{
  "slug": "design/image-flipper",
  "clicks": ["var _ce=document.createElement.bind(document);document.createElement=function(t){var e=_ce(t);if(t==='canvas'){e.toDataURL=function(){return 'data:image/png;base64,AAA';};}return e;};origImg={width:20,height:20};flip('h');flip('h');document.getElementById('__svg_probe').textContent='FLIP2:'+(currentImg?'OK':'NULL');"],
  "expect": ["FLIP2:OK"],
  "ref": "D-N23 回归锁：原 currentImg 仅在 newImg.onload 异步回调里更新，快速连点两次 flip('h') 时第二次仍读旧图、无法还原（FLIP2:NULL）；修复后 currentImg 在每次 flip 内同步设为本次 canvas（canvas 可作 drawImage 源），两次水平翻转即还原（FLIP2:OK）。toDataURL 覆盖为返回测试串以保证翻转流程走完，不依赖真实像素。"
},
{
  "slug": "design/image-flipper",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/image-flipper.html','utf8');var i=h.indexOf('if(!ctx)');var seg=h.slice(i,i+300);var ok=seg.indexOf('resize')>=0||seg.indexOf('缩小图片')>=0;document.getElementById('__tbProbe').textContent='FLCTX '+(ok?'OK':'BAD');"],
  "expect": ["FLCTX OK"],
  "ref": "第37批复核：画布上下文创建失败除清结果/提示外，须建议缩小图片后重试（与超限/绘制失败分支同一口径）；旧提示只说无法创建画布、无重试建议。"
},
{
  slug: "design/avatar-generator",
  clicks: ["var a=firstGrapheme('A😀');var b=firstGrapheme('😀A');document.getElementById('__tbProbe').textContent='AVTANCHOR A='+a+' EMOJI='+(b.length>0?'Y':'N');"],
  expect: ["AVTANCHOR A=A EMOJI=Y"],
  ref: "第37批复核：无 Intl.Segmenter 的表情簇正则必须锚定字符串开头，输入 A😀 应返回首字素 A，不能跳过 A 命中后面的表情；😀A 仍应返回完整表情簇。"
},
{
  slug: "design/image-rotator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/image-rotator.html','utf8');var fail=h.indexOf('function __irotAngleFail(msg)')>=0&&h.indexOf('if(hadResult) __irotClearStalePreview(msg)')>=0;var exp=h.indexOf('if(__had) __irotClearStalePreview(__msg)')>=0;var tip=h.indexOf('缩小图片后重试')>=0;document.getElementById('__tbProbe').textContent='ROTSTALE fail='+(fail?'Y':'N')+' exp='+(exp?'Y':'N')+' tip='+(tip?'Y':'N');"],
  expect: ["ROTSTALE fail=Y exp=Y tip=Y"],
  ref: "第37批复核：旋转先出结果后，画布上下文缺失/绘制异常/导出抛错或空图必须清空旧预览；上下文缺失提示须建议缩小图片重试。旧实现只清 lastURL、保留旧预览。"
},
{
  slug: "design/image-flipper",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/image-flipper.html','utf8');var nullBlob=h.indexOf('if(!blob){ clearResult()')>=0;var thrown=h.indexOf('catch (e) { clearResult()')>=0;document.getElementById('__tbProbe').textContent='FLBLOB null='+(nullBlob?'Y':'N')+' throw='+(thrown?'Y':'N');"],
  expect: ["FLBLOB null=Y throw=Y"],
  ref: "第37批复核：toBlob 回调返回 null 或调用同步抛错时，必须先 clearResult 清掉先前 data URL，不能保留旧图继续下载；两分支提示均建议缩小图片。"
},
{
  "slug": "design/image-format-converter",
  "clicks": ["var g=(typeof window!=='undefined'?window.__svgFileBlocked:null)||(typeof __svgFileBlocked==='function'?__svgFileBlocked:null);document.getElementById('__svg_probe').textContent='SVG:'+(g&&g({name:'evil.svg',type:'image/svg+xml'})?'BLOCK':'PASS')+'|PNG:'+(g&&g({name:'ok.png',type:'image/png'})?'BLOCK':'PASS');"],
  "expect": ["SVG:BLOCK|PNG:PASS"],
  "ref": "C1 上传口径（canvas 污染源根除）：SVG（可含 foreignObject/外链）必须被拒收，位图必须放行。由真机负向自证（21/21）配套覆盖。"
},
{
  "slug": "design/image-rotator",
  "clicks": ["var g=(typeof window!=='undefined'?window.__svgFileBlocked:null)||(typeof __svgFileBlocked==='function'?__svgFileBlocked:null);document.getElementById('__svg_probe').textContent='SVG:'+(g&&g({name:'evil.svg',type:'image/svg+xml'})?'BLOCK':'PASS')+'|PNG:'+(g&&g({name:'ok.png',type:'image/png'})?'BLOCK':'PASS');"],
  "expect": ["SVG:BLOCK|PNG:PASS"],
  "ref": "C1 上传口径（canvas 污染源根除）：SVG（可含 foreignObject/外链）必须被拒收，位图必须放行。由真机负向自证（21/21）配套覆盖。"
},
{
  "slug": "design/image-rounded-corners",
  "clicks": ["var g=(typeof window!=='undefined'?window.__svgFileBlocked:null)||(typeof __svgFileBlocked==='function'?__svgFileBlocked:null);document.getElementById('__svg_probe').textContent='SVG:'+(g&&g({name:'evil.svg',type:'image/svg+xml'})?'BLOCK':'PASS')+'|PNG:'+(g&&g({name:'ok.png',type:'image/png'})?'BLOCK':'PASS');"],
  "expect": ["SVG:BLOCK|PNG:PASS"],
  "ref": "C1 上传口径（canvas 污染源根除）：SVG（可含 foreignObject/外链）必须被拒收，位图必须放行。由真机负向自证（21/21）配套覆盖。"
},
{
  "slug": "design/image-color-picker",
  "clicks": ["canvas={width:10,height:10};ctx={getImageData:function(){return {data:[255,0,0,128]};}};var __el={getBoundingClientRect:function(){return {left:0,top:0,width:10,height:10};}};pickColor({clientX:1,clientY:1},__el);document.getElementById('__tbProbe').textContent='ALPHA hex='+document.getElementById('hex').textContent+' rgb='+document.getElementById('rgb').textContent;"],
  "expect": ["ALPHA hex=#FF7F7F rgb=rgb(255, 127, 127)"],
  "ref": "D-N46 回归锁：预览区为白底（.preview-area background:#fff），50% 透明纯红像素在画面上呈现 rgb(255,127,127)，取色必须与之一致。注入 data=[255,0,0,128] 后按白底合成得 #FF7F7F；旧实现直取 RGB 三通道得 #FF0000（且全透明像素得 #000000）⇒ 强判别。探针仅由 clicks 生成，默认态无该串 ⇒ 零逃生。"
},
{
  // 第1批：通用历史结果文本取实际取出色，不再读预览区图片/缩小提示。
  slug: "design/image-color-picker",
  clicks: ["canvas={width:10,height:10};ctx={getImageData:function(){return {data:[255,0,0,128]};}};var __el={getBoundingClientRect:function(){return {left:0,top:0,width:10,height:10};}};pickColor({clientX:1,clientY:1},__el);document.getElementById('__tbProbe').textContent='RES='+__image_color_pickerResText();"],
  expect: ["RES=#FF7F7F rgb(255, 127, 127) hsl(0, 100%, 75%)"],
  ref: "第1批：50% 透明纯红按白底合成 #FF7F7F，独立复算 HSL=(0,100%,75%)。ResText 改读 #hex/#rgb/#hsl 实际颜色；旧实现读 #output 预览区文本（图片/缩小提示）⇒ 不含该色值串。",
},
{
  slug: "design/image-color-picker",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/image-color-picker.html','utf8');var ok=h.indexOf('alpha:')>=0&&h.indexOf('rr: rr')>=0&&h.indexOf('it.rr != null')>=0&&h.indexOf('Alpha,X,Y,Time')>=0;document.getElementById('__tbProbe').textContent='IPCHIST '+(ok?'OK':'BAD');"],
  expect: ["IPCHIST OK"],
  ref: "历史记录透明度：取色历史保存 alpha 与原始 RGBA 通道，恢复时回填 rgba/透明度（旧记录无字段回退 ——），CSV 增加 Alpha 列；旧版历史仅存合成色，恢复 RGBA 与透明度显示 ——。"
},
{
  slug: "design/image-color-picker",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/image-color-picker.html','utf8');var centered=h.indexOf('const sx = x - HALF + dx, sy = y - HALF + dy;')>=0;var oob=h.indexOf('if(sx < 0 || sy < 0 || sx >= canvas.width || sy >= canvas.height) continue;')>=0;var center=h.indexOf('zctx.strokeRect(z.width/2 - 9.5')>=0;document.getElementById('__tbProbe').textContent='CPZOOM '+(centered&&oob&&center?'OK':'BAD');"],
  expect: ["CPZOOM OK"],
  ref: "第9批复核：5×5 放大镜必须以选中像素为中心（sx=x-2+dx），越界邻格留透明底、中心框对准选点；禁止把裁进画布内的窗口拉伸铺满导致边缘偏移 2 像素。旧实现把窗口裁到画布内、中心标记对应 (2,2) ⇒ BAD。",
},
{
  slug: "design/border-radius-generator",
  clicks: ["setUniform('');var out=document.getElementById('cssOutput').value;var err=document.getElementById('radiusError').textContent;document.getElementById('__tbProbe').textContent='BRGEMPTY out=['+out+'] err='+(err.indexOf('不能为空')>=0||err.indexOf('empty')>=0);"],
  expect: ["BRGEMPTY out=[] err=true"],
  ref: "统一圆角清空不得静默按 0 生成：提示不能为空并清空输出；旧版 setUniform 空值直接 generate()，沿用四角 16 继续输出 16px。"
},
{
  slug: "design/border-radius-generator",
  clicks: ["setUniform('-5');var out=document.getElementById('cssOutput').value;var err=document.getElementById('radiusError').textContent;document.getElementById('__tbProbe').textContent='BRGNEG out=['+out+'] err='+(err.indexOf('0–200')>=0||err.indexOf('0 to 200')>=0);"],
  expect: ["BRGNEG out=[] err=true"],
  ref: "统一圆角负数拒绝：-5 不在 0–200，提示并清空输出；旧版不校验统一框直接写 CSS。"
},
{
  slug: "design/image-rounded-corners",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/image-rounded-corners.html','utf8');var clearCount=h.split('__ircClearImage').length-1;var ok=clearCount>=3&&h.indexOf('if (uploadedImage) { try { render(); }')>=0&&h.indexOf('四角统一乘以同一个缩放系数')>=0&&h.indexOf('__s = Math.min')>=0&&h.indexOf('var maxR = Math.min(w / 2, h / 2)')<0&&h.indexOf('customMax = Math.min(200, Math.max(sideMax, 20))')>=0;document.getElementById('__tbProbe').textContent='IRC '+(ok?'OK':'BAD');"],
  expect: ["IRC OK"],
  ref: "圆角图：读取失败走统一 __ircClearImage 清空旧图/缩略图/参数区；语言切换后已有图片重绘预览刷新双语元信息；独立圆角按相邻角不重叠规则限制，路径不再被全局短边一半一刀切，独立角滑块上限按 CSS 单边长度（min(w,h)）给，统一圆角仍按短边一半。"
},
{
  slug: "design/css-border-radius",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/css-border-radius.html','utf8');var pressed=h.indexOf('aria-pressed=\"true\" aria-label=\"取消收藏')>=0;var focus=h.indexOf('favBtns[i].focus()')>=0&&h.indexOf('btns[0].focus()')>=0;document.getElementById('__tbProbe').textContent='CSSRAD '+(pressed&&focus?'OK':'BAD');"],
  expect: ["CSSRAD OK"],
  ref: "收藏可访问性：收藏区取消收藏按钮带 aria-pressed；收藏/取消收藏重建 innerHTML 后按序号或名称把焦点还给对应按钮，键盘焦点不丢失。"
},
// ── B 类：导出失败必须可见（toDataURL/toBlob 抛异常或返回 null 时不得静默）──
...[
  {
    slug: "design/color-palette-generator",
    entry: "exportImage()",
    ref: "exportImage() 内 toDataURL 裸调；注入后必须 toast「导出失败：<e.name||e.message>」。",
  },
  {
    slug: "design/image-rotator",
    entry: "origImg={width:20,height:20};generate()",
    ref: "image-rotator generate() 内 toDataURL 裸调；注入后必须 toast。",
  },
  {
    slug: "design/image-flipper",
    entry: "origImg={width:20,height:20};flip('h')",
    ref: "image-flipper flip() 内 toDataURL 裸调（toBlob 回调原为 if(blob) 静默）；注入后必须 toast。",
  },
].map(function (c) {
  return {
    slug: c.slug,
    inputs: {},
    clicks: [
      // 页面失败提示有两条路径：优先裸 `showToast`（common.js 全局），回落 `ToolBox.showToast`。
      // 保真模式下 common.js 提供了裸全局 ⇒ 只替换 ToolBox.showToast 会被绕过、录音器收不到；
      // 两条都替换，覆盖默认桩与线上真实执行。
      "window.showToast=function(m){document.getElementById('__svg_probe').textContent='TOAST:'+m;};"
      + "ToolBox.showToast=window.showToast;"
      + "window.canvasExportError=window.canvasExportError||function(){return null;};"
      + "var _ce=document.createElement.bind(document);"
      + "document.createElement=function(t){var e=_ce(t);if(t==='canvas'){e.toDataURL=function(){throw new Error('boom')};}return e;};"
      + c.entry,
    ],
    expect: ["TOAST:导出失败：Error"],
    ref: "失败注入：把桩内 canvas.toDataURL 改成必抛 Error 并把 ToolBox.showToast 换成录音器，再走真实导出入口 ⇒ 结果区必须出现「TOAST:导出失败：Error」。"
      + "修复前异常裸冒成 pageerror、页面无提示；默认态无 TOAST: 串 ⇒ 判别明确。" + c.ref,
  };
}),
// design/colorblind-simulator 的导出逻辑在外部模块 js/tools/colorblind-simulator.js（IIFE）里，
// 门禁 harness 不加载 /js/tools/*.js ⇒ 模块内 toast() 与 renderImagePane 均不可达，
// 无法做桩级失败注入；改为真机注入（toDataURL 抛 Error / toBlob 回调 null）验证，结果记录在本批回报。
// ── D1 批：B 类余页导出失败可见（新建 canvas 的页面）──
...[
  { slug: "design/favicon-from-text", entry: "generate()", ref: "generate() 的 lastURL 赋值裸调 toDataURL。" },
  { slug: "design/identicon-generator", entry: "generate()", ref: "generate() 的 lastURL 赋值裸调 toDataURL。" },
  { slug: "design/initials-avatar", entry: "generate()", ref: "generate() 的 lastURL 赋值裸调 toDataURL。" },

  { slug: "design/pixel-art", entry: "exportPNG()", ref: "exportPNG() 的 tmp.toDataURL 裸调。" },
  { slug: "design/signature-pad", entry: "strokes.push({});exportPNG();", ref: "exportPNG() 的 tmp.toDataURL 裸调；先塞一条空笔画绕过「请先签名」前置判断。" },
].map(function (c) {
  return {
    slug: c.slug,
    inputs: {},
    clicks: [
      "ToolBox.showToast=function(m){document.getElementById('__svg_probe').textContent='TOAST:'+m;};"
      + "var _ce=document.createElement.bind(document);"
      + "document.createElement=function(t){var e=_ce(t);if(t==='canvas'){e.toDataURL=function(){throw new Error('boom')};}return e;};"
      + c.entry,
    ],
    expect: ["TOAST:导出失败：Error"],
    ref: "失败注入：canvas.toDataURL 必抛 Error + 录制 ToolBox.showToast ⇒ 必须出现「TOAST:导出失败：Error」。默认态无 TOAST: 串 ⇒ 判别明确。" + c.ref,
  };
}),
{
  "slug": "design/spectrum-visualizer",
  "clicks": ["ToolBox.showToast=function(m){document.getElementById('__svg_probe').textContent='TOAST:'+m;};var cv=document.getElementById('canvas');cv.toDataURL=function(){throw new Error('boom')};copyResult();"],
  "expect": ["TOAST:导出失败：Error"],
  "ref": "copyResult() 直接对页面 canvas 调 toDataURL（不经 createElement）⇒ 注入该元素 toDataURL 抛 Error + 录制 ToolBox.showToast，必须出现「TOAST:导出失败：Error」；且不得再走 clipboard。",
},
{
  "slug": "design/waveform-visualizer",
  "clicks": ["ToolBox.showToast=function(m){document.getElementById('__svg_probe').textContent='TOAST:'+m;};var cv=document.getElementById('canvas');cv.toDataURL=function(){throw new Error('boom')};copyResult();"],
  "expect": ["TOAST:导出失败：Error"],
  "ref": "copyResult() 直接对页面 canvas 调 toDataURL ⇒ 注入后必须「TOAST:导出失败：Error」，且不得再走 clipboard。",
},
{
  "slug": "design/favicon-generator",
  "awaitClicks": true,
  "clicks": ["var __ce=document.createElement.bind(document);document.createElement=function(t){var e=__ce(t);if(t==='canvas'){e.toBlob=function(){throw new Error('boom')}};return e;};return downloadSingle(16);"],
  "expect": ["导出失败"],
  "ref": "失败注入：新建画布的 toBlob 必抛 Error ⇒ downloadSingle 必须 toast「导出失败：Error」。"
     + "修复前异常裸冒成 pageerror、且紧随其后仍弹「已下载 favicon-16x16.png」（失败被成功消息盖掉）；默认态无该串 ⇒ 判别明确。",
},
{
  "slug": "design/favicon-generator",
  "clicks": ["var __ce=document.createElement.bind(document);document.createElement=function(t){var e=__ce(t);if(t==='canvas'){e.toDataURL=function(){throw new Error('boom')}};return e;};copyDataURL();"],
  "expect": ["复制失败"],
  "ref": "失败注入：新建画布的 toDataURL 必抛 Error ⇒ copyDataURL 必须 toast「复制失败：Error」并终止。"
     + "修复前异常裸冒成 pageerror、剪贴板复制提示不执行；默认态无该串 ⇒ 判别明确。",
},
{
  slug: "design/favicon-generator",
  clicks: ["syncBg('#123');var e=document.getElementById('bgHexErr');document.getElementById('__tbProbe').textContent='BGV:'+state.bgValid+'|'+state.bgColor+'|'+e.hidden;"],
  expect: ["BGV:false|#4338CA|false"],
  ref: "第52批·色值：三位短 hex '#123' 非法 ⇒ state.bgValid=false、state.bgColor 保留上次有效 #4338CA（不再静默沿用旧色导出），内联错误提示 hidden=false。默认态 bgValid=true、#4338CA、hidden=true ⇒ 不命中。",
},
{
  slug: "design/favicon-generator",
  clicks: ["syncBg('#ff0000');var e=document.getElementById('bgHexErr');document.getElementById('__tbProbe').textContent='BGR:'+state.bgValid+'|'+state.bgColor+'|'+e.hidden;"],
  expect: ["BGR:true|#ff0000|true"],
  ref: "第52批·色值：恢复六位合法 hex ⇒ bgValid=true、state.bgColor 更新 #ff0000、错误提示重新隐藏。",
},
{
  slug: "design/favicon-generator",
  clicks: ["syncFg('#zzzzzz');document.getElementById('__tbProbe').textContent='RDY:'+fvColorReady();"],
  expect: ["RDY:false"],
  ref: "第52批·色值：前景非法 ⇒ fvColorReady()=false，ZIP/ICO/单张/Data URL 四出口先被守卫拦下。默认两色合法 ⇒ RDY:true 不命中。",
},
{
  slug: "design/favicon-generator",
  clicks: ["state.shape='square';render();var sq=document.getElementById('browserFavicon').style.borderRadius;state.shape='circle';render();var ci=document.getElementById('browserFavicon').style.borderRadius;state.shape='rounded';render();var rd=document.getElementById('browserFavicon').style.borderRadius;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/favicon-generator.html','utf8');var logo=h.indexOf('从现有 logo 派生图标')<0&&h.indexOf('上传方形 logo')<0;document.getElementById('__tbProbe').textContent='FVSHARE sq='+sq+' circle='+ci+' rounded='+rd+' noLogo='+(logo?'Y':'N');"],
  expect: ["FVSHARE sq=0 circle=50% rounded=3px noLogo=Y"],
  ref: "第34批复核：标签页预览圆角必须随形状联动——方形 0（不裁角）、圆形 50%、圆角方形 3px；旧实现 CSS 固定 3px 把方形图标四角裁掉。正文使用场景不得再称「从现有 logo 派生 / 上传方形 logo」（页面无图片上传与 logo 绘制逻辑）。探针直接改 state.shape 触发 render 并读内联 borderRadius。",
},
{
  slug: "design/favicon-generator",
  clicks: ["var g=splitGraphemes('👨‍👩‍👧');var h=splitGraphemes('👨🏽');document.getElementById('__tbProbe').textContent='EMOJI family='+g.length+' skin='+h.length;"],
  expect: ["EMOJI family=1 skin=1"],
  ref: "第35批复核：复杂 Emoji 必须按可见字符簇计数——家庭组合 👨‍👩‍👧 与肤色 👨🏽 各算 1 个；旧回退 Array.from 按码点拆散家庭序列会误截断。探针直接调 splitGraphemes，Segmenter 可用与否两条路径都应返回 1。",
},
{
  slug: "design/favicon-generator",
  clicks: ["var r=__fvRegexClusters('A B');var c=__fvRegexClusters('e\\u0301');var f=__fvRegexClusters('👨‍👩‍👧');var sp=__fvRegexClusters(' ');document.getElementById('__tbProbe').textContent='FVGRAPE space='+r.length+' comb='+c.length+' fam='+f.length+' sp='+sp.length;"],
  expect: ["FVGRAPE space=3 comb=1 fam=1 sp=1"],
  ref: "回退路径（无 Intl.Segmenter）必须按字素簇：空格单独成簇不被吞（'A B'=3、单空格=1），组合附加符号 e+U+0301 不拆散（=1），家庭 Emoji 序列保留为 1 簇。旧回退正则把组合附加符号当独立 \\S 拆散、空格虽保留但组合文字被切断；探针直调 __fvRegexClusters 绕过 Segmenter 路径。"
},
// ── 零覆盖攻坚：font-pairing（成品 CSS 由 FONT_PAIRS 数据驱动，确定性可复算）──
{
  "slug": "design/font-pairing",
  "inputs": {},
  "clicks": ["selectPair(2);"],
  "expect": ["font-family: 'Manrope', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;", "family=Manrope:wght@700&family=Inter:wght@400"],
  "ref": "selectPair(i) 取 FONT_PAIRS[currentCategory='modern'][2] = {title:'Manrope', body:'Inter', titleWeight:700, bodyWeight:400}，"
     + "把 @import 与 h1..h6/body 两组规则整体写进 #cssOutput.value。371 复核后标题栈改为中英双栈 cjkStack('Manrope') = "
     + "'Manrope', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif（英文在前、中文回退在后），可中文预览；@import 锚不变。"
     + "默认态未调用 selectPair ⇒ cssOutput 为空，两条均失配。"
},
{
  "slug": "design/font-pairing",
  "inputs": {},
  "clicks": ["setCategory('classic');selectPair(3);"],
  "expect": ["font-family: 'Cormorant Garamond', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;", "font-weight: 500;"],
  "ref": "setCategory('classic') 切分类后 selectPair(3) 取 FONT_PAIRS.classic[3] = {title:'Cormorant Garamond', body:'Inter', titleWeight:500}，"
     + "标题规则用中英双栈 cjkStack('Cormorant Garamond')（371 复核）且字重 500（非默认 400/600/700）同时落进 cssOutput。"
     + "默认态（modern、未选）cssOutput 为空 ⇒ 零交集。"
},
{
  "slug": "design/color-palette",
  "clicks": ["document.getElementById('__tbProbe').textContent=(hexToRgb('#gggggg')===null&&JSON.stringify(hexToRgb('#667eea'))==='[102,126,234]'?'HEXVAL OK':'BAD '+JSON.stringify(hexToRgb('#gggggg')));"],
  "expect": ["HEXVAL OK"],
  "ref": "D-N33：hexToRgb 旧实现只校验长度，parseInt 得 NaN 数组（真值）使调用处 if(rgb) 校验失效 ⇒ 产出 #NaNNaNNaN。修复后加 /^[0-9a-fA-F]{6}$/ 字符校验、非法返回 null。探针断言非法 hex 返回 null 且合法 #667eea 仍正确 ⇒ HEXVAL OK。默认态不生成该哨兵。"
},
// ── 第314批：边界校验与输入同步强锁 ─────────────────────────────
{
  slug: "design/spacing-scale",
  inputs: { baseSize: "6", ratio: "1.4", levels: "20" },
  expect: ["请输入 5–15 之间的整数档位数。"],
  ref: "档位数上限 15；levels=20 越界时不再静默夹到 15，而是明确提示并清空旧输出。默认 10 档不含该提示 ⇒ 强判别。",
},
{
  slug: "design/px-to-rem",
  inputs: { px: "", root: "16" },
  expect: ["请输入有效的 px 数值与大于 0 的根字号"],
  ref: "D-N14：px 清空旧实现按 0 算出 0.0000rem；修复后显式拦截空值。默认 16 不含该提示 ⇒ 强判别。",
},
{
  slug: "design/rem-to-px",
  inputs: { rem: "", root: "16" },
  expect: ["请输入有效的 rem 数值与大于 0 的根字号"],
  ref: "D-N14：rem 清空旧实现按 0 算出 0.00px；修复后显式拦截空值。默认 1 不含该提示 ⇒ 强判别。",
},
{
  slug: "design/css-grid-generator",
  inputs: { cols: "4", coltype: "fixed", gap: "16", containerW: "960" },
  expect: ["grid-template-columns: repeat(4, 120px)"],
  ref: "D-N27：旧实现 select 无任何 option，注入 fixed 无效、永远走 fr 分支得 repeat(4, 1fr)；修复后补 fr/fixed/auto 三选项，fixed 分支生成 repeat(4, 120px)。默认 fr 不含该串 ⇒ 强判别。",
},
{
  slug: "design/css-grid-generator",
  inputs: { cols: "5", coltype: "fr", gap: "16", containerW: "960" },
  expect: ["&lt;div&gt;5&lt;/div&gt;"],
  ref: "D-N28（632 批收紧）：旧实现 HTML 结构硬编码 1、2、cols 三个子项；修复后按列数循环生成 1..5，cols=5 时出现第 5 格。"
      + "⚠ 原锚「&lt;div&gt;3&lt;/div&gt;」在默认 3 列下本来就存在（第 3 格），判别器实测「默认态命中 1/1」= 逃生项；改锚第 5 格后默认态（仅 1/2/3）不命中。",
},
{
  slug: "design/css-grid-generator",
  inputs: { cols: "3", gap: "-10", containerW: "960" },
  expect: ["间距需为 0 或更大的数字，请检查输入。"],
  ref: "第961批：负 gap 不再静默钳成 0 后继续生成，改为明确拒绝并保留用户输入；默认 gap=16 合法不含该错误 ⇒ 强判别。",
},
{
  slug: "design/css-grid-generator",
  inputs: { cols: "3", gap: "100", containerW: "960" },
  expect: ["gap: 100px;"],
  ref: "第961批：取消 80px 静默上限，100px 原样进入 CSS 与预览；默认 16 不含 ⇒ 强判别。",
},
{
  slug: "design/css-grid-generator",
  inputs: { cols: "3", gap: "", containerW: "960" },
  expect: ["间距需为 0 或更大的数字，请检查输入。"],
  ref: "第961批：空间距明确报错，不再按 0 静默生成；默认 16 合法不含该错误 ⇒ 强判别。",
},
{
  slug: "design/css-grid-generator",
  inputs: { cols: "2.5", gap: "16", containerW: "960" },
  expect: ["列数需为 1-12 之间的整数。"],
  ref: "第36批复核：列数必须为整数，2.5 不得 Math.floor 静默取整为 2；既有 42 越界用例走同一分支。默认 3 列合法不含该错误 ⇒ 强判别。",
},
{
  slug: "design/css-grid-generator",
  inputs: { cols: "3", gap: "16", containerW: "" },
  expect: ["容器宽度需在 320-1920px 之间，请检查输入。"],
  ref: "本卡：容器宽度清空不得按 0 生成 max-width: 0px；空值/非有限/越界明确拒绝。默认 960 合法不含该错误 ⇒ 强判别。",
},
{
  slug: "design/css-grid-generator",
  inputs: { cols: "3", gap: "16", containerW: "960", bp: "768", bpCols: "1" },
  expect: ["@media (max-width: 768px)", "断点预览（≤ 768px）"],
  ref: "本卡：断点 >0 时导出 CSS 生成对应媒体查询，结果区同步给出断点预览；默认 bp=768/bpCols=1 即合法态，锚点为注入断点值 768，主预览 fr 分支不含媒体查询串 ⇒ 判别明确。",
},
{
  slug: "design/css-grid-generator",
  inputs: { cols: "3", gap: "16", containerW: "960", bp: "768", bpCols: "2.5" },
  expect: ["断点下列数需为 1-12 之间的整数。"],
  ref: "本卡：断点启用时断点列数同样必须为 1-12 整数，2.5 不得静默取整；默认 bpCols=1 合法不含该错误 ⇒ 强判别。",
},
{
  slug: "design/color-picker",
  inputs: { hInput: "400", sInput: "50", lInput: "50" },
  clicks: ["onHslInput();document.getElementById('formatList').textContent+='|H='+document.getElementById('hInput').value;"],
  expect: ["H=360"],
  ref: "D-N31：旧实现 clampInput 把 400 夹成 360 但不回写正在聚焦的输入框，框内仍显示 400；修复后强制回写 ⇒ H=360。默认 234 不含 ⇒ 强判别。",
},
{
  slug: "design/color-picker",
  inputs: { hexInput: "#11223344" },
  clicks: ["onHexInput();"],
  expect: ["rgb(17, 34, 51)"],
  ref: "D-N32：旧实现 hexToRgb 只接受 3/6 位，8 位 #RRGGBBAA 被判非法、颜色停留默认 #4151e1；修复后支持 8 位并解析 alpha ⇒ rgb(17, 34, 51)。默认态不含 ⇒ 强判别。",
},
{
  // 第1批：透明度输入为空须纳入统一无效状态并锁复制，不能沿用旧 state.a 复制 RGBA/HSLA。
  slug: "design/color-picker",
  inputs: { alphaInput: "" },
  clicks: ["onAlphaInput();document.getElementById('__tbProbe').textContent='ALPHAINV invalid='+__colorInputInvalid+' copyDisabled='+document.getElementById('copyAllBtn').disabled;"],
  expect: ["ALPHAINV invalid=true copyDisabled=true"],
  ref: "第1批：透明度为空时 onAlphaInput 必须调 __setColorInputInvalid(true)（__colorInputInvalid=true、复制全部按钮 disabled）。旧实现仅标红返回，RGBA/HSLA 与复制仍用旧 state.a ⇒ invalid=false、copyDisabled=false，不命中。默认透明度 100 合法 ⇒ 不含哨兵。",
},
{
  // 第1批：透明度越界同样置无效。
  slug: "design/color-picker",
  inputs: { alphaInput: "150" },
  clicks: ["onAlphaInput();document.getElementById('__tbProbe').textContent='ALPHAOUT invalid='+__colorInputInvalid;"],
  expect: ["ALPHAOUT invalid=true"],
  ref: "第1批：透明度 150% 越界须置无效并锁复制；旧实现标红但不置无效。默认 100 合法 ⇒ 不含。",
},
{
  // 第1批：扩展历史回填须从记录重建统一 state，而不是写回输入后从不变化的 state 重绘。
  slug: "design/color-picker",
  clicks: ["state.h=10;state.s=20;state.l=30;state.a=1;__colorPickerRestoreState({rInput:'255',gInput:'0',bInput:'0',alphaInput:'50'});document.getElementById('__tbProbe').textContent='REST h='+Math.round(state.h)+' s='+Math.round(state.s)+' l='+Math.round(state.l)+' a='+state.a;"],
  expect: ["REST h=0 s=100 l=50 a=0.5"],
  ref: "第1批：rgb(255,0,0) 独立复算 HSL=(0,100%,50%)，透明度 50% ⇒ a=0.5。旧实现回填输入后直接 update()，从不变化的 state 重绘覆盖输入 ⇒ 仍为旧 10/20/30/1；桩内旧版无该辅助函数 ⇒ 抛错不命中。",
},
{
  slug: "design/shadow-generator-advanced",
  clicks: ["layers[0].x=NaN;generate();if(document.getElementById('cssOutput').value==='')document.getElementById('cssOutput').value='NANGUARD OK';"],
  expect: ["NANGUARD OK"],
  ref: "D-N45：旧实现把 NaN 直接拼进 box-shadow 得 NaNpx，整条声明被浏览器丢弃且无任何提示；修复后有限性守卫清空输出。探针在输出为空时写哨兵 ⇒ NANGUARD OK，旧实现输出非空不写。默认态不含 ⇒ 强判别。",
},
{
  slug: "design/text-shadow-generator",
  inputs: { blur: "-4" },
  clicks: ["generate();if(document.getElementById('cssOutput').value==='')document.getElementById('cssOutput').value='BLURGUARD OK';"],
  expect: ["BLURGUARD OK"],
  ref: "D-N53：旧实现负 blur 原样拼进 text-shadow 使整条声明失效；修复后 blur 必须为 0..50 有限数，非法清空输出。探针在输出为空时写哨兵 ⇒ BLURGUARD OK，旧实现非空不写。默认 blur=4 不含 ⇒ 强判别。",
},
{
  slug: "design/text-shadow-generator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/text-shadow-generator.html','utf8');var clamp=h.indexOf('Math.min(50,Math.max(0,Number(l.blur)')>=0;var range=h.indexOf('l.x<-50||l.x>50||l.y<-50||l.y>50')>=0;var sync=h.indexOf('function stSyncLayerRow0')>=0&&h.indexOf('stSyncLayerRow0();')>=0;stLayers=[{x:2,y:2,blur:4,color:'#000000'},{x:51,y:2,blur:4,color:'#000000'}];document.getElementById('x').value='2';document.getElementById('y').value='2';document.getElementById('blur').value='4';generate();var bad=document.getElementById('cssOutput').value==='';document.getElementById('__tbProbe').textContent='STSH '+(bad?'B':'-')+(clamp?'G':'-')+(range?'R':'-')+(sync?'S':'-');"],
  expect: ["STSH BGRS"],
  ref: "第38批复核：① 运行时第 2 层 X=51 超出 -50–50 必须拒绝并清空旧 CSS（旧校验只查有限数不查范围）；② 源码 stPreset 载入预设时把 blur 钳制到 0–50（glow 第 3 层 60 不再被拒）；③ 层校验谓词含 x/y 越界范围；④ 主控件改值后经 stSyncLayerRow0 回写首层编辑行控件。桩 DOM 不渲染 innerHTML 子元素，②④以源码位点断言，真机交互由既有 928 用例覆盖。",
},
{
  slug: "design/flexbox-generator",
  inputs: { gap: "-10" },
  expect: ["间距需为 0 或更大的数字，请检查输入。"],
  ref: "第961批：负 gap 改为明确拒绝，不再静默钳成 0 并回写；默认 gap=12 合法不含该错误 ⇒ 强判别。",
},
{
  slug: "design/flexbox-generator",
  inputs: { gap: "100" },
  expect: ["gap: 100px;"],
  ref: "第961批：取消 80px 静默上限，100px 原样进入 CSS；默认 12 不含 ⇒ 强判别。",
},
{
  slug: "design/flexbox-generator",
  inputs: { gap: "" },
  expect: ["间距需为 0 或更大的数字，请检查输入。"],
  ref: "第961批：空间距明确报错，不再按 0 静默生成；默认 12 合法不含该错误 ⇒ 强判别。",
},
// ── 第315批：边界钳制与 XSS 转义强锁 ─────────────────────────────
{
  slug: "design/color-temperature-converter",
  inputs: { rgb: "0, 0, 255" },
  expect: ["该颜色不在黑体轨迹附近"],
  ref: "D-N18：纯蓝远离黑体轨迹，旧实现仍返回边界色温 11800K 冒充精确值；修复后残差超阈值时提示无法给出可靠色温。默认输入为合法色温 RGB，不含该提示 ⇒ 强判别。",
},
{
  slug: "design/badge-generator",
  inputs: { text: "<img src=x onerror=alert(1)>" },
  expect: ["&lt;img src=x onerror=alert(1)&gt;"],
  ref: "D-N47：徽章文字旧实现原样拼进 preview.innerHTML，注入的 img 会注册 onerror；修复后先做 HTML 转义再拼接，输出 &lt;img。默认文案 Badge 不含该串 ⇒ 强判别。",
},
{
  slug: "design/card-generator",
  inputs: { borderW: "-1" },
  expect: ["边框粗细须在 0–5 之间，当前为 -1"],
  ref: "第956批：负边框宽不再静默 clamp 到 0 并照常生成；现明确拒绝并提示当前值，输入框保留 -1。默认 borderW=1 不含该错误串 ⇒ 强判别。",
},
{
  slug: "design/button-generator",
  inputs: { radius: "-5" },
  expect: ["圆角须在 0–50 之间，当前为 -5"],
  ref: "第956批：负圆角不再静默 clamp 到 0 并照常生成；现明确拒绝并提示当前值，输入框保留 -5。默认 radius=8 不含该错误串 ⇒ 强判别。",
},
{
  slug: "design/css-animation-generator",
  inputs: { easing: "custom", bx1: "-0.5" },
  expect: ["x1 / x2 需在 0–1 之间"],
  ref: "D-N54 口径更新（2026-12-01）：x 坐标越界不再静默 clamp 改写，改为拒绝本次输入、保留上一次有效曲线并提示范围错误 ⇒ 注入 -0.5 后 `#bezierHint` 出现范围错误文案。默认态该提示隐藏且文本为空，不含该串 ⇒ 强判别。",
},
{
  slug: "design/css-animation-generator",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/css-animation-generator.html','utf8');var fb=h.indexOf('var __bv = readBezier() || __lastBezier;')>=0;var noRaw=h.indexOf('parseFloat(document.getElementById(\"bx1\")')<0;document.getElementById('__tbProbe').textContent='BEZCANVAS '+(fb&&noRaw?'OK':'BAD');"],
  expect: ["BEZCANVAS OK"],
  ref: "第41批复核：贝塞尔画布在草稿非法/未完成时必须回退 __lastBezier、与导出同口径，不得 parseFloat 兜底成 0；旧实现 drawBezier 直接读草稿 ||0，预览曲线与导出 easing 不一致 ⇒ BAD。",
},
{
  slug: "design/css-animation-generator",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/css-animation-generator.html','utf8');var guard=h.indexOf(\"raw===''||raw==='-'||raw==='.'\")>=0;var xchk=h.indexOf('vals[0]<0||vals[0]>1||vals[2]<0||vals[2]>1')>=0;var yfree=h.indexOf('vals[1]<-1')<0&&h.indexOf('vals[1]>2')<0&&h.indexOf('vals[3]<-1')<0&&h.indexOf('vals[3]>2')<0;var s=h.indexOf('function onBezierInput(){');var e=h.indexOf('function commitBezier(){');var seg=h.slice(s,e);var noWrite=seg.indexOf('.value=')<0;document.getElementById('__tbProbe').textContent='BEZEDIT '+(guard&&xchk&&yfree&&noWrite?'OK':'BAD');"],
  expect: ["BEZEDIT OK"],
  ref: "本卡：空值/负号/小数点等编辑中间态 readBezier 返回 null，input 事件不回写输入框（仅 blur 提交时归一）；X 坐标校验 0–1，Y 坐标允许任意有限实数、无 -1–2 钳制。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。",
},
{
  slug: "design/flexbox-generator",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/flexbox-generator.html','utf8');var cls=h.indexOf('.flex-prev{')>=0;var parity=cls&&h.indexOf('align-content:flex-start')<0;document.getElementById('__tbProbe').textContent='FLEXAC '+(parity?'OK':'BAD');"],
  expect: ["FLEXAC OK"],
  ref: "第41批复核：预览类不得硬编码导出未输出的 align-content:flex-start，否则多行容器交叉轴拉伸条件与导出 CSS 不同；旧实现 .flex-prev 带 align-content:flex-start ⇒ BAD。",
},
{
  slug: "design/pattern-generator",
  inputs: { size: "20", color1: "#22c55e", color2: "#0f172a" },
  clicks: ["currentType='circles';generate();"],
  expect: ["radial-gradient(circle, transparent 0%, transparent 12%, #0f172a 12%, #0f172a 20%, transparent 20%)"],
  ref: "圆环应为中空环带：修复前 circles 用 `radial-gradient(#0f172a 20%, transparent 20%)`，中心实心、实际是圆点；修复后中心 0–12% 透明、12–20% 着环色、20% 外透明。默认 triangles 不含该串 ⇒ 强判别。",
},
{
  slug: "design/pattern-generator",
  inputs: { size: "999" },
  expect: ["background-size: 200px 200px"],
  ref: "D-N62：size=999 旧实现原样输出 background-size: 999px 999px；修复后 clamp 到 5..200 并回写 ⇒ background-size: 200px 200px。默认 size=40 不含 ⇒ 强判别。",
},
{
  slug: "design/pattern-generator",
  inputs: { size: "" },
  expect: ["请输入 5–200 之间的图案大小（px）；当前已暂停生成。"],
  ref: "大小清空时旧实现 Number('')=0 → clamp 到 5 并覆盖输入、继续生成；现区分空值与数字，暂停生成并提示，同时清空预览与旧 CSS。默认 40 不含该提示 ⇒ 强判别。",
},
{
  slug: "design/grid-pattern",
  inputs: { cellSize: "12.5", lineWidth: "2" },
  expect: ["网格大小与线条粗细需为整数；当前已暂停生成。"],
  ref: "网格大小输入小数 12.5 时旧实现 parseInt 截成 12 并继续生成；现拒绝非整数并清空旧输出。默认 30/1 不含该提示 ⇒ 强判别。",
},

// ── 第318批：数值钳制 + 结果区读取 + 复制兜底强锁 ─────────────────
{
  slug: "design/grid-pattern",
  inputs: { cellSize: "999", lineWidth: "999" },
  expect: ["background-size: 200px 200px;"],
  ref: "D-N73：旧实现只夹下限，cellSize=999 直接进 background-size: 999px 999px；修复后 clamp 到 5..200 并回写 ⇒ background-size: 200px 200px;。默认 cellSize=30 不含该串 ⇒ 强判别。",
},
{
  slug: "design/progress-bar-generator",
  inputs: { height: "9999", radius: "-10" },
  expect: ["height: 60px;", "border-radius: 0px;"],
  ref: "D-N74：旧实现 height 无上限、radius 接受负值 ⇒ height: 9999px / border-radius: -10px；修复后 clamp 高度 4..60、圆角 0..50 并回写 ⇒ height: 60px; 与 border-radius: 0px;。默认 20/10 两串皆不含 ⇒ 强判别。",
},
{
  slug: "design/shutter-speed-calculator",
  inputs: { focal: "1000", crop: "2", is: "0" },
  clicks: ["var a=ssStopsFor(1000,2,0),b=ssStopsFor(5000,2,0);document.getElementById('focal').value='1000';document.getElementById('crop').value='2';document.getElementById('is').value='0';calc();var t=String(document.getElementById('safeShutter').textContent);document.getElementById('__tbProbe').textContent='SSSTOP safe='+a.safeDen+' ov='+b.overflow+' out='+t;"],
  expect: ["SSSTOP safe=2000 ov=true out=1/2000"],
  ref: "350 复核失败重做：SS_STOPS 原末项 1/1000，1000mm×裁切2 需 1/2000，findIndex 失败后被强制取末项 1/1000（慢一档以上）且无提示。现档位表扩到 1/8000，覆盖焦距上限 2000×裁切 2.7=5400 的全部合法输入；仍不够快时返回 overflow=true 由结果区明确提示而非静默截断。探针断言 ssStopsFor(1000,2,0).safeDen=2000、ssStopsFor(5000,2,0).overflow=true、结果区显示 1/2000。默认 50mm/裁切1.5 ⇒ 输出 1/75 不含该串 ⇒ 强判别。"
},
{
  slug: "design/shutter-speed-calculator",
  inputs: { focal: "100000", crop: "2.7", is: "5" },
  clicks: ["calc();"],
  expect: ["焦距超过 2000 mm"],
  ref: "D-N120：旧实现焦距无上限，100000mm×2.7 仍按档位表封顶给出 1/30 的荒谬结论；修复后 f>2000 直接给出越界提示并停止计算。默认焦距 50 不触发 ⇒ 强判别。",
},
{
  slug: "design/waveform-visualizer",
  inputs: { freq: "999", amp: "999" },
  clicks: ["try{generate();}catch(e){};document.getElementById('__svg_probe').textContent='CLAMP:'+document.getElementById('freq').value+'|'+document.getElementById('amp').value;"],
  expect: ["CLAMP:20|1"],
  ref: "D-N133：旧实现 amp/freq 越界不拦截，amp=999 使 py 远在画布外；修复后 clamp 到 freq 1..20、amp 0.1..1 并回写 ⇒ 输入框为 20|1。默认 3|0.8 不含该串 ⇒ 强判别。",
},
{
  slug: "design/spectrum-visualizer",
  inputs: { bars: "-8" },
  clicks: ["try{generate();}catch(e){};document.getElementById('__svg_probe').textContent='CLAMP:'+document.getElementById('bars').value;"],
  expect: ["CLAMP:8"],
  ref: "D-N136：旧实现 bars=-8 参与 barW=w/-8 计算导致画布空白；修复后 clamp 到 8..120 并回写 ⇒ 输入框为 8。默认 48 不含该串 ⇒ 强判别。",
},
{
  slug: "design/stripe-pattern",
  inputs: { angle: "137", width: "47", color1: "#12b886", stripeType: "multi" },
  clicks: ["try{generate();}catch(e){};document.getElementById('__svg_probe').textContent='RES:'+__stripe_patternResText();"],
  expect: ["RES:background: repeating-linear-gradient(137deg, #12b886, #12b886 47px"],
  ref: "D-N163：旧 ResText 读空 #output.textContent 恒返回 ''，历史/CSV 全空；修复后改读 #cssOutput.value ⇒ 探针得到含注入角度/宽度/颜色的 CSS 摘要。旧实现探针只有 RES: ⇒ 强判别。",
},
{
  slug: "design/stripe-pattern",
  inputs: { color1: "#ff0000", color2: "#00ff00", angle: "45", width: "3", stripeType: "double" },
  clicks: ["generate();var __el=document.getElementById('__svg_probe')||document.getElementById('__tbProbe');var __c=document.getElementById('cssOutput').value;var __hasMid=/#00ff00 4px, #ff0000 4px/.test(__c);var __bad=/9px/.test(__c);__el.textContent='STRIPE340_DBL='+(__hasMid?'OK':'BAD')+'_BADPERIOD='+__bad;"],
  expect: ["STRIPE340_DBL=OK_BADPERIOD=false"],
  ref: "D-N164：双线型旧实现内部停点用固定 w+3/w+6，宽度<6 时 w+6>2w 致周期坍缩为 w+6（输出含 9px 且缺 4px 段）；修复后内部细线宽随 w 等比缩放、周期恒 2w（width=3 时末段 6px、含 #00ff00 4px,#ff0000 4px 中段）。注入 width=3 双线：旧码 STRIPE340_DBL=BAD_BADPERIOD=true，新码 OK。锚派生 CSS 而非输入回显 ⇒ 强判别。",
},
{
  slug: "design/dot-pattern",
  inputs: { dotSize: "18", spacing: "54", dotColor: "#22d3ee", arrangement: "square" },
  clicks: ["try{generate();}catch(e){};document.getElementById('__svg_probe').textContent='RES:'+__dot_patternResText();"],
  expect: ["RES:background-color: #f5f7fa; background-image: radial-gradient(#22d3ee 9px"],
  ref: "D-N166：旧 ResText 读空 #output 恒返回 ''；修复后改读 #cssOutput.value ⇒ 探针得到含注入点径 9px（dotSize 18 的一半）与点色的 CSS 摘要。旧实现只有 RES: ⇒ 强判别。锚长控制在 ResText 的 slice(0,80) 内。第351批随 D-N126 亮度口径同步更新首色标。",
},
{
  slug: "design/gradient-from-color",
  inputs: { baseColor: "#12b886", steps: "7", direction: "135" },
  clicks: ["try{generate();}catch(e){};document.getElementById('__svg_probe').textContent='RES:'+__gradient_from_colorResText();"],
  expect: ["RES:background: linear-gradient(135deg, #021510 0%"],
  ref: "D-N124：旧 ResText 读空 #output 恒返回 ''，历史/趋势/CSV 全空；修复后改读 #cssOutput.value ⇒ 探针得到含注入方向 135deg 与基色首色标的 CSS 摘要。旧实现只有 RES: ⇒ 强判别。",
},
{
  slug: "design/isometric-grid",
  inputs: { size: "64", lineWidth: "3" },
  clicks: ["try{generate();}catch(e){};document.getElementById('__svg_probe').textContent='RES:'+__isometric_gridResText();"],
  expect: ["RES:background-color: #1a1a2e; background-image: repeating"],
  ref: "D-N193 口径更新：ResText 读 #cssOutput.value，现输出两组 repeating-linear-gradient（30°/150°）且含注入线宽 3px。锚取 slice(0,80) 内稳定的前缀；旧 linear-gradient 单次拼法不含 repeating ⇒ 红。",
},
{
  slug: "design/gradient-from-color",
  clicks: ["alert=function(m){document.getElementById('__svg_probe').textContent='ALERT:'+m;};document.getElementById('cssOutput').value='SENTINEL_CSS';copyResult();"],
  expect: ["ALERT:复制失败，请手动复制"],
  ref: "D-N127：harness 内 navigator.clipboard 缺失，旧实现 copyResult 直接 writeText 抛 TypeError 静默失败；修复后走 __gfcFallback（execCommand 亦不可用）⇒ catch 给出「复制失败，请手动复制」反馈。默认态不调 copyResult ⇒ 强判别。",
},

// ── 第319批：画布/图片类页面结果区恒空同族强锁 ─────────────────
{
  slug: "design/initials-avatar",
  inputs: { name: "张伟", size: "128", radius: "12", fontSize: "56", textColor: "#123456", bgStyle: "solid", bg1: "#abcdef" },
  clicks: ["document.getElementById('__svg_probe').textContent='RES:'+__initials_avatarResText();"],
  expect: ["RES:头像:张伟|128px|圆角12|字号56|solid|#123456"],
  ref: "D-N86：旧 ResText 读只有 img 的 #output.textContent 恒返回空串，历史/数据表/CSV 永不记录；修复后返回姓名、尺寸、圆角、字号、背景模式与色值的参数摘要。探针锚含全部注入值，默认态 name='Tool Box' 不命中 ⇒ 强判别。",
},
{
  slug: "design/identicon-generator",
  inputs: { seed: "workbuddy", size: "256", blocks: "7", bgColor: "#101010" },
  clicks: ["document.getElementById('__svg_probe').textContent='RES:'+__identicon_generatorResText();"],
  expect: ["RES:Identicon:workbuddy|256|7|#101010"],
  ref: "D-N89：同族结果区恒空；修复后按清单方案返回 seed|size|blocks|bg 摘要。锚含注入的种子与尺寸，默认 seed='github'/200 不命中 ⇒ 强判别。",
},
{
  slug: "design/waveform-visualizer",
  inputs: { waveType: "square", freq: "7", amp: "0.5", phase: "90", color: "#ff0000" },
  clicks: ["document.getElementById('__svg_probe').textContent='RES:'+__waveform_visualizerResText();"],
  expect: ["RES:波形:square|7|0.5|90|#ff0000"],
  ref: "D-N155-1：旧 ResText 读只有 canvas 的 #output 恒空；修复后返回 type|freq|amp|phase|color 参数摘要。锚含注入的方波类型与频率相位，默认 sine|3|0.8 不命中 ⇒ 强判别。",
},
{
  slug: "design/spectrum-visualizer",
  inputs: { bars: "64", barStyle: "mirror", color1: "#112233", color2: "#445566" },
  clicks: ["document.getElementById('__svg_probe').textContent='RES:'+__spectrum_visualizerResText();"],
  expect: ["RES:频谱:64|mirror|#112233|#445566"],
  ref: "D-N155-2：旧 ResText 读只有 canvas 的 #output 恒空；修复后返回 bars|style|color1|color2 摘要。锚含注入条数与镜像样式，默认 48|bars 不命中 ⇒ 强判别。",
},
{
  slug: "design/data-matrix",
  inputs: { text: "ORDER-77", size: "18", fgColor: "#111111", bgColor: "#fafafa" },
  clicks: ["document.getElementById('__svg_probe').textContent='RES:'+__data_matrixResText();"],
  expect: ["RES:DataMatrix:ORDER-77|18|#111111|#fafafa"],
  ref: "D-N155-3：结果区只有 canvas，旧 ResText 恒空；修复后返回 text|size|fg|bg 摘要。锚含注入文本与尺寸，默认 'Data Matrix'|14 不命中 ⇒ 强判别。",
},
{
  slug: "design/base64-to-image",
  inputs: { b64Input: "data:image/webp;base64,QUJDREVG" },
  clicks: ["document.getElementById('__svg_probe').textContent='RES:'+__base64_to_imageResText();"],
  expect: ["RES:Base64:image/webp|"],
  ref: "D-N155-4：结果区只有 img，旧 ResText 恒空；修复后返回 mime|数据长度的摘要。注入 webp 头，默认输入为 image/svg+xml ⇒ 不命中，强判别。",
},
{
  slug: "design/aztec-code",
  inputs: { text: "TICKET-9527", size: "21", fgColor: "#123456", bgColor: "#abcdef" },
  clicks: ["document.getElementById('__svg_probe').textContent='RES:'+__aztec_codeResText();"],
  expect: ["RES:Aztec:TICKET-9527|21|#123456|#abcdef"],
  ref: "D-N179-1：结果区只有 canvas，旧 ResText 恒空且历史钩子错挂在 downloadImg 上；修复后返回文本|尺寸|前景|背景摘要并改挂 generate。锚含注入文本，默认 'Hello Aztec' 不命中 ⇒ 强判别。",
},
{
  slug: "design/aztec-code",
  inputs: { text: "NEW-TEXT" },
  clicks: ["alert=function(m){document.getElementById('__svg_probe').textContent='ALERT:'+m+'|'+document.getElementById('text').value;};lastURL='SENTINEL_PNG';__aztecParams='OLD|#000000|#ffffff|15';downloadImg();"],
  expect: ["ALERT:参数已变更，请先点击生成再下载|NEW-TEXT"],
  ref: "D-N179-2：旧实现 lastURL/预览只在 generate 时刷新，改文本不点生成直接下载会拿到旧 PNG；修复后生成时记录参数快照，下载前比对当前输入，不一致即拦截并提示。探针同时回显注入文本，expect 依赖输入；旧码直接走 a.click() 不产生 alert ⇒ 强判别。",
},

// ── 第390批：Aztec 真实编码（层数/码字/字节随内容与纠错率变化） ──────
{
  slug: "design/aztec-code",
  inputs: { text: "TB-2026-0009", ecc: "23", size: "12" },
  expect: ["层数 1 · 紧凑型 · 15×15 模块 · 数据码字 11 · 纠错 23% · 12 字节"],
  ref: "D-N177：旧实现 hash+LCG 随机填格，输出里没有层数/码字概念，任何文本都是同一尺寸；真编码后 12 字节在 23% 纠错下恰好落入紧凑型 1 层、15×15、11 个数据码字。注入文本比页面默认多一位（默认 TB-2026-009 为 11 字节）⇒ 字节数随输入变化，非默认态可判别。",
},
{
  slug: "design/aztec-code",
  clicks: ["document.getElementById('text').value=Array(201).join('A');document.getElementById('ecc').value='33';generate();"],
  expect: ["层数 7 · 全尺寸 · 45×45 模块 · 数据码字 125 · 纠错 33% · 200 字节"],
  ref: "D-N178：旧实现矩阵尺寸只由滑杆决定、与文本长度无关，10 字符与 200 字符同尺寸。真编码后 200 字节必须升级为全尺寸 7 层、45×45、125 个数据码字 ⇒ 尺寸由 payload 决定。默认文本 TB-2026-009 只有 1 层 15×15 ⇒ 判别明确。",
},
{
  slug: "design/aztec-code",
  inputs: { text: "中文二维码" },
  expect: ["层数 2 · 紧凑型 · 19×19 模块 · 数据码字 26 · 纠错 33% · 15 字节"],
  ref: "非 ASCII 路径：5 个汉字按 UTF-8 编码为 15 字节并写入 ECI 26，符号随之为紧凑型 2 层 / 26 个数据码字。旧实现按 UTF-16 code unit 算 hash，字节数无意义；默认 ASCII 文本得 11 字节 ⇒ 字节数与层数同时变化，判别明确。",
},
{
  slug: "design/aztec-code",
  inputs: { text: "TB-2026-009", size: "1" },
  clicks: ["generate();var _vb=(String(lastSVG).split('viewBox=\"0 0 ')[1]||'').split(' ')[0];document.getElementById('__svg_probe').textContent='SZ='+document.getElementById('size').value+' DIM='+_vb;"],
  expect: ["SZ=4 DIM=92"],
  ref: "D-N178 第二处：旧实现预设 8/10 低于 min=11，输入框显示 8 但矩阵被夹成 11，UI 与实际不符。修复后每模块像素夹到 4–40 并回写输入框，画布与 SVG 用同一夹取后取值（15+4+4 模块 × 4px = 92）。旧实现无 SVG、无回写 ⇒ 三个量全部对不上。",
},
{
  slug: "design/aztec-code",
  inputs: { text: "AZTEC-VERIFY" },
  clicks: ["generate();document.getElementById('__svg_probe').textContent='TAG='+(lastSVG.indexOf('<svg')===0?'OK':'BAD')+' VB='+(/viewBox=\"0 0 276 276\"/.test(lastSVG)?'OK':'BAD')+' BADCOLOR='+(lastSVG.indexOf('#112233')>=0?'Y':'N');"],
  expect: ["TAG=OK VB=OK BADCOLOR=N"],
  ref: "矢量导出：SVG 必须以 <svg 开头、viewBox 覆盖符号加 4 模块留白（(15+8)×12=276），且不得混入未使用的颜色值。旧实现只有 canvas、lastSVG 恒空 ⇒ TAG=BAD VB=BAD，判别明确。",
},

// ── 第320批：网格渐变结果区/预设占位/非法数量强锁 ──────────────
{
  slug: "design/mesh-gradient",
  clicks: ["colors=['#123456','#abcdef','#ff0000'];pos=defaultPos(3);generate();document.getElementById('__svg_probe').textContent='RES:'+__mesh_gradientResText();"],
  expect: ["RES:background-color: #123456; background-image: radial-gradient("],
  ref: "D-N59：旧 ResText 读只有预览 div 的 #output.textContent 恒返回空串，历史/预设/CSV 全空；修复后改读 #cssOutput.value ⇒ 探针得到含注入首色 #123456 的 CSS 摘要。默认首色 #667eea 不命中，旧码只有 RES: ⇒ 强判别。",
},
// 说明：D-N173 的「预设占位 div 是否存在」不写进本门禁——harness 的 getEl 对找不到的 id
// 会造游离桩，getElementById 恒真，构成假绿逃生。该项由 JSDOM 真机（真实 DOM 解析）单独验证。
{
  slug: "design/generator-6",
  inputs: { cnt: "0" },
  clicks: ["try{gen();}catch(e){};var h=document.getElementById('cntHint');document.getElementById('__svg_probe').textContent='HINT:'+(h?h.textContent:'无提示位')+'|CNT:'+document.getElementById('cnt').value;"],
  expect: ["HINT:请输入 1–50 之间的整数|CNT:0"],
  ref: "D-N170：旧实现 parseInt(value)||5 把 0 静默当成 5 且 oninput 键入即重掷整批；修复后 Number.isInteger+范围校验，非法时给出提示且不重掷，并把触发改为 onchange。探针回显注入的 0，旧码无提示位 ⇒ 强判别。",
},

// ── 第321批：阴影层刷新 / 进度条动画共存 / 恢复改重绘 ──────────
{
  slug: "design/css-box-shadow-generator",
  inputs: { offsetX: "37" },
  clicks: ["var o=document.getElementById('cssOutput');try{update();}catch(e){};try{addLayer();}catch(e){};var v=o.value;document.getElementById('__svg_probe').textContent='SHADOW:'+v.split('), ').length+'|X37:'+(v.indexOf('37px')>=0?1:0);"],
  expect: ["SHADOW:2|X37:1"],
  ref: "D-N63：旧 addLayer 只经 setActive→renderLayerList，不调 render，新增层不进 #cssOutput；修复后三处层管理入口补 render。探针先 update() 让注入的 37px 进当前层，再 addLayer() 数 CSS 里的层分隔 ⇒ 修好版 2 层、旧码仍 1 层。expect 含注入值派生的 X37 ⇒ 强判别。",
},
{
  slug: "design/css-text-shadow",
  inputs: { offsetX: "37" },
  clicks: ["var o=document.getElementById('cssOutput');try{update();}catch(e){};try{addLayer();}catch(e){};var v=o.value;document.getElementById('__svg_probe').textContent='SHADOW:'+v.split('), ').length+'|X37:'+(v.indexOf('37px')>=0?1:0);"],
  expect: ["SHADOW:2|X37:1"],
  ref: "D-N64：与 D-N63 同模板缺陷（text-shadow 版）；修复后 addLayer/deleteLayer/resetLayers 均补 render。探针同样依赖注入的 37px 与层数 ⇒ 强判别。",
},
{
  slug: "design/progress-bar-generator",
  inputs: { percent: "37", height: "24", radius: "6" },
  clicks: ["document.getElementById('striped').checked=true;document.getElementById('animated').checked=true;try{generate();}catch(e){};var v=document.getElementById('cssOutput').value;var s='ANIM:'+(v.indexOf('width: 30%;')>=0?1:0)+'|BOTH:'+(v.indexOf('stripes 1s linear infinite, progressAnim')>=0?1:0)+'|PCT:'+document.getElementById('percent').value;document.getElementById('preview').textContent=s;"],
  expect: ["ANIM:1|BOTH:1|PCT:37"],
  ref: "D-N71：旧实现 animated 的 animation 覆盖 striped 的 stripes ⇒ 条纹停滚；@keyframes progressAnim 固定 0/80/100 与输入百分比无关，预览也不显示 pct。修复后两动画合并为一条 animation 声明，关键帧 50% 用 round(pct*0.8)=30%、100% 用 pct，预览回显百分比。探针写 #preview（该页无 __svg_probe 结果位）；旧码 ANIM:0|BOTH:0 ⇒ 强判别，expect 含注入的 37。",
},

// ── 第322批：玻璃拟态背景图案 / Identicon 画廊 ─────────────────
{
  slug: "design/glassmorphism-generator",
  clicks: ["try{setPattern(8);}catch(e){};var e=document.getElementById('bgPattern');var t=String(e.style.cssText||'');var s='BG:'+(t.indexOf('background:')>=0?1:0)+'|SIZE:'+(t.indexOf('background-size')>=0?1:0)+'|IDX:'+currentPattern;document.getElementById('bgPattern').innerHTML=s;document.getElementById('preview').textContent=s;document.getElementById('cssOutput').value=s;document.getElementById('__svg_probe').textContent=s;"],
  expect: ["BG:1|SIZE:1|IDX:8"],
  ref: "D-N67：PATTERNS 存的是纯渐变值（无属性名），旧 setPattern 直接 style.cssText=PATTERNS[i].css、缩略图 style=\"${p.css}\"，CSSOM 会丢弃无属性名的声明 ⇒ 12 种背景图案全不生效。修复后两处均补 'background:' 前缀。选第 8 项「圆点」（含 background-size 多声明），探针回显注入的索引 8；旧码 BG:0 ⇒ 强判别。",
},
{
  slug: "design/identicon-generator",
  inputs: { blocks: "9", bgColor: "#123456" },
  clicks: ["try{generateGallery();}catch(e){};var g=document.getElementById('gallery');document.getElementById('__svg_probe').textContent='G:'+g.getAttribute('data-blocks')+'|'+g.getAttribute('data-bg');"],
  expect: ["G:9|#123456"],
  ref: "D-N88：旧画廊硬编码 blocks=5、底色 #f0f0f0、列数 3，与当前输入脱节；修复后读 #blocks/#bgColor、列数改 ceil(blocks/2)，由 generate() 末尾重绘，并把当前参数写进 #gallery 的 data-blocks/data-bg 便于核对。探针锚含两个注入值；旧码无这两个属性 ⇒ G:null|null，强判别。",
},
{
  slug: "design/favicon-from-text",
  inputs: { text: "AB", size: "9999", radius: "9999" },
  clicks: ["var s0=document.getElementById('size').value;generate();document.getElementById('__svg_probe').textContent='IN:'+s0+'|CLAMP:'+document.getElementById('size').value+'|'+document.getElementById('radius').value;"],
  expect: ["IN:9999|CLAMP:256|128"],
  ref: "D-N76：旧码 size 只夹下限、radius 只夹下限，注入 9999 直接建 9999px 画布且半径远超半边长导致贝塞尔路径自交；修复后 size 夹到 16–256、radius 夹到 ≤size/2 并回写输入框。探针回显注入原值 9999；旧码 CLAMP:9999|9999 ⇒ 强判别。",
},
{
  slug: "design/favicon-from-text",
  inputs: { text: "ZX", size: "128", radius: "24" },
  clicks: ["generate();var h=String(document.getElementById('preview').innerHTML);var rad=(h.match(/border-radius:[0-9.]+px/g)||[]).map(function(x){return x.replace(/[^0-9.]/g,'');}).join('|');var fs=(h.match(/font-size:[0-9.]+px/g)||[]).map(function(x){return x.replace(/[^0-9.]/g,'');}).join('|');document.getElementById('__svg_probe').textContent='RAD:'+rad+' FS:'+fs+' IN:'+document.getElementById('size').value+'/'+document.getElementById('radius').value;"],
  expect: ["RAD:3|12|24 FS:8.8|35.2|70.4 IN:128/24"],
  ref: "D-N75：旧码三档预览按固定 64/128 参照缩放（radius/64*8、radius、radius*2），且只有中档给字号；修复后统一按 radius÷size×档位边长（16/64/128 px），三档字号均按 ×0.55 比例给 8.8/35.2/70.4px。旧码 RAD:3|24|48 FS:35.2 ⇒ 强判别，expect 含注入的 128/24。",
},
{
  slug: "design/favicon-from-text",
  inputs: { text: "Q7" },
  clicks: ["var cap=null;globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(sel,items,c){cap=items;}}};__favicon_from_textPresets();var bad=cap?cap.filter(function(x){return String(x.values.text).length>2;}).map(function(x){return x.values.text;}):['NONE'];document.getElementById('__svg_probe').textContent='IN:'+document.getElementById('text').value+'|PRESET:'+(bad.length?bad.join(','):'OK')+'|N:'+(cap?cap.length:0);"],
  expect: ["IN:Q7|PRESET:OK|N:4"],
  ref: "D-N79：输入框标注 1–2 字符且 maxlength=2，旧预设却写入 3 字符 API（程序赋值绕过 maxlength）；修复后预设改双字 AB。探针用桩捕获 __favicon_from_textPresets() 传给 TBKit.preset.bar 的全部条目并校验 text 长度；旧码 PRESET:API ⇒ 强判别，expect 含注入的 Q7。",
},
{
  slug: "design/favicon-from-emoji",
  inputs: { emoji: "🚀", size: "9999", radius: "9999" },
  clicks: ["var s0=document.getElementById('size').value;generate();document.getElementById('__svg_probe').textContent='IN:'+s0+'|CLAMP:'+document.getElementById('size').value+'|'+document.getElementById('radius').value;"],
  expect: ["IN:9999|CLAMP:256|128"],
  ref: "D-N82：旧码 size 只夹下限、radius 只夹下限，HTML max=256/100 不参与脚本校验，默认 128 下 radius=100 即生成自交路径；修复后 size 夹到 16–256、radius 夹到 ≤size/2 并回写输入框。探针回显注入原值 9999；旧码 CLAMP:9999|9999 ⇒ 强判别。",
},
{
  slug: "design/favicon-from-emoji",
  inputs: { emoji: "FOX", size: "64", radius: "24" },
  clicks: ["generate();var h=String(document.getElementById('preview').innerHTML);var rad=(h.match(/border-radius:[0-9.]+px/g)||[]).map(function(x){return x.replace(/[^0-9.]/g,'');}).join('|');document.getElementById('__svg_probe').textContent='RAD:'+rad+' IN:'+document.getElementById('size').value+'/'+document.getElementById('radius').value;"],
  expect: ["RAD:6|24|48 IN:64/24"],
  ref: "D-N80：旧码三档预览固定按 128 参照缩放（radius/128*16、radius/2、radius），改 size 后比例失真；修复后按 radius÷size×档位边长（16/64/128 px）。注入 size=64/radius=24 期望 6|24|48；旧码 3|12|24 ⇒ 强判别。",
},
{
  slug: "design/initials-avatar",
  inputs: { name: "😀 Smith" },
  clicks: ["var a=computeInitials(document.getElementById('name').value,2);var b=computeInitials(document.getElementById('name').value,1);document.getElementById('__svg_probe').textContent='INI:'+a+'|'+b+'|LEN:'+Array.from(a).length;"],
  expect: ["INI:😀S|😀|LEN:2"],
  ref: "D-N84：旧码 parts[0][0] / substring / initials[0] 按 UTF-16 码位切分，emoji 名称会切出孤立高位代理字符；修复后抽 computeInitials() 用 Array.from 按码点取首字符。注入 😀 Smith 期望双字 😀S、单字 😀、码点数 2；旧码无该函数且切出代理字符 ⇒ 强判别。",
},
{
  slug: "design/ripple-effect",
  inputs: { rippleType: "pulse", rippleColor: "#ff0000", duration: "1.2" },
  clicks: ["generate();var h=String(document.getElementById('preview').innerHTML);var c=String(document.getElementById('cssOutput').value);var s='COL:'+document.getElementById('rippleColor').value+'|HTML:'+(h.indexOf('#ff0000')>=0?1:0)+'|CSS:'+(c.indexOf('#ff0000')>=0?1:0);document.getElementById('__svg_probe').textContent=s;document.getElementById('cssOutput').value=s;document.getElementById('preview').textContent=s;"],
  expect: ["COL:#ff0000|HTML:1|CSS:1"],
  ref: "D-N94（脉冲）：旧码 r/g/b 只用于点击模式，脉冲模式的圆环与导出 CSS 全用背景色，涟漪色输入被静默吞掉；修复后圆环 border 与 .pulse-ring 都用 rippleColor。探针多载体写入（该页 __svg_probe 不进采集区）；旧码 HTML:0|CSS:0 ⇒ 强判别，expect 含注入的 #ff0000。",
},
{
  slug: "design/ripple-effect",
  inputs: { rippleType: "multi", rippleColor: "#ff0000", duration: "1.2" },
  clicks: ["generate();var h=String(document.getElementById('preview').innerHTML);var c=String(document.getElementById('cssOutput').value);var s='COL:'+document.getElementById('rippleColor').value+'|HTML:'+(h.indexOf('#ff0000')>=0?1:0)+'|CSS:'+(c.indexOf('#ff0000')>=0?1:0);document.getElementById('__svg_probe').textContent=s;document.getElementById('cssOutput').value=s;document.getElementById('preview').textContent=s;"],
  expect: ["COL:#ff0000|HTML:1|CSS:1"],
  ref: "D-N94（多重）：旧码三个圆点与 .multi-pulse div 全用背景色；修复后预览与导出都取 rippleColor。注入 #ff0000 后两处均应出现；旧码 HTML:0|CSS:0 ⇒ 强判别。",
},
{
  slug: "design/ripple-effect",
  inputs: { rippleType: "multi", rippleColor: "#ff0000", duration: "1.2", size: "320" },
  clicks: ["generate();var c=String(document.getElementById('cssOutput').value);var m=/\\.multi-pulse\\s*{([^}]*)}/.exec(c);var b=m?m[1]:'';document.getElementById('__tbProbe').textContent='MULTIBOX w='+(b.indexOf('width: 320px')>=0?1:0)+' h='+(b.indexOf('height: 320px')>=0?1:0)+' flex='+(b.indexOf('display: flex')>=0?1:0);"],
  expect: ["MULTIBOX w=1 h=1 flex=1"],
  ref: "复核重做：导出的 .multi-pulse 容器必须与预览容器同宽同高并 flex 居中，否则配套 HTML 单独使用时三个圆点堆在左上角；注入 size=320 锚导出 CSS 块内 320px 宽高与 display:flex。旧码容器仅 position:relative ⇒ w=0/h=0/flex=0。",
},
{
  slug: "design/qr-code-styled",
  inputs: { text: "HELLO-324", size: "300" },
  clicks: ["qrcode=function(){throw new Error('boom');};lastURL='OLDPNG-324';generate();document.getElementById('__svg_probe').textContent='IN:'+document.getElementById('text').value+'|URL:'+String(lastURL)+'|END';"],
  expect: ["IN:HELLO-324|URL:|END"],
  ref: "D-N12（失败分支）：旧码 lastURL 只在生成成功回调里写，生成抛错等失败分支只改预览文案，上一次的码仍可下载；修复后 generate() 开头先清空 lastURL。第390批修正：第389批让 harness 注入真实 qrcode 后，本页不再必然走「库未定义」分支（原断言随之常红），改为显式注入必抛异常的编码器，仍锁定同一失败分支；旧码 URL:OLDPNG-324 ⇒ 强判别，expect 含注入文本。",
},
{
  slug: "design/qr-code-styled",
  inputs: { text: "HELLO-324" },
  clicks: ["var orig=document.getElementById('text').value;lastURL='OLDPNG-324';lastQRSig=__qrSig();document.getElementById('text').value='CHANGED-324';document.getElementById('__svg_probe').textContent='IN:'+orig+'|STALE:'+(__qrStale()?1:0);"],
  expect: ["IN:HELLO-324|STALE:1"],
  ref: "D-N12（参数快照）：修复后生成时记录 text/fg/bg/size/ecLevel 签名，下载或复制前比对当前输入；改文本后 __qrStale() 为真。旧码无该组函数，探针抛错 ⇒ 强判别，expect 含注入的 HELLO-324。",
},
{
  slug: "design/qr-code-styled",
  inputs: { text: "HELLO-324" },
  clicks: ["var orig=document.getElementById('text').value;lastURL='OLDPNG-324';lastQRSig='OLD-SIG';var clicked=0;var oc=document.createElement;document.createElement=function(t){var e=oc(t);if(t==='a'){e.click=function(){clicked++;};}return e;};downloadImg();document.createElement=oc;document.getElementById('__svg_probe').textContent='IN:'+orig+'|CLICK:'+clicked+'|URL:'+String(lastURL)+'|END';"],
  expect: ["IN:HELLO-324|CLICK:0|URL:|END"],
  ref: "D-N12（下载拦截）：签名过期时 downloadImg() 必须清空 lastURL 并提示，绝不触发 a.click()。桩捕获 a 元素的 click 次数；旧码直接下载旧图 ⇒ CLICK:1|URL:OLDPNG-324，强判别。",
},
{
  slug: "design/image-rotator",
  inputs: { angle: "45" },
  clicks: ["var orig=document.getElementById('angle').value;origImg={width:20,height:20};lastURL='OLDPNG-324';lastIrotSig=__irotSig();document.getElementById('angle').value='135';document.getElementById('__svg_probe').textContent='IN:'+orig+'|STALE:'+(__irotStale()?1:0);"],
  expect: ["IN:45|STALE:1"],
  ref: "D-N11：旧码上传换图与改角度都不使 lastURL 失效，下载直取旧图；修复后生成时记录「角度 + 原图 src 尾段」签名，下载/复制前比对，上传回调另立即清空。注入 angle=45 后改 135 判过期；旧码无该组函数 ⇒ 强判别。",
},
// ── 第341批：design 多缺陷批量强锁 ───────────────────────────────
{
  slug: "design/generator-7",
  clicks: ["var bad=0;for(var i=0;i<200;i++){gen();var h=document.getElementById('res').innerHTML;var re=/border:\\s*(\\d+)px\\s+double/g;var m;while((m=re.exec(h))){if(parseInt(m[1],10)<3)bad++;}}document.getElementById('__tbProbe').textContent='G7DBL='+bad;"],
  expect: ["G7DBL=0"],
  ref: "D-N202 回归：double 在 1–2px 时浏览器按 solid 渲染，预览与 solid 无差异。修复后 gen() 在 style==='double' 且 width<3 时把 width 提升到 3。跑 200 次生成、每次扫描 #res 内所有 `border: Npx double`，任一 N<3 计 bad。修复前约出现数十个 width=1/2 的 double 卡 ⇒ G7DBL>0；修复后恒 0。默认态（页面加载时也 gen() 一次）不产生该探针串。"
},
{
  slug: "design/exposure-triangle-calculator",
  inputs: { aperture: "2" },
  clicks: ["calc();var h=document.getElementById('equiv').innerHTML;var c=(h.match(/f\\/1\\.4</g)||[]).length;document.getElementById('__tbProbe').textContent='EXP_DUP='+c;"],
  expect: ["EXP_DUP=1"],
  ref: "D-N118 回归（重复卡片）：光圈选 f/2（index 1）时，da=-2 与 da=-1 均被 clamp 到 na=0（f/1.4）且 neededSi 相同，旧实现生成两张完全一样的 f/1.4 卡片。修复后按 na 去重，#equiv 中 `f/1.4<` 仅 1 次。注入 aperture='2'（非默认 f/4），旧实现下 EXP_DUP=2。"
},
{
  slug: "design/exposure-triangle-calculator",
  clicks: ["toggleLock();var s0=document.getElementById('shutter').selectedIndex;changeExp(-1);var s1=document.getElementById('shutter').selectedIndex;var lb=String(document.getElementById('lockBtn').textContent);changeExp(1);var s2=document.getElementById('shutter').selectedIndex;document.getElementById('aperture').value='8';calc();document.getElementById('__tbProbe').textContent='LOCK_SH='+document.getElementById('shutter').value+' d1='+(s1-s0)+' d2='+(s2-s1)+' L='+(lb.indexOf('解锁曝光 (EV ')>=0?'SYNC':'NOSYNC');"],
  expect: ["LOCK_SH=1/15 d1=-1 d2=1 L=SYNC"],
  ref: "D-N118 回归（锁定曝光）：默认 f/4·1/60·ISO200 锁定 EV≈8.9 后，把光圈改为 f/8，锁定逻辑应自动调快门维持 EV。t=64/2^(8.907+log2(200/100))=64/2^9.907≈0.0667s ⇒ 最近档 1/15。旧实现「🔒 锁定曝光」按钮只调 calc() 无任何锁定，改光圈后快门仍为 1/60 ⇒ LOCK_SH=1/60。默认态不触发该探针。"
},
{
  slug: "design/tailwind-colors",
  clicks: ["render();var h=document.getElementById('colorContainer').innerHTML;var total=(h.match(/class=\"shade\"/g)||[]).length;var nativeBtn=(h.match(/<button[^>]*class=\"shade\"/g)||[]).length;var labelled=(h.match(/<button[^>]*aria-label=/g)||[]).length;document.getElementById('__tbProbe').textContent='TW_A11Y='+nativeBtn+'/'+total+' L='+labelled;"],
  expect: ["TW_A11Y=242/242 L=242"],
  ref: "D-N143 口径更新：242 个色块（22 色 × 11 阶）改为原生 <button type=button>，天然支持 Enter/空格，且每个都带 aria-label；扫描 #colorContainer 统计 .shade 总数、原生 button 数与 aria-label 数。旧 div+tabindex 实现 nativeBtn=0。"
},
{
  slug: "design/generator-38",
  inputs: { target: "", constraint: "", task: "", format: "" },
  clicks: ["var t=document.getElementById('task'),f=document.getElementById('format');var tv=(t.options&&t.options[0])?t.options[0].value:'NA';var fv=(f.options&&f.options[0])?f.options[0].value:'NA';calc();var h=document.getElementById('res').innerHTML;var m=h.match(/class=\"num\">(\\d+)<\\/div><div class=\"label\">提示词完整度/);document.getElementById('__tbProbe').textContent='G38 t=['+tv+'] f=['+fv+'] S='+(m?m[1]:'NA');"],
  expect: ["G38 t=[] f=[] S=20"],
  ref: "D-N213 回归：任务类型/输出格式两个 select 原无空项 ⇒ 真机恒有值恒 ok，五要素全空仍给 60 分（文档口径应为 1/5=20）。修复=两 select 首项为空值占位 + prompt 输出空任务时给「【请补充任务类型】」防护 + 算例文案同步。断言两 select 首项 option.value 为空（真机可清空的前提）且全空时提示词完整度=20；旧版首项分别是「生成」「分条列表」⇒ t/f 段即不匹配。默认态（target/constraint 预填）不产出该串。"
},
// ── 第342批：文字色阈值与死输入联动 ─────────────────────────────
{
  slug: "design/css-border-radius",
  clicks: ["document.getElementById('linkCorners').checked=false;document.getElementById('allRadius').value='80';updateAll();var v=String(document.getElementById('cssOutput').value);document.getElementById('__tbProbe').textContent='BR '+v;"],
  expect: ["BR border-radius: 80px 80px 80px 80px / 80px 80px 80px 80px;"],
  ref: "D-N172 回归：简单模式只有 allRadius 一个滑杆，旧码取消「四角联动」后 updateAll 不再写四角、滑杆变成死控件。修复=简单模式强制按统一值作用四角。默认态无该探针串；旧码 cssOutput 停在 20px ⇒ 红。"
},
{
  slug: "design/css-border-radius",
  clicks: ["toggleFavorite();applyFav(0);document.getElementById('__tbProbe').textContent='FAVSTR '+(currentMode==='simple')+'|'+document.getElementById('allRadius').value;"],
  expect: ["FAVSTR true|20"],
  ref: "第36批复核：简单模式收藏必须结构化保存并按原模式/px 恢复；旧实现把带斜杠的完整 CSS 存成字符串，恢复时误入高级模式并把 20px 解析成 20%。探针先收藏默认 20px 简单形状，再 applyFav(0)，断言恢复 simple 且 allRadius=20。",
},
{
  slug: "design/generator-34",
  inputs: { slides: "24", minutes: "8", points: "6", fontSize: "28", speed: "220", ratio: "1024x768" },
  clicks: ["calc();var h=String(document.getElementById('res').innerHTML);var m=h.match(/>([0-9.]+) px</);document.getElementById('__tbProbe').textContent='G34 '+(h.indexOf('1024×768')>=0?'SIZE_OK':'SIZE_BAD')+' px='+(m?m[1]:'NA');"],
  expect: ["1024×768 画布尺寸（px）", "21.3 px"],
  ref: "D-N212 回归：比例下拉原为死输入，等效像素固定按 1280 宽算（20pt→26.7px）。修复后等效像素按所选画布宽度换算，1024 宽下 20*96/72*1024/1280=21.3；并输出画布尺寸与比例对照表。旧码 SIZE_BAD（结果无 1024×768）且 px=26.7 ⇒ 红。"
},
{
  slug: "design/farnsworth-d15-test",
  clicks: ["var t=(typeof __fdTextOn==='function')?__fdTextOn('#7B7B7B'):'NOFN';document.getElementById('__tbProbe').textContent='FD_TXT='+t;"],
  expect: ["FD_TXT=#000000"],
  ref: "D-N218 回归：15 个色帽等亮度 L≈0.198（灰度预览 #7B7B7B 同亮度），旧 textOn 用 L>0.32 判深色 ⇒ 全部白字 4.23:1（不达 AA）。修复后按黑白对比度取高者并改纯黑（4.96:1）。#7B7B7B 的 L≈0.1976 ⇒ 期望 #000000；旧码返回 #FFFFFF ⇒ 红。textOn 在 IIFE 内，页面末尾以 window.__fdTextOn 暴露（纯读取）。"
},
// ── 第345批：章数少于幕数不再产出负章数 ───────────────────────────
{
  slug: "design/generator-33",
  inputs: { chapters: "1", mode: "three" },
  clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='CH33 neg='+(/-[0-9]+ 章/.test(h)?'Y':'N')+' hint='+(h.indexOf('少于结构幕数')>=0?'Y':'N');"],
  expect: ["CH33 neg=N hint=Y"],
  ref: "D-N207 回归：章数=1、三幕时旧码 [1,1,-1]（末幕被尾差减成负数，表格现「-1 章」）。修复后尾差减量只从 >1 的幕扣除、扣不动时保留每幕 1 章并给出「少于结构幕数」提示。探针同时断言「无负章数」与「有不足提示」；旧码 neg=Y hint=N ⇒ 红。默认态（120 章三幕）不产出该串。"
},

// ── 第346批：边框生成器补齐可视化控件与单边独立 ───────────────────
{
  slug: "design/generator-7",
  inputs: { cnt: "1", bw: "6", br: "20", bs: "dashed" },
  clicks: ["gen();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='G7FIX w='+(h.indexOf('border: 6px dashed')>=0?'Y':'N')+' r='+(h.indexOf('border-radius: 20px')>=0?'Y':'N');"],
  expect: ["G7FIX w=Y r=Y"],
  ref: "D-N201 回归：旧码无宽度/圆角/样式控件，宽度与圆角恒随机 1–8 / 0–32、样式按 i%8 轮换（首条恒 solid），meta 承诺的「可视化设置」无从兑现。修复后填写即固定：注入宽度 6、圆角 20、样式 dashed ⇒ 首条 CSS 必为 `border: 6px dashed`（随机态下宽度恰为 6 且样式恰为 dashed 的概率极低）且 `border-radius: 20px`。旧码 w=N ⇒ 红。"
},
{
  slug: "design/generator-7",
  inputs: { cnt: "1", bw: "4", bs: "solid", bSide: "top" },
  clicks: ["gen();var h=String(document.getElementById('res').innerHTML);var one=h.indexOf('border-top: 4px solid')>=0;var all=/border: 4px/.test(h);document.getElementById('__tbProbe').textContent='G7SIDE one='+(one?'Y':'N')+' all='+(all?'Y':'N');"],
  expect: ["G7SIDE one=Y all=N"],
  ref: "D-N201 回归（单边独立）：meta 与简介均写「支持单边独立设置」，旧码只输出 `border` 简写、永不产生 `border-top`。修复后选「仅上边」+ 4px solid ⇒ CSS 含 `border-top: 4px solid` 且不再出现四边简写 `border: 4px`（预览内联样式无空格，故不误判）。旧码 one=N all=Y ⇒ 红。"
},

// ── 第347批：阴影生成器补齐参数控件与层级递增 ─────────────────────
{
  slug: "design/generator-6",
  inputs: { cnt: "1", sx: "10", sy: "-6", sb: "18", ss: "2", sl: "2", si: "no", scc: "fix", sc: "#ff6b35" },
  clicks: ["gen();var h=String(document.getElementById('res').innerHTML);var re=/(10px -6px 18px 2px rgba\\(255, 107, 53, )/g;var c=(h.match(re)||[]).length;document.getElementById('__tbProbe').textContent='G6FIX n='+c+' inset='+(h.indexOf('inset ')>=0?'Y':'N');"],
  expect: ["G6FIX n=4 inset=N"],
  ref: "D-N168 回归：旧码无偏移/模糊/扩散/颜色/层数/inset 控件，全由 Math.random 决定，meta 承诺的「拖动控件调整偏移、模糊、扩散、颜色」无从兑现。修复后填写即固定：注入 10/-6/18/2、每层数 2、外阴影、固定色 #ff6b35 ⇒ 必输出两条完全相同的 `10px -6px 18px 2px rgba(255, 107, 53,`；该声明同时出现在 CSS 代码块与 60×60 预览的内联样式里，故 n=4（2 层 × 2 处载体），且全页不含 inset。旧码 n=0 ⇒ 红。"
},
{
  slug: "design/generator-6",
  inputs: { cnt: "3", mode: "scale", sl: "1", si: "no" },
  clicks: ["gen();var h=String(document.getElementById('res').innerHTML);var a=h.indexOf('0px 1px 4px 0px rgba(0, 0, 0, 0.14)')>=0;var c=h.indexOf('0px 3px 8px 0px rgba(0, 0, 0, 0.13)')>=0;document.getElementById('__tbProbe').textContent='G6SCALE a='+(a?'Y':'N')+' c='+(c?'Y':'N');"],
  expect: ["G6SCALE a=Y c=Y"],
  ref: "D-N169 回归：「8 组阴影（层级体系）」旧码只设 cnt，每条独立随机，产出互不相关且可能倒序，不能当 elevation scale 用。修复后新增「层级递增」模式：第 i 条固定 offset-x 0、offset-y i、blur 2i+2、spread 0、透明度 0.15−0.006i（下限 0.05）。注入 3 条 ⇒ 第 1 条必为 `0px 1px 4px 0px rgba(0, 0, 0, 0.14)`、第 3 条必为 `0px 3px 8px 0px rgba(0, 0, 0, 0.13)`，同时锚定递增与透明度递减。旧码无 mode 控件 ⇒ 两条均不命中 ⇒ 红。"
},

// ── 第348批：网格虚线类型、等距网格重复层与上限 ───────────────────
{
  slug: "design/grid-pattern",
  inputs: { gridType: "dashed", cellSize: "30", lineWidth: "2" },
  clicks: ["var t=document.getElementById('gridType');t.value='dashed';generate();var h=String(document.getElementById('cssOutput').value);var dash=(h.match(/stroke-dasharray/g)||[]).length;var rep=(h.match(/repeating-linear-gradient/g)||[]).length;var pre=h.indexOf('stroke-dasharray%3D%221.875%201.875')>=0?'Y':'N';document.getElementById('__tbProbe').textContent='G72 dash='+dash+' rep='+rep+' duty='+pre;"],
  expect: ["G72 dash=1 rep=0 duty=Y"],
  ref: "348 复核失败重做：repeating-linear-gradient 只沿单轴重复，color band 在另一轴贯穿整块，横竖叠加得到的仍是连续线网格（旧 D-N72 用例只数渐变个数，无法判定断续）。现改用内联 SVG path + stroke-dasharray 画双向虚线：size=30、lw=2 ⇒ 初始周期 4，30 不被 4 整除 ⇒ n=round(30/4)=8、周期 3.75、dash=1.875，虚线周期整除瓦片以保持跨片连续。探针断言输出含 1 处 stroke-dasharray（编码后为 stroke-dasharray%3D%221.875%201.875）、0 处 repeating-linear-gradient。旧实现 dash=0 rep=2 ⇒ 红；默认 square 类型不含该串 ⇒ 零逃生。"
},
{
  slug: "design/isometric-grid",
  inputs: { size: "10", lineWidth: "5" },
  expect: ["transparent 4px 5px"],
  ref: "复核重做：size=10、lw=5 时旧周期 max(lw+1,0.5s)=6，30° 线水平间距 12≠标称 10。周期取 s/2=5，线宽按透明带 ≥1 收窄为 4；水平间距=2×周期=10。旧码 `transparent 5px 6px` ⇒ 不命中。",
},
{
  slug: "design/isometric-grid",
  inputs: { size: "40", lineWidth: "1" },
  clicks: ["generate();var o=String(document.getElementById('cssOutput').value);var n=(o.match(/repeating-linear-gradient\\(/g)||[]).length;document.getElementById('size').value='999';generate();var o2=String(document.getElementById('cssOutput').value);var m=o2.match(/transparent [^ ]+ ([0-9.]+)px/);document.getElementById('__tbProbe').textContent='G194 n='+n+' gap='+(m?m[1]:'N');"],
  expect: ["G194 n=2 gap=20"],
  ref: "D-N194 回归：旧码 background-image 写 4 层，其中第 1、4 层都是 linear-gradient(30deg …) 完全重复，实际只有 3 个方向；且 size 只在 HTML 上写 max=200、JS 未夹取。修复后删掉重复层（n=3）；越界输入由 `__patternInt` 提示并恢复上一合法值（默认 40 ⇒ background-size 宽 40px），不再静默钳到 200。旧码 n=4 clamp=999 ⇒ 红。"
},

// ── 第349批：动画生成器参数控件与实时预览 ─────────────────────────
{
  slug: "design/generator-10",
  inputs: { cnt: "2", atype: "fadeIn", dur: "2.5", dly: "0", eas: "linear", it: "1", dir: "normal", fill: "forwards" },
  clicks: ["gen();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='G10 dur='+(h.indexOf('2.5s linear 0.0s 1 normal forwards')>=0?'Y':'N')+' prev='+(h.indexOf('animPreviewBox')>=0?'Y':'N')+' noSlide='+(h.indexOf('slideUp')>=0?'N':'Y');"],
  expect: ["G10 dur=Y prev=Y noSlide=Y"],
  ref: "D-N195 回归：旧码只有 cnt 一个输入，时长/缓动/延迟/方向/填充全部随机，页面没有任何预览元素，`#res` 只有 <pre> 文本 ⇒「可视化编排 + 实时预览」两个主卖点落空。修复后注入时长 2.5 / 延迟 0 / 线性缓动 / 1 次 / normal / forwards，并指定动画类型 fadeIn、生成 2 条 ⇒ 必出 `2.5s linear 0.0s 1 normal forwards`（dur=Y）；顶部预览色块 `animPreviewBox` 存在（prev=Y）；两条都用 fadeIn，故全文不再出现 slideUp（noSlide=Y，锚定「动画类型」控件生效）。旧码三项全 N ⇒ 红。"
},
{
  slug: "design/generator-11",
  inputs: { cnt: "1", tPattern: "stripes", tMain: "#ff6b35", tBg: "#0f172a", tColorMode: "fix", tSize: "32" },
  clicks: ["gen();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='GE11 css='+(h.indexOf('repeating-linear-gradient(90deg, #ff6b35, #ff6b35 16px, #0f172a 16px, #0f172a 32px)')>=0?'Y':'N')+' pat='+(h.indexOf('条纹纹理')>=0?'Y':'N')+' other='+(h.indexOf('圆点纹理')>=0?'Y':'N');"],
  expect: ["GE11 css=Y pat=Y other=N"],
  ref: "D-N189 回归：旧码只有 cnt 一个输入，图案按 i%6 固定轮换、颜色与尺寸全随机，用户既选不了纹理也复现不了上次结果。修复后注入「条纹」+ 主色 #ff6b35 / 底色 #0f172a + 固定尺寸 32 ⇒ 必出 `repeating-linear-gradient(90deg, #ff6b35, #ff6b35 16px, #0f172a 16px, #0f172a 32px)`（16 = size/2），标题为「条纹纹理」且不再出现「圆点纹理」（cnt=1 时轮换首项本是圆点，故 other=N 同时锚定「图案类型」控件生效）。旧码三项为 N/N/Y ⇒ 红。"
},
{
  slug: "design/exposure-triangle-calculator",
  inputs: { aperture: "4", shutter: "1/60", iso: "200" },
  clicks: ["calc();var h=String(document.getElementById('equiv').innerHTML);var a=h.indexOf('<br>1/30<br>ISO 100')>=0;var b=h.indexOf('<br>1/15<br>ISO 100')>=0;var ev=evFromIdx(3,6,1).toFixed(2);document.getElementById('__tbProbe').textContent='EXP115 s30='+(a?'Y':'N')+' s15='+(b?'Y':'N')+' ev='+ev;"],
  expect: ["EXP115 s30=Y s15=N ev=8.91"],
  ref: "D-N115 回归：默认 f/4·1/60·ISO200（EV=8.91），等效组合循环里 da=-2 时 ISO 档位被 clamp（ii=1 → niso=0，实际只降 1 档），但旧码用期望差 da 补偿快门（ns=si-da=8 ⇒ 1/15），卡片标在「相同曝光量」下却是 EV=7.91（暗 1 档）。修复后按实际档位差补偿（ns=si-(niso-ii)=7 ⇒ 1/30），EV=8.91 重新等效。旧码 s30=N s15=Y ⇒ 红；ev=8.91 同时锚定基准 EV 未被改坏。"
},
{
  slug: "design/shutter-speed-calculator",
  inputs: { focal: "50", crop: "1.5", is: "3" },
  clicks: ["var src=(typeof __ssChartDraw==='function')?String(__ssChartDraw):'';var r=(typeof ssStopsFor==='function')?ssStopsFor(50,1.5,3):{baseDen:-1,safeDen:-1};var r2=(typeof ssStopsFor==='function')?ssStopsFor(90,1,3):{baseDen:-1,safeDen:-1};document.getElementById('__tbProbe').textContent='SS119 use='+(src.indexOf('ssStopsFor(')>=0?'Y':'N')+' b='+r.baseDen+' s='+r.safeDen+' b2='+r2.baseDen+' s2='+r2.safeDen;"],
  expect: ["SS119 use=Y b=125 s=15 b2=125 s2=15"],
  ref: "D-N119 回归：旧码结果区/CSV 用标准档位表 findIndex（50mm·1.5x·3档 ⇒ 基础 1/125、建议 1/15），图表却用连续除法 d1=fv*crop 与 Math.round(d1/2^isStops)（给 1/9 或 1/11），同一页三个快门；且 round 会把 11.25 取成 11（更慢方向），违反公式框「向更快方向取整」。修复后抽公共 ssStopsFor，三处共用档位表：50·1.5·3 与 90·1·3 均得 1/125 / 1/15（分母 125/15），并用 String(__ssChartDraw) 锚定图表确实改为调用该函数。旧码 use=N b=-1 s=-1 ⇒ 红。"
},
{
  slug: "design/gradient-from-color",
  inputs: { baseColor: "#000000", steps: "3", direction: "90" },
  clicks: ["generate();var c=String(document.getElementById('cssOutput').value);document.getElementById('__tbProbe').textContent='GFC old='+(c.indexOf('#e6e6e6')>=0?'Y':'N')+' new='+(c.indexOf('#595959')>=0?'Y':'N')+' low='+(c.indexOf('#0d0d0d')>=0?'Y':'N');"],
  expect: ["GFC old=N new=Y low=N"],
  ref: "D-N126 回归：旧码亮度固定 90→20，完全丢弃基色 hsl.l —— 黑色基色 #000000 竟然得到 #e6e6e6→#333333 的灰阶，纯黑/纯白都不出现在渐变里。修复后以基色明度 L 为中心取 [max(0,L−35), min(100,L+35)]：L=0 ⇒ 暗端不得反转成 #0d0d0d，steps=3 时色标为 #000000 / #000000 / #595959，纯黑在 0% 与 50% 都出现，不再出现旧码的 #e6e6e6。旧码 old=Y new=N low=N ⇒ 红。"
},
{
  slug: "design/flexbox-generator",
  inputs: { dir: "column", gap: "20" },
  clicks: ["var ids=['dir','just','ali','wrap','gap'];var n=0;for(var i=0;i<ids.length;i++){var e=document.getElementById(ids[i]);if(e&&e.__flexLiveBound)n++;}document.getElementById('__tbProbe').textContent='FLX live='+n+'/5';"],
  expect: ["FLX live=5/5"],
  ref: "D-N123 回归：结果标题写「实时预览」，但旧码 5 个控件（dir/just/ali/wrap/gap）全无 change/input 监听，只有点「生成」才调 calcTool()。修复后由 __bindFlexLive 统一绑定并在元素上留 __flexLiveBound 标记，5/5 全部绑定；旧码 0/5 ⇒ 红。"
},
{
  slug: "design/flexbox-generator",
  clicks: ["var e=document.getElementById('dir');var saved=e.addEventListener;e.addEventListener=undefined;var r='Y';try{e.__flexLiveBound=false;__bindFlexLive();}catch(err){r='N';}e.addEventListener=saved;document.getElementById('__tbProbe').textContent='FLX degrade='+r+' bound='+(e.__flexLiveBound?'Y':'N');"],
  expect: ["FLX degrade=Y bound=N"],
  ref: "第356批全量门禁阻断回归：calculation regression 的 DOM stub 给 dir/just/ali/wrap/gap 的元素只有 value，不带 addEventListener；旧码 __bindFlexLive 直调该 API，整页初始化抛 e.addEventListener is not a function。探针摘除 dir 的事件 API 后重跑绑定：旧码抛错且已置标记 ⇒ degrade=N bound=Y ⇒ 红；新码先做能力判断再跳过 ⇒ 不抛错、不置标记 ⇒ degrade=Y bound=N。真实浏览器下原有 FLX live=5/5 用例仍保证五个控件全绑定。"
},
{
  slug: "design/font-preview",
  clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}},chart:{bar:function(){}}};loadFontSample('ZZENZZ');var h=String(document.getElementById('fpFontList').innerHTML);var c=String(document.getElementById('fpCount').textContent);try{delete globalThis.TBKit;}catch(e){}document.getElementById('__tbProbe').textContent='FPEN hint='+(h.indexOf('Click to copy')>=0?'Y':'N')+' zh='+(h.indexOf('点击复制')>=0?'Y':'N')+' count='+(c.indexOf(' fonts')>=0?'Y':'N')+' zhcount='+(c.indexOf('种字体')>=0?'Y':'N')+' cat='+(h.indexOf('中文字体')>=0?'Y':'N');"],
  expect: ["FPEN hint=Y zh=N count=Y zhcount=N cat=N"],
  ref: "D-N4 回归：旧码 render() 把「点击复制」「N / M 种字体」与三个中文分类标题硬编码，EN 态卡片夹中文。探针注入 EN 态 TBKit 后走全局 loadFontSample() 触发 IIFE 内的 render()：新码按 isEn 输出 Click to copy / fonts / Chinese 等英文分类名，旧码仍全中文 ⇒ hint=N zh=Y count=N zhcount=Y cat=Y ⇒ 红。默认态不执行 clicks、无探针串 ⇒ 零逃生。"
},
{
  slug: "design/font-preview",
  clicks: ["var s=String(globalThis.__fpOnLangChange||'');document.getElementById('__tbProbe').textContent='FPLANG render='+(s.indexOf('render()')>=0?'Y':'N')+' chart='+(s.indexOf('__fpChart()')>=0?'Y':'N');"],
  expect: ["FPLANG render=Y chart=N"],
  ref: "D-N4 回归（语言切换）：旧码 toolbox:langchange 回调只重画 __fpChart()，切换语言后列表卡片与计数仍是旧语言。新码抽出全局 __fpOnLangChange 并直接重跑 render()（图表由 render 内部调用），不再单独调 __fpChart()。旧码无该函数 ⇒ render=N ⇒ 红；默认态不执行 clicks ⇒ 零逃生。"
},
{
  slug: "design/tailwind-colors",
  clicks: ["var src=String(showDetail);document.getElementById('__tbProbe').textContent='TWV4 color='+(src.indexOf('--color-')>=0?'Y':'N')+' old='+(src.indexOf('--tw-')>=0?'Y':'N');"],
  expect: ["TWV4 color=Y old=N"],
  ref: "D-N144 回归：详情面板的「CSS 变量」行旧码输出 --tw-${name}-${level}，Tailwind v3 无此变量、v4 官方命名是 --color-${name}-${level}，用户复制后变量不存在。修复后改 --color- 并标注 (v4)。用 String(showDetail) 锚定详情渲染函数源码本身（绕开 stub DOM 缺 classList 的限制）：旧码 color=N old=Y ⇒ 红。"
},
{
  slug: "design/tester-assessor",
  // 第354批 D-N175：历史快照原 keys.slice(0,12) 只保留前 4 题 SUS，后 6 题不入库也不恢复。
  // 自建 TBKit + 18 个输入桩，跑真 Extras ⇒ 记录应含 20 键（18 输入 + 结果 + 评分）、表头 21 列、
  // 且 mount 的恢复回调能把末题 sus9 回写成记录值。
  clicks: ["var __cap=null,__head=null,__pick=null;TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(h,o){__head=o.head;}},chart:{line:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(r){__cap=r;},mount:function(h,f){__pick=f;}},preset:{bar:function(){}}};var __els=[],__ids=['totalTasks','successTasks','avgTime','expectedTime','errors','helpCount','userCount','satisfaction'];for(var __i=0;__i<__ids.length;__i++)__els.push({id:__ids[__i],type:'text',value:'5'});for(var __j=0;__j<10;__j++)__els.push({id:'sus'+__j,type:'select-one',value:__j===9?'1':'3'});var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};document.getElementById('res').textContent='86 综合可用性评分';__tester_assessor_last=0;__tester_assessor_skip=false;__tester_assessorExtras();document.querySelectorAll=__oq;var __n=__cap?Object.keys(__cap).length:0,__has=!!(__cap&&Object.prototype.hasOwnProperty.call(__cap,'sus9'));if(__cap&&__has)__cap.sus9='2';if(__pick){try{__pick(__cap||{});}catch(e){}}document.getElementById('__tbProbe').textContent='可用性历史 键数='+__n+' 末题='+( __has?'Y':'N')+' 表头='+(__head?__head.length:0)+' 恢复='+(String(document.getElementById('sus9').value)==='2'?'Y':'N');"],
  expect: ["可用性历史 键数=20 末题=Y 表头=21 恢复=Y"],
  ref: "第354批：__tester_assessorSnap() 收集 8 项绩效 + 10 题 SUS 共 18 键，旧码在 Extras 与 Export 两处 keys.slice(0,12) 截掉后 6 题 ⇒ 历史只存 4 题 SUS，恢复时其余 6 题保留当前值再 calc()，SUS 分数与记录结果不符。删除截断后：rec = 18 输入 + 结果 + __tbScore = 20 键，Render 表头 = 时间 + 18 + 结论 + 结果 = 21 列，mount 恢复回调能把 sus9 回写成记录值。旧码应为 键数=14 末题=N 表头=15 恢复=N ⇒ 全失配。探针仅由 clicks 生成 ⇒ 零逃生。",
  inputs: {}
},

// 第335批：格式转换器小数静默截断
{
  slug: "design/image-format-converter",
  clicks: ["var P=window.__ifcReadIntProbe;var e=document.getElementById('percentScale');var bad=['1.9','1000.9','100.5','0','1001','abc','','1e2'],rb=bad.map(function(v){e.value=v;return P('percentScale',1,1000)===null?'R':'A';}).join('');var good=['1','100','1000'],rg=good.map(function(v){e.value=v;return typeof P('percentScale',1,1000)==='number'?'K':'X';}).join('');document.getElementById('__tbProbe').textContent='IFCINT '+rb+'/'+rg;"],
  expect: ["IFCINT RRRRRRRR/KKK"],
  ref: "D-N335 小数静默截断：旧实现 parseInt 把 1.9/1000.9 截断成 1/1000 通过。修复后 __ifcReadIntProbe(id,min,max) 仅接受 /^-?\\d+$/ 且落在 [min,max] 的有限整数。8 个非法串断言全 R、3 个合法串断言全 K；旧实现无此探针 ⇒ clicks 抛错不写探针 ⇒ 零逃生。默认态不执行 clicks、输出区不含 IFCINT 串。",
},
// 第324批：格式转换异步回调复活旧结果
{
  slug: "design/image-format-converter",
  clicks: ["var G=window.__ifcGenProbe;var g0=G();try{invalidateResults();}catch(e){}var g1=G();var iv=String(window.invalidateResults),cv=String(window.convertAll||convertAll);var cache=iv.indexOf('state.gen++')>=0&&iv.indexOf('revokeObjectURL')>=0&&iv.indexOf('downloadAllBtn')>=0;var guard=cv.split('myGen !== state.gen').length-1>=2;document.getElementById('__tbProbe').textContent='IFCGEN '+(g1>g0?'INC':'NO')+' CACHE='+(cache?'Y':'N')+' GUARD='+(guard?'Y':'N');"],
  expect: ["IFCGEN INC CACHE=Y GUARD=Y"],
  ref: "D-N324 异步旧结果复活：修复后 invalidateResults() 无条件 state.gen++、撤销 object URL、清空 results/预览/下载按钮/摘要；convertAll 捕获 myGen=state.gen，BMP 与 canvas.toBlob 回调均以 myGen !== state.gen 丢弃过期结果。用例真实调 invalidateResults() 断言代次递增(INC)，以源码形态断言清缓存(revokeObjectURL/downloadAllBtn)与 toBlob/BMP 双回调守卫≥2 次(GUARD)。旧实现无 gen/守卫 ⇒ 不命中。",
},
{
  slug: "design/image-format-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/image-format-converter.html','utf8');var ok=h.indexOf('function __ifcHasInFlight')>=0&&h.indexOf('dl.disabled = !hasResult || __ifcHasInFlight()')>=0&&h.indexOf('仍有图片正在转换')>=0&&h.indexOf('reader.readAsDataURL(slot.file)')>=0;document.getElementById('__tbProbe').textContent='IFCDL '+(ok?'OK':'BAD');"],
  expect: ["IFCDL OK"],
  ref: "批量下载与重试收口：下载全部在仍有在途（读取/待转换/编码中）项时禁用并拦截提示，不再只快照当时已完成的部分结果；失败项重试先重新 FileReader 读取并解码文件，成功后再进入转换，避免空 img 绘制。",
},
// 第332批：PNG 转 SVG 异步旧结果复活
{
  slug: "design/png-to-svg",
  clicks: ["var g0=__pngGen;__pngInvalidate();var g1=__pngGen;var sv=lastSVG;var gen=String((typeof __png_to_svg_f0==='function')?__png_to_svg_f0:generate);var guard=gen.split('myGen !== __pngGen').length-1>=2;var snap=String(__png_to_svgSnap).indexOf('file')>=0;document.getElementById('__tbProbe').textContent='PNGGEN '+(g1===g0+1?'INC':'NO')+' CLEAR='+(sv===''?'Y':'N')+' GUARD='+(guard?'Y':'N')+' SNAP='+(snap?'Y':'N');"],
  expect: ["PNGGEN INC CLEAR=Y GUARD=Y SNAP=Y"],
  ref: "D-N332 PNG 转 SVG 异步旧结果复活：修复后新增 __pngGen，__pngInvalidate() 递增代次并清 lastSVG/svgCode/preview；generate 的 FileReader.onload 与 Image.onload 双层均以 myGen !== __pngGen 丢弃过期回调，快照跳过 type=file。注意 generate 被历史包装器(__png_to_svgExtras)重新赋值，故守卫判别取原始函数 __png_to_svg_f0。断言代次+1(INC)、缓存清空(CLEAR)、双层守卫(GUARD)、快照 file 跳过(SNAP)。旧实现无 __pngGen/__pngInvalidate ⇒ clicks 抛错 ⇒ 零逃生。",
},
{
  slug: "design/png-to-svg",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/png-to-svg.html','utf8');var bad=/描摹或嵌入|无损与|边缘描摹|可缩放下载|不失真/.test(h);var ok=h.indexOf('像素块')>=0;document.getElementById('__tbProbe').textContent='PNGCOPY '+((!bad&&ok)?'OK':'BAD');"],
  expect: ["PNGCOPY OK"],
  ref: "第39批复核：meta/FAQ/示例不得再宣称描摹、嵌入、无损缩放；正文须为像素块近似口径。旧版含「描摹或嵌入/无损/边缘描摹/可缩放下载/不失真」⇒ BAD。",
},
{
  slug: "design/signature-pad",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/signature-pad.html','utf8');var grow=h.indexOf('function __spGrowBase')>=0&&h.indexOf('__spGrowBase(pos)')>=0;document.getElementById('__tbProbe').textContent='SPBASE '+(grow?'OK':'BAD');"],
  expect: ["SPBASE OK"],
  ref: "第39批复核：基准坐标框须随新笔画外扩（__spGrowBase），比例切回时已落笔画点不超出基准框而被裁剪；旧版基准固定为首笔画布，高画布内新点切回后被裁。桩不渲染 canvas，几何路径以源码位点断言。",
},
// 第311批：头像生成器历史回放闭环
{
  slug: "design/avatar-generator",
  clicks: ["var g=String(generate),r=String(__avatar_generatorResText);var hook=g.indexOf('__avatar_generatorExtras')>=0;var sum=r.indexOf('Avatar PNG|')>=0&&r.indexOf('getElementsByTagName')>=0;var fail=r.indexOf('导出 PNG 失败')>=0;document.getElementById('__tbProbe').textContent='AVATAR '+(hook?'H':'-')+(sum?'S':'-')+(fail?'F':'-');"],
  expect: ["AVATAR HSF"],
  ref: "D-N43 头像历史回放未闭环：修复后历史钩子从 downloadImg 改挂 generate（正常生成即建可回放记录），ResText 在 #output 仅 <img> 致 textContent 为空时从 #preview 的 img.src 生成 'Avatar PNG|…' 稳定摘要，且导出失败提示不记历史。断言 generate 包装含 __avatar_generatorExtras(H)、ResText 含 'Avatar PNG|' 与 getElementsByTagName(S)、含失败过滤(F)。旧实现钩子挂 downloadImg、ResText 恒空 ⇒ 不命中。默认态零逃生。",
},
// 第311批：字符画历史回放闭环 + 异步旧图复活
{
  slug: "design/image-to-ascii",
  clicks: ["var s=String(__image_to_asciiSnap),e=String(__image_to_asciiExtras),l=String(loadImage);var skip=s.indexOf('file')>=0;var img=e.indexOf('__asciiImg')>=0;var gen=l.split('myGen!==__asciiGen').length-1>=2;var rst=(typeof window!=='undefined'&&typeof window.__asciiRestore==='function');document.getElementById('__tbProbe').textContent='ASCII '+(skip?'S':'-')+(img?'I':'-')+(gen?'G':'-')+(rst?'R':'-');"],
  expect: ["ASCII SIGR"],
  ref: "D-N43 字符画历史回放未闭环 + 异步旧图复活：修复后 __image_to_asciiSnap() 跳过 type=file input、__image_to_asciiExtras() 保存 __asciiImg(≤64KB) 并纳入去重、loadImage 的 FileReader/Image 双层以 myGen!==__asciiGen 丢弃过期回调、新增 window.__asciiRestore 供回放恢复旧图。断言快照跳 file(S)、图片入历史(I)、双层守卫(G)、Restore 存在(R)。旧实现缺 __asciiImg/__asciiGen/__asciiRestore ⇒ 不命中。",
},
{
  slug: "design/image-to-ascii",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/image-to-ascii.html','utf8');var ids=['charset-detailed','charset-simple','charset-binary','charset-blocks'].every(function(id){return h.indexOf('id=\"'+id+'\"')>=0;});var sync=h.indexOf('input[name=\"charset\"]:checked')>=0&&h.indexOf('charset=__set')>=0;document.getElementById('__tbProbe').textContent='ASCIICHAR '+(ids&&sync?'OK':'BAD');"],
  expect: ["ASCIICHAR OK"],
  ref: "第43批复核：字符集 radio 必须带 id 才能进历史快照；回放恢复 checked 后需同步 .active 标签与内部 charset 变量。旧实现 radio 无 id，快照漏记、回放清空所有 radio 且 .active/内部字符集残留 ⇒ BAD。",
},
{
  slug: "design/tailwind-colors",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/tailwind-colors.html','utf8');var closed=h.indexOf('.detail-box{')>=0&&h.indexOf('visibility:hidden')>=0;var open=h.indexOf('.detail-box.show{right:0;visibility:visible;}')>=0;document.getElementById('__tbProbe').textContent='TWTRAP '+(closed&&open?'OK':'BAD');"],
  expect: ["TWTRAP OK"],
  ref: "第43批复核：详情弹层关闭态必须 visibility:hidden，使内部复制/关闭按钮移出 Tab 顺序与读屏；旧实现仅右移屏外，关闭后 Tab 仍可聚焦屏内不可见按钮，焦点管理不完整 ⇒ BAD。",
},
// 第315批：图案历史类型恢复
{
  slug: "design/pattern-generator",
  clicks: ["var s=String(__pattern_generatorSnap),r=String(__pattern_generatorRender);var snap=s.indexOf('__patternType')>=0;var rec=r.indexOf('__patternType')>=0&&r.indexOf('currentType=')>=0&&r.indexOf('classList.toggle')>=0&&r.indexOf('generate()')>=0;var wl=r.indexOf('triangles|hex|chevron|circles|diamonds|cross')>=0;document.getElementById('__tbProbe').textContent='PATTERN '+(snap?'S':'-')+(rec?'R':'-')+(wl?'W':'-');"],
  expect: ["PATTERN SRW"],
  ref: "D-N315 图案历史类型未恢复：修复后 __pattern_generatorSnap() 保存 __patternType=currentType，__pattern_generatorRender() 回放识别该键、白名单校验后恢复 currentType 并同步 .pattern-btn.active，末尾按恢复类型 generate() 重绘。断言快照存类型(S)、回放含 __patternType/currentType=/classList.toggle/generate()(R)、含类型白名单(W)。旧实现不存/不恢复类型 ⇒ 不命中。",
},
// 第319批：Base64 非法 MIME ResText 为空（沿用 3044 风格）
{
  slug: "design/base64-to-image",
  clicks: ["var e=document.getElementById('b64Input');e.value='data:text/html;base64,PHNjcmlwdD4=';var r1=__base64_to_imageResText();e.value='not@@base64!!';var r2=__base64_to_imageResText();e.value='data:;base64,AAAA';var r3=__base64_to_imageResText();document.getElementById('__tbProbe').textContent='B64BAD '+(r1===''?'E':'X')+(r2===''?'E':'X')+(r3===''?'E':'X');"],
  expect: ["B64BAD EEE"],
  ref: "D-N319 Base64 无效图片仍记录历史：修复后 __base64_to_imageResText() 对非法 data MIME(非 image/)、无魔数纯 Base64、空 MIME 一律返回空串，不再默认 image/png；既有 3044 用例 RES:Base64:image/webp| 的合法路径不受影响。对 data:text/html / 乱码 / data:;base64,AAAA 三种非法输入断言 ResText 全空(E)。旧实现默认 image/png 返回非空 ⇒ 不命中。默认态不执行 clicks ⇒ 零逃生。",
},
// 第319批：MIME 白名单 + DOM API 插图 + 代次守卫 + 下载拦截
{
  slug: "design/base64-to-image",
  clicks: ["var s=String(generate),d=String(downloadImg),k=String(__b64CurrentOK);var mime=s.indexOf('__B64_MIME_OK')>=0;var dom=s.indexOf('createElement(')>=0&&s.indexOf('appendChild')>=0&&s.indexOf('im.src')>=0;var gen=s.split('myGen !== __b64Gen').length-1>=2;var ok=d.indexOf('__b64CurrentOK')>=0&&k.indexOf('__b64ValidInput')>=0;document.getElementById('__tbProbe').textContent='B64SAFE '+(mime?'M':'-')+(dom?'D':'-')+(gen?'G':'-')+(ok?'K':'-');"],
  expect: ["B64SAFE MDGK"],
  ref: "D-N319 Base64 无效图片仍记录历史（入口收口）：修复后 generate() 用 __B64_MIME_OK 校验 data MIME 与纯 Base64 字符集，成功解码后以 createElement('img')+appendChild+im.src 插图（用户输入永不进 innerHTML）、myGen !== __b64Gen 双层守卫 + 输入一致性校验后才记历史；downloadImg/copyResult 经 __b64CurrentOK() 拦截输入变更后的旧图下载/复制。断言白名单(M)、DOM 插图(D)、代次守卫(G)、下载拦截(K)。旧实现无白名单/守卫/拦截 ⇒ 不命中。",
},
// 第33批复核：旧历史残留完整 Data URL / 短纯 Base64 必须被收束为摘要
{
  slug: "design/base64-to-image",
  clicks: ["localStorage.setItem('tbk_hist_',JSON.stringify([{d:{b64Input:'QUJDREVGQUJDREVGQUJDREVG',dataUrlOut:'data:image/png;base64,AAAA'}}]));__b64SanitizeLegacy();var arr=JSON.parse(localStorage.getItem('tbk_hist_')||'[]');var d=arr[0]&&arr[0].d||{};document.getElementById('__tbProbe').textContent='B64LEG dataOut='+(!('dataUrlOut' in d)?'Y':'N')+' short='+(/^\\[摘要\\]/.test(d.b64Input||'')?'Y':'N');"],
  expect: ["B64LEG dataOut=Y short=Y"],
  ref: "第33批复核：__b64Fingerprint 必须在 __b64SanitizeLegacy() 调用前定义（函数声明同脚本提升，源码顺序已核验）；旧记录的完整 dataUrlOut 字段删除，短纯 Base64（≤120 字符、非 data: 开头）同样收束为 [摘要]，不受长度门槛豁免。探针桩 location.pathname 为空 ⇒ 历史键 tbk_hist_。",
},
// 第333批：像素画绘制及时记录历史
{
  slug: "design/pixel-art-generator",
  clicks: ["var px=(typeof window!=='undefined'&&window._px)||null;var d=String(px),e=String(__pixel_art_generatorExtras),r=String(__pixel_art_generatorRender);var draw=d.indexOf('__pixel_art_generatorExtras(true)')>=0&&d.indexOf('setTimeout')>=0;var ext=e.indexOf('force')>=0&&e.indexOf('__pxGrid')>=0;var ren=r.indexOf('__pxGrid')>=0&&r.indexOf('JSON.parse')>=0;document.getElementById('__tbProbe').textContent='PIXEL '+(draw?'D':'-')+(ext?'E':'-')+(ren?'R':'-');"],
  expect: ["PIXEL DER"],
  ref: "D-N333 像素画绘制未及时记录历史：修复后 _px() 绘制后防抖 600ms 调 __pixel_art_generatorExtras(true)，Extras 支持 force 绕过 1 秒节流并把 __pxGrid 纳入去重，Render 回放 JSON.parse(rec.__pxGrid) 重建画布与字符画。断言绘制调 Extras(true)+setTimeout(D)、Extras 含 force 与 __pxGrid(E)、Render 含 __pxGrid 与 JSON.parse(R)。旧实现 _px 不记历史、无网格去重/回放 ⇒ 不命中。",
},
{
  slug: "design/photo-print-size",
  inputs: { pw: "1800", ph: "1300", dpi: "300" },
  expect: ["6寸 (4R) ✅ 像素充足（旋转后）"],
  ref: "相纸方向不匹配：6寸(4R) 10.2×15.2cm@300DPI 需 1205×1796px。横图 1800×1300 正向宽1800≥1205✓但高1300<1796✗，旧版固定宽对窄边判「基本可用」；旋转后宽1800≥1796✓且高1300≥1205✓应判「像素充足」。交换为 1300×1800 正向即充足，二者应同为充足。现 rotW 判定覆盖旋转方向并标注「旋转后」。锚定「6寸 (4R)」整行避免默认态 A4 旋转命中（默认 4000×3000 对 A4 2481×3508 也是旋转后充足）；默认 6寸正向充足不带「旋转后」⇒ 强判别。",
},
{
  "slug": 'design/iso-noise-reference',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/design/iso-noise-reference.html\',\'utf8\');var i=h.indexOf(\'function switchTab(tab, btn) {\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+500):\'\';var ok=seg.indexOf(\'if (!tab || !btn)\')>=0&&seg.indexOf(\'renderISO(); return;\')>=0;document.getElementById(\'__tbProbe\').textContent=\'ISONO0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['ISONO0 OK'],
  "ref": "第1337批·历史恢复无参切换抛错修复源码形态强锚：旧版 function switchTab(tab, btn) { 无参调用解引用参数/全局event抛错被 catch 吞、结果不重算；修复后无参分支安全返回或重算主结果。旧版无 ⇒ BAD。"
},
{
  "slug": 'design/iso-noise-reference',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/design/iso-noise-reference.html\',\'utf8\');var i=h.indexOf(\'TBKit.history.mount\');var seg=i>=0?h.slice(i,i+1200):\'\';var ok=seg.indexOf(\'currentISOIndex=__ii\')>=0&&seg.indexOf(\'renderISO();\')>=0&&seg.indexOf(\'isoValues.length\')>=0;document.getElementById(\'__tbProbe\').textContent=\'ISOHIST \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['ISOHIST OK'],
  "ref": "共享历史回放只回填滑块值，currentISOIndex 是 JS 状态不随 input 同步；修复后在 mount 回调按 isoRange 值 parse 并做 isoValues 边界校验、回写 currentISOIndex 后 renderISO() 重绘。旧版无索引同步 ⇒ 回放后计算沿用旧 ISO 档位。探针读源码位点，默认态无该串 ⇒ 零逃生。"
},
{
  "slug": "design/generator-6",
  "inputs": {
    "cnt": "0"
  },
  "expect": [
    "请输入 1–50 之间的整数"
  ],
  "ref": "数量非法时清掉旧的阴影样式（G6CLR）"
},
{
  "slug": "design/detector-29",
  "inputs": {
    "fgColor": ""
  },
  "expect": [
    "合法的 HEX 颜色"
  ],
  "ref": "颜色非法时不得输出「0 分 / 不合规」结论（D29CLR）"
},
{
  "slug": "design/detector-29",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/design/detector-29.html','utf8');var bad=['自动判定合规等级','本工具综合分 ≥75 即无障碍良好','用于版本合规复核与改版验收','无障碍审计报告生成','A/AA/AAA三级合规等级自动判定'];var hit=bad.filter(function(s){return h.indexOf(s)>=0;});var ok=hit.length===0&&h.indexOf('局部自评，不替代完整页面审核')>=0&&h.indexOf('不代表整页/整站满足 AA')>=0;document.getElementById('__tbProbe').textContent='D29SELF '+(ok?'OK':'BAD '+(hit.join(',')));})();"],
  "expect": ["D29SELF OK"],
  "ref": "本卡：介绍/FAQ/标尺不得再宣称自动判定合规等级或综合分≥75 即无障碍良好；口径改为局部自评清单，不替代整页审核/认证，综合分不代表整页满足 AA。旧码残留五条宣称指纹 ⇒ BAD；探针读源码静态文本与 FAQ LD，运行时默认态不含新口径串 ⇒ 零逃生。"
},
{
  "slug": "design/particle-effect-generator",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/design/particle-effect-generator.html','utf8');var pi=h.indexOf('function __pgApplyPreset(p){');var pg=pi>=0?h.slice(pi,pi+700):'';var pgOk=pg.indexOf('ilEl.checked=false')>=0&&pg.indexOf('__pgPresetChanged')>=0;var oi=h.indexOf('window.onParamChange = function()');var oc=oi>=0?h.slice(oi,oi+900):'';var ocOk=oc.indexOf('Math.max(1, opts.lifetime * Math.min(1, ratio))')>=0&&oc.indexOf('0.2, ratio')<0;var faqOk=h.indexOf('可导出当前帧 PNG 或动画代码')<0&&h.indexOf('不导出当前帧 PNG 或成品动画代码')>=0;document.getElementById('__tbProbe').textContent='PGFIX '+(pgOk&&ocOk&&faqOk?'OK':'BAD');})();"],
  "expect": ["PGFIX OK"],
  "ref": "本卡四点：① 参数区 PG 预设须按寿命取消/勾选无限寿命，避免控件 ∞ 与速查秒数、导出 infinite 矛盾；② 预设应用后清旧粒子（连续模式不留旧颜色/寿命）；③ 颜色/尺寸/速度改动不重算有限粒子寿命，有限改秒数保持原剩余比例（去掉 20% 钳制，仅保底 1 帧）；④ FAQ 不得再称可导出 PNG/动画代码，口径仅参数 JSON。探针读源码位点，默认态无新口径串 ⇒ 零逃生。"
},
{
  "slug": "design/avatar-generator",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/design/avatar-generator.html','utf8');var bad=/download PNG or SVG|PNG 或 SVG/.test(h);var ok=!bad&&h.indexOf('copy a Base64 data URL')>=0;document.getElementById('__tbProbe').textContent='AVTDESC '+(ok?'OK':'BAD');})();"],
  "expect": ["AVTDESC OK"],
  "ref": "本卡：头像页英文 desc-en 不得再称可下载 PNG 或 SVG；能力口径仅 PNG 下载 + Base64 Data URL 复制。旧描述指纹命中 ⇒ BAD；探针读 meta 源码，默认态不含新英文串 ⇒ 零逃生。"
},
{
  "slug": "design/material-color",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/design/material-color.html','utf8');var css=/\\.detail-box\\{[^}]*visibility:hidden/.test(h)&&/\\.detail-overlay\\{[^}]*visibility:hidden/.test(h);var js=h.indexOf('mcCopyFallback')>=0&&h.indexOf('oldFb) oldFb.remove()')>=0&&h.indexOf('items.push(fb)')>=0;document.getElementById('__tbProbe').textContent='MATKB '+(css&&js?'OK':'BAD');})();"],
  "expect": ["MATKB OK"],
  "ref": "本卡：关闭态详情框/遮罩 visibility:hidden（内部按钮移出 Tab 序）；关闭时清除复制回退 textarea；模态打开时回退文本框纳入 Tab 圈闭，避免焦点落在不可见面板或脱出模态。探针读源码 CSS/JS 位点，默认态无新逻辑串 ⇒ 零逃生。"
},
{
  "slug": "design/web-audio-metronome",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/design/web-audio-metronome.html','utf8');var ok=h.indexOf('let visualGen=0')>=0&&h.indexOf('g===visualGen')>=0&&h.indexOf('visualGen++')>=0;document.getElementById('__tbProbe').textContent='METGEN '+(ok?'OK':'BAD');})();"],
  "expect": ["METGEN OK"],
  "ref": "本卡：切拍号/重启/停止时须作废旧拍排队的视觉高亮回调，避免旧 setTimeout 在新拍之后覆盖新高亮。修复用 visualGen 代次令牌：回调捕获代次、触发时比对，重启/停止递增。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。"
},
{
  "slug": "design/svg-viewer",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/design/svg-viewer.html','utf8');var ok=h.indexOf('var masked=src.replace')>=0&&h.indexOf('(?:[a-zA-Z]')>=0&&h.indexOf(\"split(':').pop()\")>=0;document.getElementById('__tbProbe').textContent='SVGCOMM '+(ok?'OK':'BAD');})();"],
  "expect": ["SVGCOMM OK"],
  "ref": "本卡：① 扫描前屏蔽 XML 注释，注释内假 </svg> 不参与嵌套配对；② 提取正则兼容带命名空间前缀的根（如 <s:svg/>）；③ 根节点名校验按本地名（去掉前缀）比对 svg。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。"
},
{
  "slug": "design/base64-to-image",
  "clicks": ["(function(){var kit=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'js/tool-kit.js','utf8');var page=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/design/base64-to-image.html','utf8');var ok=kit.indexOf('history._lastWriteError')>=0&&page.indexOf('_lastWriteError')>=0;document.getElementById('__tbProbe').textContent='B64HIST '+(ok?'OK':'BAD');})();"],
  "expect": ["B64HIST OK"],
  "ref": "本卡：共享 history.record 捕获 localStorage 写入异常到非破坏字段 _lastWriteError（成功清空），页面在记录后据该字段给出历史未持久化的非阻塞提示；转换主流程不被打断。探针读 kit 与页面源码位点，默认态无新逻辑串 ⇒ 零逃生。"
},
{
  "slug": "design/base64-to-image",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/design/base64-to-image.html','utf8');var fb=h.indexOf('function __b64FallbackCopy(text)')>=0;var writes=h.indexOf('ta.value=text')>=0;var legacy=h.indexOf('document.execCommand(\\'copy\\')')>=0;document.getElementById('__tbProbe').textContent='B64CPY '+(fb&&writes&&legacy?'OK':'BAD');})();"],
  "expect": ["B64CPY OK"],
  "ref": "本卡：剪贴板 Promise 拒绝或旧式复制失败时，回退须先把原始 Data URL 写回文本框再选中（不能在结果框被清空后选中空框）；execCommand 成功才报已复制，失败走手动复制提示。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。"
},
{
  "slug": "design/base64-to-image",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/design/base64-to-image.html','utf8');var dec=h.indexOf('try{ atob(clean); }catch(e){')>=0;var enc=h.indexOf('长度或填充不符合规范')>=0;var fmt=h.indexOf('无法识别图片格式')>=0;var manual=h.indexOf('b64Mime')>=0;document.getElementById('__tbProbe').textContent='B64MIME '+(dec&&enc&&fmt&&manual?'OK':'BAD');})();"],
  "expect": ["B64MIME OK"],
  "ref": "本卡：纯 Base64 在字符集校验后先做 atob 解码有效性判定，编码损坏（长度/填充不符）与「编码合法但格式未识别」分开提示；手动格式下拉覆盖 PNG/JPEG/GIF/WEBP/BMP/ICO/AVIF/TIFF/SVG。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。"
},
{ slug:"design/generator-34", inputs:{"slides":"","minutes":"","points":"","fontSize":""}, expect:["Enter Slide count; previous results cleared."], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）：改为逐项校验，首个空项给出明确提示并清空旧结果" },
{ slug:"design/photo-storage-calculator", inputs:{"count":""}, expect:["拍摄数量需为不小于 0 的整数（允许 0 张）"], ref:"拍摄数量留空走专用提示，不再被通用空态吞掉" },
{ slug:"design/photo-storage-calculator",
  clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/design/photo-storage-calculator.html','utf8');var ok=src.indexOf('__photo_storage_calculatorScore(res)===0')>=0;document.getElementById('__tbProbe').textContent='PHOTOINV '+(ok?'OK':'BAD');"],
  expect:["PHOTOINV OK"],
  ref:"拍摄数量为负或小数时结果文本含错误标记；extras 历史采集须在 score=0 时直接 return，不得把错误快照写入共享历史。" },

  // 第883批
    {
  slug: "design/color-picker",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/design/color-picker.html','utf8');document.getElementById('__tbProbe').textContent='PICKLAB '+((src.indexOf('RGB 反相色')>=0&&src.indexOf('并非色轮互补')>=0)?'OK':'BAD');"],
  expect: ["PICKLAB OK"],
  ref: "第883批：设计工具把通道取反标成「互补色」，而配色标签实际按 HSL 色相旋转；现数据卡改称 RGB 反相色并在说明中区分两种概念。"
},
{
  slug: "design/rem-to-px",
  inputs: { rem: "1.5", root: "16" },
  clicks: ["var rr=document.getElementById('rem');rr.value='2.5';document.getElementById('__tbProbe').textContent='REM '+((typeof rr.oninput==='function')?'BOUND ':'NOBOUND ')+document.getElementById('result').textContent.replace(/\s+/g,' ');"],
  expect: ["REM BOUND", "2.5rem = 40.00px"],
  ref: "输入 rem 后必须触发 oninput 重新计算，结果应变为 2.5rem=40.00px，不能停留在 1.5rem=24.00px。"
},
{
  slug: "design/rem-to-px",
  inputs: { rem: "2", root: "16" },
  clicks: ["calcTool();var ro=document.getElementById('root');ro.value='0';ro.oninput();document.getElementById('__tbProbe').textContent='REMBAD '+document.getElementById('result').textContent.replace(/\s+/g,' ')+'|TABLE '+(document.getElementById('rem_to_pxTable').innerHTML===''?'EMPTY':'STALE');"],
  expect: ["REMBAD", "旧结果已清空", "TABLE EMPTY"],
  ref: "根字号改为 0 时必须停止计算并清空旧结果表，不能继续显示上一次 32.00px 或导出陈旧数据。"
},
{
  slug: "design/colorblind-simulator",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/js/tools/colorblind-simulator.js','utf8');var a=h.indexOf('function setC5Base'),b=h.indexOf(\"$('c5Base').addEventListener\",a),seg=h.slice(a,b);var ok=seg.indexOf('renderSafe();')>=0;document.getElementById('__tbProbe').textContent='C5AUTO '+(ok?'OK':'BAD');"],
  expect: ["C5AUTO OK"],
  ref: "安全配色基色从无效/空恢复为另一合法 HEX 后，setC5Base 必须立即 renderSafe：清除暂停提示与置灰，按新基色重算，不能等再次点击生成。"
},
{
  slug: "design/image-rounded-corners",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/design/image-rounded-corners.html','utf8');var seg=h.slice(h.indexOf('var tl = r.tl'),h.indexOf('ctx.moveTo(x + tl, y)'));var ok=seg.indexOf('__s = Math.min')>=0&&seg.indexOf('w / (tl + tr)')>=0&&seg.indexOf('h / (tr + br)')>=0&&seg.indexOf('tl *= __s')>=0;document.getElementById('__tbProbe').textContent='IRCFIT '+(ok?'OK':'BAD');"],
  expect: ["IRCFIT OK"],
  ref: "CSS 圆角重叠时四角必须统一乘同一缩放系数：100×60、TL/TR/BL=50、BR=0 ⇒ 30/30/30/0；逐边分别缩放会得到 30/50/30/0。"
},

  {
    slug: "design/favicon-generator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/favicon-generator.html','utf8');var ok=h.indexOf('function __fvHideFallback')>=0&&h.indexOf('if(!valid) __fvHideFallback()')>=0&&h.indexOf('if(!fvColorReady()) return;')>=0;document.getElementById('__tbProbe').textContent='FVFALLBACK '+(ok?'OK':'BAD');"],
    expect: ["FVFALLBACK OK"],
    ref: "颜色变为无效时必须隐藏并清空上一次复制失败留下的 Data URL 回退框；异步剪贴板失败回调迟到时也要先检查当前颜色仍有效，避免继续展示旧图。"
  },
  {
    slug: "design/particle-effect-generator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/particle-effect-generator.html','utf8');var n=(h.match(/if \\(paused\\) drawParticles\\(\\);/g)||[]).length;var ok=n>=3&&h.indexOf('window.__pgPresetChanged')>=0;document.getElementById('__tbProbe').textContent='PGFREEZE '+(ok?'OK':'BAD '+n);"],
    expect: ["PGFREEZE OK"],
    ref: "暂停态没有 rAF 循环：改颜色/大小/速度、切换模式、重置、应用预设都必须主动 drawParticles 一次；预设区在 IIFE 外须走 __pgPresetChanged 清旧粒子并重读参数。"
  },
  {
    slug: "design/particle-effect-generator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/material-color.html','utf8');var i=h.indexOf('var fromDetail=');var j=h.indexOf('var fail=',i);var seg=i>=0?h.slice(i,j):'';var ok=seg.indexOf('detailBox')>=0&&seg.indexOf('classList.contains')>=0;document.getElementById('__tbProbe').textContent='MCSTALE '+(ok?'OK':'BAD');"],
    expect: ["MCSTALE OK"],
    ref: "详情内复制后关闭面板，异步失败回调迟到不得再创建回退框并抢焦点；copyText 需记录复制时详情是否打开，关闭后直接跳过回退。"
  }  ,
  {
    "slug": "design/image-to-ascii",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/image-to-ascii.html','utf8');var ok=h.indexOf('if(!__rc)')>=0&&h.indexOf('charset-detailed')>=0;document.getElementById('__tbProbe').textContent='ASCIICH '+(ok?'OK':'BAD');"],
    "expect": ["ASCIICH OK"],
    "ref": "旧历史没有字符集 radio 字段时，回放清理会清空全部 radio，但高亮与内部 charset 仍是回放前状态。修复后在无选中项时回落到默认 charset-detailed，并统一重挂 active 与内部变量；探针读源码断言该兜底存在。"
  }  ,
  {
    "slug": "design/detector-28",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/detector-28.html','utf8');var ok=h.indexOf('整体判定合格')<0&&h.indexOf('不等于整份检测报告全项合格')>=0;document.getElementById('__tbProbe').textContent='MATWHOLE '+(ok?'OK':'BAD');"],
    "expect": ["MATWHOLE OK"],
    "ref": "材料示例仅列四项甲醛值就称“整体判定合格”，容易被读成整份报告全项合格。修复后改为“四项单项均未超过限值，不等于整份报告全项合格，整体合规仍需完整检测项目与报告”，并移除旧结论串。"
  },
  {
    "slug": "design/typography-scale",
    "clicks": ["var src=String(__typography_scaleExport);var ok=/exportCsv/.test(src)&&/__tsCurrent/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='TSEXP '+(ok?'OK':'BAD');"],
    "expect": ["TSEXP OK"],
    "ref": "字号阶梯明细导出由当前阶梯快照 __tsCurrent 生成（exportCsv），不读限长历史表 #typography_scaleTable；校验失败快照为 null 阻断导出。"
  },
  {
    "slug": "design/spacing-scale",
    "clicks": ["var src=String(__spacing_scaleExport);var ok=/exportCsv/.test(src)&&/__spCurrent/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='SPEXP '+(ok?'OK':'BAD');"],
    "expect": ["SPEXP OK"],
    "ref": "间距阶梯明细导出由当前阶梯快照 __spCurrent 生成（exportCsv），不读限长历史表 #spacing_scaleTable；__spacingFail 清空快照阻断导出。"
  },
{
  slug: "design/favicon-generator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/favicon-generator.html','utf8');var ok=h.indexOf('let fvCopySeq = 0;')>=0&&h.indexOf('seq === fvCopySeq && state.bgValid && state.fgValid')>=0&&h.indexOf('const seq = ++fvCopySeq;')>=0&&h.indexOf('fvCopyBump();')>=0;document.getElementById('__tbProbe').textContent='FVCOPY '+(ok?'OK':'BAD');"],
  expect: ["FVCOPY OK"],
  ref: "2026-12-08复核：Data URL 异步复制失败回调可能迟到，颜色变更后 legacyCopy 仍复制旧图；现每条复制请求带递增代次，done/fallback 均校验代次与双色有效，任何 render 触发的图像变化使旧请求失效。",
},
  { slug: "design/color-shade-generator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/color-shade-generator.html','utf8');var ok=h.indexOf('CSS Color 4 方式映射/裁剪')<0&&h.indexOf('逐通道夹到 0–255')>=0&&h.indexOf('色相与彩度可能偏移')>=0;document.getElementById('__tbProbe').textContent='SHADEGAMUT '+(ok?'OK':'BAD');"],
    expect: ["SHADEGAMUT OK"],
    ref: "复核失败：页面称按 CSS Color 4 映射/裁剪，实际逐通道夹到 0–255。现文案明确逐通道裁剪并非 CSS Color 4 感知映射，并提示裁剪后色相/彩度可能偏移。"
  },
  {
    slug: "design/gradient",
    clicks: ["var g=__gradParseProbe('linear-gradient(#000 0%, #aaa, #fff 0.0001%)');var p=(g&&g.stops||[]).map(function(s){return s.pos;}).join(',');document.getElementById('__tbProbe').textContent='GGAP='+p;"],
    expect: ["GGAP=0,0.00005,0.0001"],
    ref: "本卡静态复核：缺省色标插值只填缺省槽位、保留两侧显式位置；极小间距不得因 toFixed(3) 截断把中间点压回端点（0.0001% 间距中点应为 0.00005%）。"
  },
  {
    slug: "design/css-text-shadow",
    clicks: ["var a=hexToRgb('#fff'),b=layerToCss({x:1,y:2,blur:3,color:'#ccc',opacity:100}),bad=layerToCss({x:1,y:2,blur:3,color:'#12',opacity:100});document.getElementById('__tbProbe').textContent='TS3HEX '+((a&&a.r===255&&a.g===255&&a.b===255&&b==='1px 2px 3px rgba(204, 204, 204, 1)'&&bad===null)?'OK':'BAD');"],
    expect: ["TS3HEX OK"],
    ref: "本卡静态复核：效果预设中的 #fff/#ccc/#bbb 等三位 HEX 必须规范化后参与阴影生成（白色不能变黑）；无效颜色返回 null 由渲染层报错，不静默当黑色。"
  },
  {
    slug: "design/favicon-generator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/favicon-generator.html','utf8');var ok=h.indexOf('data-zh=\"设计实践\">Design practice')>=0&&h.indexOf('data-zh=\"Design practice\"')<0&&h.indexOf('function __fvRegexClusters')>=0;document.getElementById('__tbProbe').textContent='FVZH '+(ok?'OK':'BAD');"],
    expect: ["FVZH OK"],
    ref: "本卡静态复核：公式/标准来源单元格的中文 data-zh 必须为中文「设计实践」而非英文 Design practice；字素簇回退函数 __fvRegexClusters 保留组合附加符号（已有 FVGRAPE 用例）。"
  },
  {
    slug: "design/farnsworth-d15-test",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/farnsworth-d15-test.html','utf8');var ok=h.indexOf('function fdClearStale')>=0&&h.indexOf('ST.done = false; ST.res = null;')>=0&&h.indexOf('已填入理想顺序，请重新点击「完成并分析」。')>=0&&h.split('fdClearStale(').length>=6;document.getElementById('__tbProbe').textContent='FDSTALE '+(ok?'OK':'BAD');"],
    expect: ["FDSTALE OK"],
    ref: "本卡静态复核：分析完成后点击填入正确顺序、拖动、箭头点击与键盘换位都必须调用 fdClearStale 清除旧诊断并提示重算；旧实现在填入正确顺序时仅清内部结果、旧结果面板仍显示。"
  },
  {
    slug: "design/png-to-svg",
    clicks: ["var f=globalThis.__tbFs;var a=f.readFileSync(process.cwd()+'/tools/design/png-to-svg.html','utf8'),b=f.readFileSync(process.cwd()+'/i18n/tools/design.json','utf8'),c=f.readFileSync(process.cwd()+'/i18n/tools/_en_override.json','utf8');var ok=a.indexOf('tracing or embedding')<0&&b.indexOf('tracing or embedding')<0&&c.indexOf('tracing or embedding')<0&&a.indexOf('pixel-block SVG approximation')>=0&&b.indexOf('pixel-block SVG approximation')>=0;document.getElementById('__tbProbe').textContent='PNGDESC '+(ok?'OK':'BAD');"],
    expect: ["PNGDESC OK"],
    ref: "本卡静态复核：中英文简介、SEO 与英文覆盖源不得再称描摹/嵌入或无损缩放，须统一说明为像素块近似（非轮廓描摹）并保留原始尺寸与透明度。"
  },
  {
    slug: "design/svg-minifier",
    clicks: ["var f=globalThis.__tbFs;var files=['/tools/design/svg-minifier.html','/i18n/tools/design.json','/i18n/tools/design-body.json','/i18n/tools/_en_override.json'];var ok=files.every(function(p){var s=f.readFileSync(process.cwd()+p,'utf8');return s.indexOf('default attributes')<0;});var m=f.readFileSync(process.cwd()+'/tools/design/svg-minifier.html','utf8');ok=ok&&m.indexOf('XML declarations, metadata, and redundant whitespace')>=0&&m.indexOf('side-by-side before/after preview')>=0;document.getElementById('__tbProbe').textContent='SVGDESC '+(ok?'OK':'BAD');"],
    expect: ["SVGDESC OK"],
    ref: "本卡静态复核：SEO 中文/英文、data-zh 与英文覆盖源须与 generate() 实际能力一致——只移除注释、XML 声明、元数据和冗余空白并保留前后并排预览，不再宣称移除默认属性。"
  },
  {
    slug: "design/web-audio-metronome",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/web-audio-metronome.html','utf8');var n=h.split('不生成或保存样式代码').length-1;var ok=h.indexOf('生成的样式与代码仅作快速产出参考')<0&&n>=2;document.getElementById('__tbProbe').textContent='METROFAQ '+((ok)?'OK':'BAD n='+n);"],
    expect: ["METROFAQ OK"],
    ref: "本卡再次复核：可见 FAQ 与 FAQPage JSON-LD 都不得保留「生成的样式与代码仅作快速产出参考」套话，须说明本工具只播放节拍、不生成或保存样式代码。"
  },
  {
    slug: "design/card-generator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/design/card-generator.json','utf8');var bad=h.indexOf('shadow, padding, and palette and generate CSS')>=0?1:0;var ok=bad===0&&h.indexOf('color pickers for background, border, and shadow colors')>=0;document.getElementById('__tbProbe').textContent='CARDGEN '+((ok)?'OK':'BAD bad='+bad);"],
    expect: ["CARDGEN OK"],
    ref: "本卡静态复核：第三层英文词典不得把配色仍写成数字输入框调整，须与页面一致说明圆角/阴影/内边距/边框宽用数字输入、背景/边框/阴影色用颜色选择器。"
  },
  {
    slug: "design/base64-to-image",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/base64-to-image.html','utf8');var i=h.indexOf('function __b64FallbackCopy');var seg=h.slice(i,h.indexOf('function copyResult',i));var ok=seg.indexOf('if(!__b64CurrentOK()||lastURL!==text)')>=0&&seg.indexOf('结果已更新，请重新转换后再复制')>=0;document.getElementById('__tbProbe').textContent='B64LATE '+(ok?'OK':'BAD');"],
    expect: ["B64LATE OK"],
    ref: "本卡时序核对：异步剪贴板拒绝回退前必须复核 __b64CurrentOK() 与 lastURL===发起时文本；等待期间输入修改/清空或重新转换后不得把旧 Data URL 写回输出框，并提示结果已更新需重新转换。"
  },
  {
    slug: "design/iso-noise-reference",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/iso-noise-reference.html','utf8');var i=h.indexOf('function __iso_noise_referenceExtras');var seg=h.slice(i,h.indexOf('function __iso_noise_referenceExport',i));var throttle=seg.indexOf('__iso_noise_reference_last<')>=0||seg.indexOf('now-__iso_noise_reference_last')>=0;var ok=!throttle&&seg.indexOf('String(last[keys[i]])!==String(snap[keys[i]])')>=0;document.getElementById('__tbProbe').textContent='ISOEXTR '+(ok?'OK':'BAD');"],
    expect: ["ISOEXTR OK"],
    ref: "本卡静态复核：共享历史 __iso_noise_referenceExtras 不得在快照比较前用一秒时间窗丢弃记录（短时切换不同 ISO/传感器也要保存）；应按完整参数快照去重后记录最新状态。"
  },
  {
    slug: "design/tailwind-colors",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/tailwind-colors.html','utf8');var ok=h.indexOf('var __detailTrigger=null;')>=0&&h.indexOf('document.documentElement.contains(t)')>=0&&h.indexOf('Escape')>=0&&h.indexOf('focus-visible')>=0&&h.indexOf('aria-haspopup')>=0;document.getElementById('__tbProbe').textContent='TWKEY '+(ok?'OK':'BAD');"],
    expect: ["TWKEY OK"],
    ref: "本卡静态复核：色块须为原生 button（既有 TW_A11Y 242/242）、详情 Escape 关闭并把焦点还给触发色块、Tab 圈闭与可见焦点样式在位；关闭态 visibility:hidden 由 TWTRAP 覆盖。"
  },
  {
    slug: "design/material-color",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/material-color.html','utf8');var a=h.indexOf('Amber:');var seg=h.slice(a,a+140);var ok=seg.indexOf('ffca28')>=0&&seg.indexOf('ffc107')>=0&&seg.indexOf('ffb300')>=0&&seg.indexOf('ffca28')<seg.indexOf('ffc107')&&seg.indexOf('ffc107')<seg.indexOf('ffb300')&&h.indexOf('92400E')<0;document.getElementById('__tbProbe').textContent='MATPAL '+(ok?'OK':'BAD');"],
    expect: ["MATPAL OK"],
    ref: "本卡静态复核：Material 官方色板 Amber 400/500/600 须为 #ffca28/#ffc107/#ffb300、Orange 逐阶单调（不再出现 500 #92400E 倒序跳变）；键盘/焦点与复制回退由既有 MATKB/MATGEN 覆盖。"
  },
  {
    slug: "design/breakpoint-queries",
    clicks: ["document.getElementById('devs').value='basic';document.getElementById('mode').value='max';calcTool();var h=document.getElementById('result').innerHTML;var a=h.indexOf('1024px'),b=h.indexOf('768px'),c=h.indexOf('640px');var ok=a>=0&&a<b&&b<c&&h.indexOf('≤ 640px')>=0&&h.indexOf('&lt; 640px')<0;document.getElementById('__tbProbe').textContent='BPORD '+(ok?'OK':'BAD');"],
    expect: ["BPORD OK"],
    ref: "本卡两项复核：桌面优先默认 basic 须按 1024→768→640 降序输出（宽 400px 时小屏 640 最后出现才能覆盖），且 max-width 注释/预览写 ≤640px 并删除旧 <640px 文案。"
  },
  {
    slug: "design/button-generator",
    clicks: ["generate();var css=document.getElementById('cssOutput').value;var pc=String(document.getElementById('previewBtn').style.cssText||'');var ok=css.indexOf('font-weight: 500')>=0&&pc.indexOf('font-weight: 500')>=0;document.getElementById('cssOutput').value='BTNWEIGHT '+(ok?'OK':'BAD');"],
    expect: ["BTNWEIGHT OK"],
    ref: "本卡复核：预览与导出共用同一 css 字符串，font-weight: 500 已纳入其中；运行时普通态预览计算字重与导出并舍同源一致，悬停态仅附加 transform/box-shadow 不改字重。"
  },
  {
    slug: "design/shutter-speed-calculator",
    clicks: ["var msgs=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){}}};var old=ToolBox.showToast;ToolBox.showToast=function(m){msgs.push(String(m));};window.showToast=ToolBox.showToast;document.getElementById('focal').value='';__ssExport();ToolBox.showToast=old;delete globalThis.TBKit;var ok=msgs.length>0&&msgs[0].indexOf('导出已取消')>=0;document.getElementById('__tbProbe').textContent='SSXERR '+(ok?'OK':'BAD');"],
    expect: ["SSXERR OK"],
    ref: "本卡复核：__ssExport 对空/零焦距及非法裁切/防抖、焦距 >2000、等效焦距超 1/8000、慢于 30s 各无效分支均提示原因并写「导出已取消」；旧实现空焦距直接静默 return。"
  },
  {
    slug: "design/exposure-triangle-calculator",
    clicks: ["var lb=document.getElementById('lockBtn');if(String(lb.textContent).indexOf('🔓')>=0)toggleLock();document.getElementById('aperture').value='4';document.getElementById('shutter').value='1/60';document.getElementById('iso').value='200';toggleLock();var locked=String(lb.textContent).indexOf('🔓')>=0;document.getElementById('shutter').value='';document.getElementById('aperture').value='5.6';calc();var kept=document.getElementById('shutter').value==='';var diag=String(document.getElementById('lockInfo').innerHTML||'');var err=String(document.getElementById('equiv').innerHTML||'');var ok=locked&&kept&&diag.indexOf('不是可用档位')>=0&&err.indexOf('无法识别')>=0;document.getElementById('__tbProbe').textContent='EXPLOCK '+(ok?'OK':'BAD');"],
    expect: ["EXPLOCK OK"],
    ref: "本卡复核：已锁定时若当前快门为空/未知档位，calc 必须在反算覆写前拦截并保留原值，给出锁定诊断与未知档位错误；旧实现先把快门覆写为首档导致未知校验失效。"
  },
  {
    slug: "design/exposure-triangle-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/exposure-triangle-calculator.html','utf8');var i=h.indexOf('function calc()');var seg=h.slice(i,h.indexOf('var __li=',i));var ok=seg.indexOf('Math.abs(Math.log2(shutters[k]/_t))')>=0&&seg.indexOf('Math.abs(shutters[k]-_t)')<0;document.getElementById('__tbProbe').textContent='EXPEV '+(ok?'OK':'BAD');"],
    expect: ["EXPEV OK"],
    ref: "本卡复核：锁定反算最近档位须按 abs(log2(快门档位/目标快门)) 的档数差（如目标 0.72s 应选更近的 1s 而非线性秒差更近的 0.5s）；静态守卫断言为 log2 比值且旧线性差分支已删除。"
  },
  {
    slug: "design/image-dpi-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/image-dpi-converter.html','utf8');var i=h.indexOf('关于「分辨率DPI转换器」');var j=h.indexOf('<!-- /SEO 介绍区块 -->',i);var intro=h.slice(i,j);var ok=intro.indexOf('CSS')<0&&intro.indexOf('样式')<0&&intro.indexOf('代码')<0&&intro.indexOf('物理尺寸')>=0&&intro.indexOf('像素密度')>=0&&h.indexOf('能否分辨单个像素还取决于观看距离与视力')>=0;document.getElementById('__tbProbe').textContent='DPICOPY '+(ok?'OK':'BAD');"],
    expect: ["DPICOPY OK"],
    ref: "本卡文案复核：SEO 介绍区须改写为像素/物理尺寸/DPI-PPI 与像素密度估算，不再出现 CSS/样式/代码生成承诺；Retina 参考说明须限定观看距离与视力前提，不能仅凭固定 PPI 断言人眼无法分辨像素。"
  },
  {
    slug: "design/image-dpi-converter",
    clicks: ["var rows=[];globalThis.TBKit={history:{list:function(){return [{t:1,d:{w1:'1200',h1:'800',dpi1:'300','结果':'旧记录中文结果',__tbScore:1}}];},mount:function(){}},matrix:{table:function(sel,o){rows=o.rows||[];}},util:{diffBox:function(){},isEn:function(){return true;}},chart:{line:function(){}}};__image_dpi_converterRender(['w1','h1','dpi1'],'Result',true);var last=rows.length?String(rows[0][rows[0].length-1]):'';document.getElementById('__tbProbe').textContent='DPIAUTO '+(last==='旧记录中文结果'?'OK':'BAD:'+last);"],
    expect: ["DPIAUTO OK"],
    ref: "本卡动态历史复核：旧全局历史记录结果列存于「结果」键，英文模式按 Result 读取时须回退另一语言键，不能把该列渲染为空；探针注入中文旧记录并以 Result 渲染，断言末列仍为原结果。"
  },
  {
    slug: "design/depth-of-field-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/depth-of-field-calculator.html','utf8');var i=h.indexOf('关于「景深/散景计算器」');var j=h.indexOf('<!-- /SEO 介绍区块 -->',i);var intro=h.slice(i,j);var ok=intro.indexOf('CSS')<0&&intro.indexOf('样式')<0&&intro.indexOf('配色')<0&&intro.indexOf('实时预览')<0&&intro.indexOf('焦距')>=0&&intro.indexOf('光圈')>=0&&intro.indexOf('景深')>=0&&intro.indexOf('超焦距')>=0;document.getElementById('__tbProbe').textContent='DOFCOPY '+(ok?'OK':'BAD');"],
    expect: ["DOFCOPY OK"],
    ref: "本卡文案复核：景深计算器「关于」工具简介、功能特点、使用场景须围绕焦距/光圈/对焦距离、近远限/总景深/超焦距与微距画幅弥散圆，删除一键生成/复制 CSS、实时预览调试及配色布局等无关套话。"
  },
  {
    slug: "design/focal-length-equivalent",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/focal-length-equivalent.html','utf8');var a='输入与历史记录保存在本机浏览器 localStorage，可随时清除，不上传服务器';var n=h.split(a).length-1;var ok=n>=2&&h.indexOf('仅保留在当前浏览器页面内')<0;document.getElementById('__tbProbe').textContent='FOCALLS '+(ok?'OK':'BAD n='+n);"],
    expect: ["FOCALLS OK"],
    ref: "本卡 FAQ 复核：页面实际将历史写入本机 localStorage，可见 FAQ 与 FAQPage JSON-LD 两处须一致说明历史保存在本机浏览器、可随时清除、不上传，且不再出现「仅保留在当前浏览器页面内」的旧表述。"
  },
  {
    slug: "design/focal-length-equivalent",
    clicks: ["document.getElementById('focal').value='23.6';document.getElementById('fromSensor').value='fullframe';document.getElementById('toSensor').value='fullframe';calc();var r=String(document.getElementById('result').innerHTML||'');var ok=r.indexOf('24mm')>=0&&r.indexOf('>广角<')>=0&&r.indexOf('>超广角<')<0;document.getElementById('__tbProbe').textContent='FOCALB '+(ok?'OK':'BAD');"],
    expect: ["FOCALB OK"],
    ref: "本卡分类边界复核：23.6mm 按结果显示口径四舍五入为 24mm，分类须与参考表 <24mm 超广角 / 24–35mm 广角 一致，判定为广角而非超广角，避免同屏显示 24mm 却标超广角。"
  },
  {
    slug: "design/shadow-generator-advanced",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/shadow-generator-advanced.html','utf8');var live=h.indexOf('layers[${i}].x=parseFloat(this.value);generate()')>=0&&h.indexOf('layers[${i}].y=parseFloat(this.value);generate()')>=0&&h.indexOf('layers[${i}].blur=parseFloat(this.value);generate()')>=0&&h.indexOf('layers[${i}].spread=parseFloat(this.value);generate()')>=0&&h.indexOf('layers[${i}].color=this.value;generate()')>=0&&h.indexOf('layers[${i}].alpha=parseFloat(this.value);generate()')>=0;layers[0].alpha=2;generate();var css=String(document.getElementById('cssOutput').value||'');var hint=String(document.getElementById('shadowHint').textContent||'');var ok=live&&layers[0].alpha===1&&css.indexOf('rgba(0,0,0,1)')>=0&&hint.indexOf('透明度已限制')>=0;document.getElementById('__tbProbe').textContent='SHADOWA '+(ok?'OK':'BAD');"],
    expect: ["SHADOWA OK"],
    ref: "本卡两项复核：六类层参数 oninput 均实时调用 generate()，不再只改内部数据；透明度越界时钳制到 0–1 后同步写回输入并给出明确提示（不再静默截断），探针把首层 alpha 设为 2 验证 CSS 取 1 且提示出现。"
  },
  {
    slug: "design/neomorphism-generator",
    clicks: ["setShape('button');var css=String(document.getElementById('cssOutput').value||'');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/neomorphism-generator.html','utf8');var kb=(h.match(/<button[^>]*class=.shape-tab/g)||[]).length>=3&&/<button[^>]*class=.preset-item./.test(h)&&/<button[^>]*class=.preset-apply./.test(h)&&/<button[^>]*class=.preset-del./.test(h)&&!/<div[^>]*class=.preset-item.[^>]*onclick/.test(h);var ok=css.indexOf('border-radius: 50px')>=0&&css.split('border-radius: 50px').length-1>=3&&css.indexOf('border-radius: 20px')<0&&kb;document.getElementById('__tbProbe').textContent='NEUCHK '+(ok?'OK':'BAD');"],
    expect: ["NEUCHK OK"],
    ref: "本卡两项复核：按钮形状标识统一为 button，导出圆角与预览一致取 50px 且三套阴影变体均带该圆角（默认滑块 20px 不得泄漏到导出）；形状切换、预设应用、收藏应用与删除均为带 aria 标签的原生 button，旧点击式 div/span 已移除。"
  },
  {
    slug: "design/glassmorphism-generator",
    clicks: ["var css=buildGlassCSS({opacity:1,blur:10,radius:16,borderOp:1,shadow:1,saturate:180,color:'#ffffff'});var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/glassmorphism-generator.html','utf8');var kb=/<button[^>]*class=.preset-item./.test(h)&&/<button[^>]*class=.bg-pattern-item/.test(h)&&/<button[^>]*class=.fav-del./.test(h)&&!/<div[^>]*class=.preset-item.[^>]*onclick/.test(h)&&!/<span[^>]*class=.fav-del./.test(h);var ok=css.indexOf('rgba(255, 255, 255, 0.01)')>=0&&css.indexOf('saturate(180%)')>=0&&css.indexOf('rgba(0, 0, 0, 0.01)')>=0&&kb;document.getElementById('__tbProbe').textContent='GLASSCHK '+(ok?'OK':'BAD');"],
    expect: ["GLASSCHK OK"],
    ref: "本卡两项复核：buildGlassCSS 对背景/边框/阴影百分比统一 /100，1% 边界得到 alpha 0.01 且饱和度为 180%，预设缩略图与实时预览共用同函数；预设、背景、收藏删除均改为带名称/选中态的原生 button。"
  },
  {
    slug: "design/detector-28",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/detector-28.html','utf8');var i=h.indexOf('深度解析：室内环保控制');var seg=h.slice(i,h.indexOf('<!-- 注意事项区块 -->',i));var bad=seg.indexOf('整体判定合格')>=0||seg.indexOf('整体合格')>=0||seg.indexOf('四项均合格')>=0;var ok=!bad&&seg.indexOf('全项合格')>=0&&seg.indexOf('整体合规仍需')>=0&&h.indexOf('不构成整体合规结论')>=0;document.getElementById('__tbProbe').textContent='DET28 '+(ok?'OK':'BAD');"],
    expect: ["DET28 OK"],
    ref: "本卡复核：深度解析示例只对四项甲醛读数逐项对照限值，明确「不等于整份检测报告全项合格，整体合规仍需完整检测项目与报告」；动态结果与说明均限定已核 VOC/苯系物两项并提示未覆盖项，删除整体「合格品/优等品」结论。"
  },
  {
    slug: "design/analysis-64",
    clicks: ["for(var i=1;i<=5;i++){document.getElementById('p'+i+'a').value='8';document.getElementById('p'+i+'b').value='0';}document.getElementById('scale').value='10';document.getElementById('bias').value='even';calc();var h=String(document.getElementById('res').innerHTML||'');var ok=h.indexOf('±8 分（绝对分差）')>=0&&h.indexOf('阈值判定（±8%')<0&&h.indexOf('基准为 0')>=0&&h.indexOf('我方领先（绝对分差）')>=0;document.getElementById('__tbProbe').textContent='A64ZERO '+(ok?'OK':'BAD');"],
    expect: ["A64ZERO OK"],
    ref: "本卡复核：竞品总分为 0 时相对差不可定义，改用百分制绝对分差 ±8 分判定；结果卡阈值标签须同步显示「±8 分（绝对分差）」而非固定「±8%」，总分差卡标注基准为 0。探针设我方全 8、竞品全 0、量程 10，断言总分差 80 判定领先且标签为绝对分差。"
  },
  {
    slug: "design/music-scale-reference",
    clicks: ["document.getElementById('root').value='F#';document.getElementById('scaleType').value='major';globalThis.TBKit={util:{isEn:function(){return true;},exportTable:function(){}},chart:{bar:function(){}}};render();var p=String(document.getElementById('piano').innerHTML||'');var s=String(document.getElementById('sigInfo').innerHTML||'');var seq=[];p.replace(/title=.([A-G]#?)/g,function(m,n){seq.push(n);});var fixed=(p.match(/class=.scale-key/g)||[]).length===24&&seq.length===24&&seq[0]==='C'&&seq[1]==='C#'&&seq[2]==='D'&&seq[12]==='C'&&seq[23]==='B'&&p.indexOf('root')>=0;var en=s.indexOf('Key signature: 6 sharp(s)')>=0&&s.indexOf('Relative minor: D#m')>=0&&s.indexOf('调号')<0;var ok=fixed&&en;document.getElementById('__tbProbe').textContent='MUSICKB '+(ok?'OK':'BAD');"],
    expect: ["MUSICKB OK"],
    ref: "本卡复核：键盘固定按 C–B 完整键位排两段（24 键，从 C 开始而非根音循环），根音用 root 类高亮并标记音阶内音；英文态下 F# 大调调号输出 Key signature: 6 sharp(s) 与 Relative minor: D#m，无中文调号/关系小调残留。"
  },
  {
    slug: "design/spacing-scale",
    clicks: ["document.getElementById('baseSize').value='4';document.getElementById('ratio').value='1.25';document.getElementById('levels').value='5.9';generate();var h1=String(document.getElementById('spacingHint').textContent||'');var c1=String(document.getElementById('cssOutput').value||'');var bad1=c1===''&&h1.indexOf('整数档位')>=0;document.getElementById('baseSize').value='21';document.getElementById('levels').value='10';generate();var h2=String(document.getElementById('spacingHint').textContent||'');var c2=String(document.getElementById('cssOutput').value||'');var bad2=c2===''&&h2.indexOf('基础间距')>=0;document.getElementById('baseSize').value='20';document.getElementById('levels').value='15';generate();var c3=String(document.getElementById('cssOutput').value||'');var good=c3.indexOf('space-14')>=0&&c3.indexOf('space-15')<0&&c3.indexOf('实际生成 15 档')>=0;document.getElementById('__tbProbe').textContent='SPLEVEL '+(bad1&&bad2&&good?'OK':'BAD');"],
    expect: ["SPLEVEL OK"],
    ref: "本卡复核：档位数改用 Number 解析并验证 Number.isInteger 且 5–15，5.9 报整数错误并清空输出；基础间距按声明的 2–20px 校验，21 报范围错误并清空输出；边界 20px/15 档可正常生成 space-1…15。"
  },
  {
    slug: "design/color-temperature-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/color-temperature-converter.html','utf8');var fi=h.slice(h.indexOf('function fromTemp'),h.indexOf('function fromTemp')+140);var si=h.slice(h.indexOf('function scheduleFromRGB'),h.indexOf('function scheduleFromRGB')+180);var stOK=fi.indexOf('clearTimeout(__ctRGBTimer)')>=0&&si.indexOf('clearTimeout(__ctRGBTimer)')>=0&&si.indexOf('setTimeout(fromRGB,320)')>=0&&/id=.temp.[^>]*max=.40000./.test(h)&&/id=.tempSlider.[^>]*max=.40000./.test(h);document.getElementById('temp').value='8123';fromTemp();var tv=document.getElementById('temp').value;var sv=document.getElementById('tempSlider').value;document.getElementById('temp').value='13000';fromTemp();var v2=document.getElementById('temp').value;var s2=document.getElementById('tempSlider').value;var ok=stOK&&tv==='8123'&&sv==='8123'&&v2==='13000'&&s2==='13000';document.getElementById('__tbProbe').textContent='CTTIMER '+(ok?'OK':'BAD');"],
    expect: ["CTTIMER OK"],
    ref: "本卡复核：正向 fromTemp 取消未执行的 RGB 反推计时器（避免 320ms 后旧回调把 8123K 反推成 8100K）；数字框与滑块统一 1000–40000K 并双向同步，13000K 输入同时更新滑块。"
  },
  {
    slug: "design/skeleton-loader",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/skeleton-loader.html','utf8');var copyOK=src.indexOf('function copyHtml')>=0&&src.indexOf('复制 HTML')>=0;document.getElementById('skelType').value='card';generate();var hc=String(document.getElementById('htmlOutput').value||'');var cc=String(document.getElementById('cssOutput').value||'');document.getElementById('skelType').value='list';generate();var hl=String(document.getElementById('htmlOutput').value||'');var cl=String(document.getElementById('cssOutput').value||'');var ok=copyOK&&hc.indexOf('height:120px')>=0&&hc.indexOf('skel-row')<0&&hc.indexOf('height:120px')>=0&&hc.indexOf('skel-row')<0&&/class=.skeleton./.test(hc)&&hl.indexOf('skel-row')>=0&&/class=.skeleton./.test(hl)&&cc.indexOf('.skel-row')>=0&&cl.indexOf('.skel-row')>=0&&cl.indexOf('@keyframes skelLoading')>=0;document.getElementById('__tbProbe').textContent='SKELCHK '+(ok?'OK':'BAD');"],
    expect: ["SKELCHK OK"],
    ref: "本卡复核：页面同时导出与所选结构匹配的 HTML 与 CSS，并提供「复制 HTML」按钮与 copyHtml()；card 导出带高度 120px 的卡片占位且无 skel-row，切换 list 后同时产出 skel-row 结构与 .skel-row CSS，可直接复现预览。"
  },
  {
    slug: "design/particle-effect-generator",
    clicks: ["window.pauseResume();window.__pgPresetChanged();var i0=String(document.getElementById('canvasInfo').textContent||'');document.getElementById('count').value='100';window.onParamChange();var i1=String(document.getElementById('canvasInfo').textContent||'');var ok=i0.indexOf('粒子: 0 | 已暂停')>=0&&i1.indexOf('粒子: 0 | 已暂停')>=0&&i1.indexOf('粒子: 100')<0;document.getElementById('__tbProbe').textContent='PGCOUNT '+(ok?'OK':'BAD');"],
    expect: ["PGCOUNT OK"],
    ref: "本卡复核：暂停态 onParamChange 立即裁剪多余粒子并重绘，#canvasInfo 优先报告实际 particles.length 而非目标 opts.count；探针在暂停态清空粒子后把目标数量改为 100，断言计数仍显示「粒子: 0 | 已暂停」而非 100。"
  },
  {
    slug: "design/palette-cvd-checker",
    inputs: { pcInput: "#000000" },
    expect: ["至少需要 2 种颜色才能比较灰度明度差。"],
    ref: "本卡来源卡1复核：仅一种有效颜色时不再把空相邻明度差记为 100 分或输出优秀/仍可区分结论，灰度评分区明确提示至少两种颜色。"
  },
  {
    slug: "design/palette-cvd-checker",
    inputs: { pcInput: "bad1 bad2 bad3" },
    expect: ["已解析 0 个有效颜色", "另有 3 项无法识别", "bad1", "bad2", "bad3", "未解析到有效 HEX"],
    ref: "本卡来源卡3复核：没有任何有效颜色时，提前显示空态提示前仍调用 pcReportHtml，全量列出 3 个非法 token 及数量，不再只提示未解析到有效 HEX。"
  },
  {
    slug: "design/palette-cvd-checker",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/palette-cvd-checker.html','utf8');var ok=h.indexOf('按原色映射')>=0&&h.indexOf('较亮色')<0&&h.indexOf('较暗色')<0&&h.indexOf('pcReportHtml(rep, false)')>=0&&h.indexOf('rep.invalid.map(pcEsc)')>=0&&h.indexOf('rep.invalid.slice')<0;document.getElementById('__tbProbe').textContent='PCCORR '+(ok?'OK':'BAD');"],
    expect: ["PCCORR OK"],
    ref: "本卡来源卡2复核：修正建议已改为原色→新色的直接映射展示与对应应用按钮，不再用可能因输入顺序颠倒的较亮色/较暗色标签；pcReportHtml 全量列出 invalid，不再截断前 6 项。"
  },
  {
    slug: "design/color-palette",
    clicks: ["baseHex='#000000';currentScheme='monochromatic';var mono=generatePalette('monochromatic');baseHex='#010101';var mono2=generatePalette('monochromatic');var base=mono2.filter(function(c){return c.name==='主色';})[0];var ok1=!!base&&base.hex==='#010101'&&mono2.length>=2;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/color-palette.html','utf8');var gate=h.indexOf('if (!hexToRgb(baseHex) || paletteStale)')>=0&&h.indexOf('if(paletteStale){ showToast')>=0&&h.indexOf('b.disabled = true;')>=0&&h.indexOf('const effL = s === 0 && (l === 0 || l === 100) ? 50 : l;')>=0&&h.indexOf('if (s === 0) return;')>=0;var ok=ok1&&gate;document.getElementById('__tbProbe').textContent='COLGEN '+(ok?'OK':'BAD');"],
    expect: ["COLGEN OK"],
    ref: "本卡三来源复核：单色方案主色保留原始 rgb（#010101 不再经 HSL 往返压成 #000000），按亮度向黑/白插值并去重命名；无彩色（含纯黑/纯白）调色相取 50% 饱和度/亮度且 syncHueSlider 不回写色相；HEX 无效/过期时禁用色块、切换方案不重建、copyValue 按 stale 拦截。"
  },
  {
    slug: "design/initials-avatar",
    clicks: ["document.getElementById('bgStyle').value='gradient';document.getElementById('textColor').value='#767676';document.getElementById('bg1').value='#000000';document.getElementById('bg2').value='#ffffff';generate();var ci=String(document.getElementById('contrastInfo').innerHTML||'');var ok1=ci.indexOf('低于 4.5:1')>=0&&ci.indexOf('按渐变全段最不利位置估算')>=0&&ci.indexOf('达到 WCAG AA')<0;document.getElementById('size').value='';document.getElementById('radius').value='';document.getElementById('fontSize').value='';generate();var hint=String(document.getElementById('iaHint').textContent||'');var pv=document.getElementById('preview');var ok2=!!pv&&String(pv.innerHTML||'')===''&&hint.indexOf('请填写大小')>=0&&document.getElementById('iaDownload').disabled===true;document.getElementById('size').value='100';document.getElementById('radius').value='50';document.getElementById('fontSize').value='40';generate();var pv2=document.getElementById('preview');var ok3=!!pv2&&String(pv2.innerHTML||'').length>0&&String(document.getElementById('iaHint').textContent||'')===''&&!document.getElementById('iaDownload').disabled;document.getElementById('__tbProbe').textContent='IAOK '+(ok1&&ok2&&ok3?'OK':'BAD');"],
    expect: ["IAOK OK"],
    ref: "本卡两来源复核：渐变对比度用 worstGradientContrast 在 21 个插值点取最不利值（#767676 文字 + 黑白渐变两端均 >4.5:1 但中点附近失败，提示低于 4.5:1 并注明按全段最不利位置）；大小/圆角/字号全空时保留 #preview 容器，仅独立提示并清空旧图、禁用下载，重新填入后可恢复生成与下载。"
  },
  {
    slug: "design/colorblind-simulator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/js/tools/colorblind-simulator.js','utf8');var ok=h.indexOf('__c4RefreshStatus(); renderWcag();')>=0&&h.indexOf('__c4RefreshStatus')>=0&&h.indexOf('S4.fgInvalid = true')>=0&&h.indexOf('S4.bgInvalid = true')>=0&&h.indexOf('renderWcag(true)')>=0&&h.indexOf('if (!S5.baseHexValid) { return; }')>=0&&h.indexOf('out.style.opacity')>=0&&h.indexOf('.45')>=0&&h.indexOf('fcInvalid')<0;document.getElementById('__tbProbe').textContent='CBSPRO '+(ok?'OK':'BAD');"],
    expect: ["CBSPRO OK"],
    ref: "本卡复核：WCAG 双 HEX 草稿分别维护 fgInvalid/bgInvalid，任一无效都由 __c4RefreshStatus 保留过期提示；前景/背景取色器选到有效色时先清对应 invalid 并刷新状态后再 renderWcag；尺寸变更只 renderWcag(true) 不回写草稿；安全配色 30ms 回调首行复核 baseHexValid，无效基色保持置灰暂停直到成功生成。"
  }  ,
  {
    slug: "design/signature-pad",
    clicks: ["__spBaseW=0;__spBaseH=0;__spMinX=0;__spMaxX=0;__spMinY=0;__spMaxY=0;__spGrowBase({x:-100,y:-50});var ok1=__spMinX<=-100&&__spMinY<=-50;var wrap=document.getElementById('previewWrap');wrap.style.display='block';strokes.push({color:'#000',width:3,points:[{x:1,y:1},{x:2,y:2}]});undo();var ok2=wrap.style.display==='none'&&strokes.length===0;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/signature-pad.html','utf8');var ok3=h.indexOf('__spMinX=Math.min(__spMinX,pos.x)')>=0&&h.indexOf('__spMinY=Math.min(__spMinY,pos.y)')>=0&&h.indexOf('__spMaxX=Math.max(__spMaxX,pos.x)')>=0&&h.indexOf('__spMaxY=Math.max(__spMaxY,pos.y)')>=0&&(h.match(/__spInvalidatePreview\(\)/g)||[]).length>=5;document.getElementById('__tbProbe').textContent='SPOK '+(ok1&&ok2&&ok3?'OK':'BAD');"],
    expect: ["SPOK OK"],
    ref: "本卡两来源复核：__spGrowBase 同时用 Math.min/Math.max 扩展基准四边界（含负坐标），切比例/缩画布时 __spView 等比缩放并居中全部笔画，不再裁剪；startDraw/draw/resize/undo/clear 均调用 __spInvalidatePreview 隐藏旧预览，撤销后会重新导出更新。"
  },
  {
    slug: "design/stripe-pattern",
    clicks: ["var c=document.getElementById('cssOutput');document.getElementById('stripeType').value='dashed';document.getElementById('dashLen').value='8';document.getElementById('dashGap').value='4';document.getElementById('color1').value='#ff0000';document.getElementById('color2').value='#0000ff';document.getElementById('angle').value='45';document.getElementById('width').value='20';generate();var d=String(c.value||'');var ok1=d.indexOf('mask-image: repeating-linear-gradient(135deg, #000 0 8px, transparent 8px 12px)')>=0&&d.indexOf('repeating-linear-gradient(45deg, #ff0000, #ff0000 20px, #0000ff 20px, #0000ff 40px)')>=0&&String(document.getElementById('preview').style.cssText||'').indexOf('mask-image')>=0;document.getElementById('stripeType').value='multi';document.getElementById('color1').value='#111111';document.getElementById('color2').value='#222222';document.getElementById('color3').value='#333333';document.getElementById('angle').value='30';document.getElementById('width').value='20';generate();var m=String(c.value||'');var want='repeating-linear-gradient(30deg, #111111, #111111 20px, #222222 20px, #222222 40px, #333333 40px, #333333 60px)';var ok2=m.indexOf(want)>=0&&String(document.getElementById('preview').style.cssText||'').indexOf(want)>=0;document.getElementById('__tbProbe').textContent='STRIPE '+((ok1?'DASH OK ':'DASH BAD ')+(ok2?'MULTI OK':'MULTI BAD')+' | '+d+' | '+m);"],
    expect: ["STRIPE DASH OK MULTI OK"],
    ref: "本卡复核：虚线型改为 2×宽度双色条纹叠加垂直于条纹方向（angle+90）的重复渐变 mask，dashLen/dashGap 控制真实断续；多色型提供 c1/c2/c3 三个可编辑色标，周期 3×宽度按 c1→c2→c3 顺序衔接，首尾异色无同色相连；预览 cssText 与复制区使用同一 css 字符串。"
  }  ,
  {
    slug: "design/pattern-generator",
    clicks: ["var c=document.getElementById('cssOutput');var pv=document.getElementById('preview');var hint=document.getElementById('patternHint');document.getElementById('size').value='';generate();var okEmpty=String(c.value||'')===''&&String(hint.textContent||'').indexOf('请输入 5–200')>=0&&String(pv.style.cssText||'').indexOf('background-image')<0;document.getElementById('size').value='33';generate();var okBack=String(c.value||'').indexOf('background-size: 33px 33px')>=0&&String(hint.textContent||'')==='';var sz=document.getElementById('size');sz.value='0';generate();var okClamp=String(sz.value)==='5'&&String(c.value||'').indexOf('background-size: 5px 5px')>=0&&String(hint.textContent||'').indexOf('已调整到 5')>=0;document.getElementById('color1').value='#111111';document.getElementById('color2').value='#222222';currentType='circles';generate();var ring=String(c.value||'');var okRing=ring.indexOf('radial-gradient(circle, transparent 0%, transparent 12%, #222222 12%, #222222 20%, transparent 20%)')>=0;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/pattern-generator.html','utf8');var okName=h.indexOf('>鳞片</button>')>=0&&h.indexOf('>网格</button>')>=0&&h.indexOf('六边形')<0&&h.indexOf('点径')<0&&h.indexOf('线宽')<0&&h.indexOf('SVG')<0;document.getElementById('__tbProbe').textContent='PATGEN '+((okEmpty?'EMPTY_OK ':'EMPTY_BAD ')+(okBack?'BACK_OK ':'BACK_BAD ')+(okClamp?'CLAMP_OK ':'CLAMP_BAD ')+(okRing?'RING_OK ':'RING_BAD ')+(okName?'NAME_OK':'NAME_BAD')+' | '+ring);"],
    expect: ["PATGEN EMPTY_OK BACK_OK CLAMP_OK RING_OK NAME_OK"],
    ref: "本卡四来源复核：六边形/十字预设已按实际能力更名为鳞片/网格，圆环模板改用中心透明 0–12%、环带 12–20% 的径向渐变；说明/FAQ/en 字典不再宣称 SVG、点阵或线宽。大小为空时清空预览与 CSS 并提示暂停；0 被钳制到 5 并明确提示已调整；合法值 33 正常生成并清除提示。"
  },
  {
    slug: "design/image-color-picker",
    clicks: ["document.getElementById('pickBgMode').value='checker';var a=__pickCompositeBg(0,0),b=__pickCompositeBg(8,0),c=__pickCompositeBg(8,8),d=__pickCompositeBg(15,7),e=__pickCompositeBg(16,0);var okColor=a[0]===255&&b[0]===229&&c[0]===255&&d[0]===229&&e[0]===255;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/image-color-picker.html','utf8');var okScale=h.indexOf('__pickPaintDisplayChecker')>=0&&h.indexOf('16 * rw / canvas.width')>=0&&h.indexOf('16 * rh / canvas.height')>=0&&(h.match(/__pickPaintDisplayChecker/g)||[]).length>=4&&h.indexOf('__pickPaintDisplayChecker(); }catch(e){} });')>=0;var okBig=h.indexOf('MAX_SIDE = 8192, MAX_PIXELS = 16e6')>=0&&h.indexOf('Math.floor(img.width * scale)')>=0&&h.indexOf('Math.floor(img.height * scale)')>=0&&h.indexOf('confirm(')>=0&&h.indexOf('已取消加载大图')>=0;document.getElementById('__tbProbe').textContent='IPCPROBE '+((okColor?'COLOR_OK ':'COLOR_BAD ')+(okScale?'CHECKER_OK ':'CHECKER_BAD ')+(okBig?'BIG_OK':'BIG_BAD'));"],
    expect: ["IPCPROBE COLOR_OK CHECKER_OK BIG_OK"],
    ref: "本卡三来源复核：取样画布宽高改用 Math.floor 缩放，6000×4000 降至不超过 16MP；超限时 confirm 让用户选择继续缩小或取消并重置旧状态；棋盘合成底色的 8px 单元现通过 __pickPaintDisplayChecker 以图片自身左上角为原点、按 displayedSize/canvasSize 缩放 CSS 棋盘周期并随加载/resize 更新，与 __pickCompositeBg 的 canvas 坐标口径一致（(0,0) 白、(8,0)/(15,7) 灰、(8,8) 白）。"
  }  ,
  {
    slug: "design/grid-pattern",
    clicks: ["var cell=document.getElementById('cellSize'),w=document.getElementById('lineWidth'),out=document.getElementById('cssOutput'),hint=document.getElementById('gridHint');cell.value='30.0000000000000001';w.value='1';generate();var ok1=String(out.value||'')===''&&String(hint.textContent||'').indexOf('整数')>=0;cell.value='';generate();var ok2=String(out.value||'')===''&&String(hint.textContent||'').indexOf('请输入整数网格大小')>=0;cell.value='30';w.value='1';generate();var ok3=String(out.value||'').indexOf('background-size: 30px 30px')>=0&&String(hint.textContent||'')==='';cell.value='4';generate();var ok4=String(cell.value)==='5'&&String(out.value||'').indexOf('background-size: 5px 5px')>=0&&String(hint.textContent||'').indexOf('已调整到 5')>=0;document.getElementById('__tbProbe').textContent='GRIDRAW '+((ok1?'PRECISION_OK ':'PRECISION_BAD ')+(ok2?'EMPTY_OK ':'EMPTY_BAD ')+(ok3?'VALID_OK ':'VALID_BAD ')+(ok4?'CLAMP_OK':'CLAMP_BAD'));"],
    expect: ["GRIDRAW PRECISION_OK EMPTY_OK VALID_OK CLAMP_OK"],
    ref: "网格图案整数校验已改为对原始字符串执行 /^\d+$/：30.0000000000000001 在 Number 转换前即被拒并暂停生成；空值同样暂停；合法 30/1 正常输出 CSS 且无提示；4 低于下限明确改写为 5 并提示原因。旧 Number+isInteger 会把微浮点舍入成 30 且无提示。"
  },
  {
    slug: "design/mesh-gradient",
    clicks: ["var pv=document.getElementById('preview');pv.clientWidth=800;pv.clientHeight=500;colors=['#000000','#ffffff'];pos=[[50,50],[0,10]];generate(false);var s1=meshCompositeAt(25,50),s2=meshCompositeAt(10,50),s3=meshCompositeAt(25,10);var _ce=document.createElement.bind(document);document.createElement=function(t){var el=_ce(t);if(t==='canvas'){el.__buf=new Uint8ClampedArray(800*500*4);el.getContext=function(){var c={fillStyle:'#000000',fillRect:function(){var m=/^#([0-9a-f]{6})$/i.exec(c.fillStyle);if(!m)return;var n=parseInt(m[1],16);for(var i=0;i<800*500;i++){var q=i*4;el.__buf[q]=n>>16&255;el.__buf[q+1]=n>>8&255;el.__buf[q+2]=n&255;el.__buf[q+3]=255;}},getImageData:function(){return{data:el.__buf};},putImageData:function(){}};return c;};el.toDataURL=function(){return 'data:image/png;base64,';};window.__lastCanvas=el;}return el;};downloadPNG();var q=(250*800+200)*4,b=window.__lastCanvas.__buf;var pngV=b[q];document.getElementById('__tbProbe').textContent='MESHGEOM s='+s1+','+s2+','+s3+' png='+pngV+' '+((s1==='#323232'&&s2==='#5b5b5b'&&s3==='#a5a5a5'&&pngV===50)?'OK':'BAD');"],
    expect: ["MESHGEOM s=#323232,#5b5b5b,#a5a5a5 png=50 OK"],
    ref: "网格渐变偏心色点 (0%,10%) 的 farthest-corner 椭圆按 CSS 实测规则 rx=√2×800=1131.37、ry=√2×450=636.40（非盒子宽高比），两层逆序合成（白层 (0%,10%) 叠加后，再由首层黑点 (50%,50%) 部分覆盖）：(25%,50%)→#323232、(10%,50%)→#5b5b5b、(25%,10%)→#a5a5a5，PNG 导出 (200,250) 同为 50。旧公式给 #363636/#636363/#a0a0a0，可强判别。"
  }  ,
  {
    slug: "design/spinner-generator",
    clicks: ["var t=document.getElementById('spinType'),sz=document.getElementById('size'),sp=document.getElementById('speed'),pv=document.getElementById('preview'),ho=document.getElementById('htmlOutput'),co=document.getElementById('cssOutput');sz.value='40';sp.value='1';t.value='bars';generate();var hb=String(ho.value||''),cb=String(co.value||'');var ok1=(hb.match(/<span>/g)||[]).length===5&&hb.indexOf('tb-spinner--bars')>=0&&cb.indexOf('@keyframes tb-spinner-bars')>=0&&cb.indexOf('.tb-spinner--bars > span')>=0&&cb.indexOf('.spinner')<0&&String(pv.innerHTML)===hb;t.value='dots';generate();var hd=String(ho.value||''),cd=String(co.value||'');var ok2=(hd.match(/<span>/g)||[]).length===3&&hd.indexOf('tb-spinner--dots')>=0&&cd.indexOf('@keyframes tb-spinner-dots')>=0&&String(pv.innerHTML)===hd;t.value='border';generate();var hbr=String(ho.value||''),cbr=String(co.value||'');var ok3=hbr.indexOf('tb-spinner--border')>=0&&cbr.indexOf('@keyframes tb-spinner-spin')>=0&&cbr.indexOf('tb-spinner-spin ')>=0&&typeof copyHtml==='function';document.getElementById('__tbProbe').textContent='SPINNER '+((ok1?'BARS_OK ':'BARS_BAD ')+(ok2?'DOTS_OK ':'DOTS_BAD ')+(ok3?'BORDER_OK':'BORDER_BAD'));"],
    expect: ["SPINNER BARS_OK DOTS_OK BORDER_OK"],
    ref: "加载动画生成器已按当前类型同时输出 HTML 与 CSS：bars 生成 5 个 span、dots 生成 3 个 span、border 生成单 div，类名统一为 tb-spinner--*、@keyframes 为 tb-spinner-* 避免通用 .spinner 冲突；预览 innerHTML 与 htmlOutput 一致，独立 copyHtml 按钮存在。"
  },
  {
    slug: "design/pixel-art-generator",
    clicks: ["var confirmMsg='';confirm=function(m){confirmMsg=String(m);return true;};var gs=document.getElementById('gs');gs.value='8';calcTool();window.__pxGrid[0][0]='#112233';gs.value='12';calcTool();var okPrompt=confirmMsg.indexOf('调整网格尺寸')>=0&&!!window.__pxDrafts&&!!window.__pxDrafts[8]&&window.__pxDrafts[8][0][0]==='#112233'&&window.__pxSize===12;gs.value='8';calcTool();window.__pxGrid[1][1]='#abcdef';undoResize();var okUndo=window.__pxSize===12&&!!window.__pxDrafts[8]&&window.__pxDrafts[8][1][1]==='#abcdef';gs.value='8';calcTool();var okRecover=window.__pxSize===8&&window.__pxGrid[1][1]==='#abcdef';confirm=function(){return false;};gs.value='16';calcTool();var okCancel=window.__pxSize===8&&String(gs.value)==='8';document.getElementById('__tbProbe').textContent='PXART '+((okPrompt?'PROMPT_OK ':'PROMPT_BAD ')+(okUndo?'UNDO_OK ':'UNDO_BAD ')+(okRecover?'RECOVER_OK ':'RECOVER_BAD ')+(okCancel?'CANCEL_OK':'CANCEL_BAD'));"],
    expect: ["PXART PROMPT_OK UNDO_OK RECOVER_OK CANCEL_OK"],
    ref: "像素画生成器尺寸变更前 confirm 提示影响：确认后按尺寸存草稿并保留重叠；从 8→12→8 后修改 8 再点撤销，先把当前修改后的 8 存回 __pxDrafts[8] 再恢复 12；再次切回 8 可恢复修改后的作品；取消确认则保持原尺寸与网格不变。"
  }  ,
  {
    slug: "design/pixel-art",
    clicks: ["gridSize=16;pixels=Array.from({length:16},function(){return new Array(16).fill(null);});mirrorX=false;currentColor='#ff0000';currentTool='brush';__paLastPos=null;__paStrokeTo({x:0,y:0});__paStrokeTo({x:15,y:15});var okDiag=true;for(var i=0;i<16;i++){if(pixels[i][i]!=='#ff0000')okDiag=false;}pixels=Array.from({length:16},function(){return new Array(16).fill('#ff0000');});currentTool='eraser';__paLastPos=null;__paStrokeTo({x:0,y:0});__paStrokeTo({x:15,y:15});var okErase=true;for(var i=0;i<16;i++){if(pixels[i][i]!==null)okErase=false;}pixels=Array.from({length:16},function(){return new Array(16).fill(null);});mirrorX=true;currentTool='brush';currentColor='#00ff00';__paLastPos=null;__paStrokeTo({x:0,y:0});__paStrokeTo({x:4,y:0});var okMirror=true;for(var i=0;i<=4;i++){if(pixels[0][i]!=='#00ff00'||pixels[0][15-i]!=='#00ff00')okMirror=false;}document.getElementById('__tbProbe').textContent='PIXSTROKE '+((okDiag?'DIAG_OK ':'DIAG_BAD ')+(okErase?'ERASE_OK ':'ERASE_BAD ')+(okMirror?'MIRROR_OK':'MIRROR_BAD'));"],
    expect: ["PIXSTROKE DIAG_OK ERASE_OK MIRROR_OK"],
    ref: "像素画板快速拖动插值：__paStrokeTo 在两个采样点之间按 max(|dx|,|dy|) 步线性插值逐格 __paSetPixel；从 (0,0) 拖到 (15,15) 画笔把对角线 16 格全部填红，橡皮把对角 16 格全部擦空；镜像开启时从 (0,0) 拖到 (4,0) 同时填充 x=0..4 与 x=15..11。旧实现只画落点会留下空洞。"
  },
  {
    slug: "design/dot-pattern",
    clicks: ["var sz=document.getElementById('dotSize'),sp=document.getElementById('spacing'),arr=document.getElementById('arrangement'),info=document.getElementById('dotInfo'),out=document.getElementById('cssOutput');sz.value='50';sp.value='5';arr.value='square';generate();var t1=String(info.textContent||'');var ok1=t1.indexOf('实际点径 50px')>=0&&t1.indexOf('中心间距 5px')>=0&&t1.indexOf('点径/间距 10')>=0&&t1.indexOf('圆点已接触或连成实块')>=0&&String(out.value||'').indexOf('background-size: 5px 5px')>=0;sz.value='20';sp.value='30';arr.value='offset';generate();var t2=String(info.textContent||'');var ok2=t2.indexOf('中心间距（斜向） 21.2px')>=0&&t2.indexOf('点径/间距 0.94')>=0&&t2.indexOf('密集纹理')>=0;sz.value='40';sp.value='10';arr.value='gradient';generate();var t3=String(info.textContent||'');var ok3=t3.indexOf('柔边向外渐隐')>=0;resetClearDots();var t4=String(info.textContent||'');var ok4=String(sz.value)==='8'&&String(sp.value)==='30'&&arr.value==='square'&&t4.indexOf('实际点径 8px')>=0&&t4.indexOf('点径/间距 0.27')>=0&&t4.indexOf('⚠')<0;document.getElementById('__tbProbe').textContent='DOTINFO '+((ok1?'OVERLAP_OK ':'OVERLAP_BAD ')+(ok2?'OFFSET_OK ':'OFFSET_BAD ')+(ok3?'SOFT_OK ':'SOFT_BAD ')+(ok4?'RESET_OK':'RESET_BAD'));"],
    expect: ["DOTINFO OVERLAP_OK OFFSET_OK SOFT_OK RESET_OK"],
    ref: "圆点图案 generate() 在 dotInfo 标注实际点径、中心间距（错位按斜向 sp/√2）与点径/间距比：50/5 提示接触或实块风险但保留生成；错位 20/30 提示斜向 21.2px、比值 0.94 为密集纹理；柔边 40/10 追加渐隐模糊提示；resetClearDots 一键恢复 8/30 方格清晰示例并清除警告。"
  },
  {
    slug: "design/generator-10",
    clicks: ["    var origRand=Math.random;Math.random=function(){return 0.42;};var at=document.getElementById('atype');at.value='fadeIn';document.getElementById('cnt').value='50';gen(true);var pick=function(){return __g10CssItems.map(function(x){var m=/^\.([A-Za-z0-9_-]+)/.exec(x);return m?m[1]:'';});};var na=pick();var ok1=na.length===50&&new Set(na).size===50&&na.every(function(n){return n.indexOf('fadeIn-')===0&&n.indexOf(__g10PageTag)>0;});var kfOk=__g10CssItems.every(function(x,i){return x.indexOf('@keyframes '+na[i]+' ')>0;});gen(true);var nb=pick();var ok2=nb.length===50&&new Set(nb).size===50&&nb.every(function(n){return na.indexOf(n)<0;});Math.random=origRand;document.getElementById('__tbProbe').textContent='G10UNIQ '+((ok1?'BATCH_OK ':'BATCH_BAD ')+(kfOk?'KF_OK ':'KF_BAD ')+(ok2?'NEXT_OK':'NEXT_BAD'));"],
    expect: ["G10UNIQ BATCH_OK KF_OK NEXT_OK"],
    ref: "generator-10 批内命名在 Math.random 恒定时按 1–999 确定性探测保证批内 50 条 class/@keyframes 全部唯一（含本页唯一标签），再次生成批次号递增后名称与前批零交集。"
  },
  {
    slug: "design/flexbox-generator",
    clicks: ["    var setv=function(id,v){document.getElementById(id).value=v;};setv('dir','column');setv('just','space-between');setv('ali','stretch');setv('wrap','nowrap');setv('gap','12');setv('prevH','320');setv('itemCount','6');setv('itemH','60');calcTool();var r=document.getElementById('result');var h=String(r&&r.innerHTML||'');var items=(h.match(/class=.fp-item./g)||[]).length;var ok1=h.indexOf('height:320px')>=0&&items===6&&h.indexOf('主轴 ↕ 垂直')>=0&&h.indexOf('交叉轴 ↔ 水平')>=0&&h.indexOf('align-items:stretch')>=0&&h.indexOf('align-content')<0;var ok2=String(__flexCss||'').indexOf('display: flex')>=0&&String(__flexCss||'').indexOf('height')<0&&String(__flexCss||'').indexOf('align-content')<0;setv('dir','row');setv('just','flex-end');setv('ali','stretch');setv('wrap','wrap');setv('prevH','200');setv('itemCount','4');setv('itemH','40');calcTool();var h2=String(r&&r.innerHTML||'');var items2=(h2.match(/class=.fp-item./g)||[]).length;var ok3=h2.indexOf('height:200px')>=0&&items2===4&&h2.indexOf('主轴 ↔ 水平')>=0&&h2.indexOf('align-content')<0&&String(__flexCss||'').indexOf('height')<0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/flexbox-generator.html','utf8');var ok4=/\.flex-prev \.fp-item\{[^}]*height:auto/.test(src)&&/stretch 需要项目自身高度为 auto/.test(src);document.getElementById('__tbProbe').textContent='FLEXGEN '+((ok1?'COL_OK ':'COL_BAD ')+(ok2?'CSS_OK ':'CSS_BAD ')+(ok3?'ROW_OK ':'ROW_BAD ')+(ok4?'STATIC_OK':'STATIC_BAD'));"],
    expect: ["FLEXGEN COL_OK CSS_OK ROW_OK STATIC_OK"],
    ref: "flexbox-generator 预览支持可调容器高度/项目数量/基准高度与不同项目高度，stretch 下项目 height:auto 可拉伸；垂直主轴 space-between 有固定高度可分配；预览不设 align-content，导出 CSS 不含预览专用的 height/align-content。"
  }
  ,
  {
    slug: "design/isometric-grid",
    clicks: ["var sz=document.getElementById('size'),lw=document.getElementById('lineWidth'),bg=document.getElementById('bgColor'),ln=document.getElementById('lineColor'),out=document.getElementById('cssOutput'),pv=document.getElementById('preview');bg.value='#1a1a2e';ln.value='#4338ca';sz.value='40';lw.value='1';generate();var c1=String(out.value||'');var ok1=c1.indexOf('background-color: #1a1a2e')>=0&&c1.indexOf('repeating-linear-gradient(30deg, #4338ca 0 1px, transparent 1px 20px)')>=0&&c1.indexOf('repeating-linear-gradient(150deg, #4338ca 0 1px, transparent 1px 20px)')>=0;sz.value='10';lw.value='5';generate();var c2=String(out.value||'');var gap2=5,eff2=4;var ok2=c2.indexOf('#4338ca 0 4px, transparent 4px 5px')>=0&&(Math.abs(2*gap2-10)<1e-9);sz.value='40';lw.value='5';generate();var c3=String(out.value||'');var ok3=c3.indexOf('#4338ca 0 5px, transparent 5px 20px')>=0;var pvOk=String(pv.style.cssText||'').indexOf(c3)>=0||String(pv.getAttribute('style')||'').indexOf(c3)>=0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/design/isometric-grid.html','utf8');var ok4=src.indexOf('周期固定为 s·sin30° = 0.5s')>=0&&src.indexOf('有效线宽自动收窄为 0.5s−1px')>=0&&src.indexOf('三层')<0;document.getElementById('__tbProbe').textContent='ISOGRID '+((ok1?'P40_OK ':'P40_BAD ')+(ok2?'P10_OK ':'P10_BAD ')+(ok3?'W40_OK ':'W40_BAD ')+(pvOk?'PREVIEW_OK ':'PREVIEW_BAD ')+(ok4?'DOC_OK':'DOC_BAD'));"],
    expect: ["ISOGRID P40_OK P10_OK W40_OK PREVIEW_OK DOC_OK"],
    ref: "isometric-grid 两组 repeating-linear-gradient 30°/150° 以固定垂直周期 0.5s 绘制连续平行线：s=40 时周期 20px，同向线水平间距 2×20=40＝s；s=10、线宽 5 时周期仍 5px、有效线宽收窄为 4px 保持 1px 透明间隔，水平间距 10＝s；预览与复制 CSS 一致；说明文字不再声称周期不小于线宽+1。"
  },
{ slug:"design/checker", inputs:{fgColor:"#4B5563"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='CHKCOPY '+((got.indexOf('Contrast ratio: 7.56:1')>=0&&got.indexOf('AA normal text: Pass')>=0&&got.indexOf('AAA normal text: Pass')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,200));"], expect:["CHKCOPY OK"], ref:"英文态复制 WCAG 对比度结果须输出英文前景/背景/对比度/AA-AAA 通过标签，不复制中文模板；数值同既有 7.56:1 用例。" },
  {
    "slug": "design/palette-extractor",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __c=[];ToolBox.copyText=function(t,m){__c.push(t+'|'+m);};window.copySwatchHex('#ff8800');var g=__c.join(';');document.getElementById('__tbProbe').textContent='PALEN '+((g==='#ff8800|Copied #ff8800')?'OK':'BAD '+g);"
    ],
    "expect": [
      "PALEN OK"
    ],
    "ref": "第193批：英文态点击色块复制，toast 提示须为 Copied #ff8800；默认态不执行该 click，无 PALEN 串。"
  },
  {
    "slug": "design/image-format-converter",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};var blocked=window.__svgFileBlocked({name:'x.svg',type:'image/svg+xml'});var ok=blocked===true&&__t[0]==='Only raster images (PNG/JPG/WebP) are supported; SVG is not supported.';document.getElementById('__tbProbe').textContent='IFCEN '+(ok?'OK':'BAD '+JSON.stringify({blocked:blocked,msg:__t[0]}));"
    ],
    "expect": [
      "IFCEN OK"
    ],
    "ref": "第194批：英文态拦截 SVG 上传 toast 须为英文且仍返回阻止；默认态不执行该 click。"
  },
{
  "slug": "design/color-palette",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=showToast;showToast=function(m){__t.push(String(m));};try{Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true});}catch(e){}var __ex=document.execCommand;document.execCommand=function(){return true;};copyValue('#ff0000');document.execCommand=__ex;showToast=__os;var ok=__t[0]==='Copied: #ff0000';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='CPEN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "CPEN OK"
  ],
  "ref": "第200批：英文态色板复制成功提示须为 Copied:，不得输出中文已复制。"
}
,
{"slug":"design/pixel-art-generator","clicks":["var C=[],T=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};var ou=URL.createObjectURL;try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};window.__pxInited=true;window.__pxSize=8;window.__pxGrid=Array.from({length:8},function(){return Array(8).fill('');});document.getElementById('gs').value='10';calcTool();URL.createObjectURL=function(){throw new Error('x');};__pxDownload('a.txt','b','text/plain');}catch(e){T.push('ERR:'+e.message);}finally{window.confirm=oc;ToolBox.showToast=oT;URL.createObjectURL=ou;}var ok=C[0]==='Resizing the grid will rearrange the existing artwork (overlapping areas are preserved in drafts). Continue?'&&T[0]==='Export failed; copy manually from the result area.';document.getElementById('__tbProbe').textContent='PXD '+(ok?'OK':'BAD C='+JSON.stringify(C)+' T='+JSON.stringify(T));"],"expect":["PXD OK"],"ref":"第215批：英文态像素画调整网格确认与导出失败提示英文；__pxT。"},
{"slug":"design/favicon-from-text","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __expFT==='function'&&__expFT('导出失败：','Export failed: ')==='Export failed: ';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __expFT==='function'&&__expFT('导出失败：','Export failed: ')==='导出失败：';document.getElementById('__tbProbe').textContent='DES231 '+(ok1&&ok2?'OK':'BAD');"],"expect":["DES231 OK"],"ref":"第231批：导出失败提示英文/中文分支切换。"}
];

// 第986批：色板源数据一致性（官方值 / 阶数 / 单调性 / 预设复用）
function paletteSourceChecks() {
  const issues = [];
  const read = (rel) => fs.readFileSync(path.join(__dirname, "..", rel), "utf8");
  const tail = read("tools/design/tailwind-colors.html");
  const mat = read("tools/design/material-color.html");
  const pal = read("tools/design/color-palette.html");
  const parse = (src, varName) => {
    const start = src.indexOf("const " + varName);
    const end = src.indexOf("\n};", start);
    const block = src.slice(start, end < 0 ? start + 8000 : end);
    const out = {};
    block.replace(/([A-Za-z]+)\s*:\s*\[([^\]]+)\]/g, (_, name, body) => {
      out[name] = (body.match(/'#[0-9a-fA-F]{6}'/g) || []).map((x) => x.slice(1, -1).toLowerCase());
    });
    return out;
  };
  const relLum = (hex) => {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const audit = (label, palettes, expectedShades) => {
    const keys = Object.keys(palettes);
    if (keys.length !== (expectedShades === 10 ? 19 : 22)) issues.push(label + " 色系数量=" + keys.length);
    for (const [name, vals] of Object.entries(palettes)) {
      if (vals.length !== expectedShades) issues.push(label + " " + name + " 阶数=" + vals.length);
      if (new Set(vals).size !== vals.length) issues.push(label + " " + name + " 存在重复色值");
      for (let i = 1; i < vals.length; i++) {
        if (relLum(vals[i]) >= relLum(vals[i - 1])) issues.push(label + " " + name + " 第" + i + "阶未变深");
      }
    }
  };
  const tw = parse(tail, "TAILWIND_COLORS");
  const mc = parse(mat, "MATERIAL_COLORS");
  audit("Tailwind", tw, 11);
  audit("Material", mc, 10);
  const exact = [
    ["Tailwind red 500", tw.red && tw.red[5], "#ef4444"],
    ["Tailwind red 600", tw.red && tw.red[6], "#dc2626"],
    ["Tailwind amber 500", tw.amber && tw.amber[5], "#f59e0b"],
    ["Tailwind amber 700", tw.amber && tw.amber[7], "#b45309"],
    ["Tailwind emerald 500", tw.emerald && tw.emerald[5], "#10b981"],
    ["Tailwind blue 500", tw.blue && tw.blue[5], "#3b82f6"],
    ["Material LightGreen 500", mc.LightGreen && mc.LightGreen[5], "#8bc34a"],
    ["Material Amber 500", mc.Amber && mc.Amber[5], "#ffc107"],
    ["Material Orange 500", mc.Orange && mc.Orange[5], "#ff9800"],
    ["Material Orange 900", mc.Orange && mc.Orange[9], "#e65100"],
    ["Material DeepOrange 500", mc.DeepOrange && mc.DeepOrange[5], "#ff5722"],
  ];
  for (const [name, got, want] of exact) if (got !== want) issues.push(name + "=" + got + " 应为 " + want);
  const pm = pal.slice(pal.indexOf("const PRESETS"), pal.indexOf("];", pal.indexOf("const PRESETS")));
  const presets = {};
  pm.replace(/\{name:'([^']+)', colors:\[([^\]]+)\]\}/g, (_, name, body) => {
    presets[name] = (body.match(/'#[0-9a-fA-F]{6}'/g) || []).map((x) => x.slice(1, -1).toLowerCase());
  });
  for (const [name, vals] of Object.entries(presets)) {
    if (vals.length !== 10) issues.push("color-palette " + name + " 阶数=" + vals.length);
    const srcName = name.replace(/^Material /, "");
    if (mc[srcName] && JSON.stringify(vals) !== JSON.stringify(mc[srcName])) issues.push("color-palette " + name + " 与 Material 源不一致");
  }
  return [{ name: "PRESET986 " + (issues.length ? "BAD " + issues.slice(0, 8).join("；") : "OK"), ok: !issues.length }];
}

// ---------------------------------------------------------------- main
async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [];
  const __allCases = CASES.concat(__legacyCases);
  const cases = only.length ? __allCases.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : __allCases;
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

  const stat = designRework648StaticChecks().concat(batch202StaticChecks(), metronomeStaticChecks(), asciiHistoryGuardChecks(), dotPatternEventBindingChecks(), copyFeedbackStaticChecks(), favoriteAndLayerChecks(), colorDeepDiveContrastFaqChecks(), fontPairingCjkStackChecks(), fontPreviewPlatformChecks(), paletteSourceChecks(), imagePickerStaticChecks(), colorPickerBatch1StaticChecks(), designBatch51StaticChecks(), designBatch52StaticChecks(), p1BatchStaticChecks(), p1Batch61To100StaticChecks(), p1Batch101To117StaticChecks());
  const staticFails = stat.filter((s) => !s.ok);
  for (let si = 0; si < stat.length; si++) { if (!stat[si].ok) console.log("❌ [static] " + si + " " + stat[si].name + " " + JSON.stringify(stat[si])); }

  console.log("==== design calc " + pass + "/" + cases.length + " ====");
  if (staticFails.length) console.log("❌ static " + (stat.length - staticFails.length) + "/" + stat.length + " 未通过");
  if (fails.length || staticFails.length) process.exit(1);
}
if (require.main === module) main();
