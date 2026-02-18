"use strict";
/**
 * 完整测试 copyrightModule.analyze 流程
 * 检查图片 URL 在哪里丢失
 */
Object.defineProperty(exports, "__esModule", { value: true });
const copyrightModule_1 = require("./modules/copyrightModule");
async function main() {
    console.log('完整测试 copyrightModule.analyze:\n');
    const mockSeedResult = {
        textFeatures: {
            title: 'JBL Tune 670NC Wireless Headphones',
            brand: 'JBL',
            keywords: ['jbl', 'tune', '670nc', 'headphones', 'wireless'],
            description: 'JBL Tune 670NC Wireless Headphones with Active Noise Cancelling',
            price: null,
            rawText: '',
        },
        visualFeatures: {
            colors: [{ name: 'black', hex: '#000000', percentage: 60 }],
            shapes: ['oval', 'curve'],
            designElements: ['headband', 'ear cushion', 'logo'],
            textContent: [],
            logos: [],
            imageHash: '',
        },
        productInfo: null,
        status: 'success',
    };
    console.log('开始分析...\n');
    const result = await copyrightModule_1.copyrightModule.analyze(mockSeedResult);
    // 直接打印 globalScanResults
    console.log('\n=== 直接检查 result.data.tabs.global_scan ===');
    const globalScan = result.data.tabs.global_scan;
    console.log(`items 数量: ${globalScan.items.length}`);
    if (globalScan.items.length > 0) {
        console.log(`第一个 item:`);
        console.log(JSON.stringify(globalScan.items[0], null, 2));
    }
    console.log('\n=== 分析结果 ===');
    console.log(`状态: ${result.status}`);
    console.log(`模块: ${result.module}`);
    console.log(`\n全网扫描结果: ${globalScan.items.length} 条`);
    // 统计图片情况
    const withImages = globalScan.items.filter(i => i.image_url && i.image_url.length > 0);
    const withoutImages = globalScan.items.filter(i => !i.image_url || i.image_url.length === 0);
    console.log(`有图片: ${withImages.length} 条`);
    console.log(`无图片: ${withoutImages.length} 条`);
    // 显示前 10 个结果
    console.log('\n前 10 个结果:');
    for (let i = 0; i < Math.min(10, globalScan.items.length); i++) {
        const item = globalScan.items[i];
        const imgStatus = item.image_url ? `✅ ${item.image_url.substring(0, 60)}...` : `❌ ${item.image_unavailable_reason || '无原因'}`;
        console.log(`  ${i + 1}. ${item.platform}: ${imgStatus}`);
    }
    // 显示无图片的结果
    if (withoutImages.length > 0) {
        console.log('\n无图片的结果:');
        for (const item of withoutImages.slice(0, 5)) {
            console.log(`  - ${item.platform}: ${item.title?.substring(0, 50)}`);
            console.log(`    URL: ${item.product_url}`);
            console.log(`    原因: ${item.image_unavailable_reason || '未知'}`);
        }
    }
}
main().catch(console.error);
//# sourceMappingURL=test-copyright-full.js.map