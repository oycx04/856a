"use strict";
/**
 * 简单测试 - 直接调用 searchEcommercePlatforms 的逻辑
 */
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
const dataSources_1 = require("./config/dataSources");
async function main() {
    console.log('简单测试 - 模拟 searchEcommercePlatforms:\n');
    const results = [];
    const imageDesc = 'JBL headphones wireless';
    const brand = 'JBL';
    // 只测试 Amazon US
    const source = dataSources_1.COPYRIGHT_DATA_SOURCES.ecommerce[0]; // Amazon US
    console.log(`测试数据源: ${source.name}`);
    const query = source.searchQuery(`${brand} ${imageDesc}`);
    console.log(`查询: ${query}\n`);
    const result = await firecrawlAdapter_1.firecrawlAdapter.searchWithImages(query, {
        limit: 5,
        timeout: 15000,
        extractImages: true,
        maxImageFetch: 3,
    });
    console.log(`搜索成功: ${result.success}`);
    console.log(`结果数: ${result.results.length}\n`);
    if (result.success && result.results.length > 0) {
        for (const item of result.results) {
            console.log(`处理结果: ${item.url.substring(0, 50)}...`);
            console.log(`  imageUrl: ${item.imageUrl || '(空)'}`);
            console.log(`  thumbnail: ${item.thumbnail || '(空)'}`);
            const searchResult = {
                source: source.name,
                platform: 'Amazon',
                url: item.url,
                title: item.title,
                imageUrl: item.imageUrl || item.thumbnail || '',
                similarity: 70,
            };
            results.push(searchResult);
            console.log(`  添加到 results, imageUrl: ${searchResult.imageUrl || '(空)'}\n`);
        }
    }
    console.log('\n=== 最终 results ===');
    console.log(`总数: ${results.length}`);
    const withImages = results.filter(r => r.imageUrl && r.imageUrl.length > 0);
    console.log(`有图片: ${withImages.length}`);
    for (const r of results) {
        console.log(`  ${r.platform}: ${r.imageUrl || '(空)'}`);
    }
}
main().catch(console.error);
//# sourceMappingURL=test-simple-search.js.map