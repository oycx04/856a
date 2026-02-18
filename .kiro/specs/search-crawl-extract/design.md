# Design Document

## Overview

本设计实现一个三阶段的"搜索 → 爬取详情页 → 结构化提取"流程，为七个检测模块提供数据支持。系统将针对每个模块配置独立的数据源，从搜索结果中提取详情页 URL，爬取详情页内容，并按照 API-Data-Models-Backup.md 中定义的格式输出 JSON。

### 七个模块

| 模块 | BlockType | 数据源类型 | 输出格式 |
|------|-----------|-----------|---------|
| 外观专利检测 | `patent` | 专利数据库 | card_view + detail_view |
| 发明专利检测 | `invention_patent` | 专利数据库 | card_view + detail_view (含 tabs) |
| 图形商标检测 | `trademark` (graphic) | 商标数据库 | card_view + detail_view |
| 文字商标检测 | `trademark` (text) | 商标数据库 + TRO | keyword_view + detail_view |
| 政策合规检测 | `policy` | 平台政策 + 法规 | risk_features + compliance_overview |
| 版权检测 | `copyright` | 电商平台 + 图库 | analysis_report + tabs |
| 综合雷达评估 | `radar` | 聚合所有模块 | radar_chart + risk_factors |

## Architecture

```mermaid
flowchart TD
    subgraph Input
        A[用户输入: 关键词/图片/文本]
    end
    
    subgraph Phase1[阶段1: 搜索]
        B[SearchCrawlerService.search]
        B1[Firecrawl Search API]
        B2[提取详情页 URL 列表]
    end
    
    subgraph Phase2[阶段2: 爬取详情页]
        C[SearchCrawlerService.scrapeDetails]
        C1[Firecrawl Scrape API]
        C2[获取 markdown/html/links/images]
    end

    subgraph Phase3[阶段3: 结构化提取]
        D[ModuleDataExtractor]
        D1[DesignPatentExtractor]
        D2[InventionPatentExtractor]
        D3[GraphicTrademarkExtractor]
        D4[TextTrademarkExtractor]
        D5[PolicyExtractor]
        D6[CopyrightExtractor]
        D7[RadarAggregator]
    end
    
    subgraph ImageFilter
        E[ImageFilterService]
        E1[过滤无关图片]
        E2[选择最佳缩略图]
    end
    
    subgraph Output
        F[ModuleOutputFormatter]
        F1[card_view 数据]
        F2[detail_view 数据]
        F3[dashboard/stats 统计]
    end
    
    A --> B --> B1 --> B2
    B2 --> C --> C1 --> C2
    C2 --> D
    D --> D1 & D2 & D3 & D4 & D5 & D6 & D7
    D1 & D2 & D3 & D4 & D5 & D6 --> E
    E --> E1 & E2
    E1 & E2 --> F
    D7 --> F
    F --> F1 & F2 & F3
```

## Components and Interfaces

### 1. SearchCrawlerService

核心爬取服务，负责搜索和详情页爬取。

```typescript
interface SearchCrawlerService {
  /**
   * 阶段1: 搜索并获取详情页 URL 列表
   */
  searchAndGetDetailUrls(
    query: string,
    moduleType: ModuleType,
    options?: SearchOptions
  ): Promise<DetailUrlResult[]>;

  /**
   * 阶段2: 爬取详情页内容
   */
  scrapeDetailPages(
    urls: string[],
    options?: ScrapeOptions
  ): Promise<DetailPageContent[]>;

  /**
   * 完整流程: 搜索 → 爬取 → 提取
   */
  searchCrawlExtract(
    query: string,
    moduleType: ModuleType
  ): Promise<ModuleOutput>;
}

type ModuleType = 
  | 'design_patent'      // 外观专利
  | 'invention_patent'   // 发明专利
  | 'graphic_trademark'  // 图形商标
  | 'text_trademark'     // 文字商标
  | 'policy'             // 政策合规
  | 'copyright'          // 版权检测
  | 'radar';             // 综合雷达

interface SearchOptions {
  limit?: number;           // 搜索结果数量限制，默认 10
  dataSources?: string[];   // 指定数据源
  timeout?: number;         // 超时时间，默认 30000ms
}

interface ScrapeOptions {
  concurrency?: number;     // 并发数，默认 3
  timeout?: number;         // 单页超时，默认 15000ms
  retries?: number;         // 重试次数，默认 2
}

interface DetailUrlResult {
  url: string;
  title: string;
  description?: string;
  source: string;
  position: number;
}

interface DetailPageContent {
  url: string;
  source: string;
  markdown: string;
  html: string;
  links: string[];
  images: string[];
  metadata: Record<string, unknown>;
  success: boolean;
  error?: string;
}
```

### 2. 模块数据提取器

每个模块有独立的数据提取器，负责从详情页内容中提取结构化数据。

#### 2.1 DesignPatentExtractor (外观专利)

```typescript
interface DesignPatentExtractor {
  extract(content: DetailPageContent): Promise<DesignPatentResult>;
}

// 外观专利卡片视图 - 符合 API-Data-Models-Backup.md
interface DesignPatentCardView {
  id: string;
  title_en: string;
  title_cn: string;
  patent_no: string;
  country_code: string;
  country_name: string;
  thumbnail_url: string;
  thumbnail_unavailable_reason?: string;
  risk_tags: Array<{
    label: string;
    level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    color: 'red' | 'orange' | 'yellow' | 'green';
  }>;
}

// 外观专利详情视图
interface DesignPatentDetailView {
  status_badge: { label: string; color: string; };
  visual_comparison: {
    user_upload_crop: string;
    patent_drawing: string;
    patent_drawing_unavailable_reason?: string;
    similarity_score: number;
  };
  timeline: Array<{
    date: string;
    title: string;
    sub_info: string;
    is_highlight: boolean;
    is_future?: boolean;
    status: 'completed' | 'current' | 'future';
    step: number;
  }>;
  classification_info: {
    type: string;
    jurisdiction: string;
    class_code: string;
    class_desc: string;
    sub_class_desc: string;
  };
  people: {
    assignee: string[];
    applicant: string[];
  };
  all_drawings: string[];
}
```

#### 2.2 InventionPatentExtractor (发明专利)

```typescript
interface InventionPatentExtractor {
  extract(content: DetailPageContent): Promise<InventionPatentResult>;
}

// 发明专利卡片视图
interface InventionPatentCardView {
  id: string;
  patent_no: string;
  country_code: string;
  country_name: string;
  title: string;
  thumbnail_url: string;
  thumbnail_unavailable_reason?: string;
  risk_tag: string;
}

// 发明专利详情视图 - 含 tabs 结构
interface InventionPatentDetailView {
  header: {
    status_badge: { label: string; color: string; };
    patent_no: string;
    title: string;
  };
  tabs: {
    abstract: {
      text_en: string;
      text_cn: string;
      main_drawing: string;
    };
    drawings: string[];
    claims: Array<{ index: number; text: string; }>;
    description_full_text: Array<{
      section_title: string;
      content: string;
      is_risk_highlight: boolean;
      risk_reason?: string;
    }>;
  };
  timeline: Array<{
    date: string;
    title: string;
    status: 'completed' | 'current' | 'future';
    is_future?: boolean;
  }>;
  links: {
    source_url: string;
    pdf_url: string;
  };
}
```

#### 2.3 GraphicTrademarkExtractor (图形商标)

```typescript
interface GraphicTrademarkExtractor {
  extract(content: DetailPageContent): Promise<GraphicTrademarkResult>;
}

// 图形商标卡片视图
interface GraphicTrademarkCardView {
  id: string;
  brand_name: string;
  logo_url: string;
  owner: string;
  reg_no: string;
  jurisdiction: {
    code: string;
    name: string;
    flag: string;
  };
  risk_tag: {
    label: string;
    is_flagged: boolean;
  };
}

// 图形商标详情视图
interface GraphicTrademarkDetailView {
  header: { title: string; };
  intelligent_summary: {
    status_text: string;
    items: Array<{ flag: string; text: string; }>;
  };
  fields: Array<{
    label: string;
    value: string;
    copyable?: boolean;
    tag_color?: string;
  }>;
  timeline: Array<{
    date: string;
    title: string;
    sub_info: string;
    is_highlight?: boolean;
  }>;
}
```

#### 2.4 TextTrademarkExtractor (文字商标)

```typescript
interface TextTrademarkExtractor {
  extract(content: DetailPageContent, keyword: string): Promise<TextTrademarkResult>;
}

// 文字商标关键词视图
interface TextTrademarkKeywordView {
  keyword: string;
  risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
  risk_label: string;
  tags: Array<{ text: string; style: 'danger' | 'warning' | 'info' | 'success'; }>;
  ai_suggestion: string;
  text_indices: Array<{ start: number; end: number; }>;
}

// 文字商标详情视图
interface TextTrademarkDetailView {
  jurisdictions: Array<{
    region_code: string;
    region_name: string;
    flag: string;
    rights: Array<{
      owner: string;
      is_tro: boolean;
      app_no?: string;
      reg_no: string;
      status: string;
      nice_classes: Array<{ code: string; desc: string; }>;
    }>;
  }>;
}
```

#### 2.5 PolicyExtractor (政策合规)

```typescript
interface PolicyExtractor {
  extract(content: DetailPageContent): Promise<PolicyResult>;
}

// 政策合规风险特征
interface PolicyRiskFeature {
  feature_name: string;
  relevance_text: string;
  relevance_level: 'HIGH' | 'MEDIUM' | 'LOW';
  reason: string;
  evidence_quote?: string;
  suggestion: string;
}

// 政策合规概览
interface PolicyComplianceOverview {
  headers: string[];  // ["平台", "受限国家", "无限制国家"]
  rows: Array<{
    platform: string;
    restricted_countries: string[];
    no_regulation_countries: string[];
  }>;
}

// 政策违规详情
interface PolicyViolationDetails {
  [countryCode: string]: Array<{
    country: string;
    policies: Array<{
      desc: string;
      tag: string;  // 认证要求/运输限制/安全标准/环保要求
    }>;
  }>;
}
```

#### 2.6 CopyrightExtractor (版权检测)

```typescript
interface CopyrightExtractor {
  extract(content: DetailPageContent): Promise<CopyrightResult>;
}

// 版权分析报告
interface CopyrightAnalysisReport {
  ip_name: string;
  risk_level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  summary_text: string;  // Markdown 格式
  reference_links: Array<{ source: string; url: string; }>;
  similar_count: number;
}

// 版权检测标签页
interface CopyrightTabs {
  active_tab: 'global_scan' | 'ai_tro_match';
  ai_tro_match: {
    tab_label: string;
    risk_label: string;
    description: string;
    similar_items: Array<{
      id: string;
      image_url: string;
      image_unavailable_reason?: string;
      copyright_owner: string;
      source_url: string;
      tag: string;  // TRO维权史/图库来源
    }>;
  };
  global_scan: {
    tab_label: string;
    items: Array<{
      platform: string;
      title: string;
      product_url: string;
      image_url: string;
      image_unavailable_reason?: string;
      all_images?: string[];
      risk_tags: Array<{
        label: string;
        color: string;
        icon: string;
      }>;
    }>;
  };
}
```

#### 2.7 RadarAggregator (综合雷达评估)

```typescript
interface RadarAggregator {
  aggregate(moduleResults: ModuleResults): Promise<RadarResult>;
}

// 雷达图数据
interface RadarChart {
  dimensions: string[];  // ["TRO", "专利", "商标", "政策", "版权"]
  values: number[];      // 各维度分数 (0-100)
  max_value: number;     // 100
}

// 风险因素
interface RiskFactor {
  name: string;
  score: number;
  weight: number;
  level: 'high' | 'medium' | 'low' | 'safe';
  description: string;
}

// 综合雷达输出
interface RadarOutput {
  overall_score: number;
  overall_risk: 'high' | 'medium' | 'low' | 'safe';
  tro_hit: boolean;
  tro_law_firm?: string;
  radar_chart: RadarChart;
  risk_factors: RiskFactor[];
  summary: {
    total_risks: number;
    high_risks: number;
    medium_risks: number;
    low_risks: number;
    scan_stats: {
      patent_count: number;
      trademark_risks: number;
      copyright_sources: number;
      policy_issues: number;
    };
  };
}
```

### 3. ImageFilterService

图片过滤服务，识别并过滤无关图片。

```typescript
interface ImageFilterService {
  /**
   * 过滤模块相关图片
   */
  filterImages(images: string[], moduleType: ModuleType, source: string): string[];

  /**
   * 选择最佳缩略图
   */
  selectBestThumbnail(images: string[], moduleType: ModuleType, source: string): string | null;

  /**
   * 验证图片 URL 是否有效
   */
  isValidImage(url: string, moduleType: ModuleType): boolean;
}
```

### 4. DataSourceAdapter

数据源适配器，为不同数据源提供专用提取规则。

```typescript
interface DataSourceAdapter {
  name: string;
  domain: string;
  moduleType: ModuleType;
  
  // 通用提取方法
  extractId(content: DetailPageContent): string | null;
  extractTitle(content: DetailPageContent): { en: string; cn: string } | string;
  extractDates(content: DetailPageContent): Record<string, string | null>;
  extractImages(content: DetailPageContent): string[];
  
  // 模块特定方法由各适配器实现
}
```

## Data Models - 模块输出格式

### 模块1: 外观专利检测输出

```typescript
interface DesignPatentModuleOutput {
  id: 'block-patent-design';
  type: 'patent';
  riskLevel: 'high' | 'medium' | 'low';
  title: '外观专利检测';
  content: {
    module: 'patent_detection';
    status: 'completed' | 'processing' | 'error';
    data: {
      dashboard: {
        stats: { valid_count: number; expired_count: number; };
        filters: {
          loc_categories: Array<{ code: string; name: string; count: number; }>;
          jurisdictions: Array<{ code: string; name: string; count: number; }>;
        };
      };
      results: Array<{
        card_view: DesignPatentCardView;
        detail_view?: DesignPatentDetailView;
      }>;
    };
  };
}
```

### 模块2: 发明专利检测输出

```typescript
interface InventionPatentModuleOutput {
  id: 'block-patent-invention';
  type: 'invention_patent';
  riskLevel: 'high' | 'medium' | 'low';
  title: '发明专利检测';
  content: {
    module: 'invention_patent_detection';
    status: 'completed' | 'processing' | 'error';
    data: {
      user_context: {
        product_name: string;
        technical_summary: string;
        extraction_tags: string[];
      };
      filters: {
        validity: Array<{ label: string; count: number; value: string; checked: boolean; }>;
      };
      results: Array<{
        card_view: InventionPatentCardView;
        detail_view?: InventionPatentDetailView;
      }>;
    };
  };
}
```

### 模块3: 图形商标检测输出

```typescript
interface GraphicTrademarkModuleOutput {
  id: 'block-trademark-graphic';
  type: 'trademark';
  riskLevel: 'high' | 'medium' | 'low';
  title: '图形商标检测';
  content: {
    module: 'graphic_trademark_detection';
    status: 'completed' | 'processing' | 'error';
    data: {
      user_context: {
        original_image: string;
        crop_image: string;
        detected_text: string;
        detected_class?: string;
        search_query_used?: string;
      };
      filters: {
        status: Array<{ label: string; count: number; value: string; checked: boolean; }>;
        nice_class: Array<{ label: string; count: number; value: string; }>;
        jurisdiction: Array<{ label: string; count: number; value: string; }>;
      };
      results: Array<{
        card_view: GraphicTrademarkCardView;
        detail_view?: GraphicTrademarkDetailView;
      }>;
    };
  };
}
```

### 模块4: 文字商标检测输出

```typescript
interface TextTrademarkModuleOutput {
  id: 'block-trademark-text';
  type: 'trademark';
  riskLevel: 'high' | 'medium' | 'low';
  title: '文字商标检测';
  content: {
    module: 'text_trademark_detection';
    status: 'completed' | 'processing' | 'error';
    data: {
      user_context: {
        full_text: string;
        total_suggestions: number;
      };
      sidebar_stats: {
        high_risk: { count: number; label: string; keywords: string[]; };
        medium_risk: { count: number; label: string; keywords: string[]; };
        ignored: { count: number; label: string; keywords: string[]; };
      };
      results: Array<{
        keyword: string;
        risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
        risk_label: string;
        tags: Array<{ text: string; style: string; }>;
        ai_suggestion: string;
        text_indices: Array<{ start: number; end: number; }>;
        detail_view?: TextTrademarkDetailView;
      }>;
    };
  };
}
```

### 模块5: 政策合规检测输出

```typescript
interface PolicyModuleOutput {
  id: 'block-policy';
  type: 'policy';
  riskLevel: 'high' | 'medium' | 'low';
  title: '政策合规检测';
  content: {
    module: 'policy_detection';
    status: 'completed' | 'processing' | 'error';
    data: {
      user_context: {
        product_image: string;
        risk_badge: string;
        product_title_en: string;
        product_desc_full?: string;
      };
      risk_features: PolicyRiskFeature[];
      compliance_overview: PolicyComplianceOverview;
      violation_details?: PolicyViolationDetails;
    };
  };
}
```

### 模块6: 版权检测输出

```typescript
interface CopyrightModuleOutput {
  id: 'block-copyright';
  type: 'copyright';
  riskLevel: 'high' | 'medium' | 'low';
  title: '版权检测';
  content: {
    module: 'copyright_detection';
    status: 'completed' | 'processing' | 'error';
    data: {
      analysis_report: CopyrightAnalysisReport;
      tabs: CopyrightTabs;
    };
  };
}
```

### 模块7: 综合雷达评估输出

```typescript
interface RadarModuleOutput {
  id: 'block-radar';
  type: 'radar';
  riskLevel: 'high' | 'medium' | 'low' | 'safe';
  title: '综合雷达评估';
  content: {
    module: 'radar_aggregation';
    status: 'completed' | 'processing' | 'error';
    data: RadarOutput;
  };
}
```

## Data Source Configuration

### 模块1: 外观专利数据源

```typescript
const DESIGN_PATENT_SOURCES = [
  { name: 'Google Patents', url: 'https://patents.google.com/?q={query}&oq={query}', priority: 1 },
  { name: 'Lens.org', url: 'https://www.lens.org/lens/search/patent/list?q={query}', priority: 2 },
  { name: 'Justia Patents', url: 'https://patents.justia.com/search?q={query}', priority: 3 },
  { name: 'PatentGuru', url: 'https://www.patentguru.com/search?q={query}&type=design', priority: 4 },
  { name: 'Espacenet', url: 'https://worldwide.espacenet.com/patent/search?q={query}', priority: 5 },
];
```

### 模块2: 发明专利数据源

```typescript
const INVENTION_PATENT_SOURCES = [
  { name: 'Google Patents', url: 'https://patents.google.com/?q={query}&oq={query}', priority: 1 },
  { name: 'FreePatentsOnline', url: 'https://www.freepatentsonline.com/result.html?query_txt={query}', priority: 2 },
  { name: 'Justia Patents', url: 'https://patents.justia.com/search?q={query}', priority: 3 },
  { name: 'Lens.org', url: 'https://www.lens.org/lens/search/patent/list?q={query}', priority: 4 },
  { name: 'WIPO PATENTSCOPE', url: 'https://patentscope.wipo.int/search/en/search.jsf?query={query}', priority: 5 },
];
```

### 模块3: 图形商标数据源

```typescript
const GRAPHIC_TRADEMARK_SOURCES = [
  { name: 'Trademarkia', url: 'https://www.trademarkia.com/search?q={query}', priority: 1 },
  { name: 'Justia Trademarks', url: 'https://trademarks.justia.com/search?q={query}', priority: 2 },
  { name: 'EUIPO eSearch', url: 'https://euipo.europa.eu/eSearch/#basic/1+1+1+1/100+100+100+100/{query}', priority: 3 },
  { name: 'WIPO Global Brand DB', searchQuery: 'site:wipo.int branddb {query}', priority: 4 },
];
```

### 模块4: 文字商标数据源

```typescript
const TEXT_TRADEMARK_SOURCES = [
  { name: 'Trademarkia', url: 'https://www.trademarkia.com/search?q={query}', priority: 1 },
  { name: 'Justia Trademarks', url: 'https://trademarks.justia.com/search?q={query}', priority: 2 },
  { name: 'USPTO TESS', url: 'https://tmsearch.uspto.gov/bin/gate.exe?f=searchss&state=4801:1.1.1&p_s_PARA1={query}', priority: 3 },
  { name: 'Urban Dictionary', url: 'https://www.urbandictionary.com/define.php?term={query}', priority: 4 },
  { name: 'Acronym Finder', url: 'https://www.acronymfinder.com/{query}.html', priority: 5 },
];

const TRO_SOURCES = [
  { name: 'SellerDefense', searchQuery: 'site:sellerdefense.cn "{brand}" TRO', priority: 1 },
  { name: 'Justia Dockets', searchQuery: 'site:dockets.justia.com "{brand}" "temporary restraining order"', priority: 2 },
  { name: 'Chicago Trademark Attorney', searchQuery: 'site:chicagotrademarkattorney.net "{brand}" GBC', priority: 3 },
];
```

### 模块5: 政策合规数据源

```typescript
const POLICY_PLATFORM_SOURCES = [
  { name: 'Amazon Seller Central', searchQuery: 'site:sellercentral.amazon.com {category} prohibited restricted', priority: 1 },
  { name: 'eBay Security Center', searchQuery: 'site:ebay.com policy {category} prohibited', priority: 2 },
];

const POLICY_REGULATION_SOURCES = [
  { name: 'CPSC', searchQuery: 'site:cpsc.gov {product} safety standard recall', priority: 1 },
  { name: 'FCC', searchQuery: 'site:fcc.gov {product} certification', priority: 2 },
  { name: 'FDA', searchQuery: 'site:fda.gov {product} regulation', priority: 3 },
];
```

### 模块6: 版权检测数据源

```typescript
const COPYRIGHT_ECOMMERCE_SOURCES = [
  { name: 'Amazon', searchQuery: 'site:amazon.com {desc}', priority: 1 },
  { name: 'eBay', searchQuery: 'site:ebay.com {desc}', priority: 2 },
  { name: 'Walmart', searchQuery: 'site:walmart.com {desc}', priority: 3 },
  { name: 'AliExpress', searchQuery: 'site:aliexpress.com {desc}', priority: 4 },
  { name: 'Temu', searchQuery: 'site:temu.com {desc}', priority: 5 },
  { name: 'Etsy', searchQuery: 'site:etsy.com {desc}', priority: 6 },
];

const COPYRIGHT_STOCK_SOURCES = [
  { name: 'Shutterstock', searchQuery: 'site:shutterstock.com {desc}', priority: 1 },
  { name: 'Getty Images', searchQuery: 'site:gettyimages.com {desc}', priority: 2 },
  { name: 'iStock', searchQuery: 'site:istockphoto.com {desc}', priority: 3 },
  { name: 'Adobe Stock', searchQuery: 'site:stock.adobe.com {desc}', priority: 4 },
];
```

## Image Filtering Rules

### 需要排除的图片模式

```typescript
const EXCLUDED_IMAGE_PATTERNS = [
  // 网站 logo 和图标
  /logo/i, /icon/i, /favicon/i, /sprite/i, /nav-/i, /badge/i, /button/i,
  // 广告和装饰
  /banner/i, /ad-/i, /promo/i, /placeholder/i,
  // UI 元素
  /arrow/i, /chevron/i, /close/i, /search/i, /menu/i,
  // 特定网站的无关图片
  /justatic\.com/i, /images\/G\//i, /images\/S\//i,
];
```

### 各模块有效图片模式

```typescript
// 专利图片
const VALID_PATENT_IMAGE_PATTERNS = [
  /patentimages\.storage\.googleapis\.com/i,
  /patents\.justia\.com\/patent\/\d+\/images/i,
  /worldwide\.espacenet\.com\/patent\/drawing/i,
  /pdfpiw\.uspto\.gov/i,
];

// 商标图片
const VALID_TRADEMARK_IMAGE_PATTERNS = [
  /static\.trademarkia\.com\/images/i,
  /trademarks\.justia\.com\/media/i,
  /euipo\.europa\.eu\/eSearch\/images/i,
];

// 电商图片
const VALID_ECOMMERCE_IMAGE_PATTERNS = [
  /m\.media-amazon\.com\/images\/I\//i,
  /i\.ebayimg\.com\/images\/g\//i,
  /i5\.walmartimages\.com/i,
];
```

## Error Handling

```typescript
enum CrawlErrorType {
  SEARCH_FAILED = 'SEARCH_FAILED',
  SCRAPE_FAILED = 'SCRAPE_FAILED',
  EXTRACTION_FAILED = 'EXTRACTION_FAILED',
  IMAGE_UNAVAILABLE = 'IMAGE_UNAVAILABLE',
  TIMEOUT = 'TIMEOUT',
  RATE_LIMITED = 'RATE_LIMITED',
  API_QUOTA_EXCEEDED = 'API_QUOTA_EXCEEDED',
}

interface CrawlError {
  type: CrawlErrorType;
  message: string;
  url?: string;
  source?: string;
  retryable: boolean;
}
```

## Testing Strategy

### 单元测试
1. 各模块数据提取器测试
2. 图片过滤器测试
3. 输出格式化器测试

### 集成测试
1. 端到端流程测试（搜索 → 爬取 → 提取）
2. 各数据源适配器测试
3. 输出 JSON 格式验证

### 测试数据
- 使用真实数据源的 mock 响应
- 验证输出符合 API-Data-Models-Backup.md 定义
