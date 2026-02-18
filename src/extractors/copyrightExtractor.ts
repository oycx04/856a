/**
 * CopyrightExtractor - 版权检测数据提取器
 * 
 * 从详情页内容中提取版权检测的结构化数据
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 6.2
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 版权分析报告
 */
export interface CopyrightAnalysisReport {
  ip_name: string;
  risk_level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  summary_text: string;
  reference_links: Array<{ source: string; url: string }>;
  similar_count: number;
}

/**
 * TRO 匹配项
 */
export interface TroMatchItem {
  id: string;
  image_url: string;
  image_unavailable_reason?: string;
  copyright_owner: string;
  source_url: string;
  tag: string;
}

/**
 * 全网扫描项
 */
export interface GlobalScanItem {
  platform: string;
  title: string;
  product_url: string;
  image_url: string;
  image_unavailable_reason?: string;
  all_images?: string[];
  risk_tags: Array<{ label: string; color: string; icon: string }>;
}

/**
 * 版权检测标签页
 */
export interface CopyrightTabs {
  active_tab: 'global_scan' | 'ai_tro_match';
  ai_tro_match: {
    tab_label: string;
    risk_label: string;
    description: string;
    similar_items: TroMatchItem[];
  };
  global_scan: {
    tab_label: string;
    items: GlobalScanItem[];
  };
}

/**
 * 版权提取结果
 */
export interface CopyrightResult {
  analysis_report: CopyrightAnalysisReport;
  tabs: CopyrightTabs;
  raw_data?: Record<string, unknown>;
}

// ============================================================================
// Constants
// ============================================================================

const PLATFORM_PATTERNS: Record<string, { pattern: RegExp; name: string }> = {
  amazon: { pattern: /amazon\.com/i, name: 'Amazon' },
  ebay: { pattern: /ebay\.com/i, name: 'eBay' },
  walmart: { pattern: /walmart\.com/i, name: 'Walmart' },
  aliexpress: { pattern: /aliexpress\.com/i, name: 'AliExpress' },
  temu: { pattern: /temu\.com/i, name: 'Temu' },
  etsy: { pattern: /etsy\.com/i, name: 'Etsy' },
  shutterstock: { pattern: /shutterstock\.com/i, name: 'Shutterstock' },
  gettyimages: { pattern: /gettyimages\.com/i, name: 'Getty Images' },
  istockphoto: { pattern: /istockphoto\.com/i, name: 'iStock' },
  adobestock: { pattern: /stock\.adobe\.com/i, name: 'Adobe Stock' },
};

// ============================================================================
// CopyrightExtractor Class
// ============================================================================

export class CopyrightExtractor {
  /**
   * 从详情页内容提取版权检测数据
   */
  async extract(content: DetailPageContent): Promise<CopyrightResult | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[CopyrightExtractor] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;
      const source = content.source;

      // 检测平台
      const platform = this.detectPlatform(url);

      // 提取产品信息
      const productInfo = this.extractProductInfo(markdown, url);

      // 提取图片 URL
      const images = this.extractImages(content.images, markdown, platform);

      // 检测是否是图库来源
      const isStockImage = this.isStockImageSource(url);

      // 提取版权所有人
      const copyrightOwner = this.extractCopyrightOwner(markdown, platform);

      // 生成风险标签
      const riskTags = this.generateRiskTags(platform, isStockImage);

      // 确定风险等级
      const riskLevel = this.determineRiskLevel(isStockImage, platform);

      // 构建全网扫描项
      const globalScanItem: GlobalScanItem = {
        platform,
        title: productInfo.title,
        product_url: url,
        image_url: images[0] || '',
        image_unavailable_reason: images[0] ? undefined : '无法获取图片',
        all_images: images,
        risk_tags: riskTags,
      };

      // 构建 TRO 匹配项（如果是图库来源）
      const troMatchItems: TroMatchItem[] = [];
      if (isStockImage) {
        troMatchItems.push({
          id: `tro-${Date.now()}`,
          image_url: images[0] || '',
          copyright_owner: copyrightOwner,
          source_url: url,
          tag: '图库来源',
        });
      }

      // 构建分析报告
      const analysisReport: CopyrightAnalysisReport = {
        ip_name: productInfo.title,
        risk_level: riskLevel,
        summary_text: this.generateSummary(platform, isStockImage, riskLevel),
        reference_links: [{ source: platform, url }],
        similar_count: 1,
      };

      // 构建标签页
      const tabs: CopyrightTabs = {
        active_tab: isStockImage ? 'ai_tro_match' : 'global_scan',
        ai_tro_match: {
          tab_label: 'AI TRO 匹配',
          risk_label: troMatchItems.length > 0 ? '发现风险' : '未发现风险',
          description: troMatchItems.length > 0 ? '发现潜在版权风险来源' : '未发现明显版权风险',
          similar_items: troMatchItems,
        },
        global_scan: {
          tab_label: '全网扫描',
          items: [globalScanItem],
        },
      };

      return {
        analysis_report: analysisReport,
        tabs,
        raw_data: { url, source, extractedAt: new Date().toISOString() },
      };
    } catch (error) {
      console.error(`[CopyrightExtractor] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 检测平台
   */
  private detectPlatform(url: string): string {
    for (const [, config] of Object.entries(PLATFORM_PATTERNS)) {
      if (config.pattern.test(url)) {
        return config.name;
      }
    }
    return 'Unknown';
  }

  /**
   * 提取产品信息
   */
  private extractProductInfo(markdown: string, url: string): { title: string; description?: string } {
    // 提取标题
    const titlePatterns = [
      /^#\s+([^\n]+)/m,
      /Title[:\s]+([^\n]+)/i,
      /Product[:\s]+([^\n]+)/i,
    ];

    let title = '';
    for (const pattern of titlePatterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        title = match[1].trim();
        break;
      }
    }

    if (!title) {
      // 从 URL 提取
      const urlMatch = url.match(/\/([^\/]+)\/?$/);
      if (urlMatch) {
        title = decodeURIComponent(urlMatch[1]).replace(/[-_]/g, ' ');
      }
    }

    return { title: title || 'Unknown Product' };
  }

  /**
   * 提取图片 URL
   */
  private extractImages(images: string[], markdown: string, platform: string): string[] {
    const validImages: string[] = [];
    const seenUrls = new Set<string>();

    // 从 images 数组筛选
    for (const img of images) {
      if (this.isValidProductImage(img, platform) && !seenUrls.has(img)) {
        seenUrls.add(img);
        validImages.push(img);
      }
    }

    // 从 markdown 提取
    const imgPatterns = [
      /https?:\/\/m\.media-amazon\.com\/images\/I\/[^\s"'<>]+/gi,
      /https?:\/\/i\.ebayimg\.com\/images\/g\/[^\s"'<>]+/gi,
      /https?:\/\/i5\.walmartimages\.com\/[^\s"'<>]+/gi,
      /https?:\/\/[^\s"'<>]+\.(jpg|jpeg|png|webp)/gi,
    ];

    for (const pattern of imgPatterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        const url = match[0];
        if (!seenUrls.has(url) && this.isValidProductImage(url, platform)) {
          seenUrls.add(url);
          validImages.push(url);
        }
      }
    }

    return validImages.slice(0, 10);
  }

  /**
   * 检查是否是有效的产品图片
   */
  private isValidProductImage(url: string, platform: string): boolean {
    const excludePatterns = [
      /logo/i, /icon/i, /favicon/i, /banner/i, /ad/i,
      /sprite/i, /nav/i, /button/i, /arrow/i,
    ];

    for (const pattern of excludePatterns) {
      if (pattern.test(url)) return false;
    }

    return true;
  }

  /**
   * 检查是否是图库来源
   */
  private isStockImageSource(url: string): boolean {
    const stockPatterns = [
      /shutterstock\.com/i,
      /gettyimages\.com/i,
      /istockphoto\.com/i,
      /stock\.adobe\.com/i,
      /depositphotos\.com/i,
      /123rf\.com/i,
    ];

    return stockPatterns.some(pattern => pattern.test(url));
  }

  /**
   * 提取版权所有人
   */
  private extractCopyrightOwner(markdown: string, platform: string): string {
    const patterns = [
      /Copyright[:\s]+([^\n]+)/i,
      /©\s*([^\n]+)/,
      /Owner[:\s]+([^\n]+)/i,
      /Photographer[:\s]+([^\n]+)/i,
      /Artist[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        return match[1].trim();
      }
    }

    // 根据平台返回默认值
    if (this.isStockImageSource(platform)) {
      return platform;
    }

    return 'Unknown';
  }

  /**
   * 生成风险标签
   */
  private generateRiskTags(
    platform: string,
    isStockImage: boolean
  ): Array<{ label: string; color: string; icon: string }> {
    const tags: Array<{ label: string; color: string; icon: string }> = [];

    if (isStockImage) {
      tags.push({ label: '图库来源', color: 'red', icon: '⚠️' });
      tags.push({ label: '版权风险', color: 'red', icon: '©' });
    }

    // 根据平台添加标签
    if (['Amazon', 'eBay', 'Walmart'].includes(platform)) {
      tags.push({ label: '电商平台', color: 'blue', icon: '🛒' });
    }

    return tags;
  }

  /**
   * 确定风险等级
   */
  private determineRiskLevel(
    isStockImage: boolean,
    platform: string
  ): 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' {
    if (isStockImage) return 'HIGH';
    if (['Shutterstock', 'Getty Images', 'iStock', 'Adobe Stock'].includes(platform)) {
      return 'HIGH';
    }
    return 'LOW';
  }

  /**
   * 生成摘要
   */
  private generateSummary(
    platform: string,
    isStockImage: boolean,
    riskLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  ): string {
    if (isStockImage) {
      return `在 ${platform} 发现相似图片，该图片来自付费图库，存在版权风险。建议核实图片来源并获取授权。`;
    }

    if (riskLevel === 'HIGH') {
      return `在 ${platform} 发现相似产品图片，建议进一步核实是否存在版权问题。`;
    }

    return `在 ${platform} 发现相关产品，暂未发现明显版权风险。`;
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const copyrightExtractor = new CopyrightExtractor();
