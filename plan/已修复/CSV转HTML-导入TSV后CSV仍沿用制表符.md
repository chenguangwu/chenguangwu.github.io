# CSV 转 HTML：导入 TSV 后 CSV 仍沿用制表符
## 修复记录（2026-12-02）

### 原问题
- 导入文件仅在文件名「包含」`.tsv` 时切到 Tab；先导 TSV 再导逗号 CSV 仍用 Tab，每行逗号内容被当成单列；普通 CSV 不重置分隔符，用户可能误以为导入成功。包含匹配还可能误判。

### 修复位点
- `tools/it/csv-to-html-table.html` 文件读取回调：按文件扩展名判定——`.tsv` 切制表符、`.csv` 切逗号；`.txt` 等其他扩展名沿用当前分隔符，不悄然切换。

### 验证证据
- `scripts/verify_it_calc.js` 用例 `HTMLFIX` 断言扩展名分支 `ext==='tsv'` / `ext==='csv'` 存在；套件 9/9 通过。

### 剩余限制
- TSV→CSV、CSV→TSV、分号 CSV 与名称含 `.tsv` 但扩展名不同的文件，真机导入表现待复核。
