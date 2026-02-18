"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.firecrawlAdapter = exports.FirecrawlAdapter = void 0;
const axios_1 = __importDefault(require("axios"));
const config_1 = require("../config");
const DEFAULT_TIMEOUT = 30000;
const DEFAULT_WAIT_FOR = 3000;
/**
 * 专利图片 URL 构建规则
 */
const PATENT_IMAGE_BUILDERS = {
    // Google Patents - 使用标准的 patentimages CDN
    'patents.google.com': (patentNo) => {
        const cleanNo = patentNo.replace(/[^A-Z0-9]/gi, '');
        return [
            `https://patentimages.storage.googleapis.com/${cleanNo}/${cleanNo}-drawings-page-1.png`,
            `https://patentimages.storage.googleapis.com/${cleanNo}/${cleanNo}-drawings-page-2.png`,
        ];
    },
    // USPTO
    'uspto.gov': (patentNo) => {
        const cleanNo = patentNo.replace(/[^0-9]/g, '');
        return [
            `https://pdfpiw.uspto.gov/.piw?docid=${cleanNo}&PageNum=0&IDKey=NONE`,
        ];
    },
    // Justia Patents
    'patents.justia.com': (patentNo) => {
        const cleanNo = patentNo.replace(/[^0-9]/g, '');
        return [
            `https://patents.justia.com/patent/${cleanNo}/images/patent-drawing-1.png`,
            `https://patents.justia.com/patent/${cleanNo}/images/patent-drawing-2.png`,
        ];
    },
    // Espacenet
    'espacenet.com': (patentNo) => {
        return [
            `https://worldwide.espacenet.com/patent/drawing/${patentNo}?page=1`,
        ];
    },
};
/**
 * 商标图片 URL 构建规则
 */
const TRADEMARK_IMAGE_BUILDERS = {
    // Trademarkia
    'trademarkia.com': (serial) => `https://static.trademarkia.com/images/${serial}`,
    // Justia Trademarks
    'trademarks.justia.com': (serial) => `https://trademarks.justia.com/media/image.php?serial=${serial}`,
    // USPTO TSDR
    'tsdr.uspto.gov': (serial) => `https://tsdr.uspto.gov/img/${serial}/large`,
    // EUIPO
    'euipo.europa.eu': (appNo) => `https://euipo.europa.eu/eSearch/images/${appNo}`,
};
// 电商平台图片应从 markdown 中提取，不使用 URL 推断
class FirecrawlAdapter {
    constructor() {
        this.currentKeyIndex = 0;
        this.exhaustedKeys = new Set();
        // Build API key pool: prefer FIRECRAWL_API_KEYS, fallback to single FIRECRAWL_API_KEY
        this.apiKeys = config_1.config.firecrawl.apiKeys.length > 0
            ? config_1.config.firecrawl.apiKeys
            : [config_1.config.firecrawl.apiKey];
        console.log(`[FirecrawlAdapter] Initialized with ${this.apiKeys.length} API key(s)`);
        this.client = axios_1.default.create({
            baseURL: config_1.config.firecrawl.baseUrl,
            timeout: DEFAULT_TIMEOUT,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.getCurrentApiKey()}`,
            },
        });
    }
    /**
     * Get current API key
     */
    getCurrentApiKey() {
        return this.apiKeys[this.currentKeyIndex];
    }
    /**
     * Rotate to next available API key
     * Returns true if rotation successful, false if all keys exhausted
     */
    rotateApiKey() {
        this.exhaustedKeys.add(this.currentKeyIndex);
        // Find next non-exhausted key
        for (let i = 0; i < this.apiKeys.length; i++) {
            const nextIndex = (this.currentKeyIndex + 1 + i) % this.apiKeys.length;
            if (!this.exhaustedKeys.has(nextIndex)) {
                this.currentKeyIndex = nextIndex;
                // Update client headers with new key
                this.client.defaults.headers['Authorization'] = `Bearer ${this.getCurrentApiKey()}`;
                console.log(`[FirecrawlAdapter] Rotated to API key ${this.currentKeyIndex + 1}/${this.apiKeys.length}`);
                return true;
            }
        }
        console.log(`[FirecrawlAdapter] All ${this.apiKeys.length} API keys exhausted`);
        return false;
    }
    /**
     * Reset exhausted keys (call periodically or on new day)
     */
    resetExhaustedKeys() {
        this.exhaustedKeys.clear();
        console.log(`[FirecrawlAdapter] Reset exhausted keys, all ${this.apiKeys.length} keys available`);
    }
    /**
     * 抓取单个页面内容
     * 最大化数据提取：markdown, html, links, metadata
     */
    async scrape(url, options = {}) {
        const { waitFor = DEFAULT_WAIT_FOR, timeout = DEFAULT_TIMEOUT, extractImages = true, onlyMainContent = false, includeLinks = true, includeRawHtml = false, actions, waitForSelector, proxy, location, } = options;
        try {
            // 构建请求格式 - 最大化数据提取
            const formats = ['markdown', 'html'];
            if (includeLinks) {
                formats.push('links');
            }
            if (includeRawHtml) {
                formats.push('rawHtml');
            }
            // 构建请求体
            const requestBody = {
                url,
                formats,
                waitFor,
                timeout,
                onlyMainContent,
            };
            // 添加代理模式（用于绕过反爬虫）
            if (proxy) {
                requestBody.proxy = proxy;
                console.log(`[FirecrawlAdapter] 使用代理模式: ${proxy}`);
            }
            // 添加地区设置
            if (location) {
                requestBody.location = location;
                console.log(`[FirecrawlAdapter] 使用地区设置: ${JSON.stringify(location)}`);
            }
            // 添加 actions（用于等待动态内容）
            if (actions && actions.length > 0) {
                requestBody.actions = actions;
            }
            // 如果指定了 waitForSelector，添加等待 action
            if (waitForSelector) {
                // 根据 Firecrawl 文档，wait action 有两种形式：
                // 1. { type: "wait", milliseconds: number } - 等待固定时间
                // 2. { type: "wait", selector: string } - 等待选择器出现
                // 不能同时使用两者
                const waitAction = {
                    type: 'wait',
                    selector: waitForSelector,
                };
                if (requestBody.actions) {
                    requestBody.actions.unshift(waitAction);
                }
                else {
                    requestBody.actions = [waitAction];
                }
                console.log(`[FirecrawlAdapter] 添加 wait action: 等待选择器 ${waitForSelector}`);
            }
            // Use executeWithRetry for automatic key rotation on 402
            const response = await this.executeWithRetry(() => this.client.post('/v1/scrape', requestBody, {
                timeout,
            }));
            const data = response.data;
            if (!data.success) {
                return {
                    success: false,
                    error: data.error || 'Scrape failed',
                    statusCode: data.statusCode,
                };
            }
            const scrapeData = data.data || data;
            const markdown = scrapeData.markdown || '';
            const html = scrapeData.html || '';
            const rawHtml = scrapeData.rawHtml || '';
            const links = scrapeData.links || [];
            const metadata = scrapeData.metadata || {};
            // 从 markdown 中提取图片
            const markdownImages = extractImages ? this.extractImagesFromMarkdown(markdown, url) : [];
            // 从 HTML 中提取 og:image
            const ogImage = this.extractOgImage(html) || this.extractOgImage(rawHtml);
            // 从 metadata 中获取图片
            const metadataImage = metadata.ogImage || metadata['og:image'];
            // 从 HTML 中提取 data-old-hires 属性（Amazon 高清主图）
            const dataOldHires = this.extractDataOldHires(html) || this.extractDataOldHires(rawHtml);
            // 智能选择主图片 - 优先使用 data-old-hires
            const mainImage = dataOldHires || this.selectMainImage(url, metadataImage, ogImage, markdownImages);
            return {
                success: true,
                html,
                rawHtml: includeRawHtml ? rawHtml : undefined,
                markdown,
                text: markdown,
                title: metadata.title || this.extractTitle(html),
                description: metadata.description,
                images: markdownImages,
                mainImageUrl: mainImage,
                ogImage: metadataImage || ogImage,
                links,
                metadata,
                statusCode: 200,
            };
        }
        catch (error) {
            return this.handleError(error);
        }
    }
    /**
     * 搜索网页 - 基础版本
     * 支持 web, images, news 三种结果类型
     */
    async search(query, options = {}) {
        const { limit = 10, timeout = DEFAULT_TIMEOUT, scrapeContent = false, } = options;
        try {
            const requestBody = {
                query,
                limit,
            };
            // 如果需要抓取内容，添加 scrapeOptions - 最大化数据提取
            if (scrapeContent) {
                requestBody.scrapeOptions = {
                    formats: ['markdown', 'html', 'links'],
                    onlyMainContent: false,
                };
            }
            // Use executeWithRetry for automatic key rotation on 402
            const response = await this.executeWithRetry(() => this.client.post('/v1/search', requestBody, { timeout }));
            const data = response.data;
            if (!data.success) {
                return {
                    success: false,
                    results: [],
                    error: data.error || 'Search failed',
                };
            }
            // Firecrawl 返回格式: { success, data: { web: [], images: [], news: [] } } 或 { success, data: [] }
            const responseData = data.data;
            // 处理 web 结果
            let webResults = [];
            let imageResults = [];
            let newsResults = [];
            // 检查是否是新格式（包含 web, images, news）
            if (responseData && typeof responseData === 'object' && !Array.isArray(responseData)) {
                // 新格式: { web: [], images: [], news: [] }
                if (responseData.web && Array.isArray(responseData.web)) {
                    webResults = responseData.web.map((item) => this.mapWebResult(item));
                }
                if (responseData.images && Array.isArray(responseData.images)) {
                    imageResults = responseData.images.map((item) => ({
                        title: item.title || '',
                        imageUrl: item.imageUrl || '',
                        url: item.url || '',
                        imageWidth: item.imageWidth,
                        imageHeight: item.imageHeight,
                        position: item.position,
                    }));
                }
                if (responseData.news && Array.isArray(responseData.news)) {
                    newsResults = responseData.news.map((item) => ({
                        title: item.title || '',
                        url: item.url || '',
                        snippet: item.snippet,
                        date: item.date,
                        position: item.position,
                    }));
                }
            }
            else if (Array.isArray(responseData)) {
                // 旧格式: 直接是数组
                webResults = responseData.map((item) => this.mapWebResult(item));
            }
            return {
                success: true,
                results: webResults,
                imageResults: imageResults.length > 0 ? imageResults : undefined,
                newsResults: newsResults.length > 0 ? newsResults : undefined,
            };
        }
        catch (error) {
            const result = this.handleError(error);
            return {
                success: false,
                results: [],
                error: result.error,
            };
        }
    }
    /**
     * 映射 web 搜索结果
     */
    mapWebResult(item) {
        const itemUrl = item.url;
        const markdown = item.markdown || '';
        const html = item.html || '';
        const links = item.links || [];
        const images = this.extractImagesFromMarkdown(markdown, itemUrl);
        const metadata = item.metadata || {};
        // 智能选择图片
        const mainImage = this.selectMainImage(itemUrl, metadata.ogImage, item.thumbnail, images);
        return {
            url: itemUrl,
            title: item.title || metadata.title || '',
            description: item.description || metadata.description,
            thumbnail: item.thumbnail,
            imageUrl: mainImage,
            markdown,
            html,
            links,
            metadata,
            position: item.position,
        };
    }
    /**
     * 搜索并提取图片 - 增强版
     * 1. 先执行带 scrapeOptions 的搜索获取 markdown, html, links
     * 2. 从 markdown 中提取图片
     * 3. 对没有图片的结果进行二次 scrape
     * 4. 使用智能图片 URL 构建
     * 5. 支持 images 和 news 结果类型
     */
    async searchWithImages(query, options = {}) {
        const { limit = 10, timeout = DEFAULT_TIMEOUT, extractImages = true, maxImageFetch = 5, } = options;
        // 执行带内容抓取的搜索
        const searchResult = await this.search(query, {
            limit,
            timeout,
            scrapeContent: true,
        });
        if (!searchResult.success || !extractImages) {
            return searchResult;
        }
        // 为每个结果尝试智能构建图片 URL
        for (const item of searchResult.results) {
            if (!item.imageUrl || item.imageUrl.length === 0) {
                // 尝试从 URL 智能构建图片
                const inferredImage = this.inferImageFromUrl(item.url);
                if (inferredImage) {
                    item.imageUrl = inferredImage;
                    continue;
                }
            }
        }
        // 统计没有图片的结果
        const resultsWithoutImages = searchResult.results
            .map((item, index) => ({ item, index }))
            .filter(({ item }) => !item.imageUrl || item.imageUrl.length === 0);
        // 对前 N 个没有图片的结果进行二次 scrape
        const scrapePromises = resultsWithoutImages.slice(0, maxImageFetch).map(async ({ item, index }) => {
            try {
                const scrapeResult = await this.scrape(item.url, {
                    timeout: 10000,
                    waitFor: 2000,
                    extractImages: true,
                    includeLinks: true,
                });
                if (scrapeResult.success) {
                    if (scrapeResult.mainImageUrl) {
                        searchResult.results[index].imageUrl = scrapeResult.mainImageUrl;
                    }
                    // 补充 markdown 和 links（如果原来没有）
                    if (!searchResult.results[index].markdown && scrapeResult.markdown) {
                        searchResult.results[index].markdown = scrapeResult.markdown;
                    }
                    if (!searchResult.results[index].links && scrapeResult.links) {
                        searchResult.results[index].links = scrapeResult.links;
                    }
                }
            }
            catch {
                // 忽略单个失败
            }
        });
        await Promise.all(scrapePromises);
        return searchResult;
    }
    /**
     * 智能选择主图片
     * 优先级: 大尺寸产品主图 > markdown 中的产品图片 > metadata.ogImage > thumbnail
     * 增强版：优先选择大尺寸图片，过滤缩略图和无效 URL
     */
    selectMainImage(url, ogImage, thumbnail, markdownImages) {
        // 1. 优先从 markdown 图片中选择最佳的产品主图
        if (markdownImages && markdownImages.length > 0) {
            // 优先选择大尺寸产品图片（排除缩略图）
            const mainProductImage = this.findBestProductImage(markdownImages);
            if (mainProductImage) {
                // 尝试转换为大图版本
                const largeImage = this.convertToLargeImage(mainProductImage);
                return largeImage;
            }
        }
        // 2. 使用 ogImage（通常是产品主图）
        if (ogImage && this.isValidProductImageUrl(ogImage)) {
            return this.convertToLargeImage(ogImage);
        }
        // 3. 尝试从 URL 智能构建图片（专利、商标等特定数据源）
        const inferredImage = this.inferImageFromUrl(url);
        if (inferredImage) {
            return inferredImage;
        }
        // 4. 从 markdown 图片中返回第一个有效图片
        if (markdownImages && markdownImages.length > 0) {
            const validImage = markdownImages.find(img => this.isValidProductImageUrl(img));
            if (validImage)
                return this.convertToLargeImage(validImage);
        }
        // 5. 使用 thumbnail（最后选择）
        if (thumbnail && this.isValidProductImageUrl(thumbnail)) {
            return this.convertToLargeImage(thumbnail);
        }
        return '';
    }
    /**
     * 将图片 URL 转换为大图版本
     * 支持 Amazon, eBay 等平台的图片 URL 格式转换
     */
    convertToLargeImage(url) {
        if (!url)
            return url;
        const lowerUrl = url.toLowerCase();
        // Amazon 图片 URL 转换
        // 格式: https://m.media-amazon.com/images/I/{IMAGE_ID}.{SUFFIX}.jpg
        // 移除尺寸后缀，获取原始大图
        if (lowerUrl.includes('amazon') && lowerUrl.includes('/images/I/')) {
            // 匹配各种 Amazon 图片 URL 格式
            // 例如: 71sNGYq5l-L._AC_SY355_.jpg -> 71sNGYq5l-L.jpg
            // 例如: 31yx5NR4ILL.jpg (已经是原图)
            // 例如: 51MoQao1FVL._AC_UC154,154_CACC,154,154_QL85_.jpg
            // 提取图片 ID 和扩展名
            const match = url.match(/\/images\/I\/([A-Za-z0-9+-]+)(?:\.[^.\/]+)*\.([a-z]+)$/i);
            if (match) {
                const imageId = match[1];
                const ext = match[2];
                // 返回无后缀的原图 URL
                const baseUrl = url.substring(0, url.indexOf('/images/I/') + '/images/I/'.length);
                const largeUrl = `${baseUrl}${imageId}.${ext}`;
                return largeUrl;
            }
        }
        // eBay 图片 URL 转换
        // 格式: https://i.ebayimg.com/images/g/{ID}/s-l{SIZE}.jpg
        // 转换为大图: s-l1600.jpg
        if (lowerUrl.includes('ebayimg.com') && lowerUrl.includes('/s-l')) {
            const largeUrl = url.replace(/\/s-l\d+\./i, '/s-l1600.');
            return largeUrl;
        }
        // AliExpress 图片 URL 转换
        // 移除尺寸参数
        if (lowerUrl.includes('alicdn.com')) {
            // 移除 _Q90 等质量参数
            const largeUrl = url.replace(/_Q\d+/gi, '').replace(/_\d+x\d+/gi, '');
            return largeUrl;
        }
        return url;
    }
    /**
     * 从图片列表中找到最佳的产品主图
     * 图片列表已经按质量排序，直接返回第一个有效的非缩略图图片
     */
    findBestProductImage(images) {
        if (!images || images.length === 0)
            return null;
        // 缩略图标识（需要排除）
        const thumbnailPatterns = [
            /_US40_/i, /_US60_/i, /_US100_/i, /_US200_/i,
            /_AC_US40_/i, /_AC_US60_/i, /_AC_US100_/i,
            /_SS40_/i, /_SS60_/i, /_SS100_/i,
            /_AC_UL34_/i, /_AC_UL40_/i, /_AC_UL60_/i,
            /thumb/i, /small/i, /mini/i,
            /s-l64/i, /s-l96/i, /s-l140/i, /s-l225/i,
            /_40_/i, /_60_/i, /_100_/i,
            /_SR330/i, /_UL330/i, // Amazon 中等缩略图
        ];
        // 图片已经按质量排序，直接返回第一个有效的非缩略图图片
        for (const img of images) {
            if (this.isValidProductImageUrl(img)) {
                const isThumbnail = thumbnailPatterns.some(tp => tp.test(img));
                if (!isThumbnail) {
                    // 排除 aplus-media 图片（通常是描述图片，不是主图）
                    if (!img.includes('aplus-media')) {
                        return img;
                    }
                }
            }
        }
        // 如果所有图片都是缩略图或 aplus-media，返回第一个有效图片
        return images.find(img => this.isValidProductImageUrl(img)) || null;
    }
    /**
     * 验证图片 URL 是否有效
     * 检查是否有有效的图片扩展名或是已知的图片 CDN
     */
    isValidProductImageUrl(url) {
        if (!url || url.length === 0)
            return false;
        const lowerUrl = url.toLowerCase();
        // 跳过 data: URL
        if (url.startsWith('data:'))
            return false;
        // 跳过无效图片
        if (this.isInvalidImageUrl(url))
            return false;
        // 检查是否有有效的图片扩展名
        const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'];
        const hasValidExtension = validExtensions.some(ext => lowerUrl.includes(ext));
        // 已知的图片 CDN（即使没有扩展名也可能有效）
        const knownImageCdns = [
            'm.media-amazon.com/images/I/',
            'images-na.ssl-images-amazon.com/images/I/',
            'i.ebayimg.com/images/g/',
            'ae01.alicdn.com',
            'ae04.alicdn.com',
            'img.kwcdn.com',
            'i.etsystatic.com',
            'i5.walmartimages.com',
            'patentimages.storage.googleapis.com',
        ];
        const isKnownCdn = knownImageCdns.some(cdn => lowerUrl.includes(cdn.toLowerCase()));
        // 必须有有效扩展名或是已知 CDN
        return hasValidExtension || isKnownCdn;
    }
    /**
     * 从 URL 智能推断图片 URL
     * 仅支持专利和商标数据源，电商平台应从 markdown 中提取真实图片
     */
    inferImageFromUrl(url) {
        try {
            const urlObj = new URL(url);
            const hostname = urlObj.hostname.toLowerCase();
            // 专利图片
            for (const [domain, builder] of Object.entries(PATENT_IMAGE_BUILDERS)) {
                if (hostname.includes(domain)) {
                    // 从 URL 中提取专利号
                    const patentNo = this.extractPatentNumber(url);
                    if (patentNo) {
                        const images = builder(patentNo);
                        return images[0] || null;
                    }
                }
            }
            // 商标图片
            for (const [domain, builder] of Object.entries(TRADEMARK_IMAGE_BUILDERS)) {
                if (hostname.includes(domain)) {
                    // 从 URL 中提取序列号
                    const serial = this.extractTrademarkSerial(url);
                    if (serial) {
                        return builder(serial);
                    }
                }
            }
            // 电商平台不再使用推断，应从 markdown 中提取真实图片
            // Amazon, eBay, Walmart 等的图片 ID 不是产品 ID，需要从页面内容中提取
            return null;
        }
        catch {
            return null;
        }
    }
    /**
     * 提取专利号 - 用于专利图片 URL 推断
     */
    extractPatentNumber(url) {
        // Google Patents: /patent/US12345678B2
        const googleMatch = url.match(/\/patent\/([A-Z0-9]+)/i);
        if (googleMatch)
            return googleMatch[1];
        // USPTO: /patent/12345678
        const usptoMatch = url.match(/\/patent\/(\d+)/i);
        if (usptoMatch)
            return usptoMatch[1];
        // Justia: /patent/12345678
        const justiaMatch = url.match(/patents\.justia\.com\/patent\/(\d+)/i);
        if (justiaMatch)
            return justiaMatch[1];
        // 通用专利号模式
        const generalMatch = url.match(/([A-Z]{2}\d{7,}[A-Z]?\d?)/i);
        if (generalMatch)
            return generalMatch[1];
        return null;
    }
    /**
     * 提取商标序列号 - 用于商标图片 URL 推断
     */
    extractTrademarkSerial(url) {
        // Trademarkia: /trademark/12345678
        const trademarkiaMatch = url.match(/trademarkia\.com\/.*?(\d{8})/i);
        if (trademarkiaMatch)
            return trademarkiaMatch[1];
        // Justia Trademarks: /trademark/12345678
        const justiaMatch = url.match(/trademarks\.justia\.com\/.*?(\d{8})/i);
        if (justiaMatch)
            return justiaMatch[1];
        // USPTO TSDR: serial=12345678
        const usptoMatch = url.match(/serial=(\d+)/i);
        if (usptoMatch)
            return usptoMatch[1];
        // EUIPO: 9 位数字
        const euipoMatch = url.match(/(\d{9})/);
        if (euipoMatch)
            return euipoMatch[1];
        return null;
    }
    /**
     * 检查是否是产品图片 CDN
     * 优先选择带有正确图片后缀的 CDN 图片
     */
    isProductImageCdn(url) {
        const lowerUrl = url.toLowerCase();
        // 必须有有效的图片扩展名
        const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'];
        const hasValidExtension = validExtensions.some(ext => lowerUrl.includes(ext));
        // 产品图片 CDN 模式（扩展列表）
        const productCdns = [
            'm.media-amazon.com/images/I/', // Amazon 产品图片
            'images-na.ssl-images-amazon.com/images/I/', // Amazon 旧 CDN
            'images-amazon.com/images/I/', // Amazon 另一个 CDN
            'i.ebayimg.com/images', // eBay 图片
            'i.ebayimg.com/thumbs', // eBay 缩略图
            'ae01.alicdn.com', // AliExpress 图片
            'ae04.alicdn.com', // AliExpress 图片
            'cbu01.alicdn.com', // Alibaba 图片
            'img.kwcdn.com', // Temu 图片
            'img.kwstatic.com', // Temu 静态图片
            'i.etsystatic.com', // Etsy 图片
            'i5.walmartimages.com', // Walmart 图片
            'i5.walmartimages.ca', // Walmart Canada 图片
            'img.ltwebstatic.com', // Shein 图片
            's.alicdn.com', // Alibaba 图片
            'secure.img1-fg.wfcdn.com', // Wayfair 图片
            'secure.img1-cg.wfcdn.com', // Wayfair 图片
            'patentimages.storage.googleapis.com', // Google Patents 图片
            'static.trademarkia.com/images', // Trademarkia 商标图片
            'trademarks.justia.com/media', // Justia 商标图片
        ];
        // 检查是否是已知的产品图片 CDN
        const isKnownCdn = productCdns.some(cdn => lowerUrl.includes(cdn.toLowerCase()));
        // 对于 Amazon，需要额外检查是否是产品图片（排除 UI 元素）
        if (lowerUrl.includes('amazon') && lowerUrl.includes('/images/')) {
            // 排除 UI 元素、sprite、logo 等
            if (lowerUrl.includes('/images/G/') ||
                (lowerUrl.includes('/images/S/') && !lowerUrl.includes('/images/S/aplus/')) ||
                lowerUrl.includes('sprite') ||
                lowerUrl.includes('nav-') ||
                lowerUrl.includes('warranty') ||
                lowerUrl.includes('badge') ||
                lowerUrl.includes('button') ||
                lowerUrl.includes('icon')) {
                return false;
            }
            // 产品图片通常在 /images/I/ 目录下
            return lowerUrl.includes('/images/I/') && hasValidExtension;
        }
        return isKnownCdn && hasValidExtension;
    }
    /**
     * 从 Markdown 中提取图片 URL
     * 格式: ![alt](url) 或 ![alt](url "title")
     * 增强版：支持更多图片格式和直接 URL 提取，优先大尺寸图片
     * @param markdown - Markdown 文本
     * @param _sourceUrl - 源 URL（用于处理相对路径，可选）
     */
    extractImagesFromMarkdown(markdown, _sourceUrl) {
        if (!markdown)
            return [];
        const images = [];
        // 方法1: 从 markdown 图片语法中提取
        const imageRegex = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
        let match;
        while ((match = imageRegex.exec(markdown)) !== null) {
            let imgUrl = match[2];
            // 跳过无效图片
            if (this.isInvalidImageUrl(imgUrl)) {
                continue;
            }
            // 处理相对 URL
            if (imgUrl.startsWith('//')) {
                imgUrl = 'https:' + imgUrl;
            }
            if (!images.includes(imgUrl)) {
                images.push(imgUrl);
            }
        }
        // 方法2: 直接从文本中提取已知 CDN 的图片 URL
        const cdnPatterns = [
            // Amazon
            /https?:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9._+-]+\.(?:jpg|jpeg|png|webp|gif)/gi,
            /https?:\/\/images-na\.ssl-images-amazon\.com\/images\/I\/[A-Za-z0-9._+-]+\.(?:jpg|jpeg|png|webp|gif)/gi,
            // eBay
            /https?:\/\/i\.ebayimg\.com\/images\/g\/[A-Za-z0-9~_-]+\/s-l\d+\.(?:jpg|jpeg|png|webp)/gi,
            // AliExpress
            /https?:\/\/ae0[14]\.alicdn\.com\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)/gi,
            // Walmart
            /https?:\/\/i5\.walmartimages\.com\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)/gi,
            // Etsy
            /https?:\/\/i\.etsystatic\.com\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp)/gi,
            // Google Patents
            /https?:\/\/patentimages\.storage\.googleapis\.com\/[^\s"'<>]+\.(?:png|jpg|gif)/gi,
            // Trademarkia
            /https?:\/\/static\.trademarkia\.com\/images\/[^\s"'<>]+/gi,
        ];
        for (const pattern of cdnPatterns) {
            let urlMatch;
            while ((urlMatch = pattern.exec(markdown)) !== null) {
                const imgUrl = urlMatch[0];
                if (!this.isInvalidImageUrl(imgUrl) && !images.includes(imgUrl)) {
                    images.push(imgUrl);
                }
            }
        }
        // 去重
        const uniqueImages = [...new Set(images)];
        // 智能排序：大尺寸图片优先，缩略图靠后
        return this.sortImagesByQuality(uniqueImages);
    }
    /**
     * 按图片质量排序
     * 大尺寸图片优先，缩略图靠后，无后缀原图优先
     */
    sortImagesByQuality(images) {
        // 大尺寸图片标识（得分高）
        const largeImagePatterns = [
            { pattern: /_SL1500_/i, score: 100 },
            { pattern: /_SL1200_/i, score: 90 },
            { pattern: /_SL1000_/i, score: 80 },
            { pattern: /_AC_SL1500_/i, score: 100 },
            { pattern: /_AC_SL1200_/i, score: 90 },
            { pattern: /_AC_SL1000_/i, score: 80 },
            { pattern: /s-l1600/i, score: 100 },
            { pattern: /s-l1200/i, score: 90 },
            { pattern: /s-l800/i, score: 70 },
        ];
        // 中等尺寸图片（得分中等）
        const mediumImagePatterns = [
            { pattern: /_AC_SY679_/i, score: 50 },
            { pattern: /_AC_SY450_/i, score: 45 },
            { pattern: /_AC_SY355_/i, score: 40 },
            { pattern: /_AC_SX679_/i, score: 50 },
        ];
        // 缩略图标识（得分低）
        const thumbnailPatterns = [
            { pattern: /_US40_/i, score: -50 },
            { pattern: /_US60_/i, score: -40 },
            { pattern: /_US100_/i, score: -30 },
            { pattern: /_AC_US40_/i, score: -50 },
            { pattern: /_AC_US60_/i, score: -40 },
            { pattern: /_AC_UL34_/i, score: -50 },
            { pattern: /_AC_UL40_/i, score: -45 },
            { pattern: /_SS40_/i, score: -50 },
            { pattern: /_SS60_/i, score: -40 },
            { pattern: /_SS75_/i, score: -35 },
            { pattern: /_SY88/i, score: -30 },
            { pattern: /_SR330/i, score: -30 },
            { pattern: /_UL330/i, score: -30 },
            { pattern: /_AC_UC154/i, score: -25 },
            { pattern: /s-l64/i, score: -50 },
            { pattern: /s-l96/i, score: -40 },
            { pattern: /s-l140/i, score: -30 },
            { pattern: /s-l225/i, score: -20 },
            { pattern: /thumb/i, score: -30 },
            { pattern: /small/i, score: -20 },
        ];
        // 计算每个图片的得分
        const scoredImages = images.map(img => {
            let score = 0;
            const lowerImg = img.toLowerCase();
            // 检查是否是无后缀的原图（Amazon /images/I/ 目录下，只有一个点）
            // 例如: 31yx5NR4ILL.jpg (原图) vs 71sNGYq5l-L._AC_SY355_.jpg (有后缀)
            if (lowerImg.includes('/images/i/')) {
                const filename = img.split('/images/I/')[1] || img.split('/images/i/')[1] || '';
                const dotCount = (filename.match(/\./g) || []).length;
                if (dotCount === 1) {
                    // 只有一个点，说明是原图（无尺寸后缀）
                    score += 80;
                }
            }
            // 检查大图标识
            for (const { pattern, score: s } of largeImagePatterns) {
                if (pattern.test(img)) {
                    score += s;
                    break;
                }
            }
            // 检查中等尺寸图片
            for (const { pattern, score: s } of mediumImagePatterns) {
                if (pattern.test(img)) {
                    score += s;
                    break;
                }
            }
            // 检查缩略图标识
            for (const { pattern, score: s } of thumbnailPatterns) {
                if (pattern.test(img)) {
                    score += s;
                    break;
                }
            }
            // 产品图片 CDN 加分
            if (this.isProductImageCdn(img)) {
                score += 10;
            }
            // Amazon /images/I/ 目录加分（产品主图）
            if (lowerImg.includes('/images/I/') && !lowerImg.includes('aplus-media')) {
                score += 15;
            }
            // aplus-media 图片降分（通常是描述图片）
            if (lowerImg.includes('aplus-media')) {
                score -= 10;
            }
            // amazon-avatars 图片降分（用户头像）
            if (lowerImg.includes('amazon-avatars')) {
                score -= 100;
            }
            return { img, score };
        });
        // 按得分降序排序
        scoredImages.sort((a, b) => b.score - a.score);
        return scoredImages.map(s => s.img);
    }
    /**
     * 检查是否是无效的图片 URL
     */
    isInvalidImageUrl(url) {
        if (!url)
            return true;
        const lowerUrl = url.toLowerCase();
        // 跳过 data: URL
        if (url.startsWith('data:'))
            return true;
        // 跳过追踪像素和分析脚本
        if (lowerUrl.includes('fls-na.amazon') ||
            lowerUrl.includes('fls-eu.amazon') ||
            lowerUrl.includes('uedata') ||
            lowerUrl.includes('pixel') ||
            lowerUrl.includes('beacon') ||
            lowerUrl.includes('analytics') ||
            lowerUrl.includes('tracking') ||
            lowerUrl.includes('1x1') ||
            lowerUrl.includes('spacer')) {
            return true;
        }
        // 跳过小图标和 UI 元素
        if (lowerUrl.includes('icon') ||
            lowerUrl.includes('favicon') ||
            lowerUrl.includes('sprite') ||
            lowerUrl.includes('badge') ||
            lowerUrl.includes('button') ||
            lowerUrl.includes('nav-') ||
            lowerUrl.includes('gno/') ||
            lowerUrl.includes('loading') ||
            lowerUrl.includes('spinner') ||
            lowerUrl.includes('warranty') ||
            lowerUrl.includes('logo') ||
            lowerUrl.includes('arrow') ||
            lowerUrl.includes('chevron')) {
            return true;
        }
        // 跳过 Amazon 特定的非产品图片
        if (lowerUrl.includes('amazon')) {
            // 排除 UI 元素目录
            if (lowerUrl.includes('/images/G/') ||
                lowerUrl.includes('/images/S/') && !lowerUrl.includes('/images/S/aplus/')) {
                return true;
            }
        }
        // 检查是否是有效的产品图片 CDN URL
        const validCdnPatterns = [
            'm.media-amazon.com/images/I/', // Amazon 产品图片
            'images-na.ssl-images-amazon.com/images/I/', // Amazon 旧 CDN
            'i.ebayimg.com/images', // eBay 图片
            'ae01.alicdn.com', // AliExpress 图片
            'ae04.alicdn.com', // AliExpress 图片
            'img.kwcdn.com', // Temu 图片
            'i.etsystatic.com', // Etsy 图片
            'i5.walmartimages.com', // Walmart 图片
            'img.ltwebstatic.com', // Shein 图片
            's.alicdn.com', // Alibaba 图片
            'patentimages.storage.googleapis.com', // Google Patents 图片
        ];
        // 如果是已知的产品图片 CDN，认为有效
        for (const pattern of validCdnPatterns) {
            if (lowerUrl.includes(pattern.toLowerCase())) {
                return false;
            }
        }
        // 检查是否有有效的图片扩展名
        const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'];
        const hasValidExtension = validExtensions.some(ext => lowerUrl.includes(ext));
        // 如果没有有效扩展名，认为无效
        if (!hasValidExtension) {
            return true;
        }
        return false;
    }
    /**
     * 从 HTML 中提取 og:image
     */
    extractOgImage(html) {
        if (!html)
            return undefined;
        // 尝试多种 og:image 格式
        const patterns = [
            /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
            /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
            /<meta[^>]+name=["']og:image["'][^>]+content=["']([^"']+)["']/i,
        ];
        for (const pattern of patterns) {
            const match = html.match(pattern);
            if (match && match[1]) {
                return match[1];
            }
        }
        return undefined;
    }
    /**
     * 从 HTML 中提取 Amazon 主图信息（高清图片 URL 和 alt 文本）
     * Amazon 产品页面的主图通常在 img 标签的 data-old-hires 属性中存储高清版本
     * alt 属性包含完整的商品描述信息
     * 例如: data-old-hires="https://m.media-amazon.com/images/I/71sNGYq5l-L._AC_SL1500_.jpg"
     *       alt="伊藤园 打磨、清澈的日本水 2升 8瓶 无标签 [ 盒子 ] [ 水 ] [ 软水 ]..."
     */
    extractDataOldHires(html) {
        if (!html)
            return undefined;
        // 匹配 data-old-hires 属性
        const patterns = [
            /data-old-hires=["']([^"']+)["']/i,
            /data-old-hires=([^\s>]+)/i,
        ];
        for (const pattern of patterns) {
            const match = html.match(pattern);
            if (match && match[1]) {
                const url = match[1];
                // 验证是否是有效的图片 URL
                if (url.includes('amazon') && url.includes('/images/I/')) {
                    return url;
                }
            }
        }
        // 也尝试从 data-a-dynamic-image JSON 中提取最大尺寸的图片
        const dynamicImageMatch = html.match(/data-a-dynamic-image=["'](\{[^"']+\})["']/i);
        if (dynamicImageMatch && dynamicImageMatch[1]) {
            try {
                // 解码 HTML 实体
                const jsonStr = dynamicImageMatch[1]
                    .replace(/&quot;/g, '"')
                    .replace(/&amp;/g, '&')
                    .replace(/&lt;/g, '<')
                    .replace(/&gt;/g, '>');
                const imageData = JSON.parse(jsonStr);
                // 找到最大尺寸的图片
                let maxSize = 0;
                let maxUrl = '';
                for (const [url, dimensions] of Object.entries(imageData)) {
                    if (Array.isArray(dimensions) && dimensions.length >= 2) {
                        const size = dimensions[0] * dimensions[1];
                        if (size > maxSize) {
                            maxSize = size;
                            maxUrl = url;
                        }
                    }
                }
                if (maxUrl) {
                    return maxUrl;
                }
            }
            catch {
                // JSON 解析失败，忽略
            }
        }
        return undefined;
    }
    /**
     * 从 HTML 中提取 Amazon 主图的完整信息（URL + alt 文本）
     * alt 文本通常包含完整的商品描述，是提取关键词的重要来源
     */
    extractAmazonMainImageInfo(html) {
        if (!html)
            return {};
        const result = {};
        // 查找 landingImage 或主图 img 标签
        // 匹配整个 img 标签 - 使用更宽松的匹配
        const imgPatterns = [
            /<img[^>]*id=["']?landingImage["']?[^>]*>/gi,
            /<img[^>]*data-a-image-name=["']?landingImage["']?[^>]*>/gi,
            /<img[^>]*class=["'][^"']*a-dynamic-image[^"']*["'][^>]*>/gi,
            /<img[^>]*data-old-hires=["'][^"']+["'][^>]*>/gi,
        ];
        let imgTag = '';
        for (const pattern of imgPatterns) {
            const match = html.match(pattern);
            if (match && match[0]) {
                imgTag = match[0];
                console.log(`[FirecrawlAdapter] 找到主图标签: ${imgTag.substring(0, 200)}...`);
                break;
            }
        }
        if (imgTag) {
            // 提取 data-old-hires（高清图片 URL）
            const hiresMatch = imgTag.match(/data-old-hires=["']([^"']+)["']/i);
            if (hiresMatch && hiresMatch[1]) {
                result.imageUrl = hiresMatch[1];
                console.log(`[FirecrawlAdapter] 提取到 data-old-hires: ${result.imageUrl}`);
            }
            // 提取 alt 文本（商品描述）
            const altMatch = imgTag.match(/alt=["']([^"']+)["']/i);
            if (altMatch && altMatch[1]) {
                result.altText = altMatch[1];
                // 解码 HTML 实体
                result.altText = result.altText
                    .replace(/&quot;/g, '"')
                    .replace(/&amp;/g, '&')
                    .replace(/&lt;/g, '<')
                    .replace(/&gt;/g, '>')
                    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code)));
                console.log(`[FirecrawlAdapter] 提取到 alt 文本: ${result.altText.substring(0, 100)}...`);
            }
            // 提取 src 作为备用图片 URL
            if (!result.imageUrl) {
                const srcMatch = imgTag.match(/src=["']([^"']+)["']/i);
                if (srcMatch && srcMatch[1]) {
                    result.imageUrl = srcMatch[1];
                    console.log(`[FirecrawlAdapter] 使用 src 作为图片 URL: ${result.imageUrl}`);
                }
            }
            // 从 data-a-dynamic-image 提取最大尺寸图片
            if (!result.imageUrl) {
                const dynamicMatch = imgTag.match(/data-a-dynamic-image=["'](\{[^"']+\})["']/i);
                if (dynamicMatch && dynamicMatch[1]) {
                    try {
                        const jsonStr = dynamicMatch[1]
                            .replace(/&quot;/g, '"')
                            .replace(/&amp;/g, '&');
                        const imageData = JSON.parse(jsonStr);
                        let maxSize = 0;
                        for (const [url, dimensions] of Object.entries(imageData)) {
                            if (Array.isArray(dimensions) && dimensions.length >= 2) {
                                const size = dimensions[0] * dimensions[1];
                                if (size > maxSize) {
                                    maxSize = size;
                                    result.imageUrl = url;
                                }
                            }
                        }
                        if (result.imageUrl) {
                            console.log(`[FirecrawlAdapter] 从 data-a-dynamic-image 提取到图片: ${result.imageUrl}`);
                        }
                    }
                    catch {
                        // 忽略解析错误
                    }
                }
            }
        }
        else {
            console.log(`[FirecrawlAdapter] 未找到主图 img 标签，尝试直接匹配 data-old-hires`);
        }
        // 如果没有从 img 标签获取到，尝试直接匹配
        if (!result.imageUrl) {
            result.imageUrl = this.extractDataOldHires(html);
            if (result.imageUrl) {
                console.log(`[FirecrawlAdapter] 通过 extractDataOldHires 提取到图片: ${result.imageUrl}`);
            }
        }
        // 如果还是没有图片，尝试从 HTML 中提取任何 Amazon 图片 URL
        if (!result.imageUrl) {
            const amazonImageMatch = html.match(/https?:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9._+-]+\._AC_SL\d+_\.jpg/i);
            if (amazonImageMatch) {
                result.imageUrl = amazonImageMatch[0];
                console.log(`[FirecrawlAdapter] 从 HTML 中匹配到 Amazon 图片: ${result.imageUrl}`);
            }
        }
        // 从 alt 文本提取产品信息（方括号内的标签）
        if (result.altText) {
            const tags = result.altText.match(/\[\s*([^\]]+)\s*\]/g);
            if (tags && tags.length > 0) {
                result.productInfo = tags.map(t => t.replace(/[\[\]]/g, '').trim()).join(', ');
            }
        }
        return result;
    }
    /**
     * 从 HTML 中提取标题
     */
    extractTitle(html) {
        if (!html)
            return '';
        const titleRegex = /<title[^>]*>([^<]+)<\/title>/i;
        const match = html.match(titleRegex);
        return match ? match[1].trim() : '';
    }
    /**
     * 从 Markdown 中提取专利数据
     * 用于从 Google Patents, USPTO, Justia 等数据源提取结构化专利信息
     * 增强版：提取更详细的专利信息
     */
    extractPatentDataFromMarkdown(markdown, url) {
        if (!markdown)
            return {};
        const data = {};
        // 从 URL 提取专利号（最可靠）
        const urlPatentNo = this.extractPatentNumber(url);
        if (urlPatentNo) {
            data.patentNo = urlPatentNo;
        }
        // 从 markdown 提取专利号 - 多种格式
        if (!data.patentNo) {
            const patentNoPatterns = [
                /Patent\s*(?:Number|No\.?|#)?\s*[:：]?\s*([A-Z]{2}\d{6,}[A-Z]?\d*)/i,
                /Publication\s*(?:Number|No\.?)?\s*[:：]?\s*([A-Z]{2}\d{6,}[A-Z]?\d*)/i,
                /US\s*(\d{7,})\s*[A-Z]?\d*/i,
                /([A-Z]{2}\d{7,}[A-Z]?\d*)/,
            ];
            for (const pattern of patentNoPatterns) {
                const match = markdown.match(pattern);
                if (match) {
                    data.patentNo = match[1];
                    break;
                }
            }
        }
        // 提取标题 - 多种格式
        // 1. Google Patents 页面标题格式: "# US9610472B2 - Yoga mats"
        const googleTitleMatch = markdown.match(/^#\s*(?:US|EP|CN|JP|KR|WO)?\d+[A-Z]?\d*\s*[-–—]\s*([^[\n]+?)(?:\n|$)/m);
        if (googleTitleMatch && googleTitleMatch[1].trim() && !googleTitleMatch[1].includes('[') && !googleTitleMatch[1].includes('http')) {
            data.title = googleTitleMatch[1].trim();
        }
        // 2. 从 metadata 标题提取 (格式: "US9610472B2 - Yoga mats - Google Patents")
        if (!data.title) {
            const metaTitleMatch = markdown.match(/(?:US|EP|CN|JP|KR|WO)\d+[A-Z]?\d*\s*[-–—]\s*([^-\n]+?)(?:\s*[-–—]\s*Google Patents|\n|$)/i);
            if (metaTitleMatch && metaTitleMatch[1].trim()) {
                data.title = metaTitleMatch[1].trim();
            }
        }
        // 3. 其他标题格式
        if (!data.title) {
            const titlePatterns = [
                /Title\s*[:：]\s*([^[\n]+?)(?:\n|$)/i,
                /Invention\s*Title\s*[:：]\s*([^[\n]+?)(?:\n|$)/i,
            ];
            for (const pattern of titlePatterns) {
                const match = markdown.match(pattern);
                if (match && match[1].trim() && !match[1].includes('[') && !match[1].includes('http')) {
                    data.title = match[1].trim();
                    break;
                }
            }
        }
        // 提取申请人/权利人 - 排除无效值
        const assigneePatterns = [
            // Google Patents 格式: "Current Assignee\n\nCompany Name"
            /Current\s+Assignee[^A-Za-z]*\n+([A-Z][A-Za-z\s,\.]+(?:Inc|LLC|Corp|Ltd|Co|Company|Corporation)?\.?)(?:\n|$)/i,
            /Assignee\s*[:：]?\s*\n*([A-Z][A-Za-z\s,\.]+(?:Inc|LLC|Corp|Ltd|Co|Company|Corporation)?\.?)(?:\n|$)/i,
            /(?:Owner|Applicant|权利人|申请人)\s*[:：]\s*([A-Z][A-Za-z\s,\.]+?)(?:\n|$)/i,
        ];
        for (const pattern of assigneePatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                const assignee = match[1].trim();
                // 排除无效值
                const invalidAssignees = [
                    'SMALL ENTITY', 'MICROENTITY', 'LARGE ENTITY', 'N/A', 'Unknown',
                    'The listed assignees', 'Google LLC', 'may be inaccurate'
                ];
                const isInvalid = invalidAssignees.some(inv => assignee.toUpperCase().includes(inv.toUpperCase()));
                if (!isInvalid && assignee.length > 2 && assignee.length < 200) {
                    data.assignee = assignee;
                    break;
                }
            }
        }
        // 提取发明人 - 增强版
        const inventorPatterns = [
            /Inventors?\s*[:：]?\s*\n*([A-Z][a-z]+\s+[A-Z][a-z]+(?:\s*,\s*[A-Z][a-z]+\s+[A-Z][a-z]+)*)/i,
            /(?:^|\n)Inventor\s*\n+([A-Z][a-z]+\s+[A-Z][a-z]+)/i,
            /Inventor\(s\)\s*[:：]?\s*([^\n]+)/i,
        ];
        for (const pattern of inventorPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.inventor = match[1].trim();
                break;
            }
        }
        // 提取申请日期
        const filingDatePatterns = [
            /(?:Filing|Application)\s*Date\s*[:：]?\s*\n*(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i,
            /Filed\s*[:：]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i,
            /(?:Filing|Application)\s*Date\s*[:：]?\s*\n*(\w+\s+\d{1,2},?\s+\d{4})/i,
        ];
        for (const pattern of filingDatePatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.filingDate = match[1];
                break;
            }
        }
        // 提取公开/授权日期
        const pubDatePatterns = [
            /(?:Publication|Issue|Grant)\s*Date\s*[:：]?\s*\n*(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i,
            /Published\s*[:：]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i,
            /Granted\s*[:：]?\s*\n*(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i,
        ];
        for (const pattern of pubDatePatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.publicationDate = match[1];
                break;
            }
        }
        // 提取优先权日期
        const priorityDatePatterns = [
            /Priority\s*Date\s*[:：]?\s*\n*(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i,
            /Priority\s*[:：]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2})/i,
        ];
        for (const pattern of priorityDatePatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.priorityDate = match[1];
                break;
            }
        }
        // 提取专利状态
        const statusPatterns = [
            /Status\s*[:：]?\s*(Active|Expired|Pending|Granted|Abandoned|Lapsed)/i,
            /Legal\s*Status\s*[:：]?\s*([^\n]+)/i,
        ];
        for (const pattern of statusPatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.status = match[1].trim();
                break;
            }
        }
        // 提取摘要 - 改进提取逻辑
        const abstractPatterns = [
            // Google Patents 格式
            /(?:^|\n)##?\s*Abstract\s*\n+(.+?)(?=\n##|\n\*\*Claims|Description|Images|$)/is,
            /Abstract\s*\n+(.+?)(?=\n\n\n|\n##|\nClaims|$)/is,
        ];
        for (const pattern of abstractPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                let abstract = match[1].trim();
                // 清理摘要内容
                abstract = abstract.replace(/\[.*?\]\(.*?\)/g, ''); // 移除 markdown 链接
                abstract = abstract.replace(/Claims\s*All\s*Any.*/is, ''); // 移除 Claims 部分
                abstract = abstract.replace(/\*\*.*?\*\*/g, ''); // 移除加粗文本
                abstract = abstract.replace(/\n+/g, ' ').trim();
                if (abstract.length > 50 && !abstract.includes('Add AND condition')) {
                    data.abstract = abstract.substring(0, 2000); // 增加摘要长度限制
                    break;
                }
            }
        }
        // 提取权利要求 - 增强版，提取完整权利要求文本
        const claimsPatterns = [
            /##?\s*Claims\s*\n+([\s\S]+?)(?=\n##|\n\*\*Description|$)/i,
            /Claims\s*\n+1\.\s+([\s\S]+?)(?=\n\n\n|Description|$)/i,
        ];
        for (const pattern of claimsPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                let claims = match[1].trim();
                // 清理权利要求内容
                claims = claims.replace(/\[.*?\]\(.*?\)/g, '');
                claims = claims.substring(0, 5000); // 限制长度
                data.claims = claims;
                break;
            }
        }
        // 提取权利要求数量
        const claimsCountMatch = markdown.match(/(\d+)\s*Claims?(?:\s|$)/i);
        if (claimsCountMatch) {
            data.claimsCount = claimsCountMatch[1];
        }
        // 提取说明书/描述 - 增强版
        const descriptionPatterns = [
            /##?\s*Description\s*\n+([\s\S]+?)(?=\n##|\n\*\*Claims|$)/i,
            /Description\s*\n+([\s\S]+?)(?=\n\n\n|Claims|$)/i,
        ];
        for (const pattern of descriptionPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                let description = match[1].trim();
                description = description.replace(/\[.*?\]\(.*?\)/g, '');
                description = description.substring(0, 5000); // 限制长度
                data.description = description;
                break;
            }
        }
        // 提取分类号 (CPC/IPC) - 增强版
        const classPatterns = [
            /([A-Z]\d{2}[A-Z]\d+\/\d+)/g,
        ];
        const classifications = [];
        for (const pattern of classPatterns) {
            let match;
            while ((match = pattern.exec(markdown)) !== null) {
                if (!classifications.includes(match[1])) {
                    classifications.push(match[1]);
                }
                if (classifications.length >= 10)
                    break; // 增加分类数量
            }
            if (classifications.length >= 10)
                break;
        }
        if (classifications.length > 0) {
            data.classifications = classifications;
        }
        // 提取引用专利
        const citedPatterns = [
            /Cited\s*Patent\s*[:：]?\s*([A-Z]{2}\d+)/gi,
            /References\s*Cited[\s\S]*?([A-Z]{2}\d{7,})/gi,
        ];
        const citedPatents = [];
        for (const pattern of citedPatterns) {
            let match;
            while ((match = pattern.exec(markdown)) !== null) {
                if (!citedPatents.includes(match[1])) {
                    citedPatents.push(match[1]);
                }
                if (citedPatents.length >= 10)
                    break;
            }
        }
        if (citedPatents.length > 0) {
            data.citedPatents = citedPatents;
        }
        // 提取专利家族
        const familyPatterns = [
            /Family\s*(?:Members?|Patents?)[\s\S]*?([A-Z]{2}\d{7,})/gi,
        ];
        const familyPatents = [];
        for (const pattern of familyPatterns) {
            let match;
            while ((match = pattern.exec(markdown)) !== null) {
                if (!familyPatents.includes(match[1])) {
                    familyPatents.push(match[1]);
                }
                if (familyPatents.length >= 5)
                    break;
            }
        }
        if (familyPatents.length > 0) {
            data.familyPatents = familyPatents;
        }
        // 提取国家代码
        if (data.patentNo) {
            const countryMatch = data.patentNo.match(/^([A-Z]{2})/);
            if (countryMatch) {
                data.country = countryMatch[1];
            }
        }
        // 提取专利图片 URL
        const imageUrls = this.extractPatentImagesFromMarkdown(markdown, url);
        if (imageUrls.length > 0) {
            data.imageUrls = imageUrls;
        }
        return data;
    }
    /**
     * 从 Markdown 中提取专利图片 URL
     */
    extractPatentImagesFromMarkdown(markdown, url) {
        const images = [];
        // 从 markdown 中提取图片
        const markdownImages = this.extractImagesFromMarkdown(markdown, url);
        // 过滤出专利相关图片
        for (const img of markdownImages) {
            const lowerImg = img.toLowerCase();
            // 专利图片 CDN
            if (lowerImg.includes('patentimages.storage.googleapis.com') ||
                lowerImg.includes('pdfpiw.uspto.gov') ||
                lowerImg.includes('patents.justia.com') ||
                lowerImg.includes('espacenet.com') ||
                lowerImg.includes('drawing') ||
                lowerImg.includes('figure')) {
                images.push(img);
            }
        }
        // 如果没有找到图片，尝试从 URL 构建
        if (images.length === 0) {
            const patentNo = this.extractPatentNumber(url);
            if (patentNo) {
                const hostname = new URL(url).hostname.toLowerCase();
                for (const [domain, builder] of Object.entries(PATENT_IMAGE_BUILDERS)) {
                    if (hostname.includes(domain)) {
                        const builtImages = builder(patentNo);
                        images.push(...builtImages);
                        break;
                    }
                }
            }
        }
        return images;
    }
    /**
     * 从 Markdown 中提取商标数据
     * 用于从 Trademarkia, Justia, USPTO 等数据源提取结构化商标信息
     * 增强版：提取更详细的商标信息
     */
    extractTrademarkDataFromMarkdown(markdown, url) {
        if (!markdown)
            return {};
        const data = {};
        // 提取商标名称
        const namePatterns = [
            /(?:Trademark|Mark|Brand)\s*(?:Name)?\s*[:：]\s*(.+?)(?:\n|$)/i,
            /^#\s+(.+?)(?:\n|$)/m,
            /Word\s*Mark\s*[:：]\s*(.+?)(?:\n|$)/i,
        ];
        for (const pattern of namePatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.name = match[1].trim();
                break;
            }
        }
        // 提取注册号/序列号
        const regNoPatterns = [
            /(?:Registration|Serial)\s*(?:Number|No\.?)?\s*[:：]\s*(\d{7,})/i,
            /Reg\.?\s*(?:No\.?)?\s*[:：]?\s*(\d{7,})/i,
            /US\s*Serial\s*(?:No\.?)?\s*[:：]?\s*(\d{7,})/i,
        ];
        for (const pattern of regNoPatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.registrationNo = match[1];
                break;
            }
        }
        // 提取权利人
        const ownerPatterns = [
            /(?:Owner|Registrant|Applicant|权利人)\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Current\s+)?Owner\s*[:：]?\s*(.+?)(?:\n|$)/i,
        ];
        for (const pattern of ownerPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.owner = match[1].trim();
                break;
            }
        }
        // 提取状态
        const statusPatterns = [
            /Status\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Registration|Mark)\s*Status\s*[:：]\s*(.+?)(?:\n|$)/i,
        ];
        for (const pattern of statusPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.status = match[1].trim();
                break;
            }
        }
        // 提取申请日期
        const filingDatePatterns = [
            /(?:Filing|Application)\s*Date\s*[:：]\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\w+\s+\d{1,2},?\s+\d{4})/i,
            /Filed\s*[:：]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\w+\s+\d{1,2},?\s+\d{4})/i,
        ];
        for (const pattern of filingDatePatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.filingDate = match[1];
                break;
            }
        }
        // 提取注册日期
        const regDatePatterns = [
            /(?:Registration|Registered)\s*Date\s*[:：]\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\w+\s+\d{1,2},?\s+\d{4})/i,
            /Registered\s*[:：]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\w+\s+\d{1,2},?\s+\d{4})/i,
        ];
        for (const pattern of regDatePatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.registrationDate = match[1];
                break;
            }
        }
        // 提取到期日期
        const expiryDatePatterns = [
            /(?:Expiry|Expiration|Renewal)\s*Date\s*[:：]\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\w+\s+\d{1,2},?\s+\d{4})/i,
            /Expires?\s*[:：]?\s*(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\w+\s+\d{1,2},?\s+\d{4})/i,
        ];
        for (const pattern of expiryDatePatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.expiryDate = match[1];
                break;
            }
        }
        // 提取商品/服务类别 - 增强版
        const classPatterns = [
            /(?:Class|Classes|IC)\s*[:：]?\s*(\d+(?:\s*,\s*\d+)*)/i,
            /International\s*Class\s*[:：]?\s*(\d+)/i,
            /Nice\s*Class(?:es)?\s*[:：]?\s*(\d+(?:\s*,\s*\d+)*)/i,
        ];
        for (const pattern of classPatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.classes = match[1];
                break;
            }
        }
        // 提取商品/服务描述 - 增强版
        const goodsPatterns = [
            /(?:Goods|Services|Description)\s*[:：]\s*(.+?)(?=\n\n|\n#|$)/is,
            /(?:Goods\s*(?:and|&)\s*Services)\s*[:：]\s*(.+?)(?=\n\n|\n#|$)/is,
            /Class\s*\d+\s*[:：]?\s*(.+?)(?=\n\n|\nClass\s*\d+|$)/is,
        ];
        for (const pattern of goodsPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.goodsServices = match[1].trim().substring(0, 1000); // 增加长度限制
                break;
            }
        }
        // 提取商标类型
        const typePatterns = [
            /(?:Mark\s*)?Type\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Trademark|Mark)\s*Type\s*[:：]\s*(.+?)(?:\n|$)/i,
        ];
        for (const pattern of typePatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.markType = match[1].trim();
                break;
            }
        }
        // 提取代理人/律师
        const attorneyPatterns = [
            /(?:Attorney|Agent|Representative)\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Correspondent|Law\s*Firm)\s*[:：]\s*(.+?)(?:\n|$)/i,
        ];
        for (const pattern of attorneyPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.attorney = match[1].trim();
                break;
            }
        }
        // 提取商标描述
        const descPatterns = [
            /(?:Mark\s*)?Description\s*[:：]\s*(.+?)(?=\n\n|\n#|$)/is,
            /Design\s*Search\s*Code\s*[:：]\s*(.+?)(?:\n|$)/i,
        ];
        for (const pattern of descPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.markDescription = match[1].trim().substring(0, 500);
                break;
            }
        }
        // 提取商标图片 URL
        const imageUrl = this.extractTrademarkImageFromMarkdown(markdown, url);
        if (imageUrl) {
            data.imageUrl = imageUrl;
        }
        // 从 URL 补充序列号
        if (!data.registrationNo) {
            data.registrationNo = this.extractTrademarkSerial(url) || undefined;
        }
        return data;
    }
    /**
     * 从 Markdown 中提取商标图片 URL
     */
    extractTrademarkImageFromMarkdown(markdown, url) {
        // 从 markdown 中提取图片
        const markdownImages = this.extractImagesFromMarkdown(markdown, url);
        // 过滤出商标相关图片
        for (const img of markdownImages) {
            const lowerImg = img.toLowerCase();
            // 商标图片 CDN
            if (lowerImg.includes('trademarkia.com/images') ||
                lowerImg.includes('trademarks.justia.com/media') ||
                lowerImg.includes('tsdr.uspto.gov') ||
                lowerImg.includes('euipo.europa.eu') ||
                lowerImg.includes('trademark') ||
                lowerImg.includes('logo') ||
                lowerImg.includes('mark')) {
                return img;
            }
        }
        // 如果没有找到图片，尝试从 URL 构建
        const serial = this.extractTrademarkSerial(url);
        if (serial) {
            const hostname = new URL(url).hostname.toLowerCase();
            for (const [domain, builder] of Object.entries(TRADEMARK_IMAGE_BUILDERS)) {
                if (hostname.includes(domain)) {
                    return builder(serial);
                }
            }
        }
        return undefined;
    }
    /**
     * 从 Markdown 中提取电商产品数据
     * 用于从 Amazon, eBay, Walmart 等数据源提取产品信息
     * 增强版：提取更详细的产品信息
     */
    extractProductDataFromMarkdown(markdown, url) {
        if (!markdown)
            return {};
        const data = {};
        // 提取产品标题
        const titlePatterns = [
            /^#\s+(.+?)(?:\n|$)/m,
            /Product\s*(?:Title|Name)\s*[:：]\s*(.+?)(?:\n|$)/i,
        ];
        for (const pattern of titlePatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.title = match[1].trim();
                break;
            }
        }
        // 提取价格 - 增强版
        const pricePatterns = [
            /\$\s*(\d+(?:\.\d{2})?)/,
            /Price\s*[:：]\s*\$?\s*(\d+(?:\.\d{2})?)/i,
            /(\d+(?:\.\d{2})?)\s*(?:USD|dollars?)/i,
            /(?:Sale|Current)\s*Price\s*[:：]?\s*\$?\s*(\d+(?:\.\d{2})?)/i,
        ];
        for (const pattern of pricePatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.price = match[1];
                break;
            }
        }
        // 提取原价
        const originalPricePatterns = [
            /(?:Original|List|Was)\s*(?:Price)?\s*[:：]?\s*\$?\s*(\d+(?:\.\d{2})?)/i,
            /~~\$?\s*(\d+(?:\.\d{2})?)~~/,
        ];
        for (const pattern of originalPricePatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.originalPrice = match[1];
                break;
            }
        }
        // 提取卖家/品牌 - 增强版
        const sellerPatterns = [
            /(?:Sold\s*by|Seller|Brand|Store)\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Visit\s*the\s*)(.+?)\s*Store/i,
            /Brand\s*[:：]\s*(.+?)(?:\n|$)/i,
        ];
        for (const pattern of sellerPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.seller = match[1].trim();
                break;
            }
        }
        // 提取品牌（单独字段）
        const brandPatterns = [
            /Brand\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:by|from)\s+([A-Z][A-Za-z0-9]+)(?:\s|$)/i,
        ];
        for (const pattern of brandPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.brand = match[1].trim();
                break;
            }
        }
        // 提取 ASIN (Amazon)
        if (url.includes('amazon')) {
            const asinPatterns = [
                /ASIN\s*[:：]\s*([A-Z0-9]{10})/i,
                /\/dp\/([A-Z0-9]{10})/i,
                /\/product\/([A-Z0-9]{10})/i,
            ];
            for (const pattern of asinPatterns) {
                const match = (markdown + url).match(pattern);
                if (match) {
                    data.asin = match[1];
                    break;
                }
            }
        }
        // 提取评分
        const ratingPatterns = [
            /(\d+(?:\.\d)?)\s*out\s*of\s*5\s*stars?/i,
            /Rating\s*[:：]\s*(\d+(?:\.\d)?)/i,
            /(\d+(?:\.\d)?)\s*\/\s*5/i,
        ];
        for (const pattern of ratingPatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.rating = match[1];
                break;
            }
        }
        // 提取评论数
        const reviewPatterns = [
            /(\d+(?:,\d+)*)\s*(?:ratings?|reviews?|customer\s*reviews?)/i,
        ];
        for (const pattern of reviewPatterns) {
            const match = markdown.match(pattern);
            if (match) {
                data.reviewCount = match[1].replace(/,/g, '');
                break;
            }
        }
        // 提取产品特点/卖点 - 增强版
        const bulletPoints = [];
        const bulletPatterns = [
            /[-•]\s*(.+?)(?:\n|$)/g,
            /\*\s+(.+?)(?:\n|$)/g,
        ];
        for (const pattern of bulletPatterns) {
            let match;
            while ((match = pattern.exec(markdown)) !== null) {
                const point = match[1].trim();
                if (point.length > 10 && point.length < 200 && !bulletPoints.includes(point)) {
                    bulletPoints.push(point);
                }
                if (bulletPoints.length >= 10)
                    break;
            }
            if (bulletPoints.length >= 10)
                break;
        }
        if (bulletPoints.length > 0) {
            data.bulletPoints = bulletPoints;
        }
        // 提取产品描述
        const descPatterns = [
            /(?:Product\s*)?Description\s*[:：]?\s*\n+(.+?)(?=\n\n\n|\n##|$)/is,
            /About\s*(?:this\s*)?(?:item|product)\s*[:：]?\s*\n+(.+?)(?=\n\n\n|\n##|$)/is,
        ];
        for (const pattern of descPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.description = match[1].trim().substring(0, 2000);
                break;
            }
        }
        // 提取产品规格
        const specs = {};
        const specPatterns = [
            /(?:Product\s*)?(?:Dimensions?|Size)\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Weight|重量)\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Material|材质)\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Color|颜色)\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Model|型号)\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Manufacturer|制造商)\s*[:：]\s*(.+?)(?:\n|$)/i,
        ];
        const specNames = ['dimensions', 'weight', 'material', 'color', 'model', 'manufacturer'];
        specPatterns.forEach((pattern, index) => {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                specs[specNames[index]] = match[1].trim();
            }
        });
        if (Object.keys(specs).length > 0) {
            data.specifications = specs;
        }
        // 提取库存状态
        const stockPatterns = [
            /(?:In\s*Stock|Available|有货)/i,
            /(?:Out\s*of\s*Stock|Unavailable|缺货)/i,
            /(?:Only\s*)?(\d+)\s*(?:left|remaining)/i,
        ];
        for (const pattern of stockPatterns) {
            const match = markdown.match(pattern);
            if (match) {
                if (match[1]) {
                    data.stockStatus = `${match[1]} left`;
                }
                else if (match[0].toLowerCase().includes('out') || match[0].includes('缺货')) {
                    data.stockStatus = 'Out of Stock';
                }
                else {
                    data.stockStatus = 'In Stock';
                }
                break;
            }
        }
        // 提取所有产品图片 - 增强版
        const images = this.extractImagesFromMarkdown(markdown, url);
        if (images.length > 0) {
            data.images = images;
            data.mainImage = images[0];
        }
        // 提取产品类目
        const categoryPatterns = [
            /(?:Category|类目)\s*[:：]\s*(.+?)(?:\n|$)/i,
            /(?:Department|部门)\s*[:：]\s*(.+?)(?:\n|$)/i,
        ];
        for (const pattern of categoryPatterns) {
            const match = markdown.match(pattern);
            if (match && match[1].trim()) {
                data.category = match[1].trim();
                break;
            }
        }
        return data;
    }
    /**
     * 错误处理
     */
    handleError(error) {
        if (axios_1.default.isAxiosError(error)) {
            const axiosError = error;
            if (axiosError.code === 'ECONNABORTED') {
                return {
                    success: false,
                    error: 'Request timeout',
                    statusCode: 408,
                };
            }
            if (axiosError.response) {
                const status = axiosError.response.status;
                const data = axiosError.response.data;
                return {
                    success: false,
                    error: `HTTP ${status}: ${data?.error || data?.message || 'Unknown error'}`,
                    statusCode: status,
                };
            }
            return {
                success: false,
                error: axiosError.message || 'Network error',
            };
        }
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
        };
    }
    /**
     * Check if error is a 402 (payment required / credits exhausted) error
     */
    is402Error(error) {
        if (axios_1.default.isAxiosError(error)) {
            return error.response?.status === 402;
        }
        return false;
    }
    /**
     * Execute request with automatic key rotation on 402 errors
     */
    async executeWithRetry(requestFn, maxRetries = this.apiKeys.length) {
        let lastError;
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                return await requestFn();
            }
            catch (error) {
                lastError = error;
                // If 402 error, try rotating to next key
                if (this.is402Error(error)) {
                    console.log(`[FirecrawlAdapter] API key ${this.currentKeyIndex + 1} exhausted (402), attempting rotation...`);
                    if (this.rotateApiKey()) {
                        continue; // Retry with new key
                    }
                }
                // For other errors or if rotation failed, throw immediately
                throw error;
            }
        }
        throw lastError;
    }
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
    async crawlDataSourceSearch(baseUrl, searchPath, keywords, options = {}) {
        const { maxResults = 20, timeout = 25000, waitFor = 4000, extractPatentData = true, } = options;
        try {
            // 构建搜索 URL
            const encodedKeywords = encodeURIComponent(keywords);
            const searchUrl = `${baseUrl}${searchPath.replace('{query}', encodedKeywords)}`;
            console.log(`[FirecrawlAdapter] 直接爬取数据源搜索页: ${searchUrl}`);
            // 爬取搜索结果页面
            const searchResult = await this.scrape(searchUrl, {
                timeout,
                waitFor,
                extractImages: true,
                includeLinks: true,
            });
            if (!searchResult.success) {
                console.log(`[FirecrawlAdapter] 搜索页面爬取失败: ${searchResult.error}`);
                return {
                    success: false,
                    results: [],
                    error: searchResult.error || '搜索页面爬取失败',
                };
            }
            if (!searchResult.markdown) {
                console.log(`[FirecrawlAdapter] 搜索页面无 markdown 内容`);
                return {
                    success: false,
                    results: [],
                    error: '搜索页面无内容',
                };
            }
            console.log(`[FirecrawlAdapter] 搜索页面爬取成功, markdown 长度: ${searchResult.markdown.length}, links 数量: ${searchResult.links?.length || 0}`);
            // 从搜索结果中提取子链接
            let subLinks = this.extractRelevantLinks(searchResult.links || [], baseUrl);
            // 如果从 links 中没有提取到链接，尝试从 markdown 中提取
            if (subLinks.length === 0 && searchResult.markdown) {
                console.log(`[FirecrawlAdapter] 从 links 未提取到链接，尝试从 markdown 提取`);
                subLinks = this.extractLinksFromMarkdown(searchResult.markdown, baseUrl);
            }
            console.log(`[FirecrawlAdapter] 从搜索结果提取到 ${subLinks.length} 个子链接`);
            // 打印前几个子链接用于调试
            if (subLinks.length > 0) {
                console.log(`[FirecrawlAdapter] 前 3 个子链接:`);
                subLinks.slice(0, 3).forEach((link, i) => {
                    console.log(`  ${i + 1}. ${link}`);
                });
            }
            // 并发爬取子页面
            const results = [];
            const linksToScrape = subLinks.slice(0, maxResults);
            const batchSize = 5; // 每批并发数
            for (let i = 0; i < linksToScrape.length; i += batchSize) {
                const batch = linksToScrape.slice(i, i + batchSize);
                const scrapePromises = batch.map(async (link) => {
                    try {
                        const detailResult = await this.scrape(link, {
                            timeout: 15000,
                            waitFor: 2000,
                            extractImages: true,
                            includeLinks: false,
                        });
                        if (detailResult.success && detailResult.markdown) {
                            // 提取专利数据
                            const extractedData = extractPatentData
                                ? this.extractPatentDataFromMarkdown(detailResult.markdown, link)
                                : {};
                            // 提取专利图片
                            const images = this.extractPatentImagesFromMarkdown(detailResult.markdown, link);
                            return {
                                url: link,
                                title: detailResult.title || '',
                                description: detailResult.description || '',
                                patentNo: extractedData.patentNo,
                                country: extractedData.country,
                                images,
                                markdown: detailResult.markdown,
                                extractedData,
                            };
                        }
                        return null;
                    }
                    catch {
                        return null;
                    }
                });
                const batchResults = await Promise.all(scrapePromises);
                for (const result of batchResults) {
                    if (result) {
                        results.push(result);
                    }
                }
            }
            console.log(`[FirecrawlAdapter] 成功爬取 ${results.length} 个子页面`);
            return {
                success: true,
                results,
            };
        }
        catch (error) {
            console.error('[FirecrawlAdapter] 数据源爬取错误:', error);
            return {
                success: false,
                results: [],
                error: error instanceof Error ? error.message : '未知错误',
            };
        }
    }
    /**
     * 从链接列表中提取相关的子链接
     * 过滤掉导航链接、外部链接等无关链接
     *
     * 改进版：使用专利链接专用过滤，更精确地匹配专利页面 URL
     */
    extractRelevantLinks(links, baseUrl) {
        const baseHostname = new URL(baseUrl).hostname.toLowerCase().replace('www.', '');
        const relevantLinks = [];
        console.log(`[FirecrawlAdapter] 原始链接数量: ${links.length}, 基础域名: ${baseHostname}`);
        for (const link of links) {
            try {
                const linkUrl = new URL(link);
                const linkHostname = linkUrl.hostname.toLowerCase().replace('www.', '');
                const path = linkUrl.pathname;
                const fullUrl = linkUrl.href;
                // 只保留同域名的链接（放宽匹配）
                if (!linkHostname.includes(baseHostname) && !baseHostname.includes(linkHostname)) {
                    continue;
                }
                // 过滤掉通用导航链接
                const lowerPath = path.toLowerCase();
                if (lowerPath === '/' ||
                    lowerPath === '/search' ||
                    lowerPath.includes('/login') ||
                    lowerPath.includes('/register') ||
                    lowerPath.includes('/help') ||
                    lowerPath.includes('/about') ||
                    lowerPath.includes('/contact') ||
                    lowerPath.includes('/privacy') ||
                    lowerPath.includes('/terms') ||
                    lowerPath.includes('/faq') ||
                    lowerPath.includes('/blog') ||
                    lowerPath.includes('/sitemap')) {
                    continue;
                }
                let isPatentLink = false;
                // Google Patents: /patent/USD123456 或 /patent/US1234567A1
                if (baseHostname.includes('patents.google.com') || linkHostname.includes('patents.google.com')) {
                    // 匹配 /patent/ 后跟专利号格式（更宽松）
                    isPatentLink = /\/patent\/[A-Z]{0,3}\d+/i.test(path);
                }
                // FreePatentsOnline: /1234567.html 或 /y2014/0123456.html 或 /result.html
                else if (baseHostname.includes('freepatentsonline.com') || linkHostname.includes('freepatentsonline.com')) {
                    // 匹配数字.html 或 /y年份/数字.html
                    isPatentLink = /\/\d+\.html$/.test(lowerPath) ||
                        /\/y\d{4}\/\d+\.html$/.test(lowerPath) ||
                        /\/\d+$/.test(lowerPath);
                }
                // Justia Patents: /patent/1234567
                else if (baseHostname.includes('patents.justia.com') || linkHostname.includes('patents.justia.com')) {
                    // 匹配 /patent/ 后跟数字
                    isPatentLink = /\/patent\/\d+/.test(lowerPath) || /\/\d{7,}/.test(lowerPath);
                }
                // Lens.org: /lens/patent/xxx 格式多样
                else if (baseHostname.includes('lens.org') || linkHostname.includes('lens.org')) {
                    // 匹配 /lens/patent/ 或 /patent/ 后跟任意专利标识符
                    isPatentLink = /\/lens\/patent\/[A-Z0-9_-]+/i.test(path) ||
                        /\/patent\/[A-Z0-9_-]+/i.test(path);
                }
                // Espacenet: /patent/search/family/xxx/publication/xxx
                else if (baseHostname.includes('espacenet.com') || linkHostname.includes('espacenet.com')) {
                    isPatentLink = /\/patent\//.test(lowerPath) ||
                        /\/publicationDetails\//.test(lowerPath) ||
                        /\/biblio/.test(lowerPath);
                }
                // WIPO: /patentscope/search/en/detail.jsf?docId=xxx
                else if (baseHostname.includes('wipo.int') || linkHostname.includes('wipo.int')) {
                    isPatentLink = /\/detail\.jsf/.test(lowerPath) ||
                        linkUrl.search.includes('docId=') ||
                        /\/patentscope\//.test(lowerPath);
                }
                // USPTO
                else if (baseHostname.includes('uspto.gov') || linkHostname.includes('uspto.gov')) {
                    isPatentLink = /\/patent\//.test(lowerPath) ||
                        /docid=\d+/.test(fullUrl.toLowerCase()) ||
                        /\/\d{7,}/.test(lowerPath);
                }
                // 其他专利网站 - 通用规则：包含专利号格式
                else {
                    // 通用专利号格式：US1234567, USD123456, EP1234567, WO2020123456 等
                    // 或者路径中包含 /patent/ 或长数字
                    isPatentLink = /[A-Z]{2,3}\d{5,}/i.test(path) ||
                        /\/patent\//.test(lowerPath) ||
                        /\/\d{7,}/.test(lowerPath);
                }
                if (isPatentLink && !relevantLinks.includes(link)) {
                    relevantLinks.push(link);
                }
            }
            catch {
                // 无效 URL，跳过
            }
        }
        console.log(`[FirecrawlAdapter] 过滤后链接数量: ${relevantLinks.length}`);
        // 如果过滤后没有链接，打印一些原始链接用于调试
        if (relevantLinks.length === 0 && links.length > 0) {
            console.log(`[FirecrawlAdapter] 调试 - 前 5 个原始链接:`);
            links.slice(0, 5).forEach((link, i) => {
                console.log(`  ${i + 1}. ${link}`);
            });
        }
        return relevantLinks;
    }
    /**
     * 从 markdown 内容中提取链接
     * 作为 links 数组为空时的备选方案
     *
     * 改进版：更宽松的链接提取，确保能提取到专利页面链接
     */
    extractLinksFromMarkdown(markdown, baseUrl) {
        const links = [];
        const baseHostname = new URL(baseUrl).hostname.toLowerCase().replace('www.', '');
        console.log(`[FirecrawlAdapter] extractLinksFromMarkdown 开始, 基础域名: ${baseHostname}`);
        // 匹配 markdown 链接格式: [text](url)
        const markdownLinkRegex = /\[([^\]]*)\]\(([^)]+)\)/g;
        let match;
        while ((match = markdownLinkRegex.exec(markdown)) !== null) {
            const url = match[2];
            try {
                const fullUrl = url.startsWith('http') ? url : new URL(url, baseUrl).href;
                const linkHostname = new URL(fullUrl).hostname.toLowerCase().replace('www.', '');
                // 只保留同域名的链接
                if (linkHostname.includes(baseHostname) || baseHostname.includes(linkHostname)) {
                    if (!links.includes(fullUrl)) {
                        links.push(fullUrl);
                    }
                }
            }
            catch {
                // 无效 URL，跳过
            }
        }
        // 匹配纯 URL - 更宽松的正则
        const urlRegex = /https?:\/\/[^\s<>"'\)\]]+/g;
        while ((match = urlRegex.exec(markdown)) !== null) {
            let url = match[0];
            // 移除尾部标点和括号
            url = url.replace(/[,.\])'"]+$/, '');
            try {
                const linkHostname = new URL(url).hostname.toLowerCase().replace('www.', '');
                // 只保留同域名的链接
                if (linkHostname.includes(baseHostname) || baseHostname.includes(linkHostname)) {
                    if (!links.includes(url)) {
                        links.push(url);
                    }
                }
            }
            catch {
                // 无效 URL，跳过
            }
        }
        console.log(`[FirecrawlAdapter] extractLinksFromMarkdown 提取到 ${links.length} 个同域名链接`);
        // 过滤链接 - 使用专利专用过滤
        const filteredLinks = this.filterPatentLinks(links, baseUrl);
        // 如果专利过滤后没有结果，返回原始链接（去除导航链接）
        if (filteredLinks.length === 0 && links.length > 0) {
            console.log(`[FirecrawlAdapter] 专利过滤后无结果，返回基础过滤后的链接`);
            return links.filter(link => {
                try {
                    const path = new URL(link).pathname.toLowerCase();
                    // 排除明显的导航链接
                    return path !== '/' &&
                        !path.includes('/login') &&
                        !path.includes('/register') &&
                        !path.includes('/help') &&
                        !path.includes('/about') &&
                        !path.includes('/contact') &&
                        !path.includes('/privacy') &&
                        !path.includes('/terms') &&
                        !path.includes('/faq') &&
                        !path.includes('/sitemap');
                }
                catch {
                    return false;
                }
            }).slice(0, 30); // 限制数量
        }
        return filteredLinks;
    }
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
    filterPatentLinks(links, baseUrl) {
        const baseHostname = new URL(baseUrl).hostname.toLowerCase().replace('www.', '');
        const relevantLinks = [];
        console.log(`[FirecrawlAdapter] filterPatentLinks 输入链接数: ${links.length}`);
        for (const link of links) {
            try {
                const linkUrl = new URL(link);
                const linkHostname = linkUrl.hostname.toLowerCase().replace('www.', '');
                const path = linkUrl.pathname;
                const lowerPath = path.toLowerCase();
                const fullUrl = linkUrl.href;
                // 过滤掉通用导航链接
                if (lowerPath === '/' ||
                    lowerPath === '/search' ||
                    lowerPath.includes('/login') ||
                    lowerPath.includes('/register') ||
                    lowerPath.includes('/help') ||
                    lowerPath.includes('/about') ||
                    lowerPath.includes('/contact') ||
                    lowerPath.includes('/privacy') ||
                    lowerPath.includes('/terms') ||
                    lowerPath.includes('/faq') ||
                    lowerPath.includes('/blog') ||
                    lowerPath.includes('/sitemap') ||
                    lowerPath.includes('/cookie')) {
                    continue;
                }
                let isPatentLink = false;
                // Google Patents: /patent/USD123456 或 /patent/US1234567A1
                if (linkHostname.includes('patents.google.com')) {
                    // 匹配 /patent/ 后跟专利号格式（更宽松）
                    isPatentLink = /\/patent\/[A-Z]{0,3}\d+/i.test(path);
                }
                // FreePatentsOnline: /1234567.html 或 /y2014/0123456.html
                else if (linkHostname.includes('freepatentsonline.com')) {
                    // 匹配数字.html 或 /y年份/数字.html 或纯数字路径
                    isPatentLink = /\/\d+\.html$/.test(lowerPath) ||
                        /\/y\d{4}\/\d+\.html$/.test(lowerPath) ||
                        /\/\d{6,}$/.test(lowerPath) ||
                        /\/\d{6,}\//.test(lowerPath);
                }
                // Justia Patents: /patent/1234567
                else if (linkHostname.includes('patents.justia.com')) {
                    // 匹配 /patent/ 后跟数字
                    isPatentLink = /\/patent\/\d+/.test(lowerPath) || /\/\d{7,}/.test(lowerPath);
                }
                // Lens.org: /lens/patent/xxx 格式多样
                else if (linkHostname.includes('lens.org')) {
                    // 匹配 /lens/patent/ 或 /patent/ 后跟任意专利标识符
                    isPatentLink = /\/lens\/patent\/[A-Z0-9_-]+/i.test(path) ||
                        /\/patent\/[A-Z0-9_-]+/i.test(path) ||
                        /\/lens\/[A-Z0-9_-]{10,}/i.test(path);
                }
                // Espacenet: /patent/search/family/xxx/publication/xxx
                else if (linkHostname.includes('espacenet.com')) {
                    isPatentLink = /\/patent\//.test(lowerPath) ||
                        /\/publicationDetails\//.test(lowerPath) ||
                        /\/biblio/.test(lowerPath) ||
                        /\/originalDocument/.test(lowerPath);
                }
                // WIPO: /patentscope/search/en/detail.jsf?docId=xxx
                else if (linkHostname.includes('wipo.int')) {
                    isPatentLink = /\/detail\.jsf/.test(lowerPath) ||
                        fullUrl.toLowerCase().includes('docid=') ||
                        /\/patentscope\//.test(lowerPath);
                }
                // USPTO
                else if (linkHostname.includes('uspto.gov')) {
                    isPatentLink = /\/patent\//.test(lowerPath) ||
                        fullUrl.toLowerCase().includes('docid=') ||
                        /\/\d{7,}/.test(lowerPath);
                }
                // 其他专利网站 - 通用规则
                else {
                    // 通用专利号格式：US1234567, USD123456, EP1234567, WO2020123456 等
                    // 或者路径中包含 /patent/ 或长数字
                    isPatentLink = /[A-Z]{2,3}\d{5,}/i.test(path) ||
                        /\/patent\//.test(lowerPath) ||
                        /\/\d{7,}/.test(lowerPath);
                }
                if (isPatentLink && !relevantLinks.includes(link)) {
                    relevantLinks.push(link);
                }
            }
            catch {
                // 无效 URL，跳过
            }
        }
        console.log(`[FirecrawlAdapter] filterPatentLinks 输出链接数: ${relevantLinks.length}`);
        // 如果过滤后没有链接，打印调试信息
        if (relevantLinks.length === 0 && links.length > 0) {
            console.log(`[FirecrawlAdapter] filterPatentLinks 调试 - 前 3 个输入链接:`);
            links.slice(0, 3).forEach((link, i) => {
                console.log(`  ${i + 1}. ${link}`);
            });
        }
        return relevantLinks;
    }
    /**
     * 专门用于提取专利图片的增强方法
     * 优先提取专利附图，过滤无关图片
     */
    extractPatentMainImage(markdown, url) {
        // 1. 首先尝试从 Google Patents 图片 CDN 提取
        const googlePatentImageRegex = /https?:\/\/patentimages\.storage\.googleapis\.com\/[^\s"'<>\)]+\.(?:png|jpg|gif)/gi;
        let match = googlePatentImageRegex.exec(markdown);
        if (match) {
            return match[0].replace(/[,\.\)\]]+$/, '');
        }
        // 2. 尝试从 USPTO 图片提取
        const usptoImageRegex = /https?:\/\/pdfpiw\.uspto\.gov\/[^\s"'<>\)]+/gi;
        match = usptoImageRegex.exec(markdown);
        if (match) {
            return match[0].replace(/[,\.\)\]]+$/, '');
        }
        // 3. 尝试从 Justia Patents 图片提取
        const justiaImageRegex = /https?:\/\/patents\.justia\.com\/[^\s"'<>\)]*images[^\s"'<>\)]+\.png/gi;
        match = justiaImageRegex.exec(markdown);
        if (match) {
            return match[0].replace(/[,\.\)\]]+$/, '');
        }
        // 4. 从 markdown 图片语法中提取带有专利相关 alt 文本的图片
        const imageRegex = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
        let imgMatch;
        while ((imgMatch = imageRegex.exec(markdown)) !== null) {
            const alt = imgMatch[1].toLowerCase();
            const imgUrl = imgMatch[2];
            // 优先选择带有专利相关 alt 文本的图片
            if (alt.includes('figure') ||
                alt.includes('drawing') ||
                alt.includes('fig') ||
                alt.includes('patent') ||
                alt.includes('view') ||
                alt.includes('perspective')) {
                if (!imgUrl.startsWith('data:') && !this.isInvalidImageUrl(imgUrl)) {
                    return imgUrl.startsWith('//') ? 'https:' + imgUrl : imgUrl;
                }
            }
        }
        // 5. 尝试从 URL 推断图片
        const patentNo = this.extractPatentNumber(url);
        if (patentNo) {
            const hostname = new URL(url).hostname.toLowerCase();
            for (const [domain, builder] of Object.entries(PATENT_IMAGE_BUILDERS)) {
                if (hostname.includes(domain)) {
                    const images = builder(patentNo);
                    if (images.length > 0) {
                        return images[0];
                    }
                }
            }
        }
        return null;
    }
    /**
     * 使用 JSON Schema 模式爬取页面
     * 这是 Firecrawl 推荐的 Amazon 爬取方式
     * 返回结构化的产品数据
     */
    async scrapeWithJsonSchema(url, schema, options = {}) {
        const { timeout = 30000, waitFor = 5000 } = options;
        try {
            // 构建 JSON Schema
            const jsonSchema = {
                type: 'object',
                properties: {},
                required: [],
            };
            for (const [key, type] of Object.entries(schema)) {
                if (type === 'array') {
                    jsonSchema.properties[key] = {
                        type: 'array',
                        items: { type: 'string' },
                    };
                }
                else {
                    jsonSchema.properties[key] = { type };
                }
            }
            const requestBody = {
                url,
                formats: ['json'],
                jsonOptions: {
                    schema: jsonSchema,
                },
                waitFor,
                timeout,
            };
            const response = await this.executeWithRetry(() => this.client.post('/v1/scrape', requestBody, { timeout }));
            const data = response.data;
            if (!data.success) {
                return {
                    success: false,
                    error: data.error || 'JSON scrape failed',
                };
            }
            const scrapeData = data.data || data;
            let jsonData = scrapeData.json;
            // 如果 json 是字符串，解析它
            if (typeof jsonData === 'string') {
                try {
                    jsonData = JSON.parse(jsonData);
                }
                catch {
                    return {
                        success: false,
                        error: 'Failed to parse JSON response',
                    };
                }
            }
            return {
                success: true,
                data: jsonData,
            };
        }
        catch (error) {
            return this.handleError(error);
        }
    }
    /**
     * 专门用于 Amazon 产品的爬取方法
     * 结合多种策略获取产品信息和主图
     */
    async scrapeAmazonProduct(url) {
        // 从 URL 提取 ASIN
        const asinMatch = url.match(/\/dp\/([A-Z0-9]{10})/i) || url.match(/\/gp\/product\/([A-Z0-9]{10})/i);
        const asin = asinMatch ? asinMatch[1] : null;
        console.log(`[FirecrawlAdapter] 开始爬取 Amazon 产品: ${url}, ASIN: ${asin || '未知'}`);
        // 策略 1: 尝试直接爬取获取 HTML
        const scrapeResult = await this.scrape(url, {
            waitFor: 5000,
            timeout: 30000,
            extractImages: true,
            includeRawHtml: true,
        });
        let result = { success: false };
        // 从 HTML 提取主图信息
        if (scrapeResult.success) {
            const html = scrapeResult.rawHtml || scrapeResult.html || '';
            if (html.length > 1000) {
                const amazonInfo = this.extractAmazonMainImageInfo(html);
                if (amazonInfo.imageUrl) {
                    result.mainImageUrl = amazonInfo.imageUrl;
                    result.altText = amazonInfo.altText;
                    result.success = true;
                    console.log(`[FirecrawlAdapter] 从 HTML 提取到主图: ${result.mainImageUrl}`);
                }
            }
            // 使用爬取结果的标题
            if (scrapeResult.title && !scrapeResult.title.toLowerCase().includes('amazon')) {
                result.title = scrapeResult.title;
            }
        }
        // 策略 2: 如果没有获取到主图，使用搜索
        if (!result.mainImageUrl && asin) {
            console.log(`[FirecrawlAdapter] 尝试通过搜索获取产品图片...`);
            const searchResult = await this.search(`amazon ${asin}`, {
                limit: 5,
                timeout: 15000,
                scrapeContent: true,
            });
            if (searchResult.success) {
                // 从搜索结果中提取图片
                for (const item of searchResult.results) {
                    // 从 markdown 中提取 Amazon 图片
                    if (item.markdown) {
                        const imgMatch = item.markdown.match(/https?:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9._+-]+\._AC_SL\d+_\.jpg/i);
                        if (imgMatch) {
                            result.mainImageUrl = imgMatch[0];
                            console.log(`[FirecrawlAdapter] 从搜索结果提取到图片: ${result.mainImageUrl}`);
                            break;
                        }
                    }
                    // 使用搜索结果的图片
                    if (item.imageUrl && item.imageUrl.includes('amazon')) {
                        result.mainImageUrl = item.imageUrl;
                        console.log(`[FirecrawlAdapter] 使用搜索结果图片: ${result.mainImageUrl}`);
                        break;
                    }
                }
                // 从搜索结果提取标题
                if (!result.title) {
                    const amazonResult = searchResult.results.find(r => r.url.includes('amazon.'));
                    if (amazonResult && amazonResult.title) {
                        let title = amazonResult.title.replace(/\s*[-|:]\s*Amazon\.\w+.*$/i, '').trim();
                        if (title.length > 10 && !title.toLowerCase().includes('amazon')) {
                            result.title = title;
                            result.altText = title;
                            console.log(`[FirecrawlAdapter] 从搜索结果获取标题: ${title}`);
                        }
                    }
                }
            }
        }
        // 策略 3: 尝试使用 JSON 模式
        if (!result.title || !result.mainImageUrl) {
            console.log(`[FirecrawlAdapter] 尝试使用 JSON 模式提取产品信息...`);
            const jsonResult = await this.scrapeWithJsonSchema(url, {
                title: 'string',
                price: 'string',
                brand: 'string',
                description: 'string',
                mainImage: 'string',
            });
            if (jsonResult.success && jsonResult.data) {
                if (!result.title && jsonResult.data.title) {
                    result.title = jsonResult.data.title;
                }
                if (!result.mainImageUrl && jsonResult.data.mainImage) {
                    result.mainImageUrl = jsonResult.data.mainImage;
                }
                if (jsonResult.data.brand) {
                    result.brand = jsonResult.data.brand;
                }
                if (jsonResult.data.price) {
                    result.price = jsonResult.data.price;
                }
                if (jsonResult.data.description) {
                    result.description = jsonResult.data.description;
                }
                result.success = true;
            }
        }
        result.success = !!(result.mainImageUrl || result.title);
        return result;
    }
}
exports.FirecrawlAdapter = FirecrawlAdapter;
exports.firecrawlAdapter = new FirecrawlAdapter();
//# sourceMappingURL=firecrawlAdapter.js.map