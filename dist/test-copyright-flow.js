"use strict";
/**
 * 测试 copyrightModule 的完整数据流
 */
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
const dataSources_1 = require("./config/dataSources");
async function testFlow() {
    console.log('测试 copyrightModule 数据流:\n');
    const imageDesc = 'JBL Tune 670NC Wireless Headphones jbl tune 670nc oval curved headband ear cups';
    const brand = 'JBL';
    const results = [];
    // 只测试前 2 个数据源
    const sources = dataSources_1.COPYRIGHT_DATA_SOURCES.ecommerce.slice(0, 2);
    for (const source of sources) {
        console.log(`\n=== 处理 ${source.name} ===`);
        const query = brand
            ? source.searchQuery(`${brand} ${imageDesc}`)
            : source.searchQuery(imageDesc);
        console.log(`查询: ${query.substring(0, 80)}...`);
        const result = await firecrawlAdapter_1.firecrawlAdapter.searchWithImages(query, {
            limit: 5,
            timeout: 15000,
            extractImages: true,
            maxImageFetch: 2,
        });
        console.log(`搜索成功: ${result.success}, 结果数: ${result.results.length}`);
        if (result.success && result.results.length > 0) {
            for (const item of result.results) {
                const newResult = {
                    source: source.name,
                    platform: source.name.split(' ')[0],
                    url: item.url,
                    title: item.title,
                    imageUrl: item.imageUrl || item.thumbnail || '',
                    similarity: 70,
                    isStockSite: false,
                    isBrandSite: false,
                };
                results.push(newResult);
                console.log(`  添加: ${item.url.substring(0, 50)}... imageUrl=${newResult.imageUrl ? '有' : '空'}`);
            }
        }
    }
    console.log(`\n=== 最终结果 ===`);
    console.log(`总数: ${results.length}`);
    const withImages = results.filter(r => r.imageUrl && r.imageUrl.length > 0);
    console.log(`有图片: ${withImages.length}`);
    console.log('\n前 5 个结果:');
    for (const r of results.slice(0, 5)) {
        console.log(`  ${r.platform}: ${r.imageUrl || '(空)'}`);
    }
}
testFlow().catch(console.error);
//# sourceMappingURL=test-copyright-flow.js.map