/**
 * StockImageAdapter - 图库数据源适配器
 * 
 * 实现 Shutterstock、Getty Images 等图库爬取和版权所有人提取
 * 
 * Requirements: 6.1
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

export interface StockImageData {
  source: string;
  imageId: string;
  title: string;
  copyrightOwner: string;
  imageUrl: string;
  thumbnailUrl?: string;
  license?: string;
  price?: string;
  sourceUrl: string;
}

// ============================================================================
// Constants
// ============================================================================

const STOCK_CONFIG: Record<string, {
  name: string;
  idPattern: RegExp;
  imagePatterns: RegExp[];
}> = {
  shutterstock: {
    name: 'Shutterstock',
    idPattern: /\/image[^\/]*\/(\d+)/i,
    imagePatterns: [/https?:\/\/[^\s"'<>]*shutterstock[^\s"'<>]+\.(jpg|jpeg|png)/gi],
  },
  gettyimages: {
    name: 'Getty Images',
    idPattern: /\/detail\/(\d+)/i,
    imagePatterns: [/https?:\/\/media\.gettyimages\.com\/[^\s"'<>]+/gi],
  },
  istockphoto: {
    name: 'iStock',
    idPattern: /\/photo\/[^\/]+-gm(\d+)/i,
    imagePatterns: [/https?:\/\/media\.istockphoto\.com\/[^\s"'<>]+/gi],
  },
  adobestock: {
    name: 'Adobe Stock',
    idPattern: /\/(\d+)\?/i,
    imagePatterns: [/https?:\/\/[^\s"'<>]*stock\.adobe\.com[^\s"'<>]+/gi],
  },
};

// ============================================================================
// StockImageAdapter Class
// ============================================================================

export class StockImageAdapter {
  /**
   * 从图库详情页提取图片数据
   */
  async extract(content: DetailPageContent): Promise<StockImageData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[StockImageAdapter] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      // 检测图库来源
      const sourceKey = this.detectSource(url);
      if (!sourceKey) {
        console.warn(`[StockImageAdapter] 未知图库: ${url}`);
        return null;
      }

      const config = STOCK_CONFIG[sourceKey];

      // 提取图片 ID
      const imageId = this.extractImageId(url, config.idPattern);

      // 提取标题
      const title = this.extractTitle(markdown);

      // 提取版权所有人
      const copyrightOwner = this.extractCopyrightOwner(markdown, config.name);

      // 提取图片 URL
      const imageUrl = this.extractImageUrl(content.images, markdown, config.imagePatterns);

      // 提取许可信息
      const license = this.extractLicense(markdown);

      // 提取价格
      const price = this.extractPrice(markdown);

      return {
        source: config.name,
        imageId: imageId || '',
        title,
        copyrightOwner,
        imageUrl: imageUrl || '',
        license,
        price,
        sourceUrl: url,
      };
    } catch (error) {
      console.error(`[StockImageAdapter] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private detectSource(url: string): string | null {
    for (const key of Object.keys(STOCK_CONFIG)) {
      if (url.toLowerCase().includes(key)) {
        return key;
      }
    }
    return null;
  }

  private extractImageId(url: string, pattern: RegExp): string | null {
    const match = url.match(pattern);
    return match ? match[1] : null;
  }

  private extractTitle(markdown: string): string {
    const patterns = [
      /^#\s+([^\n]+)/m,
      /Title[:\s]+([^\n]+)/i,
      /Image\s+Title[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }
    return 'Stock Image';
  }

  /**
   * 提取版权所有人
   */
  extractCopyrightOwner(markdown: string, sourceName: string): string {
    const patterns = [
      /Copyright[:\s]+([^\n]+)/i,
      /©\s*([^\n]+)/,
      /Contributor[:\s]+([^\n]+)/i,
      /Photographer[:\s]+([^\n]+)/i,
      /Artist[:\s]+([^\n]+)/i,
      /Credit[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        return match[1].trim();
      }
    }

    return sourceName;
  }

  private extractImageUrl(images: string[], markdown: string, patterns: RegExp[]): string | null {
    // 从 images 数组筛选
    for (const img of images) {
      if (!this.isExcludedImage(img)) {
        return img;
      }
    }

    // 从 markdown 提取
    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match) return match[0];
    }

    return null;
  }

  private extractLicense(markdown: string): string | undefined {
    const patterns = [
      /License[:\s]+([^\n]+)/i,
      /License\s+Type[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }
    return undefined;
  }

  private extractPrice(markdown: string): string | undefined {
    const patterns = [
      /\$[\d,]+\.?\d*/,
      /Price[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match) return match[0];
    }
    return undefined;
  }

  private isExcludedImage(url: string): boolean {
    const excludePatterns = [/logo/i, /icon/i, /watermark/i, /preview/i];
    return excludePatterns.some(p => p.test(url));
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const stockImageAdapter = new StockImageAdapter();
