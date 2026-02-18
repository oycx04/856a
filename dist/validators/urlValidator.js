"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.urlValidator = void 0;
exports.validateUrl = validateUrl;
exports.parseUrl = parseUrl;
exports.identifyPlatform = identifyPlatform;
exports.isProductUrl = isProductUrl;
exports.extractAsin = extractAsin;
// 支持的电商平台域名映射
const PLATFORM_DOMAINS = {
    'amazon.com': 'amazon',
    'amazon.co.uk': 'amazon',
    'amazon.de': 'amazon',
    'amazon.fr': 'amazon',
    'amazon.co.jp': 'amazon',
    'amazon.cn': 'amazon',
    'ebay.com': 'ebay',
    'ebay.co.uk': 'ebay',
    'ebay.de': 'ebay',
    'shopify.com': 'shopify',
    'walmart.com': 'walmart',
    'temu.com': 'temu',
    'tiktok.com': 'tiktok',
};
// URL 格式正则表达式
const URL_REGEX = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
/**
 * 验证 URL 格式
 */
function validateUrl(url) {
    // 检查是否为空
    if (!url || typeof url !== 'string') {
        return {
            isValid: false,
            error: 'URL is required and must be a string',
        };
    }
    // 去除首尾空格
    const trimmedUrl = url.trim();
    // 检查基本格式
    if (!URL_REGEX.test(trimmedUrl)) {
        return {
            isValid: false,
            error: 'Invalid URL format. URL must start with http:// or https://',
        };
    }
    try {
        const parsedUrl = new URL(trimmedUrl);
        // 只允许 http 和 https 协议
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
            return {
                isValid: false,
                error: 'Only HTTP and HTTPS protocols are supported',
            };
        }
        // 识别平台
        const platform = identifyPlatform(parsedUrl.hostname);
        return {
            isValid: true,
            normalizedUrl: parsedUrl.href,
            platform,
        };
    }
    catch {
        return {
            isValid: false,
            error: 'Failed to parse URL',
        };
    }
}
/**
 * 解析 URL 组件
 */
function parseUrl(url) {
    try {
        const parsedUrl = new URL(url);
        const searchParams = {};
        parsedUrl.searchParams.forEach((value, key) => {
            searchParams[key] = value;
        });
        return {
            protocol: parsedUrl.protocol,
            hostname: parsedUrl.hostname,
            pathname: parsedUrl.pathname,
            searchParams,
            originalUrl: url,
        };
    }
    catch {
        return null;
    }
}
/**
 * 识别电商平台类型
 */
function identifyPlatform(hostname) {
    // 移除 www. 前缀
    const cleanHostname = hostname.replace(/^www\./, '').toLowerCase();
    // 直接匹配
    if (PLATFORM_DOMAINS[cleanHostname]) {
        return PLATFORM_DOMAINS[cleanHostname];
    }
    // 部分匹配（处理子域名情况）
    for (const [domain, platform] of Object.entries(PLATFORM_DOMAINS)) {
        if (cleanHostname.endsWith(domain) || cleanHostname.includes(domain.split('.')[0])) {
            return platform;
        }
    }
    return 'unknown';
}
/**
 * 检查是否为产品页面 URL
 */
function isProductUrl(url) {
    const parsed = parseUrl(url);
    if (!parsed)
        return false;
    const platform = identifyPlatform(parsed.hostname);
    switch (platform) {
        case 'amazon':
            // Amazon 产品页面通常包含 /dp/ 或 /gp/product/
            return /\/(dp|gp\/product)\/[A-Z0-9]{10}/i.test(parsed.pathname);
        case 'ebay':
            // eBay 产品页面通常包含 /itm/
            return /\/itm\//.test(parsed.pathname);
        case 'walmart':
            // Walmart 产品页面通常包含 /ip/
            return /\/ip\//.test(parsed.pathname);
        default:
            // 对于其他平台，假设任何 URL 都可能是产品页面
            return true;
    }
}
/**
 * 从 Amazon URL 提取 ASIN
 */
function extractAsin(url) {
    const parsed = parseUrl(url);
    if (!parsed)
        return null;
    // 匹配 /dp/ASIN 或 /gp/product/ASIN 格式
    const asinMatch = parsed.pathname.match(/\/(dp|gp\/product)\/([A-Z0-9]{10})/i);
    if (asinMatch) {
        return asinMatch[2].toUpperCase();
    }
    return null;
}
exports.urlValidator = {
    validate: validateUrl,
    parse: parseUrl,
    identifyPlatform,
    isProductUrl,
    extractAsin,
};
//# sourceMappingURL=urlValidator.js.map