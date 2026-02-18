# 需求文档

## 引言

本文档定义了跨境合规检测引擎前端界面的改进需求。现有前端已实现基础功能，本次改进聚焦于以下核心优化：

1. **布局优化** - 搜索后搜索栏移至底部，时间轴区域可滚动
2. **性能优化** - 添加虚拟滚动支持大量卡片渲染
3. **用户体验** - 添加错误边界和加载状态
4. **API集成** - 与后端API（http://localhost:3000/api/v1）进行真实集成

## 术语表

- **Compliance_Frontend**: 跨境合规检测引擎前端应用
- **Task_Service**: 与后端API交互的任务服务层
- **Timeline_Component**: 纵向时间轴推理流组件
- **Search_Bar**: 搜索栏组件
- **Virtual_Scroll**: 虚拟滚动组件
- **Error_Boundary**: 错误边界组件
- **Loading_Skeleton**: 加载骨架屏组件

## 需求

### 需求 1: 搜索后布局切换

**用户故事:** 作为用户，我想要在搜索后看到搜索栏移至底部，以便我有更多空间查看时间轴推理流。

#### 验收标准

1. WHEN 用户未进行搜索时 THEN THE Search_Bar SHALL 居中显示在页面中央
2. WHEN 用户提交URL开始搜索后 THEN THE Search_Bar SHALL 平滑过渡到页面底部
3. THE 底部搜索栏 SHALL 固定在页面底部，不随内容滚动
4. THE 底部搜索栏 SHALL 保持与居中状态相同的功能（URL输入、配置面板、搜索按钮）
5. WHEN 用户点击"新建对话"时 THEN THE Search_Bar SHALL 恢复到居中位置
6. THE 布局切换 SHALL 使用平滑的CSS过渡动画（duration: 300-500ms）

### 需求 2: 时间轴滚动区域

**用户故事:** 作为用户，我想要在时间轴区域上下滚动，以便我能够查看完整的检测流程。

#### 验收标准

1. THE Timeline_Component SHALL 位于搜索栏上方的可滚动区域内
2. THE 时间轴滚动区域 SHALL 占据搜索栏与顶部之间的全部空间
3. THE 时间轴滚动区域 SHALL 支持鼠标滚轮和触摸滑动
4. WHEN 新节点添加时 THEN THE 时间轴 SHALL 自动滚动到最新节点（可配置）
5. THE 滚动区域 SHALL 显示自定义样式的滚动条
6. THE 滚动 SHALL 支持平滑滚动行为（scroll-behavior: smooth）

### 需求 3: 虚拟滚动优化

**用户故事:** 作为用户，我想要在查看大量卡片时保持流畅的性能，以便我能够快速浏览检测结果。

#### 验收标准

1. THE Card_Grid SHALL 使用虚拟滚动技术渲染卡片列表
2. THE Virtual_Scroll SHALL 仅渲染可视区域内的卡片及少量缓冲区卡片
3. THE Virtual_Scroll SHALL 支持至少100个卡片的流畅滚动
4. THE Virtual_Scroll SHALL 在滚动时保持60fps的帧率
5. THE Virtual_Scroll SHALL 正确处理卡片高度不一致的情况
6. THE Virtual_Scroll SHALL 支持网格布局（多列）

### 需求 4: 错误边界

**用户故事:** 作为用户，我想要在发生错误时看到友好的错误提示，以便我知道如何处理问题。

#### 验收标准

1. THE Error_Boundary SHALL 捕获组件树中的JavaScript错误
2. WHEN 组件渲染错误时 THEN THE Error_Boundary SHALL 显示友好的错误UI
3. THE 错误UI SHALL 包含错误描述和"重试"按钮
4. THE Error_Boundary SHALL 记录错误信息到控制台
5. THE Error_Boundary SHALL 防止错误传播导致整个应用崩溃
6. THE 错误UI SHALL 与整体设计风格保持一致

### 需求 5: API错误处理

**用户故事:** 作为用户，我想要在API请求失败时看到明确的错误提示，以便我了解问题并采取行动。

#### 验收标准

1. IF API请求返回4xx错误 THEN THE Compliance_Frontend SHALL 显示对应的错误消息
2. IF API请求返回5xx错误 THEN THE Compliance_Frontend SHALL 显示服务器错误提示
3. IF 网络连接失败 THEN THE Compliance_Frontend SHALL 显示网络错误提示
4. IF 请求超时 THEN THE Compliance_Frontend SHALL 显示超时提示并提供重试选项
5. THE 错误提示 SHALL 使用Toast或Alert组件显示
6. THE 错误提示 SHALL 在适当时间后自动消失或提供关闭按钮

### 需求 6: 加载状态

**用户故事:** 作为用户，我想要在数据加载时看到加载指示，以便我知道系统正在工作。

#### 验收标准

1. WHEN 创建任务请求发送时 THEN THE Search_Bar SHALL 显示加载状态
2. WHEN 时间轴节点正在加载时 THEN THE Timeline_Node SHALL 显示脉冲动画
3. WHEN 结果抽屉数据加载时 THEN THE Result_Drawer SHALL 显示骨架屏
4. THE Loading_Skeleton SHALL 模拟实际内容的布局形状
5. THE 加载动画 SHALL 使用平滑的过渡效果
6. THE 加载状态 SHALL 在数据加载完成后平滑过渡到实际内容

### 需求 7: 真实API集成

**用户故事:** 作为系统，我需要与后端API正确集成，以便获取真实的检测数据。

#### 验收标准

1. THE Task_Service SHALL 调用POST /api/v1/tasks创建检测任务
2. THE Task_Service SHALL 使用轮询机制调用GET /api/v1/tasks/:id获取任务状态
3. THE Task_Service SHALL 调用GET /api/v1/tasks/:id/result获取检测结果
4. THE Task_Service SHALL 在请求头中包含X-API-Key认证
5. THE Task_Service SHALL 实现指数退避的轮询策略（初始1秒，最大10秒）
6. THE Task_Service SHALL 在任务完成或失败时停止轮询
