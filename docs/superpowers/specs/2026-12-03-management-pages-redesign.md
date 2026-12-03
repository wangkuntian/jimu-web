# 管理三页按 jimu-dashboard 重构

## 状态

已确认（2026-12-03）。实现计划见 `docs/superpowers/plans/2026-12-03-management-pages-redesign.md`。

## 为什么

用户、角色、租户三页共用 `ManagementPage`，但页面壳仍是设计体系之前的形态：独立「搜索」按钮、状态下拉、行内并排按钮、160px 操作列、44px 分页。`jimu-dashboard` 的 table / button / status / density 契约已经把工具栏、操作列、分页和状态写死，这一批把共享层和三页一起对齐。

## 范围

- 共享件：`StatusTag`、`RowActionMenu`、`FilterSegments`、`TablePager`、`TableEmpty`。
- `ManagementPage` 的页头、筛选栏、状态、分页。
- 用户 / 角色 / 租户三页的筛选、表格列、操作列、排序、空态。
- 对应单测与 e2e。

## 做法

保留 Element Plus 的 `el-table`、`el-form`、`el-drawer`，只按契约补共享件和几何。换掉 `el-table` 用库里的 `.rt` 无头表格会重写排序、固定列和列宽，视觉收益很小，不做。

## 共享组件

### StatusTag

```text
● 启用        20px 高，1px 描边，4px 方角，6px 圆点，11px 文字
○ 停用        停用态圆点空心
```

- Props：`tone: 'go' | 'ok' | 'warn' | 'danger' | 'dim'`、`label: string`、`size?: 'sm' | 'md'`（默认 `sm`）。
- `ok` 绿实心、`dim` 灰空心；其余按契约保留。
- 三页的启用/停用映射到 `ok` / `dim`；角色范围、系统角色不是状态，继续用方角 `el-tag`。

### RowActionMenu

- 只保留一个 32×32 的 `⋯` 触发器，`aria-label="${label}的更多操作"`、`title="更多操作"`、`aria-haspopup="menu"`。
- 菜单项由页面的 `<el-dropdown-item>` 决定；第一项是最常用动作，危险动作置底并加分隔线。
- 桌面 32×32、移动端 44×44；菜单宽 168px 起，项高 32px。
- 键盘：Tab 到触发器，Enter/空格打开，方向键移动，Escape 关闭并回到触发器（沿用 Element Plus dropdown）。

### FilterSegments

```text
状态   [ 全部 | 启用 | 停用 ]
```

- Props：`modelValue: string | number`、`options: { label: string; value: string | number }[]`、`ariaLabel: string`。
- `role="group"`，按钮 `aria-pressed`；30px 高，移动端 44px；不显示计数（接口没有按状态聚合的总数）。
- 变化即重置页码并查询；按钮 `type="button"`，不提交表单。

### TablePager

- 右侧一行：`共 N 条 · 20 条/页` + 上一页 / 页码 / 下一页。
- 页码 26px（移动端 44px 命中区），当前页 `--ds-surface-2` 底、正文色；总数 0 时不渲染。
- 沿用 `el-pagination` 的分页逻辑，仅重排和缩尺寸。

### TableEmpty

- 表格内空行：56px 高，左对齐，`Inbox` 20px 图标 + 说明 + 可选主操作。
- 表头保留；不再用页面级 `el-empty` 替换整张表。

## ManagementPage

- 页头去掉 `Platform` 眉标：标题 + 说明 + 右侧最多一个主操作。
- 主操作改成 32×32 的图标按钮（`Plus`，`aria-label` / `title` 写「新建用户」这类动作名），不再在页头放文字按钮。
- 筛选栏保留面板样式；删除独立的「搜索」按钮。关键字输入框带前置图标与清除，**回车提交表单**；状态用 `FilterSegments`；租户仍是实体下拉。
- 加载态 3 行骨架；错误态保留原因、请求编号、重试；空态改为渲染表格 + `TableEmpty` 行。
- 分页换成 `TablePager`；`data-test="${prefix}-pagination"` 保持不变。
- 移除 `emptyDescription` prop 与 `#empty-action` 插槽；空态动作由各页在表格 `#empty` 里提供。

## 三页差异

| 页面 | 筛选                   | 可排序列         | 行操作菜单                                |
| ---- | ---------------------- | ---------------- | ----------------------------------------- |
| 用户 | 用户名、租户、状态分段 | 用户名、创建时间 | 编辑、分配角色、停用、删除（按权限）      |
| 角色 | 角色名、租户、状态分段 | 名称、创建时间   | 权限/查看权限、编辑、停用、删除（按权限） |
| 租户 | 关键词、状态分段       | 编码、创建时间   | 编辑、分配套餐、删除（按权限）            |

- 序号列、状态列、时间列不排序；租户页删除「排序 / 方向」两个下拉，改用表头排序。
- 排序点击循环 升序 → 降序 → 取消；取消回到默认 `id desc`。每次排序重置页码。
- 状态列统一 `StatusTag`；角色范围/系统标记保持 `el-tag`。

## 无障碍

- 分段控件 `role="group"` + `aria-pressed`；筛选表单带 `aria-label`。
- `⋯` 有动作名；菜单项可键盘聚焦；Escape 关闭并回到触发器。
- 空态主操作可聚焦；页头图标按钮有 `aria-label` 与 `title`。
- 状态不只靠颜色：圆点形状 + 文字 + 描边。

## 非目标

- 不改查询参数、权限判断、请求、路由和数据语义；排序复用已有 `sort`/`order`。
- 不做批量选择/批量条（没有批量接口）、不做分段计数（没有聚合接口）、不做每页条数选择（固定 20）。
- 抽屉/对话框内部的表单规范（必填「小字」、字段级错误、错误汇总聚焦）留到下一批表单重构；这一批只改页面壳和表格。
- 认证页与导航壳已完成，不在本批。

## 测试

- 新共享件单测：状态映射/空心情、分段 `aria-pressed` 与触发、分页文案与事件、空行结构、`⋯` 的动作名与键盘。
- `ManagementPage` 单测改为：无眉标、无搜索按钮、回车提交、3 行骨架、空态渲染表格、分页组件。
- 三页单测：状态分段、行操作菜单、空态、排序参数。
- e2e：重写 `management-layout.spec` 的工具栏/操作列/分页断言；三页用例改为「打开 `⋯` → 菜单项」，搜索改回车；补排序与空态断言。

## 验证

- `bun run check`
- `bun run test:e2e`
- `jimu-ds audit src`
- 1280 / 822 / 390 截图：页头、分段、`⋯`、分页、空态、排序指示

## 留给实现者

- 分段控件在 640px 以下与租户下拉的换行顺序。
- 空行 56px 里说明与动作的间距。
- 取消排序后的默认排序指示是否需要在表头标出（当前不标）。
