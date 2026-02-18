# 实现计划: DetailDrawer 组件模块化重构

## 概述

本实现计划将 DetailDrawer 组件模块化重构分解为可执行的编码任务，采用增量开发方式，确保每个步骤都能独立验证。

## 任务

- [x] 1. 创建共享组件基础设施
  - [x] 1.1 创建 `frontend/components/detail-drawers/` 目录结构和索引文件
    - 创建 `shared/` 子目录
    - 创建 `index.ts` 统一导出文件
    - _需求: 9.2, 9.3_

  - [x] 1.2 实现 DrawerHeader 共享组件
    - 创建 `shared/DrawerHeader.tsx`
    - 实现标题、副标题、状态徽章渲染
    - 实现关闭按钮和导航按钮
    - _需求: 1.7, 4.6_

  - [x] 1.3 实现 StatusBadge 共享组件
    - 创建 `shared/StatusBadge.tsx`
    - 支持 green/red/orange/yellow/gray/blue 颜色
    - 支持 sm/md/lg 尺寸
    - _需求: 1.1, 2.7, 3.4_

  - [x] 1.4 实现 Timeline 共享组件
    - 创建 `shared/Timeline.tsx`
    - 实现时间轴事件渲染
    - 支持高亮节点和未来日期样式
    - _需求: 1.5, 3.7, 3.8_

  - [x] 1.5 实现 FieldList 共享组件
    - 创建 `shared/FieldList.tsx`
    - 实现字段列表渲染
    - 支持可复制字段和标签颜色
    - _需求: 3.4, 3.5, 3.6_

  - [x] 1.6 实现 VisualComparison 共享组件
    - 创建 `shared/VisualComparison.tsx`
    - 实现左右图片对比布局
    - 实现相似度分数显示和颜色映射
    - _需求: 1.2, 1.3, 1.4_

  - [x] 1.7 实现 NavigationButtons 共享组件
    - 创建 `shared/NavigationButtons.tsx`
    - 实现上一个/下一个按钮
    - 支持禁用状态
    - _需求: 1.7, 4.6_

  - [ ]* 1.8 编写共享组件单元测试
    - 测试 DrawerHeader 渲染和交互
    - 测试 StatusBadge 颜色和尺寸
    - 测试 Timeline 排序和样式
    - 测试 FieldList 复制功能
    - 测试 VisualComparison 相似度显示
    - _需求: 1.3, 1.4, 1.5_

- [ ] 2. 检查点 - 确保共享组件测试通过
  - 确保所有测试通过，如有问题请询问用户

- [x] 3. 实现外观专利详情抽屉
  - [x] 3.1 创建 PatentDetailDrawer 组件
    - 创建 `PatentDetailDrawer.tsx`
    - 实现组件结构和状态管理
    - 集成 DrawerHeader、VisualComparison、Timeline 共享组件
    - _需求: 1.1, 1.2, 1.5, 1.6_

  - [x] 3.2 实现外观专利标签页切换
    - 实现摘要、附图、说明书三个标签页
    - 实现标签页内容渲染
    - _需求: 1.8_

  - [x] 3.3 实现专利图纸画廊
    - 实现多图纸网格展示
    - 实现图纸切换功能
    - _需求: 1.8_

  - [ ]* 3.4 编写外观专利详情抽屉属性测试
    - **Property 2: 相似度分数与风险等级映射正确性**
    - **Validates: Requirements 1.3, 1.4**

- [x] 4. 实现发明专利详情抽屉
  - [x] 4.1 创建 InventionPatentDetailDrawer 组件
    - 创建 `InventionPatentDetailDrawer.tsx`
    - 实现组件结构和状态管理
    - 集成 DrawerHeader、Timeline 共享组件
    - _需求: 2.1, 2.7_

  - [x] 4.2 实现发明专利标签页系统
    - 实现摘要、权利要求、附图、说明书四个标签页
    - 实现标签页切换逻辑
    - _需求: 2.2, 2.3, 2.4, 2.5_

  - [x] 4.3 实现权利要求列表
    - 实现权利要求按序号展示
    - 支持展开/折叠功能
    - _需求: 2.3_

  - [x] 4.4 实现说明书风险段落高亮
    - 实现章节渲染
    - 实现风险段落高亮背景和原因显示
    - _需求: 2.6_

  - [x] 4.5 实现外部链接功能
    - 实现来源链接和PDF下载链接
    - 确保在新标签页打开
    - _需求: 2.8_

  - [ ]* 4.6 编写发明专利详情抽屉属性测试
    - **Property 5: 风险段落高亮正确性**
    - **Validates: Requirements 2.6**

- [ ] 5. 检查点 - 确保专利模块测试通过
  - 确保所有测试通过，如有问题请询问用户

- [x] 6. 实现图形商标详情抽屉
  - [x] 6.1 创建 TrademarkDetailDrawer 组件
    - 创建 `TrademarkDetailDrawer.tsx`
    - 实现组件结构和状态管理
    - 集成 DrawerHeader、FieldList、Timeline 共享组件
    - _需求: 3.1, 3.4, 3.7_

  - [x] 6.2 实现智能摘要区域
    - 实现AI摘要渲染
    - 实现状态文本和要点列表
    - _需求: 3.2_

  - [x] 6.3 实现商标图样展示
    - 实现深色背景Logo展示
    - 支持图片加载失败处理
    - _需求: 3.3_

  - [x] 6.4 实现标签页切换
    - 实现详情和时间轴两个标签页
    - _需求: 3.7, 3.8_

  - [ ]* 6.5 编写图形商标详情抽屉属性测试
    - **Property 3: 时间轴事件排序正确性**
    - **Validates: Requirements 1.5, 2.7, 3.7**

- [x] 7. 实现文字商标详情抽屉
  - [x] 7.1 创建 TextTrademarkDetailDrawer 组件
    - 创建 `TextTrademarkDetailDrawer.tsx`
    - 实现组件结构和状态管理
    - 集成 DrawerHeader、NavigationButtons 共享组件
    - _需求: 4.1, 4.6_

  - [x] 7.2 实现管辖区分组展示
    - 实现按地区分组的权利信息展示
    - 实现国旗和地区名称显示
    - _需求: 4.2, 4.3_

  - [x] 7.3 实现TRO标记显示
    - 实现TRO权利人标签
    - 实现条件渲染逻辑
    - _需求: 4.4_

  - [x] 7.4 实现尼斯分类链接
    - 实现分类代码和描述的可点击链接
    - _需求: 4.5_

  - [x] 7.5 实现空数据处理
    - 实现"暂无详细信息"提示
    - _需求: 4.7_

  - [ ]* 7.6 编写文字商标详情抽屉属性测试
    - **Property 6: TRO标记显示正确性**
    - **Validates: Requirements 4.4**

- [ ] 8. 检查点 - 确保商标模块测试通过
  - 确保所有测试通过，如有问题请询问用户

- [x] 9. 重构主抽屉容器
  - [x] 9.1 更新 ResultDrawer 组件
    - 修改 `result-drawer.tsx`
    - 实现模块类型到详情组件的映射
    - 移除旧的 DetailDrawer 组件代码
    - _需求: 9.1_

  - [x] 9.2 实现组件动态加载
    - 根据 block.type 动态渲染对应的详情组件
    - 传递正确的 props
    - _需求: 1.1, 2.1, 3.1, 4.1_

  - [ ]* 9.3 编写模块类型映射属性测试
    - **Property 1: 模块类型与详情组件映射一致性**
    - **Validates: Requirements 1.1, 2.1, 3.1, 4.1**

  - [ ]* 9.4 编写导航按钮状态属性测试
    - **Property 4: 导航按钮状态一致性**
    - **Validates: Requirements 1.7, 4.6**

- [x] 10. 更新数据源配置
  - [x] 10.1 更新外观专利数据源配置
    - 修改 `src/config/dataSources.ts`
    - 添加 Lens.org Patents、Google Patents (Design)、WIPO Global Design Database 等数据源
    - _需求: 8.1_

  - [x] 10.2 更新发明专利数据源配置
    - 添加 Google Patents (Text)、FreePatentsOnline、Justia Patents 等数据源
    - _需求: 8.2_

  - [x] 10.3 更新图形商标数据源配置
    - 添加 Trademarkia Logo Search、WIPO Global Brand DB、EUIPO eSearch Plus 等数据源
    - _需求: 8.3_

  - [x] 10.4 更新文字商标数据源配置
    - 添加 Trademarkia (Text)、Justia Trademarks (Text)、Gerben Law 等数据源
    - _需求: 8.4_

  - [ ]* 10.5 编写数据源配置完整性属性测试
    - **Property 7: 数据源配置完整性**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4**

- [ ] 11. 最终检查点 - 确保所有测试通过
  - 确保所有测试通过，如有问题请询问用户

## 注意事项

- 任务标记 `*` 的为可选测试任务，可根据时间跳过以加快MVP开发
- 每个任务都引用了具体的需求以确保可追溯性
- 检查点用于确保增量验证
- 属性测试验证核心正确性属性
