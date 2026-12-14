/*
 * guides-index-i18n.js — 指南中心页（guides/index.html）英文运行时
 * 依赖：js/i18n.js（提供 window.I18n）
 *
 * 为什么单独写：js/guide-i18n.js 对 index.html 直接 return（它按 <slug>.json 取逐页词典），
 * 而中心页是 3,277 张卡片的合集、正文全在页面里，没有逐页词典可查 ⇒ 英文态长期整页中文。
 *
 * 做法（与全站口径一致：英文态运行时替换，中文态零改动、页面不增重）：
 *  1) /i18n/guides/_index-en.json（scripts/gen_guides_index_en.py 生成，slug → 英文标题）替换卡片标题；
 *  2) 卡片里的中文摘要（li > span）在英文态隐藏，避免中英混排；
 *  3) /i18n/guides/_common.json 翻译 h1/h2/导语，并改写 title / og:title / description。
 */
(function () {
  'use strict';
  if (!window.I18n || !window.fetch) return;
  var I18n = window.I18n;

  if (!/\/guides\/(index\.html)?$/.test(location.pathname)) return;
  function isEn() { return I18n.get() === 'en-US'; }
  var MAP = null;
  var COMMON = null;
  var HEAD_DESC_EN = 'Practical guides for ToolBox high-frequency tools: scenarios, step-by-step use, tips and FAQs.';

  function getJSON(u) {
    return fetch(u, { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function setMeta(sel, attr, val) {
    var el = document.querySelector(sel);
    if (el && val) el.setAttribute(attr, val);
  }

  function translateHead() {
    var title = document.title || '';
    if (!/[\u4e00-\u9fff]/.test(title)) return;
    var base = title.replace(/\s*-\s*ToolBox\s*$/i, '').trim();
    var en = COMMON && COMMON[base];
    if (!en) return;
    document.title = en + ' - ToolBox';
    setMeta('meta[property="og:title"]', 'content', en + ' - ToolBox');
    setMeta('meta[name="twitter:title"]', 'content', en + ' - ToolBox');
    var d = document.querySelector('meta[name="description"]');
    if (d) {
      d.setAttribute('content', HEAD_DESC_EN);
      setMeta('meta[property="og:description"]', 'content', HEAD_DESC_EN);
      setMeta('meta[name="twitter:description"]', 'content', HEAD_DESC_EN);
    }
  }

  function translateChrome() {
    if (!COMMON) return;
    // 面包屑（首页 / 使用指南）与正文标题、导语统一按共享词典精确命中
    var nodes = document.querySelectorAll('.breadcrumb a, .breadcrumb span, main h1, main h2, main > p, main > div > p');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.children && el.children.length) continue;   // 只碰纯文本节点容器，不破坏内联标签
      var k = (el.textContent || '').trim();
      if (!k) continue;
      var en = COMMON[k];
      if (en) el.textContent = en;
    }
  }

  function translateCards() {
    if (!MAP) return;
    var links = document.querySelectorAll('main li a[href*="/guides/"]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      var m = /\/guides\/([a-z0-9\-]+)\.html/.exec(a.getAttribute('href') || '');
      if (!m) continue;
      var en = MAP[m[1]];
      if (en) a.textContent = en;
      var desc = a.parentNode ? a.parentNode.querySelector('span') : null;
      if (desc) desc.style.display = 'none';   // 中文摘要不参与英文态，避免中英混排
    }
  }

  function apply() {
    if (!isEn()) return;
    translateChrome();
    translateCards();
    translateHead();
  }

  function boot() {
    if (!isEn()) return;
    Promise.all([getJSON('/i18n/guides/_index-en.json'), getJSON('/i18n/guides/_common.json')])
      .then(function (res) {
        MAP = res[0] || {};
        COMMON = res[1] || {};
        apply();
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('toolbox:langchange', function () { apply(); });
})();