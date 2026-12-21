# Handoff：CREASE → 个人作品集网站

> 给另一个对话中的 Claude。这份文档是 Linda Deng 的项目 CREASE 的完整背景，用来做她的个人作品集网站。默认用中文交流；网站上的文案用英文。

---

## 0. 先读这里：文件去哪里拿

另一个对话**看不到**原 project 的文档，也**看不到**本地文件夹，除非用户在 Claude 桌面 app 里通过「+ → Add folder」连接了这个文件夹：

`/Users/lindaxiangyideng/Desktop/2026FA/Tangible Interfaces/final project`

**读取顺序（最重要的在前）**

| 优先级 | 路径（相对主文件夹） | 内容 | 网站用途 |
|---|---|---|---|
| 1 | `CREASE_Final_Submission/Tangible_Interfaces_CHI_2027__CREASE_paper.pdf` | 最终论文（9 页） | 文案的权威来源 |
| 1 | `CREASE_Final_Submission/Tangible_Interfaces_CHI_2027__CREASE_poster.pdf` | 最终 A0 海报 | 结构、图、简洁文案 |
| 1 | `CREASE_Final_Submission/crease_final_figma.png` (16 MB) | 最终 Figma 视觉稿 | Hero 图或 key visual |
| 1 | `CREASE_Final_Submission/Crease_demo.mp4` (77 MB) | 最终 demo 视频 | 嵌入视频，需压缩或放 Vimeo/YouTube |
| 1 | `CREASE_Final_Submission/Group5_Crease.pptx` | 课程终期 presentation | 图片素材、叙事顺序 |
| 2 | `figures/crease_study_procedure_final.png` | 最终实验流程图 | Method 部分 |
| 2 | `analysis/semantic_distance_by_step.png`, `analysis/semantic_distance_results.xlsx` | 3 人语义距离结果 | Results 部分 |
| 2 | `photos/drive-download-20261205T172005Z-1-001/*.HEIC` | pilot 过程照片（S1/S2/S4/S5） | 过程图，需转成 JPG/WebP |
| 2 | `Crease Study Workflow_1125.pdf` | 最终 study workflow | Method 部分 |
| 3 | `3d/`（Rhino `.3dm`、`.3mf`、`folding design.dwg`） | 折纸、结构设计 | 可截图展示 fabrication |
| 3 | `demo/Crease_demo_v3–v5.mp4`, DJI 原始素材 | 旧版 demo | 剪辑 B-roll |
| 3 | `open scene/Crease_opening_v1/v2.mp4` | 开场视频 | 可当 hero loop |
| 3 | 根目录 `.md` 文档：`Crease_Project_Handoff.md`（概念、场景、slide 文案、references）、`Crease_Study_Protocol.md`、`Crease_Final_Plan_CHI.md`、`Postcard_Folding_Concept.md`、`Postcard_Folding_final_v1.md` | 设计过程文档 | 补充 process 叙事 |
| 3 | `team/Rebecca_Folding_ThoughtMeasurement.pdf` | 队友 Rebecca 的方案 | 仅作背景 |

**不要用**
- `open scene/` 里下载的 YouTube 参考片段：第三方素材，没有版权。
- `demo/` 里的 Cognitive Mixer 视频：属于另一门课（FDEP）。
- FDEP 相关文档（`Asynchronous_Cognition_Handoff.md`、`Intervention_Concepts_v2.md`、`Cognitive_Mixer_Handoff.md`、`FDEP_Final_Paper_Brief.md`）。这些不属于 CREASE。注意 P01 的题目叫 "Cognitive Mixer"，只是题目名，不要混淆。

**线上资料（可能需要用户分享权限）**
- Google Drive 文件夹：https://drive.google.com/drive/folders/1b6u86zQJLMdFRDbU0b5ViTnCtXXFx4-r
  - 其中 `Crease_semantic_distance_data`（Google Sheet）和 `Crease_semantic_distance.ipynb`（Colab）。
- Claude Docs（默认私有）：
  - Study Workflow：https://claude.ai/artifact/EoK3DhTW2ZaKnS228pEBuC
  - Judge Protocol：https://claude.ai/artifact/PJRYN1padKzbQgm7UcNq5h

---

## 1. 项目一览

- **名称**：CREASE（课程中曾叫 "Postcard to Future Self"）
- **论文标题**：*CREASE: Embodied Thinking for Memory and Creativity*
- **海报标题**：*CREASE: A Smart Foldable Paper for Creative Thinking and Metacognition*
- **课程**：MIT MAS.834 Tangible Interfaces，Prof. Hiroshi Ishii，Fall 2026
- **时间**：2026 年秋季。课程 final 已于 12/8 提交。
- **目标**：投 CHI 2027 Posters / Late-Breaking Work，截止 2027 年 1 月 21 日 AoE。目前是投稿准备中，不要写成 "accepted"。
- **团队**：
  - Eleanor Li（Harvard MDE）
  - Rebecca Rolland（Harvard GSD MDes）
  - **Linda Deng（Harvard MDE）**
  - Minyoung Hwang（MIT CSAIL）
  - Haoran Li（Harvard GSE LDIT）
  - 论文作者还包括 Ruiwen Peng（MIT Media Lab）和 Hiroshi Ishii。

**One-liner（英文，可直接用）**
> A writable, foldable paper that lets people rediscover their own unfinished ideas: refolding the same sheet places fragments side by side that were never meant to meet, while an AI only reflects back what the person wrote.

**Short intro（英文，约 60 词）**
> When a creative project stalls, generative AI can offer a finished answer before we have worked an idea through. CREASE tests a different default. A person writes fragments of an unfinished idea on a paper sheet, folds it away, and refolds it days later. Copper contacts sense each fold, and an AI reflects back only the fragments the fold brings together. The person stays in charge.

---

## 2. 概念与设计原则

**问题**
- 生成式 AI 默认直接给出完成品，人容易变成"机器输出的编辑者"。
- CREASE 的立场是：创意决策权默认属于人，AI 只做辅助。

**核心机制**
- 所有字写在**同一张纸**上，位置是固定的。
- 折叠只改变哪些字相邻，同时遮住一部分、露出一部分。
- 人无法完全预测哪些碎片会相遇，所以会产生**未计划的配对**，从而重新看待自己之前的想法。
- 这张纸也是思考变化的可见记录。

**理论依据**
- 远距离联想（Mednick 1962）
- 孵化效应（Sio & Ormerod 2009；Baird et al. 2012）
- 创造性元认知（Lebuda & Benedek 2023）
- 认识性行动（Kirsh & Maglio 1994）
- 具身交互（Klemmer et al. 2006）

**文化参照**：折信、日本折形（origata）、超现实主义折叠画（exquisite corpse）、flexagon。

**AI 原则**
- AI never leads。
- AI 只读取当前折叠叠在一起的字，看不到整张纸。
- 每条回应都指回来源字迹。

**两种模式**
- **Creativity（主模式）**：打开纸，把旧碎片重新折成新组合，重新思考一个未完成的想法。
- **Memory（未测试）**：按原折叠顺序的倒序打开，回到一段过去的经历。海报场景为 "A boat for a future self"：把一段夏天的记忆折成一只船，多年后再打开。

**海报中的三种使用方式**
- Abstraction：从一处折叠中找出一个问题。
- Creativity：把不同面上的想法折到一起。
- Memory：回溯之前的想法。

**研究问题**
- **RQ1（Creativity）**：回到一个未完成的想法时，重新折叠同一张写过的纸，能否帮助人注意到自己思维中意想不到的联系？AI 的反思又能增加什么？
- **RQ2（Memory）**：折叠形态和动作回放，对回忆有什么作用？AI 的解读如何影响人后来对同一事件的理解？

---

## 3. 原型（技术）

- 纸被分成网格面板。论文测试过正交/斜向、规则/不规则等多种折痕，最终选了网格。
- 正面：每个面板一圈**铜箔边框**，相邻边框之间留缝隔绝。
- 背面：每个边框通过一个小孔连接铜箔走线，统一引到纸的一条边，再接导线。这样导线不会挡住折叠。
- **Arduino Uno** 成对扫描面板，两个边框接触时，通过 USB serial 报出两者 ID。软件用网格查表推断是哪条折痕。
- AI（Claude，固定 prompt）读取被叠在一起的字，生成反思。反思显示在手机上，或投影在折叠的纸上。数字界面同时显示建模后的折叠形态。
- 另有一个电容式折纸模块版本。
- 3D 文件在 `3d/` 文件夹。

**流程（海报 Fig.）**
1. Fold：两个面板接触
2. Arduino 报出接触对
3. 软件推断折痕
4. AI 只读这次折叠叠在一起的字
5. 反思出现在折叠上

---

## 4. Pilot study 与结果

**参与者**：3 名团队成员，各带一个未完成的项目。
- P01：Cognitive Mixer（brainstorming 阶段）
- P02：planter（收敛阶段）
- P03：关于 Cluj 的电影（收敛阶段）

**流程**
1. 写下起始问题（Step 1）
2. 折叠后放 2–3 天
3. 打开（S4），写 3 个想法
4. 重新折叠（S5），再写 3 个想法
5. 之后才出现 AI 反思、chatbot 对照和问卷

结果只反映折叠本身的作用，因为 AI 回应出现在纸上活动之后。

**评估体系（Linda 设计）**
- **语义距离**：用 all-mpnet-base-v2 句向量，计算每个想法与 Step 1 起始问题的 1 − cosine，主比较为 S5 − S4。
- **同伴评审**：4 名 judge，采用 CAT（Amabile 的共识评估技术）改编版。评分项为：整体创意、originality、usefulness/fit、development（1–5），fixation（1/0）。

**结果**

| | S4 | S5 | S5 − S4 |
|---|---|---|---|
| P01（brainstorming） | 0.670 | 0.745 | **+0.075**（发散） |
| P02（narrowing） | 0.690 | 0.631 | **−0.059**（收敛） |
| P03（narrowing） | 0.661 | 0.571 | **−0.090**（收敛） |

**解读**
- 变化方向与项目阶段一致：每个人都沿着自己原有的方向走得更远。
- 这是折叠可能同时支持发散和收敛两种思维的早期迹象。

**例子（海报 Fig. 6）**：P01 重新折叠后，"Categorized Behaviors" 与 "Efficiency" 相邻，她写下 "Agency might improve efficiency"。这发生在任何 AI 回应之前。

**局限**
- 内部 pilot，n = 3。
- 没有独立的创意评分。
- AI 部分和 Memory 模式未测试。

**未来研究**
- 纸的形式是否改变思维（单张 vs 散页 vs 手卷）
- AI 反思何时有帮助
- 回放折叠能否帮助回忆
- 折叠能否在人与人之间传递想法

**不要引用**：早期 spaCy 词向量的预览结果（P01 方向相反）。网站只用上表数据。

---

## 5. Linda 的角色（作品集重点）

**职责**：Experiment design 与 creativity evaluation 负责人。

1. **实验设计**：设计完整的 study 流程（8 步、3 阶段）、等待间隔、条件和对照（卡片+AI vs chatbot）。撰写 Study Protocol、Participant Protocol 和 Judge Protocol。
2. **创意评估体系**：
   - 把 CAT 改编为同伴评审，并设计 fixation 指标。
   - 设计语义距离指标：选模型、定义距离、确定 S5 − S4 为主比较。
3. **分析流程**：搭建 Colab notebook，可直接读 Google Sheet；准备 Excel 数据模板；跑出 3 人结果并作解读（发散/收敛）。
4. **可视化**：绘制实验流程图和语义距离结果图（`figures/`、`analysis/`）。
5. **论文与海报**：撰写 pilot 和 evaluation 部分，参与论文结构修订和海报制作。

> ⚠️ 每一项贡献的措辞，请先和 Linda 确认，尤其是原型硬件、视频和 Figma 视觉稿分别由谁主导，不要替她认领队友的工作。

**可提炼的技能标签**：Experiment Design · Creativity Evaluation · NLP / Sentence Embeddings · Python (Colab) · Tangible Interaction · Human-AI Interaction · Research through Design · Arduino · Academic Writing (CHI)

---

## 6. 建议的网站项目页结构

1. **Hero**：`crease_final_figma.png` 或开场视频 loop，加 one-liner。
2. **Overview**：Role / Team / Course / Duration / Tools / Status: CHI 2027 Posters (submitting)。
3. **Problem**：AI 默认替人完成 → 人的主导权。
4. **Concept**：一张纸、固定位置、折叠产生未计划配对，配海报 Fig.1 的 A/B 示意图。
5. **Prototype**：铜箔正反面照片、5 步 fold → AI 流程、demo 视频。
6. **Study（Linda 的重点）**：流程图、评估体系（语义距离 + CAT）。
7. **Results**：S4→S5 图表、P01 例子。
8. **Reflection / Next**：局限和未来研究。
9. **Credits**：完整团队、课程和导师。

---

## 7. 注意事项

- **隐私**：pilot 照片和参与者手写内容来自团队成员，公开前先征得同意，必要时模糊处理文字。
- **大文件**：视频 77 MB、Figma PNG 16 MB，网站使用前需要压缩。HEIC 需转格式。
- **状态措辞**：论文写的是 "pilot with three team members"，不要夸大成正式用户研究。
- **作者署名**：海报列 5 位学生，论文另加 Ruiwen Peng 和 Hiroshi Ishii，引用时以论文为准。
