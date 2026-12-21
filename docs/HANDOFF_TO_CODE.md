# 交接：网站改版 → Code 模式

写于 2026-12-20，给接手的 Code 模式对话。前面的设计讨论都在一个 Claude 对话里完成，这份文件告诉你现在的状态、要做什么、不要做什么。

和 Linda 交流用中文，网站上的文案用英文。

---

## 0. 先读这些（按顺序）

1. `WEBSITE_VISION.md`（仓库根目录）：网站要做成什么样、已经确定的决定、还没确定的事、内容规则。**这是唯一的权威来源**，和这份交接冲突时以它为准。
2. `CLAUDE.md`（仓库根目录）：工作规则。
3. `docs/prototypes/enfilade-greybox.html`：当前的可交互灰模，**场景结构、展厅尺寸、镜头站位、交互逻辑都可以直接参考**。用浏览器打开就能看（需要联网加载 three.js）。
4. `docs/handoffs/`：Haven、Crease、ALAN、MAS 四份项目交接，写案例页文案时用。
5. 现有网站代码：`app/`（尤其是 `app/page.tsx`、`app/HomeScenes.tsx`、`app/ResearchField.tsx`、`app/work/data.ts`、`app/work/[slug]/`）。
6. `docs/redesign-analysis-2026-12-20.md` 只是第一轮分析，**很多方向已被取代**，需要时再查。

## 1. 现在的状态

**已确定**
- 求职定位：AI Product Manager / AI Product Designer。
- 场景：对齐门洞的展厅序列（enfilade），人眼高度视角。室内（白色画廊）和户外（黄昏凉亭 + 通向夕阳的倒影水池）两个版本都满意，目前用按钮切换。
- 展厅顺序：入口 → Haven → Crease → ALAN → MAS → 建筑档案。
- 导航：滚轮、←/→、手机滑动、左上角常驻索引、底部上一间/下一间；每间项目自动运行一遍并出现标题卡；右上角室内/户外切换、List、Résumé。
- 招聘方的快速通道：List（纯文字速览）和 Résumé 永远可以直接打开，不需要进入 3D。

**尚未确定（不要自己替 Linda 决定）**
- 视觉风格：建筑模型风、柔和写实、风格化低多边形三个候选，**没有推荐**。
- 各展厅可玩的互动和全站有趣元素（金丝雀领路、盖章卡等），只是提案。
- 最终保留室内、户外还是两者。
- 定位文案的最终措辞。
- 每个项目里 Linda 个人贡献的措辞。

**还没开始**
- Blender 的任何工作（风格测试暂缓）。
- 把灰模搬进真实网站代码。
- Haven、Crease、MAS 的案例页（现有网站里还没有这三个项目）。

## 2. 这次要做的任务（建议范围，开工前先和 Linda 确认）

**目标：把灰模的场景结构搬进真实网站，做成一个和视觉风格无关、可以上线测试的版本。** 先把骨架和信息架构做对，风格之后再换皮。

建议分步，每一步做完都让 Linda 在本地预览确认：

1. **开分支**，例如 `redesign/enfilade`。不碰 main。
2. **数据层**：在现有 `app/work/data.ts` 的基础上，加入 Haven、Crease、MAS（When AI Advisors Disagree）三个项目的数据，重写 ALAN 的数据（见第 4 节）。为每个项目加上展厅顺序、级别（Featured / Selected / Archive）、媒介类型。文案从 `docs/handoffs/` 起草，**分工措辞标成待确认**。
3. **场景组件**：参考灰模，在首页用 three（仓库已装 0.186.1）实现对齐门洞的展厅序列，包括室内和户外两套外壳、各展厅的灰模物件和自动运行动画、镜头站位与过渡、视角轻微跟随鼠标。场景常驻，不随路由卸载。
4. **界面**：常驻索引、标题卡、上一间/下一间、室内/户外切换、List 视图、Résumé 按钮（链接先留占位，向 Linda 要简历文件）。
5. **路由**：每个项目有真实 URL（如 `/work/haven`），可以直接打开和分享；进入案例页时场景模糊成背景。案例页先用统一模板，内容来自数据层。
6. **无障碍和性能**：开启"减少动画"时镜头直接跳转；没有 WebGL 时退回 List 视图；所有文字都在 HTML 里，搜索引擎能读到；手机上能用。
7. **测试**：`npm run build` 和 `npm test` 通过，本地 `npm run dev` 预览给 Linda 看。

**这次不做**：视觉风格、Blender、未确认的互动（燃气旋钮、关灯萤火虫、拖动折纸、谈判滑块、金丝雀领路、盖章卡）。可以在代码里给这些留好扩展的位置。

## 3. 必须遵守

- **推送到 main 会自动部署上线**（`.github/workflows/deploy.yml`）。只在分支上工作，合并或推送 main 之前必须问 Linda。
- **不夸大**：
  - Haven 的纹影检测只在合成场景测过，电池等功能在 App 里是模拟展示。
  - Crease 是 3 人内部 pilot，CHI 2027 在投稿中，不能写 accepted。
  - MAS 只有描述性结果、样本小，用"suggests""in our sample"。
  - ALAN 的 41% 要保留"provisional"；地球灯光颜色是显示选择，不是测量值。
- **署名**：四个都是团队项目，每页写清所有合作者。
- **隐私**：不放 MAS 参与者的对话、名字、访谈引语；不放 Crease 参与者的手写内容。四份交接文档里提到的私有文件、私有链接和数据位置，都不能进入公开网站。
- **交接文档可能不该公开**：`docs/handoffs/` 里有私有链接和待确认的内容。GitHub 仓库是否公开还没确认。提交前先问 Linda，必要时把 `docs/handoffs/` 加进 `.gitignore`。
- 只用可商用的开放素材（如 CC0），记录来源和许可。
- 有新的决定，更新 `WEBSITE_VISION.md` 和它的决策记录，并提醒 Linda 同步 Claude Project 里的那份副本。

## 4. 已知问题和要问 Linda 的事

- **现有 ALAN 页不准确**：写的是"费城单点测量"，实际是费城和 Cherry Springs 两个站点 + 全球夜光地球 + 207 篇研究的元分析，且是和 Alexander Bohlin 的双人项目。按 `docs/handoffs/ALAN_portfolio_handoff.md` 重写。
- **现有网站里有两个新方案没提到的项目**：MaaS Ecosystem Profit Analyzer 和 Second World。问 Linda 是保留（放在哪个位置）、移到档案还是下线。
- **现有的其他建筑项目**：除了档案里的四个，现有网站还有 Conflict in Light and Dark、Lens on the Move、Intertwined Energy and Human Activities、Hope in Gap。问 Linda 是否也放进档案。
- **简历文件**和希望公开的联系方式（现在只有学校邮箱）。
- **各项目素材**：Haven、Crease 的图片、视频、3D 模型在 Linda 的 Mac 上，路径见各交接文档。用之前先问，大文件要压缩（例如 Crease 的 77 MB 视频、16 MB PNG），HEIC 要转成 JPG 或 WebP。
- **灰模的已知不足**：展品都靠左墙，标题卡在右；户外版是在无法预览的情况下写的，光线和颜色没有实际看过，搬进网站后要先在浏览器里检查。

## 5. 技术备忘

- 仓库：`lindaxiangyideng-harvardmde/personal-website`，本地 `/Users/lindaxiangyideng/Documents/GitHub/personal-website`。
- 框架：vinext（Next.js 风格的 App Router）+ React 19 + three 0.186.1，Cloudflare Workers 部署，Node 版本见 `.node-version`，只用 npm。
- 常用命令：`npm run dev`、`npm run build`、`npm test`。
- 灰模用的是 CDN 上的 three 0.160 和 `Reflector`（户外倒影水池）；搬进仓库时改用已安装的 0.186.1，从 `three/examples/jsm/` 引入扩展。
- 以后接 Blender 时：用 `blender -b -P script.py` 在后台跑脚本，不需要 MCP。macOS 上一般是 `/Applications/Blender.app/Contents/MacOS/Blender`。

## 6. 完成标准

- 在分支上，本地预览能完整走一遍：入口 → 五个展厅 → 案例页 → 返回，室内户外都能切换。
- List 和 Résumé 不进入 3D 也能用；手机上能用；关掉 WebGL 或开启减少动画时仍然能看完全部内容。
- build 和测试通过。
- `WEBSITE_VISION.md` 的决策记录已更新，Linda 看过预览并决定是否合并。
