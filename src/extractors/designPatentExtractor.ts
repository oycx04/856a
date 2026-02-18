/**
 * DesignPatentExtractor - 外观专利数据提取器
 * 
 * 从详情页内容中提取外观专利的结构化数据
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 1.2, 1.3, 1.5
 */

import { DetailPageContent } from '../services/searchCrawler';
import { LOCARNO_CLASSES, COUNTRY_FLAGS, IMAGE_EXTRACTION_RULES } from '../config/dataSources';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 风险标签
 */
export interface RiskTag {
  label: string;
  level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  color: 'red' | 'orange' | 'yellow' | 'green';
}

/**
 * 外观专利卡片视图
 */
export interface DesignPatentCardView {
  id: string;
  title_en: string;
  title_cn: string;
  patent_no: string;
  country_code: string;
  country_name: string;
  thumbnail_url: string;
  thumbnail_unavailable_reason?: string;
  risk_tags: RiskTag[];
}

/**
 * 时间轴项
 */
export interface TimelineItem {
  date: string;
  title: string;
  sub_info: string;
  is_highlight: boolean;
  is_future?: boolean;
  status: 'completed' | 'current' | 'future';
  step: number;
}

/**
 * 分类信息
 */
export interface ClassificationInfo {
  type: string;
  jurisdiction: string;
  class_code: string;
  class_desc: string;
  sub_class_desc: string;
}

/**
 * 相关人员
 */
export interface People {
  assignee: string[];
  applicant: string[];
}

/**
 * 视觉对比
 */
export interface VisualComparison {
  user_upload_crop: string;
  patent_drawing: string;
  patent_drawing_unavailable_reason?: string;
  similarity_score: number;
}

/**
 * 外观专利详情视图
 */
export interface DesignPatentDetailView {
  status_badge: { label: string; color: string };
  visual_comparison: VisualComparison;
  timeline: TimelineItem[];
  classification_info: ClassificationInfo;
  people: People;
  all_drawings: string[];
}

/**
 * 外观专利提取结果
 */
export interface DesignPatentResult {
  card_view: DesignPatentCardView;
  detail_view: DesignPatentDetailView;
  raw_data?: Record<string, unknown>;
}


// ============================================================================
// Constants
// ============================================================================

/**
 * 国家代码到名称映射
 */
const COUNTRY_NAMES: Record<string, string> = {
  'US': '美国', 'DE': '德国', 'EU': '欧盟', 'EM': '欧盟', 'CN': '中国',
  'JP': '日本', 'KR': '韩国', 'GB': '英国', 'FR': '法国', 'CA': '加拿大',
  'AU': '澳大利亚', 'IT': '意大利', 'ES': '西班牙', 'BR': '巴西', 'IN': '印度',
  'WO': '国际', 'EP': '欧洲专利',
};

/**
 * 专利状态映射
 */
const PATENT_STATUS: Record<string, { label: string; color: string }> = {
  'active': { label: '有效', color: 'green' },
  'valid': { label: '有效', color: 'green' },
  'granted': { label: '已授权', color: 'green' },
  'expired': { label: '已过期', color: 'gray' },
  'pending': { label: '待审', color: 'yellow' },
  'abandoned': { label: '已放弃', color: 'gray' },
  'unknown': { label: '未知', color: 'gray' },
};

// ============================================================================
// Extraction Patterns
// ============================================================================

/**
 * 专利号提取模式
 */
const PATENT_NO_PATTERNS = [
  // US Design Patent: USD123456S, USD123456S1
  /\b(USD?\d{6,8}S\d?)\b/i,
  // US Utility Patent: US10123456B2
  /\b(US\d{7,10}[AB]\d?)\b/i,
  // CN Design Patent: CN302123456S
  /\b(CN\d{9,12}S?)\b/i,
  // EU Design: 002123456-0001
  /\b(\d{9}-\d{4})\b/,
  // EP Patent: EP1234567
  /\b(EP\d{7,10})\b/i,
  // WO Patent: WO2020123456
  /\b(WO\d{10,13})\b/i,
  // JP Design: D1234567
  /\b(D\d{7})\b/i,
  // Generic patent number from URL
  /patent\/([A-Z]{2}\d+[A-Z]?\d*)/i,
];

/**
 * 日期提取模式
 */
const DATE_PATTERNS = [
  // ISO format: 2020-01-15
  /(\d{4}-\d{2}-\d{2})/,
  // US format: Jan 15, 2020 or January 15, 2020
  /([A-Z][a-z]{2,8}\s+\d{1,2},?\s+\d{4})/i,
  // Numeric: 01/15/2020 or 15/01/2020
  /(\d{1,2}\/\d{1,2}\/\d{4})/,
];

/**
 * 洛迦诺分类提取模式
 */
const LOCARNO_PATTERNS = [
  // LOC (14) Cl. 01-01
  /LOC\s*\(?\d+\)?\s*Cl\.?\s*(\d{2})-(\d{2})/i,
  // Locarno: 14-01
  /Locarno[:\s]+(\d{2})-(\d{2})/i,
  // Class 14-01
  /Class[:\s]+(\d{2})-(\d{2})/i,
  // 14-01 (standalone)
  /\b(\d{2})-(\d{2})\b/,
];

// ============================================================================
// DesignPatentExtractor Class
// ============================================================================

export class DesignPatentExtractor {
  /**
   * 从详情页内容提取外观专利数据
   */
  async extract(content: DetailPageContent): Promise<DesignPatentResult | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[DesignPatentExtractor] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;
      const source = content.source;

      // 提取专利号
      const patentNo = this.extractPatentNo(markdown, url);
      if (!patentNo) {
        console.warn(`[DesignPatentExtractor] 无法提取专利号: ${url}`);
        return null;
      }

      // 提取国家代码
      const countryCode = this.extractCountryCode(patentNo, url);
      const countryName = COUNTRY_NAMES[countryCode] || countryCode;

      // 提取标题
      const { titleEn, titleCn } = this.extractTitles(markdown);

      // 提取图片
      const images = this.extractPatentImages(content.images, markdown, source);
      const thumbnailUrl = images[0] || '';

      // 提取日期
      const dates = this.extractDates(markdown);

      // 提取分类信息
      const classification = this.extractClassification(markdown, countryCode);

      // 提取人员信息
      const people = this.extractPeople(markdown);

      // 提取状态
      const status = this.extractStatus(markdown, dates);

      // 生成风险标签
      const riskTags = this.generateRiskTags(status, dates);

      // 构建卡片视图
      const cardView: DesignPatentCardView = {
        id: `patent-${patentNo.replace(/[^a-zA-Z0-9]/g, '-')}`,
        title_en: titleEn,
        title_cn: titleCn,
        patent_no: patentNo,
        country_code: countryCode,
        country_name: countryName,
        thumbnail_url: thumbnailUrl,
        thumbnail_unavailable_reason: thumbnailUrl ? undefined : '无法获取专利图片',
        risk_tags: riskTags,
      };

      // 构建详情视图
      const detailView: DesignPatentDetailView = {
        status_badge: status,
        visual_comparison: {
          user_upload_crop: '', // 由调用方填充
          patent_drawing: images[0] || '',
          patent_drawing_unavailable_reason: images[0] ? undefined : '无法获取专利图纸',
          similarity_score: 0, // 由 AI 分析填充
        },
        timeline: this.buildTimeline(dates),
        classification_info: classification,
        people,
        all_drawings: images,
      };

      return {
        card_view: cardView,
        detail_view: detailView,
        raw_data: {
          url,
          source,
          extractedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error(`[DesignPatentExtractor] 提取失败:`, error);
      return null;
    }
  }


  // ============================================================================
  // Private Extraction Methods
  // ============================================================================

  /**
   * 提取专利号
   */
  private extractPatentNo(markdown: string, url: string): string | null {
    // 首先尝试从 URL 提取
    const urlMatch = url.match(/patent\/([A-Z]{2,3}[DS]?\d+[A-Z]?\d*S?\d*)/i);
    if (urlMatch) {
      return urlMatch[1].toUpperCase();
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
   * 提取国家代码
   */
  private extractCountryCode(patentNo: string, url: string): string {
    // 从专利号前缀提取
    const prefixMatch = patentNo.match(/^([A-Z]{2})/i);
    if (prefixMatch) {
      return prefixMatch[1].toUpperCase();
    }

    // 从 URL 域名推断
    if (url.includes('uspto.gov') || url.includes('patents.google.com')) {
      return 'US';
    }
    if (url.includes('espacenet.com')) {
      return 'EP';
    }
    if (url.includes('wipo.int')) {
      return 'WO';
    }

    return 'US'; // 默认美国
  }

  /**
   * 提取标题（中英文）
   */
  private extractTitles(markdown: string): { titleEn: string; titleCn: string } {
    let titleEn = '';
    let titleCn = '';

    // 尝试提取英文标题
    const titlePatterns = [
      /Title[:\s]+([^\n]+)/i,
      /Design\s+for[:\s]+([^\n]+)/i,
      /^#\s+([^\n]+)/m,
      /Patent\s+Title[:\s]+([^\n]+)/i,
    ];

    for (const pattern of titlePatterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        titleEn = match[1].trim();
        break;
      }
    }

    // 尝试提取中文标题
    const cnTitlePatterns = [
      /名称[：:]\s*([^\n]+)/,
      /标题[：:]\s*([^\n]+)/,
      /发明名称[：:]\s*([^\n]+)/,
    ];

    for (const pattern of cnTitlePatterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        titleCn = match[1].trim();
        break;
      }
    }

    // 如果没有中文标题，使用英文标题
    if (!titleCn && titleEn) {
      titleCn = titleEn;
    }
    if (!titleEn && titleCn) {
      titleEn = titleCn;
    }

    return { titleEn: titleEn || 'Unknown Design', titleCn: titleCn || '未知设计' };
  }

  /**
   * 提取专利图片 URL
   */
  private extractPatentImages(images: string[], markdown: string, source: string): string[] {
    const validImages: string[] = [];
    const seenUrls = new Set<string>();

    // 获取专利图片规则
    const patentRules = IMAGE_EXTRACTION_RULES.patent;

    // 从 images 数组中筛选有效的专利图片
    for (const img of images) {
      if (seenUrls.has(img)) continue;

      // 检查是否匹配专利图片模式
      if (this.isValidPatentImage(img)) {
        seenUrls.add(img);
        validImages.push(img);
      }
    }

    // 从 markdown 中提取额外的图片 URL
    for (const [domain, rule] of Object.entries(patentRules)) {
      const matches = markdown.matchAll(rule.pattern);
      for (const match of matches) {
        const url = match[0];
        if (!seenUrls.has(url)) {
          seenUrls.add(url);
          validImages.push(url);
        }
      }
    }

    return validImages;
  }

  /**
   * 检查是否是有效的专利图片
   */
  private isValidPatentImage(url: string): boolean {
    // 排除无关图片
    const excludePatterns = [
      /logo/i, /icon/i, /favicon/i, /sprite/i, /nav-/i, /badge/i, /button/i,
      /banner/i, /ad-/i, /promo/i, /placeholder/i,
      /arrow/i, /chevron/i, /close/i, /search/i, /menu/i,
      /justatic\.com/i, /images\/G\//i, /images\/S\//i,
    ];

    for (const pattern of excludePatterns) {
      if (pattern.test(url)) {
        return false;
      }
    }

    // 检查是否匹配专利图片域名
    const validDomains = [
      'patentimages.storage.googleapis.com',
      'patents.justia.com',
      'pdfpiw.uspto.gov',
      'worldwide.espacenet.com',
      'lens.org',
      'freepatentsonline.com',
    ];

    return validDomains.some(domain => url.includes(domain));
  }

  /**
   * 提取日期信息
   */
  private extractDates(markdown: string): Record<string, string | null> {
    const dates: Record<string, string | null> = {
      application_date: null,
      grant_date: null,
      expiry_date: null,
      publication_date: null,
    };

    // 申请日
    const appDatePatterns = [
      /Application\s+Date[:\s]+([^\n]+)/i,
      /Filed[:\s]+([^\n]+)/i,
      /申请日[：:]\s*([^\n]+)/,
    ];
    dates.application_date = this.extractDateFromPatterns(markdown, appDatePatterns);

    // 授权日
    const grantDatePatterns = [
      /Grant\s+Date[:\s]+([^\n]+)/i,
      /Granted[:\s]+([^\n]+)/i,
      /Issue\s+Date[:\s]+([^\n]+)/i,
      /授权日[：:]\s*([^\n]+)/,
    ];
    dates.grant_date = this.extractDateFromPatterns(markdown, grantDatePatterns);

    // 到期日
    const expiryDatePatterns = [
      /Expir[ey]\s+Date[:\s]+([^\n]+)/i,
      /Expires[:\s]+([^\n]+)/i,
      /到期日[：:]\s*([^\n]+)/,
    ];
    dates.expiry_date = this.extractDateFromPatterns(markdown, expiryDatePatterns);

    // 公开日
    const pubDatePatterns = [
      /Publication\s+Date[:\s]+([^\n]+)/i,
      /Published[:\s]+([^\n]+)/i,
      /公开日[：:]\s*([^\n]+)/,
    ];
    dates.publication_date = this.extractDateFromPatterns(markdown, pubDatePatterns);

    return dates;
  }

  /**
   * 从模式列表中提取日期
   */
  private extractDateFromPatterns(markdown: string, patterns: RegExp[]): string | null {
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
    return null;
  }

  /**
   * 标准化日期格式为 ISO
   */
  private normalizeDate(dateStr: string): string | null {
    // 已经是 ISO 格式
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr;
    }

    // 尝试解析各种格式
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }

    return null;
  }


  /**
   * 提取洛迦诺分类信息
   */
  private extractClassification(markdown: string, countryCode: string): ClassificationInfo {
    let classCode = '';
    let subClassCode = '';

    // 尝试提取洛迦诺分类
    for (const pattern of LOCARNO_PATTERNS) {
      const match = markdown.match(pattern);
      if (match) {
        classCode = match[1];
        subClassCode = match[2] || '01';
        break;
      }
    }

    // 获取分类描述
    const classDesc = classCode ? (LOCARNO_CLASSES[classCode] || '未知分类') : '未知分类';
    const fullClassCode = classCode && subClassCode ? `${classCode}-${subClassCode}` : '';

    return {
      type: '外观设计',
      jurisdiction: COUNTRY_NAMES[countryCode] || countryCode,
      class_code: fullClassCode,
      class_desc: classDesc,
      sub_class_desc: '', // 子分类描述需要更详细的数据
    };
  }

  /**
   * 提取人员信息
   */
  private extractPeople(markdown: string): People {
    const people: People = {
      assignee: [],
      applicant: [],
    };

    // 提取受让人/专利权人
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
        people.assignee.push(...names);
      }
    }

    // 提取申请人
    const applicantPatterns = [
      /Applicant[s]?[:\s]+([^\n]+)/gi,
      /Inventor[s]?[:\s]+([^\n]+)/gi,
      /申请人[：:]\s*([^\n]+)/g,
      /发明人[：:]\s*([^\n]+)/g,
    ];

    for (const pattern of applicantPatterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        const names = this.parseNames(match[1]);
        people.applicant.push(...names);
      }
    }

    // 去重
    people.assignee = [...new Set(people.assignee)];
    people.applicant = [...new Set(people.applicant)];

    return people;
  }

  /**
   * 解析人名列表
   */
  private parseNames(text: string): string[] {
    // 按常见分隔符分割
    const names = text
      .split(/[,;、]/)
      .map(name => name.trim())
      .filter(name => name.length > 0 && name.length < 100);

    return names;
  }

  /**
   * 提取专利状态
   */
  private extractStatus(markdown: string, dates: Record<string, string | null>): { label: string; color: string } {
    // 检查是否已过期
    if (dates.expiry_date) {
      const expiryDate = new Date(dates.expiry_date);
      if (expiryDate < new Date()) {
        return PATENT_STATUS['expired'];
      }
    }

    // 从内容中提取状态
    const statusPatterns = [
      { pattern: /Status[:\s]+(Active|Valid|Granted)/i, status: 'active' },
      { pattern: /Status[:\s]+(Expired)/i, status: 'expired' },
      { pattern: /Status[:\s]+(Pending|Application)/i, status: 'pending' },
      { pattern: /Status[:\s]+(Abandoned|Withdrawn)/i, status: 'abandoned' },
      { pattern: /有效/i, status: 'active' },
      { pattern: /已过期/i, status: 'expired' },
      { pattern: /待审/i, status: 'pending' },
    ];

    for (const { pattern, status } of statusPatterns) {
      if (pattern.test(markdown)) {
        return PATENT_STATUS[status];
      }
    }

    // 如果有授权日，默认为有效
    if (dates.grant_date) {
      return PATENT_STATUS['active'];
    }

    return PATENT_STATUS['unknown'];
  }

  /**
   * 生成风险标签
   */
  private generateRiskTags(status: { label: string; color: string }, dates: Record<string, string | null>): RiskTag[] {
    const tags: RiskTag[] = [];

    // 根据状态添加标签
    if (status.label === '有效' || status.label === '已授权') {
      tags.push({
        label: '有效专利',
        level: 'HIGH',
        color: 'orange',
      });
    } else if (status.label === '已过期') {
      tags.push({
        label: '已过期',
        level: 'LOW',
        color: 'green',
      });
    }

    // 检查到期时间
    if (dates.expiry_date) {
      const expiryDate = new Date(dates.expiry_date);
      const now = new Date();
      const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      if (daysUntilExpiry > 0 && daysUntilExpiry <= 365) {
        tags.push({
          label: '即将到期',
          level: 'MEDIUM',
          color: 'yellow',
        });
      } else if (daysUntilExpiry > 365 * 10) {
        tags.push({
          label: '长期有效',
          level: 'HIGH',
          color: 'orange',
        });
      }
    }

    return tags;
  }

  /**
   * 构建时间轴
   */
  private buildTimeline(dates: Record<string, string | null>): TimelineItem[] {
    const timeline: TimelineItem[] = [];
    const now = new Date();
    let step = 1;

    // 申请日
    if (dates.application_date) {
      timeline.push({
        date: dates.application_date,
        title: '申请日',
        sub_info: 'Application Date',
        is_highlight: false,
        status: 'completed',
        step: step++,
      });
    }

    // 公开日
    if (dates.publication_date) {
      timeline.push({
        date: dates.publication_date,
        title: '公开日',
        sub_info: 'Publication Date',
        is_highlight: false,
        status: 'completed',
        step: step++,
      });
    }

    // 授权日
    if (dates.grant_date) {
      timeline.push({
        date: dates.grant_date,
        title: '授权日',
        sub_info: 'Grant Date',
        is_highlight: true,
        status: 'completed',
        step: step++,
      });
    }

    // 到期日
    if (dates.expiry_date) {
      const expiryDate = new Date(dates.expiry_date);
      const isFuture = expiryDate > now;
      const daysRemaining = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      timeline.push({
        date: dates.expiry_date,
        title: '到期日',
        sub_info: isFuture ? `剩余 ${daysRemaining} 天` : '已过期',
        is_highlight: false,
        is_future: isFuture,
        status: isFuture ? 'future' : 'completed',
        step: step++,
      });
    }

    return timeline;
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const designPatentExtractor = new DesignPatentExtractor();
