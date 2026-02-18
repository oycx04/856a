/**
 * FreePatentsOnlineAdapter - FreePatentsOnline 数据源适配器
 * 
 * 专门处理 FreePatentsOnline 网站的数据提取
 * 实现专利号提取、摘要和权利要求提取
 * 
 * Requirements: 2.1
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

export interface FreePatentsOnlineData {
  patentNo: string;
  title: string;
  abstract?: string;
  countryCode: string;
  applicationDate?: string;
  grantDate?: string;
  publicationDate?: string;
  assignees: string[];
  inventors: string[];
  claims: Array<{ index: number; text: string }>;
  drawings: string[];
  status: 'active' | 'expired' | 'pending' | 'unknown';
}

// ============================================================================
// Constants
// ============================================================================

const PATENT_NO_PATTERNS = [
  /\b(\d{7,10})\b/,  // FreePatentsOnline 使用纯数字专利号
  /\b(US\d{7,10}[AB]?\d?)\b/i,
  /patent\/(\d+)/i,
];

// ============================================================================
// FreePatentsOnlineAdapter Class
// ============================================================================

export class FreePatentsOnlineAdapter {
  /**
   * 从 FreePatentsOnline 详情页提取专利数据
   */
  async extract(content: DetailPageContent): Promise<FreePatentsOnlineData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[FreePatentsOnlineAdapter] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      // 提取专利号
      const patentNo = this.extractPatentNo(markdown, url);
      if (!patentNo) {
        console.warn(`[FreePatentsOnlineAdapter] 无法提取专利号: ${url}`);
        return null;
      }

      // 提取标题
      const title = this.extractTitle(markdown);

      // 提取摘要
      const abstract = this.extractAbstract(markdown);

      // 提取日期
      const dates = this.extractDates(markdown);

      // 提取人员信息
      const { assignees, inventors } = this.extractPeople(markdown);

      // 提取权利要求
      const claims = this.extractClaims(markdown);

      // 提取图片
      const drawings = this.extractDrawings(content.images, markdown, patentNo);

      // 确定状态
      const status = this.determineStatus(markdown, dates);

      return {
        patentNo: `US${patentNo}`,
        title,
        abstract,
        countryCode: 'US',
        applicationDate: dates.applicationDate,
        grantDate: dates.grantDate,
        publicationDate: dates.publicationDate,
        assignees,
        inventors,
        claims,
        drawings,
        status,
      };
    } catch (error) {
      console.error(`[FreePatentsOnlineAdapter] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Patent Number Extraction
  // ============================================================================

  extractPatentNo(markdown: string, url: string): string | null {
    // 从 URL 提取
    const urlMatch = url.match(/freepatentsonline\.com\/(\d+)/i);
    if (urlMatch) return urlMatch[1];

    // 从内容提取
    for (const pattern of PATENT_NO_PATTERNS) {
      const match = markdown.match(pattern);
      if (match) {
        const num = match[1].replace(/^US/i, '');
        if (/^\d{7,10}$/.test(num)) return num;
      }
    }
    return null;
  }

  // ============================================================================
  // Title Extraction
  // ============================================================================

  private extractTitle(markdown: string): string {
    const patterns = [
      /Title[:\s]+([^\n]+)/i,
      /^#\s+([^\n]+)/m,
      /Patent\s+Title[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }
    return 'Unknown Patent';
  }

  // ============================================================================
  // Abstract Extraction
  // ============================================================================

  extractAbstract(markdown: string): string | undefined {
    const patterns = [
      /Abstract[:\s]+([\s\S]*?)(?=Claims|Description|Background|$)/i,
      /\*\*Abstract\*\*[:\s]+([\s\S]*?)(?=\*\*|$)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        return match[1].trim().substring(0, 3000);
      }
    }
    return undefined;
  }

  // ============================================================================
  // Claims Extraction
  // ============================================================================

  extractClaims(markdown: string): Array<{ index: number; text: string }> {
    const claims: Array<{ index: number; text: string }> = [];

    // 查找权利要求部分
    const claimsSection = markdown.match(/Claims?[:\s]+([\s\S]*?)(?=Description|Abstract|$)/i);
    if (!claimsSection) return claims;

    const claimsText = claimsSection[1];

    // 匹配编号的权利要求
    const claimPattern = /(\d+)\.\s+([^0-9\n][^\n]*(?:\n(?!\d+\.)[^\n]+)*)/g;
    const matches = claimsText.matchAll(claimPattern);

    for (const match of matches) {
      const index = parseInt(match[1], 10);
      const text = match[2].trim();
      if (text.length > 10 && !claims.some(c => c.index === index)) {
        claims.push({ index, text: text.substring(0, 2000) });
      }
    }

    return claims.sort((a, b) => a.index - b.index);
  }

  // ============================================================================
  // Date Extraction
  // ============================================================================

  private extractDates(markdown: string): {
    applicationDate?: string;
    grantDate?: string;
    publicationDate?: string;
  } {
    const dates: {
      applicationDate?: string;
      grantDate?: string;
      publicationDate?: string;
    } = {};

    const appPatterns = [/Filed[:\s]+([^\n]+)/i, /Application\s+Date[:\s]+([^\n]+)/i];
    const grantPatterns = [/Issued[:\s]+([^\n]+)/i, /Grant\s+Date[:\s]+([^\n]+)/i];
    const pubPatterns = [/Published[:\s]+([^\n]+)/i, /Publication\s+Date[:\s]+([^\n]+)/i];

    dates.applicationDate = this.extractDateFromPatterns(markdown, appPatterns);
    dates.grantDate = this.extractDateFromPatterns(markdown, grantPatterns);
    dates.publicationDate = this.extractDateFromPatterns(markdown, pubPatterns);

    return dates;
  }

  private extractDateFromPatterns(markdown: string, patterns: RegExp[]): string | undefined {
    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1]) {
        const normalized = this.normalizeDate(match[1].trim());
        if (normalized) return normalized;
      }
    }
    return undefined;
  }

  private normalizeDate(dateStr: string): string | undefined {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) return date.toISOString().split('T')[0];
    return undefined;
  }

  // ============================================================================
  // People Extraction
  // ============================================================================

  private extractPeople(markdown: string): { assignees: string[]; inventors: string[] } {
    const assignees: string[] = [];
    const inventors: string[] = [];

    const assigneePatterns = [/Assignee[s]?[:\s]+([^\n]+)/gi, /Owner[s]?[:\s]+([^\n]+)/gi];
    const inventorPatterns = [/Inventor[s]?[:\s]+([^\n]+)/gi, /Applicant[s]?[:\s]+([^\n]+)/gi];

    for (const pattern of assigneePatterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        assignees.push(...this.parseNames(match[1]));
      }
    }

    for (const pattern of inventorPatterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        inventors.push(...this.parseNames(match[1]));
      }
    }

    return {
      assignees: [...new Set(assignees)],
      inventors: [...new Set(inventors)],
    };
  }

  private parseNames(text: string): string[] {
    return text
      .split(/[,;]/)
      .map(name => name.trim())
      .filter(name => name.length > 0 && name.length < 100);
  }

  // ============================================================================
  // Image Extraction
  // ============================================================================

  private extractDrawings(images: string[], markdown: string, patentNo: string): string[] {
    const drawings: string[] = [];
    const seenUrls = new Set<string>();

    // 从 images 数组筛选
    for (const img of images) {
      if (this.isValidPatentImage(img) && !seenUrls.has(img)) {
        seenUrls.add(img);
        drawings.push(img);
      }
    }

    // 从 markdown 提取
    const imgPattern = /https?:\/\/[^\s"'<>]+freepatentsonline[^\s"'<>]+\.(png|jpg|gif)/gi;
    const matches = markdown.matchAll(imgPattern);
    for (const match of matches) {
      if (!seenUrls.has(match[0])) {
        seenUrls.add(match[0]);
        drawings.push(match[0]);
      }
    }

    return drawings;
  }

  private isValidPatentImage(url: string): boolean {
    const excludePatterns = [/logo/i, /icon/i, /banner/i, /ad/i];
    for (const pattern of excludePatterns) {
      if (pattern.test(url)) return false;
    }
    return url.includes('freepatentsonline') || url.includes('patentimages');
  }

  // ============================================================================
  // Status Determination
  // ============================================================================

  private determineStatus(
    markdown: string,
    dates: { grantDate?: string }
  ): 'active' | 'expired' | 'pending' | 'unknown' {
    const statusPatterns = [
      { pattern: /Status[:\s]+(Active|Valid|Granted)/i, status: 'active' as const },
      { pattern: /Status[:\s]+(Expired)/i, status: 'expired' as const },
      { pattern: /Status[:\s]+(Pending)/i, status: 'pending' as const },
    ];

    for (const { pattern, status } of statusPatterns) {
      if (pattern.test(markdown)) return status;
    }

    if (dates.grantDate) return 'active';
    return 'unknown';
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const freePatentsOnlineAdapter = new FreePatentsOnlineAdapter();
