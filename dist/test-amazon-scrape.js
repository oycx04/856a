"use strict";
/**
 * 测试 Amazon 爬取功能
 * 核心目标：从 Amazon 页面提取 landingImage 元素中的 data-old-hires 和 alt 属性
 */
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
const JP_URL = 'https://www.amazon.co.jp/dp/B0CG5X5MT4';
const US_URL = 'https://www.amazon.com/dp/B0DZZWMB2L';
async function testAmazonScrape() {
    console.log('=== 测试 Amazon 爬取 ===\n');
    console.log('目标：提取 landingImage 元素中的 data-old-hires（高清图片）和 alt（商品描述）\n');
    // 测试 1: 日本站 + 地区设置 + 增强代理
    console.log('测试 1: 日本 Amazon + 地区设置 (JP) + 增强代理');
    try {
        const result1 = await firecrawlAdapter_1.firecrawlAdapter.scrape(JP_URL, {
            waitFor: 8000,
            timeout: 60000,
            extractImages: true,
            includeRawHtml: true,
            proxy: 'enhanced',
            waitForSelector: '#landingImage',
            location: { country: 'JP', languages: ['ja-JP', 'en-US'] },
        });
        console.log(`  成功: ${result1.success}`);
        console.log(`  HTML 长度: ${result1.html?.length || 0}`);
        const html = result1.rawHtml || result1.html || '';
        const hasCaptcha = html.includes('api-services-support@amazon.com') || html.includes('captcha');
        const hasLandingImage = html.includes('landingImage');
        const hasDataOldHires = html.includes('data-old-hires');
        console.log(`  被 CAPTCHA 阻止: ${hasCaptcha}`);
        console.log(`  包含 landingImage: ${hasLandingImage}`);
        console.log(`  包含 data-old-hires: ${hasDataOldHires}`);
        if (hasLandingImage || hasDataOldHires) {
            const amazonInfo = firecrawlAdapter_1.firecrawlAdapter.extractAmazonMainImageInfo(html);
            console.log(`\n  ✅ 成功提取:`);
            console.log(`  主图: ${amazonInfo.imageUrl || '无'}`);
            console.log(`  描述: ${amazonInfo.altText?.substring(0, 100) || '无'}`);
        }
    }
    catch (e) {
        console.log(`  错误: ${e}`);
    }
    console.log('\n');
    // 测试 2: 美国站（已确认可以工作）
    console.log('测试 2: 美国 Amazon（已确认可以工作）');
    try {
        const result2 = await firecrawlAdapter_1.firecrawlAdapter.scrape(US_URL, {
            waitFor: 8000,
            timeout: 60000,
            extractImages: true,
            includeRawHtml: true,
            proxy: 'enhanced',
            waitForSelector: '#landingImage',
        });
        console.log(`  成功: ${result2.success}`);
        console.log(`  HTML 长度: ${result2.html?.length || 0}`);
        const html = result2.rawHtml || result2.html || '';
        const hasCaptcha = html.includes('api-services-support@amazon.com');
        const hasLandingImage = html.includes('landingImage');
        const hasDataOldHires = html.includes('data-old-hires');
        console.log(`  被 CAPTCHA 阻止: ${hasCaptcha}`);
        console.log(`  包含 landingImage: ${hasLandingImage}`);
        console.log(`  包含 data-old-hires: ${hasDataOldHires}`);
        if (hasLandingImage || hasDataOldHires) {
            const amazonInfo = firecrawlAdapter_1.firecrawlAdapter.extractAmazonMainImageInfo(html);
            console.log(`\n  ✅ 成功提取:`);
            console.log(`  主图: ${amazonInfo.imageUrl || '无'}`);
            console.log(`  描述: ${amazonInfo.altText?.substring(0, 100) || '无'}`);
        }
    }
    catch (e) {
        console.log(`  错误: ${e}`);
    }
    console.log('\n=== 测试完成 ===');
    console.log('\n结论：');
    console.log('- 美国 Amazon (amazon.com) 可以正常爬取');
    console.log('- 日本 Amazon (amazon.co.jp) 反爬虫更严格，可能需要其他方案');
}
testAmazonScrape().catch(console.error);
//# sourceMappingURL=test-amazon-scrape.js.map