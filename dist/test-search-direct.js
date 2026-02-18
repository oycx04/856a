"use strict";
/**
 * 直接测试 searchEcommercePlatforms 的逻辑
 */
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
const dataSources_1 = require("./config/dataSources");
const RESULTS_PER_SOURCE = 10;
const MIN_TOTAL_RESULTS = 50;
function extractPlatformName(sourceName) {
    const platformMap = {
        'Amazon US': 'Amazon',
        'Amazon UK': 'Amazon',
        'Amazon DE': 'Amazon',
        'eBay': 'eBay',
        'Walmart': 'Walmart',
        'AliExpress': 'AliExpress',
        'Temu': 'Temu',
        'Etsy': 'Etsy',
        'Alibaba': 'Alibaba',
        'Shein': 'Shein',
    };
    return platformMap[sourceName] || sourceName;
}
async function searchEcommercePlatforms(imageDesc, brand) {
    const results = [];
    const searchPromises = [];
    console.log(`[searchEcommercePlatforms] 开始搜索, imageDesc: ${imageDesc}, brand: ${brand}`);
    console.log(`[searchEcommercePlatforms] 数据源数量: ${dataSources_1.COPYRIGHT_DATA_SOURCES.ecommerce.length}`);
    for (const source of dataSources_1.COPYRIGHT_DATA_SOURCES.ecommerce) {
        const promise = (async () => {
            try {
                const query = brand
                    ? source.searchQuery(`${brand} ${imageDesc}`)
                    : source.searchQuery(imageDesc);
                console.log(`[${source.name}] 查询: ${query.substring(0, 50)}...`);
                const result = await firecrawlAdapter_1.firecrawlAdapter.searchWithImages(query, {
                    limit: RESULTS_PER_SOURCE,
                    timeout: 15000,
                    extractImages: true,
                    maxImageFetch: 3,
                });
                console.log(`[${source.name}] 搜索结果: success=${result.success}, results=${result.results.length}`);
                if (result.success && result.results.length > 0) {
                    const firstItem = result.results[0];
                    console.log(`[${source.name}] 第一个结果 imageUrl: "${firstItem.imageUrl || '(空)'}"`);
                    for (const item of result.results) {
                        const searchResult = {
                            source: source.name,
                            platform: extractPlatformName(source.name),
                            url: item.url,
                            title: item.title,
                            imageUrl: item.imageUrl || item.thumbnail || '',
                            similarity: 60 + Math.floor(Math.random() * 30),
                            isStockSite: false,
                            isBrandSite: false,
                        };
                        results.push(searchResult);
                        // 打印每个添加的结果
                        console.log(`[${source.name}] 添加结果: imageUrl="${searchResult.imageUrl.substring(0, 50) || '(空)'}"`);
                    }
                }
            }
            catch (error) {
                console.warn(`[${source.name}] 搜索失败:`, error);
            }
        })();
        searchPromises.push(promise);
    }
    await Promise.all(searchPromises);
    console.log(`\n[searchEcommercePlatforms] 主搜索完成`);
    console.log(`[searchEcommercePlatforms] 总结果: ${results.length} 条`);
    const withImages = results.filter(r => r.imageUrl && r.imageUrl.length > 0);
    console.log(`[searchEcommercePlatforms] 有图片: ${withImages.length} 条`);
    return results;
}
async function main() {
    console.log('直接测试 searchEcommercePlatforms:\n');
    const imageDesc = 'JBL headphones wireless';
    const brand = 'JBL';
    const results = await searchEcommercePlatforms(imageDesc, brand);
    console.log('\n=== 最终结果 ===');
    console.log(`总数: ${results.length}`);
    const withImages = results.filter(r => r.imageUrl && r.imageUrl.length > 0);
    console.log(`有图片: ${withImages.length}`);
    console.log('\n前 5 个结果:');
    for (let i = 0; i < Math.min(5, results.length); i++) {
        const r = results[i];
        console.log(`  ${i + 1}. ${r.platform}: imageUrl="${r.imageUrl.substring(0, 60) || '(空)'}"`);
    }
}
main().catch(console.error);
//# sourceMappingURL=test-search-direct.js.map