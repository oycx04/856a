/**
 * 综合雷达输出格式化器
 * 生成 radar_chart、risk_factors、summary 数据
 * 
 * Requirements: 7.3, 7.4, 7.5
 */

import { RiskLevel } from '../models/types';

// 雷达图数据
export interface RadarChart {
  dimensions: string[];
  values: number[];
  max_value: number;
}

// 风险因素
export interface RiskFactor {
  name: string;
  score: number;
  weight: number;
  level: RiskLevel;
  description: string;
}

// 扫描统计
export interface ScanStats {
  patent_count: number;
  trademark_risks: number;
  copyright_sources: number;
  policy_issues: number;
}

// 汇总数据
export interface RadarSummary {
  total_risks: number;
  high_risks: number;
  medium_risks: number;
  low_risks: number;
  scan_stats: ScanStats;
}

// 雷达模块输出
export interface RadarModuleOutput {
  id: string;
  type: 'radar';
  riskLevel: RiskLevel;
  title: string;
  content: {
    module: 'radar_aggregation';
    status: 'completed' | 'processing' | 'error';
    data: {
      overall_score: number;
      overall_risk: RiskLevel;
      tro_hit: boolean;
      tro_law_firm?: string;
      radar_chart: RadarChart;
      risk_factors: RiskFactor[];
      summary: RadarSummary;
    };
  };
}

// 模块结果输入
export interface ModuleResultInput {
  moduleType: string;
  riskLevel: RiskLevel;
  riskScore: number;
  troHit?: boolean;
  troLawFirm?: string;
  resultCount?: number;
}

// 权重配置
const MODULE_WEIGHTS: Record<string, number> = {
  tro: 0.35,
  patent: 0.25,
  trademark: 0.20,
  policy: 0.10,
  copyright: 0.10,
};

// 风险等级阈值
const RISK_THRESHOLDS = {
  high: 70,
  medium: 40,
  low: 20,
};

export class RadarFormatter {
  /**
   * 格式化雷达模块输出
   */
  format(
    moduleResults: ModuleResultInput[],
    options?: { id?: string }
  ): RadarModuleOutput {
    const scores = this.collectScores(moduleResults);
    const riskFactors = this.buildRiskFactors(moduleResults, scores);
    const troInfo = this.extractTroInfo(moduleResults);
    
    const overallScore = this.calculateWeightedScore(scores);
    const overallRisk = troInfo.troHit ? 'high' : this.determineRiskLevel(overallScore);
    
    const radarChart = this.buildRadarChart(scores);
    const summary = this.buildSummary(moduleResults, riskFactors);

    return {
      id: options?.id || 'block-radar',
      type: 'radar',
      riskLevel: overallRisk,
      title: '综合雷达评估',
      content: {
        module: 'radar_aggregation',
        status: 'completed',
        data: {
          overall_score: overallScore,
          overall_risk: overallRisk,
          tro_hit: troInfo.troHit,
          tro_law_firm: troInfo.troLawFirm,
          radar_chart: radarChart,
          risk_factors: riskFactors,
          summary,
        },
      },
    };
  }

  /**
   * 收集各模块分数
   */
  private collectScores(moduleResults: ModuleResultInput[]): Record<string, number> {
    const scores: Record<string, number> = {
      tro: 0,
      patent: 0,
      trademark: 0,
      policy: 0,
      copyright: 0,
    };

    for (const result of moduleResults) {
      const type = this.normalizeModuleType(result.moduleType);
      if (type in scores) {
        scores[type] = result.riskScore;
      }
      
      // TRO 命中时设置 TRO 分数为 100
      if (result.troHit) {
        scores.tro = 100;
      }
    }

    return scores;
  }

  /**
   * 构建风险因素列表
   */
  private buildRiskFactors(
    moduleResults: ModuleResultInput[],
    scores: Record<string, number>
  ): RiskFactor[] {
    const factors: RiskFactor[] = [];

    // 如果命中 TRO，添加 TRO 风险因素
    if (scores.tro > 0) {
      const troResult = moduleResults.find(r => r.troHit);
      factors.push({
        name: 'TRO 风险',
        score: 100,
        weight: MODULE_WEIGHTS.tro,
        level: 'high',
        description: troResult?.troLawFirm 
          ? `命中 TRO 名单，涉及律所: ${troResult.troLawFirm}`
          : '命中 TRO 名单，存在临时禁令风险',
      });
    }

    // 添加各模块风险因素
    for (const result of moduleResults) {
      const type = this.normalizeModuleType(result.moduleType);
      const factor = this.createRiskFactor(type, result.riskScore, result.riskLevel);
      if (factor) {
        factors.push(factor);
      }
    }

    // 按分数降序排序
    return factors.sort((a, b) => b.score - a.score);
  }

  /**
   * 创建单个风险因素
   */
  private createRiskFactor(
    type: string,
    score: number,
    level: RiskLevel
  ): RiskFactor | null {
    const config: Record<string, { name: string; getDesc: (s: number) => string }> = {
      patent: {
        name: '专利风险',
        getDesc: (s) => {
          if (s >= 70) return '发现高度相似的外观专利，疑似侵权';
          if (s >= 40) return '存在潜在专利风险，建议进一步核实';
          return '未发现明显专利风险';
        },
      },
      trademark: {
        name: '商标风险',
        getDesc: (s) => {
          if (s >= 70) return '发现商标侵权风险，可能涉及知名品牌';
          if (s >= 40) return '存在商标相似性，建议核实授权状态';
          return '未发现商标风险';
        },
      },
      policy: {
        name: '政策风险',
        getDesc: (s) => {
          if (s >= 70) return '违反平台政策，可能导致下架或封店';
          if (s >= 40) return '存在政策合规问题，建议修改';
          return '符合平台政策要求';
        },
      },
      copyright: {
        name: '版权风险',
        getDesc: (s) => {
          if (s >= 70) return '发现盗图风险，图片可能来自品牌官网';
          if (s >= 40) return '图片来源存疑，建议核实版权';
          return '未发现版权问题';
        },
      },
    };

    const cfg = config[type];
    if (!cfg) return null;

    return {
      name: cfg.name,
      score,
      weight: MODULE_WEIGHTS[type] || 0,
      level,
      description: cfg.getDesc(score),
    };
  }

  /**
   * 构建雷达图数据
   */
  private buildRadarChart(scores: Record<string, number>): RadarChart {
    return {
      dimensions: ['TRO', '专利', '商标', '政策', '版权'],
      values: [
        scores.tro,
        scores.patent,
        scores.trademark,
        scores.policy,
        scores.copyright,
      ],
      max_value: 100,
    };
  }

  /**
   * 构建汇总数据
   */
  private buildSummary(
    moduleResults: ModuleResultInput[],
    riskFactors: RiskFactor[]
  ): RadarSummary {
    const scanStats: ScanStats = {
      patent_count: 0,
      trademark_risks: 0,
      copyright_sources: 0,
      policy_issues: 0,
    };

    let highRisks = 0;
    let mediumRisks = 0;
    let lowRisks = 0;

    for (const result of moduleResults) {
      const type = this.normalizeModuleType(result.moduleType);
      const count = result.resultCount || 0;

      switch (type) {
        case 'patent':
          scanStats.patent_count = count;
          break;
        case 'trademark':
          scanStats.trademark_risks = count;
          break;
        case 'copyright':
          scanStats.copyright_sources = count;
          break;
        case 'policy':
          scanStats.policy_issues = count;
          break;
      }

      // 统计风险等级
      if (result.riskLevel === 'high') highRisks++;
      else if (result.riskLevel === 'medium') mediumRisks++;
      else if (result.riskLevel === 'low') lowRisks++;
    }

    const totalRisks = 
      scanStats.patent_count + 
      scanStats.trademark_risks + 
      scanStats.copyright_sources + 
      scanStats.policy_issues;

    return {
      total_risks: totalRisks,
      high_risks: highRisks,
      medium_risks: mediumRisks,
      low_risks: lowRisks,
      scan_stats: scanStats,
    };
  }

  /**
   * 提取 TRO 信息
   */
  private extractTroInfo(moduleResults: ModuleResultInput[]): {
    troHit: boolean;
    troLawFirm?: string;
  } {
    for (const result of moduleResults) {
      if (result.troHit) {
        return {
          troHit: true,
          troLawFirm: result.troLawFirm,
        };
      }
    }
    return { troHit: false };
  }

  /**
   * 计算加权风险分数
   */
  private calculateWeightedScore(scores: Record<string, number>): number {
    let totalWeight = 0;
    let weightedSum = 0;

    for (const [module, score] of Object.entries(scores)) {
      const weight = MODULE_WEIGHTS[module] || 0;
      weightedSum += score * weight;
      totalWeight += weight;
    }

    return totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;
  }

  /**
   * 确定风险等级
   */
  private determineRiskLevel(score: number): RiskLevel {
    if (score >= RISK_THRESHOLDS.high) return 'high';
    if (score >= RISK_THRESHOLDS.medium) return 'medium';
    if (score >= RISK_THRESHOLDS.low) return 'low';
    return 'safe';
  }

  /**
   * 标准化模块类型
   */
  private normalizeModuleType(type: string): string {
    const mapping: Record<string, string> = {
      design_patent: 'patent',
      invention_patent: 'patent',
      graphic_trademark: 'trademark',
      text_trademark: 'trademark',
    };
    return mapping[type] || type;
  }
}

export const radarFormatter = new RadarFormatter();
