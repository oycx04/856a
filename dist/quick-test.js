"use strict";
/**
 * 快速测试脚本 - 测试单个模块的完整 JSON 输出
 */
Object.defineProperty(exports, "__esModule", { value: true });
const seedLayer_1 = require("./services/seedLayer");
const copyrightModule_1 = require("./modules/copyrightModule");
const policyModule_1 = require("./modules/policyModule");
async function quickTest() {
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║     快速模块测试                                           ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    const testUrl = 'https://www.amazon.com/JBL-Tune-670NC-Cancelling-Headphones/dp/B0CTP1HNWF';
    try {
        // 1. Seed Layer
        console.log('📥 Step 1: Seed Layer...');
        const seedResult = await seedLayer_1.seedLayer.processUrl(testUrl);
        console.log(`   状态: ${seedResult.status}`);
        console.log(`   标题: ${seedResult.textFeatures?.title?.substring(0, 50)}...`);
        // 2. 测试版权模块 (检查图片 URL)
        console.log('\n©️ Step 2: 版权模块测试...');
        const copyrightResult = await copyrightModule_1.copyrightModule.analyze(seedResult);
        console.log(`   状态: ${copyrightResult.status}`);
        console.log(`   全网扫描结果: ${copyrightResult.data.tabs.global_scan.items.length} 条`);
        // 检查图片 URL
        const itemsWithImages = copyrightResult.data.tabs.global_scan.items.filter(i => i.image_url && i.image_url.length > 0);
        console.log(`   有图片的结果: ${itemsWithImages.length} 条`);
        if (itemsWithImages.length > 0) {
            console.log(`   示例图片: ${itemsWithImages[0].image_url.substring(0, 60)}...`);
        }
        // 3. 测试政策模块
        console.log('\n📜 Step 3: 政策模块测试...');
        const policyResult = await policyModule_1.policyModule.analyze(seedResult);
        console.log(`   状态: ${policyResult.status}`);
        console.log(`   风险特征: ${policyResult.data.risk_features.length} 项`);
        console.log(`   合规概览行数: ${policyResult.data.compliance_overview.rows.length}`);
        console.log(`   违规详情平台数: ${Object.keys(policyResult.data.violation_details).length}`);
        // 输出政策风险特征
        if (policyResult.data.risk_features.length > 0) {
            console.log('\n   风险特征详情:');
            for (const feature of policyResult.data.risk_features.slice(0, 3)) {
                console.log(`   - ${feature.feature_name}: ${feature.relevance_level}`);
            }
        }
        // 输出违规详情
        if (Object.keys(policyResult.data.violation_details).length > 0) {
            console.log('\n   违规详情:');
            for (const [platform, violations] of Object.entries(policyResult.data.violation_details)) {
                console.log(`   - ${platform}: ${violations.length} 个国家`);
            }
        }
        // 4. 输出完整 JSON 示例
        console.log('\n\n═══════════════════════════════════════════════════════════════');
        console.log('                    版权模块完整 JSON 示例');
        console.log('═══════════════════════════════════════════════════════════════\n');
        console.log(JSON.stringify(copyrightResult, null, 2).substring(0, 3000) + '...');
        console.log('\n\n═══════════════════════════════════════════════════════════════');
        console.log('                    政策模块完整 JSON 示例');
        console.log('═══════════════════════════════════════════════════════════════\n');
        console.log(JSON.stringify(policyResult, null, 2).substring(0, 3000) + '...');
    }
    catch (error) {
        console.error('测试失败:', error);
    }
}
quickTest().catch(console.error);
//# sourceMappingURL=quick-test.js.map