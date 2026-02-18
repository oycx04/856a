/**
 * TextTrademarkFormatter - 文字商标输出格式化器
 * 
 * 将提取的文字商标数据转换为 API 输出格式
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 4.3, 4.4, 4.5
 */

import {
  TextTrademarkResult,
  TextTrademarkKeywordView,
  TextTrademarkDetailView,
} from '../extractors/textTrademarkExtractor';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 文字商标模块输出
 */
export interface TextTrademarkModuleOutput {
  id: 'block-trademark-text';
  type: 'trademark';
  riskLevel: 'high' | 'medium' | 'low';
  title: '文字商标检测';
  content: {
    module: 'text_trademark_detection';
    status: 'completed' | 'processing' | 'error';
    data: TextTrademarkModuleData;
  };
}

/**
 * 文字商标模块数据
 */
export interface TextTrademarkModuleData {
  user_context: {
    full_text: string;
    total_suggestions: number;
  };
  sidebar_stats: {
    high_risk: { count: number; label: string; keywords: string[] };
    medium_risk: { count: number; label: string; keywords: string[] };
    ignored: { count: number; label: string; keywords: string[] };
  };
  results: Array<{
    keyword: string;
    risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
    risk_label: string;
    tags: Array<{ text: string; style: string }>;
    ai_suggestion: string;
    text_indices: Array<{ start: number; end: number }>;
    detail_view?: TextTrademarkDetailView;
  }>;
}

// ============================================================================
// TextTrademarkFormatter Class
// ============================================================================

export class TextTrademarkFormatter {
  /**
   * 格式化文字商标结果为模块输出
   */
  format(
    results: TextTrademarkResult[],
    fullText?: string
  ): TextTrademarkModuleOutput {
    // 计算侧边栏统计
    const sidebarStats = this.calculateSidebarStats(results);
    
    // 计算整体风险等级
    const riskLevel = this.calculateOverallRiskLevel(results);

    // 格式化结果
    const formattedResults = results.map(result => ({
      keyword: result.keyword_view.keyword,
      risk_level: result.keyword_view.risk_level,
      risk_label: result.keyword_view.risk_label,
      tags: result.keyword_view.tags,
      ai_suggestion: result.keyword_view.ai_suggestion,
      text_indices: result.keyword_view.text_indices,
      detail_view: result.detail_view,
    }));

    return {
      id: 'block-trademark-text',
      type: 'trademark',
      riskLevel,
      title: '文字商标检测',
      content: {
        module: 'text_trademark_detection',
        status: 'completed',
        data: {
          user_context: {
            full_text: fullText || '',
            total_suggestions: results.length,
          },
          sidebar_stats: sidebarStats,
          results: formattedResults,
        },
      },
    };
  }

  /**
   * 生成 keyword_view 数据（含 tags、ai_suggestion、text_indices）
   */
  generateKeywordView(result: TextTrademarkResult): TextTrademarkKeywordView {
    return result.keyword_view;
  }

  /**
   * 生成 detail_view 数据（含 jurisdictions）
   */
  generateDetailView(result: TextTrademarkResult): TextTrademarkDetailView {
    return result.detail_view;
  }

  /**
   * 生成 sidebar_stats 统计
   */
  generateSidebarStats(results: TextTrademarkResult[]): TextTrademarkModuleData['sidebar_stats'] {
    return this.calculateSidebarStats(results);
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 计算侧边栏统计
   */
  private calculateSidebarStats(results: TextTrademarkResult[]): {
    high_risk: { count: number; label: string; keywords: string[] };
    medium_risk: { count: number; label: string; keywords: string[] };
    ignored: { count: number; label: string; keywords: string[] };
  } {
    const highRiskKeywords: string[] = [];
    const mediumRiskKeywords: string[] = [];
    const lowRiskKeywords: string[] = [];

    for (const result of results) {
      const keyword = result.keyword_view.keyword;
      switch (result.keyword_view.risk_level) {
        case 'HIGH':
          highRiskKeywords.push(keyword);
          break;
        case 'MEDIUM':
          mediumRiskKeywords.push(keyword);
          break;
        case 'LOW':
          lowRiskKeywords.push(keyword);
          break;
      }
    }

    return {
      high_risk: {
        count: highRiskKeywords.length,
        label: '高风险',
        keywords: highRiskKeywords,
      },
      medium_risk: {
        count: mediumRiskKeywords.length,
        label: '中风险',
        keywords: mediumRiskKeywords,
      },
      ignored: {
        count: lowRiskKeywords.length,
        label: '已忽略',
        keywords: lowRiskKeywords,
      },
    };
  }

  /**
   * 计算整体风险等级
   */
  private calculateOverallRiskLevel(results: TextTrademarkResult[]): 'high' | 'medium' | 'low' {
    if (results.length === 0) return 'low';

    const highRiskCount = results.filter(r => r.keyword_view.risk_level === 'HIGH').length;
    const mediumRiskCount = results.filter(r => r.keyword_view.risk_level === 'MEDIUM').length;

    if (highRiskCount > 0) return 'high';
    if (mediumRiskCount > 0) return 'medium';
    return 'low';
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const textTrademarkFormatter = new TextTrademarkFormatter();
