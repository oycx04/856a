/**
 * GraphicTrademarkFormatter - 图形商标输出格式化器
 * 
 * 将提取的图形商标数据转换为 API 输出格式
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 3.3, 3.4
 */

import {
  GraphicTrademarkResult,
  GraphicTrademarkCardView,
  GraphicTrademarkDetailView,
} from '../extractors/graphicTrademarkExtractor';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 图形商标模块输出
 */
export interface GraphicTrademarkModuleOutput {
  id: 'block-trademark-graphic';
  type: 'trademark';
  riskLevel: 'high' | 'medium' | 'low';
  title: '图形商标检测';
  content: {
    module: 'graphic_trademark_detection';
    status: 'completed' | 'processing' | 'error';
    data: GraphicTrademarkModuleData;
  };
}

/**
 * 图形商标模块数据
 */
export interface GraphicTrademarkModuleData {
  user_context: {
    original_image: string;
    crop_image: string;
    detected_text: string;
    detected_class?: string;
    search_query_used?: string;
  };
  filters: {
    status: Array<{ label: string; count: number; value: string; checked: boolean }>;
    nice_class: Array<{ label: string; count: number; value: string }>;
    jurisdiction: Array<{ label: string; count: number; value: string }>;
  };
  results: Array<{
    card_view: GraphicTrademarkCardView;
    detail_view?: GraphicTrademarkDetailView;
  }>;
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_LABELS: Record<string, string> = {
  '已注册': '已注册',
  '待审': '待审',
  '已失效': '已失效',
  '异议中': '异议中',
  '未知': '未知',
};

const NICE_CLASS_NAMES: Record<string, string> = {
  '01': '化学原料', '02': '颜料油漆', '03': '日化用品', '04': '燃料油脂',
  '05': '医药', '06': '金属材料', '07': '机械设备', '08': '手工器械',
  '09': '科学仪器', '10': '医疗器械', '11': '灯具空调', '12': '运输工具',
  '14': '珠宝钟表', '18': '皮革皮具', '25': '服装鞋帽', '28': '健身器材',
  '35': '广告销售', '41': '教育娱乐', '42': '科技服务', '43': '餐饮住宿',
};

// ============================================================================
// GraphicTrademarkFormatter Class
// ============================================================================

export class GraphicTrademarkFormatter {
  /**
   * 格式化图形商标结果为模块输出
   */
  format(
    results: GraphicTrademarkResult[],
    userContext?: {
      original_image?: string;
      crop_image?: string;
      detected_text?: string;
      detected_class?: string;
      search_query_used?: string;
    }
  ): GraphicTrademarkModuleOutput {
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
      id: 'block-trademark-graphic',
      type: 'trademark',
      riskLevel,
      title: '图形商标检测',
      content: {
        module: 'graphic_trademark_detection',
        status: 'completed',
        data: {
          user_context: {
            original_image: userContext?.original_image || '',
            crop_image: userContext?.crop_image || '',
            detected_text: userContext?.detected_text || '',
            detected_class: userContext?.detected_class,
            search_query_used: userContext?.search_query_used,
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
  generateCardView(result: GraphicTrademarkResult): GraphicTrademarkCardView {
    return result.card_view;
  }

  /**
   * 生成 detail_view 数据（含 intelligent_summary、fields、timeline）
   */
  generateDetailView(result: GraphicTrademarkResult): GraphicTrademarkDetailView {
    return result.detail_view;
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 计算过滤器数据
   */
  private calculateFilters(results: GraphicTrademarkResult[]): {
    status: Array<{ label: string; count: number; value: string; checked: boolean }>;
    nice_class: Array<{ label: string; count: number; value: string }>;
    jurisdiction: Array<{ label: string; count: number; value: string }>;
  } {
    const statusStats: Record<string, number> = {};
    const niceClassStats: Record<string, number> = {};
    const jurisdictionStats: Record<string, number> = {};

    for (const result of results) {
      // 统计状态
      const statusField = result.detail_view.fields.find(f => f.label === '状态');
      const status = statusField?.value || '未知';
      statusStats[status] = (statusStats[status] || 0) + 1;

      // 统计尼斯分类
      const niceField = result.detail_view.fields.find(f => f.label === '尼斯分类');
      if (niceField?.value) {
        const classes = niceField.value.split(/[,\s]+/);
        for (const cls of classes) {
          if (/^\d+$/.test(cls)) {
            niceClassStats[cls] = (niceClassStats[cls] || 0) + 1;
          }
        }
      }

      // 统计管辖区
      const jurisdiction = result.card_view.jurisdiction.code;
      jurisdictionStats[jurisdiction] = (jurisdictionStats[jurisdiction] || 0) + 1;
    }

    // 转换为数组
    const status = Object.entries(statusStats)
      .map(([value, count]) => ({
        label: STATUS_LABELS[value] || value,
        count,
        value,
        checked: value === '已注册',
      }))
      .sort((a, b) => b.count - a.count);

    const nice_class = Object.entries(niceClassStats)
      .map(([value, count]) => ({
        label: NICE_CLASS_NAMES[value.padStart(2, '0')] || `第${value}类`,
        count,
        value,
      }))
      .sort((a, b) => b.count - a.count);

    const jurisdiction = Object.entries(jurisdictionStats)
      .map(([value, count]) => ({
        label: value,
        count,
        value,
      }))
      .sort((a, b) => b.count - a.count);

    return { status, nice_class, jurisdiction };
  }

  /**
   * 计算整体风险等级
   */
  private calculateOverallRiskLevel(results: GraphicTrademarkResult[]): 'high' | 'medium' | 'low' {
    if (results.length === 0) return 'low';

    let registeredCount = 0;

    for (const result of results) {
      if (result.card_view.risk_tag.is_flagged) {
        registeredCount++;
      }
    }

    if (registeredCount >= 3) return 'high';
    if (registeredCount >= 1) return 'medium';
    return 'low';
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const graphicTrademarkFormatter = new GraphicTrademarkFormatter();
