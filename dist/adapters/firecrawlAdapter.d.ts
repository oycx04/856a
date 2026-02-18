export interface ScrapeAction {
    type: 'wait' | 'click' | 'scroll' | 'screenshot' | 'scrape';
    selector?: string;
    milliseconds?: number;
}
export interface ScrapeOptions {
    waitFor?: number;
    timeout?: number;
    extractImages?: boolean;
    extractMetadata?: boolean;
    onlyMainContent?: boolean;
    includeLinks?: boolean;
    includeRawHtml?: boolean;
    actions?: ScrapeAction[];
    waitForSelector?: string;
    proxy?: 'basic' | 'enhanced' | 'auto';
    location?: {
        country?: string;
        languages?: string[];
    };
}
export interface ScrapeMetadata {
    title?: string;
    description?: string;
    language?: string;
    keywords?: string;
    robots?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogUrl?: string;
    ogImage?: string;
    ogSiteName?: string;
    ogLocaleAlternate?: string[];
    sourceURL?: string;
    statusCode?: number;
    [key: string]: unknown;
}
export interface ScrapeResult {
    success: boolean;
    html?: string;
    rawHtml?: string;
    markdown?: string;
    text?: string;
    title?: string;
    description?: string;
    images?: string[];
    mainImageUrl?: string;
    ogImage?: string;
    links?: string[];
    metadata?: ScrapeMetadata;
    error?: string;
    statusCode?: number;
}
export interface SearchOptions {
    limit?: number;
    timeout?: number;
    scrapeContent?: boolean;
}
export interface SearchResultItem {
    url: string;
    title: string;
    description?: string;
    thumbnail?: string;
    imageUrl?: string;
    markdown?: string;
    html?: string;
    links?: string[];
    metadata?: ScrapeMetadata;
    position?: number;
}
export interface ImageSearchResult {
    title: string;
    imageUrl: string;
    url: string;
    imageWidth?: number;
    imageHeight?: number;
    position?: number;
}
export interface NewsSearchResult {
    title: string;
    url: string;
    snippet?: string;
    date?: string;
    position?: number;
}
export interface SearchResult {
    success: boolean;
    results: SearchResultItem[];
    imageResults?: ImageSearchResult[];
    newsResults?: NewsSearchResult[];
    error?: string;
}
export interface EnrichedSearchOptions extends SearchOptions {
    extractImages?: boolean;
    maxImageFetch?: number;
    sources?: ('web' | 'images' | 'news')[];
    categories?: string[];
}
export declare class FirecrawlAdapter {
    private client;
    private apiKeys;
    private currentKeyIndex;
    private exhaustedKeys;
    constructor();
    /**
     * Get current API key
     */
    private getCurrentApiKey;
    /**
     * Rotate to next available API key
     * Returns true if rotation successful, false if all keys exhausted
     */
    private rotateApiKey;
    /**
     * Reset exhausted keys (call periodically or on new day)
     */
    resetExhaustedKeys(): void;
    /**
     * 抓取单个页面内容
     * 最大化数据提取：markdown, html, links, metadata
     */
    scrape(url: string, options?: ScrapeOptions): Promise<ScrapeResult>;
    /**
     * 搜索网页 - 基础版本
     * 支持 web, images, news 三种结果类型
     */
    search(query: string, options?: SearchOptions): Promise<SearchResult>;
    /**
     * 映射 web 搜索结果
     */
    private mapWebResult;
    /**
     * 搜索并提取图片 - 增强版
     * 1. 先执行带 scrapeOptions 的搜索获取 markdown, html, links
     * 2. 从 markdown 中提取图片
     * 3. 对没有图片的结果进行二次 scrape
     * 4. 使用智能图片 URL 构建
     * 5. 支持 images 和 news 结果类型
     */
    searchWithImages(query: string, options?: EnrichedSearchOptions): Promise<SearchResult>;
    /**
     * 智能选择主图片
     * 优先级: 大尺寸产品主图 > markdown 中的产品图片 > metadata.ogImage > thumbnail
     * 增强版：优先选择大尺寸图片，过滤缩略图和无效 URL
     */
    private selectMainImage;
    /**
     * 将图片 URL 转换为大图版本
     * 支持 Amazon, eBay 等平台的图片 URL 格式转换
     */
    private convertToLargeImage;
    /**
     * 从图片列表中找到最佳的产品主图
     * 图片列表已经按质量排序，直接返回第一个有效的非缩略图图片
     */
    private findBestProductImage;
    /**
     * 验证图片 URL 是否有效
     * 检查是否有有效的图片扩展名或是已知的图片 CDN
     */
    private isValidProductImageUrl;
    /**
     * 从 URL 智能推断图片 URL
     * 仅支持专利和商标数据源，电商平台应从 markdown 中提取真实图片
     */
    private inferImageFromUrl;
    /**
     * 提取专利号 - 用于专利图片 URL 推断
     */
    extractPatentNumber(url: string): string | null;
    /**
     * 提取商标序列号 - 用于商标图片 URL 推断
     */
    extractTrademarkSerial(url: string): string | null;
    /**
     * 检查是否是产品图片 CDN
     * 优先选择带有正确图片后缀的 CDN 图片
     */
    private isProductImageCdn;
    /**
     * 从 Markdown 中提取图片 URL
     * 格式: ![alt](url) 或 ![alt](url "title")
     * 增强版：支持更多图片格式和直接 URL 提取，优先大尺寸图片
     * @param markdown - Markdown 文本
     * @param _sourceUrl - 源 URL（用于处理相对路径，可选）
     */
    private extractImagesFromMarkdown;
    /**
     * 按图片质量排序
     * 大尺寸图片优先，缩略图靠后，无后缀原图优先
     */
    private sortImagesByQuality;
    /**
     * 检查是否是无效的图片 URL
     */
    private isInvalidImageUrl;
    /**
     * 从 HTML 中提取 og:image
     */
    private extractOgImage;
    /**
     * 从 HTML 中提取 Amazon 主图信息（高清图片 URL 和 alt 文本）
     * Amazon 产品页面的主图通常在 img 标签的 data-old-hires 属性中存储高清版本
     * alt 属性包含完整的商品描述信息
     * 例如: data-old-hires="https://m.media-amazon.com/images/I/71sNGYq5l-L._AC_SL1500_.jpg"
     *       alt="伊藤园 打磨、清澈的日本水 2升 8瓶 无标签 [ 盒子 ] [ 水 ] [ 软水 ]..."
     */
    private extractDataOldHires;
    /**
     * 从 HTML 中提取 Amazon 主图的完整信息（URL + alt 文本）
     * alt 文本通常包含完整的商品描述，是提取关键词的重要来源
     */
    extractAmazonMainImageInfo(html: string): {
        imageUrl?: string;
        altText?: string;
        productInfo?: string;
    };
    /**
     * 从 HTML 中提取标题
     */
    private extractTitle;
    /**
     * 从 Markdown 中提取专利数据
     * 用于从 Google Patents, USPTO, Justia 等数据源提取结构化专利信息
     * 增强版：提取更详细的专利信息
     */
    extractPatentDataFromMarkdown(markdown: string, url: string): Record<string, string | string[] | undefined>;
    /**
     * 从 Markdown 中提取专利图片 URL
     */
    private extractPatentImagesFromMarkdown;
    /**
     * 从 Markdown 中提取商标数据
     * 用于从 Trademarkia, Justia, USPTO 等数据源提取结构化商标信息
     * 增强版：提取更详细的商标信息
     */
    extractTrademarkDataFromMarkdown(markdown: string, url: string): Record<string, string | string[] | undefined>;
    /**
     * 从 Markdown 中提取商标图片 URL
     */
    private extractTrademarkImageFromMarkdown;
    /**
     * 从 Markdown 中提取电商产品数据
     * 用于从 Amazon, eBay, Walmart 等数据源提取产品信息
     * 增强版：提取更详细的产品信息
     */
    extractProductDataFromMarkdown(markdown: string, url: string): Record<string, string | string[] | Record<string, unknown> | undefined>;
    /**
     * 错误处理
     */
    private handleError;
    /**
     * Check if error is a 402 (payment required / credits exhausted) error
     */
    private is402Error;
    /**
     * Execute request with automatic key rotation on 402 errors
     */
    private executeWithRetry;
    /**
     * 直接爬取数据源网站的搜索页面并提取子链接
     * 用于从 Google Patents, FreePatentsOnline, Justia 等网站直接搜索
     *
     * @param baseUrl - 数据源的基础 URL
     * @param searchPath - 搜索路径模板，使用 {query} 作为关键词占位符
     * @param keywords - 搜索关键词
     * @param options - 爬取选项
     * @returns 搜索结果列表，包含子页面的完整内容
     */
    crawlDataSourceSearch(baseUrl: string, searchPath: string, keywords: string, options?: {
        maxResults?: number;
        timeout?: number;
        waitFor?: number;
        extractPatentData?: boolean;
    }): Promise<{
        success: boolean;
        results: Array<{
            url: string;
            title: string;
            description: string;
            patentNo?: string;
            country?: string;
            images: string[];
            markdown: string;
            extractedData: Record<string, unknown>;
        }>;
        error?: string;
    }>;
    /**
     * 从链接列表中提取相关的子链接
     * 过滤掉导航链接、外部链接等无关链接
     *
     * 改进版：使用专利链接专用过滤，更精确地匹配专利页面 URL
     */
    private extractRelevantLinks;
    /**
     * 从 markdown 内容中提取链接
     * 作为 links 数组为空时的备选方案
     *
     * 改进版：更宽松的链接提取，确保能提取到专利页面链接
     */
    private extractLinksFromMarkdown;
    /**
     * 专利链接过滤 - 根据各专利网站的 URL 格式精确匹配
     *
     * URL 格式研究：
     * - Google Patents: /patent/USD123456 或 /patent/US1234567A1
     * - Justia Patents: /patent/1234567
     * - FreePatentsOnline: /1234567.html 或 /y2014/0123456.html
     * - Lens.org: /lens/patent/US_1234567_A1 或 /lens/patent/123-456-789
     * - Espacenet: /patent/search/family/xxx/publication/US1234567A1
     *
     * 改进版：更宽松的匹配规则，确保不会过滤掉有效的专利链接
     */
    private filterPatentLinks;
    /**
     * 专门用于提取专利图片的增强方法
     * 优先提取专利附图，过滤无关图片
     */
    extractPatentMainImage(markdown: string, url: string): string | null;
    /**
     * 使用 JSON Schema 模式爬取页面
     * 这是 Firecrawl 推荐的 Amazon 爬取方式
     * 返回结构化的产品数据
     */
    scrapeWithJsonSchema(url: string, schema: Record<string, string>, options?: {
        timeout?: number;
        waitFor?: number;
    }): Promise<{
        success: boolean;
        data?: Record<string, unknown>;
        error?: string;
    }>;
    /**
     * 专门用于 Amazon 产品的爬取方法
     * 结合多种策略获取产品信息和主图
     */
    scrapeAmazonProduct(url: string): Promise<{
        success: boolean;
        title?: string;
        description?: string;
        brand?: string;
        price?: string;
        mainImageUrl?: string;
        altText?: string;
        features?: string[];
        error?: string;
    }>;
}
export declare const firecrawlAdapter: FirecrawlAdapter;
//# sourceMappingURL=firecrawlAdapter.d.ts.map