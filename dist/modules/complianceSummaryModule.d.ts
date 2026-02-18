/**
 * 合规总结模块 (Compliance Summary Module)
 * 汇总所有检测模块的结果，生成综合合规报告和改进建议
 *
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */
import { PatentDetectionResponse, InventionPatentDetectionResponse, GraphicTrademarkDetectionResponse, PolicyDetectionResponse, CopyrightDetectionResponse, RiskLevelTag } from '../models/responses';
export interface RiskItem {
    module: string;
    moduleName: string;
    riskLevel: RiskLevelTag;
    title: string;
    description: string;
    source?: string;
    sourceUrl?: string;
}
export interface ImprovementSuggestion {
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
    category: string;
    title: string;
    description: string;
    actionItems: string[];
}
export interface ModuleSummary {
    moduleName: string;
    status: 'completed' | 'processing' | 'failed' | 'partial';
    totalItems: number;
    highRiskCount: number;
    mediumRiskCount: number;
    lowRiskCount: number;
    keyFindings: string[];
}
export interface ComplianceSummaryResponse {
    module: 'compliance_summary';
    status: 'completed' | 'processing' | 'failed';
    data: {
        overall_assessment: {
            risk_level: RiskLevelTag;
            risk_score: number;
            summary_text: string;
            recommendation: string;
        };
        module_summaries: ModuleSummary[];
        top_risks: RiskItem[];
        improvement_suggestions: ImprovementSuggestion[];
        statistics: {
            total_issues: number;
            critical_issues: number;
            high_risk_issues: number;
            medium_risk_issues: number;
            low_risk_issues: number;
            modules_completed: number;
            modules_failed: number;
        };
    };
}
export declare class ComplianceSummaryModule {
    /**
     * 生成合规总结报告
     */
    generateSummary(designPatentResult?: PatentDetectionResponse, inventionPatentResult?: InventionPatentDetectionResponse, trademarkResult?: GraphicTrademarkDetectionResponse, policyResult?: PolicyDetectionResponse, copyrightResult?: CopyrightDetectionResponse): ComplianceSummaryResponse;
    /**
     * 处理外观专利模块结果
     */
    private processDesignPatent;
    /**
     * 处理发明专利模块结果
     */
    private processInventionPatent;
    /**
     * 处理商标模块结果
     */
    private processTrademark;
    /**
     * 处理政策模块结果
     */
    private processPolicy;
    /**
     * 处理版权模块结果
     */
    private processCopyright;
    /**
     * 提取外观专利风险项
     */
    private extractDesignPatentRisks;
    /**
     * 提取发明专利风险项
     */
    private extractInventionPatentRisks;
    /**
     * 提取商标风险项
     */
    private extractTrademarkRisks;
    /**
     * 提取政策风险项
     */
    private extractPolicyRisks;
    /**
     * 提取版权风险项
     */
    private extractCopyrightRisks;
    /**
     * 计算整体风险等级
     */
    private calculateOverallRisk;
    /**
     * 计算风险分数 (0-100)
     */
    private calculateRiskScore;
    /**
     * 生成总结文本
     */
    private generateSummaryText;
    /**
     * 生成建议
     */
    private generateRecommendation;
    /**
     * 生成改进建议
     */
    private generateImprovementSuggestions;
}
export declare const complianceSummaryModule: ComplianceSummaryModule;
//# sourceMappingURL=complianceSummaryModule.d.ts.map