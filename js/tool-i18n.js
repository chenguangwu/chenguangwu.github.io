/*
 * tool-i18n.js — 工具页国际化运行时
 * 依赖：js/i18n.js（须在之前以 defer 加载，自动 init 并挂载语言切换器到 .nav）
 *
 * 职责：
 *  1. 翻译工具页公共框架（chrome）：面包屑首页/行业名、相关工具标题、使用说明标题、复制/下载/示例/清空按钮、等待输入占位等。
 *     通过选择器批量处理，无需逐个工具页加 data-i18n，覆盖全部 5000+ 工具页。
 *  2. 加载 per-industry 字典 i18n/tools/<industry>.json（若存在），注册到 I18n 语言包，
 *     使工具专属内容（标题/简介/输入标签/说明项）通过 data-i18n="<industry>.<slug>.*" 翻译。
 *  3. 监听 toolbox:langchange 重新应用。
 */
(function () {
  'use strict';
  if (!window.I18n) return;
  // 分类落地页（/tools/<industry>/index.html）不是工具页：其行业标题由构建期
  // 双语层 .tb-bi 控制显隐，不能交给工具页运行时改写，否则会把两层文本拼成
  // “中文+英文”并删除 .t-zh/.t-en 节点（2026-11-23 实测 209 页受影响）。
  if (/\/tools\/[^/]+\/index\.html$/.test(location.pathname)) return;
  var I18n = window.I18n;
  function isEnglish() { return I18n.get() === 'en-US'; }
  function sharedI18nUrl(name) { return '/i18n/tools/' + name; }

  function getIndustry() {
    var m = document.querySelector('meta[name="toolbox"]');
    if (!m) return null;
    var c = m.getAttribute('content') || '';
    var mm = c.match(/industry=([^,\s]+)/);
    return mm ? mm[1].trim() : null;
  }

  function getSlug() {
    var m = document.querySelector('meta[name="toolbox"]');
    if (!m) return null;
    var c = m.getAttribute('content') || '';
    var mm = c.match(/slug=([^,\s]+)/);
    if (mm) return mm[1].trim();
    // 兜底：从文件名推断
    var f = location.pathname.split('/').pop().replace(/\.html$/, '');
    return f || null;
  }

  // ---- 框架翻译（chrome）：对所有语言（含 zh-CN 做幂等还原）----
  function applyChrome() {
    var lang = I18n.get();
    var isZh = !isEnglish();

    // 面包屑：首页
    var bcLinks = document.querySelectorAll('.breadcrumb a');
    if (bcLinks.length > 0) {
      var home = bcLinks[0];
      // 【EN→ZH 还原修复 2026-10-08】旧条件 (text==='首页' || !isZh) 导致英文态写入 'Home'
      // 后切回中文时（text 已是 'Home' ≠ '首页'）永不还原。I18n.t 幂等返回当前语言文案，
      // 直接无条件写入即可双向还原。
      home.textContent = I18n.t('bc.home', '首页');
    }
    // 面包屑：行业名（保留图标，仅替换文字）
    if (bcLinks.length > 1) {
      var indLink = bcLinks[1];
      var ind = getIndustry();
      var txt = indLink.textContent;
      var m = txt.match(/^(\S+)\s+(.*)$/);
      var icon = m ? m[1] : '';
      var nameZh = m ? m[2] : txt;
      if (ind && !isZh) {
        indLink.textContent = (icon ? icon + ' ' : '') + I18n.indName({ key: ind }, ind);
      } else if (ind && isZh && icon && nameZh) {
        indLink.textContent = icon + ' ' + I18n.indName({ key: ind, name: nameZh }, ind);
      }
    }
    // 面包屑导航 aria-label 双语（2026-10-13）：静态 HTML 属性不被文本节点级翻译覆盖，
    // 英文态曾残留中文「面包屑导航」。I18n.t 幂等，中英切换无损还原。
    var bcNav = document.querySelector('.breadcrumb[aria-label]');
    if (bcNav) bcNav.setAttribute('aria-label', I18n.t('bc.nav', '面包屑导航'));

    // 相关工具标题
    var rt = document.querySelector('.related-tools-title') || document.querySelector('.related-tools h3');
    if (rt) rt.textContent = I18n.t('tool.related', '🔗 相关工具');

    // 使用说明标题
    var nt = document.querySelector('.tool-notes-title');
    if (nt) nt.textContent = I18n.t('tool.notes', '⚠️ 使用说明与注意事项');

    // 顶部返回链接（保持 ToolBox 品牌）
    var back = document.querySelector('.nav > a');
    if (back && back.getAttribute('href') && back.getAttribute('href').indexOf('index.html') > -1) {
      // 仅当为纯返回链接（无图标）时翻译文案
      if (!isZh && /ToolBox/.test(back.textContent)) back.textContent = I18n.t('nav.back', '← ToolBox');
    }

    // 顶部导航当前工具名（.nav > span 形如「/ 工具名」）：英文态下与面包屑当前项（.bc-current）
    // 同源，须一并英文化。此前仅当 per-page 字典恰好含「/ 工具名」键时才会被第三层 applyEnDict
    // 串内替换偶然覆盖，绝大多数工具页缺该键 ⇒ 英文态顶部导航残留中文工具名（全站级缺陷）。
    // 现于框架层系统性处理：剥离「/ 」前缀取工具名 → pickEn(per-page) 或 BODY_PHRASE_MAP(全局)
    // 命中即译、前缀原样回填；已英文化（无汉字）的页面跳过，绝不覆盖 applyEnDict 已产出的更优译文。
    var navName = document.querySelector('.nav > span');
    if (navName) {
      if (isZh) {
        if (NAV_ORIG.has(navName)) navName.textContent = NAV_ORIG.get(navName);
      } else {
        var nnt = navName.textContent;
        if (/[一-鿿]/.test(nnt)) {
          var nmm = nnt.match(/^\/\s*(.+)$/);
          if (nmm) {
            var nm2 = nmm[1];
            var nen = pickEn(nm2);
            if (!nen && BODY_PHRASE_MAP && BODY_PHRASE_MAP.hasOwnProperty(nm2)) nen = BODY_PHRASE_MAP[nm2];
            if (nen && nen !== nm2) {
              if (!NAV_ORIG.has(navName)) NAV_ORIG.set(navName, nnt);
              navName.textContent = '/ ' + nen;
            }
          }
        }
      }
    }

    // 常见按钮文案（按已知中文精确匹配替换，避免误伤）
    translateButtons(isZh);
    // 通用 UI 词精确短语自动英文化（label/button/option 确定性部分）
    translateGenericUI(isZh);
    // 工具正文中文短语精确映射（h1/h3/h4/li/th/td/label/button/option/textarea/span/a/div 确定性正文）
    translateBodyPhrases(isZh);
    // 相关工具卡片：英文模式用 slug->en/ed 映射替换中文 SEO 描述（消除全局组件中文残留）
    translateRelatedTools(isZh);
    // 【第三层】per-tool 全量英文字典：最后执行 ⇒ 覆盖 -body.json / 共享短语表的低质与未覆盖值
    if (isEnglish()) loadEnDict(getIndustry(), getSlug());
    applyEnDict(isZh);
  }

  function translateButtons(isZh) {
    var map = {
      '📋 复制结果': 'tool.copy',
      '📋 复制': 'tool.copy',
      '💾 下载 JSON': 'tool.download',
      '💾 下载': 'tool.download',
      '📦 示例': 'tool.sample',
      '🗑️ 清空': 'tool.clear'
    };
    var btns = document.querySelectorAll('.toolbar .btn, .json-actions .btn, button.btn');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      // 【EN→ZH 还原修复 2026-10-08】旧逻辑 zh 分支靠 map[label] 反查，但 EN 态已把文案改成
      // 英文（map 里没有英文键）⇒ 切回中文按钮永远停留英文。改用 WeakMap 记录原始中文。
      if (isZh) { if (BT_ORIG.has(b)) b.textContent = BT_ORIG.get(b); continue; }
      var label = b.textContent.trim();
      if (map[label]) {
        if (!BT_ORIG.has(b)) BT_ORIG.set(b, label);
        b.textContent = I18n.t(map[label], label);
      }
    }
    // 等待输入占位（同样的问题：EN 态改写后 zh 分支的 '等待输入...' 精确匹配永不命中）
    var waits = document.querySelectorAll('.json-output');
    for (var j = 0; j < waits.length; j++) {
      var w = waits[j];
      if (isZh) { if (WAIT_ORIG.has(w)) w.textContent = WAIT_ORIG.get(w); continue; }
      if (w.textContent.trim() === '等待输入...') {
        WAIT_ORIG.set(w, '等待输入...');
        w.textContent = I18n.t('tool.waiting', 'Waiting for input...');
      }
    }
  }
  var BT_ORIG = new WeakMap();
  var WAIT_ORIG = new WeakMap();
  var NAV_ORIG = new WeakMap();   // 顶部导航工具名原文缓存（zh 态还原用）

  // ---- 通用 UI 词精确短语自动英文化（零 MT，基于全站真实高频短语提取）----
  // 仅精确匹配完整短语，避免误翻正文里的相同字词；覆盖 label/button/option 的确定性 UI 词。
  // 工具专属内容（公式标签/说明段落/列表）由 data-i18n + 行业字典 en-US 逐条手翻覆盖。
  // 【致命时序 bug 修复 2026-09-29】旧写法在此处对 window.__TI18N_EN 一次性快照：
  // 本 IIFE 由页面静态引入、先于 boot() 动态加载的 tool-i18n-en.js 执行 ⇒ 线上英文态
  // GEN_UI_MAP / BODY_PHRASE_MAP 恒为 {}（全局层整体空转：按钮 / tab / 下拉选项 / label
  // 全部残留中文），而 per-tool 字典是运行时 fetch 赋值的活变量照常生效 —— 形成线上
  // 「部分翻部分不翻」而本地探针（先注入数据再执行脚本）全绿的假象。
  // 现改为空初始化 + syncEnMaps() 实时读取（init / applyAll 两个入口都会调用）。
  var GEN_UI_MAP = {};
  var GEN_ORIG = new WeakMap();
  // 剥离开头的 emoji/符号前缀，返回 {prefix, core}，用于按钮「emoji+中文」与 GEN_UI_MAP 核心词匹配
  function stripEmojiPrefix(s) {
    var m = s.match(/^[^一-鿿A-Za-z]+/);
    if (!m) return { prefix: '', core: s.trim() };
    return { prefix: m[0].trim(), core: s.slice(m[0].length).trim() };
  }
  function translateGenericUI(isZh) {
    var nodes = document.querySelectorAll('label, button.btn, .toolbar .btn, select option, .json-actions .btn, .tab-btn, .tbk-tab');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      // 守卫：含「表单控件」或「带 id 后代」的容器不得整节点替换 —— el.textContent = tr
      // 会把容器内的 <input>/<select>/<textarea> 或页面按 id 引用的子容器一并删除（如
      // random-string 复选框 <label><input>是</label>、diff 的 leftDiff/rightDiff 等），
      // 使页面 JS 读 getElementById(id) 时抛 "Cannot read properties of null"。
      if (el.children && el.children.length && el.querySelector('input,select,textarea,[id]')) continue;
      // 指南链接块「<div class=tool-guide-link><a>…</a></div>」的整句可能命中字典键。
      // 整节点 el.textContent = tr 会把 <a> 删掉、链接退化成不可点击纯文本；容器一律跳过，
      // 由下一轮 <a> 叶子节点完成翻译（href 与可点击性保持不变）。
      if (el.querySelector && el.querySelector('a')) continue;
      // 【相关卡片污染修复 2026-10-08】相关工具卡片由 translateRelatedTools 专属管辖：
      // 本函数若先改写卡片文案，RT_ORIG 会把英文误存为「中文原文」，切回中文还原出英文。
      if (el.closest && el.closest('.related-tools')) continue;
      // translateButtons 已记录原文并管辖的按钮，本函数不得再触碰（否则 GEN_ORIG 会把
      // 英文态文案存为原文，zh 还原时反向覆盖回英文）。
      if (BT_ORIG.has(el)) continue;
      var txt = el.textContent.trim();
      if (isZh) { if (GEN_ORIG.has(el)) el.textContent = GEN_ORIG.get(el); continue; }
      var sp = stripEmojiPrefix(txt);
      var tr = GEN_UI_MAP[txt] || GEN_UI_MAP[sp.core] || GEN_UI_MAP[sp.core.replace(/\s+/g, '')];
      if (tr) {
        if (!GEN_ORIG.has(el)) GEN_ORIG.set(el, txt);
        el.textContent = sp.prefix ? (sp.prefix + ' ' + tr) : tr;
      }
    }
  }

  // ---- 工具正文中文短语精确映射（零 MT，逐条人工翻译；accessibility 试点首批）----
  // 与 GEN_UI_MAP 同源：英文模式下对 h1/h3/h4/p/li/th/td/label/button/option/textarea/span/a/div 的
  // 整节点 textContent 做精确匹配替换，避免误翻正文；未匹配的中文保留（不中英混排）。
  // 全局 boilerplate（功能特点/使用场景/常见问题/工具简介/健康类说明）一次翻译，全站共用模板页受益；
  // 行业专属短语按行业分批追加。调用前跳过 data-i18n 元素（交 I18n.apply 处理）。
  var BODY_PHRASE_MAP = {};   // 实际数据由 syncEnMaps() 运行时同步（同 GEN_UI_MAP 时序 bug，见上）

  // 全局层数据同步：tool-i18n-en.js 可能晚于本脚本动态加载，
  // 每次进入翻译流程（init / applyAll）前必须重读 window.__TI18N_EN。
  function syncEnMaps() {
    if (window.__TI18N_EN) {
      GEN_UI_MAP = window.__TI18N_EN.GEN_UI_MAP || {};
      BODY_PHRASE_MAP = window.__TI18N_EN.BODY_PHRASE_MAP || {};
    }
  }
  // ---- 相关工具卡片：英文模式用 slug->en/ed 映射替换中文 SEO 描述 ----
  var SLUG_EN = null;
  function loadSlugEn() {
    if (SLUG_EN) return Promise.resolve(SLUG_EN);
    return fetch(sharedI18nUrl('slug-en.json'))
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) { SLUG_EN = d || {}; return d || {}; })
      .catch(function () {
        SLUG_EN = {};
        return {};
      });
  }
  var RT_ORIG = new WeakMap();
  var RT_SEQ = 0;   // 语言切换代际号：丢弃切回中文后才resolve的过期英文写入（竞态守卫）
  function cleanRelatedName(rawName) {
    if (!rawName) return rawName;
    var s = String(rawName).replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/^[^:：]*?(?:工具名|名称|标题|描述|简介|说明)\s*[：:]\s*/, '');
    s = s.replace(/\s*\|\s*ToolBox[^|]*$/i, '');
    var sepIndex = s.indexOf(' - ');
    if (sepIndex > -1) return s.slice(0, sepIndex).trim();
    return s;
  }
  function normalizeRelatedKey(rawHref, currentIndustry) {
    if (!rawHref || !currentIndustry) return null;
    var href = (rawHref || '').split('?')[0].split('#')[0].trim();
    if (!href) return null;
    if (/^(https?:)?\/\//.test(href) || href.indexOf('javascript:') === 0 || href.indexOf('mailto:') === 0) return null;

    href = href.replace(/^(\.\.\/)+/, '');
    href = href.replace(/^\.\//, '');
    href = href.replace(/^\/+/, '');
    if (/index$/i.test(href)) return null;
    if (!/\.html$/i.test(href)) return null;
    href = href.replace(/\.html$/i, '');

    var parts = href.split('/').filter(function (seg) { return seg; });
    if (!parts.length) return null;
    if (parts[0] === 'tools' && parts.length > 1) {
      parts.shift();
    }
    if (parts.length === 1) {
      return currentIndustry + '/' + parts[0];
    }
    if (parts.length !== 2) {
      return null;
    }
    var ind = parts[parts.length - 2];
    var slug = parts[parts.length - 1];
    if (!ind || !slug) return null;
    if (/^index$/i.test(ind) || /^index$/i.test(slug)) return null;
    return ind + '/' + slug;
  }
  function translateRelatedTools(isZh) {
    var seq = ++RT_SEQ;
    var cards = document.querySelectorAll('.related-tool-card, .rt-item');
    var currentIndustry = getIndustry();
    for (var i = 0; i < cards.length; i++) {
      var a = cards[i];
      var rtName = a.querySelector('.rt-name');
      var rtDesc = a.querySelector('.rt-desc');
      if (isZh) {
        if (RT_ORIG.has(a)) {
          var o = RT_ORIG.get(a);
          if (rtName) rtName.textContent = o.n;
          if (rtDesc) rtDesc.textContent = o.d;
        } else {
          // 卡片是在英文态下由 common.js renderRelatedTools 注入的（带 data-zh-* 中文原文锚点）
          var zn = a.getAttribute('data-zh-name');
          var zd = a.getAttribute('data-zh-desc');
          if (zn && rtName) rtName.textContent = zn;
          if (zd != null && rtDesc) rtDesc.textContent = zd;
        }
        continue;
      }
      if (!RT_ORIG.has(a)) {
        // 【原文捕获净化 2026-10-08】优先取卡片上的 data-zh-* 中文原文锚点
        // （EN 态注入的卡片当前文本已是英文，直接捕获会把英文当成原文）；无锚点的
        // 常规卡片当前文本必为中文（正文短语翻译已豁免 .related-tools 子树）。
        var zn2 = a.getAttribute('data-zh-name');
        var zd2 = a.getAttribute('data-zh-desc');
        RT_ORIG.set(a, {
          n: zn2 ? zn2 : (rtName ? cleanRelatedName(rtName.textContent) : ''),
          d: zd2 != null ? zd2 : (rtDesc ? rtDesc.textContent : '')
        });
      }
      var href = a.getAttribute('href') || '';
      var key = normalizeRelatedKey(href, currentIndustry);
      if (!key) continue;
      (function (nameEl, descEl, k) {
        loadSlugEn().then(function (map) {
          // 竞态守卫：fetch 期间用户已切回中文（或又切换过多次）⇒ 本次英文写入作废。
          // 否则过期回调会把中文态卡片改写成英文，刷新前无法恢复（老板实测主因之一）。
          if (seq !== RT_SEQ) return;
          var info = map[k];
          if (!info) {
            if (nameEl) nameEl.textContent = cleanRelatedName(nameEl.textContent);
            if (descEl) descEl.textContent = cleanRelatedName(descEl.textContent);
            return;
          }
          if (nameEl && info.en) nameEl.textContent = info.en;
          if (descEl && info.ed) descEl.textContent = info.ed;
          else if (descEl) descEl.textContent = cleanRelatedName(descEl.textContent);
        });
      })(rtName, rtDesc, key);
    }
  }

  function pageToolNameEn() {
    try {
      var t = (document.title || '').trim();
      if (!t || /[\u4e00-\u9fff]/.test(t)) return '';
      t = t.split(' | ')[0].split(' - ')[0].trim();
      return t;
    } catch (e) { return ''; }
  }
  function patternPhraseTr(key) {
    var sp = stripEmojiPrefix(key);
    var core = sp.core || key;
    var prefix = sp.prefix ? sp.prefix + ' ' : '';
    if (/^关于「.+」$/.test(core)) {
      var nm = pageToolNameEn();
      return prefix + (nm ? 'About ' + nm : 'About this tool');
    }
    if (/^查看「.+」$/.test(core)) {
      var nm2 = pageToolNameEn();
      return prefix + (nm2 ? 'View the ' + nm2 + ' guide' : 'View the user guide');
    }
    var sm = /^步骤\s*(\d+)$/.exec(core);
    if (sm) return prefix + 'Step ' + sm[1];
    var pm = /^(\d+)分$/.exec(core);
    if (pm) return prefix + pm[1] + ' points';
    return null;
  }

  // 复合文本（如历史记录 「字段 值 · Result 请填写「...」后再计算。」）里的守卫句式做子串替换，
  // 整串无法精确命中字典时也能清掉中文残留。
  function guardSubstrTr(text) {
    var s = String(text || '');
    if (!HAS_CJK_RE.test(s)) return null;
    var out = s
      .replace(/请填写「[^」]+」后再计算。/g, 'Please fill in the required field and calculate again.')
      .replace(/⚠ 「[^」]+」是本计算的分母，不能为 0。/g, '⚠ This input is used as a denominator and must not be zero.')
      .replace(/「[^」]+」不能为负数。/g, 'This input must not be negative.')
      .replace(/「[^」]+」须大于 0。/g, 'This input must be greater than 0.')
      .replace(/「[^」]+」须为合法数值。/g, 'This input must be a valid number.');
    return out !== s && !HAS_CJK_RE.test(out) ? out : null;
  }

  function guardPhraseTr(key) {
    if (/^请填写「(.+)」后再计算。$/.test(key)) {
      return 'Please fill in the required field and calculate again.';
    } else if (/^⚠ 「(.+)」是本计算的分母，不能为 0。$/.test(key)) {
      return '⚠ This input is used as a denominator and must not be zero.';
    } else if (/^「(.+)」不能为负数。$/.test(key)) {
      return 'This input must not be negative.';
    } else if (/^「(.+)」须大于 0。$/.test(key)) {
      return 'This input must be greater than 0.';
    } else if (/^「(.+)」须为合法数值。$/.test(key)) {
      return 'This input must be a valid number.';
    } else if (/^第 \d+ 项「(.+)」不是合法数值。$/.test(key)) {
      return 'That item is not a valid number.';
    } else if (/^第 \d+ 项不能为负数（不确定度分量非负）。$/.test(key)) {
      return 'That item must not be negative (uncertainty components are non-negative).';
    } else if (/^第 \d+ 项为空：.+$/.test(key)) {
      return 'That item is empty: fill in every uncertainty component.';
    } else if (key === '⚠ 输入不能全为 0：至少需要一项非零数值，否则计算无意义。') {
      return '⚠ Inputs cannot all be zero: at least one non-zero value is required.';
    }
    return null;
  }

  var BODY_CHANGED = [];
  function replaceTextNodeCore(el, core, tr) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    var n;
    while ((n = w.nextNode())) {
      var raw = n.nodeValue || '';
      var at = raw.indexOf(core);
      if (at < 0) continue;
      BODY_CHANGED.push({ node: n, orig: raw });
      n.nodeValue = raw.slice(0, at) + tr + raw.slice(at + core.length);
      return true;
    }
    return false;
  }
  function translateBodyPhrases(isZh) {
    for (var k = 0; k < BODY_CHANGED.length; k++) {
      var ch = BODY_CHANGED[k];
      if (ch.node) ch.node.nodeValue = ch.orig;
      else ch.el.textContent = ch.orig;
    }
    BODY_CHANGED = [];
    if (isZh) return;
    var ind = getIndustry();
    var indMap = ind ? BODY_IND_PHRASES[ind] : null;
    var nodes = document.querySelectorAll('h1, h3, h4, p:not(.intro), li, th, td, label, button.btn, select option, textarea, span, a, div');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.hasAttribute('data-i18n')) continue;
      if (isExcludedEl(el)) continue;
      if (el.closest && el.closest('[data-i18n]')) continue;
      if (el.querySelector && el.querySelector('[data-i18n]')) continue;
      // 【相关卡片污染修复 2026-10-08】span/a 选择器会命中相关工具卡片的 .rt-name/.rt-desc，
      // 英文态先改写卡片文案 ⇒ translateRelatedTools 随后把英文误存为「中文原文」⇒
      // 切回中文还原出英文（老板实测：lift-to-drag-ratio 相关工具 8 卡中 5 卡残留英文）。
      // 卡片文案统一由 translateRelatedTools + slug-en.json 专属管辖，此处一律豁免。
      if (el.closest && el.closest('.related-tools')) continue;
      // 守卫：含「表单控件」或「带 id 后代」的容器不得整节点替换 —— el.textContent = tr
      // 会连同容器内的 <input>/<select>/<textarea> 或页面 JS 按 id 引用的子容器（如 diff 的
      // leftDiff/rightDiff/unifiedDiff）一起删除，使 getElementById(id) 返回 null 抛
      // "Cannot read properties of null"。英文态实测 text-diff 中招：div.diff-panel 文本
      // 「原始文本」命中短语映射，整节点替换抹掉了 leftDiff 容器。
      // 这类容器的正文交由第三层 per-tool 字典（文本节点级替换，applyEnDict）处理，不丢译。
      if (el.children && el.children.length && el.querySelector('input,select,textarea,[id]')) continue;
      // 指南链接块「<div class=tool-guide-link><a>…</a></div>」的整句可能命中字典键。
      // 整节点 el.textContent = tr 会把 <a> 删掉、链接退化成不可点击纯文本；容器一律跳过，
      // 由下一轮 <a> 叶子节点完成翻译（href 与可点击性保持不变）。
      if (el.querySelector && el.querySelector('a')) continue;
      var txt = el.textContent.trim();
      var tr = null;
      if (BODY_PHRASE_MAP.hasOwnProperty(txt)) tr = BODY_PHRASE_MAP[txt];
      else if (COMMON_PHRASES.hasOwnProperty(txt)) tr = COMMON_PHRASES[txt];
      else if (indMap && indMap.hasOwnProperty(txt)) tr = indMap[txt];
      if (!tr) {
        // 标题常写成 <h4><span class="h4-icon">📝</span>工具简介</h4>，整节点 textContent
        // 是「📝工具简介」，字典只有「工具简介」⇒ 精确匹配必然落空。剥离 emoji 前缀后
        // 再查一次；命中时只替换文本节点，保留 .h4-icon 的图标与样式，不能整节点覆盖。
        var sp = stripEmojiPrefix(txt);
        if (sp.core && sp.core !== txt) {
          var coreTr = BODY_PHRASE_MAP.hasOwnProperty(sp.core) ? BODY_PHRASE_MAP[sp.core]
            : (COMMON_PHRASES.hasOwnProperty(sp.core) ? COMMON_PHRASES[sp.core]
            : (indMap && indMap.hasOwnProperty(sp.core) ? indMap[sp.core] : null));
          if (coreTr) {
            if (el.children && el.children.length) {
              if (replaceTextNodeCore(el, sp.core, coreTr)) continue;
            } else {
              tr = (sp.prefix ? sp.prefix + ' ' : '') + coreTr;
            }
          }
        }
        if (!tr) tr = translateNumUnits(txt);
        if (!tr) tr = guardPhraseTr(txt);
        if (!tr) tr = guardSubstrTr(txt);
        if (!tr) {
          var patTr = patternPhraseTr(txt);
          if (patTr) {
            if (el.children && el.children.length) {
              // 模板译文常命中「📖 查看「…」」的外层 .tool-guide-link 容器。
              // 直接 el.textContent = tr 会把容器内的 <a> 一起删掉，链接变成不可点击纯文本。
              // 有子元素时只在「文本节点」层面替换，保留 <a>/<span> 结构与 href。
              if (replaceTextNodeCore(el, txt, patTr)) continue;
              var psp = stripEmojiPrefix(txt);
              var pcoreTr = (psp.core && psp.core !== txt) ? patternPhraseTr(psp.core) : null;
              if (pcoreTr && replaceTextNodeCore(el, psp.core, pcoreTr)) continue;
            } else {
              tr = patTr;
            }
          }
        }
      }
      if (tr) {
        // .tool-notes 容器禁止整节点 textContent 覆盖：会抹掉其 ul/li 结构，
        // 把标题+多条说明压成一段纯文本；其子节点由词典/标点清理分别处理。
        if (el.classList && el.classList.contains('tool-notes') && el.children && el.children.length) continue;
        BODY_CHANGED.push({ el: el, orig: txt });
        el.textContent = tr;
      }
    }
  }

  // ---- 工具专属内容（data-i18n 指向 <industry>.<slug>.*）----
  function applyToolContent() {
    I18n.apply(document);
    // 同步切换器选中态
    var sels = document.querySelectorAll('.lang-switcher select');
    for (var i = 0; i < sels.length; i++) {
      if (sels[i].value !== I18n.get()) sels[i].value = I18n.get();
    }
  }

  // 行业字典只服务 data-i18n="<industry>.<slug>.*" 的元素（见文件头设计说明）。
  // 全站仅 22 页使用该命名空间；其余页无条件 fetch 会给 54 个无 <ind>.json 的行业打出 404
  // （beekeeping / daily-goods / express 等新行业实测）。先按页面实际使用情况判定，无匹配就不发请求。
  function needsIndustryDict(industry) {
    return !!document.querySelector('[data-i18n^="' + industry + '."]');
  }

  function loadIndustryDict(industry) {
    if (!industry || !needsIndustryDict(industry)) return;
    var url = sharedI18nUrl(industry + '.json');
    if (window.fetch) {
      fetch(url, { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (dict) {
          if (!dict) return;
  // 字典格式：{ "<slug>": { "en-US": {...} } } 或扁平 { "<slug>": {...} }
          for (var slug in dict) {
            if (!Object.prototype.hasOwnProperty.call(dict, slug)) continue;
            var entry = dict[slug];
            if (!entry) continue;
            for (var lang in entry) {
              if (!Object.prototype.hasOwnProperty.call(entry, lang)) continue;
              I18n.addPack(lang, prefixKeys(entry[lang], industry + '.' + slug + '.'));
            }
          }
          applyToolContent();
        })
        .catch(function () { /* 字典缺失则忽略，回退中文 */ });
    }
  }

  function prefixKeys(obj, prefix) {
    var out = {};
    for (var k in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
      out[prefix + k] = obj[k];
    }
    return out;
  }

  // ---- 工具正文（h2 标题 / 简介段落）动态英文化 ----
  // 数据源：i18n/tools/<industry>-body.json（scripts/gen_tool_i18n_en.py 生成，slug -> {title, intro}）
  // 设计：不改动 5254 个工具页 HTML，运行时按 slug 查表翻译；保留 emoji、公式 h2 跳过、data-i18n 已管理的页不重复处理。
  var BODY_MAP = {};   // { industry: { slug: { title, intro } } }
  var ORIG = {};       // { slug: { title, intro } } 原文缓存，用于切回中文还原
  var BODY_IND_PHRASES = {};   // { industry: { text: en } } 逐行业正文短语（按需加载，避免全局大表死重）
  var COMMON_PHRASES = {};     // { text: en } 跨行业通用短语（common-phrases.json，全站只加载一次）

  function isFormula(text) {
    if (!text) return false;
    return /[∑∫∂√≈≠≥≤×÷²³⁴⁵πΔΩμλσφθ]/.test(text);
  }

  function loadIndustryBody(industry) {
    if (!industry || BODY_MAP[industry]) return;
    var url = sharedI18nUrl(industry + '-body.json');
    if (window.fetch) {
      fetch(url, { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (map) {
          if (map) { BODY_MAP[industry] = map; applyToolBody(); }
        })
        .catch(function () { /* 字典缺失则忽略，回退中文 */ });
    }
  }

  // ---- 工具正文（逐行业独有短语）按需加载 ----
  // 数据源：i18n/tools/<industry>-phrases.json（按行业切分的 n=1 长尾手翻短语，扁平 { 中文: 英文 }）
  // 与 BODY_PHRASE_MAP 同源机制，但按行业隔离、运行时按需 fetch，避免 9 万条全量进全局大表拖慢每页加载。
  // 索引清单：i18n/tools/phrases-index.json（构建期产出，列出真正有 phrases 数据的行业）。
  // 全站仅部分行业生成过 phrases 数据；缺失行业若直接 fetch 会打到 404（虽被静默回退，
  // 但每页一次无谓请求）。改为先取索引、只对清单内行业发请求 → 0 个 404，
  // 且将来补生成 phrases 后由构建自动纳入索引、无需改这里。
  var PHRASES_INDEX = null;         // string[] | null
  var PHRASES_INDEX_PROMISE = null;

  // 跨行业通用短语：i18n/tools/common-phrases.json（全站只加载一次）
  // 高频通用文案（面包屑标签、通用 FAQ、通用 UI）放这里，避免 277 个行业文件各存一份，
  // 也避免继续撑大 BODY_PHRASE_MAP（该表已逾 400KB，每页都要加载）。
  var COMMON_PHRASES_PROMISE = null;

  function loadCommonPhrases() {
    if (COMMON_PHRASES_PROMISE) return COMMON_PHRASES_PROMISE;
    if (!window.fetch) { COMMON_PHRASES_PROMISE = Promise.resolve(null); return COMMON_PHRASES_PROMISE; }
    COMMON_PHRASES_PROMISE = fetch(sharedI18nUrl('common-phrases.json'))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (map) {
        if (map) {
          COMMON_PHRASES = map;
          if (isEnglish()) translateBodyPhrases(false);
        }
        return COMMON_PHRASES;
      })
      .catch(function () { return COMMON_PHRASES; });
    return COMMON_PHRASES_PROMISE;
  }

  function loadPhrasesIndex() {
    if (PHRASES_INDEX !== null) return Promise.resolve(PHRASES_INDEX);
    if (PHRASES_INDEX_PROMISE) return PHRASES_INDEX_PROMISE;
    if (!window.fetch) { PHRASES_INDEX = []; return Promise.resolve(PHRASES_INDEX); }
    PHRASES_INDEX_PROMISE = fetch(sharedI18nUrl('phrases-index.json'))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (obj) { PHRASES_INDEX = (obj && obj.industries) || []; return PHRASES_INDEX; })
      .catch(function () { PHRASES_INDEX = []; return PHRASES_INDEX; });
    return PHRASES_INDEX_PROMISE;
  }

  function loadIndustryPhrases(ind) {
    if (!ind || BODY_IND_PHRASES[ind]) return;
    if (!window.fetch) return;
    loadPhrasesIndex().then(function (list) {
      if (!list || list.indexOf(ind) < 0) return;   // 该行业无 phrases 数据 → 不发请求（避免 404）
      var url = sharedI18nUrl(ind + '-phrases.json');
      fetch(url, { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (map) {
          if (!map) return;
          BODY_IND_PHRASES[ind] = map;
          if (isEnglish()) translateBodyPhrases(false);
        })
        .catch(function () { /* 字典缺失则忽略，回退中文 */ });
    });
  }

  // 【2026-10-08 全量还原】构建期把英文预渲染进静态 HTML 的不止 h2 + 首个 p：
  // 生成器页的次级说明段（如 p.formula-desc「工作原理与说明」）同样是「静态英文 + data-zh 中文」，
  // 此前中文态只还原 introP/fbP，其余段落被钉死成英文（老板截图：plastic/shrinkage-calc）。
  // 全量还原所有纯文本 p[data-zh]；还原前把静态英文缓存到 el.__tbEnStatic，
  // 供 EN 态 applyEnDict 在词典未命中时回退使用（避免 EN 态从静态英文退化为中文）。
  // 守卫：① data-zh 含汉字（纯英文专名/公式不还原，老板口径：英文专有名词不必显示中文）；
  //       ② 当前文本无汉字才写（简/繁静态页文本本就是中文，天然命中此守卫零写入）；
  //       ③ 无子元素（含内链/结构的段落不能整体 textContent 覆盖，与 applyEnDict data-zh 分支同口径）。
  //       h2 不进本扫描：公式型 h2（skipH2/isFormula）不可被整体覆盖，且主 h2 已由 ORIG.title 还原。
  function restoreAllDataZh() {
    // 【2026-11-12 全量覆盖】构建期把英文预渲染进静态 HTML 的不止 p：表格/公式引据区的
    // h3/th/td/span/label/summary/strong 同样是「静态英文 + data-zh 中文」（全站约 5 万处）。
    // 2026-11-24 再扩 button/div/li/option：79 页导出按钮与多个说明块在中文态仍显示英文。
    // 此前中文态只还原 p[data-zh]，导致中文下「Formula & Standard References」及其表格
    // 单元格仍是英文（老板实测）。扩展到所有纯文本 data-zh 元素，守卫口径不变：
    // data-zh 含汉字、当前文本无汉字、无子元素、非 data-i18n 管理。
    // 英文专名（data-zh 本身无汉字，如 Christiansen 1942 / FAO-56）按原口径跳过。
    var list = document.querySelectorAll('p[data-zh], h2[data-zh], h3[data-zh], h4[data-zh], th[data-zh], td[data-zh], span[data-zh], label[data-zh], summary[data-zh], strong[data-zh], b[data-zh], button[data-zh], div[data-zh], li[data-zh], option[data-zh], small[data-zh], a[data-zh]');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.hasAttribute('data-i18n')) continue;
      var zh = el.getAttribute('data-zh');
      if (!zh || !/[\u4e00-\u9fff]/.test(zh)) continue;
      var cur = el.textContent;
      if (cur && /[\u4e00-\u9fff]/.test(cur)) continue;
      if (el.children && el.children.length) {
        // 公式表格常见 <sub>/<sup> 结构：data-zh 是带同样标记的完整中文 HTML。
        // 仅对 td/p 做 HTML 级还原，且拒绝 data-zh 内含交互控件/链接，避免破坏可访问性。
        var tag = (el.tagName || '').toLowerCase();
        if ((tag === 'td' || tag === 'p') && !/<(input|select|textarea|button|a)\b/i.test(zh)) {
          if (el.__tbEnHtml === undefined) el.__tbEnHtml = el.innerHTML;
          if (zh.indexOf('<') >= 0) el.innerHTML = zh;
          else if (el.children.length === 1 && el.firstElementChild && el.firstElementChild.tagName === 'A') el.firstElementChild.textContent = zh;
          else el.innerHTML = zh;
        }
        continue;
      }
      if (!cur || cur === zh) continue;
      // h2 中有一类是「公式标题」（PR = …、F = …），data-zh 是中文说明，但公式本体
      // 必须保留原样；主 h2 已由 applyToolBody() 的 ORIG.title 还原（cur 含汉字天然跳过）。
      // 仅对 h2 增加公式守卫，避免把公式标题替换成中文说明。
      if (el.tagName === 'H2' && isFormula(cur)) continue;
      if (el.__tbEnStatic === undefined) el.__tbEnStatic = cur;
      el.textContent = zh;
    }
  }

  function applyToolBody() {
    var ind = getIndustry(), slug = getSlug();
    if (!ind || !slug) return;
    var lang = I18n.get();
    var card = document.querySelector('.tool-card-accent') || document.querySelector('.card');
    if (!card) return;
    var h2 = card.querySelector('h2');
    var introP = card.querySelector('p');

    // 兜底：多卡片布局页的主工具卡内可能完全没有 <p>（其唯一的 <p data-zh> 落在次级卡片里），
    // 此时 introP 为 null，中文态会漏掉该段落 → 用户看到静态英文。
    // 该段落是「小节说明」而非主介绍，英文态**不可**套用 body.intro，故独立成 FB_INTRO，
    // 只在非英文态写回 data-zh 原文。
    var fbP = null;
    if (!introP) {
      var _cand = document.querySelectorAll('p[data-zh]');
      for (var _i = 0; _i < _cand.length; _i++) {
        if (!_cand[_i].hasAttribute('data-i18n')) { fbP = _cand[_i]; break; }
      }
    }

    // 已由 data-i18n 管理的（6 个手工工具页）交给 I18n.apply，跳过避免冲突
    // isFormula 对「英文标题里带 ×/μ/λ 等符号」也返回 true（如
    // "Livestock Stocking Capacity Estimator (Area × Density)"），会把整页 H2
    // 误判为公式标题而跳过中文还原（2026-11-23 实测 2 页）。仅当 H2 没有
    // 连续英文词组时才算纯公式；带英文标题的仍按 data-zh 还原中文。
    var _h2txt = h2 ? h2.textContent : '';
    var _h2HasWords = /[A-Za-z]{3,}\s+[A-Za-z]{3,}/.test(_h2txt);
    var skipH2 = !!(h2 && (h2.querySelector('[data-i18n]')
      || (isFormula(_h2txt) && !_h2HasWords)));
    var skipIntro = !!(introP && introP.hasAttribute('data-i18n'));

    // 首次调用缓存原文（按字段独立判断，避免 h2 捕获定义 ORIG[slug] 后阻断 introP 捕获）。
    // 优先用 data-zh（构建期保存的中文原文）：预渲染英文到静态 HTML 后 textContent 已是英文，
    // 若不取 data-zh，中文用户切回会被钉死成英文。
    if (!skipH2 && h2 && (!ORIG[slug] || ORIG[slug].title === undefined)) {
      ORIG[slug] = ORIG[slug] || {};
      var _zhT = h2.getAttribute('data-zh');
      ORIG[slug].title = (_zhT != null) ? _zhT : h2.textContent;
    }
    if (!skipIntro && introP && (!ORIG[slug] || ORIG[slug].intro === undefined)) {
      ORIG[slug] = ORIG[slug] || {};
      var _zhI = introP.getAttribute('data-zh');
      ORIG[slug].intro = (_zhI != null) ? _zhI : introP.textContent;
    }

    if (!isEnglish()) {
      if (!skipH2 && h2 && ORIG[slug] && ORIG[slug].title != null) h2.textContent = ORIG[slug].title;
      if (!skipIntro && introP && ORIG[slug] && ORIG[slug].intro != null) introP.textContent = ORIG[slug].intro;
      // 兜底段落：同样在被切成英文前缓存 data-zh，并写回中文原文
      if (fbP) {
        ORIG[slug] = ORIG[slug] || {};
        if (ORIG[slug].fbIntro === undefined) ORIG[slug].fbIntro = fbP.getAttribute('data-zh');
        if (ORIG[slug].fbIntro != null) fbP.textContent = ORIG[slug].fbIntro;
      }
      // 全量还原其余「静态英文 + data-zh 中文」的纯文本段落（formula-desc 等）
      restoreAllDataZh();
      return;
    }

    // 短语数据必须无条件加载：否则 -body.json 里没有该 slug 的页面会在这里提前 return，
    // 导致 common / 行业 phrases 永远加载不到，正文短语始终不翻译。
    loadCommonPhrases();
    loadIndustryPhrases(ind);

    var body = BODY_MAP[ind] && BODY_MAP[ind][slug];
    if (!body) {
      // 无 body 字典的页面同样要还原 data-zh（否则中文态 H2 停留英文，
      // 2026-11-23 实测 agriculture/estimate-area-density、nuclear/gamma-attenuation）
      if (!isEnglish()) restoreAllDataZh();
      // 即便该工具没有 body 数据，切到英文时也要把已就绪的短语应用上去
      if (isEnglish()) {
        loadCommonPhrases().then(function () { translateBodyPhrases(false); });
      }
      return;
    }
    if (!skipH2 && h2 && body.title) {
      var m = h2.textContent.match(/^([^\u4e00-\u9fffA-Za-z0-9]*)([\s\S]*)$/);
      var icon = (m && m[1]) ? m[1] : '';
      h2.textContent = icon + body.title;
    }
    if (!skipIntro && introP && body.intro) {
      introP.textContent = body.intro;
    }
    // 数据可能已在首次加载（中文态）时就绪，切换语言时 promise 直接命中缓存、
    // 不会再走 then 分支，这里补一次确保短语被应用
    if (isEnglish()) {
      loadCommonPhrases().then(function () { translateBodyPhrases(false); });
    }
  }

  function init() {
    syncEnMaps();   // tool-i18n-en.js 动态加载完成后才进入此处，必须先同步全局层词表
    if (typeof I18n.applyLangAttr === 'function') I18n.applyLangAttr();
    applyChrome();
    applyToolContent();
    var ind = getIndustry();
    loadIndustryDict(ind);
    loadIndustryBody(ind);
    loadCommonPhrases();
    loadIndustryPhrases(ind);
    applyToolBody();
  }

  var EN_DATA_SRC = '/js/tool-i18n-en.js';
  function applyAll() {
    syncEnMaps();   // 语言切换事件入口同样先同步全局层词表（数据可能刚动态加载完）
    applyChrome();
    applyToolContent();
    applyToolBody();
    loadIndustryPhrases(getIndustry());
  }
  function boot() {
    if (!isEnglish() || window.__TI18N_EN) { init(); return; }
    var s = document.createElement('script');
    s.src = EN_DATA_SRC;
    s.onload = init; s.onerror = init;
    document.head.appendChild(s);
  }
  function onLangChange() {
    if (!isEnglish() || window.__TI18N_EN) { applyAll(); return; }
    var s = document.createElement('script');
    s.src = EN_DATA_SRC;
    s.onload = applyAll; s.onerror = applyAll;
    document.head.appendChild(s);
  }
  // ================= 第三层：per-tool 全量英文字典（一工具一文件）=================
  // 数据源：i18n/tools/en/<industry>/<slug>.json
  //   结构：{ "slug": "<slug>", "industry": "<ind>", "map": { "<简体原文>": "<英文>" } }
  //   索引：i18n/tools/en/<industry>/_index.json → { "tools": ["<slug>", …] }（只对已有字典的工具发请求，零 404）
  //
  // 设计要点：
  //   1) 文本节点级替换（TreeWalker SHOW_TEXT）：只改文本、不动 DOM 结构，保住 deep-dive 里的
  //      term-link 内链与嵌套标签（既有 translateBodyPhrases 用 el.textContent = tr 会整体覆盖、破坏内链）；
  //   2) [data-zh] 元素（h2 / 首 p，构建期已把英文预渲染进静态 HTML）：以 data-zh 的中文原文为键查表；
  //   3) 在 applyChrome 内最后执行 ⇒ 优先级高于 -body.json 与共享短语表，覆盖其低质 / 未覆盖值；
  //   4) 中文态（zh-CN 与 zh-TW）只还原、不替换。EN_ORIG 精确回写原值 ⇒ 简 ↔ 英 任意切换无损；
  //      繁体页是构建期静态产物（文本为繁体、不走运行时 i18n），同形文本命中则受益、
  //      异形文本保持繁体原文（英文态不作要求），中文态一律完整还原、不破坏繁体页效果。
  var EN_DICT = null;      // 当前工具 { 原文: 英文 }
  var EN_KEY = null;       // '<industry>/<slug>'，防止重复加载
  var EN_INDEX = {};       // { industry: Set<slug> | EMPTY_SET }
  var EN_ORIG = [];        // [{node, orig}] 或 [{el, orig}]，用于精确还原
  var EN_EMPTY_SET = { has: function () { return false; } };

  // 全局通用层：i18n/tools/en/_common.json —— 全站模板句（工具简介 / 常见问题 / 参数说明 …）
  // 单独成层的原因：这类文案在 4779 页重复出现，放进 per-tool 字典会产生数千份冗余；且它们
  // 多为「<h4><span class="h4-icon">📝</span>工具简介</h4>」这种被内层 span 拆开的形态，
  // 既有元素级 textContent 匹配会拼成「📝工具简介」而查不到键 —— 文本节点级匹配正好解决。
  var EN_COMMON = null;
  var EN_COMMON_LOADING = false;

  function loadEnCommon() {
    if (EN_COMMON || EN_COMMON_LOADING || !window.fetch) return Promise.resolve(EN_COMMON);
    EN_COMMON_LOADING = true;
    return fetch(sharedI18nUrl('en/_common.json'))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        EN_COMMON = d || {};
        EN_COMMON_LOADING = false;
        if (isEnglish()) applyEnDict(false);
        return EN_COMMON;
      })
      .catch(function () { EN_COMMON = {}; EN_COMMON_LOADING = false; return EN_COMMON; });
  }

  // 前缀标签字典：i18n/tools/en/_prefix.json —— 专门收纳「固定中文标签 + 变量值」类动态结果串的
  // 标签片段（如 "原始大小：""应用场景：""清理结果（"）。运行时对文本节点做「前缀子串替换」：
  // 当整串精确匹配失败、但文本以某前缀键开头时，只翻译该前缀、变量值原样保留。
  // 与 EN_COMMON 物理隔离 ⇒ 绝不会把通用词（如"分析"）拿去做前缀匹配误伤正文；前缀键一律由
  // 我们显式收录（几乎都带结尾分隔符 ：:（，天然是"标签"形态），零误伤。
  var EN_PREFIX = null;
  var EN_PREFIX_LOADING = false;
  var EN_PREFIX_KEYS = null;   // 排序后的键（长→短），用于 longestPrefixKey 快速匹配
  function loadEnPrefix() {
    if (EN_PREFIX || EN_PREFIX_LOADING || !window.fetch) return Promise.resolve(EN_PREFIX);
    EN_PREFIX_LOADING = true;
    return fetch(sharedI18nUrl('en/_prefix.json'))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        EN_PREFIX = d || {};
        EN_PREFIX_KEYS = Object.keys(EN_PREFIX).sort(function (a, b) { return b.length - a.length; });
        EN_PREFIX_LOADING = false;
        if (isEnglish()) applyEnDict(false);
        return EN_PREFIX;
      })
      .catch(function () { EN_PREFIX = {}; EN_PREFIX_KEYS = []; EN_PREFIX_LOADING = false; return EN_PREFIX; });
  }
  // 正则模板层：i18n/tools/en/_patterns.json —— 收「固定中文模板 + 动态变量值（数字/等级等）」的
  // 结果串。运行时在精确/前缀匹配失败后，对原始串或前缀半译后的串做整串正则替换（锚定 ^…$），
  // 并仅在替换后不再含汉字时采用，避免中英混排。
  var EN_PATTERNS = null;
  var EN_PATTERNS_LOADING = false;
  var EN_PAT_BY_CHAR = null;
  var EN_PAT_GENERIC = [];
  function patternNeedle(src) {
    // 从正则源码中提取最长的一段连续汉字作为快速预筛 needle。
    // 生成模板里的汉字都是字面量；文本不含该汉字串时必然不可能命中该模板，可跳过 RegExp.test。
    var s = String(src || '');
    var re = /[\u4e00-\u9fff]{2,}/g;
    var m, best = '';
    while ((m = re.exec(s))) {
      if (m[0].length > best.length) best = m[0];
    }
    return best.length >= 2 ? best : '';
  }
  function loadEnPatterns() {
    if (EN_PATTERNS || EN_PATTERNS_LOADING || !window.fetch) return Promise.resolve(EN_PATTERNS);
    EN_PATTERNS_LOADING = true;
    return fetch(sharedI18nUrl('en/_patterns.json'))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var out = [];
        if (d && d.length) {
          for (var i = 0; i < d.length; i++) {
            try { out.push({ id: i, re: new RegExp(d[i].r), e: d[i].e, n: patternNeedle(d[i].r) }); } catch (e) {}
          }
        }
        EN_PATTERNS = out;
        var by = {}, gen = [];
        for (var j = 0; j < out.length; j++) {
          var pp = out[j];
          if (pp.n) {
            var ch = pp.n.charAt(0);
            if (!by[ch]) by[ch] = [];
            by[ch].push(pp);
          } else gen.push(pp);
        }
        EN_PAT_BY_CHAR = by; EN_PAT_GENERIC = gen;
        EN_PATTERNS_LOADING = false;
        if (isEnglish()) applyEnDict(false);
        return EN_PATTERNS;
      })
      .catch(function () { EN_PATTERNS = []; EN_PAT_BY_CHAR = {}; EN_PAT_GENERIC = []; EN_PATTERNS_LOADING = false; return EN_PATTERNS; });
  }
  function applyEnPatterns(text) {
    if (!EN_PATTERNS || !EN_PATTERNS.length || !text) return null;
    if (!HAS_CJK_RE.test(text)) return null;   // 英文串无需再跑中文模板，避免全站每节点空转
    var tried = {};
    function tryList(list) {
      if (!list) return null;
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        if (tried[p.id]) continue;
        tried[p.id] = 1;
        if (p.n && text.indexOf(p.n) < 0) continue;
        if (!p.re.test(text)) continue;
        var out = text.replace(p.re, p.e);
        if (out !== text && !HAS_CJK_RE.test(out)) return out;
      }
      return null;
    }
    var r0 = tryList(EN_PAT_GENERIC);
    if (r0) return r0;
    var seenCh = {};
    for (var j = 0; j < text.length; j++) {
      var ch = text.charAt(j);
      if (seenCh[ch]) continue;
      seenCh[ch] = 1;
      var lst = EN_PAT_BY_CHAR && EN_PAT_BY_CHAR[ch];
      if (lst) {
        var r = tryList(lst);
        if (r) return r;
      }
    }
    return null;
  }
  // 前缀替换后得到的「半译整串」（如 "Spacing 30.33m 单侧布灯"）再查一次精确字典/正则模板：
  // 很多动态结果的完整形态只在半译后才出现，若只拿前缀片段去查模板会漏掉尾巴，残留中英混排。
  function resolveEnFullCandidate(full) {
    var t = String(full || '').trim();
    if (!t || !HAS_CJK_RE.test(t)) return null;
    var r = pickEn(t);
    if (r && !HAS_CJK_RE.test(r)) return r;
    var p = applyEnPatterns(t);
    if (p) return p;
    return null;
  }
  var PREFIX_CJK_RE = /[\u4e00-\u9fff]/;
  // 返回文本最长的、可作为前缀命中的键（文本以该键开头，含"文本节点恰等于该键"的孤立标签形态）；无则 null
  // 边界守卫（2026-09-30）：命中键后若**紧跟汉字** ⇒ 该键只是更长中文词的开头（"质量分数"里的"质量"、
  // "时间管理"里的"时间"），它不是标签，必须跳过，否则把词劈成两半产出 "Mass分数" / "Time 管理"。
  // 只有键后是空白/数字/拉丁/标点/串尾才算真标签边界。副作用为零：真正完整的译文键后必是边界，
  // 恒不被拦（全站实测 541 例半译串因此转为干净中文残留，无一处正确译文被丢）。
  function longestPrefixKey(text) {
    if (!EN_PREFIX_KEYS || !text) return null;
    for (var i = 0; i < EN_PREFIX_KEYS.length; i++) {
      var k = EN_PREFIX_KEYS[i];
      if (text.length < k.length || text.indexOf(k) !== 0) continue;
      if (text.length > k.length && PREFIX_CJK_RE.test(text.charAt(k.length))) continue;
      return k;
    }
    return null;
  }
  // 子串级前缀匹配（全量）：把文本「任意位置」出现的所有「带全角冒号：的标签键」一次性译掉。
  // 双语混合结果串如 "Asset-liability ratio:55% | 流动比率：1.8 | 收入：5000万 | 净利润率：12%"
  // 里多个中文标签分散在中间，单次只替一个键会漏掉其余 ⇒ 这里循环替到无可替为止，变量值原样保留。
  // 只匹配以 "：" 结尾的键 ⇒ 天然是「标签：」形态，正文叙述极少用全角冒号紧跟中文值，误伤概率极低；
  // 英文译文用半角 ":" 不含全角冒号 ⇒ 替换结果不会再被同一键命中，循环必然收敛（另加 guard 兜底）。
  // 普通不带冒号的前缀键仍只走 longestPrefixKey 的开头匹配，不受影响。
  // 边界守卫（2026-09-30）：命中的「…：」若**前一位仍是汉字** ⇒ 它只是更长中文词的尾巴
  // （"网度换算："里的"换算："、"水溶液沸点判定："里的"判定："），跳过该处命中，否则同样劈词。
  function replaceColonLabelsAll(text) {
    if (!EN_PREFIX_KEYS || !text) return null;
    var out = text, changed = false, guard = 0;
    while (guard++ < 40) {
      var hit = null, at = -1;
      for (var i = 0; i < EN_PREFIX_KEYS.length; i++) {
        var k = EN_PREFIX_KEYS[i];
        if (k.charAt(k.length - 1) !== '：') continue;
        var p = out.indexOf(k);
        while (p > 0 && PREFIX_CJK_RE.test(out.charAt(p - 1))) p = out.indexOf(k, p + 1);
        if (p >= 0) { hit = k; at = p; break; }
      }
      if (!hit) break;
      out = out.slice(0, at) + EN_PREFIX[hit] + out.slice(at + hit.length);
      changed = true;
    }
    return changed ? out : null;
  }

  function loadEnIndex(ind) {
    if (EN_INDEX[ind]) return Promise.resolve(EN_INDEX[ind]);
    if (!window.fetch) { EN_INDEX[ind] = EN_EMPTY_SET; return Promise.resolve(EN_EMPTY_SET); }
    return fetch(sharedI18nUrl('en/' + ind + '/_index.json'))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        EN_INDEX[ind] = new Set((d && d.tools) || []);
        return EN_INDEX[ind];
      })
      .catch(function () { EN_INDEX[ind] = EN_EMPTY_SET; return EN_EMPTY_SET; });
  }

  function loadEnDict(ind, slug) {
    loadEnCommon();       // 全局通用层随之加载（独立于本工具是否已有字典）
    loadEnPrefix();       // 前缀标签层随之加载（覆盖"标签+变量"动态结果串）
    loadEnPatterns();     // 正则模板层随之加载（覆盖"固定模板+动态数值"结果串）
    if (!ind || !slug || !window.fetch) return;
    var key = ind + '/' + slug;
    if (EN_KEY === key) return;      // 已加载 / 加载中，避免重复请求
    EN_KEY = key;
    loadEnIndex(ind).then(function (set) {
      if (!set || !set.has(slug)) return;
      fetch(sharedI18nUrl('en/' + ind + '/' + slug + '.json'), { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || !d.map) return;
          EN_DICT = d.map;
          if (isEnglish()) applyChrome();   // 重跑全流程 ⇒ 第三层依旧最后落地
          try { window.dispatchEvent(new Event('toolbox:dictready')); } catch (e) {}
        })
        .catch(function () { /* 字典缺失：忽略，回退既有机制 */ });
    });
  }

  // 语言切换器内部（简体中文/繁體中文/English 等语言名）按惯例用本语言显示，不翻译
  function isExcludedEl(el) {
    var c = el;
    while (c && c.nodeName && c.nodeName.toLowerCase() !== 'body') {
      var cls = (c.getAttribute && c.getAttribute('class')) || '';
      if (/(^|\s)lang-switcher(\s|$)/.test(cls)) return true;
      // 训练刺激物（汉字/颜色名/序列词等内容数据）须原样保留，不得被运行时 i18n 翻译：
      // 元素或其任一祖先带 data-i18n-ignore 属性、或 class 含 no-i18n 即整棵子树豁免。
      if ((c.getAttribute && c.getAttribute('data-i18n-ignore') !== null) || /(^|\s)no-i18n(\s|$)/.test(cls)) return true;
      c = c.parentNode;
    }
    return false;
  }

  function restoreEn() {
    for (var i = 0; i < EN_ORIG.length; i++) {
      var it = EN_ORIG[i];
      if (it.node) { if (it.node.parentNode) it.node.nodeValue = it.orig; }
      else if (it.el && it.attr) { if (it.el.parentNode) it.el.setAttribute(it.attr, it.orig); }
      else if (it.el && it.html !== undefined) { it.el.innerHTML = it.html; }
      else if (it.el) { it.el.textContent = it.orig; }
    }
    EN_ORIG = [];
  }

  // 查表：per-tool 字典优先（更具体），全局通用层兜底；BODY_PHRASE_MAP 全局正文短语表作最终兜底。
  // 【修复 2026-10-22】旧 pickEn 仅查 EN_DICT/EN_COMMON，导致动态增量翻译（MutationObserver 的
  // dynTranslateNode 与 applyEnDict(b) 文本节点分支）命中不了 BODY_PHRASE_MAP 的全局译文 ——
  // 运行时注入的相关工具标题「🔗 相关工具」、结果区「导出 CSV」、deep-dive「📚 深度解析…」等
  // 独立文本节点永远残留中文。现补 BODY_PHRASE_MAP 兜底：exact 命中即译，动态/静态路径一致收敛、零回环。
  function pickEn(key) {
    if (EN_DICT && EN_DICT[key]) return EN_DICT[key];
    if (EN_COMMON && EN_COMMON[key]) return EN_COMMON[key];
    if (BODY_PHRASE_MAP && BODY_PHRASE_MAP.hasOwnProperty(key)) return BODY_PHRASE_MAP[key];
    return pickEnComposite(key);
  }

  // ---- 组合键兜底（2026-12-14）----
  // 结果标签常由 JS 拼成「标签 + 单位」「标签 + 拉丁缩写」：`年摊销额 (元)`、`现金转换周期 CCC (天)`、
  // `偿债保障倍数 DSCR`。这类整串永远查不到表（单位随下拉变化 ⇒ 组合无穷），此前只能逐页硬编码。
  // 现按两条规则还原：① 剥掉尾部的 `(单位)`，单位走小词表；② 剥掉尾部拉丁缩写（CCC/DPO/%），
  // 命中基础词后原样拼回。仅在整串未命中时触发，不影响既有精确键；基础词查不到即返回 null（不猜）。
  var EN_UNIT = {
    '元': 'CNY', '万元': '10k CNY', '亿元': '100M CNY', '千元': 'k CNY',
    '天': 'days', '日': 'days', '月': 'months', '年': 'years', '周': 'weeks', '小时': 'hrs', '分钟': 'min', '秒': 's',
    '次/年': 'times/yr', '次/月': 'times/mo', '次': 'times', '%': '%',
    '米': 'm', '千米': 'km', '厘米': 'cm', '毫米': 'mm', '平方米': 'm²', '立方米': 'm³',
    '千克': 'kg', '克': 'g', '吨': 't', '升': 'L', '毫升': 'mL',
    '个': 'pcs', '件': 'pcs', '人': 'people', '人/天': 'person-days', '人/月': 'person-months',
    '页': 'pages', '字': 'chars', '行': 'lines', '笔': 'entries', '项': 'items'
  };
  function pickExact(key) {
    if (EN_DICT && EN_DICT[key]) return EN_DICT[key];
    if (EN_COMMON && EN_COMMON[key]) return EN_COMMON[key];
    if (BODY_PHRASE_MAP && BODY_PHRASE_MAP.hasOwnProperty(key)) return BODY_PHRASE_MAP[key];
    return null;
  }
  function pickEnComposite(key) {
    var base = key, unit = '';
    var mu = /^(.+?)\s*[(（]([^()（）]{1,10})[)）]$/.exec(key);
    if (mu) { base = mu[1]; unit = mu[2]; }
    // 单位必须在小词表内才肯拼（未知单位原样返回中文 ⇒ 不接这个活，交给字典）
    if (unit && !EN_UNIT[unit]) return null;
    if (!HAS_CJK_RE.test(base)) {
      // 纯拉丁标签 + 单位（`EBIT (万元)`）：只译单位，标签原样保留
      return unit ? base + ' (' + EN_UNIT[unit] + ')' : null;
    }
    var hit = pickExact(base);
    var tail = '';
    if (!hit) {
      // 尾部拉丁缩写（CCC / DPO / DSCR / EBIT / WC / ROI…）不参与查表，命中后原样拼回
      var mt = /^(.+?)\s+([A-Za-z][A-Za-z0-9/%\-]{0,10})$/.exec(base);
      if (mt) {
        hit = pickExact(mt[1]);
        if (hit) tail = ' ' + mt[2];
      }
    }
    if (!hit) return null;
    var out = hit + tail;
    if (unit) out += ' (' + EN_UNIT[unit] + ')';
    return out;
  }
  // 供 canvas / data-labels 等非 DOM 文本复用同一套字典（未加载或未命中返回 null）
  window.__tbEnLookup = pickEn;

  // ---- 纯中文标点节点：字符级转换 ----
  // 中文标点常以「孤立文本节点」出现（如 <b>加密</b>：<code>x</code> 的「：」、<code>x</code>。</p> 的「。」），
  // 且存在组合形态（「）。」「），」…）无法用全等查表穷举 ⇒ 对「整节点仅由中文标点构成」的节点按字符映射。
  // 判据严格（不含字母/数字/汉字），因此绝不会触碰正文文字，零误伤。
  var PUNCT_CHAR = {
    '：': ': ', '，': ', ', '、': ', ', '；': '; ', '。': '.',
    '！': '!', '？': '?', '）': ')', '（': '(', '「': '"', '」': '"'
  };
  var PUNCT_HAS_RE = /[\u3002\uFF0C\u3001\uFF1B\uFF1A\uFF01\uFF1F\u300C\u300D\uFF08\uFF09]/;
  var HAS_CJK_RE = /[\u4e00-\u9fff]/;
  // 数据内容容器（JSON / CSV / 代码块 / 隐藏双语层）：其文本里的全角标点属于用户数据，
  // 一律不得转换（如 JSON 字符串值里的「，」、代码示例里的「（）。」）。
  var DATA_TAG = { PRE: 1, CODE: 1, TEXTAREA: 1, SCRIPT: 1, STYLE: 1, NOSCRIPT: 1 };
  var DATA_CLS_RE = /(^|\s)(t-zh|output-pre|code-block|code-output-body|code-output-wrap|json-view|raw-output)(\s|$)/;
  function isDataCtx(el) {
    var c = el;
    while (c && c.nodeType === 1) {
      if (DATA_TAG[(c.nodeName || '').toUpperCase()]) return true;
      var cls = (c.getAttribute && c.getAttribute('class')) || '';
      if (cls && DATA_CLS_RE.test(cls)) return true;
      c = c.parentNode;
    }
    return false;
  }
  // 2026-11-05：判据由「相邻字符是数字/正负号/小数点」改为「左右完整 token 均为纯数字」。
  // 旧判据过宽：`0.06、300rpm` 右邻字符是 `3` 也会保留全角，导致 15 页回归。
  // 新判据：token = 以空白或全角分隔符为界的连续片段；两侧都必须是纯数字（可带正负号/小数）才判为数据。
  var NUM_TOKEN_RE = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;
  function isNumericSep(s, i) {
    var j = i - 1;
    while (j >= 0 && /\s/.test(s.charAt(j))) j--;
    var start = j;
    while (start >= 0 && !/[\s，；、]/.test(s.charAt(start))) start--;
    var left = s.slice(start + 1, j + 1);
    var k = i + 1;
    while (k < s.length && /\s/.test(s.charAt(k))) k++;
    var end = k;
    while (end < s.length && !/[\s，；、]/.test(s.charAt(end))) end++;
    var right = s.slice(k, end);
    return NUM_TOKEN_RE.test(left) && NUM_TOKEN_RE.test(right);
  }
  function convertPunct(s, el) {
    // 含中文标点、且不含任何汉字 ⇒ 视为「标点载体节点」（可能夹带数字/代码，如 “=65、”“=97）。”“：”）。
    // 含汉字的节点一律不碰，由 per-tool 字典按整句翻译。
    // 2026-11-05：旧判据漏掉「全角标点 + 拉丁/数字混排」（“（MB）”“Sample text （16px）”），
    // 现对「无汉字」节点一律按字符映射转换；数据容器由 isDataCtx 排除，避免把用户数据的全角逗号转掉。
    if (!PUNCT_HAS_RE.test(s) || HAS_CJK_RE.test(s)) return null;
    if (el && isDataCtx(el)) return null;
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      // 数据分隔符保护（2026-11-05）：全角「，」「；」「、」左右（跳过空白）都是数字/正负号/小数点时，
      // 它是列表分隔符而非文案标点（与 common.js::isListInput 的列表分隔符口径同源），必须保留全角。
      // 逐字符判定 ⇒ 覆盖复合数据行（「key 1，2，3 · input …」），也不误伤「=65、=97」这类文案枚举。
      if ((c === '\uFF0C' || c === '\uFF1B' || c === '\u3001') && isNumericSep(s, i)) { out += c; continue; }
      out += PUNCT_CHAR[c] || c;
    }
    return out === s ? null : out;
  }

  // 译文尾部的人民币单位兜底（2026-12-15）：页面常按「标签：值 + ' 元'」拼接结果串，
  // 标签走字典译成英文后数字后面仍挂中文单位（"Total interest:7572.26 元"）。这里只处理
  // 「数字 + 元/万元/亿元」且译文中确有汉字的情形 ⇒ 绝不会把整句英文或用户数据改坏。
  var UNIT_RE_1 = /(\d[\d,.]*)\s*亿元/g;
  var UNIT_RE_2 = /(\d[\d,.]*)\s*万元/g;
  var UNIT_RE_3 = /(\d[\d,.]*)\s*元/g;
  function polishUnitSuffix(s) {
    if (!s || !HAS_CJK_RE.test(s)) return s;
    return String(s)
      .replace(UNIT_RE_1, '$1 × 100M CNY')
      .replace(UNIT_RE_2, '$1 × 10k CNY')
      .replace(UNIT_RE_3, '$1 CNY');
  }

  function applyEnDict(isZh) {
    restoreEn();
    if (isZh || (!EN_DICT && !EN_COMMON)) { stopDynObserver(); return; }

    // (a) [data-zh]：英文态下静态文本已是构建期预渲染的英文，中文原文保存在 data-zh
    var dzs = document.querySelectorAll('[data-zh]');
    for (var i = 0; i < dzs.length; i++) {
      if (dzs[i].children && dzs[i].children.length) {   // 只处理纯文本元素，不动结构；HTML 级还原的公式表格单独回填
        if (dzs[i].__tbEnHtml !== undefined && dzs[i].innerHTML !== dzs[i].__tbEnHtml) {
          EN_ORIG.push({ el: dzs[i], html: dzs[i].__tbEnHtml });
          dzs[i].innerHTML = dzs[i].__tbEnHtml;
        }
        continue;
      }
      var zh = dzs[i].getAttribute('data-zh');
      if (!zh) continue;
      var tr = pickEn(zh);
      if (!tr) tr = dzs[i].__tbEnStatic; // 中文态还原前缓存的构建期英文，词典未命中时回退，防 EN 态退化成中文
      if (!tr || tr === dzs[i].textContent) continue;
      EN_ORIG.push({ el: dzs[i], orig: dzs[i].textContent });
      dzs[i].textContent = tr;
    }

    // (b) 可见文本节点级替换（保留 DOM 结构与内链）
    var root = document.body || document.documentElement;
    var NF = window.NodeFilter;
    if (!root || !document.createTreeWalker || !NF) return;
    var walker = document.createTreeWalker(root, NF.SHOW_TEXT, null, false);
    var n;
    while ((n = walker.nextNode())) {
      var parent = n.parentNode;
      if (!parent) continue;
      if (isExcludedEl(parent)) continue;
      var tag = (parent.nodeName || '').toUpperCase();
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') continue;
      var raw = n.nodeValue;
      if (!raw) continue;
      var k = raw.trim();
      if (!k) continue;
      var matchedKey = k;
      var en = pickEn(k);
      if (!en) {
        // ① 全量替换：把串中「任意位置」的所有「标签：」片段一次译清（含串首标签 + 中间多标签的
        //    双语混合结果串）。必须排在 longestPrefixKey 之前 —— 否则串首恰为已知标签时会走串首
        //    单次分支，只译第一个、漏掉串中其余标签。
        var all = replaceColonLabelsAll(k);
        if (all) { en = all; }
        else {
          // ② 非冒号前缀标签（149 条短标签）仅在串首命中
          var pf = longestPrefixKey(k);
          if (pf) { matchedKey = pf; en = EN_PREFIX[pf]; }
        }
      }
      if (en) {
        var idx0 = raw.indexOf(matchedKey);
        var fCand = idx0 >= 0 ? raw.slice(0, idx0) + en + raw.slice(idx0 + matchedKey.length) : null;
        if (fCand && HAS_CJK_RE.test(fCand)) {
          var fTr = resolveEnFullCandidate(fCand);
          if (fTr) { en = fTr; matchedKey = k; }
        }
      }
      if (en && HAS_CJK_RE.test(en)) {
        var en2 = pickEn(en);
        if (en2) { en = en2; matchedKey = k; }
      }
      if (!en || HAS_CJK_RE.test(en)) {
        var apat = applyEnPatterns(en || k);
        if (apat) { en = apat; matchedKey = k; }
      }
      if (!en) en = convertPunct(k, parent);
      // ③ 「数字 + 单位/量词」：静态首屏就渲染好的结果值（如 <strong>30,000.00 元</strong>）
      //    此前只有动态节点的增量翻译会走这条规则，首次全量扫描漏掉 ⇒ 英文态数值恒带中文单位。
      //    translateNumUnits 只在整串可完全英文化时返回，不会把中文长句截半，安全。
      if (!en) en = translateNumUnits(k);
      if (!en || en === k) continue;
      en = polishUnitSuffix(en);
      var idx = raw.indexOf(matchedKey);
      EN_ORIG.push({ node: n, orig: raw });
      // 前缀/子串替换后仍可能残留「英文 + 全角标点」（如 EN_PREFIX "示例文字"→"Sample text "
      // 之后尾巴还挂着「（16px）」）。对最终值再做一次无汉字标点转换，数据容器由 isDataCtx 排除。
      var nv = raw.slice(0, idx) + en + raw.slice(idx + matchedKey.length);
      var cv = convertPunct(nv, parent);
      n.nodeValue = cv || nv;
    }

    // (c) 元素属性翻译（placeholder / title / aria-label / alt）：属性不是文本节点，
    // 文本节点级替换（(b)）与 translateGenericUI（el.textContent）都碰不到，
    // 此前全站英文态这些属性里的汉字永远不翻译（最典型：输入框 placeholder、面包屑 nav aria-label）。
    // 与 (b) 共用同一套 per-tool 字典 + 全局 _common 兜底，精确匹配才替换 ⇒ 零误伤；
    // 原文存入 EN_ORIG，中文态精确还原。不翻译 value（表单控件逻辑值，如分隔符 "," 不能动）。
    var ATTR_KEYS = ['placeholder', 'title', 'aria-label', 'alt'];
    var attrEls = document.querySelectorAll('[placeholder],[title],[aria-label],[alt]');
    for (var ai = 0; ai < attrEls.length; ai++) {
      var ae = attrEls[ai];
      if (isExcludedEl(ae)) continue;
      for (var ak = 0; ak < ATTR_KEYS.length; ak++) {
        var aName = ATTR_KEYS[ak];
        var aVal = ae.getAttribute(aName);
        if (!aVal) continue;
        var aValT = aVal.trim();
        var aMatched = aValT;
        var aTr = pickEn(aValT);
        if (!aTr) {
          // ① 全量替换「标签：」片段（title="五险一金: ¥4,500.00" 等「标签+值」），值原样保留
          var aAll = replaceColonLabelsAll(aValT);
          if (aAll) aTr = aAll;
          else {
            // ② 非冒号前缀标签仅在串首命中
            var apf = longestPrefixKey(aValT);
            if (apf) { aMatched = apf; aTr = EN_PREFIX[apf]; }
          }
        }
        if (aTr) {
          var ai0 = aValT.indexOf(aMatched);
          var aFull = ai0 >= 0 ? aValT.slice(0, ai0) + aTr + aValT.slice(ai0 + aMatched.length) : aTr;
          if (HAS_CJK_RE.test(aFull)) {
            var aFTr = resolveEnFullCandidate(aFull);
            if (aFTr) { aTr = aFTr; aMatched = aValT; }
            else aTr = aFull;
          } else aTr = aFull;
        }
        if (aTr && HAS_CJK_RE.test(aTr)) {
          var aTr2 = pickEn(aTr);
          if (aTr2) aTr = aTr2;
        }
        if (!aTr || HAS_CJK_RE.test(aTr)) {
          var apat2 = applyEnPatterns(aTr || aValT);
          if (apat2) aTr = apat2;
        }
        // 示例占位符「如：1.2」/「如 10」等：通用模板译成 e.g. 1.2，避免每个工具单独补字典。
        if (!aTr && aName === 'placeholder' && /^如[：:]?\s*/.test(aValT)) {
          var aEgRest = aValT.replace(/^如[：:]?\s*/, '');
          if (aEgRest && !HAS_CJK_RE.test(aEgRest)) aTr = 'e.g. ' + aEgRest;
        }
        if (aTr) { var __tbAttrP = convertPunct(aTr); if (__tbAttrP) aTr = __tbAttrP; }
        if (!aTr || aTr === aVal) continue;
        EN_ORIG.push({ el: ae, attr: aName, orig: aVal });
        ae.setAttribute(aName, aTr);
      }
    }
    // 代码示例里的「复制」小按钮常位于 data-i18n-ignore 容器内（示例代码块本身不能翻），
    // 单独处理按钮文案，避免英文态残留「复制」。
    try {
      var __cbs = document.querySelectorAll('.copy-btn');
      for (var __ci = 0; __ci < __cbs.length; __ci++) {
        var __cb = __cbs[__ci];
        if ((__cb.textContent || '').trim() === '复制') {
          EN_ORIG.push({ el: __cb, orig: '复制' });
          __cb.textContent = 'Copy';
        }
      }
    } catch (e) {}

    // 静态说明/公式区残留全角标点清理：英文词典先把中文句译成英文，但模板/数字单位
    // 规则可能保留句末「。」（如「... days。」）。此处仅处理无汉字节点，不动用户数据。
    if (!isZh) {
      try {
        var __np = document.querySelectorAll('.tool-notes, .tool-notes li, .formula-eq');
        for (var ni = 0; ni < __np.length; ni++) {
          var __host = __np[ni];
          var __walk = function (nd) {
            if (!nd) return;
            for (var ci = 0; ci < nd.childNodes.length; ci++) {
              var ch = nd.childNodes[ci];
              if (ch.nodeType === 3) {
                var v0 = ch.nodeValue || '';
                if (v0 && PUNCT_HAS_RE.test(v0) && !HAS_CJK_RE.test(v0)) {
                  var cvn = convertPunct(v0, __host);
                  if (cvn && cvn !== v0) { EN_ORIG.push({ node: ch, orig: v0 }); ch.nodeValue = cvn; }
                }
              } else if (ch.nodeType === 1) __walk(ch);
            }
          };
          __walk(__host);
        }
      } catch (e) {}
    }

    // (d) 开启动态节点增量翻译：覆盖「本次全量扫描之后才插入」的内容
    startDynObserver();
  }

  // ---- (d) 动态节点增量翻译（MutationObserver）----
  // 站点大量内容是「翻译被执行之后才注入 DOM」的：tool-page-runtime 的「复制结果/导出 TXT」
  // 按钮、工具页内联 JS 渲染的结果标签与预设名、hot 组件后续重绘等。(a)(b)(c) 是一次性全量扫描，
  // 结构上覆盖不到后插入的节点 ⇒ 英文态长期残留中文，且字典里其实有译文也白搭。
  // 这里在英文态下对新增节点做增量翻译，复用同一套字典 / 同一套排除规则 / 同一个 EN_ORIG：
  //   · 译好的节点再次进来时 pickEn 不命中 ⇒ 自然收敛，不会自我循环放大；
  //   · applying 抑制位挡掉「我们自己的写入」触发的二次回调；
  //   · 切回中文时 stopDynObserver + restoreEn 逐项精确还原，与静态还原口径一致。
  var ATTR_KEYS_DYN = ['placeholder', 'title', 'aria-label', 'alt'];
  var dynObs = null;
  var dynApplying = false;
  // 抑制窗口内到达的记录先入队，解锁后再处理。此前是「直接丢弃」：一次异步入链里
  // （如页面先渲染历史表、再在 Promise 回调里 innerHTML 写结果表）后到的批量插入会被
  // 静默跳过且永不重来 —— 英文态下结果区整块残留中文（calc-10 的「算法/哈希值」即此因）。
  var dynPending = [];

  function processDynRecords(records) {
    if (dynApplying) {
      for (var i = 0; i < records.length; i++) dynPending.push(records[i]);
      return;
    }
    dynApplying = true;
    try {
      for (var j = 0; j < records.length; j++) {
        var rec = records[j];
        var added = rec.addedNodes;
        if (added && added.length) {
          for (var k = 0; k < added.length; k++) dynTranslateSubtree(added[k]);
        }
        if (rec.type === 'attributes' && rec.target) dynTranslateNode(rec.target);
      }
    } catch (e) { /* 单个节点异常不影响整页翻译 */ }
    // MutationObserver 回调是微任务，这里放到下一个宏任务再解锁。
    // 注意：解锁必须把抑制窗口内积压的记录补跑一遍，不能丢。
    setTimeout(function () {
      dynApplying = false;
      if (dynPending.length) {
        var q = dynPending;
        dynPending = [];
        processDynRecords(q);
      }
    }, 0);
  }

  // 受控「数字 + 量词」翻译：仅当整节点可完全英文化时返回译文；否则返回 ''，交回词典/前缀层。
  // 保留整节点原文（EN_ORIG），切回中文可精确还原。
  var EN_NUM_UNITS = [
    [/Concentration\s*([\d.]+)%\s*的溶液。/g, 'A $1% solution.'],
    [/（与 g\/L 数值相等）/g, ' (numerically equal to g/L)'],
    [/（倍）/g, ' (×)'],
    [/可直接补原液，也可先排出旧液再补等量原液以保持总容量。/g, 'you can add stock directly, or drain old solution first and then add the same amount of stock to keep the total volume.'],
    [/恒容置换是「先排\s*([\d.]+)\s*L、再补\s*([\d.]+)\s*L」，不是直接补加量；直接补加会把总容量改为\s*([\d.]+)\s*L。/g, 'Constant-volume exchange means "drain $1 L, then add $2 L", not the direct top-up amount; a direct top-up would change the total volume to $3 L.'],
    [/配气比例 = 高纯气\s*([\d.]+)%\s*: 稀释气\s*([\d.]+)%/g, 'gas mix ratio = high-purity gas $1% : diluent $2%'],
    [/正向进行 \(Q/g, 'Proceeds forward (Q'],
    [/([\d.]+)%过蚀刻/g, '$1% over-etch'],
    [/([\d.]+)%（偏高）/g, '$1% (high)'],
        [/([\d.]+)\s*Hz（偏高）/g, '$1 Hz (sharp)'],
    [/([\d.]+)\s*Hz（偏低）/g, '$1 Hz (flat)'],
    [/([\d.]+)\s*Hz（偏高音分/g, '$1 Hz (sharp, cents'],
    [/注册地：/g, 'Registration region: '],
    [/离线库机构：/g, 'Offline institution: '],
    [/机构代码：/g, 'Institution code: '],
    [/前\s*(\d+)\s*位：/g, 'First $1 digits: '],
    [/机构前缀（(\d+)\s*位，离线库参考）：/g, 'Institution prefix ($1 digits, offline reference): '],
    [/第\s*(\d+)\s*位\s*(\d+)\s*-\s*/g, 'Digit $1: $2 - '],
    [/(\d+)\s*字符（应为\s*(\d+)）/g, '$1 characters (expected $2)'],
    [/(\d+)\s*位（应为\s*(\d+)）/g, '$1 digits (expected $2)'],
    [/(\d+)\s*字符（(\d+)\s*或\s*(\d+)）/g, '$1 characters ($2 or $3)'],
    [/(\d+)\s*位数字/g, '$1 digits'],
    [/(\d+)\s*个字符/g, '$1 characters'],
    [/(\d+)\s*字符/g, '$1 characters'],
    [/(\d+)\s*字节/g, '$1 bytes'],
    [/(\d+)\s*位/g, '$1 digits'],
    [/(\d+)\s*行/g, '$1 lines'],
    [/(\d+)\s*页/g, '$1 pages'],
    [/(\d+)\s*帧/g, '$1 frames'],
    [/(\d+)\s*次/g, '$1 times'],
    [/(\d+)\s*天/g, '$1 days'],
    [/(\d+)\s*年/g, '$1 years'],
    [/(\d+)\s*个月/g, '$1 months'],
    [/(\d+)\s*小时/g, '$1 hours'],
    [/(\d+)\s*分钟/g, '$1 minutes'],
    [/(\d+)\s*秒/g, '$1 seconds'],
    [/（应为\s*(\d+)）/g, ' (expected $1)'],
    [/（(\d+)\s*位）/g, ' ($1 digits)'],
    // 纯「数字 + 量词」短串（结果卡里的 "13个尺寸"、"300 人"、"100.00 元 / 1,000 件"）。
    // translateNumUnits 只在整串已无汉字时才返回，因此这里可以放心收量词，不会产出中英混排。
    [/(\d[\d,.]*)\s*亿元/g, '$1 × 100M CNY'],
    [/(\d[\d,.]+)\s*万(?!元|次|人|件|份|张|条|项|个)/g, function(m, n){ var v = parseFloat(String(n).replace(/,/g, '')) * 10000; return isFinite(v) ? Math.round(v).toLocaleString('en-US') : m; }],
    [/(\d[\d,.]*)\s*万元/g, '$1 × 10k CNY'],
    [/(\d[\d,.]*)\s*元/g, '$1 CNY'],
    // 「（77.8 分）」评分、「250.00 单位」等结果值：整串可完全英文化时才生效
    [/（(\d[\d,.]*)\s*分）/g, '($1 pts)'],
    [/^(\d[\d,.]*)\s*单位$/g, '$1 units'],
    [/(\d[\d,.]*)\s*个尺寸/g, '$1 sizes'],
    [/(\d[\d,.]*)\s*尺寸/g, '$1 sizes'],
    [/(\d[\d,.]*)\s*个/g, '$1 pcs'],
    [/(\d[\d,.]*)\s*人/g, '$1 people'],
    [/(\d[\d,.]*)\s*件/g, '$1 pcs'],
    [/(\d[\d,.]*)\s*份/g, '$1 copies'],
    [/(\d[\d,.]*)\s*张/g, '$1 items'],
    [/(\d[\d,.]*)\s*条/g, '$1 items'],
    [/(\d[\d,.]*)\s*项/g, '$1 items'],
    [/(\d[\d,.]*)\s*字/g, '$1 chars'],
    // 「¥4.00 / 点击」「¥100.00 / 千次展示」这类「金额 + 中文计价口径」尾巴（数值每次输入都变，
    // 只能按「/ 单位」形态识别）。仅在整串已无其它汉字时生效。
    [/(\/\s*)千次展示/g, '$11k impressions'],
    [/(\/\s*)点击/g, '$1click'],
    [/(\/\s*)转化/g, '$1conversion'],
    [/(\/\s*)人/g, '$1person'],
    [/(\/\s*)件/g, '$1pc'],
    // 「第 3 周」「770 kcal/日」「橄榄油≥4勺」这类进度轴/剂量标签（数值随输入变化）
    // 金融结果行里的「金额 + 计价口径」组合（单利表、股价、租金等）
    [/累计利息\s*([\d,.]+)\s*CNY，本利和\s*([\d,.]+)\s*CNY/g, 'cumulative interest $1 CNY; balance $2 CNY'],
    [/(\d[\d,.]*)\s*元\/股/g, '$1 CNY/share'],
    [/(\d[\d,.]*)\s*元\/月/g, '$1 CNY/month'],
    [/空置\s*(\d+)\s*个月/g, '$1 vacant months'],
    // 「第 3 期」「25 期」这类期序/期数标签（数值随输入变化）
    [/第\s*(\d+)\s*期/g, 'Period $1'],
    [/(\d[\d,.]*)\s*期(?![间末中])/g, '$1 periods'],
    [/第\s*(\d+)\s*周/g, 'Week $1'],
    [/kcal\/日/g, 'kcal/day'],
    [/(\d[\d,.]*)\s*勺/g, '$1 tbsp'],
    [/(\d[\d,.]*)\s*倍/g, '$1x'],
    // 数学/组合类结果行的括号后缀（前缀是随输入的数值，只能按后缀识别）
    [/（对比，精确整数；n 小于 r 时 0）/g, ' (for comparison; exact integer; 0 when n < r)'],
    [/（对比，精确整数）/g, ' (for comparison; exact integer)'],
    [/（精确整数）/g, ' (exact integer)'],
    [/（科学计数）/g, ' (scientific notation)'],
    [/（12 个底）/g, ' (12 bases)'],
    [/（a、b 均非零时）/g, ' (when both a and b are non-zero)'],
    [/（n 小于 r 时 0）/g, ' (0 when n < r)'],
    [/\(精确整数\)/g, ' (exact integer)'],
    [/\(科学计数\)/g, ' (scientific notation)'],
    [/(\d[\d,()]*)\s*排列数/g, '$1 permutations'],
    [/(\d[\d,()]*)\s*组合数/g, '$1 combinations'],
    [/^(\d+)\s*的判定$/g, 'Primality check for $1'],
  ];
  function translateNumUnits(s) {
    var t = String(s || '');
    for (var i = 0; i < EN_NUM_UNITS.length; i++) t = t.replace(EN_NUM_UNITS[i][0], EN_NUM_UNITS[i][1]);
    return /[\u3400-\u9fff]/.test(t) ? '' : (t === s ? '' : t);
  }

  function dynTranslateNode(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      var parent = node.parentNode;
      if (!parent) return;
      var tg = (parent.nodeName || '').toUpperCase();
      if (tg === 'SCRIPT' || tg === 'STYLE' || tg === 'NOSCRIPT') return;
      if (parent.classList && parent.classList.contains('copy-btn')) {
        var __cbv = node.nodeValue;
        if (__cbv && __cbv.trim() === '复制') { EN_ORIG.push({ node: node, orig: __cbv }); node.nodeValue = __cbv.replace('复制', 'Copy'); return; }
      }
      // 历史记录摘要是「字段 值 · 字段 值 · Result <结果文本>」的复合串，整串无法精确命中字典；
      // 按 " · " 切段（保留原分隔），对最后的结果段逐段查字典/守卫正则，中文提示即可同步英文化。
      if (parent.closest && parent.closest('.tbk-history-body') && node.nodeValue && HAS_CJK_RE.test(node.nodeValue)) {
        var __hraw = node.nodeValue, __hsegs = __hraw.split(' · '), __hchg = false;
        for (var __hi = 0; __hi < __hsegs.length; __hi++) {
          var __hs = __hsegs[__hi];
          if (!HAS_CJK_RE.test(__hs)) continue;
          var __hm = __hs.match(/^(Result|结果)\s+([\s\S]+)$/);
          var __hc = __hm ? __hm[2] : __hs;
          var __htr = pickEn(__hc) || guardPhraseTr(__hc) || guardSubstrTr(__hc) || applyEnPatterns(__hc);
          if (__htr && !HAS_CJK_RE.test(__htr)) { __hsegs[__hi] = (__hm ? __hm[1] + ' ' : '') + __htr; __hchg = true; }
        }
        if (__hchg) { EN_ORIG.push({ node: node, orig: __hraw }); node.nodeValue = __hsegs.join(' · '); return; }
      }
      if (isExcludedEl(parent)) return;
      var raw = node.nodeValue;
      if (!raw) return;
      var key = raw.trim();
      if (!key) return;
      var matchedKey = key;
      var out = pickEn(key);
      if (!out) {
        // 全量替换优先（含串首标签 + 中间多标签），非冒号前缀标签兜底
        var all2 = replaceColonLabelsAll(key);
        if (all2) { out = all2; }
        else {
          var pf = longestPrefixKey(key);
          if (pf) { matchedKey = pf; out = EN_PREFIX[pf]; }
        }
      }
      if (!out) {
        out = guardPhraseTr(key);
      }
      if (!out) {
        out = guardSubstrTr(key);
      }
      if (!out) {
        // 动态结果标签也可能是「📊 平均速度」这类带图标文本；文本节点本身含 emoji 时
        // 精确查表落空，剥离前缀后用 core 查同一套字典，保留原 emoji。
        var dsp = stripEmojiPrefix(key);
        if (dsp.core && dsp.core !== key) {
          var dctr = pickEn(dsp.core);
          if (dctr) out = (dsp.prefix ? dsp.prefix + ' ' : '') + dctr;
        }
      }
      if (out) {
        var di0 = key.indexOf(matchedKey);
        var dfCand = di0 >= 0 ? key.slice(0, di0) + out + key.slice(di0 + matchedKey.length) : null;
        if (dfCand && HAS_CJK_RE.test(dfCand)) {
          var dfTr = resolveEnFullCandidate(dfCand);
          if (dfTr) { out = dfTr; matchedKey = key; }
        }
      }
      if (out && HAS_CJK_RE.test(out)) {
        var out2 = pickEn(out);
        if (out2) { out = out2; matchedKey = key; }
      }
      if (!out || HAS_CJK_RE.test(out)) {
        var dpat = applyEnPatterns(out || key);
        if (dpat) { out = dpat; matchedKey = key; }
      }
      if (!out) out = translateNumUnits(key);
      if (!out) out = patternPhraseTr(key);
      if (!out) out = convertPunct(key, parent);
      if (!out) {
        // GEN_UI_MAP 只被 translateGenericUI 全量扫描时使用，动态新增节点（如复制按钮改成
        // 「✅ 已复制」）不在扫描范围 ⇒ 英文态永久残留。这里对 UI 控件父元素补一次同源查表，
        // 仅限 BUTTON/LABEL/OPTION，避免误译结果数据单元格里的同名短词。
        var ptag = (parent.nodeName || '').toUpperCase();
        if (ptag === 'BUTTON' || ptag === 'LABEL' || ptag === 'OPTION') {
          var gsp = stripEmojiPrefix(key);
          var gtr = GEN_UI_MAP[key] || GEN_UI_MAP[gsp.core] || GEN_UI_MAP[gsp.core.replace(/\s+/g, '')];
          if (gtr) out = gsp.prefix ? (gsp.prefix + ' ' + gtr) : gtr;
        }
      }
      if (!out || out === key) return;
      out = polishUnitSuffix(out);
      var at = raw.indexOf(matchedKey);
      EN_ORIG.push({ node: node, orig: raw });
      var nv2 = raw.slice(0, at) + out + raw.slice(at + matchedKey.length);
      var cv2 = convertPunct(nv2, parent);
      node.nodeValue = cv2 || nv2;
      return;
    }
    if (node.nodeType !== 1) return;
    var tagName = (node.nodeName || '').toUpperCase();
    if (tagName === 'SCRIPT' || tagName === 'STYLE' || tagName === 'NOSCRIPT') return;
    if (isExcludedEl(node)) return;
    for (var i = 0; i < ATTR_KEYS_DYN.length; i++) {
      var an = ATTR_KEYS_DYN[i];
      var av = node.getAttribute(an);
      if (!av) continue;
      var avT = av.trim();
      var avMatched = avT;
      var tv = pickEn(avT);
      if (!tv) {
        var avAll = replaceColonLabelsAll(avT);
        if (avAll) tv = avAll;
        else {
          var avpf = longestPrefixKey(avT);
          if (avpf) { avMatched = avpf; tv = EN_PREFIX[avpf]; }
        }
      }
      if (tv) {
        var avi0 = avT.indexOf(avMatched);
        var avFull = avi0 >= 0 ? avT.slice(0, avi0) + tv + avT.slice(avi0 + avMatched.length) : tv;
        if (HAS_CJK_RE.test(avFull)) {
          var avFTr = resolveEnFullCandidate(avFull);
          if (avFTr) tv = avFTr;
          else tv = avFull;
        } else tv = avFull;
      }
      if (tv && HAS_CJK_RE.test(tv)) {
        var tv2 = pickEn(tv);
        if (tv2) tv = tv2;
      }
      if (!tv || HAS_CJK_RE.test(tv)) {
        var avpat = applyEnPatterns(tv || avT);
        if (avpat) tv = avpat;
      }
      if (tv) { var __tbDynAttrP = convertPunct(tv); if (__tbDynAttrP) tv = __tbDynAttrP; }
      if (!tv || tv === av) continue;
      EN_ORIG.push({ el: node, attr: an, orig: av });
      node.setAttribute(an, tv);
    }
  }

  function dynTranslateSubtree(node) {
    if (!node) return;
    dynTranslateNode(node);
    if (node.nodeType === 1 && node.childNodes) {
      // 子节点集合是 live 的，先快照再遍历，避免翻译时的写入造成索引漂移
      var kids = Array.prototype.slice.call(node.childNodes, 0);
      for (var i = 0; i < kids.length; i++) dynTranslateSubtree(kids[i]);
    }
  }

  function startDynObserver() {
    if (dynObs || typeof MutationObserver === 'undefined') return;
    var root = document.body || document.documentElement;
    if (!root) return;
    dynObs = new MutationObserver(function (records) {
      if (!isEnglish()) return;
      processDynRecords(records);
    });
    dynObs.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ATTR_KEYS_DYN
    });
  }

  function stopDynObserver() {
    if (!dynObs) return;
    dynObs.disconnect();
    dynObs = null;
    dynApplying = false;
    dynPending = [];
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  // 【事件目标 bug 修复 2026-09-29】i18n.js 的 set() 在 window 上 dispatch('toolbox:langchange')
  // （Event 默认不冒泡、target 为 window），挂在 document 上的监听器永远收不到 ⇒
  // 切换语言后 applyAll 从不触发，内容区停留原语言，用户必须手动刷新才生效（老板实测投诉）。
  // 修复：改挂 window，与 i18n.js 的派发目标一致（common.js 同事件也是 window 监听）。
  window.addEventListener('toolbox:langchange', onLangChange);
})();
