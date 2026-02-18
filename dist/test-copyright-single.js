"use strict";
/**
 * 测试单个数据源的搜索
 */
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
const dataSources_1 = require("./config/dataSources");
async function testSingleSource() {
    console.log('测试单个数据源搜索:\n');
    // 模拟 copyrightModule 中的查询
    const imageDesc = 'JBL Tune 670NC Wireless Headphones jbl tune 670nc oval curved headband ear cups';
    const brand = 'JBL';
    const source = dataSources_1.COPYRIGHT_DATA_SOURCES.ecommerce[0]; // Amazon US
    const query = brand
        ? source.searchQuery(`${brand} ${imageDesc}`)
        : source.searchQuery(imageDesc);
    console.log(`数据源: ${source.name}`);
    console.log(`查询: ${query}`);
    console.log(`查询长度: ${query.length} 字符`);
    // 使用 searchWithImages
    const result = await firecrawlAdapter_1.firecrawlAdapter.searchWithImages(query, {
        limit: 10,
        timeout: 15000,
        extractImages: true,
        maxImageFetch: 3,
    });
    console.log(`\n搜索结果:`);
    console.log(`成功: ${result.success}`);
    console.log(`结果数: ${result.results.length}`);
    console.log(`错误: ${result.error || '(无)'}`);
    if (result.results.length > 0) {
        console.log('\n前 3 个结果:');
        for (let i = 0; i < Math.min(3, result.results.length); i++) {
            const item = result.results[i];
            console.log(`\n结果 ${i + 1}:`);
            console.log(`  URL: ${item.url}`);
            console.log(`  Title: ${item.title?.substring(0, 50)}`);
            console.log(`  ImageUrl: ${item.imageUrl || '(空)'}`);
        }
    }
}
testSingleSource().catch(console.error);
//# sourceMappingURL=test-copyright-single.js.map