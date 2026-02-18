export type DetectionMode = 'radar' | 'physical' | 'sketch';
export type InputType = 'url' | 'image';
export type TaskStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'timeout';
export type RiskLevel = 'high' | 'medium' | 'low' | 'safe';
export type PatentStatus = 'active' | 'expired' | 'pending';
export type TrademarkStatus = 'active' | 'expired' | 'pending' | 'unstable';
export type PlatformType = 'amazon' | 'ebay' | 'shopify' | 'walmart' | 'temu' | 'tiktok' | 'unknown';
export type BlockType = 'tro' | 'patent' | 'invention_patent' | 'trademark' | 'text_trademark' | 'policy' | 'copyright' | 'summary' | 'radar';
export type ModuleType = 'radar' | 'patent' | 'invention_patent' | 'trademark' | 'text_trademark' | 'policy' | 'copyright';
export interface ImageData {
    data: string;
    mimeType: string;
    fileName?: string;
}
export interface CropRegion {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface CreateTaskRequest {
    requestId?: string;
    inputType: InputType;
    url?: string;
    image?: ImageData;
    marketplace?: string;
    mode?: DetectionMode;
    filters?: ResultFilters;
    cropRegion?: CropRegion;
}
export interface DetectionOptions {
    enabledModules?: ModuleType[];
    timeout?: number;
    callbackUrl?: string;
}
export interface CrawlingUrl {
    id: string;
    url: string;
    title: string;
    favicon?: string;
    status: 'crawling' | 'completed' | 'failed';
    startedAt?: Date;
    completedAt?: Date;
}
export interface AiThinking {
    model: string;
    stage: string;
    thought?: string;
    output?: string;
    startedAt?: Date;
    completedAt?: Date;
}
export interface TaskProgress {
    percentage: number;
    currentStep: string;
    completedModules: ModuleType[];
    pendingModules: ModuleType[];
    crawlingUrls?: CrawlingUrl[];
    aiThinking?: AiThinking;
}
export interface TaskError {
    code: string;
    message: string;
    details?: Record<string, unknown>;
}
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
    cropRegion?: CropRegion;
}
export interface PriceInfo {
    amount: number;
    currency: string;
    formatted: string;
}
export interface ColorInfo {
    name: string;
    hex?: string;
    percentage?: number;
}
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
export interface ModuleStrategy {
    enabled: boolean;
    reason: string;
    keywords?: string[];
    searchQuery?: string;
    designFeatures?: string;
    technicalFeatures?: string;
    logoDescription?: string;
    logoFeatures?: string[];
    trademarkText?: string;
    alternativeTexts?: string[];
    copyrightConcerns?: string[];
    policyConcerns?: string[];
    riskFactors?: string[];
}
export interface ModuleStrategies {
    patent?: ModuleStrategy;
    inventionPatent?: ModuleStrategy;
    trademark?: ModuleStrategy;
    textTrademark?: ModuleStrategy;
    copyright?: ModuleStrategy;
    policy?: ModuleStrategy;
}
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
    productType?: string;
    productName?: string;
    productNameCN?: string;
    brand?: string;
    keywords?: string[];
    coreKeywords?: string[];
    trademarkText?: string;
    materials?: string[];
    packaging?: string;
    productDescription?: string;
    keywordReasoning?: string;
    logoDescription?: string;
    hasGraphicTrademark?: boolean;
    moduleStrategies?: ModuleStrategies;
    overallRiskAssessment?: string;
}
export interface ProductInfo {
    name: string;
    category: string;
    brand: string | null;
    price: PriceInfo | null;
    platform: PlatformType;
    images: string[];
}
export interface SeedResult {
    textFeatures: TextFeatures | null;
    visualFeatures: VisualFeatures | null;
    productInfo: ProductInfo | null;
    rawHtml?: string;
    mainImageUrl?: string;
    status: 'success' | 'partial' | 'failed';
    errors?: string[];
}
export interface ResultFilters {
    riskLevels?: RiskLevel[];
    blockTypes?: BlockType[];
    patentStatus?: PatentStatus[];
    locCategories?: string[];
}
export interface RadarChartData {
    dimensions: string[];
    values: number[];
    maxValue: number;
}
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
export interface SuggestedAction {
    type: 'remove' | 'modify' | 'verify' | 'consult';
    description: string;
    priority: 'high' | 'medium' | 'low';
}
export interface BlockContent {
    [key: string]: unknown;
}
export interface BlockMetadata {
    source?: string;
    confidence?: number;
    timestamp?: Date;
    [key: string]: unknown;
}
export interface OutputBlock {
    id: string;
    type: BlockType;
    riskLevel: RiskLevel;
    title: string;
    content: BlockContent;
    metadata: BlockMetadata;
    actions: SuggestedAction[];
}
export interface AggregatedResult {
    taskId: string;
    overallRisk: RiskLevel;
    riskScore: number;
    radarData: RadarChartData;
    blocks: OutputBlock[];
    summary: ResultSummary;
    processedAt: Date;
}
export interface ModuleResult {
    moduleType: ModuleType;
    status: 'success' | 'partial' | 'failed';
    riskLevel: RiskLevel;
    riskScore: number;
    errors?: string[];
}
//# sourceMappingURL=types.d.ts.map