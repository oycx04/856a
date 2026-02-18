"use strict";
/**
 * 直接测试 Firecrawl 搜索 API 返回的数据结构
 */
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
async function testFirecrawlSearch() {
    console.log('测试 Firecrawl 搜索 API:\n');
    // 测试 1: 基础搜索
    console.log('=== 测试 1: 基础搜索 (不抓取内容) ===');
    const result1 = await firecrawlAdapter_1.firecrawlAdapter.search('JBL headphones amazon', {
        limit: 3,
        scrapeContent: false
    });
    console.log(`成功: ${result1.success}`);
    console.log(`结果数: ${result1.results.length}`);
    if (result1.results.length > 0) {
        console.log('第一个结果:');
        console.log(JSON.stringify(result1.results[0], null, 2));
    }
    // 测试 2: 带内容抓取的搜索
    console.log('\n=== 测试 2: 带内容抓取的搜索 ===');
    const result2 = await firecrawlAdapter_1.firecrawlAdapter.search('JBL headphones amazon', {
        limit: 3,
        scrapeContent: true
    });
    console.log(`成功: ${result2.success}`);
    console.log(`结果数: ${result2.results.length}`);
    if (result2.results.length > 0) {
        const item = result2.results[0];
        console.log('第一个结果:');
        console.log(`  URL: ${item.url}`);
        console.log(`  Title: ${item.title}`);
        console.log(`  ImageUrl: ${item.imageUrl || '(空)'}`);
        console.log(`  Thumbnail: ${item.thumbnail || '(空)'}`);
        console.log(`  Markdown 长度: ${item.markdown?.length || 0}`);
        // 如果有 markdown，显示前 500 字符
        if (item.markdown && item.markdown.length > 0) {
            console.log(`  Markdown 预览: ${item.markdown.substring(0, 500)}...`);
        }
    }
    // 测试 3: 增强版搜索
    console.log('\n=== 测试 3: 增强版搜索 (searchWithImages) ===');
    const result3 = await firecrawlAdapter_1.firecrawlAdapter.searchWithImages('JBL headphones amazon', {
        limit: 3,
        extractImages: true,
        maxImageFetch: 2
    });
    console.log(`成功: ${result3.success}`);
    console.log(`结果数: ${result3.results.length}`);
    for (let i = 0; i < Math.min(3, result3.results.length); i++) {
        const item = result3.results[i];
        console.log(`\n结果 ${i + 1}:`);
        console.log(`  URL: ${item.url}`);
        console.log(`  Title: ${item.title?.substring(0, 50)}`);
        console.log(`  ImageUrl: ${item.imageUrl || '(空)'}`);
    }
    // 测试 4: 单页面 scrape
    console.log('\n=== 测试 4: 单页面 Scrape ===');
    const scrapeResult = await firecrawlAdapter_1.firecrawlAdapter.scrape('https://www.amazon.com/JBL-Tune-670NC-Adaptive-Cancelling/dp/B0CT5N7X7N', { timeout: 15000, waitFor: 2000, extractImages: true });
    console.log(`成功: ${scrapeResult.success}`);
    if (scrapeResult.success) {
        console.log(`Title: ${scrapeResult.title}`);
        console.log(`OG Image: ${scrapeResult.ogImage || '(空)'}`);
        console.log(`Main Image: ${scrapeResult.mainImageUrl || '(空)'}`);
        console.log(`Images 数量: ${scrapeResult.images?.length || 0}`);
        if (scrapeResult.images && scrapeResult.images.length > 0) {
            console.log('前 3 个图片:');
            for (const img of scrapeResult.images.slice(0, 3)) {
                console.log(`  - ${img}`);
            }
        }
    }
    else {
        console.log(`错误: ${scrapeResult.error}`);
    }
}
testFirecrawlSearch().catch(console.error);
//# sourceMappingURL=test-firecrawl-direct.js.map