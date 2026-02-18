// 检测模式
export type DetectionMode = 'radar' | 'physical' | 'sketch';

// 输入类型
export type InputType = 'url' | 'image';

// 任务状态
export type TaskStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'timeout';

// 风险等级
export type RiskLevel = 'high' | 'medium' | 'low' | 'safe';

// 专利状态
export type PatentStatus = 'active' | 'expired' | 'pending';

// 商标状态
export type TrademarkStatus = 'active' | 'expired' | 'pending' | 'unstable';

// 平台类型
export type PlatformType = 'amazon' | 'ebay' | 'shopify' | 'walmart' | 'temu' | 'tiktok' | 'unknown';

// 块类型
export type BlockType = 'tro' | 'patent' | 'invention_patent' | 'trademark' | 'text_trademark' | 'policy' | 'copyright' | 'summary' | 'radar';

// 模块类型
export type ModuleType = 'radar' | 'patent' | 'invention_patent' | 'trademark' | 'text_trademark' | 'policy' | 'copyright';

// 图片数据
export interface ImageData {
  data: string; // Base64 编码
  mimeType: string;
  fileName?: string;
}

// 裁剪区域
export interface CropRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

// 创建任务请求
export interface CreateTaskRequest {
  requestId?: string;
  inputType: InputType;
  url?: string;
  image?: ImageData;
  marketplace?: string;
  mode?: DetectionMode;
  filters?: ResultFilters;
  cropRegion?: CropRegion; // 用户指定的裁剪区域
}

// 检测选项
export interface DetectionOptions {
  enabledModules?: ModuleType[];
  timeout?: number;
  callbackUrl?: string;
}

// 正在爬取的 URL 信息
export interface CrawlingUrl {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  status: 'crawling' | 'completed' | 'failed';
  startedAt?: Date;
  completedAt?: Date;
}

// AI 思考过程信息
export interface AiThinking {
  model: string;       // 模型名称，如 "gemini-2.0-flash"
  stage: string;       // 当前阶段，如 "analyzing", "generating"
  thought?: string;    // 思考过程文本
  output?: string;     // 输出结果
  startedAt?: Date;
  completedAt?: Date;
}

// 任务进度
export interface TaskProgress {
  percentage: number;
  currentStep: string;
  completedModules: ModuleType[];
  pendingModules: ModuleType[];
  crawlingUrls?: CrawlingUrl[]; // 当前正在爬取的 URL 列表
  aiThinking?: AiThinking;      // AI 思考过程
}

// 任务错误
export interface TaskError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

// 检测任务
export interface DetectionTask {
  id: string;
  requestId?: string;
  inputType: InputType;
  input: string | ImageData;
  marketplace: string;
  mode: DetectionMode;
  status: TaskStatus;
  progress: TaskProgress;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  error?: TaskError;
  result?: AggregatedResult;
  cropRegion?: CropRegion;  // 用户指定的裁剪区域
}

// 价格信息
export interface PriceInfo {
  amount: number;
  currency: string;
  formatted: string;
}

// 颜色信息
export interface ColorInfo {
  name: string;
  hex?: string;
  percentage?: number;
}

// Logo 信息
export interface LogoInfo {
  text: string;
  confidence: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

// 文本特征
export interface TextFeatures {
  title: string;
  description: string;
  brand: string | null;
  keywords: string[];
  price: PriceInfo | null;
  rawText: string;
  asin?: string;
  bulletPoints?: string[];
}

// 模块搜索策略
export interface ModuleStrategy {
  enabled: boolean;
  reason: string;
  keywords?: string[];
  searchQuery?: string;
  // 专利模块特有
  designFeatures?: string;
  technicalFeatures?: string;
  // 商标模块特有
  logoDescription?: string;
  logoFeatures?: string[];
  trademarkText?: string;
  alternativeTexts?: string[];
  // 版权模块特有
  copyrightConcerns?: string[];
  // 政策模块特有
  policyConcerns?: string[];
  riskFactors?: string[];
}

// 所有模块的搜索策略
export interface ModuleStrategies {
  patent?: ModuleStrategy;
  inventionPatent?: ModuleStrategy;
  trademark?: ModuleStrategy;
  textTrademark?: ModuleStrategy;
  copyright?: ModuleStrategy;
  policy?: ModuleStrategy;
}

// 视觉特征
export interface VisualFeatures {
  shapes: string[];
  colors: ColorInfo[];
  designElements: string[];
  textContent: string[];
  logos: LogoInfo[];
  imageHash: string;
  visualDescGeneral?: string;
  visualDescPatent?: string;
  logoText?: string;
  // 增强字段 - 多方位分析
  productType?: string;      // 商品类型
  productName?: string;      // 产品名称
  productNameCN?: string;    // 产品名称（中文）
  brand?: string;            // 品牌名称
  keywords?: string[];       // 所有关键词
  coreKeywords?: string[];   // 核心关键词（用于搜索）
  trademarkText?: string;    // 商标文字（用于文字商标搜索）
  materials?: string[];      // 材质
  packaging?: string;        // 包装类型
  productDescription?: string; // 产品描述
  // 第二轮迭代分析的额外字段
  keywordReasoning?: string;     // 关键词选择理由
  logoDescription?: string;      // Logo 图案描述（用于图形商标搜索）
  hasGraphicTrademark?: boolean; // 是否有图形商标
  // 模块搜索策略（AI 制定）
  moduleStrategies?: ModuleStrategies;
  overallRiskAssessment?: string; // 整体风险评估
}

// 产品信息
export interface ProductInfo {
  name: string;
  category: string;
  brand: string | null;
  price: PriceInfo | null;
  platform: PlatformType;
  images: string[];
}

// 种子层结果
export interface SeedResult {
  textFeatures: TextFeatures | null;
  visualFeatures: VisualFeatures | null;
  productInfo: ProductInfo | null;
  rawHtml?: string;
  mainImageUrl?: string;
  status: 'success' | 'partial' | 'failed';
  errors?: string[];
}

// 结果筛选条件
export interface ResultFilters {
  riskLevels?: RiskLevel[];
  blockTypes?: BlockType[];
  patentStatus?: PatentStatus[];
  locCategories?: string[];
}

// 雷达图数据
export interface RadarChartData {
  dimensions: string[];
  values: number[];
  maxValue: number;
}

// 结果摘要
export interface ResultSummary {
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
}

// 建议操作
export interface SuggestedAction {
  type: 'remove' | 'modify' | 'verify' | 'consult';
  description: string;
  priority: 'high' | 'medium' | 'low';
}

// 块内容
export interface BlockContent {
  [key: string]: unknown;
}

// 块元数据
export interface BlockMetadata {
  source?: string;
  confidence?: number;
  timestamp?: Date;
  [key: string]: unknown;
}

// 输出块
export interface OutputBlock {
  id: string;
  type: BlockType;
  riskLevel: RiskLevel;
  title: string;
  content: BlockContent;
  metadata: BlockMetadata;
  actions: SuggestedAction[];
}

// 聚合结果
export interface AggregatedResult {
  taskId: string;
  overallRisk: RiskLevel;
  riskScore: number;
  radarData: RadarChartData;
  blocks: OutputBlock[];
  summary: ResultSummary;
  processedAt: Date;
}

// 模块结果基类
export interface ModuleResult {
  moduleType: ModuleType;
  status: 'success' | 'partial' | 'failed';
  riskLevel: RiskLevel;
  riskScore: number;
  errors?: string[];
}
