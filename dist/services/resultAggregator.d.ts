/**
 * 结果聚合器
 * 聚合各模块检测结果，实现筛选功能
 *
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */
import { AggregatedResult, ResultFilters, RiskLevel, BlockType } from '../models/types';
import { RadarResult } from '../modules/radarModule';
import { PatentDetectionResponse, InventionPatentDetectionResponse, GraphicTrademarkDetectionResponse, TextTrademarkDetectionResponse, PolicyDetectionResponse, CopyrightDetectionResponse, RadarAggregationResponse } from '../models/responses';
import { ComplianceSummaryResponse } from '../modules/complianceSummaryModule';
export interface FrontendBlock {
    id: string;
    type: BlockType;
    riskLevel: RiskLevel;
    title: string;
    content: PatentDetectionResponse | InventionPatentDetectionResponse | GraphicTrademarkDetectionResponse | TextTrademarkDetectionResponse | PolicyDetectionResponse | CopyrightDetectionResponse | RadarAggregationResponse;
}
export declare class ResultAggregator {
    /**
     * 聚合所有模块结果
     * 返回前端期望的数据结构，每个 block 包含完整的模块响应
     */
    aggregate(taskId: string, radarResult: RadarResult, patentResult: PatentDetectionResponse, trademarkResult: GraphicTrademarkDetectionResponse, policyResult: PolicyDetectionResponse, copyrightResult: CopyrightDetectionResponse, filters?: ResultFilters, inventionPatentResult?: InventionPatentDetectionResponse, textTrademarkResult?: TextTrademarkDetectionResponse): AggregatedResult;
    /**
     * 计算专利模块风险等级
     */
    private calculatePatentRiskLevel;
    /**
     * 计算商标模块风险等级
     */
    private calculateTrademarkRiskLevel;
    /**
     * 计算文本商标模块风险等级
     */
    private calculateTextTrademarkRiskLevel;
    /**
     * 计算政策模块风险等级
     */
    private calculatePolicyRiskLevel;
    /**
     * 计算版权模块风险等级
     */
    private calculateCopyrightRiskLevel;
    /**
     * 生成合规总结报告
     */
    generateComplianceSummary(designPatentResult?: PatentDetectionResponse, inventionPatentResult?: InventionPatentDetectionResponse, trademarkResult?: GraphicTrademarkDetectionResponse, policyResult?: PolicyDetectionResponse, copyrightResult?: CopyrightDetectionResponse): ComplianceSummaryResponse;
    /**
     * 生成结果摘要
     */
    private generateSummary;
    /**
     * 快速筛选 - 只返回高风险
     */
    filterHighRisk(result: AggregatedResult): AggregatedResult;
    /**
     * 快速筛选 - 按类型
     */
    filterByType(result: AggregatedResult, types: BlockType[]): AggregatedResult;
}
export declare const resultAggregator: ResultAggregator;
//# sourceMappingURL=resultAggregator.d.ts.map