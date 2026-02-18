/**
 * GenericWordFilter - 通用词过滤服务
 * 
 * 过滤通用词、俚语和缩写，避免误报
 * 通过查询 Urban Dictionary 和 Acronym Finder
 * 
 * Requirements: 4.1
 */

// ============================================================================
// Type Definitions
// ============================================================================

export interface FilterResult {
  word: string;
  isGeneric: boolean;
  reason?: string;
  sources: string[];
}

export interface GenericWordInfo {
  word: string;
  type: 'slang' | 'acronym' | 'common' | 'dictionary';
  definition?: string;
  source: string;
}

// ============================================================================
// Constants
// ============================================================================

/**
 * 常见通用词列表（无需查询）
 */
const COMMON_GENERIC_WORDS = new Set([
  // 颜色
  'red', 'blue', 'green', 'black', 'white', 'yellow', 'pink', 'purple', 'orange', 'gray', 'grey',
  // 尺寸
  'small', 'medium', 'large', 'big', 'mini', 'xl', 'xxl', 'xs',
  // 材质
  'cotton', 'leather', 'plastic', 'metal', 'wood', 'glass', 'silk', 'wool',
  // 形状
  'round', 'square', 'oval', 'flat', 'slim', 'thin', 'thick',
  // 数字
  'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  // 常见描述词
  'new', 'best', 'top', 'pro', 'plus', 'max', 'ultra', 'super', 'premium', 'deluxe',
  'classic', 'modern', 'vintage', 'original', 'genuine', 'authentic',
  // 产品类型
  'phone', 'case', 'cover', 'bag', 'box', 'set', 'kit', 'pack', 'bundle',
  // 功能词
  'smart', 'wireless', 'portable', 'rechargeable', 'waterproof', 'adjustable',
]);

/**
 * 常见缩写列表
 */
const COMMON_ACRONYMS = new Set([
  'usb', 'led', 'lcd', 'hd', 'sd', 'wifi', 'gps', 'diy', 'ac', 'dc',
  'uk', 'us', 'eu', 'cn', 'jp', 'kr',
  'pc', 'tv', 'dvd', 'cd', 'mp3', 'mp4',
  'ios', 'android', 'mac', 'win',
]);

// ============================================================================
// GenericWordFilter Class
// ============================================================================

export class GenericWordFilter {
  /**
   * 检查单词是否是通用词
   */
  async isGenericWord(word: string): Promise<FilterResult> {
    const normalizedWord = word.toLowerCase().trim();
    const sources: string[] = [];
    let isGeneric = false;
    let reason: string | undefined;

    // 1. 检查常见通用词列表
    if (COMMON_GENERIC_WORDS.has(normalizedWord)) {
      return {
        word,
        isGeneric: true,
        reason: '常见通用词',
        sources: ['内置词库'],
      };
    }

    // 2. 检查常见缩写列表
    if (COMMON_ACRONYMS.has(normalizedWord)) {
      return {
        word,
        isGeneric: true,
        reason: '常见缩写',
        sources: ['内置词库'],
      };
    }

    // 3. 检查是否是纯数字或过短
    if (/^\d+$/.test(normalizedWord) || normalizedWord.length <= 2) {
      return {
        word,
        isGeneric: true,
        reason: '过短或纯数字',
        sources: ['规则检查'],
      };
    }

    // 4. 查询 Urban Dictionary（检查是否是俚语）
    const slangResult = await this.checkUrbanDictionary(normalizedWord);
    if (slangResult) {
      sources.push('Urban Dictionary');
      if (slangResult.isSlang) {
        isGeneric = true;
        reason = '俚语词汇';
      }
    }

    // 5. 查询 Acronym Finder（检查是否是缩写）
    const acronymResult = await this.checkAcronymFinder(normalizedWord);
    if (acronymResult) {
      sources.push('Acronym Finder');
      if (acronymResult.isAcronym) {
        isGeneric = true;
        reason = reason || '缩写词汇';
      }
    }

    return {
      word,
      isGeneric,
      reason,
      sources,
    };
  }

  /**
   * 批量过滤通用词
   */
  async filterGenericWords(words: string[]): Promise<Map<string, FilterResult>> {
    const results = new Map<string, FilterResult>();

    for (const word of words) {
      const result = await this.isGenericWord(word);
      results.set(word, result);
      
      // 添加延迟避免请求过快
      await this.delay(200);
    }

    return results;
  }

  /**
   * 从词列表中移除通用词
   */
  async removeGenericWords(words: string[]): Promise<string[]> {
    const results = await this.filterGenericWords(words);
    return words.filter(word => {
      const result = results.get(word);
      return !result?.isGeneric;
    });
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 查询 Urban Dictionary
   */
  private async checkUrbanDictionary(word: string): Promise<{ isSlang: boolean; definition?: string } | null> {
    try {
      // 使用 Firecrawl 搜索 Urban Dictionary
      const { firecrawlAdapter } = await import('../adapters/firecrawlAdapter');
      
      const searchResult = await firecrawlAdapter.search(
        `site:urbandictionary.com define "${word}"`,
        { limit: 1, timeout: 10000, scrapeContent: false }
      );

      if (searchResult.success && searchResult.results.length > 0) {
        const result = searchResult.results[0];
        // 如果找到定义，说明是俚语
        if (result.url.includes('urbandictionary.com/define.php')) {
          return {
            isSlang: true,
            definition: result.description,
          };
        }
      }

      return { isSlang: false };
    } catch (error) {
      console.warn(`[GenericWordFilter] Urban Dictionary 查询失败:`, error);
      return null;
    }
  }

  /**
   * 查询 Acronym Finder
   */
  private async checkAcronymFinder(word: string): Promise<{ isAcronym: boolean; meanings?: string[] } | null> {
    // 只检查全大写或短词
    if (word.length > 6 && word !== word.toUpperCase()) {
      return { isAcronym: false };
    }

    try {
      const { firecrawlAdapter } = await import('../adapters/firecrawlAdapter');
      
      const searchResult = await firecrawlAdapter.search(
        `site:acronymfinder.com "${word.toUpperCase()}"`,
        { limit: 1, timeout: 10000, scrapeContent: false }
      );

      if (searchResult.success && searchResult.results.length > 0) {
        const result = searchResult.results[0];
        // 如果找到多个含义，说明是缩写
        if (result.url.includes('acronymfinder.com') && result.description) {
          const meaningCount = (result.description.match(/\d+\s+meaning/i) || [])[0];
          if (meaningCount) {
            return {
              isAcronym: true,
              meanings: [result.description],
            };
          }
        }
      }

      return { isAcronym: false };
    } catch (error) {
      console.warn(`[GenericWordFilter] Acronym Finder 查询失败:`, error);
      return null;
    }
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

export const genericWordFilter = new GenericWordFilter();
