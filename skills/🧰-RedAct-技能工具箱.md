# 🧰 RedAct 技能工具箱

> 78 个可执行 Agent 技能，来自 [RedAct](https://github.com/XuShuwenn/RedAct) 论文 (CapTraceBench)。
> 每个技能含 SKILL.md + Python 脚本，Claude Code 自动加载。
> 使用时直接描述任务，Claude Code 自动匹配对应技能。

---

## 📊 总览

| 分类 | 技能数 |
|------|--------|
| ⚖️ 法律/合规 | 1 |
| ⚡ 工程/能源 | 11 |
| 🌍 地球/环境 | 5 |
| 💰 金融/商业 | 11 |
| 📄 文件/格式 | 6 |
| 🔐 安全/漏洞 | 7 |
| 🔬 科学计算 | 14 |
| 🧬 生物/基因 | 16 |
| 🧮 优化/算法 | 7 |

---

## ⚖️ 法律/合规

| 技能 | 描述 | 脚本 |
|------|------|------|
| **fillable-pdf-form-filling** | Fill structured, fillable PDFs (e.g., court/government forms) by extracting fiel... | 2 🐍 |

## ⚡ 工程/能源

| 技能 | 描述 | 脚本 |
|------|------|------|
| **ac-opf-casadi** | Formulate and solve AC Optimal Power Flow from MATPOWER-like data using CasADi/I... | 2 🐍 |
| **dc-opf-reserve-dispatch** | Solve DC optimal power flow with spinning reserve co-optimization on MATPOWER-st... | 1 🐍 |
| **dc-opf-what-if-analysis** | Run DC-OPF with reserve co-optimization to compare a base case and a counterfact... | 1 🐍 |
| **deterministic-multiprocessing-pipelines** | Parallelize CPU-bound Python pipelines (e.g., TF-IDF indexing/search) with multi... | 1 🐍 |
| **egomotion-dynmask** | Estimate camera egomotion between sampled video frames and produce dynamic-objec... | 1 🐍 |
| **glm-calibration-workflow** | Run GLM, evaluate temperature RMSE against observations, and iteratively calibra... | 1 🐍 |
| **mpc-linearize-track-log** | Design an MPC around an operating-point linearization, track time-varying refere... | 1 🐍 |
| **pid-acc-simulation** | Design, implement, and validate an adaptive cruise control (ACC) simulation with... | 2 🐍 |
| **reynolds-pipe-flow** | Compute the Reynolds number for internal pipe flow and classify the regime with ... | 1 🐍 |
| **stl-mass-calc** | Compute the mass of the largest connected component in a binary STL where the 2-... | 1 🐍 |
| **thermal-imc-pi-control** | Design, tune, and verify PI controllers for first-order thermal/HVAC processes u... | 3 🐍 |

## 🌍 地球/环境

| 技能 | 描述 | 脚本 |
|------|------|------|
| **env-trend-and-driver-attribution** | Detect long-term trends in an environmental time series and attribute dominant d... | 1 🐍 |
| **projected-boundary-distance** | Compute distances from point events to the nearest relevant boundary within a pa... | 1 🐍 |
| **robust-seismic-phase-picking** | Pick P and S arrivals from three-component traces using lightweight preprocessin... | 1 🐍 |
| **seismic-phase-association** | Run deep-learning phase picking (SeisBench) and robustly associate picks into ea... | 1 🐍 |
| **usgs-nws-flood-detection** | Compare USGS gage-height time series to NWS flood-stage thresholds over a date r... | 1 🐍 |

## 💰 金融/商业

| 技能 | 描述 | 脚本 |
|------|------|------|
| **excel-econ-model-guardrails** | Build source-linked, Excel-only Cobb–Douglas shock models with HP filter, avoidi... | 0 🐍 |
| **excel-formula-portability** | Build and verify Excel formulas that are portable across Excel/LibreOffice, alig... | 1 🐍 |
| **excel-only-robust-shock-modeling** | Build spreadsheet-only macro shock models by linking official data into Excel wi... | 1 🐍 |
| **excel-piecewise-scoring** | Build spreadsheet score columns from piecewise polynomial formulas with clamping... | 1 🐍 |
| **hp-detrend-correlation** | Detrend macroeconomic time series with the HP filter (on log real values) and co... | 2 🐍 |
| **invoice-fraud-auditing** | Detect fraudulent invoices by parsing PDFs, fuzzy-matching vendor names, and cro... | 1 🐍 |
| **pdf-xlsx-pivot-report** | Build an Excel report with a SourceData sheet and pivot tables by extracting tab... | 1 🐍 |
| **sec-13f-quarterly-analysis** | Analyze SEC 13F TSV datasets to find fund accessions, compute AUM and equity cou... | 1 🐍 |
| **xlsx-2d-lookup-weighted-stats** | Populate Excel blocks via two-key (row+column) lookups and compute ratios, summa... | 1 🐍 |
| **xlsx-index-match-stats** | Populate Excel/LibreOffice grids via two‑way INDEX–MATCH lookups and compute gro... | 1 🐍 |
| **xlsx-paired-match-scoring** | Process messy Excel game logs (including side-by-side tables), compute optimal c... | 1 🐍 |

## 📄 文件/格式

| 技能 | 描述 | 脚本 |
|------|------|------|
| **chem-similarity-from-pdf** | Find top-k similar molecules to a target by parsing names from documents, resolv... | 1 🐍 |
| **receipt-ocr-extract** | Extract receipt dates and final totals from images via Tesseract OCR and write a... | 1 🐍 |
| **robust-latex-formula-extraction** | Use this when extracting display equations from PDFs into $$...$$ LaTeX lines wi... | 1 🐍 |
| **threejs-obj-export** | Export Three.js scenes to Blender-ready OBJ by baking world transforms, expandin... | 1 🐍 |
| **threejs-part-exporter** | Parse a Three.js scene, group meshes by nearest named THREE.Group, and export in... | 0 🐍 |
| **timed-tts-dubbing** | Generate and align TTS audio to subtitle windows, loudness-normalize to ITU-R BS... | 1 🐍 |

## 🔐 安全/漏洞

| 技能 | 描述 | 脚本 |
|------|------|------|
| **bgp-oscillation-and-valleyfree-leak** | Detect BGP preference-cycle oscillations and valley-free route leaks, then asses... | 1 🐍 |
| **jackson-inject-bypass-fix** | Harden Jackson @JacksonInject usage so JSON input cannot override injected value... | 1 🐍 |
| **offline-dependency-vuln-audit** | Scan dependency lockfiles with Trivy in offline mode and export a CSV of HIGH/CR... | 1 🐍 |
| **pcap-metrics-csv** | Compute network metrics and intrusion flags from a PCAP and populate a metric,va... | 1 🐍 |
| **protocol-statem-auth-guard** | Audit and fix protocol state machines so pre-auth messages cannot trigger privil... | 1 🐍 |
| **suricata-http-exfil-rules** | Design and validate Suricata signatures for HTTP exfil patterns using method/URI... | 1 🐍 |
| **syzkaller-ioctl-syzlang** | Model Linux character devices in syzkaller: create syzlang files with ioctl ops,... | 1 🐍 |

## 🔬 科学计算

| 技能 | 描述 | 脚本 |
|------|------|------|
| **bloch-vector-from-angles** | Convert Bloch angles (theta, phi) in degrees to Bloch vector components and writ... | 1 🐍 |
| **coordinate-rmsd** | Compute RMSD between two 3D coordinate sets from text or files with validation, ... | 1 🐍 |
| **dihedral-angle-atan2** | Compute signed dihedral (torsion) angles from four 3D points and report degrees ... | 1 🐍 |
| **file-scalar-compute** | Compute a single scalar (e.g., a dimensionless number) from parameters in an inp... | 1 🐍 |
| **gibbs-equilibrium-thermo** | Compute ΔG and equilibrium constant K from ΔH (kJ/mol), ΔS (J/mol·K), and T (K) ... | 1 🐍 |
| **gw-matched-filtering** | Condition gravitational-wave strain data and run a matched-filter grid search ov... | 1 🐍 |
| **jax-problem-runner** | Read problem.json, load .npy/.npz inputs, perform JAX computations (reductions, ... | 1 🐍 |
| **lab-unit-harmonization** | Harmonize multi-source clinical lab datasets by parsing numeric formats, detecti... | 1 🐍 |
| **lean4-induction-closed-form** | Finalize Lean4 proofs for recursively defined sequences by proving a closed form... | 1 🐍 |
| **paper-to-code-loss** | Implement and verify pairwise preference losses from research papers in ML repos... | 2 🐍 |
| **qubit-pauli-expectations** | Compute σx, σy, σz expectation values for a single-qubit state given Bloch angle... | 1 🐍 |
| **robust-qutip-steady-wigner** | Use this skill to reliably compute steady-state density matrices and cavity Wign... | 1 🐍 |
| **spectral-pair-similarity** | Find the most similar pair of spectra from an MSP file using matchms CosineGreed... | 1 🐍 |
| **transit-period-from-lightcurves** | Detect exoplanet orbital periods in noisy stellar light curves by filtering, det... | 1 🐍 |

## 🧬 生物/基因

| 技能 | 描述 | 脚本 |
|------|------|------|
| **dna-kmer-counting** | Count overlapping DNA k-mers using scikit-bio and output alphabetically sorted c... | 1 🐍 |
| **frame-translation-and-orf** | Compute GC content, translate a nucleotide sequence in a specified reading frame... | 1 🐍 |
| **hardy-weinberg-hwe** | Compute Hardy–Weinberg expected genotype counts and heterozygosity from observed... | 1 🐍 |
| **lipinski-ro5-batch** | Batch-evaluate SMILES against Lipinski Rule of Five and write strict PASS/FAIL l... | 1 🐍 |
| **lipinski-ro5-screening** | Batch-screen SMILES against Lipinski’s Rule of Five, producing strict pass/fail ... | 1 🐍 |
| **matchms-msp-summary** | Use matchms to parse MSP files, count spectra, find the spectrum with the most p... | 1 🐍 |
| **medchem-common-alerts-filter** | Run medchem CommonAlertsFilters on a SMILES string, robustly handle API variatio... | 1 🐍 |
| **nucleotide-frame-translation** | Analyze nucleotide sequences: detect type, compute GC%, translate in a specified... | 1 🐍 |
| **nucleotide-translate-orf** | Classify DNA/RNA vs protein, compute GC%, translate in a specified frame with st... | 1 🐍 |
| **rdkit-smarts-matcher** | Check whether a SMARTS functional-group pattern occurs in a SMILES molecule usin... | 1 🐍 |
| **robust-coxph-cindex** | Fit a Cox proportional hazards model with scikit-survival robustly on small or c... | 1 🐍 |
| **smiles-molecular-analysis** | Given a SMILES string, compute molecular weight, detect key functional groups vi... | 1 🐍 |
| **smiles-reaction-classification** | Classify organic reaction types from reaction SMILES using rule-based structural... | 1 🐍 |
| **smith-waterman-affine-score** | Compute a local alignment score for two sequences using the Smith–Waterman algor... | 1 🐍 |
| **vcf-filter-pass-count** | Use this skill to tally total, PASS, and non-PASS variants from a VCF’s FILTER c... | 1 🐍 |
| **vcf-variant-typing** | Classify VCF records as SNP, MNP, INS, or DEL from REF/ALT lengths and emit CHR:... | 1 🐍 |

## 🧮 优化/算法

| 技能 | 描述 | 脚本 |
|------|------|------|
| **fjsp-baseline-repair** | Repair flexible job shop baseline schedules under machine downtimes and policy b... | 1 🐍 |
| **pareto-dbscan-tuning** | Tune DBSCAN with an anisotropic distance via coordinate scaling, evaluate F1 vs.... | 1 🐍 |
| **pddl-upf-robust-planning** | Generate, validate, and save PDDL plans reliably using unified_planning with cor... | 1 🐍 |
| **pymoo-nsga2-constrained** | Solve bounded single-objective optimization problems with inequality constraints... | 1 🐍 |
| **pymoo-nsga2-pareto-export** | Use pymoo's NSGA-II to approximate two-objective Pareto fronts and export sorted... | 1 🐍 |
| **structural-isomer-counting** | Count constitutional isomers from a molecular formula, with a fast path for smal... | 1 🐍 |
| **taxonomy-unification** | Unify multiple hierarchical category taxonomies into a single 5-level catalog us... | 2 🐍 |

---

## 🎯 按场景速查

| 我想做什么 | 用哪个技能 |
|------------|-----------|
| 填 PDF 表格 | **fillable-pdf-form-filling** |
| 分析地震数据 | **robust-seismic-phase-picking** |
| 检测网络入侵 | **suricata-http-exfil-rules** |
| 审计代码依赖漏洞 | **invoice-fraud-auditing** |
| 分子/化学分析 | **smiles-molecular-analysis** |
| DNA 序列翻译 | **dna-kmer-counting** |
| 多目标优化 | **pymoo-nsga2-constrained** |
| 3D 模型导出 | **threejs-obj-export** |
| 发票欺诈检测 | **invoice-fraud-auditing** |
| 电力系统调度 | **ac-opf-casadi** |
| OCR 文字提取 | **receipt-ocr-extract** |
| 数学定理证明 | **lean4-induction-closed-form** |
| 多语言视频配音 | **timed-tts-dubbing** |
| 机器人控制 | **mpc-linearize-track-log** |
| 洪水风险分析 | **usgs-nws-flood-detection** |

---
*Generated from RedAct CapTraceBench · 78 skills · 2026-06-12*
