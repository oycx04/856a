# 设计文档

## 概述

本设计文档描述了跨境合规检测引擎前端的改进方案，主要包括：
1. 搜索后布局切换（搜索栏移至底部）
2. 时间轴滚动区域优化
3. 虚拟滚动支持大量卡片
4. 错误边界和加载状态
5. 真实API集成

技术栈：Next.js 14 + React 18 + TypeScript + Tailwind CSS

## 架构

### 组件层次结构

```
App
├── Sidebar (已有)
├── MainContent
│   ├── InitialView (搜索前居中视图)
│   │   └── SearchInput (居中)
│   └── AnalysisView (搜索后视图)
│       ├── ScrollableTimeline (可滚动时间轴区域)
│       │   └── Timeline (已有)
│       └── BottomSearchBar (底部固定搜索栏)
├── ResultDrawer (已有)
│   └── VirtualCardGrid (虚拟滚动卡片网格)
└── ErrorBoundary (错误边界)
```

### 状态管理

```typescript
interface AppState {
  // 视图状态
  viewMode: 'initial' | 'analysis';
  
  // 任务状态
  taskId: string | null;
  taskStatus: TaskStatus | null;
  taskResult: DetectionResult | null;
  
  // 加载状态
  isCreatingTask: boolean;
  isPolling: boolean;
  isFetchingResult: boolean;
  
  // 错误状态
  error: AppError | null;
}
```

## 组件和接口

### 1. 布局切换组件

#### MainContent 组件

```typescript
interface MainContentProps {
  viewMode: 'initial' | 'analysis';
  onSearch: (url: string, settings: DetectionSettings) => void;
  timelineNodes: TimelineNode[];
  isLoading: boolean;
  onTerminalClick: () => void;
}
```

布局切换使用CSS过渡动画：

```css
/* 初始状态 - 搜索栏居中 */
.search-container-initial {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 分析状态 - 搜索栏底部 */
.search-container-analysis {
  position: fixed;
  bottom: 0;
  left: var(--sidebar-width);
  right: 0;
  transform: none;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}
```

### 2. 可滚动时间轴区域

#### ScrollableTimeline 组件

```typescript
interface ScrollableTimelineProps {
  nodes: TimelineNode[];
  onTerminalClick: () => void;
  autoScrollToLatest?: boolean;
  className?: string;
}
```

实现要点：
- 使用 `overflow-y: auto` 实现滚动
- 使用 `useRef` 和 `scrollIntoView` 实现自动滚动到最新节点
- 计算高度：`calc(100vh - bottomBarHeight - topPadding)`

```typescript
const ScrollableTimeline: React.FC<ScrollableTimelineProps> = ({
  nodes,
  onTerminalClick,
  autoScrollToLatest = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const latestNodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoScrollToLatest && latestNodeRef.current) {
      latestNodeRef.current.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'end' 
      });
    }
  }, [nodes.length, autoScrollToLatest]);

  return (
    <div 
      ref={containerRef}
      className="flex-1 overflow-y-auto scroll-smooth px-6 py-8"
    >
      <Timeline 
        nodes={nodes} 
        onTerminalClick={onTerminalClick}
        latestNodeRef={latestNodeRef}
      />
    </div>
  );
};
```

### 3. 虚拟滚动组件

#### VirtualCardGrid 组件

使用 `@tanstack/react-virtual` 实现虚拟滚动：

```typescript
interface VirtualCardGridProps {
  items: CardItem[];
  columns?: number;
  rowHeight?: number;
  onCardClick: (card: CardItem) => void;
  selectedCardId?: string;
}
```

实现方案：

```typescript
import { useVirtualizer } from '@tanstack/react-virtual';

const VirtualCardGrid: React.FC<VirtualCardGridProps> = ({
  items,
  columns = 3,
  rowHeight = 280,
  onCardClick,
  selectedCardId,
}) => {
  const parentRef = useRef<HTMLDivElement>(null);
  
  // 计算行数
  const rowCount = Math.ceil(items.length / columns);
  
  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 2, // 缓冲2行
  });

  return (
    <div ref={parentRef} className="h-full overflow-auto">
      <div
        style={{
          height: `${rowVirtualizer.getTotalSize()}px`,
          position: 'relative',
        }}
      >
        {rowVirtualizer.getVirtualItems().map((virtualRow) => {
          const startIndex = virtualRow.index * columns;
          const rowItems = items.slice(startIndex, startIndex + columns);
          
          return (
            <div
              key={virtualRow.key}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start}px)`,
              }}
              className="grid gap-4"
              style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
            >
              {rowItems.map((item) => (
                <CardItem
                  key={item.id}
                  item={item}
                  isSelected={item.id === selectedCardId}
                  onClick={() => onCardClick(item)}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
};
```

### 4. 错误边界组件

#### ErrorBoundary 组件

```typescript
interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}
```

实现：

```typescript
class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <ErrorFallback 
          error={this.state.error} 
          onRetry={this.handleRetry} 
        />
      );
    }
    return this.props.children;
  }
}
```

#### ErrorFallback 组件

```typescript
const ErrorFallback: React.FC<{
  error: Error | null;
  onRetry: () => void;
}> = ({ error, onRetry }) => (
  <div className="flex flex-col items-center justify-center h-full p-8">
    <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
      <IconWarning size={32} className="text-destructive" />
    </div>
    <h3 className="text-lg font-semibold text-foreground mb-2">
      出现了一些问题
    </h3>
    <p className="text-sm text-muted-foreground text-center mb-6 max-w-md">
      {error?.message || '页面加载时发生错误，请尝试刷新页面'}
    </p>
    <button
      onClick={onRetry}
      className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
    >
      重试
    </button>
  </div>
);
```

### 5. API服务层

#### TaskService

```typescript
interface TaskService {
  createTask(params: CreateTaskParams): Promise<CreateTaskResponse>;
  getTaskStatus(taskId: string): Promise<TaskStatus>;
  getTaskResult(taskId: string): Promise<DetectionResult>;
  cancelTask(taskId: string): Promise<void>;
}

interface CreateTaskParams {
  inputType: 'url' | 'image';
  url?: string;
  image?: ImageData;
  marketplace: string;
  mode: 'radar' | 'physical' | 'sketch';
}
```

实现带指数退避的轮询：

```typescript
const API_BASE_URL = 'http://localhost:3000/api/v1';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || 'dev-api-key';

class TaskServiceImpl implements TaskService {
  private async fetch<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY,
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new ApiError(error.error.code, error.error.message);
    }

    const data = await response.json();
    return data.data;
  }

  async createTask(params: CreateTaskParams): Promise<CreateTaskResponse> {
    return this.fetch('/tasks', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  async getTaskStatus(taskId: string): Promise<TaskStatus> {
    return this.fetch(`/tasks/${taskId}`);
  }

  async getTaskResult(taskId: string): Promise<DetectionResult> {
    return this.fetch(`/tasks/${taskId}/result`);
  }
}

// 轮询Hook
function useTaskPolling(taskId: string | null) {
  const [status, setStatus] = useState<TaskStatus | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!taskId) return;

    let delay = 1000; // 初始1秒
    const maxDelay = 10000; // 最大10秒
    let timeoutId: NodeJS.Timeout;
    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;

      try {
        const taskStatus = await taskService.getTaskStatus(taskId);
        setStatus(taskStatus);

        if (taskStatus.status === 'processing' || taskStatus.status === 'pending') {
          // 指数退避
          delay = Math.min(delay * 1.5, maxDelay);
          timeoutId = setTimeout(poll, delay);
        }
      } catch (err) {
        setError(err as Error);
      }
    };

    poll();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [taskId]);

  return { status, error };
}
```

### 6. 加载状态组件

#### LoadingSkeleton 组件

```typescript
interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
}

const Skeleton: React.FC<SkeletonProps> = ({ 
  className, 
  variant = 'rectangular' 
}) => (
  <div
    className={cn(
      'animate-pulse bg-muted',
      variant === 'circular' && 'rounded-full',
      variant === 'text' && 'rounded h-4',
      variant === 'rectangular' && 'rounded-lg',
      className
    )}
  />
);

// 卡片骨架屏
const CardSkeleton: React.FC = () => (
  <div className="rounded-xl border border-border bg-card overflow-hidden">
    <Skeleton className="aspect-square" />
    <div className="p-3 space-y-2">
      <Skeleton variant="text" className="w-3/4" />
      <Skeleton variant="text" className="w-1/2" />
      <div className="flex gap-2 mt-2">
        <Skeleton className="w-6 h-6 rounded" />
        <Skeleton variant="text" className="w-20" />
      </div>
    </div>
  </div>
);

// 时间轴节点骨架屏
const TimelineNodeSkeleton: React.FC = () => (
  <div className="relative pl-10">
    <Skeleton variant="circular" className="absolute left-2 top-2 w-7 h-7" />
    <div className="rounded-lg border border-border bg-card p-4">
      <Skeleton variant="text" className="w-1/3 mb-2" />
      <Skeleton variant="text" className="w-2/3" />
      <div className="mt-3 space-y-2">
        <Skeleton className="h-10 rounded-lg" />
        <Skeleton className="h-10 rounded-lg" />
      </div>
    </div>
  </div>
);
```

## 数据模型

### API错误类型

```typescript
class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// 错误码映射
const ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: '请求参数错误',
  UNAUTHORIZED: '认证失败，请检查API Key',
  INVALID_API_KEY: 'API Key无效',
  NOT_FOUND: '资源不存在',
  RATE_LIMIT_EXCEEDED: '请求过于频繁，请稍后重试',
  INTERNAL_ERROR: '服务器内部错误',
  SCRAPE_FAILED: '页面抓取失败',
  TASK_TIMEOUT: '任务处理超时',
};
```

### 应用状态类型

```typescript
interface AppError {
  type: 'api' | 'network' | 'unknown';
  code?: string;
  message: string;
  retryable: boolean;
}

interface LoadingState {
  creating: boolean;
  polling: boolean;
  fetching: boolean;
}
```

## 错误处理

### 错误处理策略

| 错误类型 | 处理方式 | UI反馈 |
|---------|---------|--------|
| 网络错误 | 显示Toast，提供重试 | "网络连接失败，请检查网络" |
| 4xx错误 | 显示具体错误信息 | 根据错误码显示对应消息 |
| 5xx错误 | 显示Toast，提供重试 | "服务器错误，请稍后重试" |
| 超时 | 显示Toast，提供重试 | "请求超时，请重试" |
| 组件错误 | ErrorBoundary捕获 | 显示错误回退UI |

### Toast通知

```typescript
// 使用sonner库
import { toast } from 'sonner';

function showApiError(error: ApiError) {
  const message = ERROR_MESSAGES[error.code] || error.message;
  toast.error(message, {
    action: error.code !== 'VALIDATION_ERROR' ? {
      label: '重试',
      onClick: () => window.location.reload(),
    } : undefined,
  });
}
```

## 测试策略

### 单元测试

1. **VirtualCardGrid** - 测试虚拟滚动正确渲染可见项
2. **ErrorBoundary** - 测试错误捕获和回退UI
3. **TaskService** - 测试API调用和错误处理
4. **useTaskPolling** - 测试轮询逻辑和指数退避

### 集成测试

1. 测试搜索后布局切换动画
2. 测试时间轴滚动和自动滚动
3. 测试API集成完整流程



## 正确性属性

*正确性属性是一种特征或行为，应该在系统的所有有效执行中保持为真——本质上是关于系统应该做什么的形式化陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*

### Property 1: 搜索栏功能等价性

*对于任意* 用户操作序列，在初始居中状态和底部固定状态下，搜索栏的功能行为（URL输入、配置面板展开、搜索提交）应该完全一致。

**Validates: Requirements 1.4**

### Property 2: 时间轴自动滚动

*对于任意* 时间轴节点序列，当新节点添加时，滚动容器的scrollTop应该使最新节点可见（在视口内或接近视口底部）。

**Validates: Requirements 2.4**

### Property 3: 虚拟滚动渲染上限

*对于任意* 数量的卡片（N >= 0），渲染到DOM中的卡片元素数量应该有一个固定上限（与可视区域高度和缓冲区大小相关），而不是随N线性增长。

**Validates: Requirements 3.1, 3.2**

### Property 4: 虚拟滚动位置计算

*对于任意* 高度不一致的卡片集合，虚拟滚动计算的每个卡片位置（translateY）应该等于其前面所有卡片高度之和。

**Validates: Requirements 3.5**

### Property 5: 错误边界隔离

*对于任意* 在ErrorBoundary子组件树中抛出的JavaScript错误，ErrorBoundary应该捕获该错误并渲染回退UI，而不是让错误传播到父组件。

**Validates: Requirements 4.1, 4.5**

### Property 6: API错误消息映射

*对于任意* HTTP错误响应（4xx或5xx），系统应该显示与错误码对应的用户友好消息，而不是原始错误信息。

**Validates: Requirements 5.1, 5.2**

### Property 7: API请求认证

*对于任意* 发送到后端API的请求，请求头中必须包含X-API-Key字段，且值为配置的API密钥。

**Validates: Requirements 7.4**

### Property 8: 轮询指数退避

*对于任意* 轮询序列，第n次轮询的间隔时间应该大于等于第n-1次的间隔时间，且增长因子应该大于1（指数增长），直到达到最大间隔上限。

**Validates: Requirements 7.5**
