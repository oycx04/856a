/**
 * InventionPatentFormatter - 发明专利输出格式化器
 * 
 * 将提取的发明专利数据转换为 API 输出格式
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 2.3, 2.4, 2.5
 */

import {
  InventionPatentResult,
  InventionPatentCardView,
  InventionPatentDetailView,
} from '../extractors/inventionPatentExtractor';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 发明专利模块输出
 */
export interface InventionPatentModuleOutput {
  id: 'block-patent-invention';
  type: 'invention_patent';
  riskLevel: 'high' | 'medium' | 'low';
  title: '发明专利检测';
  content: {
    module: 'invention_patent_detection';
    status: 'completed' | 'processing' | 'error';
    data: InventionPatentModuleData;
  };
}

/**
 * 发明专利模块数据
 */
export interface InventionPatentModuleData {
  user_context: {
    product_name: string;
    technical_summary: string;
    extraction_tags: string[];
  };
  filters: {
    validity: Array<{ label: string; count: number; value: string; checked: boolean }>;
  };
  results: Array<{
    card_view: InventionPatentCardView;
    detail_view?: InventionPatentDetailView;
  }>;
}

/**
 * 有效性统计
 */
interface ValidityStats {
  [status: string]: number;
}

// ============================================================================
// Constants
// ============================================================================

const VALIDITY_LABELS: Record<string, string> = {
  'active': '有效',
  'expired': '已过期',
  'pending': '待审',
  'unknown': '未知',
};

// ============================================================================
// InventionPatentFormatter Class
// ============================================================================

export class InventionPatentFormatter {
  /**
   * 格式化发明专利结果为模块输出
   */
  format(
    results: InventionPatentResult[],
    userContext?: {
      product_name?: string;
      technical_summary?: string;
      extraction_tags?: string[];
    }
  ): InventionPatentModuleOutput {
    // 计算过滤器数据
    const filters = this.calculateFilters(results);
    
    // 计算整体风险等级
    const riskLevel = this.calculateOverallRiskLevel(results);

    // 格式化结果
    const formattedResults = results.map(result => ({
      card_view: result.card_view,
      detail_view: result.detail_view,
    }));

    return {
      id: 'block-patent-invention',
      type: 'invention_patent',
      riskLevel,
      title: '发明专利检测',
      content: {
        module: 'invention_patent_detection',
        status: 'completed',
        data: {
          user_context: {
            product_name: userContext?.product_name || '',
            technical_summary: userContext?.technical_summary || '',
            extraction_tags: userContext?.extraction_tags || [],
          },
          filters,
          results: formattedResults,
        },
      },
    };
  }

  /**
   * 生成 card_view 数据
   */
  generateCardView(result: InventionPatentResult): InventionPatentCardView {
    return result.card_view;
  }

  /**
   * 生成 detail_view 数据（含 tabs 结构）
   */
  generateDetailView(result: InventionPatentResult): InventionPatentDetailView {
    return result.detail_view;
  }

  /**
   * 生成 timeline 和 links
   */
  generateTimelineAndLinks(result: InventionPatentResult): {
    timeline: InventionPatentDetailView['timeline'];
    links: InventionPatentDetailView['links'];
  } {
    return {
      timeline: result.detail_view.timeline,
      links: result.detail_view.links,
    };
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 计算过滤器数据
   */
  private calculateFilters(results: InventionPatentResult[]): {
    validity: Array<{ label: string; count: number; value: string; checked: boolean }>;
  } {
    const validityStats: ValidityStats = {
      'active': 0,
      'expired': 0,
      'pending': 0,
      'unknown': 0,
    };

    for (const result of results) {
      const statusLabel = result.detail_view.header.status_badge.label;
      if (statusLabel === '有效' || statusLabel === '已授权') {
        validityStats['active']++;
      } else if (statusLabel === '已过期') {
        validityStats['expired']++;
      } else if (statusLabel === '待审') {
        validityStats['pending']++;
      } else {
        validityStats['unknown']++;
      }
    }

    const validity = Object.entries(validityStats)
      .filter(([, count]) => count > 0)
      .map(([value, count]) => ({
        label: VALIDITY_LABELS[value] || value,
        count,
        value,
        checked: value === 'active', // 默认选中有效专利
      }));

    return { validity };
  }

  /**
   * 计算整体风险等级
   */
  private calculateOverallRiskLevel(results: InventionPatentResult[]): 'high' | 'medium' | 'low' {
    if (results.length === 0) return 'low';

    let activeCount = 0;
    let highClaimsCount = 0;

    for (const result of results) {
      const statusLabel = result.detail_view.header.status_badge.label;
      if (statusLabel === '有效' || statusLabel === '已授权') {
        activeCount++;
      }
      
      // 检查权利要求数量
      if (result.detail_view.tabs.claims.length > 20) {
        highClaimsCount++;
      }
    }

    // 有多个有效专利或权利要求多的专利，风险较高
    if (activeCount >= 3 || highClaimsCount >= 2) return 'high';
    if (activeCount >= 1) return 'medium';
    return 'low';
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const inventionPatentFormatter = new InventionPatentFormatter();
