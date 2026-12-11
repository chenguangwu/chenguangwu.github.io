# 第403批：网球全场总分 0 态与绣花针距无效导出

日期：2026-12-11　行业：sports / textile

## 修复位点

- `tools/sports/wangqiudefenlvfenxi.html`
  - 保留负值提示“全场总得分需 ≥0”；新增“字段已填写且值为 0”分支，提示“全场总得分须 ≥1”并中止，不再因 `hasRt=rt>0` 把 0 当成未填写继续算发球统计。
  - 空值仍视为未填写，不报错；整数/交叉字段校验不变。
  - 新增 `rt=0` 用例，sports `wangqiudefenlvfenxi` 15/15。
- `tools/textile/density-8.html`
  - 无效判定正则补 `请填写|不能为负|须大于|请先`，使“请填写完整数据”“面积、密度不能为负…”能真正命中无效态。
  - 无效分支除清 `lastResult` 外同步清 `_lastData/_lastSummary`，复制与导出不再保留旧用线量。
  - 新增 `DEN8CLR`：有效计算后清空面积，`lastResult===''` 且 `_lastData===null`；textile `density-8` 4/4。

## 验证

- sports `wangqiudefenlvfenxi` 15/15；textile `density-8` 4/4。
- 未做浏览器下载实测，导出闸门由结果有效态与快照状态共同控制。

## 剩余限制

- 网球 0 分的业务含义仍按“无效全场总分”处理；若未来支持弃权/未完成比赛，应单独建模。
- 绣花针距导出仍依赖当前结果表，历史记录只在有效计算后写入。
