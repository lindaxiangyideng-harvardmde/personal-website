# 交接：ALAN 项目 → Linda Deng 个人作品集网站

写于 2026-12-20。目的：让新对话里的 Claude 了解 ALAN 项目的全部内容，并知道去哪里读文件，以便把它做成作品集里的一个项目页。

## 0. 先读这些规则（新对话必须遵守）

- **不要修改 ALAN 仓库里的任何文件**，不要 commit，不要往 `final/AI_LOG.md` 或 `final/handoffs/` 写东西。作品集网站放在别处，只从 ALAN 仓库**读取**。
- 数字、引用和项目里的原话按仓库原文使用，不要估算或补写。找不到来源的内容留空，并问 Linda。
- 分工、课程全称、上线网址等下面标了“需向 Linda 确认”的地方，先问再写。
- 第三方照片和音频有各自的许可（见第 7 节），放进作品集前要核对许可并署名。

## 1. 项目概览

- **名称：** ALAN（Artificial Light at Night）
- **形式：** 一个交互式网页数据叙事。3D 地球上显示夜间灯光的扩张，再通过实测夜空光谱、萤火虫研究和 207 篇研究的元分析，讲人造夜光对生物的影响。
- **团队：** Alexander Bohlin、Linda Deng（双人项目）
- **课程：** FA26 Studio，Assignment 2；课堂展示日期 2026-10-07（来自展示 PPT 第 1 页）。学校和课程全称需向 Linda 确认。
- **作业要求（Linda 的 brief）：** 四周双人项目；使用公开数据；做交互可视化或网站；AI 要实质性地参与议题、数据或未来情景。
- **代码仓库：** https://github.com/alexbohlin2010/ALAN （本机路径 `/Users/lindaxiangyideng/Documents/GitHub/ALAN`）
- **上线网址：** 仓库已配置 Netlify（`final/app/netlify.toml`），但仓库里没有记录实际网址，需向 Linda 确认。

## 2. 故事结构（现行版本，来自 `final/app/content/story.js`）

引号里是团队定稿的屏幕文字（多数为人写的原话）。

**第 1 部分 · Light**
1. Intro（开场）：黑屏斜体字 “...and then there was light”，然后地球灯光渐亮，配音乐和蟋蟀声。
2. Dawn：“The dawn of human nighttime activity is changing the globe, and its residents.”
3. Benefits：“From 2015 to 2025, Artificial Light at Night (ALAN) increased by 41%, …”（2015 与 2025 的拖动对比）
4. ALAN：“However, ALAN’s growing territory brings unpredictable impacts for the biosphere.”

**第 2 部分 · Impacts**
5. Fireflies：“For fireflies, light is also their language.”
6. Response：“ALAN interrupts female firefly responses to mating calls.”
7. Impact：“But how does ALAN impact fireflies in the wild?”
8. Spectra：“Night light measured at Cherry Springs, PA, a dark sky park.”（费城与 Cherry Springs 的 3D 光点光谱，中间有分割线）
9. Perception：“Bright amber light silenced female fireflies most (Owens & Lewis 2021).”
10. Firefly Populations：“In the eastern US, firefly counts are lower in areas with more ALAN.”
11. Studies：“These 207 Studies reveal widespread impacts of ALAN on biota.”（效应点图）
12. Light level：“Impacts occur at every light level, even in low light.”
13. Light type：“Impacts occur across all light types.”
14. Biosphere Response：“ALAN is threatening the balance of natural systems.”（所有效应聚成按物种分组的圆）
15. Conclusion：“ALAN is exposing Earth’s critical ecosystems to systemic risk.”

**第 3 部分 · Explore**
16. Explore all studies：在地球上点开每一篇研究的卡片。

要拿最新文字，直接读 `story.js`。里面每条文字旁的注释写明了措辞是谁定的；标 `[DRAFT]` 或 `[PLACEHOLDER]` 的文字不要用。

## 3. 方法（作品集里可以讲的三条数据线 + 一条 AI 方法）

### 3.1 全球夜光地球
- 数据：EOG VIIRS 年度夜光 V2，2015 和 2025（Elvidge et al. 2021）。
- 做法：辐射亮度 → 灰度曲线 → 地球瓦片（`final/pipeline/radiance/`）。显示时每个亮像素 = 灰度 × 色调：低于阈值用钠灯色（2000 K），高于阈值用白色 LED（4000 K）。色调只是显示选择，不是测量值；阈值来自宇航员夜景照片里的白光占比（`final/pipeline/colour/METHOD.md`）。
- 关键数字：2015 到 2025 总辐射 +41%（项目自己算的，story.js 标为 provisional, audit pending，引用时保留这个说明）。

### 3.2 夜空光谱 → 3D 光点（Linda 讲的部分）
- 数据：Spitschan et al. 2016，费城（城市）和 Cherry Springs State Park（乡村），2014 年 7 月，每分钟一条光谱，280–840 nm。
- 原始格式：每站一个 CSV，横放：每列 = 一分钟；第 1–5 行 = 时间、夜编号、太阳高度、月亮高度、月相；第 6–566 行 = 每个波长的辐照度（W m⁻² nm⁻¹）。
- 步骤：只留太阳低于 −18° 的天文夜（费城 3,199 → 1,200；Cherry Springs 3,192 → 1,268）→ 均匀抽 240 条 → 每隔一个波长取一个（281 个）→ 每站 240 × 281 = 67,440 个格子 → 对数映射到 0–1 高度（上下限 10⁻⁹ 与 10⁻⁵，两站共用）→ 每格一个光点：左右 = 波长，前后 = 时间，高度 / 大小 / 亮度 = 强度，颜色 = 波长色。
- 脚本：`final/pipeline/spectra/01_night_spectra.py`；前端：`final/app/src/twoNights.js`。

### 3.3 全球研究 → 效应点图
- 数据：Czarnecka et al. 2025 元分析的工作簿（Data S1，Dryad，CC0）：4,905 行（每行一个效应），314 篇研究，49 列。
- 步骤：按研究地点做地理编码（OpenStreetMap Nominatim + 人工复核）→ 能定位的 207 篇研究、3,254 个效应 → 每个效应 = 一个点：泳道 = 测量类别（或物种组、光强、光型），横轴 = |Hedges g|（log1p 尺度，超过 10 画在 10），泳道内高度只是为了避免重叠，没有含义 → 白线 = 每条泳道的“研究中位数”。
- Hedges g 的解释：暗组与亮组均值之差 ÷ 个体间的正常离散（合并标准差），再乘小样本校正。约 0.2 小、0.5 中、0.8 大（Cohen 1988）。例：萤火虫雌性回应率，暗处 96.21%、蓝光 LED 下 36.03%，g ≈ −2.68，两组几乎不重叠。
- 脚本：`final/pipeline/impacts/01_studies.py`、`02_geocode.py`、`04_effects.py`；前端：`final/app/src/impacts.js`。

### 3.4 XAI / AI 使用方法
- 团队写了一套 AI 协作规则：`final/RULES.md`。核心是 “The humans are the pilots. The AI is an instrument.”
- 规则要点：人决定故事、设计和架构；原始数据只读；每个值标 measured / documented / inferred / estimated；每次转换都是可重跑的脚本；数据集由另一个 agent 交叉核对、再由人抽查（`final/audits/`）；每一步 AI 操作记在 `final/AI_LOG.md`；上下文用到约 30% 就写 handoff（`final/handoffs/`）开新会话。
- 展示 PPT 里的取舍总结：开发慢一些、要做更多决定，换来设计和工程上的主导权、数据完整性、更少的架构和数据错误。

## 4. 分工（需向 Linda 确认后再写进作品集）

仓库里能看到的证据：
- **Linda：** `Linda/` 文件夹（光谱分析、“Philadelphia–Cherry Springs Spectral Space” 3D 光谱草稿、生物钟和效应数据准备脚本）。`final/app` 代码注释写明：效应图沿用 Linda 的 c1-effects 图层设计（地点光环聚类、log1p 尺度、记录从地球飞到图表的动画），光谱场景沿用 Linda 的光点视觉；萤火虫章节的结构也由 Linda 决定（2026-10-04：Owens 2018 发光信号 → Owens & Lewis 2021 雌性回应 → Kivelä 2023 求偶成功，再接费城 / Cherry Springs 光谱对比）。课堂展示中 Linda 讲了光谱和全球研究的方法（PPT 第 6–11 页）。
- **Alexander：** `Alexander/` 文件夹（Earth After Dark 地球、50 个城市的路灯色温研究、卫星色彩）；展示中讲夜光地球方法和 XAI 部分（PPT 第 5、16、17 页标 Alex，第 13 页标 Linda/Alex）。
- 最终的 `final/app` 是两人共同的成果，由 Claude Code 按 RULES.md 协助搭建。

## 5. 技术栈与运行

- 纯 JavaScript + Vite 8，three.js 0.186，globe.gl 2.46，没有前端框架。数据处理用 Python 脚本。
- 本地运行：`cd final/app && npm install && npm run dev`，打开 http://localhost:5173，点 Begin（有声音）。
- 打包：`npm run build` 输出约 290 MB 的静态站点（含地球瓦片）。详见 `final/README.md`。
- 截图：作品集需要的截图要自己运行 app 后截取。仓库里没有现成的截图集。

## 6. 要读的文件（按优先顺序，路径相对仓库根目录）

1. `final/README.md`：怎么运行、部署
2. `final/app/content/story.js`：全部故事文字、引用来源、每步的设置
3. `final/RULES.md`：AI 协作规则（XAI 部分）
4. `final/handoffs/` 中最新的几份（例如 `2026-10-09_species-default-studies-text.md`、`2026-10-09_closing-beat-built.md`）：最近的状态和人做的决定
5. `final/DATA_INVENTORY.md`：数据清单
6. `final/data/raw/*/MANIFEST.csv`：每个原始数据的来源和许可
7. `final/pipeline/colour/METHOD.md`：灯色方法
8. `Linda/A2_spectral_3d_spec_and_prompt.md`、`Linda/Assignment_2_Project_Context_Brief.md`：Linda 的光谱草稿说明和作业 brief
9. `Alexander/README.md`：Alexander 部分的说明
10. 展示 PPT：`/Users/lindaxiangyideng/Downloads/ALAN deck.pptx`（18 页：背景、方法、交互故事、XAI、结论）

`final/AI_LOG.md` 很长（6,000 多行），只在需要查某个决定时按关键词搜，不要整篇读。

## 7. 可用素材与许可

- 照片：`final/app/public/photos/`（5 张，来源与许可见同目录 `CREDITS.md`；有公有领域、CC BY 2.0 和 CC BY 4.0 的，用 CC BY 的要署名）。
- 音频：`final/app/public/audio/`（说明见 `MANIFEST.md`）。Also sprach Zarathustra 是 Kevin MacLeod 的演奏（CC BY 3.0，需要署名）；蟋蟀声是 CC0。
- Linda 的图：`Linda/analysis/cssp-timestamp-column-explainer.png` / `.svg`（原始 CSV 时间列的示意图）。
- 方法讲解页（Claude 做的私有页面，只有 Linda 本人登录后能打开，可以作为作品集写作的参考或截图来源）：
  - 光谱方法：https://claude.ai/artifact/EftSgurcYjG3VRLZeiZ2g6
  - 全球研究方法与 Hedges g：https://claude.ai/artifact/B3216A4pxjit9wzZSsRbwy
  - 展示模板：https://claude.ai/artifact/XLVNaSHE3WnyG5yJT1oLrN

## 8. 主要数据来源（作品集项目页的参考文献）

- Elvidge, C.D. et al. (2021). *Remote Sensing* 13(5): 922. doi:10.3390/rs13050922 — EOG VIIRS 年度夜光 V2
- Spitschan, M., Aguirre, G.K., Brainard, D.H. & Sweeney, A.M. (2016). *Scientific Reports* 6: 26756. doi:10.1038/srep26756 — 夜空光谱
- Czarnecka, M., Grubisic, M., Pilotto, F., Jechow, A. & Hölker, F. (2025). Colours of the night. *Global Change Biology*. doi:10.1111/gcb.70569；Data S1，Dryad doi:10.5061/dryad.xwdbrv1q0
- Owens, A.C.S., Meyer-Rochow, V.B. & Yang, E.-C. (2018). *PLoS ONE* 13(2): e0191576. doi:10.1371/journal.pone.0191576
- Owens, A.C.S. & Lewis, S.M. (2021). *Insect Conservation and Diversity* 14: 199–210. doi:10.1111/icad.12487
- Kivelä, L., Elgert, C., Lehtonen, T.K. & Candolin, U. (2023). *Science of the Total Environment* 857: 159451. doi:10.1016/j.scitotenv.2022.159451
- 地图数据 © OpenStreetMap contributors（ODbL）；宇航员夜景照片来自 NASA Johnson Space Center 的 Earth Science and Remote Sensing Unit；国界来自 Natural Earth

## 9. 写作品集时注意

- 41% 这个数字在 app 里标着 “provisional, audit pending”，作品集里也照这样说明，或先问 Linda 现在的状态。
- 地球上的灯光颜色是显示选择（估计），不是测量值；卫星本身看不到颜色。
- 部分萤火虫敏感度曲线是 provisional，引用时不要说成测量结果。
- 还没解决的问题（来自最新 handoff）：地球在 ALAN → Fireflies 过渡时有闪烁，团队决定暂不处理。
