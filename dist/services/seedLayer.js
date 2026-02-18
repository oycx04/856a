"use strict";
/**
 * Seed Layer Service
 * 使用 Firecrawl 爬取真实电商网站数据
 * 支持多平台、多策略的数据提取
 *
 * Requirements: 3.1, 3.2, 4.1, 5.1
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedLayer = exports.SeedLayer = void 0;
const firecrawlAdapter_1 = require("../adapters/firecrawlAdapter");
const geminiTextAdapter_1 = require("../adapters/geminiTextAdapter");
const geminiVisionAdapter_1 = require("../adapters/geminiVisionAdapter");
const urlValidator_1 = require("../validators/urlValidator");
const imageCropper_1 = require("./imageCropper");
// 电商平台爬取配置 - 针对不同平台的特殊处理
const PLATFORM_CONFIGS = {
    amazon: {
        waitFor: 5000,
        selectors: {
            title: '#productTitle',
            price: '.a-price-whole',
            images: '#imgTagWrapperId img, #landingImage',
            description: '#productDescription, #feature-bullets',
        },
        fallbackSearch: (url) => {
            const asinMatch = url.match(/\/dp\/([A-Z0-9]{10})/i) || url.match(/\/gp\/product\/([A-Z0-9]{10})/i);
            const asin = asinMatch ? asinMatch[1] : '';
            // 使用 ASIN 直接搜索产品信息
            return asin ? `amazon ASIN ${asin}` : 'amazon product';
        },
    },
    ebay: {
        waitFor: 3000,
        selectors: {
            title: '.x-item-title__mainTitle',
            price: '.x-price-primary',
            images: '.ux-image-carousel-item img',
            description: '#desc_div',
        },
        fallbackSearch: (url) => {
            const itemMatch = url.match(/\/itm\/(\d+)/);
            const itemId = itemMatch ? itemMatch[1] : '';
            return `ebay ${itemId} listing`;
        },
    },
    walmart: {
        waitFor: 4000,
        selectors: {
            title: '[data-testid="product-title"]',
            price: '[data-testid="price-wrap"]',
            images: '[data-testid="hero-image-container"] img',
            description: '[data-testid="product-description"]',
        },
        fallbackSearch: (url) => {
            const idMatch = url.match(/\/ip\/[^\/]+\/(\d+)/);
            const productId = idMatch ? idMatch[1] : '';
            return `walmart ${productId} product`;
        },
    },
    aliexpress: {
        waitFor: 5000,
        selectors: {
            title: '.product-title-text',
            price: '.product-price-value',
            images: '.images-view-item img',
            description: '.product-description',
        },
        fallbackSearch: (url) => {
            const idMatch = url.match(/\/item\/(\d+)/);
            const itemId = idMatch ? idMatch[1] : '';
            return `aliexpress ${itemId}`;
        },
    },
    temu: {
        waitFor: 4000,
        selectors: {
            title: '.goods-title',
            price: '.goods-price',
            images: '.goods-gallery img',
            description: '.goods-desc',
        },
        fallbackSearch: (url) => {
            const idMatch = url.match(/goods\.html\?.*goods_id=(\d+)/);
            const goodsId = idMatch ? idMatch[1] : '';
            return `temu ${goodsId} product`;
        },
    },
    shopify: {
        waitFor: 3000,
        selectors: {
            title: '.product-single__title, .product__title',
            price: '.product__price, .price',
            images: '.product__media img, .product-single__photo img',
            description: '.product-single__description, .product__description',
        },
        fallbackSearch: (url) => {
            const pathMatch = url.match(/\/products\/([^\/\?]+)/);
            const productSlug = pathMatch ? pathMatch[1] : '';
            return `${new URL(url).hostname} ${productSlug}`;
        },
    },
    etsy: {
        waitFor: 3000,
        selectors: {
            title: '[data-listing-title]',
            price: '.wt-text-title-03',
            images: '.listing-page-image-carousel img',
            description: '[data-id="description-text"]',
        },
        fallbackSearch: (url) => {
            const idMatch = url.match(/\/listing\/(\d+)/);
            const listingId = idMatch ? idMatch[1] : '';
            return `etsy listing ${listingId}`;
        },
    },
    default: {
        waitFor: 3000,
        selectors: {},
        fallbackSearch: (url) => {
            try {
                const hostname = new URL(url).hostname;
                return `${hostname} product`;
            }
            catch {
                return 'product listing';
            }
        },
    },
};
class SeedLayer {
    /**
     * 处理 URL 输入 - 使用真实爬取
     */
    async processUrl(url, options = {}) {
        const { extractImages = true, maxImages = 5, timeout = 30000, cropRegion } = options;
        const errors = [];
        // 验证 URL
        const validation = (0, urlValidator_1.validateUrl)(url);
        if (!validation.isValid) {
            return {
                textFeatures: null,
                visualFeatures: null,
                productInfo: null,
                status: 'failed',
                errors: [validation.error || 'Invalid URL'],
            };
        }
        // 识别平台
        const platform = (0, urlValidator_1.identifyPlatform)(url);
        const platformConfig = PLATFORM_CONFIGS[platform] || PLATFORM_CONFIGS.default;
        console.log(`[SeedLayer] 平台: ${platform}, URL: ${url}`);
        // 尝试直接爬取
        let scrapeResult = await this.tryScrape(url, platformConfig, timeout);
        // 如果直接爬取失败，使用搜索回退策略
        if (!scrapeResult.success || !scrapeResult.html) {
            console.log(`[SeedLayer] 直接爬取失败，尝试搜索回退策略`);
            scrapeResult = await this.fallbackSearch(url, platformConfig);
        }
        // 如果仍然失败，尝试使用 Firecrawl 搜索获取产品信息
        if (!scrapeResult.success) {
            console.log(`[SeedLayer] 搜索回退也失败，尝试通用搜索`);
            const searchResult = await this.genericSearch(url);
            if (searchResult) {
                scrapeResult = searchResult;
            }
        }
        if (!scrapeResult.success) {
            return {
                textFeatures: null,
                visualFeatures: null,
                productInfo: null,
                status: 'failed',
                errors: [scrapeResult.error || 'Failed to fetch product data'],
            };
        }
        // 对于 Amazon，优先从 HTML 中提取主图信息（包括 alt 文本中的商品描述）
        let amazonImageInfo = {};
        let amazonBlocked = false; // 标记是否被 Amazon 阻止
        if (platform === 'amazon') {
            // 优先使用 rawHtml（包含完整的原始 HTML），其次使用 html
            const htmlContent = scrapeResult.rawHtml || scrapeResult.html || '';
            console.log(`[SeedLayer] HTML 内容长度: rawHtml=${scrapeResult.rawHtml?.length || 0}, html=${scrapeResult.html?.length || 0}`);
            // 检测是否被 Amazon CAPTCHA 阻止
            const isCaptchaPage = htmlContent.includes('api-services-support@amazon.com') ||
                htmlContent.includes('opfcaptcha') ||
                (htmlContent.length < 10000 && htmlContent.includes('captcha'));
            if (isCaptchaPage) {
                console.warn(`[SeedLayer] ⚠️ 被 Amazon 反爬虫机制阻止 (CAPTCHA)`);
                amazonBlocked = true;
                errors.push('Amazon CAPTCHA detected - page blocked by anti-bot protection');
            }
            if (htmlContent && htmlContent.length > 10000 && !isCaptchaPage) {
                console.log(`[SeedLayer] 尝试从 HTML 提取 Amazon 主图信息`);
                // 检查 HTML 中是否包含关键元素
                const hasLandingImage = htmlContent.includes('landingImage');
                const hasDataOldHires = htmlContent.includes('data-old-hires');
                const hasProductTitle = htmlContent.includes('productTitle');
                console.log(`[SeedLayer] HTML 检查: landingImage=${hasLandingImage}, data-old-hires=${hasDataOldHires}, productTitle=${hasProductTitle}`);
                amazonImageInfo = firecrawlAdapter_1.firecrawlAdapter.extractAmazonMainImageInfo(htmlContent);
                if (amazonImageInfo.imageUrl) {
                    console.log(`[SeedLayer] ✅ 从 HTML 提取到 Amazon 主图: ${amazonImageInfo.imageUrl}`);
                    scrapeResult.mainImageUrl = amazonImageInfo.imageUrl;
                }
                else {
                    console.log(`[SeedLayer] 未能从 HTML 提取到主图 URL`);
                }
                if (amazonImageInfo.altText) {
                    console.log(`[SeedLayer] ✅ 从 alt 属性提取到商品描述: ${amazonImageInfo.altText.substring(0, 100)}...`);
                }
                if (amazonImageInfo.productInfo) {
                    console.log(`[SeedLayer] ✅ 从 alt 属性提取到产品标签: ${amazonImageInfo.productInfo}`);
                }
            }
            else if (!isCaptchaPage) {
                console.log(`[SeedLayer] HTML 内容太短 (${htmlContent.length} 字符)，尝试搜索备用方案`);
            }
            // 如果没有获取到主图，尝试搜索备用方案
            if (!scrapeResult.mainImageUrl) {
                const asinMatch = url.match(/\/dp\/([A-Z0-9]{10})/i) || url.match(/\/gp\/product\/([A-Z0-9]{10})/i);
                if (asinMatch) {
                    const asin = asinMatch[1];
                    console.log(`[SeedLayer] 尝试通过搜索获取 ASIN ${asin} 的产品信息`);
                    try {
                        const searchResult = await firecrawlAdapter_1.firecrawlAdapter.search(`amazon ${asin}`, {
                            limit: 5,
                            timeout: 15000,
                            scrapeContent: true,
                        });
                        if (searchResult.success && searchResult.results.length > 0) {
                            // 从搜索结果中提取图片
                            for (const result of searchResult.results) {
                                // 从 markdown 中提取 Amazon 图片 URL
                                if (result.markdown) {
                                    // 优先匹配高清图片 URL
                                    const hiResMatch = result.markdown.match(/https?:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9._+-]+\._AC_SL\d+_\.(?:jpg|jpeg|png)/i);
                                    if (hiResMatch) {
                                        scrapeResult.mainImageUrl = hiResMatch[0];
                                        console.log(`[SeedLayer] 从搜索结果提取到高清图片: ${hiResMatch[0]}`);
                                        break;
                                    }
                                    // 备用：匹配任何 Amazon 图片
                                    const imgMatch = result.markdown.match(/https?:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9._+-]+\.(?:jpg|jpeg|png)/i);
                                    if (imgMatch) {
                                        scrapeResult.mainImageUrl = imgMatch[0];
                                        console.log(`[SeedLayer] 从搜索结果提取到图片: ${imgMatch[0]}`);
                                        break;
                                    }
                                }
                                // 使用搜索结果的图片
                                if (result.imageUrl && result.imageUrl.includes('amazon')) {
                                    scrapeResult.mainImageUrl = result.imageUrl;
                                    console.log(`[SeedLayer] 使用搜索结果图片: ${result.imageUrl}`);
                                    break;
                                }
                            }
                            // 从搜索结果提取标题作为商品信息
                            if (!amazonImageInfo.altText) {
                                const amazonResult = searchResult.results.find(r => r.url.includes('amazon.'));
                                if (amazonResult && amazonResult.title) {
                                    let title = amazonResult.title.replace(/\s*[-|:]\s*Amazon\.\w+.*$/i, '').trim();
                                    if (title.length > 10 && !title.toLowerCase().includes('amazon')) {
                                        amazonImageInfo.altText = title;
                                        console.log(`[SeedLayer] 从搜索结果获取到标题: ${title}`);
                                    }
                                }
                            }
                        }
                    }
                    catch (e) {
                        console.warn(`[SeedLayer] 搜索获取图片失败:`, e);
                    }
                }
            }
        }
        // 提取文本特征 - 优先使用 Amazon alt 文本
        let textFeatures = null;
        // 如果有 Amazon alt 文本，直接使用它作为主要信息来源
        if (amazonImageInfo.altText && amazonImageInfo.altText.length > 10) {
            console.log(`[SeedLayer] 使用 Amazon alt 文本作为主要信息来源`);
            // 从 alt 文本提取标题（方括号之前的部分）
            const altTitle = amazonImageInfo.altText.split(/[\[\]]/)[0].trim();
            // 从 alt 文本提取关键词（方括号内的标签）
            const altTags = amazonImageInfo.altText.match(/\[\s*([^\]]+)\s*\]/g);
            const altKeywords = altTags
                ? altTags.map(t => t.replace(/[\[\]]/g, '').trim()).filter(k => k.length > 1)
                : [];
            textFeatures = {
                title: altTitle || amazonImageInfo.altText.substring(0, 200),
                description: amazonImageInfo.altText,
                brand: null,
                keywords: altKeywords,
                price: null,
                rawText: amazonImageInfo.altText,
            };
            console.log(`[SeedLayer] 从 alt 文本提取 - 标题: ${textFeatures.title}`);
            console.log(`[SeedLayer] 从 alt 文本提取 - 关键词: ${textFeatures.keywords.join(', ')}`);
        }
        else if (scrapeResult.html || scrapeResult.text) {
            // 回退到 AI 提取
            const textResult = await geminiTextAdapter_1.geminiTextAdapter.extractFromHtml(scrapeResult.html || scrapeResult.text || '');
            if (textResult.success && textResult.features) {
                textFeatures = textResult.features;
                // 补充从爬取结果中获取的信息
                if (scrapeResult.title && !textFeatures.title) {
                    textFeatures.title = scrapeResult.title;
                }
                // 验证提取的内容是否有效（不是页脚或版权信息）
                const invalidPatterns = [
                    /amazon\.co\.\w+\s+\d{4}/i,
                    /amazon\.\w+\s+\d{4}/i,
                    /©\s*\d{4}/,
                    /all rights reserved/i,
                    /affiliates/i,
                    /privacy policy/i,
                    /terms of service/i,
                    /^\.\w{2,3}$/,
                    /^\d{4}$/,
                    /^\d{4}\s*[-–]\s*\d{4}$/,
                ];
                const titleIsInvalid = textFeatures.title && (invalidPatterns.some(p => p.test(textFeatures.title)) ||
                    textFeatures.title.length < 5 ||
                    /^amazon/i.test(textFeatures.title.trim()));
                const keywordsAreInvalid = textFeatures.keywords.length === 0 ||
                    textFeatures.keywords.every(kw => invalidPatterns.some(p => p.test(kw)) ||
                        kw.length < 3 ||
                        /^(amazon|com|co|jp|uk|de|fr|it|es|\d{4})$/i.test(kw.trim()));
                console.log(`[SeedLayer] AI 提取验证 - 标题: "${textFeatures.title}", 无效=${titleIsInvalid}`);
                console.log(`[SeedLayer] AI 提取验证 - 关键词: [${textFeatures.keywords.join(', ')}], 无效=${keywordsAreInvalid}`);
                if (titleIsInvalid || keywordsAreInvalid) {
                    console.warn(`[SeedLayer] AI 提取内容无效，将依赖视觉分析`);
                    // 不再使用 ASIN 搜索，直接依赖后续的视觉分析
                    textFeatures = {
                        title: '',
                        description: '',
                        brand: null,
                        keywords: [],
                        price: null,
                        rawText: scrapeResult.text || '',
                    };
                }
            }
            else {
                errors.push('Text extraction failed');
                // 使用爬取结果构建基本文本特征
                textFeatures = {
                    title: scrapeResult.title || '',
                    description: scrapeResult.description || '',
                    brand: null,
                    keywords: [],
                    price: null,
                    rawText: scrapeResult.text || '',
                };
            }
        }
        // 提取视觉特征
        let visualFeatures = null;
        const mainImageUrl = scrapeResult.mainImageUrl || scrapeResult.ogImage || (scrapeResult.images && scrapeResult.images[0]);
        console.log(`[SeedLayer] 视觉分析检查 - mainImageUrl: ${mainImageUrl || '无'}, extractImages: ${extractImages}`);
        if (mainImageUrl && extractImages) {
            console.log(`[SeedLayer] 开始分析主图: ${mainImageUrl}`);
            if (cropRegion) {
                const cropResult = await imageCropper_1.imageCropper.cropImageFromUrl(mainImageUrl, cropRegion);
                if (cropResult.success && cropResult.croppedImage) {
                    const visionResult = await geminiVisionAdapter_1.geminiVisionAdapter.analyzeImage(cropResult.croppedImage);
                    if (visionResult.success && visionResult.features) {
                        visualFeatures = visionResult.features;
                        console.log(`[SeedLayer] 裁剪图片视觉分析成功`);
                    }
                    else {
                        errors.push('Visual analysis of cropped image failed');
                        console.warn(`[SeedLayer] 裁剪图片视觉分析失败: ${visionResult.error}`);
                    }
                }
                else {
                    errors.push(cropResult.error || 'Image crop failed');
                    console.warn(`[SeedLayer] 图片裁剪失败: ${cropResult.error}`);
                }
            }
            else {
                // 使用两轮迭代分析，产出更清晰的搜索策略
                console.log(`[SeedLayer] 调用 Gemini Vision 两轮迭代分析图片...`);
                const visionResult = await geminiVisionAdapter_1.geminiVisionAdapter.analyzeImageFromUrlWithIteration(mainImageUrl);
                if (visionResult.success && visionResult.features) {
                    visualFeatures = visionResult.features;
                    // 输出清晰的分析结果
                    console.log(`[SeedLayer] ========== 视觉分析结果 ==========`);
                    console.log(`[SeedLayer] 商品类型: ${visionResult.features.productType || '未知'}`);
                    console.log(`[SeedLayer] 产品名称: ${visionResult.features.productName || '未知'}`);
                    console.log(`[SeedLayer] 品牌: ${visionResult.features.brand || '未知'}`);
                    console.log(`[SeedLayer] 商标文字: ${visionResult.features.trademarkText || '无'}`);
                    console.log(`[SeedLayer] 图片文字: ${visionResult.features.textContent?.slice(0, 5).join(', ') || '无'}`);
                    // 输出各模块搜索策略
                    const strategies = visionResult.features.moduleStrategies;
                    if (strategies) {
                        console.log(`[SeedLayer] -------- 模块搜索策略 --------`);
                        if (strategies.patent) {
                            console.log(`[SeedLayer] 外观专利: ${strategies.patent.enabled ? '启用' : '禁用'} - ${strategies.patent.reason || ''}`);
                            if (strategies.patent.enabled && strategies.patent.keywords) {
                                console.log(`[SeedLayer]   关键词: ${strategies.patent.keywords.join(', ')}`);
                            }
                        }
                        if (strategies.inventionPatent) {
                            console.log(`[SeedLayer] 发明专利: ${strategies.inventionPatent.enabled ? '启用' : '禁用'} - ${strategies.inventionPatent.reason || ''}`);
                            if (strategies.inventionPatent.enabled && strategies.inventionPatent.keywords) {
                                console.log(`[SeedLayer]   关键词: ${strategies.inventionPatent.keywords.join(', ')}`);
                            }
                        }
                        if (strategies.trademark) {
                            console.log(`[SeedLayer] 图形商标: ${strategies.trademark.enabled ? '启用' : '禁用'} - ${strategies.trademark.reason || ''}`);
                            if (strategies.trademark.enabled && strategies.trademark.logoDescription) {
                                console.log(`[SeedLayer]   Logo描述: ${strategies.trademark.logoDescription}`);
                            }
                        }
                        if (strategies.textTrademark) {
                            console.log(`[SeedLayer] 文字商标: ${strategies.textTrademark.enabled ? '启用' : '禁用'} - ${strategies.textTrademark.reason || ''}`);
                            if (strategies.textTrademark.enabled && strategies.textTrademark.trademarkText) {
                                console.log(`[SeedLayer]   商标文字: ${strategies.textTrademark.trademarkText}`);
                            }
                        }
                        if (strategies.copyright) {
                            console.log(`[SeedLayer] 版权检测: ${strategies.copyright.enabled ? '启用' : '禁用'} - ${strategies.copyright.reason || ''}`);
                        }
                        if (strategies.policy) {
                            console.log(`[SeedLayer] 政策检测: ${strategies.policy.enabled ? '启用' : '禁用'} - ${strategies.policy.reason || ''}`);
                        }
                    }
                    if (visionResult.features.overallRiskAssessment) {
                        console.log(`[SeedLayer] 整体风险评估: ${visionResult.features.overallRiskAssessment}`);
                    }
                    console.log(`[SeedLayer] ================================`);
                    // 使用核心关键词替换文本特征的关键词，用于后续搜索
                    if (textFeatures && visionResult.features.coreKeywords && visionResult.features.coreKeywords.length > 0) {
                        textFeatures.keywords = visionResult.features.coreKeywords;
                        console.log(`[SeedLayer] 使用核心关键词进行搜索: ${textFeatures.keywords.join(', ')}`);
                    }
                    // 如果文本特征的品牌为空，使用视觉分析的品牌或商标文字
                    if (textFeatures && !textFeatures.brand) {
                        textFeatures.brand = visionResult.features.brand || visionResult.features.trademarkText || null;
                        if (textFeatures.brand) {
                            console.log(`[SeedLayer] 从视觉分析获取品牌: ${textFeatures.brand}`);
                        }
                    }
                    // 如果文本特征的标题无效，使用视觉分析的产品名称
                    if (textFeatures && visionResult.features.productName) {
                        const titleIsInvalid = !textFeatures.title ||
                            textFeatures.title.length < 5 ||
                            /^amazon/i.test(textFeatures.title.trim());
                        if (titleIsInvalid) {
                            textFeatures.title = visionResult.features.productName;
                            console.log(`[SeedLayer] 从视觉分析获取产品名称: ${visionResult.features.productName}`);
                        }
                    }
                }
                else {
                    errors.push('Visual analysis failed');
                    console.warn(`[SeedLayer] 视觉分析失败: ${visionResult.error}`);
                }
            }
        }
        else {
            console.warn(`[SeedLayer] 跳过视觉分析 - 原因: ${!mainImageUrl ? '无主图 URL' : '未启用图片提取'}`);
        }
        // 构建产品信息
        const productInfo = textFeatures ? {
            name: textFeatures.title,
            category: this.inferCategory(textFeatures),
            brand: textFeatures.brand,
            price: textFeatures.price,
            platform,
            images: scrapeResult.images?.slice(0, maxImages) || [],
        } : null;
        return {
            textFeatures,
            visualFeatures,
            productInfo,
            rawHtml: scrapeResult.html,
            mainImageUrl,
            status: textFeatures || visualFeatures ? (errors.length > 0 ? 'partial' : 'success') : 'failed',
            errors: errors.length > 0 ? errors : undefined,
        };
    }
    /**
     * 尝试直接爬取
     */
    async tryScrape(url, config, timeout) {
        try {
            // 检测是否是 Amazon 页面，需要等待动态内容加载
            const isAmazon = url.toLowerCase().includes('amazon.');
            const scrapeOptions = {
                waitFor: config.waitFor,
                timeout,
                extractImages: true,
                extractMetadata: true,
                includeRawHtml: true, // 需要原始 HTML 来提取 data-old-hires 和 alt 属性
            };
            // 对于 Amazon，使用增强代理模式绕过反爬虫
            if (isAmazon) {
                console.log(`[SeedLayer] Amazon 页面，使用增强代理模式 (enhanced)`);
                scrapeOptions.proxy = 'enhanced'; // 使用增强代理绕过 Amazon 反爬虫
                scrapeOptions.waitForSelector = '#landingImage'; // 等待主图元素
                scrapeOptions.waitFor = 8000; // 增加等待时间到 8 秒
                // 根据 Amazon 站点设置地区
                if (url.includes('amazon.co.jp')) {
                    scrapeOptions.location = { country: 'JP', languages: ['ja-JP', 'en-US'] };
                }
                else if (url.includes('amazon.de')) {
                    scrapeOptions.location = { country: 'DE', languages: ['de-DE', 'en-US'] };
                }
                else if (url.includes('amazon.co.uk')) {
                    scrapeOptions.location = { country: 'GB', languages: ['en-GB', 'en-US'] };
                }
                else if (url.includes('amazon.fr')) {
                    scrapeOptions.location = { country: 'FR', languages: ['fr-FR', 'en-US'] };
                }
            }
            return await firecrawlAdapter_1.firecrawlAdapter.scrape(url, scrapeOptions);
        }
        catch (error) {
            console.warn(`[SeedLayer] 直接爬取异常:`, error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Scrape failed',
            };
        }
    }
    /**
     * 搜索回退策略
     */
    async fallbackSearch(url, config) {
        try {
            const searchQuery = config.fallbackSearch(url);
            console.log(`[SeedLayer] 回退搜索: ${searchQuery}`);
            const searchResult = await firecrawlAdapter_1.firecrawlAdapter.search(searchQuery, { limit: 5, timeout: 15000 });
            if (searchResult.success && searchResult.results.length > 0) {
                // 找到最相关的结果
                const bestResult = searchResult.results[0];
                // 尝试爬取搜索结果页面
                const scrapeResult = await firecrawlAdapter_1.firecrawlAdapter.scrape(bestResult.url, {
                    waitFor: 2000,
                    timeout: 15000,
                    extractImages: true,
                });
                if (scrapeResult.success) {
                    return scrapeResult;
                }
                // 如果爬取失败，使用搜索结果构建基本信息
                return {
                    success: true,
                    title: bestResult.title,
                    description: bestResult.description,
                    mainImageUrl: bestResult.thumbnail,
                    text: `${bestResult.title}\n${bestResult.description || ''}`,
                };
            }
            return { success: false, error: 'No search results found' };
        }
        catch (error) {
            console.warn(`[SeedLayer] 回退搜索异常:`, error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Fallback search failed',
            };
        }
    }
    /**
     * 通用搜索策略
     */
    async genericSearch(url) {
        try {
            // 从 URL 提取关键信息
            const urlObj = new URL(url);
            const pathParts = urlObj.pathname.split('/').filter(p => p.length > 2);
            const searchTerms = pathParts.slice(-2).join(' ');
            if (!searchTerms)
                return null;
            console.log(`[SeedLayer] 通用搜索: ${searchTerms}`);
            const searchResult = await firecrawlAdapter_1.firecrawlAdapter.search(searchTerms, { limit: 3, timeout: 10000 });
            if (searchResult.success && searchResult.results.length > 0) {
                const bestResult = searchResult.results[0];
                return {
                    success: true,
                    title: bestResult.title,
                    description: bestResult.description,
                    mainImageUrl: bestResult.thumbnail,
                    text: `${bestResult.title}\n${bestResult.description || ''}`,
                };
            }
            return null;
        }
        catch (error) {
            console.warn(`[SeedLayer] 通用搜索异常:`, error);
            return null;
        }
    }
    /**
     * 处理直接图片输入
     */
    async processImage(image, cropRegion) {
        let imageToAnalyze = image;
        if (cropRegion) {
            const cropResult = await imageCropper_1.imageCropper.cropImage(image, cropRegion);
            if (cropResult.success && cropResult.croppedImage) {
                imageToAnalyze = cropResult.croppedImage;
            }
            else {
                return {
                    textFeatures: null,
                    visualFeatures: null,
                    productInfo: null,
                    status: 'failed',
                    errors: [cropResult.error || 'Image crop failed'],
                };
            }
        }
        const visionResult = await geminiVisionAdapter_1.geminiVisionAdapter.analyzeImage(imageToAnalyze);
        if (!visionResult.success || !visionResult.features) {
            return {
                textFeatures: null,
                visualFeatures: null,
                productInfo: null,
                status: 'failed',
                errors: [visionResult.error || 'Vision analysis failed'],
            };
        }
        const textFeatures = {
            title: visionResult.features.textContent.join(' ').substring(0, 200),
            description: visionResult.features.visualDescGeneral || '',
            brand: visionResult.features.logoText || null,
            keywords: visionResult.features.designElements,
            price: null,
            rawText: visionResult.features.textContent.join(' '),
        };
        return {
            textFeatures,
            visualFeatures: visionResult.features,
            productInfo: null,
            status: 'success',
        };
    }
    /**
     * 处理多张图片
     */
    async processImages(images) {
        return Promise.all(images.map(img => this.processImage(img)));
    }
    /**
     * 推断产品类别
     */
    inferCategory(features) {
        const text = (features.title + ' ' + features.description).toLowerCase();
        const categories = {
            'Electronics': ['phone', 'laptop', 'computer', 'tablet', 'camera', 'headphone', 'speaker', 'charger', 'cable', 'bluetooth'],
            'Clothing': ['shirt', 'dress', 'pants', 'jacket', 'shoes', 'clothing', 'apparel', 'sneaker', 'boot', 'sandal'],
            'Home & Garden': ['furniture', 'decor', 'kitchen', 'garden', 'home', 'lamp', 'chair', 'table', 'bed'],
            'Toys & Games': ['toy', 'game', 'puzzle', 'doll', 'action figure', 'lego', 'board game'],
            'Beauty': ['makeup', 'skincare', 'cosmetic', 'beauty', 'perfume', 'lipstick', 'cream', 'serum'],
            'Sports': ['sports', 'fitness', 'exercise', 'outdoor', 'camping', 'yoga', 'gym', 'running'],
            'Jewelry': ['jewelry', 'necklace', 'ring', 'bracelet', 'earring', 'watch', 'gold', 'silver'],
            'Bags': ['bag', 'backpack', 'handbag', 'purse', 'wallet', 'luggage', 'suitcase'],
        };
        for (const [category, keywords] of Object.entries(categories)) {
            if (keywords.some(kw => text.includes(kw))) {
                return category;
            }
        }
        return 'General';
    }
}
exports.SeedLayer = SeedLayer;
exports.seedLayer = new SeedLayer();
//# sourceMappingURL=seedLayer.js.map