"use strict";
/**
 * 调试版权模块的图片获取流程
 */
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
const dataSources_1 = require("./config/dataSources");
async function debugCopyright() {
    console.log('调试版权模块图片获取:\n');
    const imageDesc = 'JBL Tune 670NC Wireless Headphones';
    const brand = 'JBL';
    // 只测试第一个数据源
    const source = dataSources_1.COPYRIGHT_DATA_SOURCES.ecommerce[0]; // Amazon US
    console.log(`数据源: ${source.name}`);
    const query = brand
        ? source.searchQuery(`${brand} ${imageDesc}`)
        : source.searchQuery(imageDesc);
    console.log(`查询: ${query}`);
    // 使用 searchWithImages
    const result = await firecrawlAdapter_1.firecrawlAdapter.searchWithImages(query, {
        limit: 5,
        timeout: 15000,
        extractImages: true,
        maxImageFetch: 3,
    });
    console.log(`\n搜索结果:`);
    console.log(`成功: ${result.success}`);
    console.log(`结果数: ${result.results.length}`);
    for (let i = 0; i < result.results.length; i++) {
        const item = result.results[i];
        console.log(`\n结果 ${i + 1}:`);
        console.log(`  URL: ${item.url}`);
        console.log(`  Title: ${item.title?.substring(0, 50)}`);
        console.log(`  ImageUrl: ${item.imageUrl || '(空)'}`);
        console.log(`  Thumbnail: ${item.thumbnail || '(空)'}`);
        console.log(`  imageUrl || thumbnail: ${item.imageUrl || item.thumbnail || '(空)'}`);
    }
}
debugCopyright().catch(console.error);
//# sourceMappingURL=test-copyright-debug.js.map