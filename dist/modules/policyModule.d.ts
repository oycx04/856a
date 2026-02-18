/**
 * 政策检测模块 (Policy Detection)
 * 使用 Firecrawl 爬取真实平台政策和各国法规
 * 数据源：Amazon Seller Central, eBay, CPSC, FCC, FDA 等 10+ 个源
 *
 * 相似度阈值：
 * - 100-70: 疑似违规 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 *
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6
 */
import { SeedResult, PlatformType } from '../models/types';
import { PolicyDetectionResponse } from '../models/responses';
export declare class PolicyModule {
    private apiClient;
    /**
     * 分析产品的政策合规性 - 输出标准 JSON 格式
     */
    analyze(seedResult: SeedResult, platform?: PlatformType): Promise<PolicyDetectionResponse>;
    /**
     * 提取产品信息
     */
    private extractProductInfo;
    /**
     * 搜索平台政策
     */
    private searchPlatformPolicies;
    /**
     * 补充政策搜索
     */
    private supplementPolicySearch;
    /**
     * 搜索法规认证要求
     */
    private searchRegulations;
    /**
     * AI 分析风险特征
     */
    private analyzeRiskFeatures;
    /**
     * 敏感词扫描
     */
    private scanSensitiveWords;
    /**
     * AI 分析产品特征
     */
    private aiAnalyzeFeatures;
    /**
     * 生成合规概览矩阵
     * 根据产品类别和风险特征，智能判断各平台各国家的合规状态
     */
    private generateComplianceOverview;
    /**
     * 生成违规详情
     * 根据风险特征为每个平台的每个国家生成具体的违规政策描述
     */
    private generateViolationDetails;
    /**
     * 根据产品类别获取相关政策标签
     */
    private getCategoryPolicyTags;
    /**
     * 生成具体的政策描述
     */
    private generatePolicyDescription;
    /**
     * 获取政策标签
     */
    private getPolicyTag;
    /**
     * 获取可搜索文本
     */
    private getSearchableText;
    /**
     * 获取分类名称
     */
    private getCategoryName;
    /**
     * 获取建议
     */
    private getSuggestion;
    /**
     * 映射风险等级
     */
    private mapRiskLevel;
    /**
     * 计算整体风险 - 使用统一的风险计算函数
     */
    private calculateOverallRisk;
    /**
     * 空响应
     */
    private emptyResponse;
}
export declare const policyModule: PolicyModule;
//# sourceMappingURL=policyModule.d.ts.map