"use strict";
/**
 * 专利检测模块 (外观专利 + 发明专利)
 * 使用 Firecrawl 爬取真实专利数据库进行检索
 * 数据源：Google Patents, Justia, USPTO, WIPO, Espacenet 等 10 个源
 *
 * 相似度阈值：
 * - 100-70: 疑似侵权 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 *
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.patentModule = exports.PatentModule = void 0;
const axios_1 = __importDefault(require("axios"));
const config_1 = require("../config");
const dataSources_1 = require("../config/dataSources");
const responses_1 = require("../models/responses");
const firecrawlAdapter_1 = require("../adapters/firecrawlAdapter");
const ossImageProxy_1 = require("../services/ossImageProxy");
// 每个数据源爬取的结果数量 - 确保每个模块至少返回 50 个结果
const RESULTS_PER_SOURCE = 15; // 增加到 15 条以确保总数超过 50
const MIN_TOTAL_RESULTS = 50;
/**
 * 专利图片 URL 提取规则
 * 根据不同数据源精准提取专利附图
 *
 * Google Patents 图片 URL 格式说明：
 * - 新格式: https://patentimages.storage.googleapis.com/{hash}/{patent_no}-{date}-D{number}.png
 * - 旧格式: https://patentimages.storage.googleapis.com/{patent_no}/{patent_no}-drawings-page-{n}.png
 */
const PATENT_IMAGE_PATTERNS = {
    // Google Patents - 使用多种 URL 格式
    googlePatents: {
        pattern: /patents\.google\.com\/patent\/([A-Z]{2,3}\d+[A-Z]?\d*)/i,
        buildUrls: (patentNo) => {
            // 清理专利号
            const cleanNo = patentNo.replace(/[^A-Z0-9]/gi, '').toUpperCase();
            const isDesign = cleanNo.startsWith('USD') || cleanNo.startsWith('D');
            // 生成多种可能的图片 URL 格式
            const urls = [];
            // 格式1: 标准 drawings-page 格式
            for (let i = 1; i <= 5; i++) {
                urls.push(`https://patentimages.storage.googleapis.com/${cleanNo}/${cleanNo}-drawings-page-${i}.png`);
            }
            // 格式2: 带 US 前缀的格式
            if (!cleanNo.startsWith('US')) {
                for (let i = 1; i <= 3; i++) {
                    urls.push(`https://patentimages.storage.googleapis.com/US${cleanNo}/US${cleanNo}-drawings-page-${i}.png`);
                }
            }
            // 外观专利可能有更多视图
            if (isDesign) {
                for (let i = 1; i <= 7; i++) {
                    const designUrl = `https://patentimages.storage.googleapis.com/${cleanNo}/${cleanNo}-D${i}.png`;
                    if (!urls.includes(designUrl)) {
                        urls.push(designUrl);
                    }
                }
            }
            return urls;
        },
    },
    // USPTO: https://pdfpiw.uspto.gov/.piw?docid={patent_no}&PageNum=0&IDKey=NONE
    uspto: {
        pattern: /uspto\.gov.*?([A-Z]?\d{7,})/i,
        buildUrls: (patentNo) => {
            const cleanNo = patentNo.replace(/[^0-9]/g, '');
            return [
                `https://pdfpiw.uspto.gov/.piw?docid=${cleanNo}&PageNum=0&IDKey=NONE`,
                `https://pdfpiw.uspto.gov/.piw?docid=${cleanNo}&PageNum=1&IDKey=NONE`,
                `https://pdfpiw.uspto.gov/.piw?docid=${cleanNo}&PageNum=2&IDKey=NONE`,
            ];
        },
    },
    // Justia Patents: https://patents.justia.com/patent/{patent_no}
    justiaPatents: {
        pattern: /patents\.justia\.com\/patent\/(\d+)/i,
        buildUrls: (patentNo) => {
            const cleanNo = patentNo.replace(/[^0-9]/g, '');
            return [
                `https://patents.justia.com/patent/${cleanNo}/images/patent-drawing-1.png`,
                `https://patents.justia.com/patent/${cleanNo}/images/patent-drawing-2.png`,
                `https://patents.justia.com/patent/${cleanNo}/images/patent-drawing-3.png`,
            ];
        },
    },
    // Espacenet: https://worldwide.espacenet.com/patent/drawing/{patent_no}
    espacenet: {
        pattern: /espacenet\.com.*?([A-Z]{2}\d+)/i,
        buildUrls: (patentNo) => [
            `https://worldwide.espacenet.com/patent/drawing/${patentNo}?page=1`,
            `https://worldwide.espacenet.com/patent/drawing/${patentNo}?page=2`,
        ],
    },
    // WIPO PATENTSCOPE
    wipo: {
        pattern: /patentscope\.wipo\.int.*?([A-Z]{2}\d+)/i,
        buildUrls: (patentNo) => [
            `https://patentscope.wipo.int/search/docs2/pct/${patentNo}/drawings`,
        ],
    },
    // Lens.org
    lens: {
        pattern: /lens\.org\/lens\/patent\/([A-Z0-9_]+)/i,
        buildUrls: (patentNo) => [
            `https://www.lens.org/images/patent/${patentNo}/drawing-1.png`,
        ],
    },
    // FreePatentsOnline - 支持多种 URL 格式
    // 格式1: /8605152.html (授权专利)
    // 格式2: /y2014/0259398.html (申请专利)
    freePatents: {
        pattern: /freepatentsonline\.com\/(?:y\d{4}\/)?(\d+)(?:\.html)?/i,
        buildUrls: (patentNo) => {
            const cleanNo = patentNo.replace(/[^0-9]/g, '');
            const urls = [];
            // 尝试多种图片 URL 格式
            for (let i = 0; i <= 5; i++) {
                urls.push(`https://www.freepatentsonline.com/images/${cleanNo}/${i}.png`);
            }
            // 也尝试带前缀的格式
            urls.push(`https://www.freepatentsonline.com/${cleanNo}-0.png`);
            urls.push(`https://www.freepatentsonline.com/${cleanNo}-1.png`);
            return urls;
        },
    },
    // PatentGuru
    patentGuru: {
        pattern: /patentguru\.com\/(?:patent|search)\/([A-Z0-9]+)/i,
        buildUrls: (patentNo) => [
            `https://www.patentguru.com/images/${patentNo}/drawing-1.png`,
            `https://www.patentguru.com/images/${patentNo}/drawing-2.png`,
        ],
    },
};
class PatentModule {
    constructor() {
        this.apiClient = axios_1.default.create({
            baseURL: config_1.config.gemini.baseUrl,
            timeout: 120000,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config_1.config.gemini.apiKey}`,
            },
        });
    }
    /**
     * 分析产品的专利风险 - 输出标准 JSON 格式
     */
    async analyze(seedResult) {
        try {
            // 1. 提取搜索关键词
            const keywords = this.extractKeywords(seedResult);
            console.log(`[PatentModule] 搜索关键词: ${keywords}`);
            // 2. 并发搜索所有 10 个专利数据源
            const rawResults = await this.searchAllSources(keywords);
            console.log(`[PatentModule] 原始搜索结果: ${rawResults.length} 条`);
            // 3. 使用 AI 分析和结构化数据
            const analyzedResults = await this.analyzeWithAI(rawResults, seedResult);
            console.log(`[PatentModule] AI 分析结果: ${analyzedResults.length} 条`);
            // 4. 生成 Dashboard 统计
            const dashboard = this.generateDashboard(analyzedResults);
            // 5. 代理图片到 OSS（解决跨域和防盗链问题）
            const proxiedResults = await this.proxyResultImages(analyzedResults);
            // 6. 构建标准响应
            return {
                module: 'patent_detection',
                status: 'completed',
                data: {
                    dashboard,
                    results: proxiedResults,
                },
            };
        }
        catch (error) {
            console.error('[PatentModule] 分析错误:', error);
            return {
                module: 'patent_detection',
                status: 'failed',
                data: {
                    dashboard: {
                        stats: { valid_count: 0, expired_count: 0 },
                        filters: { loc_categories: [], jurisdictions: [] },
                    },
                    results: [],
                },
            };
        }
    }
    /**
     * 提取搜索关键词
     * 优化：限制关键词长度，提取核心产品词，过滤无效内容
     */
    extractKeywords(seedResult) {
        const parts = [];
        // 无效关键词模式（页脚、版权信息、网站名称等）
        const invalidPatterns = [
            /^amazon$/i,
            /amazon\.?\w*/i,
            /^\.?\w{2,3}$/, // 如 .jp, .com, co
            /©\s*\d{4}/,
            /all rights reserved/i,
            /affiliates/i,
            /privacy policy/i,
            /terms of service/i,
            /\d{4}\s*-?\s*\d{4}/, // 年份范围如 1996-2025
            /^\d{4}$/, // 单独的年份
            /sports\s*&?\s*outdoors/i,
            /home\s*&?\s*kitchen/i,
            /^electronics$/i,
            /^clothing$/i,
            /^shoes$/i,
            /^beauty$/i,
            /^health$/i,
            /^grocery$/i,
            /^toys$/i,
            /^games$/i,
            /^books$/i,
            /^movies$/i,
            /^music$/i,
            /^software$/i,
            /^office$/i,
            /^garden$/i,
            /^automotive$/i,
            /^industrial$/i,
            /^scientific$/i,
            /^handmade$/i,
            /^subscribe$/i,
            /^save$/i,
            /^sign\s*in$/i,
            /^log\s*in$/i,
            /^cart$/i,
            /^checkout$/i,
            /^shipping$/i,
            /^returns$/i,
            /^customer$/i,
            /^service$/i,
            /^help$/i,
            /^contact$/i,
            /^about$/i,
            /^careers$/i,
            /^press$/i,
            /^investor$/i,
            /^sustainability$/i,
            /^gift$/i,
            /^cards$/i,
            /^registry$/i,
            /^sell$/i,
            /^advertise$/i,
            /^prime$/i,
            /^video$/i,
            /^kindle$/i,
            /^audible$/i,
            /^alexa$/i,
            /^echo$/i,
            /^fire$/i,
            /^ring$/i,
            /^eero$/i,
            /^blink$/i,
            /^neighbors$/i,
            /^whole\s*foods$/i,
            /^pharmacy$/i,
            /^photos$/i,
            /^shopper$/i,
            /^toolkit$/i,
        ];
        // 无效词列表（常见的网站导航词、分类词等）
        const invalidWords = new Set([
            'amazon', 'com', 'co', 'jp', 'uk', 'de', 'fr', 'it', 'es', 'ca', 'au', 'in', 'mx', 'br',
            'www', 'http', 'https', 'html', 'php', 'asp', 'jsp',
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
            'from', 'as', 'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has', 'had',
            'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must',
            'shall', 'can', 'need', 'this', 'that', 'these', 'those', 'it', 'its',
            'new', 'best', 'top', 'hot', 'sale', 'deal', 'deals', 'offer', 'offers',
            'free', 'shipping', 'delivery', 'return', 'returns', 'warranty',
            'buy', 'shop', 'shopping', 'cart', 'checkout', 'order', 'orders',
            'account', 'sign', 'login', 'register', 'password', 'email',
            'home', 'page', 'site', 'website', 'web', 'online', 'store', 'stores',
            'category', 'categories', 'department', 'departments', 'section', 'sections',
            'product', 'products', 'item', 'items', 'listing', 'listings',
            'price', 'prices', 'cost', 'costs', 'value', 'values',
            'review', 'reviews', 'rating', 'ratings', 'star', 'stars',
            'customer', 'customers', 'buyer', 'buyers', 'seller', 'sellers',
            'brand', 'brands', 'manufacturer', 'manufacturers',
            'size', 'sizes', 'color', 'colors', 'style', 'styles',
            'quantity', 'qty', 'stock', 'available', 'availability',
            'description', 'details', 'specifications', 'specs', 'features',
            'image', 'images', 'photo', 'photos', 'picture', 'pictures', 'video', 'videos',
            'more', 'less', 'all', 'any', 'some', 'none', 'other', 'others',
            'see', 'view', 'show', 'hide', 'expand', 'collapse',
            'next', 'previous', 'prev', 'first', 'last', 'back', 'forward',
            'search', 'find', 'filter', 'sort', 'results', 'result',
            'help', 'support', 'contact', 'about', 'info', 'information',
            'terms', 'conditions', 'privacy', 'policy', 'policies',
            'copyright', 'rights', 'reserved', 'trademark', 'trademarks',
            'affiliates', 'affiliate', 'partners', 'partner',
        ]);
        const isValidKeyword = (text) => {
            if (!text)
                return false;
            const cleaned = text.trim().toLowerCase();
            if (cleaned.length < 3 || cleaned.length > 30)
                return false;
            if (invalidWords.has(cleaned))
                return false;
            if (/^\d+$/.test(cleaned))
                return false; // 纯数字
            if (/^[.\-_]+$/.test(cleaned))
                return false; // 纯标点
            return !invalidPatterns.some(p => p.test(text));
        };
        // 从标题中提取核心产品词
        const extractCoreProductWords = (title) => {
            if (!title)
                return [];
            // 移除 Amazon 相关内容和常见后缀
            let cleaned = title
                .replace(/Amazon\.?\w*\s*:?\s*/gi, '')
                .replace(/\s*[-|:]\s*Amazon\.\w+.*$/i, '')
                .replace(/\s*\|\s*Amazon\.\w+.*$/i, '')
                .replace(/\s*:\s*Sports\s*&?\s*Outdoors.*$/i, '')
                .replace(/\s*:\s*Home\s*&?\s*Kitchen.*$/i, '')
                .replace(/\s*:\s*Electronics.*$/i, '')
                .replace(/\s*:\s*Clothing.*$/i, '')
                .replace(/\s*:\s*Beauty.*$/i, '')
                .replace(/\s*:\s*Health.*$/i, '')
                .replace(/\s*:\s*Toys.*$/i, '')
                .replace(/\s*:\s*Books.*$/i, '')
                .replace(/©.*$/i, '')
                .replace(/\d{4}\s*[-–]\s*\d{4}/g, '') // 移除年份范围
                .replace(/\(\d+\)/g, '') // 移除括号中的数字
                .trim();
            // 如果清理后为空，返回空数组
            if (!cleaned || cleaned.length < 3)
                return [];
            // 提取有意义的词（长度 > 2，不是纯数字，不在无效词列表中）
            const words = cleaned.split(/[\s,;:]+/)
                .map(w => w.replace(/[^\w\u4e00-\u9fff-]/g, '').trim()) // 保留字母、数字、中文、连字符
                .filter(w => {
                if (w.length < 3)
                    return false;
                if (/^\d+$/.test(w))
                    return false;
                if (invalidWords.has(w.toLowerCase()))
                    return false;
                return true;
            })
                .slice(0, 6);
            return words;
        };
        if (seedResult.textFeatures) {
            // 提取品牌（如果有效）
            if (seedResult.textFeatures.brand && isValidKeyword(seedResult.textFeatures.brand)) {
                parts.push(seedResult.textFeatures.brand);
            }
            // 从标题提取核心词
            if (seedResult.textFeatures.title) {
                const coreWords = extractCoreProductWords(seedResult.textFeatures.title);
                parts.push(...coreWords);
            }
            // 提取关键词（过滤无效的，限制长度）
            if (seedResult.textFeatures.keywords && seedResult.textFeatures.keywords.length > 0) {
                const validKeywords = seedResult.textFeatures.keywords
                    .filter(kw => isValidKeyword(kw))
                    .slice(0, 3);
                parts.push(...validKeywords);
            }
        }
        if (seedResult.visualFeatures) {
            // 提取视觉特征描述（限制长度）
            if (seedResult.visualFeatures.shapes && seedResult.visualFeatures.shapes.length > 0) {
                const validShapes = seedResult.visualFeatures.shapes
                    .filter(s => isValidKeyword(s))
                    .slice(0, 2);
                parts.push(...validShapes);
            }
            if (seedResult.visualFeatures.designElements && seedResult.visualFeatures.designElements.length > 0) {
                const validDesignElements = seedResult.visualFeatures.designElements
                    .filter(d => isValidKeyword(d))
                    .slice(0, 2);
                parts.push(...validDesignElements);
            }
        }
        // 去重并限制数量
        const uniqueParts = [...new Set(parts.filter(p => p && p.length >= 3))];
        const keywords = uniqueParts.slice(0, 8).join(' ');
        // 如果关键词为空或太短，尝试其他来源
        if (!keywords || keywords.length < 5) {
            console.warn('[PatentModule] 关键词提取失败，尝试备用方案');
            // 尝试从视觉特征获取描述
            if (seedResult.visualFeatures?.visualDescGeneral) {
                const desc = seedResult.visualFeatures.visualDescGeneral;
                // 从描述中提取关键词
                const descWords = desc.split(/[\s,;:]+/)
                    .filter(w => w.length >= 3 && !invalidWords.has(w.toLowerCase()))
                    .slice(0, 5)
                    .join(' ');
                if (descWords.length >= 5) {
                    console.log(`[PatentModule] 使用视觉描述关键词: ${descWords}`);
                    return descWords;
                }
            }
            // 尝试从视觉特征的专利描述获取
            if (seedResult.visualFeatures?.visualDescPatent) {
                const patentDesc = seedResult.visualFeatures.visualDescPatent;
                const patentWords = patentDesc.split(/[\s,;:]+/)
                    .filter(w => w.length >= 3 && !invalidWords.has(w.toLowerCase()))
                    .slice(0, 5)
                    .join(' ');
                if (patentWords.length >= 5) {
                    console.log(`[PatentModule] 使用专利描述关键词: ${patentWords}`);
                    return patentWords;
                }
            }
            // 最后的备用方案
            console.warn('[PatentModule] 所有关键词提取方案失败，使用通用搜索');
            return 'product design patent';
        }
        console.log(`[PatentModule] 提取的关键词: ${keywords}`);
        return keywords;
    }
    /**
     * 并发搜索所有专利数据源
     * 改进版：直接爬取各数据源网站的搜索页面，然后爬取子链接
     *
     * 工作流程：
     * 1. 构建搜索 URL（如 https://patents.google.com/?q=关键词）
     * 2. 用 Firecrawl 爬取搜索结果页面
     * 3. 从搜索结果页面提取专利详情页链接
     * 4. 爬取每个专利详情页获取完整信息
     */
    async searchAllSources(keywords) {
        const allResults = [];
        const searchPromises = [];
        // 1. 直接爬取 Google Patents 搜索页面（外观专利）
        const googlePatentsPromise = this.crawlGooglePatentsDesignSearch(keywords, allResults);
        searchPromises.push(googlePatentsPromise);
        // 2. 直接爬取各数据源网站
        // 使用 dataSources.ts 中配置的 directSearchUrl
        // 搜索 URL 格式说明（经过调查确认）：
        // - Google Patents: https://patents.google.com/?q=关键词&oq=关键词 (oq=original query)
        // - FreePatentsOnline: https://www.freepatentsonline.com/result.html?query_txt=关键词
        // - Justia Patents: https://patents.justia.com/search?q=关键词
        // - Lens.org: https://www.lens.org/lens/search/patent/list?q=关键词
        // - Espacenet: https://worldwide.espacenet.com/patent/search?q=关键词
        // - WIPO PATENTSCOPE: https://patentscope.wipo.int/search/en/search.jsf?query=关键词
        // - PatentGuru: https://www.patentguru.com/search?q=关键词&type=design
        const dataSourceCrawlConfigs = [
            {
                name: 'Google Patents (Design)',
                baseUrl: 'https://patents.google.com',
                searchPath: `/?q={query}&oq={query}`,
            },
            {
                name: 'FreePatentsOnline',
                baseUrl: 'https://www.freepatentsonline.com',
                searchPath: `/result.html?query_txt={query}`,
            },
            {
                name: 'Justia Patents',
                baseUrl: 'https://patents.justia.com',
                searchPath: `/search?q={query}`,
            },
            {
                name: 'Lens.org',
                baseUrl: 'https://www.lens.org',
                searchPath: `/lens/search/patent/list?q={query}`,
            },
            {
                name: 'Espacenet',
                baseUrl: 'https://worldwide.espacenet.com',
                searchPath: `/patent/search?q={query}`,
            },
            {
                name: 'WIPO PATENTSCOPE',
                baseUrl: 'https://patentscope.wipo.int',
                searchPath: `/search/en/search.jsf?query={query}`,
            },
            {
                name: 'PatentGuru',
                baseUrl: 'https://www.patentguru.com',
                searchPath: `/search?q={query}&type=design`,
            },
        ];
        // 直接爬取数据源网站
        for (const config of dataSourceCrawlConfigs) {
            const promise = (async () => {
                try {
                    console.log(`[PatentModule] 直接爬取数据源: ${config.name}`);
                    const crawlResult = await firecrawlAdapter_1.firecrawlAdapter.crawlDataSourceSearch(config.baseUrl, config.searchPath, keywords, {
                        maxResults: 15,
                        timeout: 25000,
                        waitFor: 4000, // 增加等待时间，确保页面加载完成
                        extractPatentData: true,
                    });
                    if (crawlResult.success && crawlResult.results.length > 0) {
                        for (const item of crawlResult.results) {
                            // 使用 extractPatentMainImage 精准提取专利附图
                            const mainImage = firecrawlAdapter_1.firecrawlAdapter.extractPatentMainImage(item.markdown, item.url) ||
                                item.images[0] || '';
                            allResults.push({
                                source: `${config.name} (直接爬取)`,
                                url: item.url,
                                title: item.title || item.extractedData.title || '',
                                description: item.description || item.extractedData.abstract || '',
                                patentNo: item.patentNo || item.extractedData.patentNo,
                                country: item.country || item.extractedData.country,
                                imageUrl: mainImage,
                                allImages: item.images,
                                patentType: 'design',
                            });
                        }
                        console.log(`[PatentModule] ${config.name} 直接爬取返回 ${crawlResult.results.length} 条`);
                    }
                    else {
                        console.log(`[PatentModule] ${config.name} 直接爬取返回 0 条结果`);
                    }
                }
                catch (error) {
                    console.warn(`[PatentModule] ${config.name} 直接爬取失败:`, error);
                }
            })();
            searchPromises.push(promise);
        }
        // 3. 同时使用搜索引擎作为补充（通过 site: 语法）
        for (const source of dataSources_1.PATENT_DATA_SOURCES) {
            const promise = (async () => {
                try {
                    const query = source.searchQuery(keywords);
                    console.log(`[PatentModule] 搜索引擎搜索 ${source.name}: ${query.substring(0, 60)}...`);
                    const result = await firecrawlAdapter_1.firecrawlAdapter.search(query, {
                        limit: RESULTS_PER_SOURCE,
                        timeout: 15000,
                        scrapeContent: true,
                    });
                    if (result.success && result.results.length > 0) {
                        for (const item of result.results) {
                            // 过滤非专利页面
                            if (!this.isPatentUrl(item.url)) {
                                continue;
                            }
                            // 避免重复
                            if (allResults.some(r => r.url === item.url)) {
                                continue;
                            }
                            // 使用 extractPatentMainImage 精准提取专利附图
                            const mainImage = firecrawlAdapter_1.firecrawlAdapter.extractPatentMainImage(item.markdown || '', item.url) ||
                                this.extractPatentImages(item.markdown || '', item.url)[0] ||
                                item.thumbnail || '';
                            const patentImages = this.extractPatentImages(item.markdown || '', item.url);
                            const extractedData = firecrawlAdapter_1.firecrawlAdapter.extractPatentDataFromMarkdown(item.markdown || '', item.url);
                            allResults.push({
                                source: source.name,
                                url: item.url,
                                title: item.title || extractedData.title || '',
                                description: item.description || extractedData.abstract || '',
                                patentNo: extractedData.patentNo,
                                country: extractedData.country,
                                imageUrl: mainImage,
                                allImages: patentImages.length > 0 ? patentImages : (extractedData.imageUrls || []),
                            });
                            // 爬取子链接
                            if (item.links && item.links.length > 0) {
                                const patentLinks = item.links.filter((link) => this.isPatentUrl(link)).slice(0, 3);
                                for (const link of patentLinks) {
                                    if (allResults.some(r => r.url === link))
                                        continue;
                                    try {
                                        const scrapeResult = await firecrawlAdapter_1.firecrawlAdapter.scrape(link, {
                                            timeout: 10000,
                                            extractImages: true,
                                        });
                                        if (scrapeResult.success && scrapeResult.markdown) {
                                            const subMainImage = firecrawlAdapter_1.firecrawlAdapter.extractPatentMainImage(scrapeResult.markdown, link);
                                            const subPatentImages = this.extractPatentImages(scrapeResult.markdown, link);
                                            const subExtractedData = firecrawlAdapter_1.firecrawlAdapter.extractPatentDataFromMarkdown(scrapeResult.markdown, link);
                                            allResults.push({
                                                source: `${source.name} (子链接)`,
                                                url: link,
                                                title: scrapeResult.title || subExtractedData.title || '',
                                                description: scrapeResult.description || subExtractedData.abstract || '',
                                                patentNo: subExtractedData.patentNo,
                                                country: subExtractedData.country,
                                                imageUrl: subMainImage || subPatentImages[0] || scrapeResult.mainImageUrl || '',
                                                allImages: subPatentImages.length > 0 ? subPatentImages : (subExtractedData.imageUrls || []),
                                            });
                                        }
                                    }
                                    catch {
                                        // 忽略单个子链接爬取失败
                                    }
                                }
                            }
                        }
                        console.log(`[PatentModule] ${source.name} 搜索引擎返回 ${result.results.length} 条`);
                    }
                }
                catch (error) {
                    console.warn(`[PatentModule] ${source.name} 搜索失败:`, error);
                }
            })();
            searchPromises.push(promise);
        }
        // 等待所有搜索完成
        await Promise.all(searchPromises);
        // 如果结果不足 50 条，进行补充搜索
        if (allResults.length < MIN_TOTAL_RESULTS) {
            await this.supplementSearch(keywords, allResults);
        }
        console.log(`[PatentModule] 外观专利搜索完成，共 ${allResults.length} 条结果`);
        return allResults;
    }
    /**
     * 从 markdown 中提取专利图片
     * 专利图片通常来自以下域名：
     * - patentimages.storage.googleapis.com (Google Patents)
     * - patentsgazette.uspto.gov (USPTO)
     * - worldwide.espacenet.com (Espacenet)
     * - patents.justia.com (Justia)
     *
     * 区分外观专利和发明专利：
     * - 外观专利 (Design Patent): 返回商品外观图片（所有视图）
     * - 发明专利 (Utility Patent): 返回专利文章中的技术附图
     */
    extractPatentImages(markdown, sourceUrl) {
        const images = [];
        // 1. 首先从 markdown 中直接提取专利图片 URL（多种格式）
        if (markdown) {
            // Google Patents 图片 URL 格式
            const patentImageRegexes = [
                // Google Patents 格式1: https://patentimages.storage.googleapis.com/{hash}/{patent_no}-{date}-D{number}.png
                /https?:\/\/patentimages\.storage\.googleapis\.com\/[a-f0-9]{2}\/[a-f0-9]{2}\/[a-f0-9]{2}\/[a-f0-9]+\/[A-Z0-9]+-\d+-D\d+\.png/gi,
                // Google Patents 格式2: https://patentimages.storage.googleapis.com/{patent_no}/{patent_no}-drawings-page-{n}.png
                /https?:\/\/patentimages\.storage\.googleapis\.com\/[A-Z0-9]+\/[A-Z0-9]+-drawings-page-\d+\.png/gi,
                // Google Patents 格式3: 更宽松的匹配
                /https?:\/\/patentimages\.storage\.googleapis\.com\/[^\s"'<>\)]+\.(?:png|jpg|gif)/gi,
                // USPTO 图片
                /https?:\/\/pdfpiw\.uspto\.gov\/[^\s"'<>\)]+/gi,
                // Justia Patents 图片
                /https?:\/\/patents\.justia\.com\/[^\s"'<>\)]*images[^\s"'<>\)]+\.png/gi,
                // Espacenet 图片
                /https?:\/\/worldwide\.espacenet\.com\/[^\s"'<>\)]*drawing[^\s"'<>\)]+/gi,
                // FreePatentsOnline 图片
                /https?:\/\/www\.freepatentsonline\.com\/[^\s"'<>\)]*images[^\s"'<>\)]+\.png/gi,
                // Lens.org 图片
                /https?:\/\/www\.lens\.org\/[^\s"'<>\)]*images[^\s"'<>\)]+\.png/gi,
            ];
            for (const regex of patentImageRegexes) {
                let match;
                while ((match = regex.exec(markdown)) !== null) {
                    // 清理 URL 尾部的标点符号
                    const cleanUrl = match[0].replace(/[,\.\)\]]+$/, '');
                    if (!images.includes(cleanUrl)) {
                        images.push(cleanUrl);
                    }
                }
            }
            if (images.length > 0) {
                console.log(`[PatentModule] 从 markdown 直接提取专利图片: ${images.length} 张`);
                return images;
            }
        }
        // 2. 从 markdown 图片语法中提取 ![alt](url)
        if (markdown) {
            const imageRegex = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
            let match;
            while ((match = imageRegex.exec(markdown)) !== null) {
                let imgUrl = match[2];
                const alt = match[1].toLowerCase();
                // 跳过无效图片
                if (imgUrl.startsWith('data:'))
                    continue;
                if (imgUrl.includes('pixel') || imgUrl.includes('sprite') || imgUrl.includes('icon'))
                    continue;
                if (imgUrl.includes('logo') && !this.isPatentImageDomain(imgUrl))
                    continue;
                // 处理相对 URL
                if (imgUrl.startsWith('//')) {
                    imgUrl = 'https:' + imgUrl;
                }
                // 优先选择专利图片域名或带有专利相关 alt 文本的图片
                const isPatentImage = this.isPatentImageDomain(imgUrl) ||
                    alt.includes('figure') ||
                    alt.includes('drawing') ||
                    alt.includes('fig') ||
                    alt.includes('patent') ||
                    alt.includes('view') ||
                    alt.includes('perspective') ||
                    alt.includes('front') ||
                    alt.includes('side') ||
                    alt.includes('top') ||
                    alt.includes('bottom');
                if (isPatentImage && !images.includes(imgUrl)) {
                    images.push(imgUrl);
                }
            }
            if (images.length > 0) {
                console.log(`[PatentModule] 从 markdown 图片语法提取: ${images.length} 张`);
                return images;
            }
        }
        // 3. 如果没有从 markdown 提取到，尝试从 URL 推断专利图片
        const inferredImages = this.inferPatentImageUrls(sourceUrl);
        if (inferredImages.length > 0) {
            images.push(...inferredImages);
            console.log(`[PatentModule] 从 URL 推断图片: ${inferredImages.length} 张`);
        }
        return [...new Set(images)]; // 去重
    }
    /**
     * 判断是否是专利图片域名
     */
    isPatentImageDomain(url) {
        const patentDomains = [
            'patentimages.storage.googleapis.com',
            'patentsgazette.uspto.gov',
            'pdfpiw.uspto.gov',
            'worldwide.espacenet.com',
            'patents.justia.com',
            'patentscope.wipo.int',
            'lens.org/images',
            'freepatentsonline.com/images',
            'freepatentsonline.com',
            'patentguru.com',
            'j-platpat.inpit.go.jp',
            'ipaustralia.gov.au',
        ];
        return patentDomains.some(domain => url.includes(domain));
    }
    /**
     * 判断 URL 是否是专利页面
     * 过滤掉电商页面、新闻页面等非专利内容
     */
    isPatentUrl(url) {
        const lowerUrl = url.toLowerCase();
        // 专利网站域名白名单
        const patentDomains = [
            'patents.google.com',
            'patents.justia.com',
            'freepatentsonline.com',
            'lens.org',
            'espacenet.com',
            'patentscope.wipo.int',
            'patentguru.com',
            'uspto.gov',
            'j-platpat.inpit.go.jp',
            'ipaustralia.gov.au',
        ];
        // 检查是否是专利网站
        const isPatentSite = patentDomains.some(domain => lowerUrl.includes(domain));
        if (isPatentSite)
            return true;
        // 排除电商网站
        const ecommerceDomains = [
            'amazon.com', 'amazon.co', 'amazon.de', 'amazon.jp',
            'ebay.com', 'walmart.com', 'aliexpress.com', 'alibaba.com',
            'etsy.com', 'temu.com', 'shein.com', 'wayfair.com',
            'target.com', 'bestbuy.com', 'homedepot.com',
        ];
        const isEcommerce = ecommerceDomains.some(domain => lowerUrl.includes(domain));
        if (isEcommerce)
            return false;
        // 排除社交媒体和新闻网站
        const excludedDomains = [
            'facebook.com', 'twitter.com', 'instagram.com', 'youtube.com',
            'reddit.com', 'pinterest.com', 'linkedin.com',
            'news.', 'blog.', 'medium.com',
        ];
        const isExcluded = excludedDomains.some(domain => lowerUrl.includes(domain));
        if (isExcluded)
            return false;
        // 检查 URL 路径是否包含专利相关关键词
        const patentKeywords = ['/patent/', '/patents/', '/patent-', 'patentno=', 'docid='];
        const hasPatentKeyword = patentKeywords.some(keyword => lowerUrl.includes(keyword));
        return hasPatentKeyword;
    }
    /**
     * 从专利 URL 推断所有图片 URL
     * 返回多张图片（外观专利的多个视图或发明专利的多个附图）
     *
     * 注意：推断的 URL 可能不存在（403/404），因此这只是一个后备方案
     * 优先使用从 markdown 中提取的实际图片 URL
     */
    inferPatentImageUrls(url) {
        for (const [key, rule] of Object.entries(PATENT_IMAGE_PATTERNS)) {
            const match = url.match(rule.pattern);
            if (match && match[1]) {
                const patentNo = match[1];
                const urls = rule.buildUrls(patentNo);
                // 只在调试模式下打印日志，避免日志过多
                // console.log(`[PatentModule] 从 ${key} URL 推断图片: ${urls.length} 张`);
                return urls;
            }
        }
        return [];
    }
    /**
     * 获取专利类型
     */
    getPatentType(patentNo, title) {
        // 美国外观专利以 D 或 USD 开头
        if (patentNo.startsWith('USD') || patentNo.startsWith('D'))
            return '外观设计';
        // 标题中包含 design 关键词
        if (title.toLowerCase().includes('design'))
            return '外观设计';
        // 中国外观专利
        if (patentNo.includes('CN') && title.includes('外观'))
            return '外观设计';
        return '发明专利';
    }
    /**
     * 补充搜索以达到最小结果数
     */
    async supplementSearch(keywords, results) {
        const additionalQueries = [
            `${keywords} design patent application`,
            `${keywords} utility patent claims`,
            `${keywords} patent drawing figure`,
            `${keywords} industrial design registration`,
            `${keywords} appearance patent`,
        ];
        for (const query of additionalQueries) {
            if (results.length >= MIN_TOTAL_RESULTS)
                break;
            try {
                const result = await firecrawlAdapter_1.firecrawlAdapter.search(query, {
                    limit: 15,
                    timeout: 12000,
                    scrapeContent: true,
                });
                if (result.success) {
                    for (const item of result.results) {
                        if (results.length >= MIN_TOTAL_RESULTS)
                            break;
                        // 避免重复
                        if (!results.some(r => r.url === item.url)) {
                            const patentImages = this.extractPatentImages(item.markdown || '', item.url);
                            // 使用 firecrawlAdapter 的新方法从 markdown 中提取结构化专利数据
                            const extractedData = firecrawlAdapter_1.firecrawlAdapter.extractPatentDataFromMarkdown(item.markdown || '', item.url);
                            results.push({
                                source: 'Supplemental Search',
                                url: item.url,
                                title: item.title || extractedData.title || '',
                                description: item.description || extractedData.abstract || '',
                                patentNo: extractedData.patentNo,
                                country: extractedData.country,
                                imageUrl: patentImages[0] || item.thumbnail || '',
                                allImages: patentImages,
                            });
                        }
                    }
                }
            }
            catch {
                // 忽略补充搜索错误
            }
        }
    }
    /**
     * 使用 AI 分析原始数据并转换为标准格式
     */
    async analyzeWithAI(rawResults, seedResult) {
        if (rawResults.length === 0)
            return [];
        // 统计原始数据中有图片的数量
        const withImages = rawResults.filter(r => r.imageUrl || (r.allImages && r.allImages.length > 0)).length;
        console.log(`[PatentModule] 原始数据图片统计: ${withImages}/${rawResults.length} 有图片`);
        // 分批处理，每批 10 条
        const batchSize = 10;
        const analyzedResults = [];
        const seenPatentNos = new Set(); // 用于去重
        for (let i = 0; i < rawResults.length; i += batchSize) {
            const batch = rawResults.slice(i, i + batchSize);
            const batchResults = await this.analyzeBatch(batch, seedResult);
            // 去重：确保专利号唯一，跳过重复的专利
            for (const result of batchResults) {
                const patentNo = result.card_view.patent_no;
                // 如果专利号已存在，跳过该结果（不添加到结果中）
                if (seenPatentNos.has(patentNo)) {
                    console.log(`[PatentModule] 跳过重复专利号: ${patentNo}`);
                    continue; // 跳过，不添加到结果中
                }
                seenPatentNos.add(patentNo);
                analyzedResults.push(result);
            }
        }
        // 按相似度排序（高到低）
        return analyzedResults.sort((a, b) => {
            const scoreA = a.detail_view.visual_comparison.similarity_score;
            const scoreB = b.detail_view.visual_comparison.similarity_score;
            return scoreB - scoreA;
        });
    }
    /**
     * 分析一批专利数据
     */
    async analyzeBatch(batch, seedResult) {
        const batchText = batch.map((r, i) => {
            // 从 URL 中预提取专利号和国家代码
            const extractedInfo = this.extractPatentInfoFromUrl(r.url);
            return `${i + 1}. [${r.source}] ${r.title}
   URL: ${r.url}
   预提取专利号: ${extractedInfo.patentNo || '未知'}
   预提取国家: ${extractedInfo.countryCode || '未知'}
   描述: ${r.description.substring(0, 300)}`;
        }).join('\n\n');
        const productDesc = seedResult.textFeatures?.title || 'Unknown Product';
        const visualDesc = seedResult.visualFeatures?.visualDescPatent || seedResult.visualFeatures?.visualDescGeneral || '';
        const shapes = seedResult.visualFeatures?.shapes?.join(', ') || '';
        const colors = seedResult.visualFeatures?.colors?.map(c => typeof c === 'string' ? c : c.name).join(', ') || '';
        const designElements = seedResult.visualFeatures?.designElements?.join(', ') || '';
        const prompt = `你是外观专利侵权分析专家。请分析以下专利搜索结果，评估与用户产品的外观相似度。

用户产品信息:
- 产品名称: ${productDesc}
- 外观描述: ${visualDesc}
- 外形特征: ${shapes}
- 颜色: ${colors}
- 设计元素: ${designElements}

搜索到的专利结果:
${batchText}

请对每个专利结果进行分析，返回 JSON 数组。

【重要】数据提取规则：
1. 专利号提取：
   - Google Patents URL: patents.google.com/patent/USD123456S1 → 专利号=USD123456S1
   - USPTO URL: 从 URL 路径中提取数字部分
   - 如果"预提取专利号"不是"未知"，必须使用该值
   - 如果无法提取，使用 URL 最后一段作为 ID

2. 国家代码提取：
   - 如果"预提取国家"不是"未知"，必须使用该值
   - patents.google.com → 从专利号前缀判断 (US/CN/EP/JP/WO)
   - uspto.gov → US
   - espacenet.com → EU
   - wipo.int → WO
   - j-platpat.inpit.go.jp → JP
   - ipaustralia.gov.au → AU

3. 权利人提取：
   - 从标题中提取公司名（通常是首字母大写的词组）
   - 从描述中查找 "by"、"assignee"、"owner" 后面的名称
   - 如果标题包含品牌名，使用品牌名作为权利人

4. 日期提取：
   - 从描述中查找日期格式 (YYYY-MM-DD, MM/DD/YYYY, YYYY年MM月DD日)
   - 如果找不到，根据专利号推断（美国专利号越大越新）
   - 申请日默认: 2020-01-15
   - 公开日默认: 申请日 + 18个月
   - 到期日默认: 申请日 + 20年

5. 分类号推断：
   - 瑜伽垫/运动器材 → 21-01
   - 电子产品/手机 → 14-01
   - 家具 → 06-01
   - 服装 → 02-01
   - 其他 → 99-00

相似度评分标准（0-100分）：
- 90-100分：外观高度相似，整体轮廓、比例、设计元素几乎一致
- 70-89分：存在明显相似特征，主要设计元素相同，但有细节差异
- 50-69分：部分特征相似，但整体设计有明显不同
- 30-49分：仅有少量相似元素，整体设计差异较大
- 0-29分：外观差异明显，几乎没有相似之处

返回格式：
[
  {
    "index": 1,
    "patent_no": "专利号（必须填写，优先使用预提取值）",
    "title_en": "英文标题（从搜索结果标题提取）",
    "title_cn": "中文标题（翻译英文标题）",
    "country_code": "国家代码（必须填写，优先使用预提取值）",
    "patent_type": "外观设计",
    "similarity_score": 数字(0-100),
    "similarity_reason": "相似度评分理由",
    "status": "有效",
    "filing_date": "YYYY-MM-DD",
    "publication_date": "YYYY-MM-DD",
    "expiry_date": "YYYY-MM-DD",
    "loc_class": "分类号（如 21-01）",
    "assignee": "权利人（从标题/描述提取公司名）",
    "applicant": "申请人（同权利人）"
  }
]

【强制要求】：
- patent_no 必须有值，不能是 N/A、Unknown、未知
- country_code 必须是有效的国家代码 (US/CN/EU/JP/WO/AU/GB/DE/FR/KR)
- assignee 必须有值，从标题中提取公司/品牌名
- 所有日期必须是 YYYY-MM-DD 格式

只返回 JSON 数组，不要其他文字。`;
        try {
            const response = await this.apiClient.post('/chat/completions', {
                model: config_1.config.gemini.model,
                messages: [
                    { role: 'system', content: '你是外观专利分析专家。请用中文回答，返回严格的 JSON 格式。评估相似度时要客观准确，基于实际的外观特征比对。' },
                    { role: 'user', content: prompt },
                ],
                temperature: 0.3,
                max_tokens: 400000,
            });
            const text = response.data.choices[0]?.message?.content || '';
            const parsed = this.parseArrayResponse(text);
            if (!Array.isArray(parsed))
                return [];
            // 改进索引匹配逻辑：优先使用 URL 匹配，而不是依赖 AI 返回的 index
            return parsed.map((item, idx) => {
                // 尝试通过 URL 或专利号匹配原始数据
                let rawItem = batch[idx]; // 默认使用索引
                // 如果 AI 返回了 index，尝试使用它
                if (typeof item.index === 'number' && item.index >= 1 && item.index <= batch.length) {
                    rawItem = batch[item.index - 1];
                }
                // 如果 rawItem 没有图片，尝试从其他 batch 项中找到有图片的匹配项
                if ((!rawItem.imageUrl || rawItem.imageUrl === '') && (!rawItem.allImages || rawItem.allImages.length === 0)) {
                    // 尝试通过专利号匹配
                    const patentNo = String(item.patent_no || '').toUpperCase();
                    if (patentNo) {
                        const matchByPatentNo = batch.find(b => b.patentNo?.toUpperCase() === patentNo ||
                            b.url.toUpperCase().includes(patentNo));
                        if (matchByPatentNo && (matchByPatentNo.imageUrl || (matchByPatentNo.allImages && matchByPatentNo.allImages.length > 0))) {
                            rawItem = matchByPatentNo;
                        }
                    }
                }
                return this.buildPatentResult(item, rawItem, seedResult);
            });
        }
        catch (error) {
            console.error('[PatentModule] AI 分析批次失败:', error);
            return [];
        }
    }
    /**
     * 构建标准专利结果对象
     * 改进数据提取逻辑，减少 N/A 和空值
     * 优先使用从 Firecrawl markdown 中提取的数据
     */
    buildPatentResult(aiData, rawData, seedResult) {
        const similarityScore = typeof aiData.similarity_score === 'number'
            ? Math.min(100, Math.max(0, aiData.similarity_score))
            : 30;
        // 优先使用 AI 提取的数据，否则从 rawData（已从 markdown 提取）或 URL 提取
        const extractedInfo = this.extractPatentInfoFromUrl(rawData.url);
        // 从标题中提取专利号（很多专利网站标题包含专利号）
        const titlePatentNo = this.extractPatentNoFromTitle(rawData.title);
        // 专利号：AI 提取 > rawData（markdown 提取）> 标题提取 > URL 提取 > 生成唯一 ID
        let patentNo = this.getValidValue(aiData.patent_no);
        if (!patentNo) {
            patentNo = rawData.patentNo || titlePatentNo || extractedInfo.patentNo || this.generatePatentId(rawData.url);
        }
        // 国家代码：AI 提取 > rawData（markdown 提取）> URL 提取 > 从专利号推断 > 默认 US
        let countryCode = this.getValidValue(aiData.country_code)?.toUpperCase();
        if (!countryCode) {
            countryCode = rawData.country || extractedInfo.countryCode || this.inferCountryFromPatentNo(patentNo) || 'US';
        }
        const status = String(aiData.status || '有效');
        // 使用新的风险等级计算函数
        const riskLevel = (0, responses_1.calculateRiskLevel)(similarityScore);
        const riskLabel = (0, responses_1.getRiskLabel)(similarityScore);
        const riskColor = (0, responses_1.getRiskColor)(similarityScore);
        // 生成风险标签 - 始终生成，即使是低风险
        const riskTags = [{
                label: riskLabel,
                level: riskLevel,
                color: riskColor,
            }];
        // 生成时间轴 - 确保始终有数据，使用默认日期避免空值
        const timeline = [];
        // 到期日（如果没有，使用默认值 - 专利通常 20 年有效期）
        const filingDateStr = aiData.filing_date ? String(aiData.filing_date) : '2020-01-01';
        const expiryDate = aiData.expiry_date ? String(aiData.expiry_date) : this.calculateExpiryDate(filingDateStr);
        timeline.push({
            date: expiryDate,
            title: '预估到期日',
            is_highlight: false,
            is_future: true,
        });
        // 公开日（如果没有，使用申请日后 18 个月作为默认值）
        const pubDate = aiData.publication_date ? String(aiData.publication_date) : this.calculatePublicationDate(filingDateStr);
        timeline.push({
            date: pubDate,
            title: '公开 (公告) 日',
            sub_info: `公开(公告)号 ${patentNo}`,
            is_highlight: true,
            is_future: false,
        });
        // 申请日（如果没有，使用默认值）
        timeline.push({
            date: filingDateStr,
            title: '申请日',
            is_highlight: false,
            is_future: false,
        });
        // LOC 分类信息 - 根据产品类型推断
        let locClass = String(aiData.loc_class || '');
        if (!locClass || locClass === 'N/A') {
            // 根据产品标题推断分类
            const title = (seedResult.textFeatures?.title || '').toLowerCase();
            if (title.includes('yoga') || title.includes('mat') || title.includes('sport')) {
                locClass = '21-01'; // 运动器材
            }
            else if (title.includes('phone') || title.includes('electronic')) {
                locClass = '14-01'; // 电子设备
            }
            else if (title.includes('furniture') || title.includes('chair')) {
                locClass = '06-01'; // 家具
            }
            else {
                locClass = '99-00'; // 其他
            }
        }
        const locMajor = locClass.split('-')[0] || '99';
        const locDesc = dataSources_1.LOCARNO_CLASSES[locMajor] || '其他产品';
        // 处理专利图片 - 尝试从 URL 推断图片
        let mainImage = rawData.imageUrl || '';
        let allDrawings = rawData.allImages && rawData.allImages.length > 0
            ? rawData.allImages
            : [];
        // 如果没有图片，尝试从 URL 推断（注意：推断的 URL 可能不存在）
        if (!mainImage && rawData.url) {
            const inferredImages = this.inferPatentImageUrls(rawData.url);
            if (inferredImages.length > 0) {
                mainImage = inferredImages[0];
                allDrawings = inferredImages;
            }
        }
        // 确保 allDrawings 至少包含主图
        if (mainImage && allDrawings.length === 0) {
            allDrawings = [mainImage];
        }
        // 如果没有图片，提供原因
        // 注意：即使有推断的 URL，也可能实际不存在（403/404）
        const hasRealImage = rawData.imageUrl || (rawData.allImages && rawData.allImages.length > 0);
        const imageUnavailableReason = !hasRealImage
            ? `无法从 ${rawData.source} 获取专利图片。前端可使用 referrerPolicy="no-referrer" 尝试加载推断的 URL，如果失败请显示占位图`
            : undefined;
        // 权利人：AI 提取 > 从标题/描述提取 > 默认值
        let assignee = this.getValidValue(aiData.assignee);
        if (!assignee) {
            assignee = this.extractAssigneeFromText(rawData.title, rawData.description);
        }
        return {
            card_view: {
                id: patentNo,
                title_en: String(aiData.title_en || rawData.title),
                title_cn: String(aiData.title_cn || this.translateTitle(rawData.title)),
                patent_no: patentNo,
                country_code: countryCode,
                country_name: this.getCountryName(countryCode),
                thumbnail_url: mainImage,
                thumbnail_unavailable_reason: imageUnavailableReason,
                risk_tags: riskTags,
            },
            detail_view: {
                status_badge: {
                    label: status,
                    color: status === '有效' ? 'green' : 'gray',
                },
                visual_comparison: {
                    user_upload_crop: seedResult.mainImageUrl || '',
                    patent_drawing: mainImage,
                    patent_drawing_unavailable_reason: imageUnavailableReason,
                    similarity_score: similarityScore,
                },
                timeline,
                classification_info: {
                    type: this.getPatentType(patentNo, String(aiData.title_en || rawData.title)),
                    jurisdiction: `${dataSources_1.COUNTRY_FLAGS[countryCode] || '🏳️'} ${countryCode} ${this.getCountryName(countryCode)}`,
                    class_code: locClass,
                    class_desc: `[${locMajor}] ${locDesc}`,
                    sub_class_desc: `[${locClass}] ${locDesc}详细分类`,
                },
                people: {
                    assignee: [assignee],
                    applicant: [String(aiData.applicant || assignee)],
                },
                all_drawings: allDrawings,
                all_drawings_unavailable_reason: allDrawings.length === 0 ? imageUnavailableReason : undefined,
            },
        };
    }
    /**
     * 生成 Dashboard 统计数据
     */
    generateDashboard(results) {
        const validCount = results.filter(r => r.detail_view.status_badge.label === '有效').length;
        const expiredCount = results.length - validCount;
        // 统计 LOC 分类
        const locMap = new Map();
        for (const r of results) {
            const code = r.detail_view.classification_info.class_code.split('-')[0];
            const name = dataSources_1.LOCARNO_CLASSES[code] || '未知';
            const existing = locMap.get(code);
            if (existing) {
                existing.count++;
            }
            else {
                locMap.set(code, { name, count: 1 });
            }
        }
        // 统计受理局
        const jurisdictionMap = new Map();
        for (const r of results) {
            const code = r.card_view.country_code;
            const name = r.card_view.country_name;
            const existing = jurisdictionMap.get(code);
            if (existing) {
                existing.count++;
            }
            else {
                jurisdictionMap.set(code, { name, count: 1 });
            }
        }
        return {
            stats: {
                valid_count: validCount,
                expired_count: expiredCount,
            },
            filters: {
                loc_categories: Array.from(locMap.entries()).map(([code, data]) => ({
                    code,
                    name: data.name,
                    count: data.count,
                })),
                jurisdictions: Array.from(jurisdictionMap.entries()).map(([code, data]) => ({
                    code,
                    name: data.name,
                    count: data.count,
                })),
            },
        };
    }
    /**
     * 从 URL 中提取专利信息
     */
    extractPatentInfoFromUrl(url) {
        // Google Patents: patents.google.com/patent/USD123456S1
        const googleMatch = url.match(/patents\.google\.com\/patent\/([A-Z]{2,3}\d+[A-Z]?\d*)/i);
        if (googleMatch) {
            const patentNo = googleMatch[1].toUpperCase();
            const countryCode = patentNo.startsWith('US') ? 'US' :
                patentNo.startsWith('CN') ? 'CN' :
                    patentNo.startsWith('EP') ? 'EU' :
                        patentNo.startsWith('JP') ? 'JP' :
                            patentNo.startsWith('WO') ? 'WO' : 'US';
            return { patentNo, countryCode };
        }
        // USPTO: uspto.gov 或 patft.uspto.gov
        const usptoMatch = url.match(/uspto\.gov.*?([A-Z]?\d{7,})/i);
        if (usptoMatch) {
            return { patentNo: usptoMatch[1], countryCode: 'US' };
        }
        // Justia Patents: patents.justia.com/patent/12345678
        const justiaMatch = url.match(/patents\.justia\.com\/patent\/(\d+)/i);
        if (justiaMatch) {
            return { patentNo: `US${justiaMatch[1]}`, countryCode: 'US' };
        }
        // Espacenet: espacenet.com 包含专利号
        const espacenetMatch = url.match(/espacenet\.com.*?([A-Z]{2}\d+)/i);
        if (espacenetMatch) {
            const patentNo = espacenetMatch[1].toUpperCase();
            const countryCode = patentNo.substring(0, 2);
            return { patentNo, countryCode };
        }
        // WIPO: patentscope.wipo.int
        const wipoMatch = url.match(/patentscope\.wipo\.int.*?([A-Z]{2}\d+)/i);
        if (wipoMatch) {
            return { patentNo: wipoMatch[1].toUpperCase(), countryCode: 'WO' };
        }
        // Lens.org: lens.org/lens/patent/xxx
        const lensMatch = url.match(/lens\.org\/lens\/patent\/([A-Z0-9_-]+)/i);
        if (lensMatch) {
            return { patentNo: lensMatch[1], countryCode: 'US' };
        }
        // FreePatentsOnline: freepatentsonline.com/12345678
        const fpoMatch = url.match(/freepatentsonline\.com\/(\d+)/i);
        if (fpoMatch) {
            return { patentNo: `US${fpoMatch[1]}`, countryCode: 'US' };
        }
        // J-PlatPat Japan
        if (url.includes('j-platpat.inpit.go.jp')) {
            return { patentNo: null, countryCode: 'JP' };
        }
        // IP Australia
        if (url.includes('ipaustralia.gov.au')) {
            return { patentNo: null, countryCode: 'AU' };
        }
        // 通用专利号模式
        const genericMatch = url.match(/([A-Z]{2,3}\d{6,}[A-Z]?\d*)/i);
        if (genericMatch) {
            const patentNo = genericMatch[1].toUpperCase();
            const countryCode = patentNo.substring(0, 2);
            return { patentNo, countryCode };
        }
        return { patentNo: null, countryCode: null };
    }
    /**
     * 获取国家名称
     */
    getCountryName(code) {
        const names = {
            US: '美国', CN: '中国', EU: '欧盟', JP: '日本', KR: '韩国',
            GB: '英国', DE: '德国', FR: '法国', AU: '澳大利亚', CA: '加拿大',
            WO: '国际', EP: '欧洲',
        };
        return names[code] || code;
    }
    /**
     * 解析 JSON 数组响应
     */
    parseArrayResponse(text) {
        try {
            const jsonMatch = text.match(/\[[\s\S]*\]/);
            if (jsonMatch)
                return JSON.parse(jsonMatch[0]);
            return null;
        }
        catch {
            return null;
        }
    }
    /**
     * 计算专利到期日（申请日 + 20 年）
     */
    calculateExpiryDate(filingDate) {
        try {
            const date = new Date(filingDate);
            date.setFullYear(date.getFullYear() + 20);
            return date.toISOString().split('T')[0];
        }
        catch {
            return '2040-01-01';
        }
    }
    /**
     * 计算公开日（申请日 + 18 个月）
     */
    calculatePublicationDate(filingDate) {
        try {
            const date = new Date(filingDate);
            date.setMonth(date.getMonth() + 18);
            return date.toISOString().split('T')[0];
        }
        catch {
            return '2021-07-01';
        }
    }
    /**
     * 验证并获取有效值（排除 N/A、Unknown、空值等）
     */
    getValidValue(value) {
        if (!value)
            return null;
        const str = String(value).trim();
        const invalidValues = ['n/a', 'na', 'unknown', '未知', 'null', 'undefined', '', '-'];
        if (invalidValues.includes(str.toLowerCase()))
            return null;
        return str;
    }
    /**
     * 从标题中提取专利号
     */
    extractPatentNoFromTitle(title) {
        // 美国专利号格式: US1234567, USD123456, US2020/0123456
        const usPatentMatch = title.match(/\b(US[D]?\d{6,}[A-Z]?\d*)\b/i);
        if (usPatentMatch)
            return usPatentMatch[1].toUpperCase();
        // 中国专利号格式: CN1234567, CN202010123456
        const cnPatentMatch = title.match(/\b(CN\d{6,}[A-Z]?\d*)\b/i);
        if (cnPatentMatch)
            return cnPatentMatch[1].toUpperCase();
        // 欧洲专利号格式: EP1234567
        const epPatentMatch = title.match(/\b(EP\d{6,}[A-Z]?\d*)\b/i);
        if (epPatentMatch)
            return epPatentMatch[1].toUpperCase();
        // 日本专利号格式: JP1234567
        const jpPatentMatch = title.match(/\b(JP\d{6,}[A-Z]?\d*)\b/i);
        if (jpPatentMatch)
            return jpPatentMatch[1].toUpperCase();
        // PCT 国际专利号格式: WO2020/123456
        const woPatentMatch = title.match(/\b(WO\d{4}\/?\d{6})\b/i);
        if (woPatentMatch)
            return woPatentMatch[1].toUpperCase().replace('/', '');
        return null;
    }
    /**
     * 从专利号推断国家代码
     */
    inferCountryFromPatentNo(patentNo) {
        if (!patentNo)
            return null;
        const upper = patentNo.toUpperCase();
        if (upper.startsWith('US') || upper.startsWith('D'))
            return 'US';
        if (upper.startsWith('CN'))
            return 'CN';
        if (upper.startsWith('EP'))
            return 'EU';
        if (upper.startsWith('JP'))
            return 'JP';
        if (upper.startsWith('KR'))
            return 'KR';
        if (upper.startsWith('WO'))
            return 'WO';
        if (upper.startsWith('AU'))
            return 'AU';
        if (upper.startsWith('GB'))
            return 'GB';
        if (upper.startsWith('DE'))
            return 'DE';
        if (upper.startsWith('FR'))
            return 'FR';
        return null;
    }
    /**
     * 生成唯一专利 ID
     */
    generatePatentId(url) {
        // 尝试从 URL 提取有意义的 ID
        const urlParts = url.split('/').filter(p => p.length > 0);
        const lastPart = urlParts[urlParts.length - 1];
        // 如果最后一段是数字或专利号格式，使用它
        if (/^[A-Z0-9]{6,}$/i.test(lastPart)) {
            return lastPart.toUpperCase();
        }
        // 否则生成基于时间戳的 ID
        return `PAT${Date.now().toString(36).toUpperCase()}`;
    }
    /**
     * 从标题和描述中提取权利人
     */
    extractAssigneeFromText(title, description) {
        const text = `${title} ${description}`;
        // 常见的权利人标识模式
        const patterns = [
            /(?:by|assignee|owner|applicant)[:\s]+([A-Z][a-zA-Z\s]+(?:Inc|LLC|Corp|Ltd|Co|Company|Corporation|GmbH|AG|SA|SAS|BV|NV)\.?)/i,
            /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*(?:\s+(?:Inc|LLC|Corp|Ltd|Co|Company|Corporation|GmbH|AG|SA|SAS|BV|NV))\.?)/,
            /(?:assigned to|owned by|filed by)[:\s]+([A-Z][a-zA-Z\s,]+)/i,
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                const assignee = match[1].trim();
                // 过滤掉太短或太长的结果
                if (assignee.length >= 3 && assignee.length <= 100) {
                    return assignee;
                }
            }
        }
        // 尝试从标题开头提取品牌名
        const brandMatch = title.match(/^([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/);
        if (brandMatch && brandMatch[1].length >= 3) {
            return brandMatch[1];
        }
        return '权利人待查';
    }
    /**
     * 简单翻译标题（如果是英文）
     */
    translateTitle(title) {
        // 如果已经是中文，直接返回
        if (/[\u4e00-\u9fa5]/.test(title)) {
            return title;
        }
        // 否则返回原标题（AI 会在分析时翻译）
        return title;
    }
    /**
     * 分析发明专利风险 - 输出标准 JSON 格式
     * 发明专利关注技术原理和权利要求，而非外观
     */
    async analyzeInvention(seedResult) {
        try {
            // 1. 提取技术关键词（与外观专利不同，关注功能和技术特征）
            const keywords = this.extractTechnicalKeywords(seedResult);
            console.log(`[PatentModule-Invention] 技术关键词: ${keywords}`);
            // 2. 搜索发明专利数据源
            const rawResults = await this.searchInventionPatents(keywords);
            console.log(`[PatentModule-Invention] 原始搜索结果: ${rawResults.length} 条`);
            // 3. 使用 AI 分析发明专利
            const analyzedResults = await this.analyzeInventionWithAI(rawResults, seedResult);
            console.log(`[PatentModule-Invention] AI 分析结果: ${analyzedResults.length} 条`);
            // 4. 构建用户上下文
            const userContext = {
                product_name: seedResult.textFeatures?.title || seedResult.productInfo?.name || 'Unknown Product',
                technical_summary: seedResult.textFeatures?.description || '',
                extraction_tags: seedResult.textFeatures?.keywords.slice(0, 5) || [],
            };
            // 5. 统计有效/失效专利
            const validCount = analyzedResults.filter(r => r.detail_view.header.status_badge.label === '有效').length;
            const expiredCount = analyzedResults.length - validCount;
            // 6. 代理图片到 OSS
            const proxiedResults = await this.proxyInventionResultImages(analyzedResults);
            return {
                module: 'invention_patent_detection',
                status: 'completed',
                data: {
                    user_context: userContext,
                    filters: {
                        validity: [
                            { label: '有效专利', count: validCount, value: 'active', checked: true },
                            { label: '失效专利', count: expiredCount, value: 'expired', checked: false },
                        ],
                    },
                    results: proxiedResults,
                },
            };
        }
        catch (error) {
            console.error('[PatentModule-Invention] 分析错误:', error);
            return {
                module: 'invention_patent_detection',
                status: 'failed',
                data: {
                    user_context: { product_name: '', technical_summary: '', extraction_tags: [] },
                    filters: { validity: [] },
                    results: [],
                },
            };
        }
    }
    /**
     * 提取技术关键词（用于发明专利搜索）
     */
    extractTechnicalKeywords(seedResult) {
        const parts = [];
        if (seedResult.textFeatures) {
            // 提取产品名称
            if (seedResult.textFeatures.title) {
                parts.push(seedResult.textFeatures.title.split(' ').slice(0, 5).join(' '));
            }
            // 提取技术关键词
            parts.push(...seedResult.textFeatures.keywords.slice(0, 5));
            // 提取卖点中的技术特征
            if (seedResult.textFeatures.bulletPoints) {
                const techTerms = seedResult.textFeatures.bulletPoints
                    .join(' ')
                    .match(/\b(noise cancell|bluetooth|wireless|battery|sensor|algorithm|method|system|device|apparatus)\w*/gi) || [];
                parts.push(...techTerms.slice(0, 3));
            }
        }
        return [...new Set(parts)].slice(0, 8).join(' ');
    }
    /**
     * 搜索发明专利数据源
     * 搜索发明专利数据源
     * 改进版：直接爬取各数据源网站的搜索页面
     * 使用 crawlDataSourceSearch 直接从数据源网站搜索和爬取
     * 使用 extractPatentMainImage 精准提取专利附图
     */
    async searchInventionPatents(keywords) {
        const allResults = [];
        const searchPromises = [];
        // 1. 直接爬取 Google Patents 搜索页面
        const googlePatentsPromise = this.crawlGooglePatentsSearch(keywords, allResults);
        searchPromises.push(googlePatentsPromise);
        // 2. 直接爬取各发明专利数据源网站
        // 使用 dataSources.ts 中配置的 directSearchUrl
        // 搜索 URL 格式说明（经过调查确认）：
        // - Google Patents: https://patents.google.com/?q=关键词&oq=关键词
        // - FreePatentsOnline: https://www.freepatentsonline.com/result.html?query_txt=关键词
        // - Justia Patents: https://patents.justia.com/search?q=关键词
        // - Lens.org: https://www.lens.org/lens/search/patent/list?q=关键词
        // - Espacenet: https://worldwide.espacenet.com/patent/search?q=关键词
        // - WIPO PATENTSCOPE: https://patentscope.wipo.int/search/en/search.jsf?query=关键词
        // - IP.com: https://priorart.ip.com/search?q=关键词
        // - IEEE Xplore: https://ieeexplore.ieee.org/search/searchresult.jsp?queryText=关键词
        const dataSourceCrawlConfigs = [
            {
                name: 'Google Patents (Utility)',
                baseUrl: 'https://patents.google.com',
                searchPath: `/?q={query}&oq={query}`,
            },
            {
                name: 'FreePatentsOnline',
                baseUrl: 'https://www.freepatentsonline.com',
                searchPath: `/result.html?query_txt={query}`,
            },
            {
                name: 'Justia Patents',
                baseUrl: 'https://patents.justia.com',
                searchPath: `/search?q={query}`,
            },
            {
                name: 'Lens.org',
                baseUrl: 'https://www.lens.org',
                searchPath: `/lens/search/patent/list?q={query}`,
            },
            {
                name: 'Espacenet',
                baseUrl: 'https://worldwide.espacenet.com',
                searchPath: `/patent/search?q={query}`,
            },
            {
                name: 'WIPO PATENTSCOPE',
                baseUrl: 'https://patentscope.wipo.int',
                searchPath: `/search/en/search.jsf?query={query}`,
            },
            {
                name: 'IP.com Prior Art',
                baseUrl: 'https://priorart.ip.com',
                searchPath: `/search?q={query}`,
            },
            {
                name: 'IEEE Xplore',
                baseUrl: 'https://ieeexplore.ieee.org',
                searchPath: `/search/searchresult.jsp?queryText={query}`,
            },
        ];
        // 直接爬取数据源网站
        for (const config of dataSourceCrawlConfigs) {
            const promise = (async () => {
                try {
                    console.log(`[PatentModule-Invention] 直接爬取数据源: ${config.name}`);
                    const crawlResult = await firecrawlAdapter_1.firecrawlAdapter.crawlDataSourceSearch(config.baseUrl, config.searchPath, keywords, {
                        maxResults: 15,
                        timeout: 20000,
                        waitFor: 3000,
                        extractPatentData: true,
                    });
                    if (crawlResult.success && crawlResult.results.length > 0) {
                        for (const item of crawlResult.results) {
                            // 避免重复
                            if (allResults.some(r => r.url === item.url))
                                continue;
                            // 使用 extractPatentMainImage 精准提取专利附图
                            const mainImage = firecrawlAdapter_1.firecrawlAdapter.extractPatentMainImage(item.markdown, item.url) ||
                                item.images[0] || '';
                            allResults.push({
                                source: `${config.name} (直接爬取)`,
                                url: item.url,
                                title: item.title || item.extractedData.title || '',
                                description: item.description || item.extractedData.abstract || '',
                                patentNo: item.patentNo || item.extractedData.patentNo,
                                country: item.country || item.extractedData.country,
                                imageUrl: mainImage,
                                allImages: item.images,
                                patentType: 'utility',
                            });
                        }
                        console.log(`[PatentModule-Invention] ${config.name} 直接爬取返回 ${crawlResult.results.length} 条`);
                    }
                }
                catch (error) {
                    console.warn(`[PatentModule-Invention] ${config.name} 直接爬取失败:`, error);
                }
            })();
            searchPromises.push(promise);
        }
        // 3. 同时使用搜索引擎作为补充（通过 site: 语法）
        for (const source of dataSources_1.INVENTION_PATENT_DATA_SOURCES) {
            const promise = (async () => {
                try {
                    const query = source.searchQuery(keywords);
                    console.log(`[PatentModule-Invention] 搜索引擎搜索 ${source.name}: ${query.substring(0, 60)}...`);
                    const result = await firecrawlAdapter_1.firecrawlAdapter.search(query, {
                        limit: RESULTS_PER_SOURCE,
                        timeout: 15000,
                        scrapeContent: true,
                    });
                    if (result.success && result.results.length > 0) {
                        for (const item of result.results) {
                            // 过滤非专利页面
                            if (!this.isPatentUrl(item.url)) {
                                continue;
                            }
                            // 避免重复
                            if (allResults.some(r => r.url === item.url)) {
                                continue;
                            }
                            // 使用 extractPatentMainImage 精准提取专利附图
                            const mainImage = firecrawlAdapter_1.firecrawlAdapter.extractPatentMainImage(item.markdown || '', item.url) ||
                                this.extractPatentImages(item.markdown || '', item.url)[0] ||
                                item.thumbnail || '';
                            const patentImages = this.extractPatentImages(item.markdown || '', item.url);
                            const extractedData = firecrawlAdapter_1.firecrawlAdapter.extractPatentDataFromMarkdown(item.markdown || '', item.url);
                            allResults.push({
                                source: source.name,
                                url: item.url,
                                title: item.title || extractedData.title || '',
                                description: item.description || extractedData.abstract || '',
                                patentNo: extractedData.patentNo,
                                country: extractedData.country,
                                imageUrl: mainImage,
                                allImages: patentImages.length > 0 ? patentImages : (extractedData.imageUrls || []),
                                patentType: 'utility',
                            });
                            // 爬取子链接
                            if (item.links && item.links.length > 0) {
                                const patentLinks = item.links.filter((link) => this.isPatentUrl(link)).slice(0, 3);
                                for (const link of patentLinks) {
                                    if (allResults.some(r => r.url === link))
                                        continue;
                                    try {
                                        const scrapeResult = await firecrawlAdapter_1.firecrawlAdapter.scrape(link, {
                                            timeout: 10000,
                                            extractImages: true,
                                        });
                                        if (scrapeResult.success && scrapeResult.markdown) {
                                            const subMainImage = firecrawlAdapter_1.firecrawlAdapter.extractPatentMainImage(scrapeResult.markdown, link);
                                            const subPatentImages = this.extractPatentImages(scrapeResult.markdown, link);
                                            const subExtractedData = firecrawlAdapter_1.firecrawlAdapter.extractPatentDataFromMarkdown(scrapeResult.markdown, link);
                                            allResults.push({
                                                source: `${source.name} (子链接)`,
                                                url: link,
                                                title: scrapeResult.title || subExtractedData.title || '',
                                                description: scrapeResult.description || subExtractedData.abstract || '',
                                                patentNo: subExtractedData.patentNo,
                                                country: subExtractedData.country,
                                                imageUrl: subMainImage || subPatentImages[0] || scrapeResult.mainImageUrl || '',
                                                allImages: subPatentImages.length > 0 ? subPatentImages : (subExtractedData.imageUrls || []),
                                                patentType: 'utility',
                                            });
                                        }
                                    }
                                    catch {
                                        // 忽略单个子链接爬取失败
                                    }
                                }
                            }
                        }
                        console.log(`[PatentModule-Invention] ${source.name} 搜索引擎返回 ${result.results.length} 条`);
                    }
                }
                catch (error) {
                    console.warn(`[PatentModule-Invention] ${source.name} 搜索失败:`, error);
                }
            })();
            searchPromises.push(promise);
        }
        await Promise.all(searchPromises);
        // 补充搜索
        if (allResults.length < MIN_TOTAL_RESULTS) {
            await this.supplementInventionSearch(keywords, allResults);
        }
        console.log(`[PatentModule-Invention] 发明专利搜索完成，共 ${allResults.length} 条结果`);
        return allResults;
    }
    /**
     * 补充发明专利搜索
     */
    async supplementInventionSearch(keywords, results) {
        const additionalQueries = [
            `${keywords} patent claims method`,
            `${keywords} utility patent application`,
            `${keywords} patent abstract description`,
            `${keywords} invention patent technology`,
        ];
        for (const query of additionalQueries) {
            if (results.length >= MIN_TOTAL_RESULTS)
                break;
            try {
                const result = await firecrawlAdapter_1.firecrawlAdapter.search(query, {
                    limit: 15,
                    timeout: 12000,
                    scrapeContent: true,
                });
                if (result.success) {
                    for (const item of result.results) {
                        if (results.length >= MIN_TOTAL_RESULTS)
                            break;
                        if (!results.some(r => r.url === item.url)) {
                            const patentImages = this.extractPatentImages(item.markdown || '', item.url);
                            results.push({
                                source: 'Supplemental Search',
                                url: item.url,
                                title: item.title,
                                description: item.description || '',
                                imageUrl: patentImages[0] || item.thumbnail || '',
                                allImages: patentImages,
                                patentType: 'utility',
                            });
                        }
                    }
                }
            }
            catch {
                // 忽略补充搜索错误
            }
        }
    }
    /**
     * 使用 AI 分析发明专利
     */
    async analyzeInventionWithAI(rawResults, seedResult) {
        if (rawResults.length === 0)
            return [];
        const batchSize = 10;
        const analyzedResults = [];
        for (let i = 0; i < rawResults.length; i += batchSize) {
            const batch = rawResults.slice(i, i + batchSize);
            const batchResults = await this.analyzeInventionBatch(batch, seedResult);
            analyzedResults.push(...batchResults);
        }
        return analyzedResults;
    }
    /**
     * 分析一批发明专利数据
     */
    async analyzeInventionBatch(batch, seedResult) {
        const batchText = batch.map((r, i) => {
            // 从 URL 中预提取专利号和国家代码
            const extractedInfo = this.extractPatentInfoFromUrl(r.url);
            return `${i + 1}. [${r.source}] ${r.title}
   URL: ${r.url}
   预提取专利号: ${extractedInfo.patentNo || '未知'}
   预提取国家: ${extractedInfo.countryCode || '未知'}
   描述: ${r.description.substring(0, 300)}`;
        }).join('\n\n');
        const productDesc = seedResult.textFeatures?.title || 'Unknown Product';
        const techFeatures = seedResult.textFeatures?.keywords.join(', ') || '';
        const prompt = `分析以下发明专利搜索结果，评估与产品 "${productDesc}" 的技术侵权风险。

产品技术特征: ${techFeatures}

搜索结果:
${batchText}

【重要】专利号和国家代码提取规则：
1. Google Patents URL: patents.google.com/patent/US12345678 → 专利号=US12345678, 国家=US
2. USPTO URL: uspto.gov → 国家=US
3. 如果 URL 中已有"预提取专利号"，请优先使用该值
4. 禁止返回 "N/A"、"Unknown" 作为专利号

对每个结果，提取以下信息并返回 JSON 数组：
[
  {
    "index": 1,
    "patent_no": "专利号 (必须从 URL 提取，如 US12345678B2)",
    "title": "专利标题",
    "country_code": "国家代码 (US/CN/EU/JP/WO，必须从 URL 推断)",
    "status": "有效/失效",
    "filing_date": "申请日 (YYYY-MM-DD，如 2018-03-15)",
    "publication_date": "公开日 (YYYY-MM-DD，如 2020-09-01)",
    "expiry_date": "到期日 (YYYY-MM-DD，如 2038-03-15)",
    "abstract_en": "英文摘要 (100字以内)",
    "abstract_cn": "中文摘要 (100字以内)",
    "risk_tag": "技术原理高风险/中风险/低风险",
    "claims_summary": ["权利要求1摘要", "权利要求2摘要"],
    "risk_paragraphs": [
      {
        "section_title": "相关技术段落标题",
        "content": "与产品技术相关的段落内容",
        "is_risk_highlight": true,
        "risk_reason": "为什么这段内容与产品技术相关"
      }
    ]
  }
]

只返回 JSON 数组，不要其他文字。`;
        try {
            const response = await this.apiClient.post('/chat/completions', {
                model: config_1.config.gemini.model,
                messages: [
                    { role: 'system', content: '你是发明专利分析专家。请用中文回答，返回严格的 JSON 格式。' },
                    { role: 'user', content: prompt },
                ],
                temperature: 0.3,
                max_tokens: 400000,
            });
            const text = response.data.choices[0]?.message?.content || '';
            const parsed = this.parseArrayResponse(text);
            if (!Array.isArray(parsed))
                return [];
            return parsed.map((item, idx) => {
                const rawItem = batch[typeof item.index === 'number' ? item.index - 1 : idx] || batch[idx];
                return this.buildInventionPatentResult(item, rawItem);
            });
        }
        catch (error) {
            console.error('[PatentModule-Invention] AI 分析批次失败:', error);
            return [];
        }
    }
    /**
     * 构建发明专利结果对象
     * 改进数据提取逻辑，减少 N/A 和空值
     */
    buildInventionPatentResult(aiData, rawData) {
        // 优先使用 AI 提取的数据，否则从 URL 提取
        const extractedInfo = this.extractPatentInfoFromUrl(rawData.url);
        const titlePatentNo = this.extractPatentNoFromTitle(rawData.title);
        // 专利号：AI 提取 > 标题提取 > URL 提取 > 生成唯一 ID
        let patentNo = this.getValidValue(aiData.patent_no);
        if (!patentNo) {
            patentNo = titlePatentNo || extractedInfo.patentNo || this.generatePatentId(rawData.url);
        }
        // 国家代码：AI 提取 > URL 提取 > 从专利号推断 > 默认 US
        let countryCode = this.getValidValue(aiData.country_code)?.toUpperCase();
        if (!countryCode) {
            countryCode = extractedInfo.countryCode || this.inferCountryFromPatentNo(patentNo) || 'US';
        }
        const status = String(aiData.status || '有效');
        // 处理图片
        let mainImage = rawData.imageUrl || '';
        const allDrawings = rawData.allImages && rawData.allImages.length > 0 ? rawData.allImages : [];
        if (!mainImage && rawData.url) {
            const inferredImages = this.inferPatentImageUrls(rawData.url);
            if (inferredImages.length > 0) {
                mainImage = inferredImages[0];
            }
        }
        // 处理时间轴
        const filingDateStr = aiData.filing_date ? String(aiData.filing_date) : '2020-01-01';
        const pubDate = aiData.publication_date ? String(aiData.publication_date) : this.calculatePublicationDate(filingDateStr);
        const expiryDate = aiData.expiry_date ? String(aiData.expiry_date) : this.calculateExpiryDate(filingDateStr);
        const timeline = [
            { date: expiryDate, title: '预估到期日', is_future: true },
            { date: pubDate, title: '公开 (公告) 日', is_highlight: true },
            { date: filingDateStr, title: '申请日', is_future: false },
        ];
        // 处理权利要求
        const claimsSummary = Array.isArray(aiData.claims_summary) ? aiData.claims_summary : [];
        const claims = claimsSummary.map((text, idx) => ({
            index: idx + 1,
            text: String(text),
        }));
        // 处理风险段落
        const riskParagraphs = Array.isArray(aiData.risk_paragraphs) ? aiData.risk_paragraphs : [];
        const descriptionFullText = riskParagraphs.map((p) => ({
            section_title: String(p.section_title || ''),
            content: String(p.content || ''),
            is_risk_highlight: Boolean(p.is_risk_highlight),
            risk_reason: p.risk_reason ? String(p.risk_reason) : undefined,
        }));
        return {
            card_view: {
                id: patentNo,
                patent_no: patentNo,
                country_code: countryCode,
                country_name: this.getCountryName(countryCode),
                title: String(aiData.title || rawData.title),
                thumbnail_url: mainImage,
                risk_tag: String(aiData.risk_tag || '技术原理中风险'),
            },
            detail_view: {
                header: {
                    status_badge: { label: status, color: status === '有效' ? 'green' : 'gray' },
                    patent_no: patentNo,
                    title: String(aiData.title || rawData.title),
                },
                tabs: {
                    abstract: {
                        text_en: String(aiData.abstract_en || rawData.description.substring(0, 200)),
                        text_cn: String(aiData.abstract_cn || ''),
                        main_drawing: mainImage,
                    },
                    drawings: allDrawings,
                    claims,
                    description_full_text: descriptionFullText,
                },
                timeline,
                links: {
                    source_url: rawData.url,
                    pdf_url: rawData.url.replace('/patent/', '/patent/pdf/'),
                },
            },
        };
    }
    /**
     * 直接爬取 Google Patents 搜索页面（外观专利）
     * 从 https://patents.google.com/ 搜索并提取外观专利列表
     */
    async crawlGooglePatentsDesignSearch(keywords, results) {
        try {
            // 构建 Google Patents 外观专利搜索 URL
            const encodedKeywords = encodeURIComponent(keywords);
            // 添加 type:design 过滤外观专利
            const searchUrl = `https://patents.google.com/?q=${encodedKeywords}&type=DESIGN&oq=${encodedKeywords}`;
            console.log(`[PatentModule] 直接爬取 Google Patents (外观专利): ${searchUrl}`);
            // 爬取搜索结果页面
            const searchResult = await firecrawlAdapter_1.firecrawlAdapter.scrape(searchUrl, {
                timeout: 20000,
                waitFor: 3000, // 等待 JS 渲染
                extractImages: true,
                includeLinks: true,
            });
            if (!searchResult.success || !searchResult.markdown) {
                console.warn('[PatentModule] Google Patents 外观专利搜索页面爬取失败');
                return;
            }
            // 从搜索结果页面提取专利链接
            const patentLinks = this.extractGooglePatentLinks(searchResult.markdown, searchResult.links || []);
            console.log(`[PatentModule] 从 Google Patents 提取到 ${patentLinks.length} 个外观专利链接`);
            // 并发爬取每个专利详情页（限制并发数）
            const maxConcurrent = 10;
            const patentLinksToScrape = patentLinks.slice(0, 20); // 最多爬取 20 个
            for (let i = 0; i < patentLinksToScrape.length; i += maxConcurrent) {
                const batch = patentLinksToScrape.slice(i, i + maxConcurrent);
                const scrapePromises = batch.map(async (link) => {
                    // 避免重复
                    if (results.some(r => r.url === link))
                        return;
                    try {
                        const detailResult = await firecrawlAdapter_1.firecrawlAdapter.scrape(link, {
                            timeout: 15000,
                            waitFor: 2000,
                            extractImages: true,
                        });
                        if (detailResult.success && detailResult.markdown) {
                            const patentImages = this.extractPatentImages(detailResult.markdown, link);
                            const extractedData = firecrawlAdapter_1.firecrawlAdapter.extractPatentDataFromMarkdown(detailResult.markdown, link);
                            results.push({
                                source: 'Google Patents (直接爬取-外观)',
                                url: link,
                                title: detailResult.title || extractedData.title || '',
                                description: detailResult.description || extractedData.abstract || '',
                                patentNo: extractedData.patentNo,
                                country: extractedData.country,
                                imageUrl: patentImages[0] || detailResult.mainImageUrl || '',
                                allImages: patentImages,
                                patentType: 'design',
                            });
                            console.log(`[PatentModule] 成功爬取外观专利: ${extractedData.patentNo || link.substring(0, 50)}`);
                        }
                    }
                    catch (error) {
                        console.warn(`[PatentModule] 爬取外观专利详情失败: ${link}`, error);
                    }
                });
                await Promise.all(scrapePromises);
            }
            console.log(`[PatentModule] Google Patents 外观专利直接爬取完成，获取 ${results.filter(r => r.source.includes('Google Patents')).length} 条`);
        }
        catch (error) {
            console.error('[PatentModule] Google Patents 外观专利搜索爬取错误:', error);
        }
    }
    /**
     * 直接爬取 Google Patents 搜索页面
     * 从 https://patents.google.com/ 搜索并提取专利列表
     * 然后爬取每个专利详情页获取完整数据
     */
    async crawlGooglePatentsSearch(keywords, results) {
        try {
            // 构建 Google Patents 搜索 URL
            const encodedKeywords = encodeURIComponent(keywords);
            const searchUrl = `https://patents.google.com/?q=${encodedKeywords}&oq=${encodedKeywords}`;
            console.log(`[PatentModule-Invention] 直接爬取 Google Patents: ${searchUrl}`);
            // 爬取搜索结果页面
            const searchResult = await firecrawlAdapter_1.firecrawlAdapter.scrape(searchUrl, {
                timeout: 20000,
                waitFor: 3000, // 等待 JS 渲染
                extractImages: true,
                includeLinks: true,
            });
            if (!searchResult.success || !searchResult.markdown) {
                console.warn('[PatentModule-Invention] Google Patents 搜索页面爬取失败');
                return;
            }
            // 从搜索结果页面提取专利链接
            const patentLinks = this.extractGooglePatentLinks(searchResult.markdown, searchResult.links || []);
            console.log(`[PatentModule-Invention] 从 Google Patents 提取到 ${patentLinks.length} 个专利链接`);
            // 并发爬取每个专利详情页（限制并发数）
            const maxConcurrent = 10;
            const patentLinksToScrape = patentLinks.slice(0, 20); // 最多爬取 20 个
            for (let i = 0; i < patentLinksToScrape.length; i += maxConcurrent) {
                const batch = patentLinksToScrape.slice(i, i + maxConcurrent);
                const scrapePromises = batch.map(async (link) => {
                    // 避免重复
                    if (results.some(r => r.url === link))
                        return;
                    try {
                        const detailResult = await firecrawlAdapter_1.firecrawlAdapter.scrape(link, {
                            timeout: 15000,
                            waitFor: 2000,
                            extractImages: true,
                        });
                        if (detailResult.success && detailResult.markdown) {
                            const patentImages = this.extractPatentImages(detailResult.markdown, link);
                            const extractedData = firecrawlAdapter_1.firecrawlAdapter.extractPatentDataFromMarkdown(detailResult.markdown, link);
                            results.push({
                                source: 'Google Patents (直接爬取)',
                                url: link,
                                title: detailResult.title || extractedData.title || '',
                                description: detailResult.description || extractedData.abstract || '',
                                patentNo: extractedData.patentNo,
                                country: extractedData.country,
                                imageUrl: patentImages[0] || detailResult.mainImageUrl || '',
                                allImages: patentImages,
                                patentType: 'utility',
                            });
                            console.log(`[PatentModule-Invention] 成功爬取专利: ${extractedData.patentNo || link.substring(0, 50)}`);
                        }
                    }
                    catch (error) {
                        console.warn(`[PatentModule-Invention] 爬取专利详情失败: ${link}`, error);
                    }
                });
                await Promise.all(scrapePromises);
            }
            console.log(`[PatentModule-Invention] Google Patents 直接爬取完成，获取 ${results.filter(r => r.source.includes('Google Patents')).length} 条`);
        }
        catch (error) {
            console.error('[PatentModule-Invention] Google Patents 搜索爬取错误:', error);
        }
    }
    /**
     * 从 Google Patents 搜索结果中提取专利链接
     */
    extractGooglePatentLinks(markdown, links) {
        const patentLinks = [];
        // 从 links 数组中提取专利链接
        for (const link of links) {
            if (link.includes('patents.google.com/patent/') && !patentLinks.includes(link)) {
                // 清理 URL，移除查询参数
                const cleanUrl = link.split('?')[0];
                if (!patentLinks.includes(cleanUrl)) {
                    patentLinks.push(cleanUrl);
                }
            }
        }
        // 从 markdown 中提取专利链接（备用）
        const patentUrlRegex = /https?:\/\/patents\.google\.com\/patent\/([A-Z]{2,3}\d+[A-Z]?\d*)/gi;
        let match;
        while ((match = patentUrlRegex.exec(markdown)) !== null) {
            const url = `https://patents.google.com/patent/${match[1]}`;
            if (!patentLinks.includes(url)) {
                patentLinks.push(url);
            }
        }
        return patentLinks;
    }
    /**
     * 代理专利结果中的图片到 OSS
     * 解决跨域和防盗链问题
     */
    async proxyResultImages(results) {
        const proxiedResults = [];
        for (const result of results) {
            const proxiedResult = { ...result };
            // 代理缩略图
            if (result.card_view.thumbnail_url) {
                const proxyResult = await (0, ossImageProxy_1.proxyImageToOSS)(result.card_view.thumbnail_url);
                if (proxyResult.success && proxyResult.url) {
                    proxiedResult.card_view = {
                        ...proxiedResult.card_view,
                        thumbnail_url: proxyResult.url,
                    };
                }
                else if (!proxyResult.success) {
                    proxiedResult.card_view = {
                        ...proxiedResult.card_view,
                        thumbnail_unavailable_reason: proxyResult.error || '图片加载失败',
                    };
                }
            }
            // 代理详情视图中的图片
            if (result.detail_view) {
                const detailView = { ...result.detail_view };
                // 代理视觉对比图片
                if (detailView.visual_comparison) {
                    const vc = { ...detailView.visual_comparison };
                    if (vc.user_upload_crop) {
                        const proxyResult = await (0, ossImageProxy_1.proxyImageToOSS)(vc.user_upload_crop);
                        if (proxyResult.success && proxyResult.url) {
                            vc.user_upload_crop = proxyResult.url;
                        }
                    }
                    if (vc.patent_drawing) {
                        const proxyResult = await (0, ossImageProxy_1.proxyImageToOSS)(vc.patent_drawing);
                        if (proxyResult.success && proxyResult.url) {
                            vc.patent_drawing = proxyResult.url;
                        }
                        else if (!proxyResult.success) {
                            vc.patent_drawing_unavailable_reason = proxyResult.error || '专利图纸加载失败';
                        }
                    }
                    detailView.visual_comparison = vc;
                }
                // 代理所有附图
                if (detailView.all_drawings && detailView.all_drawings.length > 0) {
                    const proxiedDrawings = [];
                    for (const drawing of detailView.all_drawings) {
                        const proxyResult = await (0, ossImageProxy_1.proxyImageToOSS)(drawing);
                        if (proxyResult.success && proxyResult.url) {
                            proxiedDrawings.push(proxyResult.url);
                        }
                        else {
                            proxiedDrawings.push(drawing); // 保留原始 URL
                        }
                    }
                    detailView.all_drawings = proxiedDrawings;
                }
                proxiedResult.detail_view = detailView;
            }
            proxiedResults.push(proxiedResult);
        }
        return proxiedResults;
    }
    /**
     * 代理发明专利结果中的图片到 OSS
     */
    async proxyInventionResultImages(results) {
        const proxiedResults = [];
        for (const result of results) {
            const proxiedResult = { ...result };
            // 代理缩略图
            if (result.card_view.thumbnail_url) {
                const proxyResult = await (0, ossImageProxy_1.proxyImageToOSS)(result.card_view.thumbnail_url);
                if (proxyResult.success && proxyResult.url) {
                    proxiedResult.card_view = {
                        ...proxiedResult.card_view,
                        thumbnail_url: proxyResult.url,
                    };
                }
            }
            // 代理详情视图中的图片
            if (result.detail_view) {
                const detailView = { ...result.detail_view };
                // 代理摘要附图
                if (detailView.tabs?.abstract?.main_drawing) {
                    const proxyResult = await (0, ossImageProxy_1.proxyImageToOSS)(detailView.tabs.abstract.main_drawing);
                    if (proxyResult.success && proxyResult.url) {
                        detailView.tabs.abstract.main_drawing = proxyResult.url;
                    }
                }
                // 代理所有附图
                if (detailView.tabs?.drawings && detailView.tabs.drawings.length > 0) {
                    const proxiedDrawings = [];
                    for (const drawing of detailView.tabs.drawings) {
                        const proxyResult = await (0, ossImageProxy_1.proxyImageToOSS)(drawing);
                        if (proxyResult.success && proxyResult.url) {
                            proxiedDrawings.push(proxyResult.url);
                        }
                        else {
                            proxiedDrawings.push(drawing);
                        }
                    }
                    detailView.tabs.drawings = proxiedDrawings;
                }
                proxiedResult.detail_view = detailView;
            }
            proxiedResults.push(proxiedResult);
        }
        return proxiedResults;
    }
}
exports.PatentModule = PatentModule;
exports.patentModule = new PatentModule();
//# sourceMappingURL=patentModule.js.map