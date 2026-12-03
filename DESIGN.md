# Jimu Hub 设计规范

本文件是 jimu-web 的界面规范本体，供编码 agent 在生成或修改界面时遵循。

- **视觉体系**：`jimu-dashboard`（jimu-design 库，v1.0.0，stable）。
- **取值唯一来源**：[`src/styles/design-system/tokens.css`](src/styles/design-system/tokens.css)。该目录由 `jimu-ds setup` 生成，是只读副本，不手改。
- **Element Plus 映射**：[`src/styles/design-system/element-plus.css`](src/styles/design-system/element-plus.css)，把 `--ds-*` 角色映射到 `--el-*`，并给出组件的密度与形态。
- **项目全局样式**：[`src/styles/main.css`](src/styles/main.css)。

2026-12-03 起，视觉取值由 Carbon 切换为 `jimu-dashboard`；Carbon 时期的选型记录保留在 [`docs/superpowers/specs/2026-10-10-jimu-portal-design-system.md`](docs/superpowers/specs/2026-10-10-jimu-portal-design-system.md)，作为历史决策，不再作为实现依据。

## 1. 视觉主题与气质

企业级管理台：白色主态画布、浅灰次表面、墨黑文字、单一企业蓝作强调色。层级由 1px 细线与表面色差表达，不靠投影与渐变。信息密度高，留白克制，读起来是「被工程化设计过」而不是「被装饰过」。

关键特征：

- **单一强调色。** `--ds-accent`（`#1f5aa0`）只用于主操作、链接、选中态和焦点环，没有第二个品牌色。
- **扁平几何。** 控件与卡片圆角 8px，细边框，无渐变、无发光、无玻璃拟态、无装饰插画。
- **低彩度中性色。** 界面绝大部分面积由白、浅灰与墨黑覆盖；颜色只用来表达状态和操作优先级。
- **中文优先。** 拉丁与标题用 IBM Plex Sans，中文用 Plex Sans SC（自托管），标识符与代码用 Plex Mono；中文 400/500，拉丁可到 600。

## 2. 色板与角色

取值以 `tokens.css` 为准；下表只列角色与用途。

### 表面与文字

| Token                  | 值        | 用途                             |
| ---------------------- | --------- | -------------------------------- |
| `--ds-bg`              | `#ffffff` | 卡片、侧栏、顶栏、表体、输入框   |
| `--ds-surface`         | `#f6f7f9` | 页面底色、表头、筛选条、元信息带 |
| `--ds-surface-2`       | `#eef1f4` | 第三层表面：悬停底、禁用填充     |
| `--ds-fg`              | `#0b0d10` | 标题、正文、正文强调             |
| `--ds-muted`           | `#5f6b7a` | 表头、帮助文本、元数据、单位     |
| `--ds-line`            | `#dde2e8` | 1px 分隔线与控件边框             |
| `--ds-line-soft`       | `#e8ebef` | 表内分隔线、次级描边             |
| `--ds-accent`          | `#1f5aa0` | 主操作、链接、选中态、焦点环     |
| `--ds-accent-hover`    | `#184a86` | 主按钮 hover / active            |
| `--ds-accent-soft`     | `#eaf1f9` | 选中底、图标底座、导航当前项     |
| `--ds-accent-soft-2`   | `#dbe8f6` | 强调色浅描边                     |
| `--ds-accent-contrast` | `#ffffff` | 强调色上的文字                   |

### 语义状态

| 角色 | 主值      | 浅底      | 用途                     |
| ---- | --------- | --------- | ------------------------ |
| 成功 | `#12a06a` | `#e6f7ef` | 操作成功、启用中、健康   |
| 警告 | `#b27308` | `#fdf4e3` | 配额将满、待确认         |
| 危险 | `#b42318` | `#fdeceb` | 破坏性操作、失败、无权限 |

状态必须同时用文字（或形状）表达，不能只靠颜色。警告色 `--ds-warn` 亮度低，可配白字；不要用纯亮黄做背景。

`--el-color-primary-light-3/5/7/8/9` 与 `dark-2` 是按 Element Plus 公式从 `#1f5aa0` 预先算好的字面量。改 `--ds-accent` 时必须按 `element-plus.css` 头部注释里的 mix 规则同步重算，否则 hover、disabled 与浅底会停在旧主色。

## 3. 字体规则

字体栈（已自托管在 `src/styles/design-system/fonts/`）：

- `--ds-font-sans`：`IBM Plex Sans` + `IBM Plex Sans SC`，中文回落 PingFang SC / HarmonyOS Sans SC / Microsoft YaHei。
- `--ds-font-mono`：`IBM Plex Mono`，只给编号、单号、标识符与代码。
- 数字在表格与统计中用 `tabular-nums`（`.ds-num` 或 `font-variant-numeric`）。

字阶（`tokens.css` 中的 `--ds-text-*`）：

| 角色     | 字号                   | 字重 | 行高 | 用途                       |
| -------- | ---------------------- | ---- | ---- | -------------------------- |
| 页面标题 | `--ds-text-h2` 24–30px | 500  | 1.35 | 路由级页面 `<h1>`          |
| 卡片标题 | `--ds-text-h3` 19px    | 500  | 1.4  | 卡片、工作台选项、抽屉小节 |
| 引导正文 | `--ds-text-lead` 17px  | 400  | 1.75 | 页面说明、引导段           |
| 正文     | `--ds-text-ui` 14px    | 400  | 1.55 | 表格单元格、表单、正文     |
| 辅助     | `--ds-text-xs` 12px    | 400  | 1.7  | 帮助文本、时间戳、计数     |
| 微标签   | `--ds-text-micro` 11px | 500  | 1.4  | 拉丁全大写微标签、口径     |

- 中文不超过 500；`--ds-w-strong`（600）只给拉丁字标与拉丁强调。
- 最小字号 11px，中文正文不低于 12px。
- 拉丁全大写微标签可用 `--ds-track-micro`（0.08em）字距；中文不加字距。

## 4. 组件样式

组件一律使用 Element Plus，样式通过 token 驱动，不写组件级裸色值。

**按钮**

- 主按钮：`--ds-accent` 实底 + `--ds-accent-contrast` 文字，圆角 8px，默认高 36px；需要突出时 40px。
- 次级按钮：白底 + `--ds-line` 描边 + 正文色。
- 危险按钮：`--ds-danger` 实底 + 白字，仅用于破坏性操作。
- 文本按钮：无底色无边框，hover 才出现 `--ds-accent-soft` 浅底。
- 一屏内最多一个主按钮。

**输入与表单**

- 标签必须可见，不得用占位符代替标签。
- 校验错误在字段旁就近展示，同时提供顶部错误摘要，并支持把焦点移到摘要（无障碍要求）。
- 后端返回的字段级错误绑定回对应字段，并保留错误码与 request id。
- 帮助文本用 `--ds-muted`，占位符用 `--el-text-color-placeholder`。
- 焦点态为 2px 主色焦点环，不得移除；登录/注册输入框另有 1px 主色内描边。

**表格**（管理台的主要表面）

- 表头 12px / 500，高 36px，底 `--ds-surface`；表体行高 44px，底 `--ds-bg`。
- 分隔线用 `--ds-line-soft`；hover 行用强调色 4% 底；选中行 6% 底。
- 数字与金额右对齐并等宽，文本左对齐；状态列用语义色标签而非纯色文字。
- 批量操作采用多选列 + 表格顶部操作栏，避免逐行重复操作。
- 列表必须实现加载中、空状态、错误可重试、分页、筛选与排序。
- 空状态给出一句说明和一个主操作，不留空白。

**导航**

- 页面壳固定为「顶栏 + 侧栏 + 主区」；侧栏 232px（收起 64px），顶栏 56px。
- 当前项用 8% 强调色底 + 左侧 2px 强调条；文字保持正文色，图标转强调色，不用整块主色填充。
- 导航项最小高度 40px（触控与键盘目标），图标与文字间距 10px。

**图标**

统一使用 `@lucide/vue`，线性风格，描边 1.4；尺寸 16px（行内）/ 22px（工作台卡片）。不得混入其它图标库，不得用 emoji 充当图标。

**反馈**

- 破坏性操作必须二次确认，确认文案说明后果。
- 成功操作给简短提示；失败给可重试入口并保留追踪信息。
- 浮层（弹窗、下拉、气泡）允许保留 Element Plus 的默认投影，这是唯一的投影例外。

## 5. 布局原则

- 间距基准 4px 网格，刻度取 4 / 8 / 12 / 16 / 24 / 32 / 48。
- 侧栏 232px，收起 64px；顶栏 56px；内容容器最大 1120px。
- 主区内边距：顶部 40px，两侧 32px（平板 24px，移动 16px）；区块之间 24–32px，卡片内 16–24px。
- 密度优先：管理台一屏应呈现足够信息量，不用大面积留白制造「呼吸感」。

## 6. 层级与阴影

按以下顺序表达层级，**不要用投影**：

1. **平面** —— 默认，无边框无阴影。
2. **细线** —— 1px `--ds-line` 边框，用于卡片、输入框、列表行。
3. **表面色差** —— `--ds-surface` 与 `--ds-bg` 的交替，用于页面与卡片、表头与表体。
4. **焦点环** —— 2px 主色描边，仅用于键盘焦点。

## 7. 交互状态

每个可交互元素必须定义完整状态：

| 状态     | 表达                                                |
| -------- | --------------------------------------------------- |
| hover    | `--ds-accent-soft` 浅底或 `--ds-line` 描边加深      |
| focus    | 2px `--ds-accent` 焦点环，键盘可达，不移除 outline  |
| active   | 主色下沉到 `--ds-accent-hover`                      |
| disabled | `--ds-surface` 底 + `--el-text-color-disabled` 文字 |
| loading  | 局部骨架或按钮内联加载，不整页白屏                  |
| error    | `--ds-danger` 描边 + 就近文字说明                   |
| empty    | 一句说明 + 一个主操作                               |

过渡时长取 `--ds-dur-fast`（120ms）与 `--ds-dur-base`（240ms），缓动用 `--ds-ease-out`；不使用位移与缩放动画，并尊重 `prefers-reduced-motion`。

## 8. Do / Don't

**Do**

- 只用 `--ds-*` 语义 token 与 `--el-*` 变量取值。
- 让强调色保持稀缺：主操作、链接、选中、焦点。
- 用 1px 细线与表面色差建立层级。
- 表格紧凑、数字右对齐、状态用语义色标签。
- 一屏一个主操作；破坏性操作二次确认。
- 中文优先，字号不小于 12px。

**Don't**

- 不写裸色值、裸字号、裸圆角。
- 不引入第二个品牌色，不用颜色表达非状态信息。
- 不用渐变、发光、玻璃拟态、装饰性插画。
- 不用大圆角、胶囊按钮、投影卡片。
- 不用 emoji 充当图标，不混用图标库。
- 不用占位符代替表单标签，不把错误只放在页面顶部。
- 不手改 `src/styles/design-system/tokens.css` 与 `fonts/`；`element-plus.css` 只允许按头部注释裁掉示例组件段。需要改体系时回 `jimu-design` 库提案，再重跑 `jimu-ds setup`。
- 不使用 `ui-ux-pro-max` 技能的 `--design-system`，它输出营销首页结构与冲突配色。

## 9. 响应式

| 断点 | 宽度    | 行为                                       |
| ---- | ------- | ------------------------------------------ |
| 宽屏 | ≥1440px | 侧栏展开，表格全列显示                     |
| 桌面 | 1024px  | 默认布局，容器最大 1120px                  |
| 平板 | 768px   | 侧栏收起为图标或抽屉，表格保留横向滚动     |
| 移动 | <640px  | 单列；侧栏转横向菜单；表格横向滚动或卡片式 |

- 表单与操作按钮的触控目标不小于 44×44px，间距不小于 8px。
- 宽表格用横向滚动容器包裹，不让页面整体横向滚动。
- 不依赖 hover 传达必要信息（触屏无 hover）。

## 10. Agent 实施指南

**落点**

- 令牌与 Element Plus 映射在 `src/styles/design-system/`，由 `jimu-ds setup` 生成；项目级全局样式只加在 `src/styles/main.css`。
- 组件样式写在组件的 `<style scoped>` 里，只引用 token，不新增全局样式文件。
- `src/main.ts` 的引入顺序不能调整：Element Plus 样式 → 令牌 → 字体 → 映射 → `main.css`，否则覆盖会静默失效。
- 深色令牌已随 `tokens.css` 引入，但本项目尚未启用主题切换；不要单独给某个页面加深色样式。

**验证**

```bash
bun run typecheck
bun run lint
bun run test
bun run test:e2e
node ../jimu-design/dist/bin/jimu-ds.js audit src
```

`audit` 会检查字面色值、写死字号、图标标签与语义标记；它退出 0 才说明页面没有跑偏。
