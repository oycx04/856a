/**
 * EcommerceAdapter - 电商平台数据源适配器
 * 
 * 实现 Amazon、eBay、Walmart 等平台爬取和产品图片提取
 * 
 * Requirements: 6.1
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

export interface EcommerceProductData {
  platform: string;
  productId: string;
  title: string;
  price?: string;
  seller?: string;
  images: string[];
  productUrl: string;
}

// ============================================================================
// Constants
// ============================================================================

const PLATFORM_CONFIG: Record<string, {
  name: string;
  idPattern: RegExp;
  imagePatterns: RegExp[];
}> = {
  amazon: {
    name: 'Amazon',
    idPattern: /\/dp\/([A-Z0-9]+)|\/gp\/product\/([A-Z0-9]+)/i,
    imagePatterns: [/https?:\/\/m\.media-amazon\.com\/images\/I\/[^\s"'<>]+/gi],
  },
  ebay: {
    name: 'eBay',
    idPattern: /\/itm\/(\d+)/i,
    imagePatterns: [/https?:\/\/i\.ebayimg\.com\/images\/g\/[^\s"'<>]+/gi],
  },
  walmart: {
    name: 'Walmart',
    idPattern: /\/ip\/(\d+)/i,
    imagePatterns: [/https?:\/\/i5\.walmartimages\.com\/[^\s"'<>]+/gi],
  },
  aliexpress: {
    name: 'AliExpress',
    idPattern: /\/item\/(\d+)/i,
    imagePatterns: [/https?:\/\/ae\d+\.alicdn\.com\/[^\s"'<>]+/gi],
  },
  etsy: {
    name: 'Etsy',
    idPattern: /\/listing\/(\d+)/i,
    imagePatterns: [/https?:\/\/i\.etsystatic\.com\/[^\s"'<>]+/gi],
  },
};

// ============================================================================
// EcommerceAdapter Class
// ============================================================================

export class EcommerceAdapter {
  /**
   * 从电商平台详情页提取产品数据
   */
  async extract(content: DetailPageContent): Promise<EcommerceProductData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[EcommerceAdapter] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      // 检测平台
      const platformKey = this.detectPlatform(url);
      if (!platformKey) {
        console.warn(`[EcommerceAdapter] 未知平台: ${url}`);
        return null;
      }

      const config = PLATFORM_CONFIG[platformKey];

      // 提取产品 ID
      const productId = this.extractProductId(url, config.idPattern);

      // 提取标题
      const title = this.extractTitle(markdown);

      // 提取价格
      const price = this.extractPrice(markdown);

      // 提取卖家
      const seller = this.extractSeller(markdown);

      // 提取图片
      const images = this.extractImages(content.images, markdown, config.imagePatterns);

      return {
        platform: config.name,
        productId: productId || '',
        title,
        price,
        seller,
        images,
        productUrl: url,
      };
    } catch (error) {
      console.error(`[EcommerceAdapter] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private detectPlatform(url: string): string | null {
    for (const [key, config] of Object.entries(PLATFORM_CONFIG)) {
      if (url.toLowerCase().includes(key)) {
        return key;
      }
    }
    return null;
  }

  private extractProductId(url: string, pattern: RegExp): string | null {
    const match = url.match(pattern);
    if (match) {
      return match[1] || match[2] || null;
    }
    return null;
  }

  private extractTitle(markdown: string): string {
    const patterns = [
      /^#\s+([^\n]+)/m,
      /Title[:\s]+([^\n]+)/i,
      /Product\s+Name[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }
    return 'Unknown Product';
  }

  private extractPrice(markdown: string): string | undefined {
    const patterns = [
      /\$[\d,]+\.?\d*/,
      /Price[:\s]+([^\n]+)/i,
      /¥[\d,]+\.?\d*/,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match) return match[0];
    }
    return undefined;
  }

  private extractSeller(markdown: string): string | undefined {
    const patterns = [
      /Seller[:\s]+([^\n]+)/i,
      /Sold\s+by[:\s]+([^\n]+)/i,
      /Shop[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }
    return undefined;
  }

  private extractImages(images: string[], markdown: string, patterns: RegExp[]): string[] {
    const validImages: string[] = [];
    const seenUrls = new Set<string>();

    // 从 images 数组筛选
    for (const img of images) {
      if (!this.isExcludedImage(img) && !seenUrls.has(img)) {
        seenUrls.add(img);
        validImages.push(img);
      }
    }

    // 从 markdown 提取
    for (const pattern of patterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        if (!seenUrls.has(match[0])) {
          seenUrls.add(match[0]);
          validImages.push(match[0]);
        }
      }
    }

    return validImages.slice(0, 10);
  }

  private isExcludedImage(url: string): boolean {
    const excludePatterns = [/logo/i, /icon/i, /banner/i, /sprite/i, /nav/i];
    return excludePatterns.some(p => p.test(url));
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const ecommerceAdapter = new EcommerceAdapter();
