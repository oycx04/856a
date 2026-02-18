# 设计文档

## 概述

跨境合规检测引擎采用分层异步架构，实现"单链接输入 -> 异步多模态分析 -> 块状输出"的核心流程。系统由 API 网关层、任务调度层、种子层、检测模块层和数据聚合层组成。通过 Firecrawl 进行网页抓取，Gemini 进行多模态分析，各检测模块并行执行，最终聚合为结构化的风险报告。

## 架构

### 系统架构图

```mermaid
flowchart TB
    subgraph API["API 网关层"]
        A1[POST /api/v1/tasks]
        A2[GET /api/v1/tasks/:id]
        A3[GET /api/v1/tasks/:id/result]
        A4[DELETE /api/v1/tasks/:id]
    end

    subgraph Scheduler["任务调度层"]
        S1[Task Queue]
        S2[Task Executor]
        S3[Progress Tracker]
    end

    subgraph Seed["种子层"]
        SD1[URL Parser]
        SD2[Firecrawl Adapter]
        SD3[Gemini Text Extractor]
        SD4[Gemini Vision Analyzer]
    end

    subgraph Modules["检测模块层"]
        M1[Radar Module]
        M2[Patent Module]
        M3[Trademark Module]
        M4[Policy Module]
        M5[Copyright Module]
    end

    subgraph Aggregator["数据聚合层"]
        AG1[Result Aggregator]
        AG2[Risk Calculator]
        AG3[Block Formatter]
    end

    subgraph External["外部服务"]
        E1[Firecrawl API]
        E2[Gemini API]
        E3[Patent DB]
        E4[Trademark DB]
        E5[Image Search API]
    end

    A1 --> S1
    S1 --> S2
    S2 --> SD1
    SD1 --> SD2
    SD2 --> E1
    SD2 --> SD3
    SD2 --> SD4
    SD3 --> E2
    SD4 --> E2
    
    SD3 --> M1
    SD4 --> M1
    SD4 --> M2
    SD3 --> M3
    SD4 --> M3
    SD3 --> M4
    SD4 --> M5
    
    M2 --> E3
    M3 --> E4
    M5 --> E5
    
    M1 --> AG1
    M2 --> AG1
    M3 --> AG1
    M4 --> AG1
    M5 --> AG1
    
    AG1 --> AG2
    AG2 --> AG3
    AG3 --> A3
    
    S3 --> A2
```

### 数据流架构

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Queue
    participant Seed
    participant Modules
    participant Aggregator

    Client->>API: POST /tasks (url/image)
    API->>Queue: Enqueue task
    API-->>Client: 202 Accepted {taskId}
    
    Queue->>Seed: Process task
    Seed->>Seed: Parse URL / Process Image
    Seed->>Seed: Extract text features
    Seed->>Seed: Extract visual features
    
    par Parallel Detection
        Seed->>Modules: Patent detection
        Seed->>Modules: Trademark detection
        Seed->>Modules: Policy detection
        Seed->>Modules: Copyright detection
    end
    
    Modules->>Aggregator: Detection results
    Aggregator->>Aggregator: Calculate risk scores
    Aggregator->>Aggregator: Format blocks
    
    Client->>API: GET /tasks/{id}
    API-->>Client: {status: completed}
    
    Client->>API: GET /tasks/{id}/result
    API-->>Client: {blocks: [...]}
```

## 组件和接口

### 1. API 网关层

#### TaskController

负责处理所有任务相关的 HTTP 请求。

```typescript
interface TaskController {
  // 创建检测任务
  createTask(request: CreateTaskRequest): Promise<CreateTaskResponse>;
  
  // 查询任务状态
  getTaskStatus(taskId: string): Promise<TaskStatusResponse>;
  
  // 获取检测结果
  getTaskResult(taskId: string, filters?: ResultFilters): Promise<TaskResultResponse>;
  
  // 取消任务
  cancelTask(taskId: string): Promise<void>;
}
```

### 2. 任务调度层

#### TaskQueue

管理任务队列和执行调度。

```typescript
interface TaskQueue {
  // 入队任务
  enqueue(task: DetectionTask): Promise<void>;
  
  // 出队任务
  dequeue(): Promise<DetectionTask | null>;
  
  // 获取队列长度
  getQueueLength(): Promise<number>;
}
```

#### TaskExecutor

执行检测任务的核心调度器。

```typescript
interface TaskExecutor {
  // 执行任务
  execute(task: DetectionTask): Promise<DetectionResult>;
  
  // 更新任务进度
  updateProgress(taskId: string, progress: TaskProgress): Promise<void>;
  
  // 处理任务超时
  handleTimeout(taskId: string): Promise<void>;
}
```

### 3. 种子层

#### UrlParser

解析和验证输入 URL。

```typescript
interface UrlParser {
  // 验证 URL 格式
  validate(url: string): ValidationResult;
  
  // 解析 URL 组件
  parse(url: string): ParsedUrl;
  
  // 识别平台类型
  identifyPlatform(url: string): PlatformType;
}
```

#### FirecrawlAdapter

封装 Firecrawl API 调用。

```typescript
interface FirecrawlAdapter {
  // 抓取页面内容
  scrape(url: string, options?: ScrapeOptions): Promise<ScrapeResult>;
  
  // 搜索相关页面
  search(query: string, options?: SearchOptions): Promise<SearchResult>;
}
```

#### GeminiTextExtractor

使用 Gemini 提取文本特征。

```typescript
interface GeminiTextExtractor {
  // 从 HTML 提取结构化文本
  extractFromHtml(html: string): Promise<TextFeatures>;
  
  // 解析产品信息
  parseProductInfo(text: string): Promise<ProductInfo>;
}
```

#### GeminiVisionAnalyzer

使用 Gemini Vision 分析图片。

```typescript
interface GeminiVisionAnalyzer {
  // 分析单张图片
  analyzeImage(image: ImageInput): Promise<VisualFeatures>;
  
  // 批量分析图片
  analyzeImages(images: ImageInput[]): Promise<VisualFeatures[]>;
  
  // 提取图片中的文字
  extractText(image: ImageInput): Promise<string>;
}
```

### 4. 检测模块层

#### RadarModule

综合雷达预测模块。

```typescript
interface RadarModule {
  // 聚合风险评分
  aggregateRisks(results: ModuleResult[]): Promise<RadarResult>;
  
  // 检测 TRO 碰撞
  detectTroCollision(features: Features): Promise<TroMatch[]>;
  
  // 计算综合风险等级
  calculateRiskLevel(scores: RiskScores): RiskLevel;
}
```

#### PatentModule

专利检测模块。

```typescript
interface PatentModule {
  // 搜索相似专利
  searchSimilarPatents(features: VisualFeatures): Promise<PatentMatch[]>;
  
  // 获取专利详情
  getPatentDetails(patentId: string): Promise<PatentDetails>;
  
  // 计算视觉相似度
  calculateSimilarity(image1: ImageInput, image2: ImageInput): Promise<number>;
  
  // 计算专利时间轴
  calculateTimeline(patent: PatentDetails): PatentTimeline;
}
```

#### TrademarkModule

商标检测模块。

```typescript
interface TrademarkModule {
  // 扫描文本商标
  scanTextTrademarks(text: string): Promise<TrademarkMatch[]>;
  
  // 匹配图形商标
  matchVisualTrademarks(features: VisualFeatures): Promise<TrademarkMatch[]>;
  
  // 获取权利人画像
  getOwnerProfile(ownerId: string): Promise<OwnerProfile>;
}
```

#### PolicyModule

政策检测模块。

```typescript
interface PolicyModule {
  // 扫描敏感词
  scanSensitiveWords(text: string): Promise<SensitiveWordMatch[]>;
  
  // 检查平台合规
  checkPlatformCompliance(product: ProductInfo, platform: PlatformType): Promise<ComplianceResult>;
  
  // 获取认证要求
  getCertificationRequirements(category: string): Promise<Certification[]>;
}
```

#### CopyrightModule

版权检测模块。

```typescript
interface CopyrightModule {
  // 反向图片搜索
  reverseImageSearch(image: ImageInput): Promise<ImageSearchResult[]>;
  
  // 溯源图片来源
  traceImageSource(searchResults: ImageSearchResult[]): Promise<ImageSource>;
  
  // 检查授权状态
  checkLicenseStatus(source: ImageSource): Promise<LicenseStatus>;
}
```

### 5. 数据聚合层

#### ResultAggregator

聚合各模块检测结果。

```typescript
interface ResultAggregator {
  // 聚合模块结果
  aggregate(results: ModuleResult[]): Promise<AggregatedResult>;
  
  // 应用筛选条件
  applyFilters(result: AggregatedResult, filters: ResultFilters): AggregatedResult;
}
```

#### RiskCalculator

计算风险评分。

```typescript
interface RiskCalculator {
  // 计算加权风险分数
  calculateWeightedScore(scores: RiskScores): number;
  
  // 确定风险等级
  determineRiskLevel(score: number): RiskLevel;
  
  // 生成雷达图数据
  generateRadarData(results: ModuleResult[]): RadarChartData;
}
```

#### BlockFormatter

格式化输出块。

```typescript
interface BlockFormatter {
  // 格式化为块状输出
  formatBlocks(result: AggregatedResult): OutputBlock[];
  
  // 排序风险块
  sortBlocks(blocks: OutputBlock[], sortBy: SortCriteria): OutputBlock[];
}
```

## 数据模型

### 输入模型

```typescript
// 创建任务请求
interface CreateTaskRequest {
  inputType: 'url' | 'image';
  url?: string;
  image?: {
    data: string;  // Base64 编码
    mimeType: string;
  };
  mode: DetectionMode;
  options?: DetectionOptions;
}

// 检测模式
type DetectionMode = 'radar' | 'physical' | 'sketch';

// 检测选项
interface DetectionOptions {
  enabledModules?: ModuleType[];
  timeout?: number;
  callbackUrl?: string;
}
```

### 任务模型

```typescript
// 检测任务
interface DetectionTask {
  id: string;
  inputType: 'url' | 'image';
  input: string | ImageData;
  mode: DetectionMode;
  status: TaskStatus;
  progress: TaskProgress;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  error?: TaskError;
}

// 任务状态
type TaskStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'timeout';

// 任务进度
interface TaskProgress {
  percentage: number;
  currentStep: string;
  completedModules: ModuleType[];
  pendingModules: ModuleType[];
}
```

### 特征模型

```typescript
// 文本特征
interface TextFeatures {
  title: string;
  description: string;
  brand: string | null;
  keywords: string[];
  price: PriceInfo | null;
  rawText: string;
}

// 视觉特征
interface VisualFeatures {
  shapes: string[];
  colors: ColorInfo[];
  designElements: string[];
  textContent: string[];
  logos: LogoInfo[];
  imageHash: string;
}

// 产品信息
interface ProductInfo {
  name: string;
  category: string;
  brand: string | null;
  price: PriceInfo | null;
  platform: PlatformType;
  images: string[];
}
```

### 检测结果模型

```typescript
// 专利匹配结果
interface PatentMatch {
  patentId: string;
  patentNumber: string;
  title: string;
  owner: string;
  filingDate: Date;
  grantDate: Date | null;
  expirationDate: Date | null;
  status: PatentStatus;
  similarity: number;
  jurisdiction: string;
  thumbnailUrl: string;
}

// 商标匹配结果
interface TrademarkMatch {
  trademarkId: string;
  registrationNumber: string;
  name: string;
  owner: string;
  classes: number[];
  status: TrademarkStatus;
  matchType: 'text' | 'visual';
  matchedText?: string;
  confidence: number;
}

// 政策违规结果
interface PolicyViolation {
  type: ViolationType;
  severity: 'high' | 'medium' | 'low';
  matchedKeyword: string;
  context: string;
  platform: PlatformType | null;
  recommendation: string;
}

// 版权检测结果
interface CopyrightResult {
  imageUrl: string;
  sourceType: 'official' | 'stock' | 'user' | 'unknown';
  sourceUrl: string | null;
  sourceDomain: string | null;
  licenseType: LicenseType | null;
  riskLevel: RiskLevel;
  recommendation: string;
}
```

### 输出模型

```typescript
// 聚合结果
interface AggregatedResult {
  taskId: string;
  overallRisk: RiskLevel;
  riskScore: number;
  radarData: RadarChartData;
  blocks: OutputBlock[];
  summary: ResultSummary;
  processedAt: Date;
}

// 输出块
interface OutputBlock {
  id: string;
  type: BlockType;
  riskLevel: RiskLevel;
  title: string;
  content: BlockContent;
  metadata: BlockMetadata;
  actions: SuggestedAction[];
}

// 块类型
type BlockType = 'tro' | 'patent' | 'trademark' | 'policy' | 'copyright' | 'summary';

// 风险等级
type RiskLevel = 'high' | 'medium' | 'low' | 'safe';

// 雷达图数据
interface RadarChartData {
  dimensions: string[];
  values: number[];
  maxValue: number;
}

// 结果筛选条件
interface ResultFilters {
  riskLevels?: RiskLevel[];
  blockTypes?: BlockType[];
  patentStatus?: PatentStatus[];
  locCategories?: string[];
}
```

### API 响应模型

```typescript
// 创建任务响应
interface CreateTaskResponse {
  taskId: string;
  status: TaskStatus;
  estimatedTime: number;
  createdAt: Date;
}

// 任务状态响应
interface TaskStatusResponse {
  taskId: string;
  status: TaskStatus;
  progress: TaskProgress;
  createdAt: Date;
  updatedAt: Date;
}

// 任务结果响应
interface TaskResultResponse {
  taskId: string;
  status: TaskStatus;
  result: AggregatedResult | null;
  error: TaskError | null;
}

// 错误响应
interface ErrorResponse {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  timestamp: Date;
}
```


## 正确性属性

*正确性属性是一种应该在系统所有有效执行中保持为真的特征或行为——本质上是关于系统应该做什么的形式化陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*


基于验收标准分析，以下是系统的核心正确性属性：

### Property 1: 有效输入创建任务

*For any* 有效的产品 URL 或支持格式的图片输入，系统应成功创建检测任务并返回非空的任务 ID。

**Validates: Requirements 1.1, 1.2, 1.6**

### Property 2: 无效输入拒绝

*For any* 无效格式的 URL 或不支持格式的图片，系统应拒绝请求并返回包含错误码和错误信息的响应。

**Validates: Requirements 1.3, 1.4**

### Property 3: 检测模式影响处理逻辑

*For any* 检测任务，选择的检测模式应决定执行的检测模块组合：综合雷达模式执行所有模块，实物图模式优先视觉匹配，线条图模式专注外观专利。

**Validates: Requirements 2.2, 2.3, 2.4**

### Property 4: 文本特征结构完整性

*For any* 成功的文本特征提取，返回的 TextFeatures 对象应包含所有必需字段：title、description、brand、keywords、price。

**Validates: Requirements 4.2, 4.3**

### Property 5: 视觉特征结构完整性

*For any* 成功的视觉特征提取，返回的 VisualFeatures 对象应包含所有必需字段：shapes、colors、designElements、textContent、logos。

**Validates: Requirements 5.2, 5.3**

### Property 6: 批量图片处理一致性

*For any* 包含 N 张图片的批量输入，系统应返回 N 个视觉特征结果，且每个结果的结构与单张图片处理结果一致。

**Validates: Requirements 5.6**

### Property 7: TRO 匹配强制高风险

*For any* 检测结果中包含 TRO 案件匹配，综合风险等级必须为"高风险"，无论其他模块的评分如何。

**Validates: Requirements 6.3, 6.6**

### Property 8: 风险等级有效性

*For any* 检测结果，综合风险等级必须是以下四个值之一：high、medium、low、safe。

**Validates: Requirements 6.2**

### Property 9: 风险因素排序正确性

*For any* 包含多个风险因素的检测结果，输出块应按风险严重程度降序排列。

**Validates: Requirements 6.5**

### Property 10: 相似度分数范围

*For any* 专利视觉相似度计算，返回的相似度分数应在 [0, 1] 范围内。

**Validates: Requirements 7.3**

### Property 11: 相似度阈值触发风险标记

*For any* 专利匹配结果，当视觉相似度超过配置阈值时，该专利应被标记为潜在侵权风险。

**Validates: Requirements 7.4**

### Property 12: 过期专利低风险标记

*For any* 已过期的专利匹配，系统应将其风险等级标记为低风险并注明"专利已失效"。

**Validates: Requirements 7.6**

### Property 13: 专利时间轴计算正确性

*For any* 有效专利，计算的剩余有效期应等于专利到期日减去当前日期，且不为负数。

**Validates: Requirements 7.5**

### Property 14: 商标状态不稳定标记

*For any* 处于异议期或无效宣告程序中的商标匹配，系统应将商标状态标记为"不稳定"。

**Validates: Requirements 8.6**

### Property 15: 敏感词检测返回结构

*For any* 检测到的敏感词，返回结果应包含匹配的敏感词文本和对应的违规类型。

**Validates: Requirements 9.3**

### Property 16: 品牌官网图片盗图风险标记

*For any* 反向图片搜索结果来源为品牌官网的情况，系统应标记为"疑似盗图风险"。

**Validates: Requirements 10.4**

### Property 17: 未知来源图片建议

*For any* 无法确定来源的图片，系统应标记为"来源不明"并建议使用原创图片。

**Validates: Requirements 10.6**

### Property 18: 筛选功能正确性

*For any* 应用了筛选条件的结果查询，返回的所有结果块应满足所有指定的筛选条件（风险等级、类型、专利状态、LOC 分类）。

**Validates: Requirements 11.1, 11.2, 11.3, 11.4, 11.5**

### Property 19: 块状输出结构

*For any* 检测结果，每个风险项应作为独立的 OutputBlock 输出，包含 id、type、riskLevel、title、content 字段。

**Validates: Requirements 11.6**

### Property 20: 异步任务立即响应

*For any* 检测请求提交，系统应立即（同步）返回任务 ID 和初始状态，而非等待检测完成。

**Validates: Requirements 12.1**

### Property 21: 任务状态有效性

*For any* 任务状态查询，返回的状态值必须是以下之一：pending、processing、completed、failed、cancelled、timeout。

**Validates: Requirements 12.4**

### Property 22: 任务取消幂等性

*For any* 任务取消操作，多次取消同一任务应产生相同结果，不应抛出错误。

**Validates: Requirements 12.7**

### Property 23: API 响应 JSON 格式

*For any* API 响应，响应体应为有效的 JSON 格式。

**Validates: Requirements 13.2**

### Property 24: API 响应结构一致性

*For any* API 调用，成功响应应包含业务数据，失败响应应包含 code 和 message 字段。

**Validates: Requirements 13.3, 13.4**

### Property 25: API 认证强制性

*For any* 未携带有效认证凭据的 API 请求，系统应返回 401 未授权错误。

**Validates: Requirements 13.5**

### Property 26: 频率限制生效

*For any* 超过配置频率限制的 API 请求序列，超限请求应返回 429 错误。

**Validates: Requirements 13.6**

## 错误处理

### 错误分类

| 错误类型 | 错误码范围 | 描述 |
|---------|-----------|------|
| 输入验证错误 | 4001-4099 | URL 格式错误、图片格式不支持、文件过大等 |
| 认证错误 | 4010-4019 | API Key 无效、Token 过期等 |
| 授权错误 | 4030-4039 | 权限不足、配额超限等 |
| 资源错误 | 4040-4049 | 任务不存在、结果已过期等 |
| 外部服务错误 | 5001-5099 | Firecrawl 失败、Gemini 调用失败、数据库连接失败等 |
| 内部错误 | 5000 | 未预期的系统错误 |

### 错误响应格式

```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;      // 错误码，如 "INPUT_4001"
    message: string;   // 用户友好的错误信息
    details?: {        // 可选的详细信息
      field?: string;
      reason?: string;
      suggestion?: string;
    };
  };
  timestamp: string;   // ISO 8601 格式
  requestId: string;   // 请求追踪 ID
}
```

### 重试策略

| 错误类型 | 是否可重试 | 重试策略 |
|---------|-----------|---------|
| 输入验证错误 | 否 | 修正输入后重试 |
| 认证错误 | 否 | 更新凭据后重试 |
| 外部服务超时 | 是 | 指数退避，最多 3 次 |
| 外部服务 5xx | 是 | 指数退避，最多 3 次 |
| 频率限制 | 是 | 等待 Retry-After 后重试 |

### 降级策略

1. **Gemini 文本解析失败**: 降级为正则表达式解析
2. **Gemini Vision 失败**: 跳过视觉分析，仅使用文本特征
3. **专利数据库不可用**: 返回部分结果，标记专利检测为"暂不可用"
4. **反向图搜失败**: 标记版权检测为"无法完成"

## 测试策略

### 测试类型

#### 1. 单元测试

- 覆盖所有数据模型的验证逻辑
- 覆盖风险计算算法
- 覆盖筛选和排序逻辑
- 覆盖时间轴计算

#### 2. 属性测试

使用属性测试库（如 fast-check）验证核心正确性属性：

- 每个属性测试运行至少 100 次迭代
- 测试标签格式: **Feature: compliance-detection-engine, Property N: [属性名称]**
- 重点覆盖：
  - 输入验证属性 (Property 1, 2)
  - 风险计算属性 (Property 7, 8, 9)
  - 筛选功能属性 (Property 18)
  - API 响应属性 (Property 23, 24)

#### 3. 集成测试

- Firecrawl 适配器集成测试
- Gemini API 集成测试
- 数据库连接测试
- 端到端任务流程测试

#### 4. 契约测试

- API 响应结构验证
- OpenAPI 规范一致性验证

### 测试数据策略

1. **URL 测试数据**: 生成各种有效/无效 URL 模式
2. **图片测试数据**: 准备各种格式、大小的测试图片
3. **专利/商标数据**: 使用模拟数据库或测试数据集
4. **敏感词数据**: 维护测试用敏感词列表

### 测试环境

- 单元测试和属性测试: 本地运行，无外部依赖
- 集成测试: 使用测试环境的外部服务
- E2E 测试: 使用 staging 环境

## 实现约束

### 真实服务集成

本系统所有外部服务调用必须使用真实 API，禁止使用 mock 实现：

- **Firecrawl**: 真实调用 Firecrawl API 进行网页抓取
- **Gemini**: 真实调用 Google Gemini API 进行多模态分析
- **图片搜索**: 真实调用反向图片搜索服务

### 第三方密钥配置

所有第三方 API 密钥通过环境变量配置，代码中使用占位符：

```bash
# .env.example
FIRECRAWL_API_KEY=your_firecrawl_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here
IMAGE_SEARCH_API_KEY=your_image_search_api_key_here
```
