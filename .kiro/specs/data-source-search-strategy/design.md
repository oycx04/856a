# 设计文档

## 概述

本设计文档描述了数据源搜索策略系统的架构和实现方案。系统的核心目标是：
1. 研究并文档化所有 77 个数据源的搜索 URL 规律
2. 设计 Gemini 指挥的智能关键词生成策略
3. 实现模块化的搜索执行流程（每次搜索一个关键词，累计 ≥50 结果后停止）
4. 爬取搜索结果的子页面获取详细信息
5. 输出统一的 JSON 格式

## 架构

```mermaid
graph TB
    subgraph "输入层"
        A[产品信息 SeedResult] --> B[Search Strategy Engine]
    end
    
    subgraph "策略层"
        B --> C[Gemini Keyword Generator]
        C --> D[关键词队列<br/>按侵权可能性排序]
    end
    
    subgraph "执行层"
        D --> E[Module Executor]
        E --> F[Data Source Router]
        F --> G1[专利数据源组]
        F --> G2[商标数据源组]
        F --> G3[版权数据源组]
        F --> G4[政策数据源组]
    end
    
    subgraph "爬取层"
        G1 --> H[Firecrawl Adapter]
        G2 --> H
        G3 --> H
        G4 --> H
        H --> I[Sub Page Crawler]
    end
    
    subgraph "聚合层"
        I --> J[Result Aggregator]
        J --> K{结果数 >= 50?}
        K -->|否| E
        K -->|是| L[JSON Output]
    end
```

## 组件和接口

### 1. SearchUrlPatternConfig - 数据源 URL 模式配置

```typescript
interface SearchUrlPattern {
  name: string;                    // 数据源名称
  baseUrl: string;                 // 基础 URL
  searchPath: string;              // 搜索路径模板
  queryParam: string;              // 查询参数名
  additionalParams?: Record<string, string>; // 额外参数
  resultSelector: string;          // 结果列表 CSS 选择器
  linkSelector: string;            // 详情页链接选择器
  pagination?: {
    param: string;                 // 分页参数名
    startFrom: number;             // 起始页码
  };
  rateLimit?: number;              // 请求间隔（毫秒）
  requiresProxy?: boolean;         // 是否需要代理
}
```

### 2. KeywordGenerator - 关键词生成器接口

```typescript
interface KeywordGeneratorInput {
  seedResult: SeedResult;
  moduleType: 'patent' | 'trademark' | 'copyright' | 'policy';
}

interface GeneratedKeyword {
  keyword: string;
  infringementScore: number;       // 0-100 侵权可能性评分
  reason: string;                  // 评分理由
  targetSources: string[];         // 推荐搜索的数据源
}

interface KeywordGeneratorOutput {
  keywords: GeneratedKeyword[];
  moduleType: string;
  generatedAt: string;
}
```

### 3. ModuleExecutor - 模块执行器接口

```typescript
interface ModuleExecutorConfig {
  moduleType: string;
  dataSources: SearchUrlPattern[];
  minResults: number;              // 最小结果数（默认 50）
  maxKeywords: number;             // 最大搜索关键词数
  concurrency: number;             // 并发数据源数
}

interface ExecutionProgress {
  moduleType: string;
  currentKeyword: string;
  keywordsSearched: number;
  totalKeywords: number;
  resultsCollected: number;
  targetResults: number;
  sourcesSearched: string[];
  errors: string[];
}
```

### 4. ResultAggregator - 结果聚合器接口

```typescript
interface AggregatedResult {
  source: string;
  url: string;
  title: string;
  description: string;
  imageUrl?: string;
  metadata: Record<string, unknown>;
  crawledAt: string;
  keyword: string;
}

interface AggregationStats {
  totalResults: number;
  uniqueResults: number;
  duplicatesRemoved: number;
  sourceBreakdown: Record<string, number>;
}
```

## 数据模型

### 数据源 URL 模式研究结果

以下是对所有数据源的搜索 URL 规律研究结果：

#### 专利数据源 (Patent Data Sources)

| 数据源 | 搜索 URL 格式 | 备注 |
|--------|--------------|------|
| Google Patents | `https://patents.google.com/?q={query}&oq={query}` | oq=original query |
| FreePatentsOnline | `https://www.freepatentsonline.com/result.html?query_txt={query}` | 纯 HTML，爬取速度快 |
| Justia Patents | `https://patents.justia.com/search?q={query}` | 按分类整理 |
| Lens.org | `https://www.lens.org/lens/search/patent/list?q={query}` | 现代化界面 |
| Espacenet | `https://worldwide.espacenet.com/patent/search?q={query}` | EPO 官方 |
| WIPO PATENTSCOPE | `https://patentscope.wipo.int/search/en/search.jsf?query={query}` | PCT 国际专利 |
| PatentGuru | `https://www.patentguru.com/search?q={query}&type=design` | 中文界面 |
| IP.com Prior Art | `https://priorart.ip.com/search?q={query}` | 防御性公开 |
| IEEE Xplore | `https://ieeexplore.ieee.org/search/searchresult.jsp?queryText={query}` | 学术论文 |
| PatentBuddy | `http://www.patentbuddy.com/Patent/Search?q={query}` | 发明人画像 |
| Casetext Patent | `https://casetext.com/search?q={query}&type=patent` | 法庭判决 |

#### 特殊处理的数据源

| 数据源 | 说明 | 处理方式 |
|--------|------|----------|
| J-PlatPat (日本) | 使用表单提交搜索 | 通过 site: 搜索引擎语法 |
| KIPRIS (韩国) | 使用表单提交搜索 | 通过 site: 搜索引擎语法 |
| USPTO | 需要界面操作 | 通过 site: 搜索引擎语法 |
| WIPO Global Design DB | 复杂搜索界面 | 通过 site: 搜索引擎语法 |
| DesignView (EUIPO) | SPA 应用，hash 路由 | 需要等待 JS 渲染 |

#### 商标数据源 (Trademark Data Sources)

| 数据源 | 搜索 URL 格式 | 备注 |
|--------|--------------|------|
| Trademarkia | `https://www.trademarkia.com/search?q={query}` | 数据量最大 |
| Justia Trademarks | `https://trademarks.justia.com/search?q={query}` | 更新快 |
| EUIPO eSearch Plus | `https://euipo.europa.eu/eSearch/#basic/1+1+1+1/100+100+100+100/{query}` | 欧盟商标 |
| USPTO TESS | `https://tmsearch.uspto.gov/bin/gate.exe?f=searchss&state=4801:1.1.1&p_s_PARA1={query}` | 美国官方 |
| OpenCorporates | `https://opencorporates.com/companies?q={query}` | 公司数据库 |
| Urban Dictionary | `https://www.urbandictionary.com/define.php?term={query}` | 俚语检查 |
| Acronym Finder | `https://www.acronymfinder.com/{query}.html` | 缩写检查 |

### 搜索流程

```
1. 用户提交 URL
   ↓
2. Firecrawl 爬取电商页面
   ↓
3. Gemini AI 提取产品信息（标题、关键词、图片）
   ↓
4. 构建搜索 URL（如 https://patents.google.com/?q=关键词）
   ↓
5. Firecrawl 爬取搜索结果页面
   ↓
6. 从搜索结果页面提取专利/商标详情页链接
   ↓
7. Firecrawl 爬取每个详情页获取完整信息
   ↓
8. 聚合结果并返回
```

### 链接提取规则

每个数据源有特定的链接格式：

| 数据源 | 链接格式 | 正则表达式 |
|--------|----------|-----------|
| Google Patents | `/patent/USD123456` | `/\/patent\/[A-Z]{0,3}\d+/i` |
| FreePatentsOnline | `/1234567.html` | `/\/\d+\.html$/` |
| Justia Patents | `/patent/1234567` | `/\/patent\/\d+/` |
| Lens.org | `/lens/patent/xxx` | `/\/lens\/patent\/[A-Z0-9_-]+/i` |
| Espacenet | `/patent/xxx` | `/\/patent\//` |
| WIPO | `/detail.jsf?docId=xxx` | `/\/detail\.jsf/` |

