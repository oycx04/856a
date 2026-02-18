/**
 * 块状格式化器
 * 将聚合结果格式化为 OutputBlock 数组，按风险严重程度排序
 * 
 * Requirements: 11.6
 */

import { OutputBlock, SuggestedAction, RiskLevel } from '../models/types';
import {
  PatentDetectionResponse,
  PatentResult,
  GraphicTrademarkDetectionResponse,
  GraphicTrademarkResult,
  PolicyDetectionResponse,
  CopyrightDetectionResponse,
  calculateRiskLevel,
} from '../models/responses';
import { v4 as uuidv4 } from 'uuid';

export class BlockFormatter {
  /**
   * 格式化专利检测结果为块
   */
  formatPatentBlocks(response: PatentDetectionResponse): OutputBlock[] {
    const blocks: OutputBlock[] = [];

    for (const result of response.data.results) {
      const riskLevel = this.mapRiskLevel(result.card_view.risk_tags[0]?.level || 'LOW');
      
      blocks.push({
        id: uuidv4(),
        type: 'patent',
        riskLevel,
        title: `专利风险: ${result.card_view.title_cn || result.card_view.title_en}`,
        content: {
          patentNumber: result.card_view.patent_no,
          owner: result.detail_view.people.assignee[0] || 'Unknown',
          similarityScore: result.detail_view.visual_comparison.similarity_score,
          jurisdiction: result.detail_view.classification_info.jurisdiction,
          status: result.detail_view.status_badge.label,
        },
        metadata: {
          patentId: result.card_view.id,
          patentStatus: result.detail_view.status_badge.label,
          jurisdiction: result.detail_view.classification_info.jurisdiction,
          confidence: result.detail_view.visual_comparison.similarity_score,
        },
        actions: this.getPatentActions(riskLevel, result.detail_view.status_badge.label),
      });
    }

    return blocks;
  }

  /**
   * 格式化商标检测结果为块
   */
  formatTrademarkBlocks(response: GraphicTrademarkDetectionResponse): OutputBlock[] {
    const blocks: OutputBlock[] = [];

    for (const result of response.data.results) {
      const riskLevel = result.card_view.risk_tag.is_flagged ? 'high' : 'medium';
      
      blocks.push({
        id: uuidv4(),
        type: 'trademark',
        riskLevel,
        title: `商标风险: ${result.card_view.brand_name}`,
        content: {
          trademarkName: result.card_view.brand_name,
          owner: result.card_view.owner,
          regNo: result.card_view.reg_no,
          jurisdiction: result.card_view.jurisdiction,
          riskTag: result.card_view.risk_tag.label,
        },
        metadata: {
          trademarkId: result.card_view.id,
          registrationNumber: result.card_view.reg_no,
          confidence: result.card_view.risk_tag.is_flagged ? 80 : 50,
        },
        actions: this.getTrademarkActions(riskLevel),
      });
    }

    return blocks;
  }

  /**
   * 格式化政策检测结果为块
   */
  formatPolicyBlocks(response: PolicyDetectionResponse): OutputBlock[] {
    const blocks: OutputBlock[] = [];

    for (const feature of response.data.risk_features) {
      const riskLevel = this.mapRiskLevel(feature.relevance_level);
      
      blocks.push({
        id: uuidv4(),
        type: 'policy',
        riskLevel,
        title: `政策风险: ${feature.feature_name}`,
        content: {
          featureName: feature.feature_name,
          relevanceText: feature.relevance_text,
          reason: feature.reason,
          evidenceQuote: feature.evidence_quote,
          suggestion: feature.suggestion,
        },
        metadata: {
          category: feature.feature_name,
        },
        actions: this.getPolicyActions(riskLevel, feature.feature_name),
      });
    }

    return blocks;
  }

  /**
   * 格式化版权检测结果为块
   */
  formatCopyrightBlocks(response: CopyrightDetectionResponse): OutputBlock[] {
    const blocks: OutputBlock[] = [];
    const riskLevel = this.mapRiskLevel(response.data.analysis_report.risk_level);

    // 分析报告块
    blocks.push({
      id: uuidv4(),
      type: 'copyright',
      riskLevel,
      title: `版权风险: ${response.data.analysis_report.ip_name}`,
      content: {
        ipName: response.data.analysis_report.ip_name,
        summaryText: response.data.analysis_report.summary_text,
        similarCount: response.data.analysis_report.similar_count,
        referenceLinks: response.data.analysis_report.reference_links,
      },
      metadata: {
        riskLevel: response.data.analysis_report.risk_level,
        similarCount: response.data.analysis_report.similar_count,
      },
      actions: this.getCopyrightActions(riskLevel),
    });

    return blocks;
  }

  /**
   * 映射风险等级
   */
  private mapRiskLevel(level: string): RiskLevel {
    switch (level.toUpperCase()) {
      case 'CRITICAL': return 'high';
      case 'HIGH': return 'high';
      case 'MEDIUM': return 'medium';
      case 'LOW': return 'low';
      default: return 'safe';
    }
  }

  /**
   * 获取专利相关建议操作
   */
  private getPatentActions(riskLevel: RiskLevel, status: string): SuggestedAction[] {
    const actions: SuggestedAction[] = [];

    if (status.includes('过期') || status.includes('expired')) {
      actions.push({
        type: 'verify',
        description: '专利已过期，风险较低，但建议确认',
        priority: 'low',
      });
    } else if (riskLevel === 'high') {
      actions.push({
        type: 'remove',
        description: '建议下架或修改产品设计',
        priority: 'high',
      });
      actions.push({
        type: 'consult',
        description: '咨询专利律师评估侵权风险',
        priority: 'high',
      });
    } else if (riskLevel === 'medium') {
      actions.push({
        type: 'verify',
        description: '核实产品设计与专利的差异',
        priority: 'medium',
      });
    }

    return actions;
  }

  /**
   * 获取商标相关建议操作
   */
  private getTrademarkActions(riskLevel: RiskLevel): SuggestedAction[] {
    const actions: SuggestedAction[] = [];

    if (riskLevel === 'high') {
      actions.push({
        type: 'remove',
        description: '移除涉嫌侵权的品牌名称或标识',
        priority: 'high',
      });
      actions.push({
        type: 'modify',
        description: '修改产品标题和描述',
        priority: 'high',
      });
    } else if (riskLevel === 'medium') {
      actions.push({
        type: 'verify',
        description: '确认是否有品牌授权',
        priority: 'medium',
      });
    }

    return actions;
  }

  /**
   * 获取政策相关建议操作
   */
  private getPolicyActions(severity: RiskLevel, featureName: string): SuggestedAction[] {
    const actions: SuggestedAction[] = [];

    if (severity === 'high') {
      actions.push({
        type: 'modify',
        description: '立即修改违规内容',
        priority: 'high',
      });
    } else if (featureName.includes('认证') || featureName.includes('certification')) {
      actions.push({
        type: 'verify',
        description: '确认产品认证状态',
        priority: 'medium',
      });
    } else {
      actions.push({
        type: 'modify',
        description: '建议优化相关描述',
        priority: 'low',
      });
    }

    return actions;
  }

  /**
   * 获取版权相关建议操作
   */
  private getCopyrightActions(riskLevel: RiskLevel): SuggestedAction[] {
    const actions: SuggestedAction[] = [];

    if (riskLevel === 'high') {
      actions.push({
        type: 'remove',
        description: '移除可能侵权的图片，使用自拍实物图',
        priority: 'high',
      });
    } else if (riskLevel === 'medium') {
      actions.push({
        type: 'verify',
        description: '确认图片授权状态',
        priority: 'medium',
      });
    } else {
      actions.push({
        type: 'verify',
        description: '核实图片来源和版权',
        priority: 'low',
      });
    }

    return actions;
  }
}

export const blockFormatter = new BlockFormatter();
