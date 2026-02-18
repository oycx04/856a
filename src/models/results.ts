import {
  ModuleResult,
  RiskLevel,
  PatentStatus,
  TrademarkStatus,
  PlatformType,
} from './types';

// LOC 分类（洛迦诺分类）
export interface LocCategory {
  code: string;      // 如 "14-01"
  name: string;      // 如 "录音和播放设备"
  count: number;     // 匹配数量
}

// 全球商标权利
export interface GlobalRight {
  country: string;   // 国家代码 US, DE, EM, CN
  owner: string;     // 权利人名称
  flag: string;      // 国旗 emoji
  isTro: boolean;    // 是否有 TRO 风险
}

// 时间轴步骤
export interface TimelineStep {
  date: string;      // ISO 日期字符串
  label: string;     // 步骤标签
  status: 'completed' | 'future';
}

// 时间轴可视化
export interface TimelineVisual {
  steps: TimelineStep[];
}

// TRO 匹配结果
export interface TroMatch {
  brand: string;
  lawFirm: string;
  caseNumber?: string;
  filingDate?: Date;
  matchType: 'brand' | 'logo' | 'keyword';
  confidence: number;
}

// 专利时间轴
export interface PatentTimeline {
  applyDate: Date;
  publicDate?: Date;
  grantDate?: Date;
  expireDate: Date;
  remainingDays: number;
  isExpired: boolean;
}

// 专利匹配结果
export interface PatentMatch {
  patentId: string;
  patentNumber: string;
  title: string;
  owner: string;
  filingDate: Date;
  grantDate?: Date | null;
  expirationDate: Date | null;
  status: PatentStatus;
  similarityScore: number;
  similarity?: number;
  similarityLabel?: string;
  matchedFeatures: string[];
  jurisdiction: string;
  patentType?: 'design' | 'utility';
  riskLevel: RiskLevel;
  locClass?: string;
  thumbnailUrl?: string;
  drawingUrl?: string;
  userCropUrl?: string;
  timeline?: PatentTimeline;
  timelineVisual?: TimelineVisual;  // 时间轴可视化
  locCategories?: LocCategory[];    // LOC 分类
  sourceUrl?: string;               // 数据来源 URL
  dataSource?: string;              // 数据来源名称
}

// 专利检测结果
export interface PatentResult extends ModuleResult {
  moduleType: 'patent';
  stats: {
    valid: number;
    expired: number;
    pending: number;
    topCountry: string;
  };
  designPatents: PatentMatch[];
  utilityPatents: PatentMatch[];
}

// 商标权利人信息
export interface TrademarkOwnerInfo {
  name: string;
  registrationNumber: string;
  class: string;
  status: TrademarkStatus;
  address?: string;
  filingDate?: Date;
}

// 文本高亮
export interface TextHighlight {
  word: string;
  position: string;
  riskTag: string;
  actionSuggest: string;
  ownerInfo: TrademarkOwnerInfo;
}

// 图形商标匹配
export interface GraphicTrademarkMatch {
  markImage: string;
  registrationNumber: string;
  country: string;
  similarity: number;
}

// 商标匹配结果
export interface TrademarkMatch {
  trademarkId: string;
  registrationNumber: string;
  name: string;
  owner: string;
  classes: number[];
  status: TrademarkStatus;
  matchType: 'text' | 'visual' | 'ai_detected' | 'logo';
  matchedText?: string;
  confidence: number;
  riskLevel: RiskLevel;
  jurisdiction?: string;
  country?: string;
  sourceUrl?: string;      // 数据来源 URL
  dataSource?: string;     // 数据来源名称
}

// 权利人画像
export interface OwnerProfile {
  name: string;
  trademarkCount: number;
  litigationHistory: number;
  mainCategories: string[];
  address?: string;
}

// 商标检测结果
export interface TrademarkResult extends ModuleResult {
  moduleType: 'trademark';
  textCheck: {
    totalIssues: number;
    highlights: TextHighlight[];
  };
  graphicCheck: {
    detectedLogo: string | null;
    similarMarks: GraphicTrademarkMatch[];
  };
  ownerProfiles: OwnerProfile[];
  globalRights?: GlobalRight[];  // 多国商标权利
}

// 违规类型
export type ViolationType =
  | 'prohibited_item'
  | 'restricted_item'
  | 'false_advertising'
  | 'certification_required'
  | 'age_restricted'
  | 'hazardous_material'
  | 'sensitive_word'
  | 'format'
  | 'regulation'
  | 'recall'
  | 'policy'
  | 'certification'
  | 'safety'
  | 'labeling';

// 风险特征
export interface RiskFeature {
  name: string;
  relevance: string;
  evidence: string;
  suggestion: string;
  icon?: string;
}

// 平台合规矩阵
export interface ComplianceMatrix {
  [platform: string]: {
    [region: string]: string[];
  };
}

// 政策违规结果
export interface PolicyViolation {
  violationId: string;
  type: ViolationType;
  category: string;
  description: string;
  severity: RiskLevel;
  matchedContent: string;
  suggestion: string;
  platform: PlatformType | string;
  recommendation?: string;
  matchedKeyword?: string;
  context?: string;
}

// 认证要求
export interface CertificationRequirement {
  name: string;
  type: string;
  required: boolean;
  platforms: PlatformType[];
  regions: string[];
}

// 政策检测结果
export interface PolicyResult extends ModuleResult {
  moduleType: 'policy';
  riskFeatures: RiskFeature[];
  violations: PolicyViolation[];
  complianceMatrix: ComplianceMatrix;
  certificationRequirements: CertificationRequirement[];
}

// 授权类型
export type LicenseType = 'royalty_free' | 'rights_managed' | 'editorial' | 'creative_commons' | 'unknown';

// 图片来源类型
export type ImageSourceType = 'stock' | 'brand' | 'user' | 'unknown';

// 图片来源
export interface ImageSource {
  platform: string;
  title: string;
  url: string;
  imageUrl: string;
  tag: string;
  isOfficial: boolean;
  domain?: string;
}

// 版权检测结果
export interface CopyrightResult {
  imageId: string;
  imageUrl?: string;
  allImages?: string[]; // 所有商品图片（用于版权比对）
  sourceType: ImageSourceType;
  sourceName?: string;
  sourceUrl?: string;
  confidence: number;
  riskLevel: RiskLevel;
  suggestion: string;
}

// 雷达检测结果
export interface RadarResult extends ModuleResult {
  moduleType: 'radar';
  riskScore: number;
  troHit: boolean;
  troMatches: TroMatch[];
  troLawFirm?: string;
  scanStats: {
    patentCount: number;
    trademarkRisks: number;
    copyrightSources: number;
    policyIssues: number;
  };
}

// 所有模块结果联合类型
export type AllModuleResults = 
  | RadarResult 
  | PatentResult 
  | TrademarkResult 
  | PolicyResult 
  | CopyrightResult;
