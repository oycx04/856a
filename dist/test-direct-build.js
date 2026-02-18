"use strict";
/**
 * 直接测试 buildGlobalScanTab 方法
 */
Object.defineProperty(exports, "__esModule", { value: true });
const responses_1 = require("./models/responses");
function buildGlobalScanTab(results) {
    console.log(`[buildGlobalScanTab] 输入 results: ${results.length} 条`);
    const inputWithImages = results.filter(r => r.imageUrl && r.imageUrl.length > 0).length;
    console.log(`[buildGlobalScanTab] 输入中有图片: ${inputWithImages} 条`);
    if (results.length > 0) {
        console.log(`[buildGlobalScanTab] 第一个结果:`);
        console.log(`  imageUrl: "${results[0].imageUrl}"`);
        console.log(`  imageUrl length: ${results[0].imageUrl?.length || 0}`);
    }
    const items = results.map(r => {
        const riskLevel = (0, responses_1.calculateRiskLevel)(r.similarity);
        const riskLabel = (0, responses_1.getRiskLabel)(r.similarity);
        let imageUrl = r.imageUrl && r.imageUrl.trim().length > 0 ? r.imageUrl : '';
        let imageReason = '';
        if (!imageUrl) {
            imageReason = '无法获取图片';
        }
        return {
            platform: r.platform,
            title: r.title,
            product_url: r.url,
            image_url: imageUrl,
            image_unavailable_reason: imageReason || undefined,
            risk_tags: r.similarity >= 40 ? [{
                    label: riskLabel,
                    color: riskLevel === 'CRITICAL' ? 'purple' : 'orange',
                    icon: 'flag',
                }] : [],
        };
    });
    const withImages = items.filter(i => i.image_url && i.image_url.length > 0).length;
    console.log(`[buildGlobalScanTab] 输出 items: ${items.length} 条, 有图片: ${withImages} 条`);
    return {
        tab_label: `全网扫描 (${items.length})`,
        items,
    };
}
// 测试数据
const testResults = [
    {
        source: 'Amazon US',
        platform: 'Amazon',
        url: 'https://www.amazon.com/test',
        title: 'Test Product',
        imageUrl: 'https://m.media-amazon.com/images/I/11MG1+bJMLL.jpg',
        similarity: 80,
        isStockSite: false,
        isBrandSite: false,
    },
    {
        source: 'Amazon UK',
        platform: 'Amazon',
        url: 'https://www.amazon.co.uk/test',
        title: 'Test Product 2',
        imageUrl: '', // 空图片
        similarity: 70,
        isStockSite: false,
        isBrandSite: false,
    },
];
console.log('测试 buildGlobalScanTab:\n');
const result = buildGlobalScanTab(testResults);
console.log('\n=== 结果 ===');
console.log(`items 数量: ${result.items.length}`);
for (const item of result.items) {
    console.log(`  ${item.platform}: image_url="${item.image_url || '(空)'}", reason="${item.image_unavailable_reason || '(无)'}"`);
}
//# sourceMappingURL=test-direct-build.js.map