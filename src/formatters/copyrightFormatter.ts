/**
 * CopyrightFormatter - 版权检测输出格式化器
 * 
 * 将提取的版权检测数据转换为 API 输出格式
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 6.3, 6.4, 6.5
 */

import {
  CopyrightResult,
  CopyrightAnalysisReport,
  CopyrightTabs,
  TroMatchItem,
  GlobalScanItem,
} from '../extractors/copyrightExtractor';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 版权检测模块输出
 */
export interface CopyrightModuleOutput {
  id: 'block-copyright';
  type: 'copyright';
  riskLevel: 'high' | 'medium' | 'low';
  title: '版权检测';
  content: {
    module: 'copyright_detection';
    status: 'completed' | 'processing' | 'error';
    data: CopyrightModuleData;
  };
}

/**
 * 版权检测模块数据
 */
export interface CopyrightModuleData {
  analysis_report: CopyrightAnalysisReport;
  tabs: CopyrightTabs;
}

// ============================================================================
// CopyrightFormatter Class
// ============================================================================

export class CopyrightFormatter {
  /**
   * 格式化版权检测结果为模块输出
   */
  format(results: CopyrightResult[]): CopyrightModuleOutput {
    // 合并所有结果
    const mergedResult = this.mergeResults(results);
    
    // 计算整体风险等级
    const riskLevel = this.calculateOverallRiskLevel(mergedResult);

    return {
      id: 'block-copyright',
      type: 'copyright',
      riskLevel,
      title: '版权检测',
      content: {
        module: 'copyright_detection',
        status: 'completed',
        data: {
          analysis_report: mergedResult.analysis_report,
          tabs: mergedResult.tabs,
        },
      },
    };
  }

  /**
   * 生成 analysis_report 数据
   */
  generateAnalysisReport(results: CopyrightResult[]): CopyrightAnalysisReport {
    if (results.length === 0) {
      return {
        ip_name: '',
        risk_level: 'LOW',
        summary_text: '未发现版权风险',
        reference_links: [],
        similar_count: 0,
      };
    }

    // 合并所有参考链接
    const allLinks: Array<{ source: string; url: string }> = [];
    for (const result of results) {
      allLinks.push(...result.analysis_report.reference_links);
    }

    // 确定最高风险等级
    const riskLevels = results.map(r => r.analysis_report.risk_level);
    const highestRisk = this.getHighestRiskLevel(riskLevels);

    return {
      ip_name: results[0].analysis_report.ip_name,
      risk_level: highestRisk,
      summary_text: this.generateMergedSummary(results),
      reference_links: allLinks,
      similar_count: results.length,
    };
  }

  /**
   * 生成 tabs 数据（ai_tro_match、global_scan）
   */
  generateTabs(results: CopyrightResult[]): CopyrightTabs {
    const allTroItems: TroMatchItem[] = [];
    const allGlobalItems: GlobalScanItem[] = [];

    for (const result of results) {
      allTroItems.push(...result.tabs.ai_tro_match.similar_items);
      allGlobalItems.push(...result.tabs.global_scan.items);
    }

    const hasTroRisk = allTroItems.length > 0;

    return {
      active_tab: hasTroRisk ? 'ai_tro_match' : 'global_scan',
      ai_tro_match: {
        tab_label: 'AI TRO 匹配',
        risk_label: hasTroRisk ? `发现 ${allTroItems.length} 个风险` : '未发现风险',
        description: hasTroRisk ? '发现潜在版权风险来源' : '未发现明显版权风险',
        similar_items: allTroItems,
      },
      global_scan: {
        tab_label: '全网扫描',
        items: allGlobalItems,
      },
    };
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 合并多个结果
   */
  private mergeResults(results: CopyrightResult[]): CopyrightResult {
    if (results.length === 0) {
      return {
        analysis_report: {
          ip_name: '',
          risk_level: 'LOW',
          summary_text: '未发现版权风险',
          reference_links: [],
          similar_count: 0,
        },
        tabs: {
          active_tab: 'global_scan',
          ai_tro_match: {
            tab_label: 'AI TRO 匹配',
            risk_label: '未发现风险',
            description: '未发现明显版权风险',
            similar_items: [],
          },
          global_scan: {
            tab_label: '全网扫描',
            items: [],
          },
        },
      };
    }

    if (results.length === 1) {
      return results[0];
    }

    return {
      analysis_report: this.generateAnalysisReport(results),
      tabs: this.generateTabs(results),
    };
  }

  /**
   * 计算整体风险等级
   */
  private calculateOverallRiskLevel(result: CopyrightResult): 'high' | 'medium' | 'low' {
    const riskLevel = result.analysis_report.risk_level;
    
    if (riskLevel === 'CRITICAL' || riskLevel === 'HIGH') return 'high';
    if (riskLevel === 'MEDIUM') return 'medium';
    return 'low';
  }

  /**
   * 获取最高风险等级
   */
  private getHighestRiskLevel(
    levels: Array<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>
  ): 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' {
    const order = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;
    for (const level of order) {
      if (levels.includes(level)) return level;
    }
    return 'LOW';
  }

  /**
   * 生成合并摘要
   */
  private generateMergedSummary(results: CopyrightResult[]): string {
    const troCount = results.reduce(
      (sum, r) => sum + r.tabs.ai_tro_match.similar_items.length,
      0
    );
    const globalCount = results.reduce(
      (sum, r) => sum + r.tabs.global_scan.items.length,
      0
    );

    if (troCount > 0) {
      return `发现 ${troCount} 个潜在版权风险来源，${globalCount} 个相关产品。建议核实图片来源并获取授权。`;
    }

    return `扫描发现 ${globalCount} 个相关产品，暂未发现明显版权风险。`;
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const copyrightFormatter = new CopyrightFormatter();
