/**
 * JustiaTrademarkAdapter - Justia Trademarks 数据源适配器
 * 
 * 专门处理 Justia Trademarks 网站的商标数据提取
 * 
 * Requirements: 3.1
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

export interface JustiaTrademarkData {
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
// JustiaTrademarkAdapter Class
// ============================================================================

export class JustiaTrademarkAdapter {
  /**
   * 从 Justia Trademarks 详情页提取商标数据
   */
  async extract(content: DetailPageContent): Promise<JustiaTrademarkData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[JustiaTrademarkAdapter] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      // 提取品牌名称
      const brandName = this.extractBrandName(markdown);
      if (!brandName) {
        console.warn(`[JustiaTrademarkAdapter] 无法提取品牌名称: ${url}`);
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
      const logoUrl = this.extractLogoUrl(content.images, markdown);

      // 提取描述
      const description = this.extractDescription(markdown);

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
        countryCode: 'US',
      };
    } catch (error) {
      console.error(`[JustiaTrademarkAdapter] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Extraction Methods
  // ============================================================================

  private extractBrandName(markdown: string): string | null {
    const patterns = [
      /Mark[:\s]+([^\n]+)/i,
      /Trademark[:\s]+([^\n]+)/i,
      /^#\s+([^\n]+)/m,
      /Word\s+Mark[:\s]+([^\n]+)/i,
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
      /Serial\s+Number[:\s]+(\d+)/i,
      /Application\s+Number[:\s]+(\d+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match) return match[1];
    }
    return '';
  }

  private extractRegNo(markdown: string): string | undefined {
    const patterns = [
      /Registration\s+Number[:\s]+(\d+)/i,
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
      /Current\s+Owner[:\s]+([^\n]+)/i,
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
      { pattern: /Live\s+Trademark/i, status: 'Live' },
      { pattern: /Dead\s+Trademark/i, status: 'Dead' },
    ];

    for (const { pattern, status } of statusPatterns) {
      if (pattern.test(markdown)) return status;
    }
    return 'Unknown';
  }

  private extractDates(markdown: string): { filingDate?: string; registrationDate?: string } {
    const dates: { filingDate?: string; registrationDate?: string } = {};

    const filingPatterns = [
      /Filed[:\s]+([^\n]+)/i,
      /Filing\s+Date[:\s]+([^\n]+)/i,
      /Application\s+Date[:\s]+([^\n]+)/i,
    ];
    const regPatterns = [
      /Registered[:\s]+([^\n]+)/i,
      /Registration\s+Date[:\s]+([^\n]+)/i,
    ];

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
      /IC\s+(\d+(?:[,\s]+\d+)*)/gi,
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

  private extractLogoUrl(images: string[], markdown: string): string | undefined {
    // 从 images 数组筛选
    for (const img of images) {
      if (img.includes('trademarks.justia.com/media') && !this.isExcludedImage(img)) {
        return img;
      }
    }

    // 从 markdown 提取
    const pattern = /https?:\/\/trademarks\.justia\.com\/media\/[^\s"'<>]+/gi;
    const matches = markdown.matchAll(pattern);
    for (const match of matches) {
      if (!this.isExcludedImage(match[0])) return match[0];
    }

    return undefined;
  }

  private isExcludedImage(url: string): boolean {
    const excludePatterns = [/logo/i, /icon/i, /banner/i, /sprite/i, /justatic/i];
    return excludePatterns.some(pattern => pattern.test(url));
  }

  private extractDescription(markdown: string): string | undefined {
    const patterns = [
      /Description\s+of\s+Mark[:\s]+([\s\S]*?)(?=Goods|Class|Owner|$)/i,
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
}

// ============================================================================
// Singleton Export
// ============================================================================

export const justiaTrademarkAdapter = new JustiaTrademarkAdapter();
