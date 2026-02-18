"use strict";
/**
 * 测试 inferImageUrl 方法
 */
// 模拟 inferImageUrl 方法
function inferImageUrl(url, platform) {
    try {
        // Amazon: 从 ASIN 构建图片 URL
        if (platform === 'Amazon' || url.includes('amazon')) {
            const asinMatch = url.match(/\/dp\/([A-Z0-9]{10})/i) || url.match(/\/gp\/product\/([A-Z0-9]{10})/i);
            if (asinMatch) {
                const asin = asinMatch[1];
                return {
                    url: `https://m.media-amazon.com/images/I/${asin}._AC_SL1500_.jpg`,
                    reason: ''
                };
            }
            return { url: '', reason: 'Amazon URL 中未找到 ASIN，无法构建图片链接' };
        }
        // eBay: 从 item ID 构建图片 URL
        if (platform === 'eBay' || url.includes('ebay')) {
            const itemMatch = url.match(/\/itm\/(\d+)/i) || url.match(/item=(\d+)/i);
            if (itemMatch) {
                return {
                    url: `https://i.ebayimg.com/images/g/${itemMatch[1]}/s-l500.jpg`,
                    reason: ''
                };
            }
            return { url: '', reason: 'eBay URL 中未找到商品 ID，无法构建图片链接' };
        }
        // AliExpress: 从 item ID 构建图片 URL
        if (platform === 'AliExpress' || url.includes('aliexpress')) {
            const itemMatch = url.match(/\/item\/(\d+)\.html/i) || url.match(/\/(\d{10,})\.html/i);
            if (itemMatch) {
                return {
                    url: `https://ae01.alicdn.com/kf/${itemMatch[1]}.jpg`,
                    reason: ''
                };
            }
            return { url: '', reason: 'AliExpress URL 中未找到商品 ID，无法构建图片链接' };
        }
        // Temu: 从 goods ID 构建
        if (platform === 'Temu' || url.includes('temu')) {
            const goodsMatch = url.match(/goods\.html\?.*goods_id=(\d+)/i) || url.match(/-(\d+)\.html/i);
            if (goodsMatch) {
                return {
                    url: `https://img.kwcdn.com/product/${goodsMatch[1]}.jpg`,
                    reason: ''
                };
            }
            return { url: '', reason: 'Temu URL 中未找到商品 ID，无法构建图片链接' };
        }
        // Etsy: 从 listing ID 构建
        if (platform === 'Etsy' || url.includes('etsy')) {
            const listingMatch = url.match(/listing\/(\d+)/i);
            if (listingMatch) {
                return {
                    url: `https://i.etsystatic.com/listing/${listingMatch[1]}.jpg`,
                    reason: ''
                };
            }
            return { url: '', reason: 'Etsy URL 中未找到 listing ID，无法构建图片链接' };
        }
        // Walmart: 从 IP 构建图片 URL
        if (platform === 'Walmart' || url.includes('walmart')) {
            const ipMatch = url.match(/\/ip\/[^\/]+\/(\d+)/i);
            if (ipMatch) {
                return {
                    url: `https://i5.walmartimages.com/asr/${ipMatch[1]}.jpg`,
                    reason: ''
                };
            }
            return { url: '', reason: 'Walmart URL 中未找到商品 ID，无法构建图片链接' };
        }
        // 其他平台
        return { url: '', reason: `${platform} 平台暂不支持图片 URL 推断` };
    }
    catch (e) {
        return { url: '', reason: `图片 URL 推断失败: ${e instanceof Error ? e.message : '未知错误'}` };
    }
}
// 测试用例
const testCases = [
    { url: 'https://www.amazon.de/-/en/Linkidea-Headphone-Compatible-Tune600BT-Protective/dp/B0BD7JSL41', platform: 'Amazon' },
    { url: 'https://www.amazon.de/-/en/August-EP800-Ear-Headphones-Cancelling/dp/B086QHH5N5', platform: 'Amazon' },
    { url: 'https://www.aliexpress.com/p/wiki/article.html?keywords=jbl-tune-replacement-ear-pads', platform: 'AliExpress' },
    { url: 'https://www.temu.com/headphone-accessories-5020157617588-s.html?page=2', platform: 'Temu' },
    { url: 'https://www.etsy.com/market/cute_headphones', platform: 'Etsy' },
    { url: 'https://www.walmart.com/c/kp/jbl-headphones-case?page=3&affinityOverride=default', platform: 'Walmart' },
];
console.log('测试 inferImageUrl 方法:\n');
for (const tc of testCases) {
    const result = inferImageUrl(tc.url, tc.platform);
    console.log(`平台: ${tc.platform}`);
    console.log(`URL: ${tc.url}`);
    console.log(`图片: ${result.url || '(空)'}`);
    console.log(`原因: ${result.reason || '(无)'}`);
    console.log('---');
}
//# sourceMappingURL=test-infer-url.js.map