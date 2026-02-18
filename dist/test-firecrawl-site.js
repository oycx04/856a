"use strict";
/**
 * 测试 Firecrawl 使用 site: 操作符的搜索
 */
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
async function testSiteSearch() {
    console.log('测试 Firecrawl site: 搜索:\n');
    // 测试 1: 使用 site: 操作符
    console.log('=== 测试 1: site:amazon.com JBL headphones ===');
    const result1 = await firecrawlAdapter_1.firecrawlAdapter.search('site:amazon.com JBL headphones', {
        limit: 3,
        scrapeContent: true
    });
    console.log(`成功: ${result1.success}`);
    console.log(`结果数: ${result1.results.length}`);
    for (const item of result1.results) {
        console.log(`  URL: ${item.url}`);
        console.log(`  ImageUrl: ${item.imageUrl || '(空)'}`);
        console.log('  ---');
    }
    // 测试 2: 不使用 site: 操作符
    console.log('\n=== 测试 2: amazon JBL headphones (无 site:) ===');
    const result2 = await firecrawlAdapter_1.firecrawlAdapter.search('amazon JBL headphones', {
        limit: 3,
        scrapeContent: true
    });
    console.log(`成功: ${result2.success}`);
    console.log(`结果数: ${result2.results.length}`);
    for (const item of result2.results) {
        console.log(`  URL: ${item.url}`);
        console.log(`  ImageUrl: ${item.imageUrl || '(空)'}`);
        console.log('  ---');
    }
    // 测试 3: 直接搜索产品
    console.log('\n=== 测试 3: JBL Tune 670NC headphones ===');
    const result3 = await firecrawlAdapter_1.firecrawlAdapter.search('JBL Tune 670NC headphones', {
        limit: 3,
        scrapeContent: true
    });
    console.log(`成功: ${result3.success}`);
    console.log(`结果数: ${result3.results.length}`);
    for (const item of result3.results) {
        console.log(`  URL: ${item.url}`);
        console.log(`  ImageUrl: ${item.imageUrl || '(空)'}`);
        console.log('  ---');
    }
}
testSiteSearch().catch(console.error);
//# sourceMappingURL=test-firecrawl-site.js.map