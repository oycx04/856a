"use strict";
/**
 * Firecrawl 数据源测试脚本
 * 测试所有配置的数据源是否可以正常爬取
 */
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
const dataSources_1 = require("./config/dataSources");
async function testDataSource(name, module, searchQuery) {
    try {
        console.log(`[测试] ${module} - ${name}: ${searchQuery.substring(0, 60)}...`);
        const result = await firecrawlAdapter_1.firecrawlAdapter.search(searchQuery, { limit: 5, timeout: 15000 });
        if (!result.success) {
            return {
                source: name,
                module,
                success: false,
                resultCount: 0,
                hasImages: false,
                error: result.error,
            };
        }
        // 检查是否有图片
        const hasImages = result.results.some(r => r.thumbnail && r.thumbnail.length > 0);
        // 如果没有图片，尝试 scrape 第一个结果获取 og:image
        let sampleImage = result.results[0]?.thumbnail;
        if (!sampleImage && result.results[0]?.url) {
            try {
                const scrapeResult = await firecrawlAdapter_1.firecrawlAdapter.scrape(result.results[0].url, { timeout: 10000 });
                if (scrapeResult.success && scrapeResult.ogImage) {
                    sampleImage = scrapeResult.ogImage;
                }
            }
            catch {
                // 忽略
            }
        }
        return {
            source: name,
            module,
            success: true,
            resultCount: result.results.length,
            hasImages: hasImages || !!sampleImage,
            sampleUrl: result.results[0]?.url,
            sampleImage,
        };
    }
    catch (error) {
        return {
            source: name,
            module,
            success: false,
            resultCount: 0,
            hasImages: false,
            error: error instanceof Error ? error.message : 'Unknown error',
        };
    }
}
async function runTests() {
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║     Firecrawl 数据源测试                                   ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    const results = [];
    const testProduct = 'JBL Tune 670NC wireless headphones';
    // 1. 测试专利数据源
    console.log('\n📋 测试专利数据源...');
    for (const source of dataSources_1.PATENT_DATA_SOURCES.slice(0, 3)) {
        const result = await testDataSource(source.name, '专利', source.searchQuery(testProduct));
        results.push(result);
    }
    // 2. 测试商标数据源
    console.log('\n🏷️ 测试商标数据源...');
    for (const source of dataSources_1.TRADEMARK_DATA_SOURCES.text.slice(0, 3)) {
        const result = await testDataSource(source.name, '商标', source.searchQuery('JBL'));
        results.push(result);
    }
    // 3. 测试版权数据源
    console.log('\n©️ 测试版权数据源...');
    for (const source of dataSources_1.COPYRIGHT_DATA_SOURCES.ecommerce.slice(0, 3)) {
        const result = await testDataSource(source.name, '版权', source.searchQuery(testProduct));
        results.push(result);
    }
    // 4. 测试政策数据源
    console.log('\n📜 测试政策数据源...');
    for (const source of dataSources_1.POLICY_DATA_SOURCES.platform.slice(0, 3)) {
        const result = await testDataSource(source.name, '政策', source.searchQuery('electronics'));
        results.push(result);
    }
    // 5. 测试 TRO 数据源
    console.log('\n⚠️ 测试 TRO 数据源...');
    for (const source of dataSources_1.TRO_DATA_SOURCES.slice(0, 3)) {
        const result = await testDataSource(source.name, 'TRO', source.searchQuery('GBC'));
        results.push(result);
    }
    // 输出结果
    console.log('\n\n═══════════════════════════════════════════════════════════════');
    console.log('                        测试结果汇总');
    console.log('═══════════════════════════════════════════════════════════════\n');
    const successCount = results.filter(r => r.success).length;
    const imageCount = results.filter(r => r.hasImages).length;
    console.log(`总测试数: ${results.length}`);
    console.log(`成功数: ${successCount} (${Math.round(successCount / results.length * 100)}%)`);
    console.log(`有图片: ${imageCount} (${Math.round(imageCount / results.length * 100)}%)\n`);
    // 按模块分组显示
    const modules = ['专利', '商标', '版权', '政策', 'TRO'];
    for (const module of modules) {
        const moduleResults = results.filter(r => r.module === module);
        console.log(`\n【${module}模块】`);
        for (const r of moduleResults) {
            const status = r.success ? '✅' : '❌';
            const imageStatus = r.hasImages ? '🖼️' : '⬜';
            console.log(`  ${status} ${imageStatus} ${r.source}: ${r.resultCount} 条`);
            if (r.sampleImage) {
                console.log(`     图片: ${r.sampleImage.substring(0, 60)}...`);
            }
            if (r.error) {
                console.log(`     错误: ${r.error}`);
            }
        }
    }
    // 输出详细 JSON
    console.log('\n\n═══════════════════════════════════════════════════════════════');
    console.log('                        详细结果 JSON');
    console.log('═══════════════════════════════════════════════════════════════\n');
    console.log(JSON.stringify(results, null, 2));
}
runTests().catch(console.error);
//# sourceMappingURL=test-firecrawl-sources.js.map