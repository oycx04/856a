/**
 * API 响应格式定义
 * 严格按照前端 UI 需求设计的 JSON Schema
 * 
 * 相似度阈值：
 * - 100-70: 疑似侵权 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 */

// ============================================================
// 通用类型
// ============================================================

export type RiskLevelTag = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface RiskTag {
  label: string;
  level: RiskLevelTag;
  color: 'red' | 'orange' | 'yellow' | 'green' | 'purple' | 'gold';
}

export interface TimelineItem {
  date: string | null;
  title: string;
  sub_info?: string;
  is_highlight?: boolean;
  is_future?: boolean;
  status?: 'completed' | 'current' | 'future';
  step?: number;
}

export interface JurisdictionInfo {
  code: string;
  name: string;
  flag: string;
}

// ============================================================
// 外观专利检测模块 (Design Patent Detection)
// ============================================================

export interface PatentCardView {
  id: string;
  title_en: string;
  title_cn: string;
  patent_no: string;
  country_code: string;
  country_name: string;
  thumbnail_url: string;
  thumbnail_unavailable_reason?: string; // 当图片无法获取时，说明原因
  risk_tags: RiskTag[];
}

export interface PatentVisualComparison {
  user_upload_crop: string;
  patent_drawing: string;
  patent_drawing_unavailable_reason?: string; // 当图片无法获取时，说明原因
  similarity_score: number;
}

export interface PatentClassificationInfo {
  type: string;
  jurisdiction: string;
  class_code: string;
  class_desc: string;
  sub_class_desc: string;
}

export interface PatentPeople {
  assignee: string[];
  applicant: string[];
}

export interface PatentDetailView {
  status_badge: { label: string; color: string };
  visual_comparison: PatentVisualComparison;
  timeline: TimelineItem[];
  classification_info: PatentClassificationInfo;
  people: PatentPeople;
  all_drawings: string[];
  all_drawings_unavailable_reason?: string; // 当图片无法获取时，说明原因
}

export interface PatentResult {
  card_view: PatentCardView;
  detail_view: PatentDetailView;
}

export interface PatentDashboard {
  stats: {
    valid_count: number;
    expired_count: number;
  };
  filters: {
    loc_categories: { code: string; name: string; count: number }[];
    jurisdictions: { code: string; name: string; count: number }[];
  };
}

export interface PatentDetectionResponse {
  module: 'patent_detection';
  status: 'completed' | 'processing' | 'failed';
  data: {
    dashboard: PatentDashboard;
    results: PatentResult[];
  };
}

// ============================================================
// 发明专利检测模块 (Invention Patent Detection)
// ============================================================

export interface InventionPatentUserContext {
  product_name: string;
  technical_summary: string;
  extraction_tags: string[];
}

export interface InventionPatentCardView {
  id: string;
  patent_no: string;
  country_code: string;
  country_name: string;
  title: string;
  thumbnail_url: string;
  risk_tag: string;
}

export interface DescriptionParagraph {
  section_title?: string;
  content: string;
  is_risk_highlight: boolean;
  risk_reason?: string;
}

export interface InventionPatentTabs {
  abstract: {
    text_en: string;
    text_cn: string;
    main_drawing: string;
  };
  drawings: string[];
  claims: { index: number; text: string }[];
  description_full_text: DescriptionParagraph[];
}

export interface InventionPatentDetailView {
  header: {
    status_badge: { label: string; color: string };
    patent_no: string;
    title: string;
  };
  tabs: InventionPatentTabs;
  timeline: TimelineItem[];
  links: {
    source_url: string;
    pdf_url: string;
  };
}

export interface InventionPatentResult {
  card_view: InventionPatentCardView;
  detail_view: InventionPatentDetailView;
}

export interface InventionPatentDetectionResponse {
  module: 'invention_patent_detection';
  status: 'completed' | 'processing' | 'failed';
  data: {
    user_context: InventionPatentUserContext;
    filters: {
      validity: { label: string; count: number; value: string; checked?: boolean }[];
    };
    results: InventionPatentResult[];
  };
}

// ============================================================
// 图形商标检测模块 (Graphic Trademark Detection)
// ============================================================

export interface GraphicTrademarkUserContext {
  original_image: string;
  crop_image: string;
  detected_text: string;
  detected_class: string;
  search_query_used: string;
}

export interface GraphicTrademarkFilters {
  status: { label: string; count: number; value: string; checked?: boolean }[];
  nice_class: { label: string; count: number; value: string }[];
  jurisdiction: { label: string; count: number; value: string }[];
}

export interface GraphicTrademarkCardView {
  id: string;
  brand_name: string;
  logo_url: string;
  owner: string;
  reg_no: string;
  jurisdiction: JurisdictionInfo;
  risk_tag: { label: string; is_flagged: boolean };
}

export interface GraphicTrademarkField {
  label: string;
  value: string;
  copyable?: boolean;
  tag_color?: string;
}

export interface GraphicTrademarkDetailView {
  header: { title: string };
  intelligent_summary: {
    status_text: string;
    items: { flag: string; text: string }[];
  };
  fields: GraphicTrademarkField[];
  timeline: TimelineItem[];
}

export interface GraphicTrademarkResult {
  card_view: GraphicTrademarkCardView;
  detail_view: GraphicTrademarkDetailView;
}

export interface GraphicTrademarkDetectionResponse {
  module: 'graphic_trademark_detection';
  status: 'completed' | 'processing' | 'failed';
  data: {
    user_context: GraphicTrademarkUserContext;
    filters: GraphicTrademarkFilters;
    results: GraphicTrademarkResult[];
  };
}

// ============================================================
// 文字商标检测模块 (Text Trademark Detection)
// ============================================================

export interface TextTrademarkUserContext {
  full_text: string;
  total_suggestions: number;
}

export interface TextTrademarkSidebarStats {
  high_risk: { count: number; label: string; keywords: string[] };
  medium_risk: { count: number; label: string; keywords: string[] };
  ignored: { count: number; label: string; keywords: string[] };
}

export interface NiceClassInfo {
  code: string;
  desc: string;
}

export interface TrademarkRight {
  owner: string;
  is_tro: boolean;
  app_no?: string;
  reg_no: string;
  status: string;
  nice_classes: NiceClassInfo[];
}

export interface TrademarkJurisdiction {
  region_code: string;
  region_name: string;
  flag: string;
  rights: TrademarkRight[];
}

export interface TextTrademarkDetailView {
  jurisdictions: TrademarkJurisdiction[];
}

export interface TextTrademarkResult {
  keyword: string;
  risk_level: RiskLevelTag;
  risk_label: string;
  tags: { text: string; style: string }[];
  ai_suggestion?: string;
  text_indices: { start: number; end: number }[];
  detail_view: TextTrademarkDetailView;
}

export interface TextTrademarkDetectionResponse {
  module: 'text_trademark_detection';
  status: 'completed' | 'processing' | 'failed';
  data: {
    user_context: TextTrademarkUserContext;
    sidebar_stats: TextTrademarkSidebarStats;
    results: TextTrademarkResult[];
  };
}

// ============================================================
// 政策检测模块 (Policy Detection)
// ============================================================

export interface PolicyUserContext {
  product_image: string;
  risk_badge: string;
  product_title_en: string;
  product_desc_full: string;
}

export interface PolicyRiskFeature {
  feature_name: string;
  relevance_text: string;
  relevance_level: RiskLevelTag;
  reason: string;
  evidence_quote?: string;
  suggestion: string;
}

export interface PolicyComplianceRow {
  platform: string;
  restricted_countries: string[];
  no_regulation_countries: string[];
}

export interface PolicyComplianceOverview {
  headers: string[];
  rows: PolicyComplianceRow[];
}

export interface PolicyViolationItem {
  desc: string;
  tag: string;
}

export interface PolicyCountryViolation {
  country: string;
  policies: PolicyViolationItem[];
}

export interface PolicyDetectionResponse {
  module: 'policy_detection';
  status: 'completed' | 'processing' | 'failed';
  data: {
    user_context: PolicyUserContext;
    risk_features: PolicyRiskFeature[];
    compliance_overview: PolicyComplianceOverview;
    violation_details: Record<string, PolicyCountryViolation[]>;
  };
}

// ============================================================
// 版权检测模块 (Copyright Detection)
// ============================================================

export interface CopyrightAnalysisReport {
  ip_name: string;
  risk_level: RiskLevelTag;
  summary_text: string;
  reference_links: { source: string; url: string }[];
  similar_count: number;
}

export interface TroMatchItem {
  id: string;
  image_url: string;
  image_unavailable_reason?: string; // 当图片无法获取时，说明原因
  copyright_owner: string;
  source_url: string;
  tag: string;
}

export interface AiTroMatchTab {
  tab_label: string;
  risk_label: string;
  description: string;
  similar_items: TroMatchItem[];
}

export interface GlobalScanItem {
  platform: string;
  title: string;
  product_url: string;
  image_url: string;
  all_images?: string[]; // 所有商品图片（用于版权比对）
  image_unavailable_reason?: string; // 当图片无法获取时，说明原因
  risk_tags: { label: string; color: string; icon?: string }[];
}

export interface GlobalScanTab {
  tab_label: string;
  items: GlobalScanItem[];
}

export interface CopyrightTabs {
  active_tab: string;
  ai_tro_match: AiTroMatchTab;
  global_scan: GlobalScanTab;
}

export interface CopyrightDetectionResponse {
  module: 'copyright_detection';
  status: 'completed' | 'processing' | 'failed';
  data: {
    analysis_report: CopyrightAnalysisReport;
    tabs: CopyrightTabs;
  };
}

// ============================================================
// TRO 威胁情报模块 (TRO Intelligence)
// ============================================================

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

export interface TroIntelligenceResponse {
  module: 'tro_intelligence';
  status: 'completed' | 'processing' | 'failed';
  data: {
    total_cases: number;
    high_risk_brands: string[];
    recent_cases: TroIntelligenceCase[];
  };
}

// ============================================================
// 综合雷达模块 (Radar Aggregation)
// ============================================================

export interface RadarChart {
  dimensions: string[];
  values: number[];
  max_value: number;
}

export interface RadarRiskFactor {
  name: string;
  score: number;
  weight: number;
  level: 'high' | 'medium' | 'low' | 'safe';
  description: string;
}

export interface RadarSummary {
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
}

export interface RadarAggregationResponse {
  module: 'radar_aggregation';
  status: 'completed' | 'processing' | 'failed';
  data: {
    overall_score: number;
    overall_risk: 'high' | 'medium' | 'low' | 'safe';
    tro_hit: boolean;
    tro_law_firm?: string;
    radar_chart: RadarChart;
    risk_factors: RadarRiskFactor[];
    summary: RadarSummary;
  };
}

// ============================================================
// 风险等级计算工具函数
// ============================================================

/**
 * 根据相似度分数计算风险等级
 * 100-70: 疑似侵权 (CRITICAL)
 * 70-40: 高风险 (HIGH)
 * <40: 低风险 (LOW)
 */
export function calculateRiskLevel(similarityScore: number): RiskLevelTag {
  if (similarityScore >= 70) return 'CRITICAL';
  if (similarityScore >= 40) return 'HIGH';
  return 'LOW';
}

/**
 * 根据相似度分数获取风险标签文本
 */
export function getRiskLabel(similarityScore: number): string {
  if (similarityScore >= 70) return '疑似侵权';
  if (similarityScore >= 40) return '高风险';
  return '低风险';
}

/**
 * 根据相似度分数获取风险标签颜色
 */
export function getRiskColor(similarityScore: number): 'red' | 'orange' | 'yellow' | 'green' {
  if (similarityScore >= 70) return 'red';
  if (similarityScore >= 40) return 'orange';
  return 'green';
}


// ============================================================
// API 通用响应类型
// ============================================================

export interface ErrorResponse {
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
    message?: string;
  };
}

export interface TaskStatusResponse {
  success: true;
  data: {
    taskId: string;
    status: 'queued' | 'processing' | 'completed' | 'failed' | 'pending' | 'cancelled' | 'timeout';
    progress: {
      percentage: number;
      currentStep: string;
      completedModules: string[];
      pendingModules: string[];
      crawlingUrls?: Array<{
        id: string;
        url: string;
        title: string;
        favicon?: string;
        status: 'crawling' | 'completed' | 'failed';
      }>;
      aiThinking?: {
        model: string;
        stage: string;
        thought?: string;
        output?: string;
      };
    };
    createdAt?: Date;
    updatedAt?: Date;
    completedAt?: Date;
    error?: {
      code: string;
      message: string;
      details?: unknown;
    };
  };
}

export interface TaskResultResponse {
  success: true;
  data: {
    taskId: string;
    status: 'completed';
    results?: {
      patent?: PatentDetectionResponse;
      trademark?: GraphicTrademarkDetectionResponse;
      textTrademark?: TextTrademarkDetectionResponse;
      policy?: PolicyDetectionResponse;
      copyright?: CopyrightDetectionResponse;
      radar?: RadarAggregationResponse;
    };
  } | unknown;
}
