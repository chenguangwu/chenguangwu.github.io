/*
 * ToolBox 通用工具体验增强模块 (js/tool-ux.js)
 * 设计原则：纯前端、本地、零冲突、可幂等重复加载。
 * 不重复页面既有工具栏，只补齐页面间未统一的轻量增强：
 *   1) 对「确实没有」复制/下载工具栏的结果区，注入一个复制/下载操作条；
 *   2) 输入校验友好提示（focusout 时给出具体原因，不拦截页面逻辑）；
 *   3) 输入值 localStorage 持久化（仅回填用户空字段，不覆盖页面默认/示例）；
 *      支持 data-no-persist（<body> 或控件级）退出，并提供「清空本页本地数据」入口；
 *   4) 结果区加 aria-live，提升屏幕阅读器可访问性。
 */
(function () {
  'use strict';

  if (window.__TOOL_UX__) return; // 去重：防止被多次引入重复执行
  window.__TOOL_UX__ = true;

  var PERSIST_PREFIX = 'tb_ux_';
  var PERSIST_NS = (function () {
    try { return PERSIST_PREFIX + (location.pathname || 'page'); } catch (e) { return PERSIST_PREFIX + 'page'; }
  })();

  function isEn() {
    try {
      if (/[?&]lang=en-US/i.test(location.search || '')) return true;
      if (window.I18n && typeof window.I18n.get === 'function' && /^en/i.test(String(window.I18n.get() || ''))) return true;
      return /^en/i.test((document.documentElement && document.documentElement.lang) || '');
    } catch (e) { return false; }
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function isInputField(el) {
    if (!el) return false;
    var t = (el.tagName || '').toLowerCase();
    if (t === 'textarea' || t === 'select') return true;
    if (t === 'input') {
      var ty = (el.getAttribute('type') || 'text').toLowerCase();
      return !(ty === 'submit' || ty === 'button' || ty === 'reset' || ty === 'hidden' || ty === 'file' || ty === 'password');
    }
    return false;
  }

  function fieldKey(el, idx) {
    return PERSIST_NS + '#' + (el.id || el.name || ('ix' + idx));
  }

  /* ---------- 持久化键的页级归属 ---------- */
  // 本模块历史键为 tb_ux_<path>#<id>，另有 220 个旧页面用 tb_uxp_<path>#<id>，两者都按当前页路径清理
  function pageKeyPrefixes() {
    var p = '';
    try { p = location.pathname || ''; } catch (e) {}
    var noSlash = p.replace(/^\//, '');
    var out = [];
    if (!p) return out;
    ['tb_ux_', 'tb_uxp_'].forEach(function (pre) {
      out.push(pre + p);
      if (noSlash && noSlash !== p) out.push(pre + noSlash);
    });
    return out;
  }

  function isPageKey(k) {
    var pre = pageKeyPrefixes();
    for (var i = 0; i < pre.length; i++) { if (k.indexOf(pre[i]) === 0) return true; }
    return false;
  }

  function hasPageData() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        if (isPageKey(localStorage.key(i) || '')) return true;
      }
    } catch (e) {}
    return false;
  }

  function clearPageData() {
    var removed = 0;
    try {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && isPageKey(k)) keys.push(k);
      }
      keys.forEach(function (k) { try { localStorage.removeItem(k); removed++; } catch (e) {} });
    } catch (e) {}
    return removed;
  }

  function isNoPersist(el) {
    try { return !!(el && el.closest && el.closest('[data-no-persist]')); } catch (e) { return false; }
  }

  /* ---------- 1) 结果区复制/下载操作条 ---------- */
  var RESULT_SELECTORS = [
    '#output', '#result', '#resultArea', '#resultBox', '#result-area', '#out', '#res',
    '.result-box', '.result', '.json-output', '.tool-output', '[data-result]', 'pre.result'
  ];

  function findResultContainer() {
    for (var i = 0; i < RESULT_SELECTORS.length; i++) {
      var nodes = $all(RESULT_SELECTORS[i]);
      for (var j = 0; j < nodes.length; j++) {
        var el = nodes[j];
        if (el.offsetParent === null) continue;            // 不可见跳过
        var t = (el.tagName || '').toLowerCase();
        if (t === 'input' || t === 'button') continue;     // 非展示区
        if (el.classList.contains('tool-ux-bar')) continue;
        return el;
      }
    }
    return null;
  }

  function hasNearbyToolbar(res) {
    var rr = res.getBoundingClientRect();
    var rc = (rr.top + rr.bottom) / 2;
    var btns = $all('button, input[type="submit"]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var br = b.getBoundingClientRect();
      if (br.width === 0 && br.height === 0) continue;
      var bc = (br.top + br.bottom) / 2;
      var dy = Math.abs(bc - rc);
      if (dy < 340 && br.left < rr.right + 220 && br.right > rr.left - 220) return true;
    }
    return false;
  }

  function getResultText(res) {
    if (res.value != null && typeof res.value === 'string') return res.value;
    return (res.innerText || res.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  }

  function fmtFileName() {
    var title = (document.title || 'toolbox-result').replace(/\s*[-–]\s*ToolBox\s*$/i, '').replace(/[\\/:*?"<>|]+/g, '_').trim();
    return (title || 'toolbox-result').slice(0, 60) + '.txt';
  }

  function downloadText(text, filename) {
    try {
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
      return true;
    } catch (e) { return false; }
  }

  function toast(msg, type) {
    try {
      if (window.ToolBox && typeof window.ToolBox.showToast === 'function') { window.ToolBox.showToast(msg, type || 'success'); return; }
    } catch (e) {}
    try {
      var t = document.createElement('div');
      t.textContent = msg;
      t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:' +
        (type === 'error' ? '#EF4444' : '#10B981') + ';color:#fff;padding:10px 18px;border-radius:12px;font-size:13px;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.2);';
      document.body.appendChild(t);
      setTimeout(function () { t.remove(); }, 2200);
    } catch (e) {}
  }

  function enhanceResults() {
    // 游戏/对战页无可复制的结果数据，注入「复制/下载」条只会干扰，整页跳过
    var bodyText = (document.body && document.body.textContent || '');
    if (/开始新局|开始游戏|开始对战|再来一局|悔1手|悔棋/.test(bodyText)) return;
    var res = findResultContainer();
    if (!res) return;
    if (hasNearbyToolbar(res)) return; // 页面已有工具栏，不重复注入
    if (res.parentNode && $('.tool-ux-bar', res.parentNode)) return;

    var bar = document.createElement('div');
    bar.className = 'tool-ux-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', isEn() ? 'Result actions' : '结果操作');
    bar.setAttribute('data-i18n-aria', 'tool.result_actions');

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn';
    copyBtn.textContent = isEn() ? '📋 Copy result' : '📋 复制结果';
    copyBtn.addEventListener('click', function () {
      var txt = getResultText(res);
      if (!txt) { toast(isEn() ? 'No result available' : '暂无结果', 'info'); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { toast(isEn() ? 'Result copied' : '已复制结果'); }, function () { fallbackCopy(txt); });
      } else { fallbackCopy(txt); }
    });

    var dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.className = 'btn';
    dlBtn.textContent = isEn() ? '💾 Download result' : '💾 下载结果';
    dlBtn.addEventListener('click', function () {
      var txt = getResultText(res);
      if (!txt) { toast(isEn() ? 'No result available' : '暂无结果', 'info'); return; }
      if (downloadText(txt, fmtFileName())) toast(isEn() ? 'Result downloaded' : '已下载结果'); else toast(isEn() ? 'Download failed' : '下载失败', 'error');
    });

    bar.appendChild(copyBtn);
    bar.appendChild(dlBtn);

    try {
      if (res.parentNode) res.parentNode.insertBefore(bar, res);
    } catch (e) {}
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;opacity:0;';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove(); toast(isEn() ? 'Result copied' : '已复制结果');
    } catch (e) { toast(isEn() ? 'Copy failed — please select the text manually' : '复制失败，请手动选择', 'error'); }
  }

  /* ---------- 2) 输入校验友好提示 ---------- */
  function friendlyReason(el) {
    if (el.validity && el.validity.valueMissing) return isEn() ? 'This field is required; please fill it in to continue.' : '此项为必填，请填写后再继续';
    if (el.validity && el.validity.typeMismatch) {
      var ty = (el.getAttribute('type') || '').toLowerCase();
      if (ty === 'email') return isEn() ? 'Please enter a valid email address.' : '请输入有效的邮箱地址';
      if (ty === 'url') return isEn() ? 'Please enter a valid URL (including http(s)://).' : '请输入有效的网址（含 http(s)://）';
      if (ty === 'number') return isEn() ? 'Please enter a valid number.' : '请输入有效的数字';
      return isEn() ? 'Incorrect format; please check and try again.' : '格式不正确，请检查后重试';
    }
    if (el.validity && el.validity.tooShort) return isEn() ? 'Too short: enter at least ' + (el.getAttribute('minlength') || '?') + ' characters.' : '内容过短，至少 ' + (el.getAttribute('minlength') || '?') + ' 个字符';
    if (el.validity && el.validity.tooLong) return isEn() ? 'Too long: enter at most ' + (el.getAttribute('maxlength') || '?') + ' characters.' : '内容过长，最多 ' + (el.getAttribute('maxlength') || '?') + ' 个字符';
    if (el.validity && el.validity.rangeUnderflow) return isEn() ? 'The value cannot be less than ' + el.getAttribute('min') + '.' : '数值不能小于 ' + el.getAttribute('min');
    if (el.validity && el.validity.rangeOverflow) return isEn() ? 'The value cannot be greater than ' + el.getAttribute('max') + '.' : '数值不能大于 ' + el.getAttribute('max');
    if (el.validity && el.validity.stepMismatch) return isEn() ? 'Please enter a valid step value (a multiple of ' + el.getAttribute('step') + ').' : '请输入合法的步进值（如 ' + el.getAttribute('step') + ' 的倍数）';
    if (el.validity && el.validity.patternMismatch) return isEn() ? 'The format does not match the requirement; follow the hint.' : '格式不符合要求，请按提示填写';
    if (el.validity && el.validity.badInput) return isEn() ? 'Please enter valid content.' : '请输入有效内容';
    return isEn() ? 'Invalid input; please check and try again.' : '输入有误，请检查后重试';
  }

  function enhanceValidation() {
    document.addEventListener('focusout', function (e) {
      var el = e.target;
      if (!isInputField(el)) return;
      if (typeof el.checkValidity !== 'function') return;
      if (!el.checkValidity()) {
        el.setAttribute('aria-invalid', 'true');
        if (!el.hasAttribute('data-ux-orig-title')) el.setAttribute('data-ux-orig-title', el.title || '');
        el.title = friendlyReason(el);
        el.classList.add('ux-field-error');
      } else {
        el.removeAttribute('aria-invalid');
        el.classList.remove('ux-field-error');
        if (el.hasAttribute('data-ux-orig-title')) {
          el.title = el.getAttribute('data-ux-orig-title');
          el.removeAttribute('data-ux-orig-title');
        }
      }
    }, true);
  }

  /* ---------- 3) 输入值 localStorage 持久化 ---------- */
  var persistTimer = null;
  function saveField(el, idx) {
    try {
      if (isNoPersist(el)) return;
      var v;
      var t = (el.tagName || '').toLowerCase();
      if (t === 'select') v = el.value;
      else if (t === 'textarea' || t === 'input') v = el.value;
      else return;
      if (el.type === 'checkbox' || el.type === 'radio') v = el.checked ? '1' : '0';
      localStorage.setItem(fieldKey(el, idx), v);
    } catch (e) {}
  }

  function enhancePersistence() {
    // 整页退出持久化（高敏身份/医疗页）：不回填、不保存，并清掉历史遗留的本页键
    if (document.body && document.body.hasAttribute('data-no-persist')) {
      clearPageData();
      return;
    }

    var fields = $all('.container input, .container textarea, .container select').filter(isInputField);
    if (!fields.length) return;

    fields.forEach(function (el, idx) {
      if (isNoPersist(el)) return; // 控件级退出
      // 回填：仅当用户之前存过值、且当前字段为空时，避免覆盖页面默认/示例
      try {
        var saved = localStorage.getItem(fieldKey(el, idx));
        if (saved != null && saved !== '') {
          var t = (el.tagName || '').toLowerCase();
          var empty = (el.value === '' || el.value == null);
          if (el.type === 'checkbox' || el.type === 'radio') {
            if (saved === '1' && !el.checked) el.checked = true;
          } else if (empty) {
            el.value = saved;
          }
        }
      } catch (e) {}

      var evt = (el.tagName || '').toLowerCase() === 'select' ? 'change' : 'input';
      el.addEventListener(evt, function () {
        if (persistTimer) clearTimeout(persistTimer);
        var cur = idx;
        persistTimer = setTimeout(function () { saveField(el, cur); ensureClearButton(); }, 300);
      });
      el.addEventListener('change', function () { saveField(el, idx); ensureClearButton(); });
    });

    ensureClearButton();
  }

  /* ---------- 3.1) 「清空本页本地数据」入口 ---------- */
  var clearBtn = null;
  function ensureClearButton() {
    if (!hasPageData()) return;
    if (clearBtn && document.body.contains(clearBtn)) return;
    clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'tool-ux-clear';
    clearBtn.title = isEn() ? 'Clear the values saved in this browser for this page' : '清空本页保存在浏览器的输入';
    clearBtn.setAttribute('data-i18n-title', 'ux.clear_local');
    clearBtn.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9990;font-size:12px;' +
      'padding:6px 10px;border-radius:10px;border:1px solid var(--border,#ddd);' +
      'background:var(--card-bg,#fff);color:var(--text-muted,#666);cursor:pointer;' +
      'box-shadow:0 2px 8px rgba(0,0,0,.08);';
    clearBtn.appendChild(document.createTextNode('🧹 '));
    var label = document.createElement('span');
    label.setAttribute('data-i18n', 'ux.clear_local');
    label.textContent = '清空本地数据';
    clearBtn.appendChild(label);
    clearBtn.addEventListener('click', function () {
      var n = clearPageData();
      toast(n ? (isEn() ? ('Cleared ' + n + ' item(s) of data saved for this page') : ('已清空本页本地数据（' + n + ' 项）')) : (isEn() ? 'No local data to clear on this page' : '本页没有可清空的本地数据'), n ? 'success' : 'info');
      if (clearBtn) { clearBtn.remove(); clearBtn = null; }
    });
    try { document.body.appendChild(clearBtn); } catch (e) {}
    try { if (window.I18n && typeof window.I18n.apply === 'function') window.I18n.apply(clearBtn); } catch (e) {}
  }

  /* ---------- 3.5) 标签栏语义与键盘操作 ---------- */
  function enhanceTabs() {
    var TAB_SEL = '[role="tab"],.tab,.tab-btn,.tbk-tab,[data-pane],[data-tab]';
    $all('[role="tablist"], .tabs').forEach(function (bar) {
      if (bar.__tbTabsReady) return;
      var explicit = bar.hasAttribute('role');
      var children = Array.prototype.slice.call(bar.children);
      var candidates = children.filter(function (el) {
        return el.matches && (el.matches(TAB_SEL) || (explicit && el.matches('button,a')));
      });
      if (!candidates.length) return;
      // 混合容器（如 .tabs 里夹着预设 div / 导出按钮）不能冒充 tablist，
      // 否则 aria-required-children 必失败；仅纯标签容器补语义。
      if (children.length !== candidates.length) {
        if (explicit) bar.removeAttribute('role');
        return;
      }
      bar.__tbTabsReady = true;
      var tabs = candidates;
      if (!bar.hasAttribute('role')) bar.setAttribute('role', 'tablist');

      var hasActive = tabs.some(function (t) { return t.classList.contains('active'); });
      // 内联 tabify 的 P 映射保存了每个页签实际控制的结果/表格/预设/历史节点。
      // 通用增强读取该映射补齐 aria-controls / tabpanel 关系；不改动页面原有显隐逻辑。
      var paneMap = null;
      try {
        var scripts = document.querySelectorAll('script');
        for (var si = 0; si < scripts.length; si++) {
          var m = /var\s+P\s*=\s*(\{[^\n;]*\})\s*;/.exec(scripts[si].textContent || '');
          if (!m) continue;
          try {
            var parsed = JSON.parse(m[1]);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) { paneMap = parsed; break; }
          } catch (eOneMap) { continue; }
        }
      } catch (ePaneMap) {}
      tabs.forEach(function (tab) {
        tab.setAttribute('role', 'tab');
        if (!tab.hasAttribute('aria-selected')) {
          tab.setAttribute('aria-selected', tab.classList.contains('active') ? 'true' : 'false');
        }
        tab.setAttribute('tabindex', tab.classList.contains('active') ? '0' : '-1');
        tab.addEventListener('click', function () { setTimeout(sync, 0); });
        tab.addEventListener('keydown', function (e) {
          if ((e.key === 'Enter' || e.key === ' ') && !tab.matches('button,a')) {
            e.preventDefault();
            tab.click();
          }
        });
      });

      function sync() {
        var activeFound = false;
        tabs.forEach(function (tab) {
          var on = tab.classList.contains('active');
          if (on) activeFound = true;
          tab.setAttribute('aria-selected', on ? 'true' : 'false');
          tab.setAttribute('tabindex', on ? '0' : '-1');
        });
        if (!activeFound) {
          tabs[0].setAttribute('aria-selected', 'true');
          tabs[0].setAttribute('tabindex', '0');
        }
      }

      bar.addEventListener('keydown', function (e) {
        var idx = tabs.indexOf(document.activeElement);
        if (idx < 0) return;
        var next = null;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        e.preventDefault();
        tabs[next].focus();
        tabs[next].click();
      });

      if (paneMap) {
        tabs.forEach(function (tab, ti) {
          var pane = tab.getAttribute('data-pane') || tab.getAttribute('data-tab');
          var ids = pane && paneMap[pane];
          if (!ids || !ids.length) return;
          ids = ids.filter(function (id) { return !!(id && document.getElementById(id)); });
          if (!ids.length) return;
          var tabId = tab.id;
          if (!tabId) {
            tabId = 'tbk-tab-' + String(pane || ti).replace(/[^A-Za-z0-9_-]/g, '');
            if (document.getElementById(tabId)) tabId += '-' + ti;
            tab.id = tabId;
          }
          tab.setAttribute('aria-controls', ids.join(' '));
          ids.forEach(function (id) {
            var panel = document.getElementById(id);
            if (!panel) return;
            panel.setAttribute('role', 'tabpanel');
            if (!panel.hasAttribute('aria-labelledby')) panel.setAttribute('aria-labelledby', tabId);
          });
        });
      }

      if (!hasActive) tabs[0].setAttribute('tabindex', '0');
      sync();
    });
  }

  /* ---------- 4) 结果区可访问性 ---------- */
  function enhanceA11y() {
    var res = findResultContainer();
    if (res && !res.hasAttribute('aria-live')) {
      try { res.setAttribute('aria-live', 'polite'); res.setAttribute('tabindex', '-1'); } catch (e) {}
    }
  }

  /* ---------- 5) 表单可访问名称：title-only 控件补 aria-label ---------- */
  function enhanceFormLabels() {
    var els = document.querySelectorAll('select[title],input[title],textarea[title],select[placeholder],input[placeholder],textarea[placeholder]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.type === 'hidden') continue;
      if (el.getAttribute('aria-labelledby')) continue;
      // 只覆盖本函数自动生成的无障碍名称；手写 aria-label 不覆盖。
      if (el.getAttribute('aria-label') && el.getAttribute('data-tb-auto-label') !== '1') continue;
      if (el.id && document.querySelector('label[for="' + el.id.replace(/"/g, '\\"') + '"]')) continue;
      var t = (el.getAttribute('title') || el.getAttribute('placeholder') || '').trim();
      if (t) {
        el.setAttribute('aria-label', t);
        el.setAttribute('data-tb-auto-label', '1');
      } else if (el.getAttribute('data-tb-auto-label') === '1') {
        el.removeAttribute('aria-label');
        el.removeAttribute('data-tb-auto-label');
      }
    }
  }

  /* ---------- 6) 历史项：把容器点击下沉到 .info，避免按钮嵌套 ---------- */
  function enhanceHistoryItems() {
    var items = document.querySelectorAll('.history-item[onclick]');
    for (var i = 0; i < items.length; i++) {
      var el = items[i], info = el.querySelector('.info');
      if (!info) continue;
      var fn = el.onclick;
      el.removeAttribute('onclick');
      el.onclick = null;
      info.setAttribute('role', 'button');
      info.setAttribute('tabindex', '0');
      (function (infoEl, fn0) {
        infoEl.addEventListener('click', function (ev) { ev.stopPropagation(); if (fn0) fn0.call(infoEl, ev); });
        infoEl.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); infoEl.click(); }
        });
      })(info, fn);
    }
  }

  /* ---------- 7) 可滚动区域可聚焦 ---------- */
  function enhanceScrollables() {
    var cand = document.querySelectorAll('.result-box,[id*="result"],.code-output-body,.timeline-box,.vigenere-table-wrap,.ast-tree,.tabs,.diff-panel,pre,.table-wrap,.history-list');
    for (var i = 0; i < cand.length; i++) {
      var el = cand[i];
      if (el.getAttribute('tabindex') === '0') continue;
      if (el.getAttribute('aria-hidden') === 'true' || el.closest('[aria-hidden="true"]')) continue;
      var cs = getComputedStyle(el);
      if (!/auto|scroll/.test(cs.overflowY + cs.overflowX)) continue;
      if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) {
        el.setAttribute('tabindex', '0');
      }
    }
  }

  function enhanceAllA11y() {
    try { enhanceFormLabels(); } catch (e) {}
    try { enhanceHistoryItems(); } catch (e) {}
    try { enhanceScrollables(); } catch (e) {}
  }

  var a11yTimer = null;
  function scheduleA11y() {
    if (a11yTimer) return;
    a11yTimer = setTimeout(function () {
      a11yTimer = null;
      enhanceAllA11y();
    }, 300);
  }

  function init() {
    try { enhanceResults(); } catch (e) {}
    try { enhanceValidation(); } catch (e) {}
    try { enhancePersistence(); } catch (e) {}
    try { ensureClearButton(); } catch (e) {}
    try { enhanceTabs(); } catch (e) {}
    try { enhanceA11y(); } catch (e) {}
    enhanceAllA11y();
    try {
      new MutationObserver(scheduleA11y).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    // 部分页面在 DOMContentLoaded 之后才重建标签栏，补一次延迟兜底。
    setTimeout(function () { try { enhanceTabs(); } catch (e) {} }, 350);
    window.addEventListener('load', function () { try { enhanceTabs(); } catch (e) {} });
    // 语言切换后 placeholder / title 会变，自动 aria-label 需要同步刷新。
    window.addEventListener('toolbox:langchange', scheduleA11y);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
