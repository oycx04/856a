/**
 * TRODetector - TRO 风险检测服务
 * 
 * 检测品牌/关键词是否存在 TRO (Temporary Restraining Order) 风险
 * 通过爬取 SellerDefense、Justia Dockets 等数据源
 * 
 * Requirements: 4.2
 */

import { searchCrawlerService, DetailPageContent } from './searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

export interface TROResult {
  keyword: string;
  hasTroRisk: boolean;
  troRecords: TRORecord[];
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  lawFirm?: string;
}

export interface TRORecord {
  source: string;
  sourceUrl: string;
  caseTitle?: string;
  caseNumber?: string;
  filingDate?: string;
  lawFirm?: string;
  plaintiff?: string;
  description?: string;
}

// ============================================================================
// Constants
// ============================================================================

const TRO_DATA_SOURCES = [
  {
    name: 'SellerDefense',
    searchQuery: (brand: string) => `site:sellerdefense.cn "${brand}" TRO`,
    priority: 1,
  },
  {
    name: 'Justia Dockets',
    searchQuery: (brand: string) => `site:dockets.justia.com "${brand}" "temporary restraining order"`,
    priority: 2,
  },
  {
    name: 'Chicago Trademark Attorney',
    searchQuery: (brand: string) => `site:chicagotrademarkattorney.net "${brand}" GBC`,
    priority: 3,
  },
];

const KNOWN_TRO_LAW_FIRMS = [
  'GBC',
  'Greer Burns & Crain',
  'Keith',
  'Yonghe Law',
  'Keller Lenkner',
  'Vorys',
  'Blank Rome',
];

// ============================================================================
// TRODetector Class
// ============================================================================

export class TRODetector {
  /**
   * 检测关键词的 TRO 风险
   */
  async detect(keyword: string): Promise<TROResult> {
    console.log(`[TRODetector] 开始检测 TRO 风险: ${keyword}`);

    const troRecords: TRORecord[] = [];
    let lawFirm: string | undefined;

    // 并发搜索所有 TRO 数据源
    const searchPromises = TRO_DATA_SOURCES.map(async (source) => {
      try {
        const searchQuery = source.searchQuery(keyword);
        const results = await this.searchTroSource(searchQuery, source.name);
        return results;
      } catch (error) {
        console.warn(`[TRODetector] ${source.name} 搜索失败:`, error);
        return [];
      }
    });

    const allResults = await Promise.all(searchPromises);
    
    // 合并结果
    for (const results of allResults) {
      troRecords.push(...results);
    }

    // 提取律所信息
    for (const record of troRecords) {
      if (record.lawFirm) {
        lawFirm = record.lawFirm;
        break;
      }
    }

    // 确定风险等级
    const riskLevel = this.determineRiskLevel(troRecords);

    console.log(`[TRODetector] 检测完成: ${keyword}, 风险等级: ${riskLevel}, 记录数: ${troRecords.length}`);

    return {
      keyword,
      hasTroRisk: troRecords.length > 0,
      troRecords,
      riskLevel,
      lawFirm,
    };
  }

  /**
   * 批量检测多个关键词
   */
  async detectBatch(keywords: string[]): Promise<Map<string, TROResult>> {
    const results = new Map<string, TROResult>();

    // 串行处理以避免过多并发请求
    for (const keyword of keywords) {
      const result = await this.detect(keyword);
      results.set(keyword, result);
      
      // 添加延迟避免请求过快
      await this.delay(500);
    }

    return results;
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 搜索单个 TRO 数据源
   */
  private async searchTroSource(searchQuery: string, sourceName: string): Promise<TRORecord[]> {
    const records: TRORecord[] = [];

    try {
      // 使用 Firecrawl 搜索
      const { firecrawlAdapter } = await import('../adapters/firecrawlAdapter');
      
      const searchResult = await firecrawlAdapter.search(searchQuery, {
        limit: 5,
        timeout: 15000,
        scrapeContent: false,
      });

      if (searchResult.success && searchResult.results.length > 0) {
        for (const item of searchResult.results) {
          const record = this.parseSearchResult(item, sourceName);
          if (record) {
            records.push(record);
          }
        }
      }
    } catch (error) {
      console.warn(`[TRODetector] 搜索 ${sourceName} 失败:`, error);
    }

    return records;
  }

  /**
   * 解析搜索结果为 TRO 记录
   */
  private parseSearchResult(
    item: { url: string; title?: string; description?: string },
    sourceName: string
  ): TRORecord | null {
    // 检查是否包含 TRO 相关关键词
    const content = `${item.title || ''} ${item.description || ''}`.toLowerCase();
    const troKeywords = ['tro', 'temporary restraining order', 'gbc', 'lawsuit', 'litigation', '维权', '诉讼'];
    
    if (!troKeywords.some(kw => content.includes(kw))) {
      return null;
    }

    // 提取律所信息
    const lawFirm = this.extractLawFirm(content);

    // 提取案件编号
    const caseNumber = this.extractCaseNumber(content);

    return {
      source: sourceName,
      sourceUrl: item.url,
      caseTitle: item.title,
      caseNumber,
      lawFirm,
      description: item.description,
    };
  }

  /**
   * 从内容中提取律所名称
   */
  private extractLawFirm(content: string): string | undefined {
    for (const firm of KNOWN_TRO_LAW_FIRMS) {
      if (content.toLowerCase().includes(firm.toLowerCase())) {
        return firm;
      }
    }
    return undefined;
  }

  /**
   * 从内容中提取案件编号
   */
  private extractCaseNumber(content: string): string | undefined {
    // 常见案件编号格式: 1:23-cv-12345, 23-cv-12345
    const patterns = [
      /\d+:\d{2}-cv-\d+/i,
      /\d{2}-cv-\d+/i,
      /Case\s+No\.?\s*:?\s*([^\s,]+)/i,
    ];

    for (const pattern of patterns) {
      const match = content.match(pattern);
      if (match) {
        return match[0];
      }
    }
    return undefined;
  }

  /**
   * 确定风险等级
   */
  private determineRiskLevel(records: TRORecord[]): 'HIGH' | 'MEDIUM' | 'LOW' {
    if (records.length === 0) return 'LOW';

    // 有多个来源确认，高风险
    const uniqueSources = new Set(records.map(r => r.source));
    if (uniqueSources.size >= 2) return 'HIGH';

    // 有律所信息，高风险
    if (records.some(r => r.lawFirm)) return 'HIGH';

    // 有案件编号，高风险
    if (records.some(r => r.caseNumber)) return 'HIGH';

    // 只有一条记录，中风险
    return 'MEDIUM';
  }

  /**
   * 延迟函数
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const troDetector = new TRODetector();
