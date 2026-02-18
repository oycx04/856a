"use strict";
/**
 * 完整端到端测试脚本
 * 输入：商品详情 URL
 * 输出：所有模块的标准 JSON 结构
 *
 * 使用真实的 Firecrawl + Gemini 数据
 */
Object.defineProperty(exports, "__esModule", { value: true });
const seedLayer_1 = require("./services/seedLayer");
const patentModule_1 = require("./modules/patentModule");
const trademarkModule_1 = require("./modules/trademarkModule");
const policyModule_1 = require("./modules/policyModule");
const copyrightModule_1 = require("./modules/copyrightModule");
const radarModule_1 = require("./modules/radarModule");
// 测试用的商品 URL - 可以替换为任意电商商品详情页
const TEST_PRODUCT_URL = process.argv[2] || 'https://www.amazon.com/dp/B0C1XG7GQN';
/**
 * 将模块响应转换为 ModuleResult 格式（供雷达模块使用）
 */
function convertToModuleResult(moduleType, result) {
    let riskScore = 0;
    let riskLevel = 'safe';
    if (moduleType === 'patent') {
        const patentRes = result;
        const maxSimilarity = Math.max(...patentRes.data.results.map(r => r.detail_view.visual_comparison.similarity_score), 0);
        riskScore = maxSimilarity;
        riskLevel = maxSimilarity >= 70 ? 'high' : maxSimilarity >= 40 ? 'medium' : 'low';
    }
    else if (moduleType === 'trademark') {
        const tmRes = result;
        const flaggedCount = tmRes.data.results.filter(r => r.card_view.risk_tag.is_flagged).length;
        riskScore = Math.min(flaggedCount * 20, 100);
        riskLevel = flaggedCount > 0 ? 'high' : 'safe';
    }
    else if (moduleType === 'policy') {
        const policyRes = result;
        const criticalCount = policyRes.data.risk_features.filter(f => f.relevance_level === 'CRITICAL').length;
        const highCount = policyRes.data.risk_features.filter(f => f.relevance_level === 'HIGH').length;
        riskScore = Math.min(criticalCount * 30 + highCount * 15, 100);
        riskLevel = criticalCount > 0 ? 'high' : highCount > 0 ? 'medium' : 'safe';
    }
    else if (moduleType === 'copyright') {
        const copyRes = result;
        const level = copyRes.data.analysis_report.risk_level;
        riskScore = level === 'CRITICAL' ? 85 : level === 'HIGH' ? 60 : level === 'MEDIUM' ? 40 : 20;
        riskLevel = level === 'CRITICAL' || level === 'HIGH' ? 'high' : level === 'MEDIUM' ? 'medium' : 'safe';
    }
    return {
        moduleType: moduleType,
        status: 'success',
        riskLevel,
        riskScore,
    };
}
async function runFullDetection(productUrl) {
    const startTime = Date.now();
    const taskId = `test-${Date.now()}`;
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║     跨境合规检测引擎 - 完整端到端测试                      ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
    console.log(`\n📦 输入 URL: ${productUrl}`);
    console.log(`🔑 任务 ID: ${taskId}`);
    console.log(`⏰ 开始时间: ${new Date().toISOString()}\n`);
    // Step 1: Seed Layer - 使用 Firecrawl 爬取并提取特征
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📥 Step 1: Seed Layer - 爬取商品页面并提取特征');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    const seedResult = await seedLayer_1.seedLayer.processUrl(productUrl, {
        extractImages: true,
        maxImages: 5,
        timeout: 60000,
    });
    console.log(`   状态: ${seedResult.status}`);
    if (seedResult.textFeatures) {
        console.log(`   标题: ${seedResult.textFeatures.title?.substring(0, 60)}...`);
        console.log(`   品牌: ${seedResult.textFeatures.brand || '未检测到'}`);
        console.log(`   关键词: ${seedResult.textFeatures.keywords?.slice(0, 5).join(', ')}`);
    }
    if (seedResult.visualFeatures) {
        console.log(`   视觉特征: ${seedResult.visualFeatures.shapes?.length || 0} 形状, ${seedResult.visualFeatures.colors?.length || 0} 颜色`);
    }
    if (seedResult.productInfo) {
        console.log(`   平台: ${seedResult.productInfo.platform}`);
        console.log(`   类别: ${seedResult.productInfo.category}`);
    }
    if (seedResult.status === 'failed') {
        throw new Error(`Seed Layer 失败: ${seedResult.errors?.join(', ')}`);
    }
    // Step 2: 并行执行所有检测模块
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🔍 Step 2: 并行执行所有检测模块');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    const platform = seedResult.productInfo?.platform || 'amazon';
    // 并行执行所有模块
    console.log('   ⏳ 正在并行执行: 专利检测、商标检测、政策检测、版权检测...\n');
    const [patentResult, trademarkResult, policyResult, copyrightResult] = await Promise.all([
        patentModule_1.patentModule.analyze(seedResult).catch(err => {
            console.log(`   ⚠️ 专利模块错误: ${err.message}`);
            return createDefaultPatentResult();
        }),
        trademarkModule_1.trademarkModule.analyze(seedResult).catch(err => {
            console.log(`   ⚠️ 商标模块错误: ${err.message}`);
            return createDefaultTrademarkResult();
        }),
        policyModule_1.policyModule.analyze(seedResult, platform).catch(err => {
            console.log(`   ⚠️ 政策模块错误: ${err.message}`);
            return createDefaultPolicyResult();
        }),
        copyrightModule_1.copyrightModule.analyze(seedResult).catch(err => {
            console.log(`   ⚠️ 版权模块错误: ${err.message}`);
            return createDefaultCopyrightResult();
        }),
    ]);
    console.log(`   ✅ 专利检测完成: ${patentResult.data.results.length} 个结果`);
    console.log(`   ✅ 商标检测完成: ${trademarkResult.data.results.length} 个结果`);
    console.log(`   ✅ 政策检测完成: ${policyResult.data.risk_features.length} 个风险特征`);
    console.log(`   ✅ 版权检测完成: ${copyrightResult.data.analysis_report.similar_count} 个相似来源`);
    // Step 3: 雷达聚合
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 Step 3: 雷达聚合 - 综合风险评估');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    const moduleResultsForRadar = new Map();
    moduleResultsForRadar.set('patent', convertToModuleResult('patent', patentResult));
    moduleResultsForRadar.set('trademark', convertToModuleResult('trademark', trademarkResult));
    moduleResultsForRadar.set('policy', convertToModuleResult('policy', policyResult));
    moduleResultsForRadar.set('copyright', convertToModuleResult('copyright', copyrightResult));
    const radarResult = await radarModule_1.radarModule.analyze(seedResult, moduleResultsForRadar);
    console.log(`   综合风险等级: ${radarResult.overallRisk}`);
    console.log(`   综合风险分数: ${radarResult.overallScore}`);
    console.log(`   TRO 命中: ${radarResult.troHit ? '是 ⚠️' : '否 ✅'}`);
    console.log(`\n   雷达图数据:`);
    radarResult.radarData.dimensions.forEach((dim, i) => {
        const value = radarResult.radarData.values[i];
        const bar = '█'.repeat(Math.floor(value / 10)) + '░'.repeat(10 - Math.floor(value / 10));
        console.log(`     ${dim.padEnd(12)}: ${bar} ${value}`);
    });
    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;
    // 构建完整结果
    const fullResult = {
        meta: {
            taskId,
            inputUrl: productUrl,
            processedAt: new Date().toISOString(),
            processingTimeMs,
        },
        seedData: {
            textFeatures: seedResult.textFeatures,
            visualFeatures: seedResult.visualFeatures,
            productInfo: seedResult.productInfo,
        },
        modules: {
            radar: radarResult,
            patent: patentResult,
            trademark: trademarkResult,
            policy: policyResult,
            copyright: copyrightResult,
        },
    };
    return fullResult;
}
// 默认结果创建函数
function createDefaultPatentResult() {
    return {
        module: 'patent_detection',
        status: 'completed',
        data: {
            dashboard: {
                stats: { valid_count: 0, expired_count: 0 },
                filters: { loc_categories: [], jurisdictions: [] },
            },
            results: [],
        },
    };
}
function createDefaultTrademarkResult() {
    return {
        module: 'graphic_trademark_detection',
        status: 'completed',
        data: {
            user_context: {
                original_image: '',
                crop_image: '',
                detected_text: '',
                detected_class: '',
                search_query_used: '',
            },
            filters: { status: [], nice_class: [], jurisdiction: [] },
            results: [],
        },
    };
}
function createDefaultPolicyResult() {
    return {
        module: 'policy_detection',
        status: 'completed',
        data: {
            user_context: {
                product_image: '',
                risk_badge: '低风险',
                product_title_en: '',
                product_desc_full: '',
            },
            risk_features: [],
            compliance_overview: { headers: [], rows: [] },
            violation_details: {},
        },
    };
}
function createDefaultCopyrightResult() {
    return {
        module: 'copyright_detection',
        status: 'completed',
        data: {
            analysis_report: {
                ip_name: '',
                risk_level: 'LOW',
                summary_text: '',
                reference_links: [],
                similar_count: 0,
            },
            tabs: {
                active_tab: 'global_scan',
                ai_tro_match: {
                    tab_label: '睿观AI检测',
                    risk_label: '低风险',
                    description: '',
                    similar_items: [],
                },
                global_scan: {
                    tab_label: '全网扫描 (0)',
                    items: [],
                },
            },
        },
    };
}
// 主函数
async function main() {
    try {
        const result = await runFullDetection(TEST_PRODUCT_URL);
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📋 完整 JSON 输出');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        // 输出完整 JSON
        console.log(JSON.stringify(result, null, 2));
        console.log('\n╔════════════════════════════════════════════════════════════╗');
        console.log('║                    测试完成                                ║');
        console.log('╚════════════════════════════════════════════════════════════╝');
        console.log(`\n⏱️  总耗时: ${result.meta.processingTimeMs}ms`);
        console.log(`📊 专利结果: ${result.modules.patent.data.results.length} 条`);
        console.log(`🏷️  商标结果: ${result.modules.trademark.data.results.length} 条`);
        console.log(`📜 政策风险: ${result.modules.policy.data.risk_features.length} 项`);
        console.log(`©️  版权来源: ${result.modules.copyright.data.analysis_report.similar_count} 条`);
        console.log(`🎯 综合风险: ${result.modules.radar.overallRisk} (${result.modules.radar.overallScore}分)\n`);
    }
    catch (error) {
        console.error('\n❌ 测试失败:', error);
        process.exit(1);
    }
}
main();
//# sourceMappingURL=full-test.js.map