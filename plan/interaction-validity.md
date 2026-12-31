# 交互有效性扫描（第二轮：点了到底有没有用）

- 扫描时间：2027/1/1 01:58:09
- 覆盖工具页：**4854**
- 有输入控件的页：**4440**
- 无输入控件（纯展示/参考卡，跳过）：**414**
- 有输入但无主按钮（实时计算/表单提交，不计缺陷）：**564**
- 空态三档（本版已按新口径重扫 **4440** 页）：真空态 `text_empty_no_select` **2304**｜select 默认态 `text_empty_sel_default` **1992**｜控件回读失真 `true_distortion` **144**；其余 **0** 页仍是旧口径记录，待全量重扫后归位
- 命中至少一类问题：**0**

> 口径：① 有效性＝先填值→记录快照→**改一个输入为明显不同的合法值**→再点主按钮→比较前后快照（排除「加载时已自动算过一次」的假阴性）；② 空态＝清空所有输入后点主按钮，结果区给出 NaN/Infinity/undefined/null/0/空串或结论即为缺陷；③ 死控件＝控件 id 在全部 `<script>` 中从未出现（且页面无 `querySelectorAll('input')` / `FormData` 这类泛化读取，内联 oninput 绑定的不计）。快照优先取 `#result/#output/.result*` 等结果容器，无则回退整页正文（剔除控件内的当前值）。

## 总览（按类型）

| 类型 | 页数 | 严重度 |
|---|---|---|

## Top 50 高影响页面（按严重度加权）

| # | 页面 | 得分 | 类型 | 证据 |
|---|---|---|---|---|

### 低置信度线索：导出/下载未观察到触发（182 页）

> 这些页的导出按钮 onclick 函数存在、点击也不报错，但没观察到带 download 的 `a.click()`；多为结果为空时静默 return，需人工复核，不计入缺陷数。

- `tools/admin/version-control.html` —「📤 导出JSON」（exportData）
- `tools/advertising/generator-time.html` —「导出明细 CSV」（__generator_timeExport）
- `tools/admin/multi-timezone-meeting.html` —「⬇️ 导出 TXT」
- `tools/agriculture/calc-8.html` —「导出明细 CSV」（__calc_8Export）
- `tools/agriculture/dli-calculator.html` —「导出明细 CSV」（__dli_calculatorExport）
- `tools/ai/ai-9.html` —「导出 CSV」（__a9Export）
- `tools/antiques/bronze-identification.html` —「导出明细 CSV」（__bronze_identificationExport）
- `tools/antiques/calligraphy-style.html` —「导出明细 CSV」（__calligraphy_styleExport）
- `tools/antiques/furniture-style.html` —「导出明细 CSV」（__furniture_styleExport）
- `tools/antiques/porcelain-date.html` —「导出明细 CSV」（__porcelain_dateExport）
- `tools/antiques/seal-identification.html` —「导出明细 CSV」（__seal_identificationExport）
- `tools/archaeology/pottery-typology.html` —「导出明细 CSV」（__pottery_typologyExport）
- `tools/archaeology/stratigraphic-matrix.html` —「导出 JSON」（smExportJson）
- `tools/archaeology/dating-method.html` —「导出明细 CSV」（__dating_methodExport）
- `tools/archaeology/stratum-identify.html` —「导出明细 CSV」（__stratum_identifyExport）
- `tools/audio/audio-recorder.html` —「导出 WAV（应用音量/速度）」（exportAudio）
- `tools/audio/audio-echo.html` —「💾 导出 WAV」（exportWav）
- `tools/audio/audio-cut.html` —「⬇
导出 WAV」（exportSelection）
- `tools/audio/audio-silence.html` —「导出剪辑 WAV」（exportWav）
- `tools/baking/sourdough-feeding.html` —「导出历史 CSV」（exportCSV）
- `tools/beauty/aging-calculator.html` —「⬇️ 导出 TXT」
- `tools/beauty/skin-tewl.html` —「⬇️ 导出皮肤屏障自评明细 CSV」
- `tools/beekeeping/honey-estimator.html` —「导出明细 CSV」（__honeyCsv）
- `tools/bonding/analysis-cost-4.html` —「导出明细 CSV」（__analysis_cost_4Export）
- `tools/bonding/detector-26.html` —「导出明细 CSV」（__detector_26Export）
- `tools/bonding/assessor-cycle-lifespan.html` —「导出明细 CSV」（__assessor_cycle_lifespanExport）
- `tools/ceramics/glaze-temp.html` —「⬇️ 导出测温锥对照 CSV」
- `tools/ceramics/glaze-ratio.html` —「导出明细 CSV」（__glaze_ratioExport）
- `tools/chemistry/standard-curve.html` —「导出数据 CSV」（exportCSV）
- `tools/chinese-cook/ingredient-substitute.html` —「导出当前明细 CSV」（__ingredient_substituteExport）
- `tools/chess/bridge-scoring.html` —「导出当前计算 CSV」（__bridge_scoringExport）
- `tools/chess/gomoku-forbidden.html` —「导出当前计算 CSV」（__gomoku_forbiddenExport）
- `tools/clinical-lab/blood-routine-reference.html` —「导出明细 CSV」（__blood_routine_referenceExport）
- `tools/clinical-lab/urine-sediment-atlas.html` —「导出明细 CSV」（__urine_sediment_atlasExport）
- `tools/clinical-lab/parasite-egg-id.html` —「⬇️ 导出当前筛选结果 CSV」（__eggExport）
- `tools/clinical-nursing/assessor-rater-risk.html` —「导出明细 CSV」（__assessor_rater_riskExport）
- `tools/clinical-nursing/convert-flow-concentration.html` —「导出明细 CSV」（__convert_flow_concentrationExport）
- `tools/clinical-nursing/reminder-time-1.html` —「📥 导出记录」（exportData）
- `tools/cognition/cognitive-assessment.html` —「⬇️ 导出 TXT」
- `tools/cognition/schulte-table.html` —「⬇️ 导出训练记录 CSV」
- `tools/construction/renovation-labor-cost.html` —「导出明细 CSV」（__renovation_labor_costExport）
- `tools/dance/flexibility-test.html` —「导出明细 CSV」（__flexibility_testExport）
- `tools/dance/tester-4.html` —「导出明细 CSV」（__tester_4Export）
- `tools/dance/choreography-timeline.html` —「导出明细 CSV」（__choreography_timelineExport）
- `tools/data/csv-analyzer.html` —「制表符导出数据分析」
- `tools/dermatology/vasi-vitiligo.html` —「导出明细 CSV」（__vasi_vitiligoExport）
- `tools/design/image-flipper.html` —「下载」（downloadImg）
- `tools/design/image-format-converter.html` —「导出转换汇总 CSV」（__ifcExport）
- `tools/design/image-rounded-corners.html` —「⬇ 下载 PNG」（downloadResult）
- `tools/design/image-to-ascii.html` —「下载 .txt」（downloadResult）
- `tools/design/image-rotator.html` —「下载」（downloadImg）
- `tools/design/png-to-svg.html` —「导出明细 CSV」（__png_to_svgExport）
- `tools/design/signature-pad.html` —「⬇ 导出 PNG」（exportPNG）
- `tools/design/svg-to-png.html` —「下载 PNG」（downloadPNG）
- `tools/design/typography-scale.html` —「导出明细 CSV」（__typography_scaleExport）
- `tools/ecommerce/analysis-conversion-funnel.html` —「导出明细 CSV」（__analysis_conversion_funnelExport）
- `tools/ecommerce/report.html` —「导出明细 CSV」（__reportExport）
- `tools/edu2/wrong-book.html` —「导出明细 CSV」（__wrong_bookExport）
- `tools/edu2/study-progress.html` —「导出明细 CSV」（__study_progressExport）
- `tools/elderly/fall-risk.html` —「⬇️ 导出 TXT」
- `tools/astronomy/magnitude-comparator.html` —「导出明细 CSV」（__magnitude_comparatorExport）
- `tools/dance/assessor-csat-1.html` —「⬇️ 导出学员满意度结果 CSV」（__csatExport）
- `tools/elderly/medication-schedule.html` —「导出明细 CSV」（__medication_scheduleExport）
- `tools/encode/image-to-base64.html` —「下载图片」（downloadImg）
- `tools/exhibition/analysis-61.html` —「导出明细 CSV」（__analysis_61Export）
- `tools/finance/bic-lookup.html` —「导出当前结果 CSV」（__bic_lookupExport）
- `tools/finance/compound-interest.html` —「↓ 导出结果」
- `tools/finance/dns-record-info.html` —「⬇️ 导出DNS记录 CSV」
- `tools/finance/mortgage-calculator.html` —「↓ 导出结果」
- `tools/finance/npv-calculator.html` —「导出CSV」（exportCSV）
- `tools/finance/register-depreciation.html` —「导出 CSV」（exportAssets）
- `tools/finance/tax-calculator.html` —「↓ 导出结果」
- `tools/fishery/harvest-size-price.html` —「导出明细 CSV」（__harvest_size_priceExport）
- `tools/fitness/cycle-5.html` —「⬇️ 导出课程表 CSV」
- `tools/food-processing/freeze-thaw-loss.html` —「导出明细 CSV」（__freeze_thaw_lossExport）
- `tools/food/analysis-menu.html` —「导出明细 CSV」（__analysis_menuExport）
- `tools/food/stats-ingredient.html` —「导出明细 CSV」（__stats_ingredientExport）
- `tools/food/recipe-generator.html` —「导出明细 CSV」（__recipe_generatorExport）
- `tools/food/vitamin-c-compare.html` —「导出明细 CSV」（__vitamin_c_compareExport）
- `tools/food/stats-simulator-flavor.html` —「导出明细 CSV」（__stats_simulator_flavorExport）
- `tools/food/nutrition-calculator.html` —「⬇️ 导出营养明细 CSV」（__nutriExport）
- `tools/fun/1a2b-guess.html` —「⬇️ 导出 TXT」
- `tools/gardening/compost-calculator.html` —「导出明细 CSV」（__compost_calculatorExport）
- `tools/gardening/pot-capacity.html` —「⬇️ 导出花盆容量 CSV」
- `tools/health/breath-timer.html` —「⬇️ 导出呼吸方案 CSV」（__breathExport）
- `tools/health/symptom-checker.html` —「导出明细 CSV」（__symptom_checkerExport）
- `tools/home/renovation-budget.html` —「📥 导出」（exportBudget）
- `tools/hr/attendance-stats.html` —「导出明细 CSV」（__attendance_statsExport）
- `tools/hydraulic/minor-head-loss.html` —「导出明细 CSV」（__minor_head_lossExport）
- `tools/image/generator-15.html` —「全部下载」（rcDownloadAll）
- `tools/image/image-compress.html` —「⬇️ 导出 TXT」
- `tools/image/image-collage.html` —「↓ 导出结果」
- `tools/image/nine-grid-cutter.html` —「全部下载」（downloadAll）
- `tools/image/id-photo-crop.html` —「下载当前规格」（download）
- `tools/it/barcode-codabar.html` —「下载 PNG」（downloadBarcodePNG）
- `tools/it/ascii-table.html` —「导出当前字符详情 TXT」（__ascii_tableExport）
- `tools/it/ast-viewer.html` —「模块导入导出」
- `tools/it/barcode-ean.html` —「下载 PNG」（downloadBarcodePNG）
- `tools/it/barcode-itf.html` —「下载 PNG」（downloadBarcodePNG）
- `tools/it/barcode-upc.html` —「下载 PNG」（downloadBarcodePNG）
- `tools/it/barcode-msi.html` —「下载 PNG」（downloadBarcodePNG）
- `tools/it/binomial-distribution.html` —「导出当前完整结果 CSV」（__binomial_distributionExportCurrent）
- `tools/it/code-runner.html` —「↓ 导出结果」
- `tools/it/calc-subnet.html` —「导出明细 CSV」（__calc_subnetExport）
- `tools/it/http-status.html` —「↓ 导出结果」
- `tools/it/json-diff.html` —「↓ 导出结果」
- `tools/it/json-to-code.html` —「TS 只读+导出」
- `tools/it/less-compiler.html` —「下载 CSS」（downloadOutput）
- `tools/it/markdown-editor.html` —「↓ 导出结果」
- `tools/it/lorem.html` —「下载 TXT」（downloadTxt）
- `tools/it/matrix-transpose.html` —「导出明细 CSV」（__matrix_transposeExport）
- `tools/it/qrcode.html` —「↓ 导出结果」
- `tools/it/sha.html` —「↓ 导出结果」
- `tools/it/shell-script-formatter.html` —「导出当前结果」（__shell_script_formatterExportResult）
- `tools/it/stopwatch.html` —「⬇️ 导出计次 CSV」
- `tools/jewelry/gem-hardness.html` —「导出当前筛选 CSV」（exportCurrentGems）
- `tools/kids/stroke-order.html` —「导出 CSV」
- `tools/legal/contract-templates.html` —「⬇️ 导出模板清单 CSV」
- `tools/legal/social-security-base.html` —「⬇️ 导出 TXT」
- `tools/life/analysis-23.html` —「导出明细 CSV」（__analysis_23Export）
- `tools/life/analysis-cost-9.html` —「导出明细 CSV」（__analysis_cost_9Export）
- `tools/life/countdown.html` —「↓ 导出结果」
- `tools/legal/will-template-generator.html` —「下载文本」（downloadWill）
- `tools/life/recommender-8.html` —「导出明细 CSV」（__recommender_8Export）
- `tools/logistics/analysis-75.html` —「导出明细 CSV」（__analysis_75Export）
- `tools/logistics/analysis-report.html` —「导出明细 CSV」（__analysis_reportExport）
- `tools/machinery/chain-wear-elongation.html` —「导出历史 CSV」（exportCSV）
- `tools/manufacturing/defect-rate.html` —「导出明细 CSV」（__defect_rateExport）
- `tools/media/analysis-funnel.html` —「导出明细 CSV」（__analysis_funnelExport）
- `tools/medical/drug-info.html` —「⬇️ 导出药物清单 CSV」（__drugExport）
- `tools/medical2/medical-abbrev.html` —「⬇️ 导出 CSV」（__abbrevExport）
- `tools/medical2/drug-expiry.html` —「导出」（exportData）
- `tools/meteorology/generator-30.html` —「导出明细 CSV」（__generator_30Export）
- `tools/metrology/detector-139.html` —「导出明细 CSV」（__detector_139Export）
- `tools/mining/analysis-cost-3.html` —「⬇️ 导出 TXT」
- `tools/museum/timeline-viewer.html` —「⬇️ 导出时间轴 CSV」
- `tools/music/chord-notes.html` —「导出明细 CSV」（__chord_notesExport）
- `tools/music/music-player.html` —「导出 CSV」
- `tools/music/piano-keyboard.html` —「导出 CSV」
- `tools/nephrology/shenxiaoqiulvguolv-24h-jiganqingchu-ccr.html` —「导出当前评估 CSV」（__shenxiaoqiulvguolv_24h_jiganqingchu_ccrExport）
- `tools/office/pdf-page-organizer.html` —「导出 PDF」（exportPdf）
- `tools/office/excel-formula-reference.html` —「↓ 导出结果」
- `tools/ophthalmology/vision-screening-21.html` —「⬇️ 导出 TXT」
- `tools/pet-training/clicker-timing.html` —「导出明细 CSV」（__clicker_timingExport）
- `tools/pet/fish-tank-volume.html` —「导出明细 CSV」（__fish_tank_volumeExport）
- `tools/plastic/material-select.html` —「导出明细 CSV」（__material_selectExport）
- `tools/printing/analysis-7.html` —「导出明细 CSV」（__analysis_7Export）
- `tools/project/checker-12.html` —「导出明细 CSV」（__checker_12Export）
- `tools/project/checker-training-hr-1.html` —「导出明细 CSV」（__checker_training_hr_1Export）
- `tools/realestate/assessor-42.html` —「⬇️ 导出 TXT」
- `tools/rental/reminder-4.html` —「导出清单」（exportLeases）
- `tools/restaurant/menu-margin.html` —「⬇️ 导出菜单分析 CSV」
- `tools/rheumatology/rater-17.html` —「⬇️ 导出评分明细 CSV」
- `tools/safety/self-test.html` —「导出 CSV」
- `tools/science/calc-cycle.html` —「导出元素组成 CSV」（__calc_cycleExport）
- `tools/science/equation-balancer.html` —「⬇️ 导出配平结果 CSV」（ebExportCsv）
- `tools/science/physics-constants.html` —「⬇️ 导出常数清单 CSV」（__pcExport）
- `tools/science/ohms-law-calculator.html` —「⬇️ 导出 TXT」
- `tools/securities/calc-30.html` —「导出明细 CSV」（__calc_30Export）
- `tools/security/virtual-safe.html` —「导出全部」（exportVault）
- `tools/seismology/generator-drill.html` —「导出明细 CSV」（__generator_drillExport）
- `tools/stage/power-load.html` —「导出明细 CSV」（__power_loadExport）
- `tools/statistics/statistics-7.html` —「导出明细 CSV」（__skExport）
- `tools/stats/data-distribution.html` —「⬇️ 导出统计指标与数据 CSV」（__dsExport）
- `tools/stats/statistical-tests.html` —「导出明细 CSV」（__statistical_testsExport）
- `tools/surveying/area-calc.html` —「导出 CSV」（__acaExport）
- `tools/surveying/calc-angle-2.html` —「导出 CSV」（__caExport）
- `tools/surveying/calc-1.html` —「导出 CSV」（__c1Export）
- `tools/tcm-chemistry/capsule-filling.html` —「导出明细 CSV」（__capsule_fillingExport）
- `tools/tcm-diagnosis/disease-tracking.html` —「⬇️ 导出跟踪记录 CSV」
- `tools/telecom/path-loss.html` —「导出明细 CSV」（__path_lossExport）
- `tools/tcm-diagnosis/ten-questions.html` —「下载记录」（downloadRecord）
- `tools/textile/dyeing-time.html` —「导出明细 CSV」（__dyeing_timeExport）
- `tools/textile/dye-mixer.html` —「导出当前配方 CSV」（__dye_currentExport）
- `tools/travel/recommender-10.html` —「导出明细 CSV」（__recommender_10Export）
- `tools/travel/recommender-9.html` —「导出明细 CSV」（__recommender_9Export）
- `tools/travel/travel-days-counter.html` —「导出明细 CSV」（__travel_days_counterExport）
- `tools/travel/world-timezone-converter.html` —「↓ 导出结果」
- `tools/travel/travel-budget-calculator.html` —「↓ 导出结果」
- `tools/welding/hanjiezidonghuapinggu.html` —「⬇️ 导出 TXT」
- `tools/woodworking/board-feet.html` —「⬇️ 导出当前明细」（exportCurrent）
- `tools/wedding/wedding-car-route.html` —「导出明细 CSV」（__wedding_car_routeExport）


## 定向复扫用法

```bash
# 单页复扫
node scripts/runtime_scan.js --interact --only tools/it/whitespace.html --timeout 10000
# 单分类/目录复扫（尾部斜杠=整个目录）
node scripts/runtime_scan.js --interact --only tools/accounting/ --timeout 10000 --concurrency 8
# 通配符 / 多个目标（逗号分隔）
node scripts/runtime_scan.js --interact --only "tools/it/*.html,tools/ai/ai-1*.html"
# 按清单复扫（每行一个相对路径）
node scripts/runtime_scan.js --interact --files /tmp/pages.txt --timeout 10000
```

> 定向复扫会强制重扫命中页，其余记录原样保留，并在结束时自动重算本报告与 JSON；不要与 `--resume` 混用。
> 全量原始数据：`scripts/out/interaction-invalid.jsonl`（逐行、4916 条）与 `scripts/out/interaction-invalid.json`（8 MB），均被 `.gitignore` 忽略，只留本地。
> 精简摘要（401 个高/中置信页）：`plan/interaction-invalid-top100.json`。
