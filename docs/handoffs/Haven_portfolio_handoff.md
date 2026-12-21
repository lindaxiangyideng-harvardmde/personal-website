# Handoff：Haven 项目 → 个人作品集网站

> 这份文件交给另一个对话里的 Claude，用来把 Haven 项目做成个人作品集网站中的一个项目页。
> 整理日期：2026-12-20。数字和事实以下面列出的源文件为准；有冲突时以代码和 project brief 为准。

---

## 1. 项目一句话

**Haven** 是一个金丝雀造型的室内空气安全系统：摄像头"看见"气体，传感器"确认"它。平时安静地监测，空气变化时发光提醒，危险时鸣叫并闪红光，同时通过中枢屏和手机 App 告诉你家里每个房间的空气状况。

- 课程：Harvard GSD **STU 1231, Fall 2026, Project 3, Section 3**（FA26 Studio A3）
- System pathway：**Symbiont**
- 团队：**Aino Halonen、Jiaming Jessy Li、Linda Deng**（均为 Harvard Master in Design Engineering）
- 作品集主人：**Linda Deng**（下面写"我"指 Linda）
- 标语：**"Live what you breathe."**

## 2. 故事线（来自 Figma 演讲稿 speaker notes，可直接用作作品集叙事）

1. **问题**：我们每天约 2 万次呼吸，90% 时间在室内；室内空气常比室外脏 2–5 倍（ALA / EPA）。家里只有到紧急情况才响的单一功能警报器，其余时间你不知道空气在怎么变。
2. **引子**：Iowa 2026-11-25 军方引爆约 5 吨叠氮化铅、Chernobyl 1986、Ohio 2023 氯乙烯列车脱轨、纽约 2023 野火橙天——每次都是"出事 → 等待 → 被告知（晚、不完整）→ 只能相信"。主张："We have the right to know what's in our air."
3. **感知什么**（六种，筛选标准：看不见/常见于普通家庭/可采取行动/能用平价传感器实时测）：甲烷（天然气，可爆炸）、一氧化碳 CO（无色无味，美国每年 10 万+ 人急诊、400+ 死亡）、PM2.5、NOx（燃烧废气）、VOCs（化学气味）、CO₂（闷，认知表现下降近一半）。没做烟雾（建筑规范已强制烟雾报警器）、氡（需数天到数月测量）、铅（需实验室分析）。
4. **形态**：用空气安全史上最古老的形象——**金丝雀**。
5. **三大支柱**：Sense（气体和空气质量传感器）· See（摄像头用 BOS 背景纹影测光线折射，看见空气流动，**从不录像**，只做实时分析）· Alert（光、声、触觉多模态提醒）。
6. **三级状态**：All clear（安静监测）→ Attention（发光引起注意）→ Get out（鸣叫 + 红色脉冲，提示撤离并呼叫急救）。报警声是真实的金丝雀叫声。
7. **系统尺度**：每个房间的小鸟节点 → 家庭中枢 Hub → 云端 → 手机（不在家也能收到）→ 邻里 → 城市级网络（例如 Cambridge 沿一条街扩散的甲烷泄漏）→ 数据给到相关方主动处理。
8. **竞品**：健康监测器（Airthings、uHoo）没有天然气检测；单一警报器（Kidde、Ring、CO alarm）只在危险时响；Google Nest Protect 2025 年停产；工业光学气体成像相机 $38,000+、需无人机操作。右上角"日常洞察 + 燃气安全"是空白，Haven 填上它。
9. **开放与商业模式**：架构、固件、3D 模型全部开源到 GitHub；硬件 $249 入门套件（节点、底座、中枢），可选订阅 $4.99/月（长期历史、多住宅、洞察）；**安全警报永远免费**。
10. **结语**："Through collective use, we can make our communities healthier, one home at a time."

## 3. 技术系统（来自代码仓库 haven-sense，最可靠）

- **燃气节点 Gas Node（鸟身内）**：Seeed XIAO ESP32S3 Sense（带摄像头，240×240 灰度，约 15 fps，做 BOS 检测）；CO 传感器 DFRobot SEN0466（I2C）；甲烷传感器 DFRobot SEN0565（模拟，用 %LEL 估算）；MAX98357A 功放 + 喇叭（金丝雀叫声，xeno-canto XC347441, CC BY-NC-SA 4.0）；RGB 灯。上电预热 5 分钟；连不上中枢超过 15 秒时用本地简化版 BOS 独立报警。
- **空气小鸟 / 底座**：XIAO ESP32S3 + **Sensirion SEN66**（PM1/2.5/4/10、CO₂、VOC、NOx、温湿度）。
- **中枢 Hub**：Raspberry Pi 5 + 触摸屏，Flask 后端 + React 前端，自建 Wi-Fi 热点 HavenHub；做最终报警判断；完整版 BOS（光流 + 8px 块）；气流可视化 `airflow.py`、换气率 ACH 推算 `ventilation.py`；本地历史 30 天。
- **云端 / 手机**：Supabase；推送、静音、隐私模式；一键拨打 911 / 燃气公司。**视频永不出门。**
- **报警规则**：摄像头看到羽流 **且** CO 或甲烷 ≥ 注意级 → 撤离；只有一方 → 注意；**例外**：CO 按"浓度 × 时间"累计暴露分数（参照 UL 2034）满即撤离。
- **诚实标注（作品集里不要夸大）**：BOS 只在合成场景中测过；甲烷阈值未校准；电池、无线充电底座、给救援人员分享读数在 App 里是模拟展示（原型插电供电）。

## 4. 我（Linda）主要负责的部分（作品集可重点展示）

- 3D 建模与爆炸图：Rhino 模型、交互式 3D 爆炸网页、路径追踪渲染动画
- 图解风格动画（线稿 + 写实元件 + 风线动画）、300 DPI 静帧
- 专业装配图 / 加工图（Rhino Make2D 脚本生成，矢量 PDF）
- Visual Sheet 作品集排版（8 页）
- 传感器系统代码相关工作（haven-sense 仓库，含 window-advisor 分支）

> 分工以 Linda 本人确认为准；团队介绍原文："We designed and built every layer of Haven ourselves, from the 3D-printed enclosure and wiring to the cloud and mobile app."

## 5. 文件在哪里（读取路径）

### 5.1 Linda 的 Mac（需要对话链接到这台电脑，并授权文件夹访问）

根目录：`/Users/lindaxiangyideng/Desktop/2026FA/studio/assignment 3/`

| 路径 | 内容 |
|---|---|
| `exploded scene/video_parts/haven_diagram_video1_10s_draw_wind2.mp4` | **最终版**图解动画：线条画出 + 风线（各两组）+ 炸开，2560×1440，10 秒 |
| `exploded scene/video_parts/haven_diagram_video2_loop_20s.mp4` | 炸开后光效循环（无光→暖光→红光闪烁→暖光→无光），20 秒，无缝循环 |
| `exploded scene/video_parts/haven_diagram_video1_10s.mp4`、`..._draw.mp4`、`..._draw_wind.mp4` | 动画的其他版本（不画线 / 画线 / 风线一组） |
| `exploded scene/video_parts/haven_bird_full_60s_v2.mp4` | 早期 60 秒写实路径追踪动画（降噪版） |
| `exploded scene/stills/haven_closed_wind_300dpi.png`、`haven_exploded_300dpi.png` | 300 DPI 静帧：合起 + 风线；完全炸开 |
| `exploded scene/render/diagram.html` | 渲染器（Three.js + three-gpu-pathtracer + OIDN 降噪），可以重新渲染更高分辨率 |
| `exploded scene/tools/draw_on.py`、`wind_arrows.py`、`export_stills.py` | 画线、风线、静帧脚本 |
| `exploded scene/*.glb`、`bird_baked.glb` | 网页可用的 3D 模型（`1130_exploded.glb`、`1201_combine.glb` 等） |
| `3d/1130_Final_exploded diagram model.3dm` | Rhino 最终模型（组装 / 炸开 / 仅元件三组并排） |
| `3d/1130_body.stl`、`1130_Grill.stl`、`1202_base1.stl`、`1202_base2.stl` | 打印用 STL |
| `3d/drawings/Haven_Assembly_Drawings.pdf` | 装配图（A 总装 + B 去壳内部，ARCH C） |
| `3d/drawings/haven_drawings.py` | 生成装配图的 Rhino 8 脚本 |

其他：代码仓库本地路径 `/Users/lindaxiangyideng/Documents/GitHub/haven-sense`

### 5.2 在线

- **代码仓库**：GitHub `ainohaha/haven-sense`（main 分支；`window-advisor` 分支 / PR #7）
- **Figma 演讲稿（含 speaker notes）**：https://www.figma.com/deck/KJcVqa65XOVBhYV4zsYSUF —— 共 35 页，speaker notes 用 Figma 工具 `use_figma` 只读脚本读取 `slide.speakerNotes`；第 35 页有团队介绍，第 33 页有商业模式，第 31 页有竞品图，第 32 页有"为什么感知这些"
- **Claude artifacts（Linda 账号私有，在她的对话里可以读）**：
  - Haven Visual Sheet（8 页设计画布，所有照片和界面截图都已上传在里面）：https://claude.ai/artifact/D3hHtFCPo2B22LjxjhhJMU
  - Haven Bird Exploded（交互式 3D 爆炸网页）：https://claude.ai/artifact/GDFqALyspwqKSWMp8uhbiQ
  - Every Breath Indoors（网页，可能是项目相关的叙事页）：https://claude.ai/artifact/2XmHDqTAJxDvoW1LWbYNqx
  - Window Advisor 文档：https://claude.ai/artifact/QBiAGjm75DyATMW4BEekaT
  - Gas Leak 数据简报 / 原型方向等早期研究文档也在 artifact 列表里

### 5.3 Claude Project "FA26 studio A3" 里的文档（另一个 project 读不到，需要时请 Linda 复制过去）

- `claude/haven-sensor-system-overview.md`（传感系统通俗版总览，第 3 节的来源）
- `claude/speaker-notes-exploded-animation.md`（爆炸动画讲稿）
- `claude/gas-leak-problem-statement.md`、`gas-leak-sensing-methods.md`、`gas-leak-prototype-directions.md`（早期研究）
- `claude/spatial-user-journey-script.md`、`window-advisor-plan.md`、`exploded-video-plan.md`

### 5.4 只在聊天里上传过、硬盘上位置未知（需要 Linda 重新上传或告诉位置）

- Project brief：`STU1231_F26_P3_Sec3_Haven_01_ProjectBrief.docx`（第 1 节课程、团队、abstract 的来源）
- 最终 Visual Sheet PDF：`04_VisualSheet.pdf`（8 页 Letter 横版，4.4 MB）
- 原始照片（相机原图 6192×4128）：R0000143（原型 + 中枢，绿光，最重要）、R0000189（窗台）、R0000204（冬青丛手捧）、R0000226（逆光户外）、R0000169（所有迭代版本一排）、R0000127（鸟身内部）、R0000133（底座内部）
- 渲染图：Heroshot_1（厨房场景，最新版 1010×1262，分辨率偏低，需要高清原图）、Heroshot_2（暖光鸟 + 木质壁挂底座）、process_1/2（两种底座探索）、process_3（三种胸前格栅 + 内部支架爆炸）
- 界面截图：Hub 4 张（All clear / Attention / Get out / 房间详情）、手机 6 张（三级主页、锁屏通知、房间详情、甲烷曲线）

## 6. 可沿用的视觉语言（来自 Visual Sheet）

- 底色 `#EAE6E0`（与渲染背景一致，图片无缝融合），正文近黑 `#1E2022`，次要灰 `#55585C`，强调色琥珀 `#9A4F17`（来自灯光），分隔线 `#B9B3AA`
- 线稿颜色 `#2F3133`，风线浅灰 `#9EA1A5`
- 字体：标题 Inter Tight，正文 Inter，标签 / 图注 IBM Plex Mono（大写、字距加宽）
- 状态色：All clear 绿 `#3F7D4E`、Attention 橙 `#D2742C`、Get out 红 `#A3322A`
- 图注格式："Fig. 2.1 — …"，技术图纸感

## 7. 建议的作品集项目页结构（供参考，可按网站整体风格调整）

1. 封面：Heroshot_2 或 R0000143 + 标题 Haven + "Live what you breathe."
2. 问题：室内空气 + 历史事件 + "We have the right to know what's in our air."
3. 概念：金丝雀 + 三大支柱 + 三级状态（可嵌 video2 光效循环）
4. 原型：R0000143、R0000189、R0000226、R0000204
5. 内部：图解动画 video1（draw_wind2）+ 内部照片 R0000127 / R0000133 + 元件表
6. 界面：Hub 与手机截图
7. 过程：R0000169 迭代 + 格栅 / 底座探索 + 装配图
8. 系统尺度与开源 + 团队与我的角色

## 8. 注意事项

- 不要把模拟功能写成已实现（见第 3 节"诚实标注"）。
- 摄像头"从不录像"是项目的关键隐私承诺，文案里保留。
- 团队项目：明确标注合作者和 Linda 的个人贡献。
- 渲染器支持更高分辨率重渲染（`render/diagram.html?mode=pt&seg=1&w=…&h=…`，需在 Mac 上运行 `python3 -m http.server 8000`）。
