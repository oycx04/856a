// Detection Task Types
export interface CrawlingUrl {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  status: 'crawling' | 'completed' | 'failed';
}

export interface AiThinking {
  model: string;       // 模型名称，如 "gemini-2.0-flash"
  stage: string;       // 当前阶段，如 "analyzing", "generating"
  thought?: string;    // 思考过程文本
  output?: string;     // 输出结果
}

export interface TaskProgress {
  percentage: number;
  currentStep: string;
  completedModules: string[];
  pendingModules: string[];
  crawlingUrls?: CrawlingUrl[]; // 当前正在爬取的 URL 列表
  aiThinking?: AiThinking;      // AI 思考过程
}

export interface TaskStatus {
  taskId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'timeout';
  progress: TaskProgress;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export type RiskLevelTag = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface RiskTag {
  label: string;
  level: RiskLevelTag;
  color: 'red' | 'orange' | 'yellow' | 'green' | 'purple' | 'gold';
}

export interface JurisdictionInfo {
  code: string;
  name: string;
  flag: string;
}

// 风险等级计算工具函数
export function calculateRiskLevel(similarityScore: number): RiskLevelTag {
  if (similarityScore >= 70) return 'CRITICAL';
  if (similarityScore >= 40) return 'HIGH';
  return 'LOW';
}

export function getRiskLabel(similarityScore: number): string {
  if (similarityScore >= 70) return '疑似侵权';
  if (similarityScore >= 40) return '高风险';
  return '低风险';
}

export function getRiskColor(similarityScore: number): 'red' | 'orange' | 'yellow' | 'green' {
  if (similarityScore >= 70) return 'red';
  if (similarityScore >= 40) return 'orange';
  return 'green';
}

export interface TimelineEvent {
  date: string;
  title: string;
  sub_info?: string;
  is_highlight?: boolean;
  is_future?: boolean;
  status: 'completed' | 'current' | 'future';
  step?: number;
}

// Block Types
export type BlockType = 'patent' | 'invention_patent' | 'trademark' | 'text_trademark' | 'policy' | 'copyright' | 'radar' | 'tro';

// Block content can be any of the module response types
export type BlockContent = 
  | PatentBlockContent 
  | InventionPatentBlockContent 
  | TrademarkBlockContent 
  | TextTrademarkBlockContent 
  | PolicyBlockContent 
  | CopyrightBlockContent 
  | RadarBlockContent 
  | TroBlockContent;

export interface Block {
  id: string;
  type: BlockType;
  riskLevel: 'high' | 'medium' | 'low' | 'safe';
  title: string;
  content: BlockContent;
}

// ============ Patent (外观专利) Types ============
export interface PatentCardView {
  id: string;
  title_en: string;
  title_cn: string;
  patent_no: string;
  country_code: string;
  country_name: string;
  thumbnail_url: string;
  thumbnail_unavailable_reason?: string;
  risk_tags: RiskTag[];
}

export interface PatentDetailView {
  status_badge: {
    label: string;
    color: string;
  };
  visual_comparison: {
    user_upload_crop: string;
    patent_drawing: string;
    patent_drawing_unavailable_reason?: string;
    similarity_score: number;
  };
  timeline: TimelineEvent[];
  classification_info: {
    type: string;
    jurisdiction: string;
    class_code: string;
    class_desc: string;
    sub_class_desc?: string;
  };
  people: {
    assignee: string[];
    applicant: string[];
  };
  all_drawings: string[];
}

export interface PatentResult {
  card_view: PatentCardView;
  detail_view?: PatentDetailView;
}

export interface PatentDashboard {
  stats: {
    valid_count: number;
    expired_count: number;
  };
  filters: {
    loc_categories: Array<{
      code: string;
      name: string;
      count: number;
    }>;
    jurisdictions: Array<{
      code: string;
      name: string;
      count: number;
    }>;
  };
}

export interface PatentBlockContent {
  module: 'patent_detection';
  status: string;
  data: {
    dashboard: PatentDashboard;
    results: PatentResult[];
  };
}

// ============ Invention Patent (发明专利) Types ============
export interface InventionPatentCardView {
  id: string;
  patent_no: string;
  country_code: string;
  country_name: string;
  title: string;
  thumbnail_url: string;
  risk_tag: string;
}

export interface InventionPatentDetailView {
  header: {
    status_badge: {
      label: string;
      color: string;
    };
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
    claims: Array<{
      index: number;
      text: string;
    }>;
    description_full_text: Array<{
      section_title: string;
      content: string;
      is_risk_highlight?: boolean;
      risk_reason?: string;
    }>;
  };
  timeline: TimelineEvent[];
  links: {
    source_url: string;
    pdf_url: string;
  };
}

export interface InventionPatentResult {
  card_view: InventionPatentCardView;
  detail_view?: InventionPatentDetailView;
}

export interface InventionPatentBlockContent {
  module: 'invention_patent_detection';
  status: string;
  data: {
    user_context: {
      product_name: string;
      technical_summary: string;
      extraction_tags: string[];
    };
    filters: {
      validity: Array<{
        label: string;
        count: number;
        value: string;
        checked: boolean;
      }>;
    };
    results: InventionPatentResult[];
  };
}

// ============ Graphic Trademark (图形商标) Types ============
export interface TrademarkCardView {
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

export interface TrademarkDetailView {
  header: {
    title: string;
  };
  intelligent_summary: {
    status_text: string;
    items: Array<{
      flag: string;
      text: string;
    }>;
  };
  fields: Array<{
    label: string;
    value: string;
    copyable?: boolean;
    tag_color?: string;
  }>;
  timeline: TimelineEvent[];
}

export interface TrademarkResult {
  card_view: TrademarkCardView;
  detail_view?: TrademarkDetailView;
}

export interface TrademarkBlockContent {
  module: 'graphic_trademark_detection';
  status: string;
  data: {
    user_context: {
      original_image: string;
      crop_image: string;
      detected_text: string;
      detected_class: string;
      search_query_used: string;
    };
    filters: {
      status: Array<{
        label: string;
        count: number;
        value: string;
        checked: boolean;
      }>;
      nice_class: Array<{
        label: string;
        count: number;
        value: string;
      }>;
      jurisdiction: Array<{
        label: string;
        count: number;
        value: string;
      }>;
    };
    results: TrademarkResult[];
  };
}

// ============ Text Trademark (文字商标) Types ============
export interface TextTrademarkKeyword {
  keyword: string;
  risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
  risk_label: string;
  tags: Array<{
    text: string;
    style: 'danger' | 'warning' | 'info' | 'success';
  }>;
  ai_suggestion: string;
  text_indices: Array<{
    start: number;
    end: number;
  }>;
  detail_view?: {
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
        nice_classes: Array<{
          code: string;
          desc: string;
        }>;
      }>;
    }>;
  };
}

export interface TextTrademarkBlockContent {
  module: 'text_trademark_detection';
  status: string;
  data: {
    user_context: {
      full_text: string;
      total_suggestions: number;
    };
    sidebar_stats: {
      high_risk: {
        count: number;
        label: string;
        keywords: string[];
      };
      medium_risk: {
        count: number;
        label: string;
        keywords: string[];
      };
      ignored: {
        count: number;
        label: string;
        keywords: string[];
      };
    };
    results: TextTrademarkKeyword[];
  };
}

// ============ Policy (政策合规) Types ============
export interface PolicyRiskFeature {
  feature_name: string;
  relevance_text: string;
  relevance_level: 'HIGH' | 'MEDIUM' | 'LOW';
  reason: string;
  evidence_quote?: string;
  suggestion: string;
}

export interface PolicyBlockContent {
  module: 'policy_detection';
  status: string;
  data: {
    user_context: {
      product_image: string;
      risk_badge: string;
      product_title_en: string;
      product_desc_full: string;
    };
    risk_features: PolicyRiskFeature[];
    compliance_overview: {
      headers: string[];
      rows: Array<{
        platform: string;
        restricted_countries: string[];
        no_regulation_countries: string[];
      }>;
    };
    violation_details?: Record<string, Array<{
      country: string;
      policies: Array<{
        desc: string;
        tag: string;
      }>;
    }>>;
  };
}

// ============ Copyright (版权检测) Types ============
export interface CopyrightSimilarItem {
  id: string;
  image_url: string;
  image_unavailable_reason?: string;
  copyright_owner: string;
  source_url: string;
  tag: string;
}

export interface CopyrightGlobalScanItem {
  platform: string;
  title: string;
  product_url: string;
  image_url: string;
  image_unavailable_reason?: string;
  all_images?: string[];
  risk_tags: Array<{
    label: string;
    color: string;
    icon?: string;
  }>;
}

export interface CopyrightBlockContent {
  module: 'copyright_detection';
  status: string;
  data: {
    analysis_report: {
      ip_name: string;
      risk_level: string;
      summary_text: string;
      reference_links: Array<{
        source: string;
        url: string;
      }>;
      similar_count: number;
    };
    tabs: {
      active_tab: string;
      ai_tro_match: {
        tab_label: string;
        risk_label: string;
        description: string;
        similar_items: CopyrightSimilarItem[];
      };
      global_scan: {
        tab_label: string;
        items: CopyrightGlobalScanItem[];
      };
    };
  };
}

// ============ TRO Intelligence (TRO威胁情报) Types ============
export interface TroIntelligenceCase {
  id: string;
  brand_name: string;
  law_firm: string;
  case_no: string;
  filing_date: string;
  status: 'active' | 'settled' | 'dismissed';
  risk_level: 'extreme' | 'high' | 'medium';
  settlement_amount?: string;
  source_url: string;
  summary: string;
}

export interface TroBlockContent {
  module: 'tro_intelligence';
  status: string;
  data: {
    total_cases: number;
    high_risk_brands: string[];
    recent_cases: TroIntelligenceCase[];
  };
}

// ============ Radar (综合雷达) Types ============
export interface RadarRiskFactor {
  name: string;
  score: number;
  weight: number;
  level: 'high' | 'medium' | 'low' | 'safe';
  description: string;
}

export interface RadarBlockContent {
  module: 'radar_aggregation';
  status: string;
  data: {
    overall_score: number;
    overall_risk: 'high' | 'medium' | 'low' | 'safe';
    tro_hit: boolean;
    tro_law_firm?: string;
    radar_chart: {
      dimensions: string[];
      values: number[];
      max_value: number;
    };
    risk_factors: RadarRiskFactor[];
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
  };
}

// Radar Data (for UI)
export interface RadarData {
  dimensions: string[];
  values: number[];
  maxValue: number;
}

// Detection Result
export interface DetectionResult {
  taskId: string;
  overallRisk: 'high' | 'medium' | 'low' | 'safe';
  riskScore: number;
  radarData: RadarData;
  blocks: Block[];
  summary: {
    totalRisks: number;
    highRisks: number;
    mediumRisks: number;
    lowRisks: number;
    troHit: boolean;
    troLawFirm?: string;
    scanStats: {
      patentCount: number;
      trademarkRisks: number;
      copyrightSources: number;
      policyIssues: number;
    };
  };
  processedAt: string;
}

// Timeline Node Types for UI
export interface TimelineNode {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  timestamp?: string;
  subNodes?: SubNode[];
  isTerminal?: boolean;
  aiThinking?: AiThinking; // AI 思考过程
}

export interface SubNode {
  id: string;
  url: string;
  favicon?: string;
  title: string;
  status: 'crawling' | 'completed' | 'failed';
}

// Settings
export interface DetectionSettings {
  marketplace: 'amazon' | 'ebay' | 'walmart' | 'aliexpress' | 'shopify';
  mode: 'radar' | 'physical' | 'sketch';
  enabledModules: {
    patent: boolean;
    trademark: boolean;
    policy: boolean;
    copyright: boolean;
    tro: boolean;
  };
}

// Default settings for detection
export const DEFAULT_DETECTION_SETTINGS: DetectionSettings = {
  marketplace: 'amazon',
  mode: 'radar',
  enabledModules: {
    patent: true,
    trademark: true,
    policy: true,
    copyright: true,
    tro: true,
  },
};

// Module definitions for the drawer
export const MODULE_DEFINITIONS = [
  { id: 'radar', title: 'Comprehensive Radar', icon: 'analysis' },
  { id: 'patent', title: 'Design Patent', icon: 'copyright' },
  { id: 'invention_patent', title: 'Invention Patent', icon: 'file-text' },
  { id: 'trademark', title: 'Graphic Trademark', icon: 'trademark' },
  { id: 'text_trademark', title: 'Text Trademark', icon: 'text' },
  { id: 'policy', title: 'Policy Compliance', icon: 'shield' },
  { id: 'copyright', title: 'Copyright Detection', icon: 'pic' },
] as const;

// ============ API Response Types ============
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface CreateTaskResponse {
  success: true;
  data: {
    taskId: string;
    status: 'queued' | 'processing' | 'pending';
    estimatedTime: number;
  };
}

export interface TaskResultResponse {
  success: true;
  data: {
    taskId: string;
    status: 'completed';
    results?: {
      patent?: PatentBlockContent;
      invention_patent?: InventionPatentBlockContent;
      trademark?: TrademarkBlockContent;
      textTrademark?: TextTrademarkBlockContent;
      policy?: PolicyBlockContent;
      copyright?: CopyrightBlockContent;
      radar?: RadarBlockContent;
    };
  };
}

// Country flag mapping
export const COUNTRY_FLAGS: Record<string, string> = {
  US: '🇺🇸',
  CN: '🇨🇳',
  EU: '🇪🇺',
  UK: '🇬🇧',
  DE: '🇩🇪',
  FR: '🇫🇷',
  JP: '🇯🇵',
  KR: '🇰🇷',
  CA: '🇨🇦',
  AU: '🇦🇺',
  MX: '🇲🇽',
};

// Helper function to get country flag
export function getCountryFlag(code: string): string {
  return COUNTRY_FLAGS[code] || '🏳️';
}
