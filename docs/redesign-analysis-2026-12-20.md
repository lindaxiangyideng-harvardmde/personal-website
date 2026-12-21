# 个人网站改版分析：向 bricelab.dev 学习交互与场景

Dec 20, 2026 · @Linda Deng

> 第一轮分析，部分方向（研究地形图、模型桌等）已被后续决定取代。当前决定以仓库根目录的 WEBSITE_VISION.md 为准。

## 结论速览

你最该从 bricelab.dev 学的不是视觉，而是它的结构：只有一个常驻场景，项目在场景里变形出现，所有导航都在改同一个状态。你现在的“研究地形图”（项目 ↔ 主题 ↔ 阶段的 3D 网络）本身就是一个很好的“场景”，只是现在被自动轮播切碎了。

- **一个场景，不切页**：把网络图升级为常驻的 3D 场景。选中项目时镜头飞过去，项目节点变形为它自己的形态（ALAN 的光谱场、MaaS 的数据网格、菌丝的生长形态）。
- **一个状态，三种输入**：常驻索引列表、键盘 ←/→、滚轮或滑动都只控制“当前项目”。删掉 7.5 秒自动轮播，把控制权还给访客。
- **为求职做减法**：不加“按住进入”这种门槛。首屏 5 秒内要能看懂你是谁、做产品设计还是产品管理，并附一个“30 秒速览”的列表视图，以及简历、LinkedIn、邮箱。

你的代码库已经装了 three 0.186.1，和 bricelab 用的 Three.js 版本号（r186）相同，所以技术上可以直接走同一条路线。

## bricelab.dev 拆解

下面是 2026 年 12 月 20 日在桌面端和手机尺寸下实际操作后记录的，部分实现细节取自作者在 Codrops 上的制作分享。

| 环节 | 它怎么做 | 为什么有效 |
| --- | --- | --- |
| 入场 | 黑屏网格 + 左下角大号百分比 + “SESSION 0X7F3A-BD”编号；加载完成后出现“HOLD TO ENTER THE LAB / OR HOLD SPACE”；按住后以线框扫描的方式揭开房间 | 把加载等待包装成仪式，访客主动“进入”，而不是干等 |
| 场景 | 一个粗野主义混凝土室内：绿植、湿地面、顶部光线和雾。灯光在 Blender 里烘焙，只有地面反射是实时算的 | 场景从不卸载，整个站就是“一个地方” |
| 项目呈现 | 每个项目是悬浮在中央的粒子形体（球、塔、三角、沙漏）。切换时粒子离开旧形体飞向新形体；每个形体由 12 万个采样点组成 | 用同一个物体的变形代替翻页，连续感极强 |
| 镜头与鼠标 | 镜头几乎不动；鼠标搅动一个简化流体，粒子随速度变色；闲置时自己缓慢旋转；右下角实时显示鼠标坐标（X 0.248 · Y 0.331） | 小动作有即时反馈，但不会把人弄晕 |
| 导航 | 左上角常驻 \[ NAV \] 和 \[ INDEX \] 两列，当前项目前有小方块；左右箭头、滚轮、索引列表三种方式切换同一个“当前项目”；左侧竖向进度条 | 访客始终知道自己在哪、还有几个 |
| 标题卡 | 一条引线从形体连到右侧标题：类型、年份、大字名称、“→ VIEW PROJECT” | 像建筑图纸的引出标注，文字和 3D 物体绑定 |
| HUD | 等宽字体、方括号标签、本地时间 + 地点（RÉUNION ISLAND）、坐标读数 | 把界面写成“实验室仪表”，和概念一致 |
| 项目详情 | URL 变为 /work/map，场景模糊退到背景；左栏固定：一句话论点、短段说明、CLIENT / ROLE / YEAR、标签、LIVE SITE；右栏滚动编号画面 01 ANTENNA … 04 NETWORK；末尾是 CTA 和“下一个项目” | 读内容时不离开世界，信息密度也够 |
| About | 同一房间里变成粒子树；右侧一句定位、“可接外包”状态、点击复制邮箱、服务列表 | 联系方式一步到位 |
| 技术 | Three.js r186 + WebGPU（TSL 可回退 WebGL 2）；一个场景 .glb；按 GPU 分 4 档画质，卡顿时自动降档；手机上反射只算一次、粒子更少 | 视觉重但能在中端手机上跑 |

要注意它的目标和你不同：作者是接外包的 3D 开发者，网站本身就是作品，只有 4 个项目。“按住进入”对它是加分，对一天看 50 个作品集的招聘方是门槛。

## lindaxiangyideng.com 现状诊断

内容和概念都比 bricelab 厚，问题出在首页结构和求职定位。以下来自线上实测和 `app/HomeScenes.tsx`、`app/ResearchField.tsx`、`app/about/page.tsx` 的代码。

**值得保留**

- 研究地形图：项目、主题（Data Product、Ecology…）、阶段动词（STAGE → VALIDATE → …）连成一张可拖动旋转的 3D 网络，点击项目会重新居中。这是你独有的“场景”，相当于 bricelab 的混凝土房间。
- 布局里已经有空间逻辑：产品项目在近圈（半径 4.3），建筑项目在远圈（半径 5.8），主题在中间。
- 项目详情页内容扎实，例如 ALAN 有研究问题、三种读法、证据边界，每个项目都有自己的 React 组件和交互。
- 已经处理了 prefers-reduced-motion、页面隐藏时暂停视频等细节。

**主要问题**

1. **首页是两个想法在抢**：先展示网络图 15 秒，然后自动轮播 6 个项目场景，每个 7.5 秒。访客正在看的时候画面被换走；网络图和项目场景在视觉和逻辑上也没有关联，切换只是淡入淡出。
2. **滚动无效**：首页滚轮不起作用，底部的“PRODUCT DESIGN ↓”看起来像滚动提示，实际是跳转到另一页的链接。
3. **网络图太密，读不清**：约 60 个阶段动词和主题标签同时显示，浅色小字互相重叠，项目名不够突出。
4. **从首页到详情是硬切**：点“View project”后整页跳到米色排版页，3D 场景消失，看不出详情页和首页上那个节点是同一个东西。
5. **定位和求职目标不一致**：网站标语是“Design / Research / Technology”，About 页写的是“architectural designer and researcher”，但你的目标是产品设计或产品管理岗位。About 只有两段话，没有经历、简历、LinkedIn，联系方式只有学校邮箱。
6. **缺少速览路径**：招聘方没办法 30 秒内看完你做过什么、担任什么角色、有什么结果。

## 改版方案

概念：**把“研究地形图”从一张图变成一个可以走进去的地方。** 整站只有一个常驻 3D 场景，即你的项目网络。首页、项目、About 都只是镜头在这个场景里的不同位置。这和你的标语“Systems become spatial propositions”完全吻合，也能自然体现你的建筑背景。

| 交互 | 向 bricelab 学什么 | 在你的网站上怎么做 |
| --- | --- | --- |
| 入场 | 用加载过程营造仪式感 | 网络图随资源加载“生长”出来（节点先出现，连线后画出），1.5–2 秒，**不要设“按住进入”**；提供 Skip，并且第二次访问直接进入 |
| 首屏 | 场景 + 极少的文字 | 左上角放名字和一句定位，例如“Product designer for data-heavy, decision-making tools”；网络图只突出 9 个项目节点，主题和阶段标签默认隐藏，悬停或选中时才出现 |
| 当前项目 | 同一个形体原地变形 | 选中项目后，镜头推到该节点，其他节点变暗退后；节点的粒子重组为这个项目的“签名形态”，例如 ALAN 的光谱点云、MaaS 的数据网格、菌丝立面的生长纹理、Proxy Landscape 的流域线 |
| 导航 | 一个状态，三种输入 | 左侧常驻索引（按 Product / Architecture 分组，当前项目带标记）＋ 键盘 ←/→ ＋ 滚轮或手机滑动，三者都只改变“当前项目”；删除自动轮播 |
| 分类切换 | — | Product / Architecture 不再跳页，而是两个**镜头机位**：镜头转向近圈或远圈。你的布局已经这样排好了，只需要加镜头动画 |
| 标题卡 | 引线连到物体 | 从节点拉一条引线连到标题卡：编号 · 类型 · 年份、项目名、你的研究问题、阶段链（STAGE → VALIDATE → …）、“View case study” |
| HUD | 仪表感的界面 | 等宽小字，内容用你自己的词汇：当前阶段、坐标、“CAMBRIDGE, MA 14:02”、项目数 03 / 09。保持克制，不要盖过内容 |
| 鼠标反馈 | 流体搅动粒子 | 鼠标附近的连线轻微弯曲、节点被“吸引”，悬停节点时显示它连到哪些主题；闲置时整张图缓慢自转 |
| 项目详情 | 场景模糊作为背景，左栏固定、右栏滚动 | 进入详情时场景不消失，而是模糊后退到背景；左栏固定放问题、角色、时长、团队、工具、**结果指标**；右栏按 01 / 02 / 03 编号滚动展示过程；底部“下一个项目”让镜头直接飞往下一个节点 |
| About | 同一场景换一种形态 | 网络重组为你的路径（建筑 → 研究 → 产品）；放上一句定位、经历时间线、简历 PDF、LinkedIn、GitHub，以及点击复制的邮箱 |
| 速览模式 | — | 右上角提供“List / 30s view”切换：一个纯 HTML 列表，每个项目一行，包含角色、问题和结果。开启减少动画或设备较弱时默认用这个视图 |

**求职角度的取舍**

- 每个产品项目详情页的第一屏要回答：问题是什么、你做了什么决策、结果怎样（数字），技术和过程放在后面。
- 产品项目排在前面，建筑项目作为“空间思维”的佐证；导航文案改成 Work / About / Résumé。
- 页面要有真实 URL（/work/alan），这样可以直接分享，搜索引擎也能抓取；3D 只是表现层，文字都在 HTML 里。

## 交互流程图

*Diagram: 一个场景、一个状态：导航只改变「当前项目」 (新网站交互流程 · 6 个状态)*

首页、项目和 About 都在同一个场景里：切换项目时镜头移动，详情页的「下一个项目」也会直接飞回场景，30 秒速览是给招聘方的纯文字通道。

## 分阶段实施路线

先改内容和结构再做特效：第 1–2 步已经能解决求职上最关键的问题，第 3–4 步才是拉开差距的部分。

1. **定位与信息架构**：一句话定位（产品设计或产品管理）；重写 About，加入经历、简历 PDF、LinkedIn、GitHub 和个人邮箱；统一项目详情页的开头模板：问题、角色、时长、结果；完成“List / 30s view”。
2. **用访客自己的操作取代自动轮播**：删掉 `HomeScenes` 里的自动轮播；把网络图作为唯一首页；加上常驻索引、键盘 ←/→ 和滚轮步进；默认隐藏主题和阶段标签；加上镜头飞向节点和引线标题卡。
3. **常驻场景与过渡**：把 3D 画布放到 `app/layout.tsx` 层级，切换路由时不卸载；进入详情页时场景模糊、文字面板滑入；Product / Architecture 两个镜头机位。
4. **项目签名形态**：用 Three.js 的 MeshSurfaceSampler，或直接用你的项目数据（光谱、流域、账单网格）为每个项目生成一组点；切换时粒子在形态间飞行；鼠标产生扰动；加入入场生长动画。
5. **性能与收尾**：参考 bricelab 分几档画质，卡顿时自动降档；用 Three.js WebGPU 渲染器 + TSL，浏览器不支持时回退到 WebGL 2；在中端安卓手机上测试；可选的环境音效默认关闭。

你的站点部署在 Cloudflare Workers 上，推送到 main 就会自动上线，所以建议每一步都在单独的分支上做，确认无误后再合并。

## 其他高级交互参考网站

按和你的相关度排序。前几个是“单一场景 + 项目变形”这一路，后几个更贴近你的建筑背景和产品设计求职。

| 网站 | 它是什么 | 值得你学什么 |
| --- | --- | --- |
| [igloo.inc](https://www.igloo.inc) | Abeto 为 Igloo Inc 做的站，Awwwards 2024 年度网站及年度开发者网站 | 沉浸式 3D 里仍然用普通滚动来导航；每个项目是一块冰，冰的内部结构由程序生成，每块都不一样；链接区的粒子会聚成对应形状。和“每个项目一个签名形态”的思路最接近 |
| [bruno-simon.com](https://bruno-simon.com) | 在 3D 世界里开车浏览作品，Awwwards 2026 年 1 月月度网站 | 界面几乎全用 3D 物体来做；点击、滚动、键盘、触屏、手柄都能操作；手机上自动降低画质。可以学它的多种输入方式，但不要学这种游戏化的程度 |
| [lusion.co](https://lusion.co) | Lusion 工作室官网，2023 年 Awwwards 年度网站 | 物理感强的互动，About 和联系页本身也可以玩；看它怎样平衡效果和网站加载速度 |
| [oryzo.ai](https://oryzo.ai) | Lusion 虚构的软木杯垫“产品发布页” | 只展示一个物体，但物体有惯性，滚动时镜头沿纵深推进；适合用来设计单个项目详情页的首屏 |
| [Cartier Watches & Wonders](https://www.cartier.com/en-fr/watchesandwonders) | Immersive Garden 制作，六个独立 3D 房间，每块表一个房间，配 Web Audio 音乐 | “一个项目一个展厅”的策展思路，适合你的建筑项目 |
| [Explore Primland](https://explore.ownprimland.com) | 用滚动驱动的鸟瞰地形飞越，带雾效 | 可以借鉴到 Proxy Landscape、Biochar 这类基地和地形相关项目的详情页 |
| [rauno.me](https://rauno.me) | Vercel 设计工程师 Rauno Freiberg 的个人站 | 产品设计求职的另一种标杆：极简，但把功夫花在微交互上，Craft 页集中展示交互细节。可以用来校准你的“产品设计师”气质 |
| [Codrops mesh3d](https://tympanus.net/codrops/discover/mesh3d/) | 人工挑选的 Three.js / WebGL / WebGPU 网站与实验合集，每个都有录屏和标签 | 按“交互方式”和“技术”找更多参考的资料库 |

bricelab 作者自己写的完整制作过程，见 Codrops 上的《Brice Deguigne ‘26》一文，里面讲了烘焙灯光、粒子采样、画质分档的做法。

## 来源

- [bricelab.dev](https://www.bricelab.dev/)（2026-12-20 实测）
- [Codrops：Brice Deguigne ‘26: A Three.js and WebGPU 3D Portfolio Built Like a Simulation](https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/)
- [lindaxiangyideng.com](https://lindaxiangyideng.com/)（2026-12-20 实测）及本地仓库 personal-website 代码
- [Awwwards：Bruno’s Portfolio case study](https://www.awwwards.com/brunos-portfolio-case-study.html)
- [Awwwards：Igloo Inc case study](https://awwwards.com/igloo-inc-case-study.html)，[Awwwards 2024 Site of the Year](https://www.awwwards.com/annual-awards-2024/site-of-the-year)
- [Awwwards：Lusion 作品页](https://www.awwwards.com/lusion/)
- [Utsubo：8 Best Three.js Websites of 2026](https://www.utsubo.com/blog/best-threejs-websites-2026)（Oryzo、Cartier、Primland）
- [rauno.me](https://rauno.me)
- [Codrops mesh3d](https://tympanus.net/codrops/discover/mesh3d/)
