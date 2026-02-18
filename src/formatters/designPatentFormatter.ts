/**
 * DesignPatentFormatter - 外观专利输出格式化器
 * 
 * 将提取的外观专利数据转换为 API 输出格式
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 1.3, 1.5
 */

import {
  DesignPatentResult,
  DesignPatentCardView,
  DesignPatentDetailView,
  RiskTag,
} from '../extractors/designPatentExtractor';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 外观专利模块输出
 */
export interface DesignPatentModuleOutput {
  id: 'block-patent-design';
  type: 'patent';
  riskLevel: 'high' | 'medium' | 'low';
  title: '外观专利检测';
  content: {
    module: 'patent_detection';
    status: 'completed' | 'processing' | 'error';
    data: DesignPatentModuleData;
  };
}

/**
 * 外观专利模块数据
 */
export interface DesignPatentModuleData {
  dashboard: {
    stats: {
      valid_count: number;
      expired_count: number;
      total_count: number;
    };
    filters: {
      loc_categories: Array<{ code: string; name: string; count: number }>;
      jurisdictions: Array<{ code: string; name: string; count: number }>;
    };
  };
  results: Array<{
    card_view: DesignPatentCardView;
    detail_view?: DesignPatentDetailView;
  }>;
}

/**
 * 洛迦诺分类统计
 */
interface LocarnoStats {
  [code: string]: { name: string; count: number };
}

/**
 * 管辖区统计
 */
interface JurisdictionStats {
  [code: string]: { name: string; count: number };
}

// ============================================================================
// Constants
// ============================================================================

/**
 * 洛迦诺分类名称映射
 */
const LOCARNO_CLASS_NAMES: Record<string, string> = {
  '01': '食品和药品',
  '02': '服装和服饰用品',
  '03': '旅行用品、箱包、阳伞和个人用品',
  '04': '刷子类',
  '05': '纺织品、人造和天然片材',
  '06': '家具',
  '07': '家庭用品',
  '08': '工具和五金器具',
  '09': '用于商品运输或装卸的包装和容器',
  '10': '钟表和其他计量仪器、检查和信号仪器',
  '11': '装饰品',
  '12': '运输或提升工具',
  '13': '发电、配电或变电设备',
  '14': '录音、通讯或信息再现设备',
  '15': '机器',
  '16': '照相、电影和光学仪器',
  '17': '乐器',
  '18': '印刷和办公机械',
  '19': '文具和办公设备、美术材料和教学材料',
  '20': '销售和广告设备、标志',
  '21': '游戏、玩具、帐篷和体育用品',
  '22': '武器、烟火制品、狩猎、捕鱼和杀虫用品',
  '23': '流体分配设备、卫生、供暖、通风和空调设备、固体燃料',
  '24': '医疗和实验室设备',
  '25': '建筑构件和建筑元件',
  '26': '照明设备',
  '27': '烟草和吸烟者用品',
  '28': '药品和化妆品、梳妆用品和设备',
  '29': '防火、防事故和救援用的设备和器具',
  '30': '动物护理和处理用品',
  '31': '食品和饮料制备用机器和器具',
  '32': '图形符号和标志、表面图案、装饰',
};

/**
 * 国家名称映射
 */
const COUNTRY_NAMES: Record<string, string> = {
  'US': '美国', 'DE': '德国', 'EU': '欧盟', 'EM': '欧盟', 'CN': '中国',
  'JP': '日本', 'KR': '韩国', 'GB': '英国', 'FR': '法国', 'CA': '加拿大',
  'AU': '澳大利亚', 'IT': '意大利', 'ES': '西班牙', 'BR': '巴西', 'IN': '印度',
  'WO': '国际', 'EP': '欧洲专利',
};

// ============================================================================
// DesignPatentFormatter Class
// ============================================================================

export class DesignPatentFormatter {
  /**
   * 格式化外观专利结果为模块输出
   */
  format(
    results: DesignPatentResult[],
    userUploadCrop?: string
  ): DesignPatentModuleOutput {
    // 计算统计信息
    const stats = this.calculateStats(results);
    
    // 计算过滤器数据
    const filters = this.calculateFilters(results);
    
    // 计算整体风险等级
    const riskLevel = this.calculateOverallRiskLevel(results);

    // 格式化结果
    const formattedResults = results.map(result => ({
      card_view: result.card_view,
      detail_view: userUploadCrop
        ? this.enrichDetailView(result.detail_view, userUploadCrop)
        : result.detail_view,
    }));

    return {
      id: 'block-patent-design',
      type: 'patent',
      riskLevel,
      title: '外观专利检测',
      content: {
        module: 'patent_detection',
        status: 'completed',
        data: {
          dashboard: {
            stats,
            filters,
          },
          results: formattedResults,
        },
      },
    };
  }

  /**
   * 生成 card_view 数据
   */
  generateCardView(result: DesignPatentResult): DesignPatentCardView {
    return result.card_view;
  }

  /**
   * 生成 detail_view 数据
   */
  generateDetailView(
    result: DesignPatentResult,
    userUploadCrop?: string
  ): DesignPatentDetailView {
    const detailView = { ...result.detail_view };
    
    if (userUploadCrop) {
      detailView.visual_comparison = {
        ...detailView.visual_comparison,
        user_upload_crop: userUploadCrop,
      };
    }

    return detailView;
  }

  /**
   * 生成 dashboard 统计信息
   */
  generateDashboard(results: DesignPatentResult[]): DesignPatentModuleData['dashboard'] {
    return {
      stats: this.calculateStats(results),
      filters: this.calculateFilters(results),
    };
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 计算统计信息
   */
  private calculateStats(results: DesignPatentResult[]): {
    valid_count: number;
    expired_count: number;
    total_count: number;
  } {
    let validCount = 0;
    let expiredCount = 0;

    for (const result of results) {
      const statusLabel = result.detail_view.status_badge.label;
      if (statusLabel === '有效' || statusLabel === '已授权') {
        validCount++;
      } else if (statusLabel === '已过期') {
        expiredCount++;
      }
    }

    return {
      valid_count: validCount,
      expired_count: expiredCount,
      total_count: results.length,
    };
  }

  /**
   * 计算过滤器数据
   */
  private calculateFilters(results: DesignPatentResult[]): {
    loc_categories: Array<{ code: string; name: string; count: number }>;
    jurisdictions: Array<{ code: string; name: string; count: number }>;
  } {
    const locarnoStats: LocarnoStats = {};
    const jurisdictionStats: JurisdictionStats = {};

    for (const result of results) {
      // 统计洛迦诺分类
      const classCode = result.detail_view.classification_info.class_code;
      if (classCode) {
        const mainClass = classCode.split('-')[0];
        if (!locarnoStats[mainClass]) {
          locarnoStats[mainClass] = {
            name: LOCARNO_CLASS_NAMES[mainClass] || `分类 ${mainClass}`,
            count: 0,
          };
        }
        locarnoStats[mainClass].count++;
      }

      // 统计管辖区
      const countryCode = result.card_view.country_code;
      if (countryCode) {
        if (!jurisdictionStats[countryCode]) {
          jurisdictionStats[countryCode] = {
            name: COUNTRY_NAMES[countryCode] || countryCode,
            count: 0,
          };
        }
        jurisdictionStats[countryCode].count++;
      }
    }

    // 转换为数组并排序
    const locCategories = Object.entries(locarnoStats)
      .map(([code, data]) => ({ code, ...data }))
      .sort((a, b) => b.count - a.count);

    const jurisdictions = Object.entries(jurisdictionStats)
      .map(([code, data]) => ({ code, ...data }))
      .sort((a, b) => b.count - a.count);

    return {
      loc_categories: locCategories,
      jurisdictions,
    };
  }

  /**
   * 计算整体风险等级
   */
  private calculateOverallRiskLevel(results: DesignPatentResult[]): 'high' | 'medium' | 'low' {
    if (results.length === 0) {
      return 'low';
    }

    // 检查是否有高风险标签
    let hasHighRisk = false;
    let hasMediumRisk = false;

    for (const result of results) {
      for (const tag of result.card_view.risk_tags) {
        if (tag.level === 'CRITICAL' || tag.level === 'HIGH') {
          hasHighRisk = true;
        } else if (tag.level === 'MEDIUM') {
          hasMediumRisk = true;
        }
      }
    }

    if (hasHighRisk) {
      return 'high';
    }
    if (hasMediumRisk) {
      return 'medium';
    }
    return 'low';
  }

  /**
   * 丰富详情视图（添加用户上传图片）
   */
  private enrichDetailView(
    detailView: DesignPatentDetailView,
    userUploadCrop: string
  ): DesignPatentDetailView {
    return {
      ...detailView,
      visual_comparison: {
        ...detailView.visual_comparison,
        user_upload_crop: userUploadCrop,
      },
    };
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const designPatentFormatter = new DesignPatentFormatter();
