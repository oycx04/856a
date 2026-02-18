# 实现计划: 合规检测前端改进

## 概述

本实现计划将现有前端项目改进为支持搜索后布局切换、时间轴滚动、虚拟滚动、错误边界和真实API集成。

## 任务

- [x] 1. 安装依赖和项目配置
  - 安装 @tanstack/react-virtual 用于虚拟滚动
  - 安装 sonner 用于Toast通知
  - 配置环境变量 NEXT_PUBLIC_API_KEY
  - _Requirements: 3.1, 7.4_

- [x] 2. 实现API服务层
  - [x] 2.1 创建 TaskService 类
    - 创建 `frontend/lib/api/task-service.ts`
    - 实现 createTask、getTaskStatus、getTaskResult 方法
    - 添加 X-API-Key 认证头
    - _Requirements: 7.1, 7.2, 7.3, 7.4_
  
  - [x] 2.2 创建 ApiError 类和错误处理
    - 创建 `frontend/lib/api/errors.ts`
    - 定义错误码到消息的映射
    - 实现 ApiError 类
    - _Requirements: 5.1, 5.2_
  
  - [x] 2.3 创建 useTaskPolling Hook
    - 创建 `frontend/hooks/use-task-polling.ts`
    - 实现指数退避轮询逻辑
    - 处理任务完成/失败时停止轮询
    - _Requirements: 7.2, 7.5, 7.6_

- [x] 3. 实现错误边界组件
  - [x] 3.1 创建 ErrorBoundary 组件
    - 创建 `frontend/components/error-boundary.tsx`
    - 实现 getDerivedStateFromError 和 componentDidCatch
    - 创建 ErrorFallback 回退UI
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
  
  - [x] 3.2 集成 Toast 通知
    - 在 layout.tsx 中添加 Toaster 组件
    - 创建 showApiError 工具函数
    - _Requirements: 5.5, 5.6_

- [x] 4. 实现布局切换
  - [x] 4.1 重构 MainContent 布局
    - 修改 `frontend/app/page.tsx`
    - 添加 viewMode 状态 ('initial' | 'analysis')
    - 实现搜索栏位置切换逻辑
    - _Requirements: 1.1, 1.2, 1.3, 1.5_
  
  - [x] 4.2 创建 BottomSearchBar 组件
    - 创建 `frontend/components/bottom-search-bar.tsx`
    - 复用 SearchInput 组件逻辑
    - 添加固定底部样式
    - _Requirements: 1.3, 1.4_
  
  - [x] 4.3 添加布局切换动画
    - 添加 CSS 过渡动画
    - 实现平滑的位置变化
    - _Requirements: 1.6_

- [x] 5. 实现可滚动时间轴区域
  - [x] 5.1 创建 ScrollableTimeline 组件
    - 创建 `frontend/components/scrollable-timeline.tsx`
    - 包装现有 Timeline 组件
    - 添加 overflow-y: auto 滚动
    - _Requirements: 2.1, 2.2, 2.3_
  
  - [x] 5.2 实现自动滚动到最新节点
    - 使用 useRef 和 scrollIntoView
    - 添加 autoScrollToLatest 配置项
    - _Requirements: 2.4_

- [x] 6. 实现虚拟滚动卡片网格
  - [x] 6.1 创建 VirtualCardGrid 组件
    - 创建 `frontend/components/virtual-card-grid.tsx`
    - 使用 @tanstack/react-virtual 的 useVirtualizer
    - 实现行虚拟化
    - _Requirements: 3.1, 3.2, 3.3_
  
  - [x] 6.2 支持网格布局
    - 实现多列布局计算
    - 处理不同列数的响应式
    - _Requirements: 3.6_
  
  - [x] 6.3 处理动态高度
    - 实现 estimateSize 函数
    - 处理卡片高度不一致情况
    - _Requirements: 3.5_

- [x] 7. 实现加载状态组件
  - [x] 7.1 创建 Skeleton 基础组件
    - 创建 `frontend/components/ui/skeleton.tsx`
    - 实现 text、circular、rectangular 变体
    - _Requirements: 6.4_
  
  - [x] 7.2 创建 CardSkeleton 组件
    - 模拟卡片布局的骨架屏
    - _Requirements: 6.3_
  
  - [x] 7.3 创建 TimelineNodeSkeleton 组件
    - 模拟时间轴节点的骨架屏
    - _Requirements: 6.2_

- [x] 8. 集成真实API
  - [x] 8.1 替换 Mock 数据
    - 修改 page.tsx 使用 TaskService
    - 移除 simulateAnalysis 函数
    - 使用真实 API 创建任务
    - _Requirements: 7.1_
  
  - [x] 8.2 集成轮询逻辑
    - 使用 useTaskPolling Hook
    - 根据任务状态更新时间轴节点
    - _Requirements: 7.2, 7.5_
  
  - [x] 8.3 获取和展示结果
    - 任务完成后获取结果
    - 将结果传递给 ResultDrawer
    - _Requirements: 7.3_

- [x] 9. 错误处理集成
  - [x] 9.1 包装应用根组件
    - 在 layout.tsx 中添加 ErrorBoundary
    - _Requirements: 4.1, 4.5_
  
  - [x] 9.2 处理 API 错误
    - 在 TaskService 调用处添加 try-catch
    - 使用 Toast 显示错误
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  
  - [x] 9.3 添加重试功能
    - 在错误 Toast 中添加重试按钮
    - 实现重试逻辑
    - _Requirements: 5.4_

- [x] 10. Checkpoint - 功能验证
  - 确保所有功能正常工作
  - 测试搜索后布局切换
  - 测试时间轴滚动
  - 测试虚拟滚动性能
  - 测试错误处理
  - 如有问题请与用户确认

- [ ]* 11. 编写属性测试
  - [ ]* 11.1 虚拟滚动渲染上限测试
    - **Property 3: 虚拟滚动渲染上限**
    - **Validates: Requirements 3.1, 3.2**
  
  - [ ]* 11.2 错误边界隔离测试
    - **Property 5: 错误边界隔离**
    - **Validates: Requirements 4.1, 4.5**
  
  - [ ]* 11.3 API请求认证测试
    - **Property 7: API请求认证**
    - **Validates: Requirements 7.4**
  
  - [ ]* 11.4 轮询指数退避测试
    - **Property 8: 轮询指数退避**
    - **Validates: Requirements 7.5**

## 注意事项

- 任务标记 `*` 的为可选测试任务
- 每个任务引用了对应的需求编号以便追溯
- Checkpoint 用于验证阶段性成果
