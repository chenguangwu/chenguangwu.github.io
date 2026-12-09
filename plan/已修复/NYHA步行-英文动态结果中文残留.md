# NYHA 步行：英文结果混用中文

## 复核失败（2026-12-07）

动态结果已有英文分支，但英文空值提示含错误短语 `blank does not exercise exercise tolerance`，且未见切换语言后重算；0 米说明在英文条件分支中被省略。应核对全部语言、修正错误提示及切换后重绘，检查历史和导出。本次静态复核，未作浏览器验证。

- 路径：`tools/cardiology/nyha-classification.html?lang=en-US`
- 状态：Chrome 375px 实测 NYHA II、750 米或 0 米，分级说明、进度标签、综合建议和零距离解释仍是中文，部分标题和结果词已翻译；简介仅为“Nyha Classification”。
- 建议：将动态分级说明、数值单位、提示及综合建议完整纳入语言资源；语言切换后更新结果，并明确工具输入与范围。
- 验证：简体、繁体、英文覆盖 0、一般值、高值、缺项与切换语言，检查历史、实际复制及 CSV；繁体、导出和其他视口待查。

## 修复记录（2026-12-09，第137批）

本页动态内容已有英文分支但缺少 `toolbox:langchange` 重算，切换/初载可能保留旧语言。现已挂语言事件调用原始计算函数，按当前输入重绘结果、复制读取同一 DOM；不额外写历史。NYHA 页同时修正英文错误提示 `blank does not exercise exercise tolerance` → `blank is not interpreted as exercise tolerance`，并把 0 米说明移出 `<150 m` 分支，改为所有 0 米记录均显示「仅在已完成测试状态下表示完成但未行走、不能单凭距离判终末期」。Puppeteer：三页中文默认切英文后结果无汉字；NYHA Class II + 0 m 英文结果含 0 米说明且无中文提示；页面无报错。`verify_cardiology_calc.js` 150/150、`verify_nephrology_calc.js` 67/67。阈值与临床分级未改。
