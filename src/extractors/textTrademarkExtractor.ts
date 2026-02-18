/**
 * TextTrademarkExtractor - 文字商标数据提取器
 * 
 * 从详情页内容中提取文字商标的结构化数据
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 4.2, 4.3
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 标签
 */
export interface Tag {
  text: string;
  style: 'danger' | 'warning' | 'info' | 'success';
}

/**
 * 尼斯分类
 */
export interface NiceClass {
  code: string;
  desc: string;
}

/**
 * 商标权利
 */
export interface TrademarkRight {
  owner: string;
  is_tro: boolean;
  app_no?: string;
  reg_no: string;
  status: string;
  nice_classes: NiceClass[];
}

/**
 * 管辖区权利
 */
export interface JurisdictionRights {
  region_code: string;
  region_name: string;
  flag: string;
  rights: TrademarkRight[];
}

/**
 * 文字商标关键词视图
 */
export interface TextTrademarkKeywordView {
  keyword: string;
  risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
  risk_label: string;
  tags: Tag[];
  ai_suggestion: string;
  text_indices: Array<{ start: number; end: number }>;
}

/**
 * 文字商标详情视图
 */
export interface TextTrademarkDetailView {
  jurisdictions: JurisdictionRights[];
}

/**
 * 文字商标提取结果
 */
export interface TextTrademarkResult {
  keyword_view: TextTrademarkKeywordView;
  detail_view: TextTrademarkDetailView;
  raw_data?: Record<string, unknown>;
}

// ============================================================================
// Constants
// ============================================================================

const COUNTRY_FLAGS: Record<string, string> = {
  'US': '🇺🇸', 'CN': '🇨🇳', 'EU': '🇪🇺', 'GB': '🇬🇧', 'DE': '🇩🇪',
  'FR': '🇫🇷', 'JP': '🇯🇵', 'KR': '🇰🇷', 'CA': '🇨🇦', 'AU': '🇦🇺',
};

const COUNTRY_NAMES: Record<string, string> = {
  'US': '美国', 'CN': '中国', 'EU': '欧盟', 'GB': '英国', 'DE': '德国',
  'FR': '法国', 'JP': '日本', 'KR': '韩国', 'CA': '加拿大', 'AU': '澳大利亚',
};

const NICE_CLASS_NAMES: Record<string, string> = {
  '09': '科学仪器', '25': '服装鞋帽', '35': '广告销售', '41': '教育娱乐',
  '42': '科技服务', '28': '健身器材', '18': '皮革皮具', '14': '珠宝钟表',
};

// ============================================================================
// TextTrademarkExtractor Class
// ============================================================================

export class TextTrademarkExtractor {
  /**
   * 从详情页内容提取文字商标数据
   */
  async extract(
    content: DetailPageContent,
    keyword: string,
    fullText?: string
  ): Promise<TextTrademarkResult | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[TextTrademarkExtractor] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;
      const source = content.source;

      // 提取商标权利信息
      const rights = this.extractRights(markdown, url);

      // 确定风险等级
      const riskLevel = this.determineRiskLevel(rights);

      // 生成标签
      const tags = this.generateTags(rights, riskLevel);

      // 生成 AI 建议
      const aiSuggestion = this.generateAiSuggestion(keyword, riskLevel, rights);

      // 计算关键词在原文中的位置
      const textIndices = fullText ? this.findKeywordIndices(keyword, fullText) : [];

      // 按管辖区分组权利
      const jurisdictions = this.groupByJurisdiction(rights);

      // 构建关键词视图
      const keywordView: TextTrademarkKeywordView = {
        keyword,
        risk_level: riskLevel,
        risk_label: this.getRiskLabel(riskLevel),
        tags,
        ai_suggestion: aiSuggestion,
        text_indices: textIndices,
      };

      // 构建详情视图
      const detailView: TextTrademarkDetailView = {
        jurisdictions,
      };

      return {
        keyword_view: keywordView,
        detail_view: detailView,
        raw_data: { url, source, extractedAt: new Date().toISOString() },
      };
    } catch (error) {
      console.error(`[TextTrademarkExtractor] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Private Extraction Methods
  // ============================================================================

  private extractRights(markdown: string, url: string): TrademarkRight[] {
    const rights: TrademarkRight[] = [];

    // 提取所有人
    const owner = this.extractOwner(markdown);

    // 提取注册号
    const regNo = this.extractRegNo(markdown, url);

    // 提取申请号
    const appNo = this.extractAppNo(markdown);

    // 提取状态
    const status = this.extractStatus(markdown);

    // 提取尼斯分类
    const niceClasses = this.extractNiceClasses(markdown);

    // 检查是否有 TRO 标记
    const isTro = this.checkTroMarker(markdown);

    if (regNo || appNo) {
      rights.push({
        owner,
        is_tro: isTro,
        app_no: appNo,
        reg_no: regNo || '',
        status,
        nice_classes: niceClasses,
      });
    }

    return rights;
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

  private extractRegNo(markdown: string, url: string): string | undefined {
    const urlMatch = url.match(/\/(\d{8,})/);
    if (urlMatch) return urlMatch[1];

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

  private extractAppNo(markdown: string): string | undefined {
    const patterns = [
      /Serial\s+No\.?[:\s]+(\d+)/i,
      /Application\s+No\.?[:\s]+(\d+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match) return match[1];
    }
    return undefined;
  }

  private extractStatus(markdown: string): string {
    const statusPatterns = [
      { pattern: /Status[:\s]+(Registered)/i, status: '已注册' },
      { pattern: /Status[:\s]+(Pending)/i, status: '待审' },
      { pattern: /Status[:\s]+(Dead|Cancelled)/i, status: '已失效' },
      { pattern: /Status[:\s]+(Live)/i, status: '有效' },
    ];

    for (const { pattern, status } of statusPatterns) {
      if (pattern.test(markdown)) return status;
    }
    return '未知';
  }

  private extractNiceClasses(markdown: string): NiceClass[] {
    const classes: NiceClass[] = [];
    const patterns = [
      /Class(?:es)?[:\s]+(\d+(?:[,\s]+\d+)*)/gi,
      /IC\s+(\d+(?:[,\s]+\d+)*)/gi,
    ];

    for (const pattern of patterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        const nums = match[1].split(/[,\s]+/).filter(n => /^\d+$/.test(n));
        for (const num of nums) {
          const code = num.padStart(2, '0');
          if (!classes.some(c => c.code === code)) {
            classes.push({
              code,
              desc: NICE_CLASS_NAMES[code] || `第${num}类`,
            });
          }
        }
      }
    }

    return classes;
  }

  private checkTroMarker(markdown: string): boolean {
    const troPatterns = [
      /TRO/i,
      /temporary\s+restraining\s+order/i,
      /GBC/i,
      /lawsuit/i,
      /litigation/i,
      /维权/,
      /诉讼/,
    ];

    return troPatterns.some(pattern => pattern.test(markdown));
  }

  private determineRiskLevel(rights: TrademarkRight[]): 'HIGH' | 'MEDIUM' | 'LOW' {
    // 有 TRO 标记，高风险
    if (rights.some(r => r.is_tro)) return 'HIGH';

    // 有已注册商标，中高风险
    if (rights.some(r => r.status === '已注册' || r.status === '有效')) return 'HIGH';

    // 有待审商标，中风险
    if (rights.some(r => r.status === '待审')) return 'MEDIUM';

    // 其他情况，低风险
    return 'LOW';
  }

  private generateTags(rights: TrademarkRight[], riskLevel: 'HIGH' | 'MEDIUM' | 'LOW'): Tag[] {
    const tags: Tag[] = [];

    // TRO 标签
    if (rights.some(r => r.is_tro)) {
      tags.push({ text: 'TRO 风险', style: 'danger' });
    }

    // 风险等级标签
    if (riskLevel === 'HIGH') {
      tags.push({ text: '高风险', style: 'danger' });
    } else if (riskLevel === 'MEDIUM') {
      tags.push({ text: '中风险', style: 'warning' });
    } else {
      tags.push({ text: '低风险', style: 'success' });
    }

    // 已注册标签
    if (rights.some(r => r.status === '已注册' || r.status === '有效')) {
      tags.push({ text: '已注册商标', style: 'warning' });
    }

    return tags;
  }

  private generateAiSuggestion(
    keyword: string,
    riskLevel: 'HIGH' | 'MEDIUM' | 'LOW',
    rights: TrademarkRight[]
  ): string {
    if (riskLevel === 'HIGH') {
      if (rights.some(r => r.is_tro)) {
        return `"${keyword}" 存在 TRO 维权风险，强烈建议避免使用此关键词。`;
      }
      return `"${keyword}" 是已注册商标，建议避免在产品标题和描述中使用。`;
    }

    if (riskLevel === 'MEDIUM') {
      return `"${keyword}" 存在商标申请，建议谨慎使用，关注商标审核进展。`;
    }

    return `"${keyword}" 暂未发现明显商标风险，但建议持续关注。`;
  }

  private findKeywordIndices(keyword: string, fullText: string): Array<{ start: number; end: number }> {
    const indices: Array<{ start: number; end: number }> = [];
    const lowerKeyword = keyword.toLowerCase();
    const lowerText = fullText.toLowerCase();

    let startIndex = 0;
    while (true) {
      const index = lowerText.indexOf(lowerKeyword, startIndex);
      if (index === -1) break;
      indices.push({ start: index, end: index + keyword.length });
      startIndex = index + 1;
    }

    return indices;
  }

  private getRiskLabel(riskLevel: 'HIGH' | 'MEDIUM' | 'LOW'): string {
    switch (riskLevel) {
      case 'HIGH': return '高风险';
      case 'MEDIUM': return '中风险';
      case 'LOW': return '低风险';
    }
  }

  private groupByJurisdiction(rights: TrademarkRight[]): JurisdictionRights[] {
    // 默认按美国分组（因为大部分数据来自美国商标数据库）
    const jurisdictions: JurisdictionRights[] = [];

    if (rights.length > 0) {
      jurisdictions.push({
        region_code: 'US',
        region_name: COUNTRY_NAMES['US'],
        flag: COUNTRY_FLAGS['US'],
        rights,
      });
    }

    return jurisdictions;
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const textTrademarkExtractor = new TextTrademarkExtractor();
