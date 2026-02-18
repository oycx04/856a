import { ModuleResult, RiskLevel, PatentStatus, TrademarkStatus, PlatformType } from './types';
export interface LocCategory {
    code: string;
    name: string;
    count: number;
}
export interface GlobalRight {
    country: string;
    owner: string;
    flag: string;
    isTro: boolean;
}
export interface TimelineStep {
    date: string;
    label: string;
    status: 'completed' | 'future';
}
export interface TimelineVisual {
    steps: TimelineStep[];
}
export interface TroMatch {
    brand: string;
    lawFirm: string;
    caseNumber?: string;
    filingDate?: Date;
    matchType: 'brand' | 'logo' | 'keyword';
    confidence: number;
}
export interface PatentTimeline {
    applyDate: Date;
    publicDate?: Date;
    grantDate?: Date;
    expireDate: Date;
    remainingDays: number;
    isExpired: boolean;
}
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
    timelineVisual?: TimelineVisual;
    locCategories?: LocCategory[];
    sourceUrl?: string;
    dataSource?: string;
}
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
export interface TrademarkOwnerInfo {
    name: string;
    registrationNumber: string;
    class: string;
    status: TrademarkStatus;
    address?: string;
    filingDate?: Date;
}
export interface TextHighlight {
    word: string;
    position: string;
    riskTag: string;
    actionSuggest: string;
    ownerInfo: TrademarkOwnerInfo;
}
export interface GraphicTrademarkMatch {
    markImage: string;
    registrationNumber: string;
    country: string;
    similarity: number;
}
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
    sourceUrl?: string;
    dataSource?: string;
}
export interface OwnerProfile {
    name: string;
    trademarkCount: number;
    litigationHistory: number;
    mainCategories: string[];
    address?: string;
}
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
    globalRights?: GlobalRight[];
}
export type ViolationType = 'prohibited_item' | 'restricted_item' | 'false_advertising' | 'certification_required' | 'age_restricted' | 'hazardous_material' | 'sensitive_word' | 'format' | 'regulation' | 'recall' | 'policy' | 'certification' | 'safety' | 'labeling';
export interface RiskFeature {
    name: string;
    relevance: string;
    evidence: string;
    suggestion: string;
    icon?: string;
}
export interface ComplianceMatrix {
    [platform: string]: {
        [region: string]: string[];
    };
}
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
export interface CertificationRequirement {
    name: string;
    type: string;
    required: boolean;
    platforms: PlatformType[];
    regions: string[];
}
export interface PolicyResult extends ModuleResult {
    moduleType: 'policy';
    riskFeatures: RiskFeature[];
    violations: PolicyViolation[];
    complianceMatrix: ComplianceMatrix;
    certificationRequirements: CertificationRequirement[];
}
export type LicenseType = 'royalty_free' | 'rights_managed' | 'editorial' | 'creative_commons' | 'unknown';
export type ImageSourceType = 'stock' | 'brand' | 'user' | 'unknown';
export interface ImageSource {
    platform: string;
    title: string;
    url: string;
    imageUrl: string;
    tag: string;
    isOfficial: boolean;
    domain?: string;
}
export interface CopyrightResult {
    imageId: string;
    imageUrl?: string;
    allImages?: string[];
    sourceType: ImageSourceType;
    sourceName?: string;
    sourceUrl?: string;
    confidence: number;
    riskLevel: RiskLevel;
    suggestion: string;
}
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
export type AllModuleResults = RadarResult | PatentResult | TrademarkResult | PolicyResult | CopyrightResult;
//# sourceMappingURL=results.d.ts.map