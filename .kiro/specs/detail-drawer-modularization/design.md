# 设计文档

## 概述

本设计文档描述了合规检测系统前端 DetailDrawer 组件的模块化重构方案。重构目标是将当前的通用 DetailDrawer 组件拆分为针对各检测模块优化的独立组件，提高代码可维护性、可扩展性和用户体验。

### 设计目标

1. **模块化**: 每个检测模块拥有独立的详情抽屉组件
2. **可复用**: 提取公共UI元素为共享组件
3. **类型安全**: 使用TypeScript严格类型定义
4. **响应式**: 支持不同屏幕尺寸
5. **无障碍**: 支持键盘导航和屏幕阅读器

## 架构

### 组件层次结构

```
frontend/components/
├── detail-drawers/
│   ├── index.ts                      # 统一导出
│   ├── shared/
│   │   ├── DrawerHeader.tsx          # 抽屉头部（标题、导航、关闭）
│   │   ├── DrawerTabs.tsx            # 标签页切换
│   │   ├── Timeline.tsx              # 时间轴组件
│   │   ├── StatusBadge.tsx           # 状态徽章
│   │   ├── FieldList.tsx             # 字段列表
│   │   ├── VisualComparison.tsx      # 视觉对比
│   │   └── NavigationButtons.tsx     # 上一个/下一个导航
│   ├── PatentDetailDrawer.tsx        # 外观专利详情
│   ├── InventionPatentDetailDrawer.tsx # 发明专利详情
│   ├── TrademarkDetailDrawer.tsx     # 图形商标详情
│   ├── TextTrademarkDetailDrawer.tsx # 文字商标详情
│   ├── PolicyDetailView.tsx          # 政策合规详情
│   ├── CopyrightDetailView.tsx       # 版权检测详情
│   └── RadarDetailView.tsx           # 综合雷达详情
├── result-drawer.tsx                 # 主抽屉容器（重构后）
└── ...
```

### 数据流架构

```mermaid
graph TD
    A[ResultDrawer] --> B{模块类型}
    B -->|patent| C[PatentDetailDrawer]
    B -->|invention_patent| D[InventionPatentDetailDrawer]
    B -->|trademark| E[TrademarkDetailDrawer]
    B -->|text_trademark| F[TextTrademarkDetailDrawer]
    B -->|policy| G[PolicyDetailView]
    B -->|copyright| H[CopyrightDetailView]
    B -->|radar| I[RadarDetailView]
    
    C --> J[共享组件]
    D --> J
    E --> J
    F --> J
    G --> J
    H --> J
    I --> J
    
    J --> K[DrawerHeader]
    J --> L[Timeline]
    J --> M[StatusBadge]
    J --> N[FieldList]
    J --> O[VisualComparison]
```

## 组件和接口

### 共享组件接口

```typescript
// DrawerHeader 组件
interface DrawerHeaderProps {
  title: string;
  subtitle?: string;
  registrationNo?: string;
  statusBadge?: {
    label: string;
    color: 'green' | 'red' | 'orange' | 'gray';
  };
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

// Timeline 组件
interface TimelineProps {
  events: TimelineEvent[];
  title?: string;
}

interface TimelineEvent {
  date: string;
  title: string;
  subInfo?: string;
  isHighlight?: boolean;
  isFuture?: boolean;
  status: 'completed' | 'current' | 'future';
}

// StatusBadge 组件
interface StatusBadgeProps {
  label: string;
  color: 'green' | 'red' | 'orange' | 'yellow' | 'gray' | 'blue';
  size?: 'sm' | 'md' | 'lg';
}

// FieldList 组件
interface FieldListProps {
  fields: FieldItem[];
}

interface FieldItem {
  label: string;
  value: string;
  copyable?: boolean;
  tagColor?: string;
  linkUrl?: string;
}

// VisualComparison 组件
interface VisualComparisonProps {
  leftImage: string;
  leftLabel: string;
  rightImage: string;
  rightLabel: string;
  similarityScore: number;
}

// NavigationButtons 组件
interface NavigationButtonsProps {
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}
```

### 外观专利详情抽屉

```typescript
interface PatentDetailDrawerProps {
  patent: PatentResult;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

// 内部状态
interface PatentDetailState {
  activeTab: '摘要' | '附图' | '说明书';
  selectedDrawingIndex: number;
}
```

### 发明专利详情抽屉

```typescript
interface InventionPatentDetailDrawerProps {
  patent: InventionPatentResult;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

// 内部状态
interface InventionPatentDetailState {
  activeTab: '摘要' | '权利要求' | '附图' | '说明书';
  expandedClaims: number[];
  highlightedSections: string[];
}
```

### 图形商标详情抽屉

```typescript
interface TrademarkDetailDrawerProps {
  trademark: TrademarkResult;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

// 内部状态
interface TrademarkDetailState {
  activeTab: '详情' | '时间轴';
}
```

### 文字商标详情抽屉

```typescript
interface TextTrademarkDetailDrawerProps {
  keyword: TextTrademarkKeyword;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

// 内部状态
interface TextTrademarkDetailState {
  expandedJurisdictions: string[];
}
```

## 数据模型

### 外观专利数据模型

```typescript
interface PatentDetailData {
  cardView: {
    id: string;
    titleEn: string;
    titleCn: string;
    patentNo: string;
    countryCode: string;
    countryName: string;
    thumbnailUrl: string;
    riskTags: RiskTag[];
  };
  detailView: {
    statusBadge: { label: string; color: string };
    visualComparison: {
      userUploadCrop: string;
      patentDrawing: string;
      similarityScore: number;
    };
    timeline: TimelineEvent[];
    classificationInfo: {
      type: string;
      jurisdiction: string;
      classCode: string;
      classDesc: string;
      subClassDesc?: string;
    };
    people: {
      assignee: string[];
      applicant: string[];
    };
    allDrawings: string[];
  };
}
```

### 发明专利数据模型

```typescript
interface InventionPatentDetailData {
  cardView: {
    id: string;
    patentNo: string;
    countryCode: string;
    countryName: string;
    title: string;
    thumbnailUrl: string;
    riskTag: string;
  };
  detailView: {
    header: {
      statusBadge: { label: string; color: string };
      patentNo: string;
      title: string;
    };
    tabs: {
      abstract: {
        textEn: string;
        textCn: string;
        mainDrawing: string;
      };
      drawings: string[];
      claims: Array<{ index: number; text: string }>;
      descriptionFullText: Array<{
        sectionTitle: string;
        content: string;
        isRiskHighlight?: boolean;
        riskReason?: string;
      }>;
    };
    timeline: TimelineEvent[];
    links: {
      sourceUrl: string;
      pdfUrl: string;
    };
  };
}
```

### 图形商标数据模型

```typescript
interface TrademarkDetailData {
  cardView: {
    id: string;
    brandName: string;
    logoUrl: string;
    owner: string;
    regNo: string;
    jurisdiction: { code: string; name: string; flag: string };
    riskTag: { label: string; isFlagged: boolean };
  };
  detailView: {
    header: { title: string };
    intelligentSummary: {
      statusText: string;
      items: Array<{ flag: string; text: string }>;
    };
    fields: Array<{
      label: string;
      value: string;
      copyable?: boolean;
      tagColor?: string;
    }>;
    timeline: TimelineEvent[];
  };
}
```

### 文字商标数据模型

```typescript
interface TextTrademarkDetailData {
  keyword: string;
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  riskLabel: string;
  tags: Array<{ text: string; style: 'danger' | 'warning' | 'info' | 'success' }>;
  aiSuggestion: string;
  textIndices: Array<{ start: number; end: number }>;
  detailView: {
    jurisdictions: Array<{
      regionCode: string;
      regionName: string;
      flag: string;
      rights: Array<{
        owner: string;
        isTro: boolean;
        appNo?: string;
        regNo: string;
        status: string;
        niceClasses: Array<{ code: string; desc: string }>;
      }>;
    }>;
  };
}
```



### 数据源配置模型

```typescript
interface DataSourceConfig {
  designPatent: DataSource[];
  inventionPatent: DataSource[];
  graphicTrademark: DataSource[];
  textTrademark: DataSource[];
}

interface DataSource {
  name: string;
  url: string;
  enabled: boolean;
  priority: number;
  category: 'primary' | 'secondary' | 'fallback';
}
```

## 正确性属性

*正确性属性是指在系统所有有效执行中都应保持为真的特征或行为——本质上是关于系统应该做什么的形式化陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*

### Property 1: 模块类型与详情组件映射一致性

*对于任意* 检测结果块（Block），当其类型为 `patent` 时，系统应渲染 `PatentDetailDrawer`；当类型为 `invention_patent` 时，应渲染 `InventionPatentDetailDrawer`；当类型为 `trademark` 时，应渲染 `TrademarkDetailDrawer`；当类型为 `text_trademark` 时，应渲染 `TextTrademarkDetailDrawer`。

**Validates: Requirements 1.1, 2.1, 3.1, 4.1**

### Property 2: 相似度分数与风险等级映射正确性

*对于任意* 相似度分数，当分数 ≥ 70 时，系统应显示红色高亮和"疑似侵权"标签；当分数在 40-70 之间时，应显示橙色和"高风险"标签；当分数 < 40 时，应显示绿色和"低风险"标签。

**Validates: Requirements 1.3, 1.4**

### Property 3: 时间轴事件排序正确性

*对于任意* 时间轴事件列表，事件应按日期降序排列（最新在前），且未来日期的事件应以灰色样式显示。

**Validates: Requirements 1.5, 2.7, 3.7**

### Property 4: 导航按钮状态一致性

*对于任意* 详情抽屉，当处于列表第一项时，"上一个"按钮应禁用；当处于列表最后一项时，"下一个"按钮应禁用；其他情况下两个按钮都应启用。

**Validates: Requirements 1.7, 4.6**

### Property 5: 风险段落高亮正确性

*对于任意* 发明专利说明书段落，当 `isRiskHighlight` 为 `true` 时，该段落应以高亮背景显示，且 `riskReason` 应可见。

**Validates: Requirements 2.6**

### Property 6: TRO标记显示正确性

*对于任意* 文字商标权利信息，当 `isTro` 为 `true` 时，系统应在权利人旁显示"TRO权利人"标签。

**Validates: Requirements 4.4**

### Property 7: 数据源配置完整性

*对于任意* 数据源类型（外观专利、发明专利、图形商标、文字商标），配置中应包含需求文档中指定的所有数据源URL。

**Validates: Requirements 8.1, 8.2, 8.3, 8.4**

### Property 8: 图片加载失败处理

*对于任意* 图片URL，当图片加载失败时，系统应显示占位符，如果存在 `unavailableReason` 字段，应显示不可用原因。

**Validates: Requirements 6.6**

## 错误处理

### 图片加载错误

```typescript
// SafeImage 组件已实现图片加载错误处理
// 当图片加载失败时显示占位符和错误原因
interface ImageErrorState {
  hasError: boolean;
  errorReason?: string;
}
```

### 数据缺失处理

```typescript
// 各详情组件应处理数据缺失情况
function handleMissingData(data: unknown): boolean {
  if (!data) {
    return false; // 显示"暂无数据"提示
  }
  return true;
}
```

### 网络错误处理

```typescript
// 外部链接打开失败处理
function handleExternalLinkError(url: string): void {
  // 显示错误提示
  // 提供复制链接选项
}
```

## 测试策略

### 单元测试

1. **共享组件测试**
   - DrawerHeader: 测试标题渲染、导航按钮状态、关闭功能
   - Timeline: 测试事件排序、高亮显示、未来日期样式
   - StatusBadge: 测试不同颜色和尺寸的渲染
   - FieldList: 测试字段渲染、复制功能、链接点击
   - VisualComparison: 测试图片加载、相似度显示

2. **详情抽屉组件测试**
   - PatentDetailDrawer: 测试标签页切换、图纸导航
   - InventionPatentDetailDrawer: 测试权利要求展开、风险段落高亮
   - TrademarkDetailDrawer: 测试智能摘要渲染、字段复制
   - TextTrademarkDetailDrawer: 测试管辖区展开、TRO标记

### 属性测试

1. **模块类型映射测试**
   - 生成随机模块类型，验证正确的详情组件被渲染
   - 最少100次迭代

2. **相似度分数映射测试**
   - 生成0-100范围内的随机分数，验证风险等级映射正确
   - 最少100次迭代

3. **导航按钮状态测试**
   - 生成随机列表长度和当前索引，验证按钮状态正确
   - 最少100次迭代

### 集成测试

1. **数据流测试**
   - 测试从 ResultDrawer 到各详情组件的数据传递
   - 测试详情组件与共享组件的交互

2. **用户交互测试**
   - 测试标签页切换
   - 测试导航按钮点击
   - 测试外部链接打开

### 测试工具

- **单元测试**: Jest + React Testing Library
- **属性测试**: fast-check
- **E2E测试**: Playwright（可选）

### 测试覆盖率目标

- 共享组件: ≥ 90%
- 详情抽屉组件: ≥ 80%
- 整体覆盖率: ≥ 85%
