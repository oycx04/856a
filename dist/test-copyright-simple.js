"use strict";
/**
 * 简单测试版权模块的图片 URL 输出
 */
Object.defineProperty(exports, "__esModule", { value: true });
const copyrightModule_1 = require("./modules/copyrightModule");
async function testCopyright() {
    console.log('测试版权模块图片 URL 输出:\n');
    // 创建模拟的 SeedResult
    const mockSeedResult = {
        status: 'success',
        mainImageUrl: 'https://example.com/product.jpg',
        textFeatures: {
            title: 'JBL Tune 670NC Wireless Headphones',
            description: 'Adaptive Noise Cancelling wireless on-ear headphones',
            rawText: 'JBL Tune 670NC wireless headphones with noise cancelling',
            keywords: ['jbl', 'tune', '670nc', 'wireless', 'headphones'],
            brand: 'JBL',
            price: null,
            bulletPoints: [],
        },
        visualFeatures: {
            colors: [{ name: 'black', hex: '#000000', percentage: 80 }],
            shapes: ['oval', 'curved'],
            designElements: ['headband', 'ear cups'],
            textContent: ['JBL'],
            visualDescGeneral: 'Black wireless headphones',
            visualDescPatent: 'Over-ear headphones with padded ear cups',
            logos: [],
            imageHash: '',
        },
        productInfo: {
            platform: 'amazon',
            category: 'Electronics',
            name: 'JBL Tune 670NC',
            brand: 'JBL',
            price: null,
            images: [],
        },
        errors: [],
    };
    try {
        const result = await copyrightModule_1.copyrightModule.analyze(mockSeedResult);
        console.log(`状态: ${result.status}`);
        console.log(`全网扫描结果: ${result.data.tabs.global_scan.items.length} 条`);
        // 检查图片 URL
        const itemsWithImages = result.data.tabs.global_scan.items.filter(i => i.image_url && i.image_url.length > 0);
        const itemsWithReasons = result.data.tabs.global_scan.items.filter(i => i.image_unavailable_reason);
        console.log(`有图片的结果: ${itemsWithImages.length} 条`);
        console.log(`有原因说明的结果: ${itemsWithReasons.length} 条`);
        // 输出前 10 个结果的图片 URL 和原因
        console.log('\n前 10 个结果:');
        for (const item of result.data.tabs.global_scan.items.slice(0, 10)) {
            console.log(`  平台: ${item.platform}`);
            console.log(`  URL: ${item.product_url.substring(0, 60)}...`);
            console.log(`  图片: ${item.image_url ? item.image_url.substring(0, 60) + '...' : '(空)'}`);
            if (item.image_unavailable_reason) {
                console.log(`  原因: ${item.image_unavailable_reason}`);
            }
            console.log('  ---');
        }
    }
    catch (error) {
        console.error('测试失败:', error);
    }
}
testCopyright().catch(console.error);
//# sourceMappingURL=test-copyright-simple.js.map