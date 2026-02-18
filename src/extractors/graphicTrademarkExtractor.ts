/**
 * GraphicTrademarkExtractor - 图形商标数据提取器
 * 
 * 从详情页内容中提取图形商标的结构化数据
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 3.2, 3.3
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 管辖区信息
 */
export interface Jurisdiction {
  code: string;
  name: string;
  flag: string;
}

/**
 * 风险标签
 */
export interface RiskTag {
  label: string;
  is_flagged: boolean;
}

/**
 * 图形商标卡片视图
 */
export interface GraphicTrademarkCardView {
  id: string;
  brand_name: string;
  logo_url: string;
  logo_unavailable_reason?: string;
  owner: string;
  reg_no: string;
  jurisdiction: Jurisdiction;
  risk_tag: RiskTag;
}

/**
 * 智能摘要项
 */
export interface SummaryItem {
  flag: string;
  text: string;
}

/**
 * 详情字段
 */
export interface DetailField {
  label: string;
  value: string;
  copyable?: boolean;
  tag_color?: string;
}

/**
 * 时间轴项
 */
export interface TimelineItem {
  date: string;
  title: string;
  sub_info: string;
  is_highlight?: boolean;
}

/**
 * 图形商标详情视图
 */
export interface GraphicTrademarkDetailView {
  header: { title: string };
  intelligent_summary: {
    status_text: string;
    items: SummaryItem[];
  };
  fields: DetailField[];
  timeline: TimelineItem[];
}

/**
 * 图形商标提取结果
 */
export interface GraphicTrademarkResult {
  card_view: GraphicTrademarkCardView;
  detail_view: GraphicTrademarkDetailView;
  raw_data?: Record<string, unknown>;
}

// ============================================================================
// Constants
// ============================================================================

const COUNTRY_FLAGS: Record<string, string> = {
  'US': '🇺🇸', 'CN': '🇨🇳', 'EU': '🇪🇺', 'GB': '🇬🇧', 'DE': '🇩🇪',
  'FR': '🇫🇷', 'JP': '🇯🇵', 'KR': '🇰🇷', 'CA': '🇨🇦', 'AU': '🇦🇺',
  'IN': '🇮🇳', 'BR': '🇧🇷', 'MX': '🇲🇽', 'IT': '🇮🇹', 'ES': '🇪🇸',
};

const COUNTRY_NAMES: Record<string, string> = {
  'US': '美国', 'CN': '中国', 'EU': '欧盟', 'GB': '英国', 'DE': '德国',
  'FR': '法国', 'JP': '日本', 'KR': '韩国', 'CA': '加拿大', 'AU': '澳大利亚',
  'IN': '印度', 'BR': '巴西', 'MX': '墨西哥', 'IT': '意大利', 'ES': '西班牙',
};

const NICE_CLASS_NAMES: Record<string, string> = {
  '01': '化学原料', '02': '颜料油漆', '03': '日化用品', '04': '燃料油脂',
  '05': '医药', '06': '金属材料', '07': '机械设备', '08': '手工器械',
  '09': '科学仪器', '10': '医疗器械', '11': '灯具空调', '12': '运输工具',
  '14': '珠宝钟表', '18': '皮革皮具', '25': '服装鞋帽', '28': '健身器材',
  '35': '广告销售', '41': '教育娱乐', '42': '科技服务', '43': '餐饮住宿',
};

// ============================================================================
// GraphicTrademarkExtractor Class
// ============================================================================

export class GraphicTrademarkExtractor {
  /**
   * 从详情页内容提取图形商标数据
   */
  async extract(content: DetailPageContent): Promise<GraphicTrademarkResult | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[GraphicTrademarkExtractor] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;
      const source = content.source;

      // 提取品牌名称
      const brandName = this.extractBrandName(markdown);
      if (!brandName) {
        console.warn(`[GraphicTrademarkExtractor] 无法提取品牌名称: ${url}`);
        return null;
      }

      // 提取注册号
      const regNo = this.extractRegNo(markdown, url);

      // 提取所有人
      const owner = this.extractOwner(markdown);

      // 提取管辖区
      const jurisdiction = this.extractJurisdiction(markdown, url);

      // 提取 Logo URL
      const logoUrl = this.extractLogoUrl(content.images, markdown, source);

      // 提取尼斯分类
      const niceClasses = this.extractNiceClasses(markdown);

      // 提取状态
      const status = this.extractStatus(markdown);

      // 提取日期
      const dates = this.extractDates(markdown);

      // 生成风险标签
      const riskTag = this.generateRiskTag(status, dates);

      // 构建卡片视图
      const cardView: GraphicTrademarkCardView = {
        id: `trademark-${regNo || brandName.replace(/\s+/g, '-')}`,
        brand_name: brandName,
        logo_url: logoUrl || '',
        logo_unavailable_reason: logoUrl ? undefined : '无法获取商标图片',
        owner,
        reg_no: regNo || '',
        jurisdiction,
        risk_tag: riskTag,
      };

      // 构建详情视图
      const detailView: GraphicTrademarkDetailView = {
        header: { title: brandName },
        intelligent_summary: this.buildIntelligentSummary(status, niceClasses, jurisdiction),
        fields: this.buildFields(regNo, owner, niceClasses, status, dates),
        timeline: this.buildTimeline(dates),
      };

      return {
        card_view: cardView,
        detail_view: detailView,
        raw_data: { url, source, extractedAt: new Date().toISOString() },
      };
    } catch (error) {
      console.error(`[GraphicTrademarkExtractor] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Private Extraction Methods
  // ============================================================================

  private extractBrandName(markdown: string): string | null {
    const patterns = [
      /Mark[:\s]+([^\n]+)/i,
      /Brand[:\s]+([^\n]+)/i,
      /Trademark[:\s]+([^\n]+)/i,
      /商标名称[：:]\s*([^\n]+)/,
      /^#\s+([^\n]+)/m,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }
    return null;
  }

  private extractRegNo(markdown: string, url: string): string | null {
    // 从 URL 提取
    const urlMatch = url.match(/(\d{8,})/);
    if (urlMatch) return urlMatch[1];

    // 从内容提取
    const patterns = [
      /Registration\s+No\.?[:\s]+([^\n]+)/i,
      /Reg\.?\s+No\.?[:\s]+([^\n]+)/i,
      /Serial\s+No\.?[:\s]+([^\n]+)/i,
      /注册号[：:]\s*([^\n]+)/,
      /申请号[：:]\s*([^\n]+)/,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) {
        const num = match[1].trim().replace(/[^\d]/g, '');
        if (num.length >= 6) return num;
      }
    }
    return null;
  }

  private extractOwner(markdown: string): string {
    const patterns = [
      /Owner[:\s]+([^\n]+)/i,
      /Registrant[:\s]+([^\n]+)/i,
      /Applicant[:\s]+([^\n]+)/i,
      /所有人[：:]\s*([^\n]+)/,
      /申请人[：:]\s*([^\n]+)/,
      /注册人[：:]\s*([^\n]+)/,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }
    return 'Unknown';
  }

  private extractJurisdiction(markdown: string, url: string): Jurisdiction {
    let code = 'US';

    // 从 URL 推断
    if (url.includes('euipo.europa.eu')) code = 'EU';
    else if (url.includes('wipo.int')) code = 'WO';
    else if (url.includes('trademarkia.com')) code = 'US';
    else if (url.includes('justia.com')) code = 'US';

    // 从内容提取
    const patterns = [
      /Country[:\s]+([A-Z]{2})/i,
      /Jurisdiction[:\s]+([A-Z]{2})/i,
      /国家[：:]\s*([A-Z]{2})/,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1]) {
        code = match[1].toUpperCase();
        break;
      }
    }

    return {
      code,
      name: COUNTRY_NAMES[code] || code,
      flag: COUNTRY_FLAGS[code] || '🏳️',
    };
  }

  private extractLogoUrl(images: string[], markdown: string, source: string): string | null {
    // 从 images 数组筛选商标图片
    for (const img of images) {
      if (this.isValidTrademarkImage(img)) return img;
    }

    // 从 markdown 提取
    const patterns = [
      /https?:\/\/static\.trademarkia\.com\/[^\s"'<>]+/gi,
      /https?:\/\/trademarks\.justia\.com\/media\/[^\s"'<>]+/gi,
      /https?:\/\/euipo\.europa\.eu\/[^\s"'<>]+\.(png|jpg|gif)/gi,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match) return match[0];
    }

    return null;
  }

  private isValidTrademarkImage(url: string): boolean {
    const excludePatterns = [/logo/i, /icon/i, /banner/i, /ad/i, /nav/i];
    for (const pattern of excludePatterns) {
      if (pattern.test(url)) return false;
    }

    const validDomains = [
      'static.trademarkia.com',
      'trademarks.justia.com',
      'euipo.europa.eu',
      'wipo.int',
    ];
    return validDomains.some(domain => url.includes(domain));
  }

  private extractNiceClasses(markdown: string): string[] {
    const classes: string[] = [];
    const patterns = [
      /Class(?:es)?[:\s]+(\d+(?:[,\s]+\d+)*)/gi,
      /Nice\s+Class(?:es)?[:\s]+(\d+(?:[,\s]+\d+)*)/gi,
      /尼斯分类[：:]\s*(\d+(?:[,\s，、]+\d+)*)/g,
      /类别[：:]\s*(\d+(?:[,\s，、]+\d+)*)/g,
    ];

    for (const pattern of patterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        const nums = match[1].split(/[,\s，、]+/).filter(n => /^\d+$/.test(n));
        classes.push(...nums);
      }
    }

    return [...new Set(classes)].sort((a, b) => parseInt(a) - parseInt(b));
  }

  private extractStatus(markdown: string): string {
    const statusPatterns = [
      { pattern: /Status[:\s]+(Registered|Active)/i, status: '已注册' },
      { pattern: /Status[:\s]+(Pending|Application)/i, status: '待审' },
      { pattern: /Status[:\s]+(Expired|Dead|Cancelled)/i, status: '已失效' },
      { pattern: /Status[:\s]+(Opposed|Opposition)/i, status: '异议中' },
      { pattern: /已注册/i, status: '已注册' },
      { pattern: /待审/i, status: '待审' },
      { pattern: /已失效/i, status: '已失效' },
    ];

    for (const { pattern, status } of statusPatterns) {
      if (pattern.test(markdown)) return status;
    }
    return '未知';
  }

  private extractDates(markdown: string): Record<string, string | null> {
    const dates: Record<string, string | null> = {
      application_date: null,
      publication_date: null,
      registration_date: null,
    };

    const datePatterns: Record<string, RegExp[]> = {
      application_date: [/Filed[:\s]+([^\n]+)/i, /Application\s+Date[:\s]+([^\n]+)/i, /申请日[：:]\s*([^\n]+)/],
      publication_date: [/Published[:\s]+([^\n]+)/i, /Publication\s+Date[:\s]+([^\n]+)/i, /公告日[：:]\s*([^\n]+)/],
      registration_date: [/Registered[:\s]+([^\n]+)/i, /Registration\s+Date[:\s]+([^\n]+)/i, /注册日[：:]\s*([^\n]+)/],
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

  private generateRiskTag(status: string, dates: Record<string, string | null>): RiskTag {
    if (status === '已注册') {
      return { label: '已注册商标', is_flagged: true };
    }
    if (status === '待审') {
      return { label: '申请中', is_flagged: false };
    }
    if (status === '已失效') {
      return { label: '已失效', is_flagged: false };
    }
    return { label: '待评估', is_flagged: false };
  }

  private buildIntelligentSummary(
    status: string,
    niceClasses: string[],
    jurisdiction: Jurisdiction
  ): { status_text: string; items: SummaryItem[] } {
    const items: SummaryItem[] = [];

    items.push({ flag: jurisdiction.flag, text: `${jurisdiction.name}商标` });

    if (status === '已注册') {
      items.push({ flag: '✅', text: '已注册有效' });
    } else if (status === '待审') {
      items.push({ flag: '⏳', text: '申请审核中' });
    } else if (status === '已失效') {
      items.push({ flag: '❌', text: '商标已失效' });
    }

    if (niceClasses.length > 0) {
      const classNames = niceClasses
        .slice(0, 3)
        .map(c => NICE_CLASS_NAMES[c.padStart(2, '0')] || `第${c}类`)
        .join('、');
      items.push({ flag: '📋', text: `涵盖${classNames}等类别` });
    }

    return {
      status_text: status === '已注册' ? '该商标已注册，存在侵权风险' : '商标状态待确认',
      items,
    };
  }

  private buildFields(
    regNo: string | null,
    owner: string,
    niceClasses: string[],
    status: string,
    dates: Record<string, string | null>
  ): DetailField[] {
    const fields: DetailField[] = [];

    if (regNo) {
      fields.push({ label: '注册号', value: regNo, copyable: true });
    }
    fields.push({ label: '所有人', value: owner });

    if (niceClasses.length > 0) {
      fields.push({ label: '尼斯分类', value: niceClasses.join(', ') });
    }

    fields.push({
      label: '状态',
      value: status,
      tag_color: status === '已注册' ? 'green' : status === '已失效' ? 'gray' : 'yellow',
    });

    if (dates.application_date) {
      fields.push({ label: '申请日', value: dates.application_date });
    }
    if (dates.registration_date) {
      fields.push({ label: '注册日', value: dates.registration_date });
    }

    return fields;
  }

  private buildTimeline(dates: Record<string, string | null>): TimelineItem[] {
    const timeline: TimelineItem[] = [];

    if (dates.application_date) {
      timeline.push({
        date: dates.application_date,
        title: '申请日',
        sub_info: 'Application Date',
      });
    }
    if (dates.publication_date) {
      timeline.push({
        date: dates.publication_date,
        title: '公告日',
        sub_info: 'Publication Date',
      });
    }
    if (dates.registration_date) {
      timeline.push({
        date: dates.registration_date,
        title: '注册日',
        sub_info: 'Registration Date',
        is_highlight: true,
      });
    }

    return timeline;
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const graphicTrademarkExtractor = new GraphicTrademarkExtractor();
