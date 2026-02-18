/**
 * SearchCrawlerService - 搜索爬取核心服务
 * 
 * 实现三阶段流程：搜索 → 爬取详情页 → 结构化提取
 * 为七个检测模块提供数据支持
 * 
 * Requirements: 1.1, 2.1, 3.1, 4.1, 5.1, 6.1, 9.1, 9.2, 9.3
 */

import { firecrawlAdapter, SearchResultItem, ScrapeResult } from '../adapters/firecrawlAdapter';
import {
  DESIGN_PATENT_DATA_SOURCES,
  INVENTION_PATENT_DATA_SOURCES,
  TRADEMARK_DATA_SOURCES,
  POLICY_DATA_SOURCES,
  COPYRIGHT_DATA_SOURCES,
} from '../config/dataSources';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 模块类型定义
 */
export type ModuleType =
  | 'design_patent'      // 外观专利
  | 'invention_patent'   // 发明专利
  | 'graphic_trademark'  // 图形商标
  | 'text_trademark'     // 文字商标
  | 'policy'             // 政策合规
  | 'copyright'          // 版权检测
  | 'radar';             // 综合雷达

/**
 * 搜索选项
 */
export interface SearchOptions {
  limit?: number;           // 搜索结果数量限制，默认 10
  dataSources?: string[];   // 指定数据源名称
  timeout?: number;         // 超时时间，默认 30000ms
}

/**
 * 爬取选项
 */
export interface ScrapeOptions {
  concurrency?: number;     // 并发数，默认 3
  timeout?: number;         // 单页超时，默认 15000ms
  retries?: number;         // 重试次数，默认 2
  delayMs?: number;         // 请求间隔，默认 1000ms
}

/**
 * 详情页 URL 结果
 */
export interface DetailUrlResult {
  url: string;
  title: string;
  description?: string;
  source: string;
  position: number;
}

/**
 * 详情页内容
 */
export interface DetailPageContent {
  url: string;
  source: string;
  markdown: string;
  html: string;
  links: string[];
  images: string[];
  metadata: Record<string, unknown>;
  success: boolean;
  error?: string;
}

/**
 * 模块输出（占位，具体由各模块格式化器定义）
 */
export interface ModuleOutput {
  module: string;
  status: 'completed' | 'processing' | 'error';
  data: Record<string, unknown>;
}

/**
 * 数据源配置
 */
interface DataSourceConfig {
  name: string;
  searchQuery: (query: string) => string;
  directSearchUrl?: {
    baseUrl: string;
    searchPath: string;
    note?: string;
  };
  priority?: number;
}

// ============================================================================
// URL Filtering Patterns
// ============================================================================

/**
 * 非详情页 URL 模式（需要过滤掉）
 */
const NON_DETAIL_URL_PATTERNS: RegExp[] = [
  // 搜索结果页
  /\/search\?/i,
  /\/search\//i,
  /\?q=/i,
  /\?query=/i,
  /\/results\?/i,
  /\/results\//i,
  
  // 分类页
  /\/category\//i,
  /\/categories\//i,
  /\/browse\//i,
  /\/list\//i,
  /\/index\./i,
  
  // 首页和导航页
  /\/home$/i,
  /\/welcome$/i,
  /\/about$/i,
  /\/contact$/i,
  /\/help$/i,
  /\/faq$/i,
  
  // 登录和账户页
  /\/login/i,
  /\/signin/i,
  /\/signup/i,
  /\/register/i,
  /\/account/i,
  
  // 政策和法律页
  /\/privacy/i,
  /\/terms/i,
  /\/legal/i,
  /\/policy$/i,
  
  // 分页参数
  /[?&]page=\d+/i,
  /[?&]p=\d+/i,
  /\/page\/\d+/i,
];

/**
 * 各模块的详情页 URL 模式（白名单）
 */
const DETAIL_URL_PATTERNS: Record<ModuleType, RegExp[]> = {
  design_patent: [
    /patents\.google\.com\/patent\/[A-Z0-9]+/i,
    /patents\.justia\.com\/patent\/\d+/i,
    /freepatentsonline\.com\/\d+/i,
    /lens\.org\/lens\/patent\/[A-Z0-9_]+/i,
    /espacenet\.com\/patent\/[A-Z0-9]+/i,
    /patentscope\.wipo\.int\/search\/.*?docId=/i,
    /patentguru\.com\/patent\/[A-Z0-9]+/i,
  ],
  invention_patent: [
    /patents\.google\.com\/patent\/[A-Z0-9]+/i,
    /patents\.justia\.com\/patent\/\d+/i,
    /freepatentsonline\.com\/\d+/i,
    /lens\.org\/lens\/patent\/[A-Z0-9_]+/i,
    /espacenet\.com\/patent\/[A-Z0-9]+/i,
    /patentscope\.wipo\.int\/search\/.*?docId=/i,
  ],
  graphic_trademark: [
    /trademarkia\.com\/.*?\d{8}/i,
    /trademarks\.justia\.com\/.*?\d{8}/i,
    /euipo\.europa\.eu\/eSearch\/.*?\d{9}/i,
    /wipo\.int\/branddb\/.*?id=/i,
  ],
  text_trademark: [
    /trademarkia\.com\/.*?\d{8}/i,
    /trademarks\.justia\.com\/.*?\d{8}/i,
    /tmsearch\.uspto\.gov/i,
    /urbandictionary\.com\/define\.php/i,
    /acronymfinder\.com\/[A-Z]+\.html/i,
  ],
  policy: [
    /sellercentral\.amazon\.com\/help/i,
    /ebay\.com\/help\/policies/i,
    /cpsc\.gov\/.*?recall/i,
    /fcc\.gov\/.*?certification/i,
    /fda\.gov\/.*?regulation/i,
  ],
  copyright: [
    /amazon\.com\/dp\/[A-Z0-9]+/i,
    /amazon\.com\/gp\/product\/[A-Z0-9]+/i,
    /ebay\.com\/itm\/\d+/i,
    /walmart\.com\/ip\/\d+/i,
    /aliexpress\.com\/item\/\d+/i,
    /etsy\.com\/listing\/\d+/i,
    /shutterstock\.com\/image/i,
    /gettyimages\.com\/detail/i,
    /istockphoto\.com\/photo/i,
  ],
  radar: [], // 雷达模块聚合其他模块结果，不直接爬取
};

// ============================================================================
// Concurrency Control (Simple Semaphore)
// ============================================================================

/**
 * 简单的并发控制器
 */
class ConcurrencyLimiter {
  private running = 0;
  private queue: Array<() => void> = [];

  constructor(private maxConcurrency: number) {}

  async acquire(): Promise<void> {
    if (this.running < this.maxConcurrency) {
      this.running++;
      return;
    }

    return new Promise<void>((resolve) => {
      this.queue.push(resolve);
    });
  }

  release(): void {
    this.running--;
    const next = this.queue.shift();
    if (next) {
      this.running++;
      next();
    }
  }

  async run<T>(fn: () => Promise<T>): Promise<T> {
    await this.acquire();
    try {
      return await fn();
    } finally {
      this.release();
    }
  }
}

/**
 * 延迟函数
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================================================
// SearchCrawlerService Class
// ============================================================================

export class SearchCrawlerService {
  private defaultSearchOptions: SearchOptions = {
    limit: 10,
    timeout: 30000,
  };

  private defaultScrapeOptions: ScrapeOptions = {
    concurrency: 3,
    timeout: 15000,
    retries: 2,
    delayMs: 1000,
  };

  /**
   * 阶段1: 搜索并获取详情页 URL 列表
   * 
   * @param query - 搜索关键词
   * @param moduleType - 模块类型
   * @param options - 搜索选项
   * @returns 详情页 URL 列表
   */
  async searchAndGetDetailUrls(
    query: string,
    moduleType: ModuleType,
    options?: SearchOptions
  ): Promise<DetailUrlResult[]> {
    const opts = { ...this.defaultSearchOptions, ...options };
    const results: DetailUrlResult[] = [];
    const seenUrls = new Set<string>();

    console.log(`[SearchCrawler] 开始搜索: ${query}, 模块: ${moduleType}`);

    // 获取该模块的数据源配置
    const dataSources = this.getDataSourcesForModule(moduleType);
    
    // 如果指定了数据源，过滤
    const filteredSources = opts.dataSources
      ? dataSources.filter(ds => opts.dataSources!.includes(ds.name))
      : dataSources;

    if (filteredSources.length === 0) {
      console.warn(`[SearchCrawler] 模块 ${moduleType} 没有配置数据源`);
      return results;
    }

    // 并发搜索所有数据源
    const searchPromises = filteredSources.map(async (source) => {
      try {
        const searchQuery = source.searchQuery(query);
        console.log(`[SearchCrawler] 搜索 ${source.name}: ${searchQuery.substring(0, 80)}...`);

        const searchResult = await firecrawlAdapter.search(searchQuery, {
          limit: Math.ceil(opts.limit! / filteredSources.length) + 2,
          timeout: opts.timeout,
          scrapeContent: false,
        });

        if (searchResult.success && searchResult.results.length > 0) {
          for (const item of searchResult.results) {
            // 过滤非详情页 URL
            if (!this.isDetailPageUrl(item.url, moduleType)) {
              continue;
            }

            // 去重
            if (seenUrls.has(item.url)) {
              continue;
            }
            seenUrls.add(item.url);

            results.push({
              url: item.url,
              title: item.title || '',
              description: item.description,
              source: source.name,
              position: item.position || results.length,
            });
          }
          console.log(`[SearchCrawler] ${source.name} 返回 ${searchResult.results.length} 条结果`);
        }
      } catch (error) {
        console.warn(`[SearchCrawler] ${source.name} 搜索失败:`, error);
      }
    });

    await Promise.all(searchPromises);

    // 按 position 排序并限制数量
    results.sort((a, b) => a.position - b.position);
    const limitedResults = results.slice(0, opts.limit);

    console.log(`[SearchCrawler] 搜索完成，共 ${limitedResults.length} 条详情页 URL`);
    return limitedResults;
  }

  /**
   * 阶段2: 并发爬取详情页内容
   * 
   * @param urls - 详情页 URL 列表
   * @param options - 爬取选项
   * @returns 详情页内容列表
   */
  async scrapeDetailPages(
    urls: DetailUrlResult[],
    options?: ScrapeOptions
  ): Promise<DetailPageContent[]> {
    const opts = { ...this.defaultScrapeOptions, ...options };
    const results: DetailPageContent[] = [];
    const limiter = new ConcurrencyLimiter(opts.concurrency!);

    console.log(`[SearchCrawler] 开始爬取 ${urls.length} 个详情页，并发数: ${opts.concurrency}`);

    const scrapePromises = urls.map(async (urlInfo, index) => {
      return limiter.run(async () => {
        // 请求间隔
        if (index > 0 && opts.delayMs! > 0) {
          await delay(opts.delayMs!);
        }

        const content = await this.scrapeWithRetry(urlInfo, opts);
        results.push(content);
      });
    });

    await Promise.all(scrapePromises);

    const successCount = results.filter(r => r.success).length;
    console.log(`[SearchCrawler] 爬取完成，成功: ${successCount}/${results.length}`);

    return results;
  }

  /**
   * 完整流程: 搜索 → 爬取 → 提取
   * 
   * @param query - 搜索关键词
   * @param moduleType - 模块类型
   * @returns 模块输出
   */
  async searchCrawlExtract(
    query: string,
    moduleType: ModuleType
  ): Promise<ModuleOutput> {
    const startTime = Date.now();

    try {
      console.log(`[SearchCrawler] 开始完整流程: ${moduleType}`);

      // 阶段1: 搜索
      const detailUrls = await this.searchAndGetDetailUrls(query, moduleType);
      
      if (detailUrls.length === 0) {
        console.warn(`[SearchCrawler] 未找到任何详情页 URL`);
        return {
          module: moduleType,
          status: 'completed',
          data: { results: [], message: 'No results found' },
        };
      }

      // 阶段2: 爬取详情页
      const detailContents = await this.scrapeDetailPages(detailUrls);

      // 阶段3: 返回原始数据（具体提取由各模块的 Extractor 处理）
      const elapsedTime = Date.now() - startTime;
      console.log(`[SearchCrawler] 完整流程完成，耗时: ${elapsedTime}ms`);

      return {
        module: moduleType,
        status: 'completed',
        data: {
          query,
          detailUrls,
          detailContents,
          stats: {
            totalUrls: detailUrls.length,
            successfulScrapes: detailContents.filter(c => c.success).length,
            failedScrapes: detailContents.filter(c => !c.success).length,
            elapsedTimeMs: elapsedTime,
          },
        },
      };
    } catch (error) {
      console.error(`[SearchCrawler] 完整流程失败:`, error);
      return {
        module: moduleType,
        status: 'error',
        data: {
          error: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * 获取模块对应的数据源配置
   */
  private getDataSourcesForModule(moduleType: ModuleType): DataSourceConfig[] {
    switch (moduleType) {
      case 'design_patent':
        return DESIGN_PATENT_DATA_SOURCES.map(ds => ({
          name: ds.name,
          searchQuery: ds.searchQuery,
          directSearchUrl: ds.directSearchUrl,
          priority: ds.priority,
        }));

      case 'invention_patent':
        return INVENTION_PATENT_DATA_SOURCES.map(ds => ({
          name: ds.name,
          searchQuery: ds.searchQuery,
          directSearchUrl: ds.directSearchUrl,
          priority: ds.priority,
        }));

      case 'graphic_trademark':
        return TRADEMARK_DATA_SOURCES.image.map(ds => ({
          name: ds.name,
          searchQuery: ds.searchQuery,
          directSearchUrl: ds.directSearchUrl,
          priority: ds.priority,
        }));

      case 'text_trademark':
        return TRADEMARK_DATA_SOURCES.text.map(ds => ({
          name: ds.name,
          searchQuery: ds.searchQuery,
          directSearchUrl: ds.directSearchUrl,
          priority: ds.priority,
        }));

      case 'policy':
        return [
          ...POLICY_DATA_SOURCES.platform.map(ds => ({
            name: ds.name,
            searchQuery: ds.searchQuery,
            priority: ds.priority,
          })),
          ...POLICY_DATA_SOURCES.regulation.map(ds => ({
            name: ds.name,
            searchQuery: ds.searchQuery,
            priority: ds.priority,
          })),
        ];

      case 'copyright':
        return [
          ...COPYRIGHT_DATA_SOURCES.ecommerce.map(ds => ({
            name: ds.name,
            searchQuery: ds.searchQuery,
            priority: ds.priority,
          })),
          ...COPYRIGHT_DATA_SOURCES.stock.map(ds => ({
            name: ds.name,
            searchQuery: ds.searchQuery,
            priority: 10 + (COPYRIGHT_DATA_SOURCES.stock.indexOf(ds)),
          })),
        ];

      case 'radar':
        // 雷达模块聚合其他模块结果，不直接搜索
        return [];

      default:
        console.warn(`[SearchCrawler] 未知模块类型: ${moduleType}`);
        return [];
    }
  }

  /**
   * 判断 URL 是否是详情页（非搜索页、分类页等）
   */
  private isDetailPageUrl(url: string, moduleType: ModuleType): boolean {
    // 检查是否匹配非详情页模式
    for (const pattern of NON_DETAIL_URL_PATTERNS) {
      if (pattern.test(url)) {
        return false;
      }
    }

    // 检查是否匹配该模块的详情页模式
    const detailPatterns = DETAIL_URL_PATTERNS[moduleType];
    if (detailPatterns && detailPatterns.length > 0) {
      return detailPatterns.some(pattern => pattern.test(url));
    }

    // 如果没有配置详情页模式，默认通过
    return true;
  }

  /**
   * 带重试的爬取
   */
  private async scrapeWithRetry(
    urlInfo: DetailUrlResult,
    options: ScrapeOptions
  ): Promise<DetailPageContent> {
    let lastError: string | undefined;

    for (let attempt = 0; attempt <= options.retries!; attempt++) {
      try {
        if (attempt > 0) {
          console.log(`[SearchCrawler] 重试爬取 (${attempt}/${options.retries}): ${urlInfo.url}`);
          await delay(1000 * attempt); // 指数退避
        }

        const result = await firecrawlAdapter.scrape(urlInfo.url, {
          timeout: options.timeout,
          extractImages: true,
          includeLinks: true,
          onlyMainContent: false,
        });

        if (result.success) {
          return {
            url: urlInfo.url,
            source: urlInfo.source,
            markdown: result.markdown || '',
            html: result.html || '',
            links: result.links || [],
            images: result.images || [],
            metadata: result.metadata || {},
            success: true,
          };
        }

        lastError = result.error || 'Unknown error';
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
        console.warn(`[SearchCrawler] 爬取失败 (attempt ${attempt + 1}): ${urlInfo.url}`, lastError);
      }
    }

    // 所有重试都失败
    return {
      url: urlInfo.url,
      source: urlInfo.source,
      markdown: '',
      html: '',
      links: [],
      images: [],
      metadata: {},
      success: false,
      error: lastError,
    };
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const searchCrawlerService = new SearchCrawlerService();
