/**
 * InventionPatentExtractor - 发明专利数据提取器
 * 
 * 从详情页内容中提取发明专利的结构化数据
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 2.2, 2.3, 2.4
 */

import { DetailPageContent } from '../services/searchCrawler';
import { LOCARNO_CLASSES, IMAGE_EXTRACTION_RULES } from '../config/dataSources';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 发明专利卡片视图
 */
export interface InventionPatentCardView {
  id: string;
  patent_no: string;
  country_code: string;
  country_name: string;
  title: string;
  thumbnail_url: string;
  thumbnail_unavailable_reason?: string;
  risk_tag: string;
}

/**
 * 权利要求项
 */
export interface ClaimItem {
  index: number;
  text: string;
}

/**
 * 说明书段落
 */
export interface DescriptionSection {
  section_title: string;
  content: string;
  is_risk_highlight: boolean;
  risk_reason?: string;
}

/**
 * 时间轴项
 */
export interface TimelineItem {
  date: string;
  title: string;
  status: 'completed' | 'current' | 'future';
  is_future?: boolean;
}

/**
 * 发明专利详情视图
 */
export interface InventionPatentDetailView {
  header: {
    status_badge: { label: string; color: string };
    patent_no: string;
    title: string;
  };
  tabs: {
    abstract: {
      text_en: string;
      text_cn: string;
      main_drawing: string;
    };
    drawings: string[];
    claims: ClaimItem[];
    description_full_text: DescriptionSection[];
  };
  timeline: TimelineItem[];
  links: {
    source_url: string;
    pdf_url: string;
  };
}

/**
 * 发明专利提取结果
 */
export interface InventionPatentResult {
  card_view: InventionPatentCardView;
  detail_view: InventionPatentDetailView;
  raw_data?: Record<string, unknown>;
}

// ============================================================================
// Constants
// ============================================================================

const COUNTRY_NAMES: Record<string, string> = {
  'US': '美国', 'DE': '德国', 'EU': '欧盟', 'CN': '中国',
  'JP': '日本', 'KR': '韩国', 'GB': '英国', 'FR': '法国', 'CA': '加拿大',
  'AU': '澳大利亚', 'WO': '国际', 'EP': '欧洲专利',
};

const PATENT_STATUS: Record<string, { label: string; color: string }> = {
  'active': { label: '有效', color: 'green' },
  'expired': { label: '已过期', color: 'gray' },
  'pending': { label: '待审', color: 'yellow' },
  'unknown': { label: '未知', color: 'gray' },
};

// ============================================================================
// Extraction Patterns
// ============================================================================

const PATENT_NO_PATTERNS = [
  /\b(US\d{7,10}[AB]\d?)\b/i,
  /\b(CN\d{9,12}[AB]?)\b/i,
  /\b(EP\d{7,10}[AB]?\d?)\b/i,
  /\b(WO\d{10,13}[AB]?\d?)\b/i,
  /\b(JP\d{10,13}[AB]?)\b/i,
  /\b(KR\d{9,12}[AB]?\d?)\b/i,
  /patent\/([A-Z]{2}\d+[A-Z]?\d*)/i,
];

// ============================================================================
// InventionPatentExtractor Class
// ============================================================================

export class InventionPatentExtractor {
  /**
   * 从详情页内容提取发明专利数据
   */
  async extract(content: DetailPageContent): Promise<InventionPatentResult | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[InventionPatentExtractor] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;
      const source = content.source;

      // 提取专利号
      const patentNo = this.extractPatentNo(markdown, url);
      if (!patentNo) {
        console.warn(`[InventionPatentExtractor] 无法提取专利号: ${url}`);
        return null;
      }

      // 提取国家代码
      const countryCode = this.extractCountryCode(patentNo);
      const countryName = COUNTRY_NAMES[countryCode] || countryCode;

      // 提取标题
      const title = this.extractTitle(markdown);

      // 提取摘要
      const { abstractEn, abstractCn } = this.extractAbstracts(markdown);

      // 提取图片
      const images = this.extractPatentImages(content.images, markdown);
      const thumbnailUrl = images[0] || '';

      // 提取日期
      const dates = this.extractDates(markdown);

      // 提取权利要求
      const claims = this.extractClaims(markdown);

      // 提取说明书
      const descriptionSections = this.extractDescription(markdown);

      // 提取状态
      const status = this.extractStatus(markdown, dates);

      // 生成风险标签
      const riskTag = this.generateRiskTag(status, claims.length);

      // 构建卡片视图
      const cardView: InventionPatentCardView = {
        id: `invention-${patentNo.replace(/[^a-zA-Z0-9]/g, '-')}`,
        patent_no: patentNo,
        country_code: countryCode,
        country_name: countryName,
        title,
        thumbnail_url: thumbnailUrl,
        thumbnail_unavailable_reason: thumbnailUrl ? undefined : '无法获取专利图片',
        risk_tag: riskTag,
      };

      // 构建详情视图
      const detailView: InventionPatentDetailView = {
        header: {
          status_badge: status,
          patent_no: patentNo,
          title,
        },
        tabs: {
          abstract: {
            text_en: abstractEn,
            text_cn: abstractCn,
            main_drawing: images[0] || '',
          },
          drawings: images,
          claims,
          description_full_text: descriptionSections,
        },
        timeline: this.buildTimeline(dates),
        links: {
          source_url: url,
          pdf_url: this.buildPdfUrl(patentNo, source),
        },
      };

      return {
        card_view: cardView,
        detail_view: detailView,
        raw_data: { url, source, extractedAt: new Date().toISOString() },
      };
    } catch (error) {
      console.error(`[InventionPatentExtractor] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Private Extraction Methods
  // ============================================================================

  private extractPatentNo(markdown: string, url: string): string | null {
    const urlMatch = url.match(/patent\/([A-Z]{2,3}\d+[A-Z]?\d*)/i);
    if (urlMatch) return urlMatch[1].toUpperCase();

    for (const pattern of PATENT_NO_PATTERNS) {
      const match = markdown.match(pattern);
      if (match) return match[1].toUpperCase();
    }
    return null;
  }

  private extractCountryCode(patentNo: string): string {
    const prefixMatch = patentNo.match(/^([A-Z]{2})/i);
    return prefixMatch ? prefixMatch[1].toUpperCase() : 'US';
  }

  private extractTitle(markdown: string): string {
    const titlePatterns = [
      /Title[:\s]+([^\n]+)/i,
      /Invention\s+Title[:\s]+([^\n]+)/i,
      /^#\s+([^\n]+)/m,
      /发明名称[：:]\s*([^\n]+)/,
    ];

    for (const pattern of titlePatterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }
    return 'Unknown Invention';
  }

  private extractAbstracts(markdown: string): { abstractEn: string; abstractCn: string } {
    let abstractEn = '';
    let abstractCn = '';

    // 英文摘要
    const enPatterns = [
      /Abstract[:\s]+([^\n]+(?:\n(?![A-Z][a-z]+:)[^\n]+)*)/i,
      /\*\*Abstract\*\*[:\s]+([^\n]+(?:\n(?!\*\*)[^\n]+)*)/i,
    ];
    for (const pattern of enPatterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        abstractEn = match[1].trim().substring(0, 3000);
        break;
      }
    }

    // 中文摘要
    const cnPatterns = [
      /摘要[：:]\s*([^\n]+(?:\n(?![一-龥]+[：:])[^\n]+)*)/,
      /说明书摘要[：:]\s*([^\n]+(?:\n(?![一-龥]+[：:])[^\n]+)*)/,
    ];
    for (const pattern of cnPatterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        abstractCn = match[1].trim().substring(0, 3000);
        break;
      }
    }

    return { abstractEn, abstractCn };
  }

  private extractPatentImages(images: string[], markdown: string): string[] {
    const validImages: string[] = [];
    const seenUrls = new Set<string>();

    const patentRules = IMAGE_EXTRACTION_RULES.patent;

    for (const img of images) {
      if (seenUrls.has(img)) continue;
      if (this.isValidPatentImage(img)) {
        seenUrls.add(img);
        validImages.push(img);
      }
    }

    for (const [, rule] of Object.entries(patentRules)) {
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

  private isValidPatentImage(url: string): boolean {
    const excludePatterns = [
      /logo/i, /icon/i, /favicon/i, /banner/i, /ad-/i,
      /arrow/i, /chevron/i, /menu/i, /button/i,
    ];
    for (const pattern of excludePatterns) {
      if (pattern.test(url)) return false;
    }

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

  private extractDates(markdown: string): Record<string, string | null> {
    const dates: Record<string, string | null> = {
      application_date: null,
      grant_date: null,
      expiry_date: null,
      publication_date: null,
      priority_date: null,
    };

    const datePatterns: Record<string, RegExp[]> = {
      application_date: [/Application\s+Date[:\s]+([^\n]+)/i, /Filed[:\s]+([^\n]+)/i, /申请日[：:]\s*([^\n]+)/],
      grant_date: [/Grant\s+Date[:\s]+([^\n]+)/i, /Issue\s+Date[:\s]+([^\n]+)/i, /授权日[：:]\s*([^\n]+)/],
      expiry_date: [/Expir[ey]\s+Date[:\s]+([^\n]+)/i, /到期日[：:]\s*([^\n]+)/],
      publication_date: [/Publication\s+Date[:\s]+([^\n]+)/i, /公开日[：:]\s*([^\n]+)/],
      priority_date: [/Priority\s+Date[:\s]+([^\n]+)/i, /优先权日[：:]\s*([^\n]+)/],
    };

    for (const [key, patterns] of Object.entries(datePatterns)) {
      for (const pattern of patterns) {
        const match = markdown.match(pattern);
        if (match && match[1]) {
          const normalized = this.normalizeDate(match[1].trim());
          if (normalized) {
            dates[key] = normalized;
            break;
          }
        }
      }
    }

    return dates;
  }

  private normalizeDate(dateStr: string): string | null {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) return date.toISOString().split('T')[0];
    return null;
  }

  private extractClaims(markdown: string): ClaimItem[] {
    const claims: ClaimItem[] = [];

    // 尝试提取权利要求部分
    const claimsSection = markdown.match(/Claims?[:\s]+([\s\S]*?)(?=Description|说明书|$)/i);
    if (!claimsSection) return claims;

    const claimsText = claimsSection[1];
    
    // 匹配编号的权利要求
    const claimPatterns = [
      /(\d+)\.\s+([^0-9\n][^\n]*(?:\n(?!\d+\.)[^\n]+)*)/g,
      /Claim\s+(\d+)[:\s]+([^\n]+(?:\n(?!Claim)[^\n]+)*)/gi,
    ];

    for (const pattern of claimPatterns) {
      const matches = claimsText.matchAll(pattern);
      for (const match of matches) {
        const index = parseInt(match[1], 10);
        const text = match[2].trim();
        if (text.length > 10 && !claims.some(c => c.index === index)) {
          claims.push({ index, text: text.substring(0, 2000) });
        }
      }
    }

    return claims.sort((a, b) => a.index - b.index);
  }

  private extractDescription(markdown: string): DescriptionSection[] {
    const sections: DescriptionSection[] = [];

    // 常见的说明书章节标题
    const sectionTitles = [
      { pattern: /Technical\s+Field[:\s]+([\s\S]*?)(?=Background|Prior\s+Art|Summary|$)/i, title: '技术领域' },
      { pattern: /Background[:\s]+([\s\S]*?)(?=Summary|Detailed|$)/i, title: '背景技术' },
      { pattern: /Summary[:\s]+([\s\S]*?)(?=Detailed|Description|$)/i, title: '发明内容' },
      { pattern: /Detailed\s+Description[:\s]+([\s\S]*?)(?=Claims|$)/i, title: '具体实施方式' },
      { pattern: /技术领域[：:]\s*([\s\S]*?)(?=背景技术|发明内容|$)/, title: '技术领域' },
      { pattern: /背景技术[：:]\s*([\s\S]*?)(?=发明内容|具体实施方式|$)/, title: '背景技术' },
      { pattern: /发明内容[：:]\s*([\s\S]*?)(?=具体实施方式|附图说明|$)/, title: '发明内容' },
      { pattern: /具体实施方式[：:]\s*([\s\S]*?)(?=权利要求|$)/, title: '具体实施方式' },
    ];

    for (const { pattern, title } of sectionTitles) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        const content = match[1].trim().substring(0, 5000);
        sections.push({
          section_title: title,
          content,
          is_risk_highlight: this.containsRiskKeywords(content),
          risk_reason: this.containsRiskKeywords(content) ? '包含潜在风险关键词' : undefined,
        });
      }
    }

    return sections;
  }

  private containsRiskKeywords(text: string): boolean {
    const riskKeywords = [
      /侵权/i, /infring/i, /violation/i, /prohibited/i,
      /专有/i, /exclusive/i, /proprietary/i,
    ];
    return riskKeywords.some(pattern => pattern.test(text));
  }

  private extractStatus(markdown: string, dates: Record<string, string | null>): { label: string; color: string } {
    if (dates.expiry_date) {
      const expiryDate = new Date(dates.expiry_date);
      if (expiryDate < new Date()) return PATENT_STATUS['expired'];
    }

    const statusPatterns = [
      { pattern: /Status[:\s]+(Active|Valid|Granted)/i, status: 'active' },
      { pattern: /Status[:\s]+(Expired)/i, status: 'expired' },
      { pattern: /Status[:\s]+(Pending)/i, status: 'pending' },
      { pattern: /有效/i, status: 'active' },
      { pattern: /已过期/i, status: 'expired' },
    ];

    for (const { pattern, status } of statusPatterns) {
      if (pattern.test(markdown)) return PATENT_STATUS[status];
    }

    if (dates.grant_date) return PATENT_STATUS['active'];
    return PATENT_STATUS['unknown'];
  }

  private generateRiskTag(status: { label: string }, claimsCount: number): string {
    if (status.label === '已过期') return '已过期';
    if (claimsCount > 20) return '权利要求多';
    if (status.label === '有效') return '有效专利';
    return '待评估';
  }

  private buildTimeline(dates: Record<string, string | null>): TimelineItem[] {
    const timeline: TimelineItem[] = [];
    const now = new Date();

    if (dates.priority_date) {
      timeline.push({ date: dates.priority_date, title: '优先权日', status: 'completed' });
    }
    if (dates.application_date) {
      timeline.push({ date: dates.application_date, title: '申请日', status: 'completed' });
    }
    if (dates.publication_date) {
      timeline.push({ date: dates.publication_date, title: '公开日', status: 'completed' });
    }
    if (dates.grant_date) {
      timeline.push({ date: dates.grant_date, title: '授权日', status: 'completed' });
    }
    if (dates.expiry_date) {
      const expiryDate = new Date(dates.expiry_date);
      timeline.push({
        date: dates.expiry_date,
        title: '到期日',
        status: expiryDate > now ? 'future' : 'completed',
        is_future: expiryDate > now,
      });
    }

    return timeline;
  }

  private buildPdfUrl(patentNo: string, source: string): string {
    if (patentNo.startsWith('US')) {
      return `https://pdfpiw.uspto.gov/.piw?docid=${patentNo}`;
    }
    if (source.includes('google')) {
      return `https://patents.google.com/patent/${patentNo}/en?download=true`;
    }
    return '';
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const inventionPatentExtractor = new InventionPatentExtractor();
