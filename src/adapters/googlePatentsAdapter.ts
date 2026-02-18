/**
 * GooglePatentsAdapter - Google Patents 数据源适配器
 * 
 * 专门处理 Google Patents 网站的数据提取
 * 实现专利号提取和专利图纸 URL 构建
 * 
 * Requirements: 1.1, 1.4
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

export interface GooglePatentData {
  patentNo: string;
  title: string;
  titleCn?: string;
  abstract?: string;
  abstractCn?: string;
  countryCode: string;
  applicationDate?: string;
  grantDate?: string;
  expiryDate?: string;
  publicationDate?: string;
  assignees: string[];
  inventors: string[];
  locarnoClass?: string;
  status: 'active' | 'expired' | 'pending' | 'unknown';
  drawings: string[];
  thumbnailUrl?: string;
}

// ============================================================================
// Constants
// ============================================================================

/**
 * Google Patents 图片 URL 模式
 */
const GOOGLE_PATENTS_IMAGE_PATTERNS = {
  // 专利图纸存储 URL
  storage: /https?:\/\/patentimages\.storage\.googleapis\.com\/[a-zA-Z0-9\/\-_.]+/gi,
  // 缩略图 URL
  thumbnail: /https?:\/\/patentimages\.storage\.googleapis\.com\/[a-zA-Z0-9\/\-_.]+\/thumbnail\.png/gi,
  // 页面图片 URL
  page: /https?:\/\/patentimages\.storage\.googleapis\.com\/[a-zA-Z0-9\/\-_.]+\/US[A-Z0-9]+-\d+\.png/gi,
};

/**
 * 专利号提取模式
 */
const PATENT_NO_PATTERNS = [
  // US Design Patent: USD123456S, USD123456S1
  /\b(USD?\d{6,8}S\d?)\b/i,
  // US Utility Patent: US10123456B2, US10123456A1
  /\b(US\d{7,10}[AB]\d?)\b/i,
  // CN Patent: CN302123456S, CN112345678A
  /\b(CN\d{9,12}[SA]?)\b/i,
  // EP Patent: EP1234567A1
  /\b(EP\d{7,10}[AB]?\d?)\b/i,
  // WO Patent: WO2020123456A1
  /\b(WO\d{10,13}[AB]?\d?)\b/i,
  // JP Patent: JP2020123456A
  /\b(JP\d{10,13}[AB]?)\b/i,
  // KR Patent: KR102123456B1
  /\b(KR\d{9,12}[AB]?\d?)\b/i,
];

// ============================================================================
// GooglePatentsAdapter Class
// ============================================================================

export class GooglePatentsAdapter {
  /**
   * 从 Google Patents 详情页提取专利数据
   */
  async extract(content: DetailPageContent): Promise<GooglePatentData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[GooglePatentsAdapter] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      // 提取专利号
      const patentNo = this.extractPatentNo(markdown, url);
      if (!patentNo) {
        console.warn(`[GooglePatentsAdapter] 无法提取专利号: ${url}`);
        return null;
      }

      // 提取国家代码
      const countryCode = this.extractCountryCode(patentNo);

      // 提取标题
      const { title, titleCn } = this.extractTitles(markdown);

      // 提取摘要
      const { abstract: abstractEn, abstractCn } = this.extractAbstracts(markdown);

      // 提取日期
      const dates = this.extractDates(markdown);

      // 提取人员信息
      const { assignees, inventors } = this.extractPeople(markdown);

      // 提取洛迦诺分类
      const locarnoClass = this.extractLocarnoClass(markdown);

      // 提取状态
      const status = this.determineStatus(markdown, dates);

      // 提取图纸 URL
      const drawings = this.extractDrawings(content.images, markdown, patentNo);

      // 选择缩略图
      const thumbnailUrl = this.selectThumbnail(drawings, patentNo);

      return {
        patentNo,
        title,
        titleCn,
        abstract: abstractEn,
        abstractCn,
        countryCode,
        applicationDate: dates.applicationDate,
        grantDate: dates.grantDate,
        expiryDate: dates.expiryDate,
        publicationDate: dates.publicationDate,
        assignees,
        inventors,
        locarnoClass,
        status,
        drawings,
        thumbnailUrl,
      };
    } catch (error) {
      console.error(`[GooglePatentsAdapter] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Patent Number Extraction
  // ============================================================================

  /**
   * 从 URL 和内容中提取专利号
   */
  extractPatentNo(markdown: string, url: string): string | null {
    // 首先尝试从 URL 提取
    const urlPatentNo = this.extractPatentNoFromUrl(url);
    if (urlPatentNo) {
      return urlPatentNo;
    }

    // 从内容中提取
    for (const pattern of PATENT_NO_PATTERNS) {
      const match = markdown.match(pattern);
      if (match) {
        return match[1].toUpperCase();
      }
    }

    return null;
  }

  /**
   * 从 Google Patents URL 提取专利号
   */
  private extractPatentNoFromUrl(url: string): string | null {
    // Google Patents URL 格式: https://patents.google.com/patent/USD123456S/en
    const urlMatch = url.match(/patents\.google\.com\/patent\/([A-Z0-9]+)/i);
    if (urlMatch) {
      return urlMatch[1].toUpperCase();
    }
    return null;
  }

  /**
   * 从专利号提取国家代码
   */
  private extractCountryCode(patentNo: string): string {
    const prefixMatch = patentNo.match(/^([A-Z]{2})/i);
    if (prefixMatch) {
      return prefixMatch[1].toUpperCase();
    }
    return 'US'; // 默认美国
  }

  // ============================================================================
  // Title Extraction
  // ============================================================================

  /**
   * 提取标题（中英文）
   */
  private extractTitles(markdown: string): { title: string; titleCn?: string } {
    let title = '';
    let titleCn: string | undefined;

    // 英文标题模式
    const enTitlePatterns = [
      /Title[:\s]+([^\n]+)/i,
      /Design\s+for[:\s]+([^\n]+)/i,
      /^#\s+([^\n]+)/m,
      /Patent\s+Title[:\s]+([^\n]+)/i,
      /\*\*Title\*\*[:\s]+([^\n]+)/i,
    ];

    for (const pattern of enTitlePatterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        title = match[1].trim();
        break;
      }
    }

    // 中文标题模式
    const cnTitlePatterns = [
      /名称[：:]\s*([^\n]+)/,
      /标题[：:]\s*([^\n]+)/,
      /发明名称[：:]\s*([^\n]+)/,
      /外观设计名称[：:]\s*([^\n]+)/,
    ];

    for (const pattern of cnTitlePatterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        titleCn = match[1].trim();
        break;
      }
    }

    return {
      title: title || 'Unknown Design',
      titleCn,
    };
  }

  // ============================================================================
  // Abstract Extraction
  // ============================================================================

  /**
   * 提取摘要（中英文）
   */
  private extractAbstracts(markdown: string): { abstract?: string; abstractCn?: string } {
    let abstractEn: string | undefined;
    let abstractCn: string | undefined;

    // 英文摘要模式
    const enAbstractPatterns = [
      /Abstract[:\s]+([^\n]+(?:\n(?![A-Z][a-z]+:)[^\n]+)*)/i,
      /\*\*Abstract\*\*[:\s]+([^\n]+(?:\n(?!\*\*)[^\n]+)*)/i,
    ];

    for (const pattern of enAbstractPatterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        abstractEn = match[1].trim().substring(0, 2000); // 限制长度
        break;
      }
    }

    // 中文摘要模式
    const cnAbstractPatterns = [
      /摘要[：:]\s*([^\n]+(?:\n(?![一-龥]+[：:])[^\n]+)*)/,
      /说明书摘要[：:]\s*([^\n]+(?:\n(?![一-龥]+[：:])[^\n]+)*)/,
    ];

    for (const pattern of cnAbstractPatterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        abstractCn = match[1].trim().substring(0, 2000);
        break;
      }
    }

    return { abstract: abstractEn, abstractCn };
  }

  // ============================================================================
  // Date Extraction
  // ============================================================================

  /**
   * 提取日期信息
   */
  private extractDates(markdown: string): {
    applicationDate?: string;
    grantDate?: string;
    expiryDate?: string;
    publicationDate?: string;
  } {
    const dates: {
      applicationDate?: string;
      grantDate?: string;
      expiryDate?: string;
      publicationDate?: string;
    } = {};

    // 申请日
    const appDatePatterns = [
      /Application\s+Date[:\s]+([^\n]+)/i,
      /Filed[:\s]+([^\n]+)/i,
      /Filing\s+Date[:\s]+([^\n]+)/i,
      /申请日[：:]\s*([^\n]+)/,
    ];
    dates.applicationDate = this.extractDateFromPatterns(markdown, appDatePatterns);

    // 授权日
    const grantDatePatterns = [
      /Grant\s+Date[:\s]+([^\n]+)/i,
      /Granted[:\s]+([^\n]+)/i,
      /Issue\s+Date[:\s]+([^\n]+)/i,
      /授权日[：:]\s*([^\n]+)/,
      /授权公告日[：:]\s*([^\n]+)/,
    ];
    dates.grantDate = this.extractDateFromPatterns(markdown, grantDatePatterns);

    // 到期日
    const expiryDatePatterns = [
      /Expir[ey]\s+Date[:\s]+([^\n]+)/i,
      /Expires[:\s]+([^\n]+)/i,
      /Estimated\s+Expiration[:\s]+([^\n]+)/i,
      /到期日[：:]\s*([^\n]+)/,
    ];
    dates.expiryDate = this.extractDateFromPatterns(markdown, expiryDatePatterns);

    // 公开日
    const pubDatePatterns = [
      /Publication\s+Date[:\s]+([^\n]+)/i,
      /Published[:\s]+([^\n]+)/i,
      /公开日[：:]\s*([^\n]+)/,
      /公告日[：:]\s*([^\n]+)/,
    ];
    dates.publicationDate = this.extractDateFromPatterns(markdown, pubDatePatterns);

    return dates;
  }

  /**
   * 从模式列表中提取日期
   */
  private extractDateFromPatterns(markdown: string, patterns: RegExp[]): string | undefined {
    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1]) {
        const dateStr = match[1].trim();
        const normalizedDate = this.normalizeDate(dateStr);
        if (normalizedDate) {
          return normalizedDate;
        }
      }
    }
    return undefined;
  }

  /**
   * 标准化日期格式为 ISO
   */
  private normalizeDate(dateStr: string): string | undefined {
    // 已经是 ISO 格式
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr;
    }

    // 尝试解析各种格式
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }

    return undefined;
  }

  // ============================================================================
  // People Extraction
  // ============================================================================

  /**
   * 提取人员信息
   */
  private extractPeople(markdown: string): { assignees: string[]; inventors: string[] } {
    const assignees: string[] = [];
    const inventors: string[] = [];

    // 受让人/专利权人
    const assigneePatterns = [
      /Assignee[s]?[:\s]+([^\n]+)/gi,
      /Current\s+Assignee[:\s]+([^\n]+)/gi,
      /Owner[s]?[:\s]+([^\n]+)/gi,
      /专利权人[：:]\s*([^\n]+)/g,
      /受让人[：:]\s*([^\n]+)/g,
    ];

    for (const pattern of assigneePatterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        const names = this.parseNames(match[1]);
        assignees.push(...names);
      }
    }

    // 发明人/申请人
    const inventorPatterns = [
      /Inventor[s]?[:\s]+([^\n]+)/gi,
      /Applicant[s]?[:\s]+([^\n]+)/gi,
      /发明人[：:]\s*([^\n]+)/g,
      /申请人[：:]\s*([^\n]+)/g,
      /设计人[：:]\s*([^\n]+)/g,
    ];

    for (const pattern of inventorPatterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        const names = this.parseNames(match[1]);
        inventors.push(...names);
      }
    }

    return {
      assignees: [...new Set(assignees)],
      inventors: [...new Set(inventors)],
    };
  }

  /**
   * 解析人名列表
   */
  private parseNames(text: string): string[] {
    return text
      .split(/[,;、]/)
      .map(name => name.trim())
      .filter(name => name.length > 0 && name.length < 100);
  }

  // ============================================================================
  // Classification Extraction
  // ============================================================================

  /**
   * 提取洛迦诺分类
   */
  private extractLocarnoClass(markdown: string): string | undefined {
    const locarnoPatterns = [
      /LOC\s*\(?\d+\)?\s*Cl\.?\s*(\d{2})-(\d{2})/i,
      /Locarno[:\s]+(\d{2})-(\d{2})/i,
      /International\s+Class[:\s]+(\d{2})-(\d{2})/i,
      /洛迦诺分类[：:]\s*(\d{2})-(\d{2})/,
    ];

    for (const pattern of locarnoPatterns) {
      const match = markdown.match(pattern);
      if (match) {
        return `${match[1]}-${match[2]}`;
      }
    }

    return undefined;
  }

  // ============================================================================
  // Status Determination
  // ============================================================================

  /**
   * 确定专利状态
   */
  private determineStatus(
    markdown: string,
    dates: { expiryDate?: string }
  ): 'active' | 'expired' | 'pending' | 'unknown' {
    // 检查是否已过期
    if (dates.expiryDate) {
      const expiryDate = new Date(dates.expiryDate);
      if (expiryDate < new Date()) {
        return 'expired';
      }
    }

    // 从内容中提取状态
    const statusPatterns = [
      { pattern: /Status[:\s]+(Active|Valid|Granted)/i, status: 'active' as const },
      { pattern: /Status[:\s]+(Expired)/i, status: 'expired' as const },
      { pattern: /Status[:\s]+(Pending|Application)/i, status: 'pending' as const },
      { pattern: /有效/i, status: 'active' as const },
      { pattern: /已过期/i, status: 'expired' as const },
      { pattern: /待审/i, status: 'pending' as const },
    ];

    for (const { pattern, status } of statusPatterns) {
      if (pattern.test(markdown)) {
        return status;
      }
    }

    return 'unknown';
  }

  // ============================================================================
  // Image Extraction
  // ============================================================================

  /**
   * 提取专利图纸 URL
   */
  extractDrawings(images: string[], markdown: string, patentNo: string): string[] {
    const drawings: string[] = [];
    const seenUrls = new Set<string>();

    // 从 images 数组中筛选 Google Patents 图片
    for (const img of images) {
      if (this.isGooglePatentsImage(img) && !seenUrls.has(img)) {
        seenUrls.add(img);
        drawings.push(img);
      }
    }

    // 从 markdown 中提取额外的图片 URL
    for (const pattern of Object.values(GOOGLE_PATENTS_IMAGE_PATTERNS)) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        const url = match[0];
        if (!seenUrls.has(url)) {
          seenUrls.add(url);
          drawings.push(url);
        }
      }
    }

    // 如果没有找到图片，尝试构建默认图片 URL
    if (drawings.length === 0) {
      const constructedUrls = this.constructDrawingUrls(patentNo);
      drawings.push(...constructedUrls);
    }

    return drawings;
  }

  /**
   * 检查是否是 Google Patents 图片
   */
  private isGooglePatentsImage(url: string): boolean {
    return url.includes('patentimages.storage.googleapis.com');
  }

  /**
   * 构建专利图纸 URL
   */
  constructDrawingUrls(patentNo: string): string[] {
    const urls: string[] = [];
    const baseUrl = 'https://patentimages.storage.googleapis.com';

    // 根据专利号格式构建 URL
    // 美国专利格式: USD123456S -> /USD123456S/
    if (/^US/i.test(patentNo)) {
      // 构建缩略图 URL
      urls.push(`${baseUrl}/${patentNo}/thumbnail.png`);
      // 构建第一页图纸 URL
      urls.push(`${baseUrl}/${patentNo}/${patentNo}-D00001.png`);
    }

    return urls;
  }

  /**
   * 选择最佳缩略图
   */
  private selectThumbnail(drawings: string[], patentNo: string): string | undefined {
    // 优先选择缩略图
    const thumbnail = drawings.find(url => url.includes('thumbnail'));
    if (thumbnail) {
      return thumbnail;
    }

    // 选择第一张图纸
    if (drawings.length > 0) {
      return drawings[0];
    }

    // 构建默认缩略图 URL
    if (/^US/i.test(patentNo)) {
      return `https://patentimages.storage.googleapis.com/${patentNo}/thumbnail.png`;
    }

    return undefined;
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const googlePatentsAdapter = new GooglePatentsAdapter();
