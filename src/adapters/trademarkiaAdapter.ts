/**
 * TrademarkiaAdapter - Trademarkia 数据源适配器
 * 
 * 专门处理 Trademarkia 网站的商标数据提取
 * 实现商标信息提取和 Logo 图片 URL 提取
 * 
 * Requirements: 3.1
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

export interface TrademarkiaData {
  brandName: string;
  serialNo: string;
  regNo?: string;
  owner: string;
  status: string;
  filingDate?: string;
  registrationDate?: string;
  niceClasses: string[];
  logoUrl?: string;
  description?: string;
  countryCode: string;
}

// ============================================================================
// TrademarkiaAdapter Class
// ============================================================================

export class TrademarkiaAdapter {
  /**
   * 从 Trademarkia 详情页提取商标数据
   */
  async extract(content: DetailPageContent): Promise<TrademarkiaData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[TrademarkiaAdapter] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      // 提取品牌名称
      const brandName = this.extractBrandName(markdown, url);
      if (!brandName) {
        console.warn(`[TrademarkiaAdapter] 无法提取品牌名称: ${url}`);
        return null;
      }

      // 提取序列号
      const serialNo = this.extractSerialNo(markdown, url);

      // 提取注册号
      const regNo = this.extractRegNo(markdown);

      // 提取所有人
      const owner = this.extractOwner(markdown);

      // 提取状态
      const status = this.extractStatus(markdown);

      // 提取日期
      const { filingDate, registrationDate } = this.extractDates(markdown);

      // 提取尼斯分类
      const niceClasses = this.extractNiceClasses(markdown);

      // 提取 Logo URL
      const logoUrl = this.extractLogoUrl(content.images, markdown, serialNo);

      // 提取描述
      const description = this.extractDescription(markdown);

      // 确定国家代码
      const countryCode = this.extractCountryCode(url);

      return {
        brandName,
        serialNo,
        regNo,
        owner,
        status,
        filingDate,
        registrationDate,
        niceClasses,
        logoUrl,
        description,
        countryCode,
      };
    } catch (error) {
      console.error(`[TrademarkiaAdapter] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Extraction Methods
  // ============================================================================

  private extractBrandName(markdown: string, url: string): string | null {
    // 从 URL 提取
    const urlMatch = url.match(/trademarkia\.com\/([^\/]+)\/\d+/i);
    if (urlMatch) {
      return decodeURIComponent(urlMatch[1]).replace(/-/g, ' ');
    }

    // 从内容提取
    const patterns = [
      /Mark[:\s]+([^\n]+)/i,
      /Trademark[:\s]+([^\n]+)/i,
      /^#\s+([^\n]+)/m,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }
    return null;
  }

  private extractSerialNo(markdown: string, url: string): string {
    // 从 URL 提取
    const urlMatch = url.match(/\/(\d{8,})/);
    if (urlMatch) return urlMatch[1];

    // 从内容提取
    const patterns = [
      /Serial\s+No\.?[:\s]+(\d+)/i,
      /Application\s+No\.?[:\s]+(\d+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match) return match[1];
    }
    return '';
  }

  private extractRegNo(markdown: string): string | undefined {
    const patterns = [
      /Registration\s+No\.?[:\s]+(\d+)/i,
      /Reg\.?\s+No\.?[:\s]+(\d+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match) return match[1];
    }
    return undefined;
  }

  private extractOwner(markdown: string): string {
    const patterns = [
      /Owner[:\s]+([^\n]+)/i,
      /Registrant[:\s]+([^\n]+)/i,
      /Applicant[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }
    return 'Unknown';
  }

  private extractStatus(markdown: string): string {
    const statusPatterns = [
      { pattern: /Status[:\s]+(Registered)/i, status: 'Registered' },
      { pattern: /Status[:\s]+(Pending)/i, status: 'Pending' },
      { pattern: /Status[:\s]+(Dead|Cancelled|Abandoned)/i, status: 'Dead' },
      { pattern: /Status[:\s]+(Live)/i, status: 'Live' },
    ];

    for (const { pattern, status } of statusPatterns) {
      if (pattern.test(markdown)) return status;
    }
    return 'Unknown';
  }

  private extractDates(markdown: string): { filingDate?: string; registrationDate?: string } {
    const dates: { filingDate?: string; registrationDate?: string } = {};

    const filingPatterns = [/Filed[:\s]+([^\n]+)/i, /Filing\s+Date[:\s]+([^\n]+)/i];
    const regPatterns = [/Registered[:\s]+([^\n]+)/i, /Registration\s+Date[:\s]+([^\n]+)/i];

    for (const pattern of filingPatterns) {
      const match = markdown.match(pattern);
      if (match) {
        dates.filingDate = this.normalizeDate(match[1].trim());
        break;
      }
    }

    for (const pattern of regPatterns) {
      const match = markdown.match(pattern);
      if (match) {
        dates.registrationDate = this.normalizeDate(match[1].trim());
        break;
      }
    }

    return dates;
  }

  private normalizeDate(dateStr: string): string | undefined {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) return date.toISOString().split('T')[0];
    return undefined;
  }

  private extractNiceClasses(markdown: string): string[] {
    const classes: string[] = [];
    const patterns = [
      /Class(?:es)?[:\s]+(\d+(?:[,\s]+\d+)*)/gi,
      /International\s+Class(?:es)?[:\s]+(\d+(?:[,\s]+\d+)*)/gi,
    ];

    for (const pattern of patterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        const nums = match[1].split(/[,\s]+/).filter(n => /^\d+$/.test(n));
        classes.push(...nums);
      }
    }

    return [...new Set(classes)];
  }

  /**
   * 提取 Logo 图片 URL
   */
  extractLogoUrl(images: string[], markdown: string, serialNo: string): string | undefined {
    // 从 images 数组筛选
    for (const img of images) {
      if (img.includes('static.trademarkia.com') && !this.isExcludedImage(img)) {
        return img;
      }
    }

    // 从 markdown 提取
    const pattern = /https?:\/\/static\.trademarkia\.com\/[^\s"'<>]+/gi;
    const matches = markdown.matchAll(pattern);
    for (const match of matches) {
      if (!this.isExcludedImage(match[0])) return match[0];
    }

    // 构建默认 URL
    if (serialNo) {
      return `https://static.trademarkia.com/images/${serialNo}.jpg`;
    }

    return undefined;
  }

  private isExcludedImage(url: string): boolean {
    const excludePatterns = [/logo/i, /icon/i, /banner/i, /sprite/i, /nav/i];
    return excludePatterns.some(pattern => pattern.test(url));
  }

  private extractDescription(markdown: string): string | undefined {
    const patterns = [
      /Description[:\s]+([\s\S]*?)(?=Class|Owner|Status|$)/i,
      /Goods\s+and\s+Services[:\s]+([\s\S]*?)(?=Class|Owner|Status|$)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        return match[1].trim().substring(0, 1000);
      }
    }
    return undefined;
  }

  private extractCountryCode(url: string): string {
    if (url.includes('trademarkia.com/ca/')) return 'CA';
    if (url.includes('trademarkia.com/uk/')) return 'GB';
    if (url.includes('trademarkia.com/eu/')) return 'EU';
    if (url.includes('trademarkia.com/au/')) return 'AU';
    return 'US';
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const trademarkiaAdapter = new TrademarkiaAdapter();
