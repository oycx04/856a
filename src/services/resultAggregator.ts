/**
 * 结果聚合器
 * 聚合各模块检测结果，实现筛选功能
 * 
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */

import {
  AggregatedResult,
  ResultFilters,
  RiskLevel,
  ResultSummary,
  BlockType,
  PatentStatus,
} from '../models/types';
import { RadarResult } from '../modules/radarModule';
import {
  PatentDetectionResponse,
  InventionPatentDetectionResponse,
  GraphicTrademarkDetectionResponse,
  TextTrademarkDetectionResponse,
  PolicyDetectionResponse,
  CopyrightDetectionResponse,
  RadarAggregationResponse,
} from '../models/responses';
import { complianceSummaryModule, ComplianceSummaryResponse } from '../modules/complianceSummaryModule';
import { v4 as uuidv4 } from 'uuid';

// 前端期望的 Block 类型
export interface FrontendBlock {
  id: string;
  type: BlockType;
  riskLevel: RiskLevel;
  title: string;
  content: PatentDetectionResponse | InventionPatentDetectionResponse | GraphicTrademarkDetectionResponse | TextTrademarkDetectionResponse | PolicyDetectionResponse | CopyrightDetectionResponse | RadarAggregationResponse;
}

export class ResultAggregator {
  /**
   * 聚合所有模块结果
   * 返回前端期望的数据结构，每个 block 包含完整的模块响应
   */
  aggregate(
    taskId: string,
    radarResult: RadarResult,
    patentResult: PatentDetectionResponse,
    trademarkResult: GraphicTrademarkDetectionResponse,
    policyResult: PolicyDetectionResponse,
    copyrightResult: CopyrightDetectionResponse,
    filters?: ResultFilters,
    inventionPatentResult?: InventionPatentDetectionResponse,
    textTrademarkResult?: TextTrademarkDetectionResponse
  ): AggregatedResult {
    // 生成前端期望的 blocks，每个 block 包含完整的模块响应
    const blocks: FrontendBlock[] = [];

    // 添加雷达模块 block（综合风险评估）
    const summary = this.generateSummary(radarResult, patentResult, trademarkResult, policyResult, copyrightResult);
    const radarBlock: FrontendBlock = {
      id: uuidv4(),
      type: 'radar' as BlockType,
      riskLevel: radarResult.overallRisk,
      title: '综合风险雷达',
      content: {
        module: 'radar_aggregation',
        status: 'completed',
        data: {
          overall_score: radarResult.overallScore,
          overall_risk: radarResult.overallRisk,
          tro_hit: radarResult.troHit,
          tro_law_firm: radarResult.troLawFirm,
          radar_chart: {
            dimensions: radarResult.radarData.dimensions,
            values: radarResult.radarData.values,
            max_value: radarResult.radarData.maxValue,
          },
          risk_factors: radarResult.riskFactors || [],
          summary: {
            total_risks: summary.totalRisks,
            high_risks: summary.highRisks,
            medium_risks: summary.mediumRisks,
            low_risks: summary.lowRisks,
            scan_stats: {
              patent_count: summary.scanStats.patentCount,
              trademark_risks: summary.scanStats.trademarkRisks,
              copyright_sources: summary.scanStats.copyrightSources,
              policy_issues: summary.scanStats.policyIssues,
            },
          },
        },
      } as RadarAggregationResponse,
    };
    blocks.push(radarBlock);

    // 添加外观专利模块 block
    const patentRiskLevel = this.calculatePatentRiskLevel(patentResult);
    const patentBlock: FrontendBlock = {
      id: uuidv4(),
      type: 'patent' as BlockType,
      riskLevel: patentRiskLevel,
      title: '外观专利检测',
      content: patentResult,
    };
    blocks.push(patentBlock);

    // 添加发明专利模块 block（如果有）
    if (inventionPatentResult) {
      const inventionPatentBlock: FrontendBlock = {
        id: uuidv4(),
        type: 'invention_patent' as BlockType,
        riskLevel: 'medium', // 发明专利默认中风险
        title: '发明专利检测',
        content: inventionPatentResult,
      };
      blocks.push(inventionPatentBlock);
    }

    // 添加图形商标模块 block
    const trademarkRiskLevel = this.calculateTrademarkRiskLevel(trademarkResult);
    const trademarkBlock: FrontendBlock = {
      id: uuidv4(),
      type: 'trademark' as BlockType,
      riskLevel: trademarkRiskLevel,
      title: '图形商标检测',
      content: trademarkResult,
    };
    blocks.push(trademarkBlock);

    // 添加文本商标模块 block（如果有）
    if (textTrademarkResult) {
      const textTrademarkRiskLevel = this.calculateTextTrademarkRiskLevel(textTrademarkResult);
      const textTrademarkBlock: FrontendBlock = {
        id: uuidv4(),
        type: 'text_trademark' as BlockType,
        riskLevel: textTrademarkRiskLevel,
        title: '文本商标检测',
        content: textTrademarkResult,
      };
      blocks.push(textTrademarkBlock);
    }

    // 添加政策合规模块 block
    const policyRiskLevel = this.calculatePolicyRiskLevel(policyResult);
    const policyBlock: FrontendBlock = {
      id: uuidv4(),
      type: 'policy' as BlockType,
      riskLevel: policyRiskLevel,
      title: '政策合规检测',
      content: policyResult,
    };
    blocks.push(policyBlock);

    // 添加版权检测模块 block
    const copyrightRiskLevel = this.calculateCopyrightRiskLevel(copyrightResult);
    const copyrightBlock: FrontendBlock = {
      id: uuidv4(),
      type: 'copyright' as BlockType,
      riskLevel: copyrightRiskLevel,
      title: '版权检测',
      content: copyrightResult,
    };
    blocks.push(copyrightBlock);

    return {
      taskId,
      overallRisk: radarResult.overallRisk,
      riskScore: radarResult.overallScore,
      radarData: radarResult.radarData,
      blocks: blocks as any, // 类型转换以兼容 AggregatedResult
      summary,
      processedAt: new Date(),
    };
  }

  /**
   * 计算专利模块风险等级
   */
  private calculatePatentRiskLevel(result: PatentDetectionResponse): RiskLevel {
    if (result.data.results.length === 0) return 'safe';
    const maxSimilarity = Math.max(
      ...result.data.results.map(r => r.detail_view.visual_comparison.similarity_score),
      0
    );
    if (maxSimilarity >= 70) return 'high';
    if (maxSimilarity >= 40) return 'medium';
    return 'low';
  }

  /**
   * 计算商标模块风险等级
   */
  private calculateTrademarkRiskLevel(result: GraphicTrademarkDetectionResponse): RiskLevel {
    if (result.data.results.length === 0) return 'safe';
    const flaggedCount = result.data.results.filter(r => r.card_view.risk_tag.is_flagged).length;
    if (flaggedCount > 0) return 'high';
    return 'medium';
  }

  /**
   * 计算文本商标模块风险等级
   */
  private calculateTextTrademarkRiskLevel(result: TextTrademarkDetectionResponse): RiskLevel {
    if (result.data.results.length === 0) return 'safe';
    const highRiskCount = result.data.results.filter(r => r.risk_level === 'HIGH' || r.risk_level === 'CRITICAL').length;
    const mediumRiskCount = result.data.results.filter(r => r.risk_level === 'MEDIUM').length;
    if (highRiskCount > 0) return 'high';
    if (mediumRiskCount > 0) return 'medium';
    return 'low';
  }

  /**
   * 计算政策模块风险等级
   */
  private calculatePolicyRiskLevel(result: PolicyDetectionResponse): RiskLevel {
    if (result.data.risk_features.length === 0) return 'safe';
    const criticalCount = result.data.risk_features.filter(f => f.relevance_level === 'CRITICAL').length;
    const highCount = result.data.risk_features.filter(f => f.relevance_level === 'HIGH').length;
    if (criticalCount > 0) return 'high';
    if (highCount > 0) return 'medium';
    return 'low';
  }

  /**
   * 计算版权模块风险等级
   */
  private calculateCopyrightRiskLevel(result: CopyrightDetectionResponse): RiskLevel {
    const level = result.data.analysis_report.risk_level;
    if (level === 'CRITICAL' || level === 'HIGH') return 'high';
    if (level === 'MEDIUM') return 'medium';
    return 'low';
  }

  /**
   * 生成合规总结报告
   */
  generateComplianceSummary(
    designPatentResult?: PatentDetectionResponse,
    inventionPatentResult?: InventionPatentDetectionResponse,
    trademarkResult?: GraphicTrademarkDetectionResponse,
    policyResult?: PolicyDetectionResponse,
    copyrightResult?: CopyrightDetectionResponse
  ): ComplianceSummaryResponse {
    return complianceSummaryModule.generateSummary(
      designPatentResult,
      inventionPatentResult,
      trademarkResult,
      policyResult,
      copyrightResult
    );
  }

  /**
   * 生成结果摘要
   */
  private generateSummary(
    radarResult: RadarResult,
    patentResult: PatentDetectionResponse,
    trademarkResult: GraphicTrademarkDetectionResponse,
    policyResult: PolicyDetectionResponse,
    copyrightResult: CopyrightDetectionResponse
  ): ResultSummary {
    // 计算各风险等级数量
    let highRisks = 0;
    let mediumRisks = 0;
    let lowRisks = 0;

    // 统计专利风险
    for (const r of patentResult.data.results) {
      const level = r.card_view.risk_tags[0]?.level;
      if (level === 'CRITICAL' || level === 'HIGH') highRisks++;
      else if (level === 'MEDIUM') mediumRisks++;
      else lowRisks++;
    }

    // 统计商标风险
    for (const r of trademarkResult.data.results) {
      if (r.card_view.risk_tag.is_flagged) highRisks++;
      else mediumRisks++;
    }

    // 统计政策风险
    for (const f of policyResult.data.risk_features) {
      if (f.relevance_level === 'CRITICAL' || f.relevance_level === 'HIGH') highRisks++;
      else if (f.relevance_level === 'MEDIUM') mediumRisks++;
      else lowRisks++;
    }

    // 统计版权风险
    const copyrightLevel = copyrightResult.data.analysis_report.risk_level;
    if (copyrightLevel === 'CRITICAL' || copyrightLevel === 'HIGH') highRisks++;
    else if (copyrightLevel === 'MEDIUM') mediumRisks++;
    else lowRisks++;

    return {
      totalRisks: highRisks + mediumRisks + lowRisks,
      highRisks,
      mediumRisks,
      lowRisks,
      troHit: radarResult.troHit,
      troLawFirm: radarResult.troLawFirm,
      scanStats: {
        patentCount: patentResult.data.results.length,
        trademarkRisks: trademarkResult.data.results.length,
        copyrightSources: copyrightResult.data.analysis_report.similar_count,
        policyIssues: policyResult.data.risk_features.length,
      },
    };
  }

  /**
   * 快速筛选 - 只返回高风险
   */
  filterHighRisk(result: AggregatedResult): AggregatedResult {
    return {
      ...result,
      blocks: result.blocks.filter(b => b.riskLevel === 'high'),
    };
  }

  /**
   * 快速筛选 - 按类型
   */
  filterByType(result: AggregatedResult, types: BlockType[]): AggregatedResult {
    return {
      ...result,
      blocks: result.blocks.filter(b => types.includes(b.type)),
    };
  }
}

export const resultAggregator = new ResultAggregator();
