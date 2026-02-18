/**
 * 综合雷达模块
 * 聚合各模块风险评分，实现加权风险计算，生成雷达图数据
 *
 * 相似度阈值：
 * - 100-70: 疑似侵权 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 *
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6
 */
import { RiskLevel, RadarChartData, ModuleResult, SeedResult } from '../models/types';
import { RadarAggregationResponse, RadarRiskFactor } from '../models/responses';
export interface RadarResult extends ModuleResult {
    moduleType: 'radar';
    radarData: RadarChartData;
    overallScore: number;
    overallRisk: RiskLevel;
    riskFactors: RadarRiskFactor[];
    troHit: boolean;
    troLawFirm?: string;
}
export declare class RadarModule {
    /**
     * 分析并生成雷达图数据
     */
    analyze(_seedResult: SeedResult, moduleResults: Map<string, ModuleResult>): Promise<RadarResult>;
    /**
     * 计算加权风险分数
     */
    private calculateWeightedScore;
    /**
     * 确定风险等级
     */
    private determineRiskLevel;
    /**
     * 检查是否命中 TRO
     */
    private checkTroHit;
    /**
     * 提取 TRO 律所信息
     */
    private extractTroLawFirm;
    private getPatentDescription;
    private getTrademarkDescription;
    private getPolicyDescription;
    private getCopyrightDescription;
    /**
     * 将 RadarResult 转换为符合 API 文档格式的 RadarAggregationResponse
     */
    toApiResponse(result: RadarResult, moduleResults: Map<string, ModuleResult>): RadarAggregationResponse;
}
export declare const radarModule: RadarModule;
//# sourceMappingURL=radarModule.d.ts.map