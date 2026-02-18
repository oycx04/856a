"use strict";
/**
 * 综合模块测试脚本
 * 测试所有模块的 JSON 输出是否符合 .md 规范文档 (393-1439行)
 *
 * 测试内容：
 * 1. 外观专利检测 (PatentDetectionResponse)
 * 2. 发明专利检测 (InventionPatentDetectionResponse)
 * 3. 图形商标检测 (GraphicTrademarkDetectionResponse)
 * 4. 文字商标检测 (TextTrademarkDetectionResponse)
 * 5. 政策检测 (PolicyDetectionResponse)
 * 6. 版权检测 (CopyrightDetectionResponse)
 */
Object.defineProperty(exports, "__esModule", { value: true });
const patentModule_1 = require("./modules/patentModule");
const trademarkModule_1 = require("./modules/trademarkModule");
const policyModule_1 = require("./modules/policyModule");
const copyrightModule_1 = require("./modules/copyrightModule");
// 模拟的 SeedResult 数据 (JBL 耳机)
const mockSeedResult = {
    status: 'success',
    mainImageUrl: 'https://m.media-amazon.com/images/I/61kFL7ywsZS._AC_SL1500_.jpg',
    textFeatures: {
        title: 'JBL Tune 670NC - Adaptive Noise Cancelling with Smart Ambient Wireless On-Ear Headphones',
        brand: 'JBL',
        description: 'Adaptive Noise Cancelling with Smart Ambient. Bluetooth 5.3 with LE Audio. Up to 70H Battery Life. USB-C Charging Cable included.',
        keywords: ['JBL', 'headphones', 'wireless', 'noise cancelling', 'bluetooth', 'battery'],
        price: { amount: 79.95, currency: 'USD', formatted: '$79.95' },
        rawText: 'JBL Tune 670NC wireless headphones with adaptive noise cancelling...',
        bulletPoints: [
            'Adaptive Noise Cancelling with Smart Ambient',
            'Bluetooth 5.3 with LE Audio',
            'Up to 70H Battery Life',
            'USB-C Charging Cable',
        ],
    },
    visualFeatures: {
        shapes: ['over-ear', 'headband', 'ear cups'],
        colors: [
            { name: 'blue', hex: '#0066CC', percentage: 60 },
            { name: 'black', hex: '#000000', percentage: 30 },
        ],
        designElements: ['folding hinge', 'padded headband', 'soft ear cushions'],
        textContent: ['JBL'],
        logos: [{ text: 'JBL', confidence: 0.95 }],
        imageHash: 'abc123',
        logoText: 'JBL',
        visualDescGeneral: 'Blue wireless headphones with folding design',
        visualDescPatent: 'Over-ear headphone with hexagonal ear cup design',
    },
    productInfo: {
        name: 'JBL Tune 670NC',
        platform: 'amazon',
        category: 'electronics',
        brand: 'JBL',
        price: { amount: 79.95, currency: 'USD', formatted: '$79.95' },
        images: ['https://m.media-amazon.com/images/I/61kFL7ywsZS._AC_SL1500_.jpg'],
    },
};
// 检查字段是否存在且有值
function checkField(obj, path, expectedType) {
    const parts = path.split('.');
    let current = obj;
    for (const part of parts) {
        if (current === null || current === undefined) {
            return { field: path, expected: expectedType, actual: 'undefined', status: 'MISSING', reason: `路径 ${path} 中 ${part} 不存在` };
        }
        if (typeof current === 'object' && current !== null) {
            current = current[part];
        }
        else {
            return { field: path, expected: expectedType, actual: typeof current, status: 'MISSING', reason: `${part} 不是对象` };
        }
    }
    if (current === null || current === undefined) {
        return { field: path, expected: expectedType, actual: 'undefined', status: 'MISSING' };
    }
    if (current === '' || (Array.isArray(current) && current.length === 0)) {
        return { field: path, expected: expectedType, actual: '(空)', status: 'EMPTY', reason: '字段为空' };
    }
    const actualType = Array.isArray(current) ? 'array' : typeof current;
    if (expectedType !== 'any' && actualType !== expectedType && !(expectedType === 'array' && Array.isArray(current))) {
        return { field: path, expected: expectedType, actual: actualType, status: 'MISMATCH' };
    }
    return { field: path, expected: expectedType, actual: JSON.stringify(current).substring(0, 50), status: 'OK' };
}
// 打印检查结果
function printResults(moduleName, results) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`模块: ${moduleName}`);
    console.log('='.repeat(60));
    const ok = results.filter(r => r.status === 'OK').length;
    const empty = results.filter(r => r.status === 'EMPTY').length;
    const missing = results.filter(r => r.status === 'MISSING').length;
    const mismatch = results.filter(r => r.status === 'MISMATCH').length;
    console.log(`统计: ✅ OK: ${ok} | ⚠️ EMPTY: ${empty} | ❌ MISSING: ${missing} | 🔴 MISMATCH: ${mismatch}`);
    console.log('-'.repeat(60));
    for (const r of results) {
        const icon = r.status === 'OK' ? '✅' : r.status === 'EMPTY' ? '⚠️' : r.status === 'MISSING' ? '❌' : '🔴';
        console.log(`${icon} ${r.field}`);
        if (r.status !== 'OK') {
            console.log(`   期望: ${r.expected}, 实际: ${r.actual}`);
            if (r.reason)
                console.log(`   原因: ${r.reason}`);
        }
    }
}
// ============================================================
// 专利检测模块测试
// ============================================================
async function testPatentModule() {
    console.log('\n[测试] 专利检测模块...');
    const results = [];
    try {
        const response = await patentModule_1.patentModule.analyze(mockSeedResult);
        // 检查顶层字段
        results.push(checkField(response, 'module', 'string'));
        results.push(checkField(response, 'status', 'string'));
        results.push(checkField(response, 'data', 'object'));
        // 检查 dashboard
        results.push(checkField(response, 'data.dashboard', 'object'));
        results.push(checkField(response, 'data.dashboard.stats', 'object'));
        results.push(checkField(response, 'data.dashboard.stats.valid_count', 'number'));
        results.push(checkField(response, 'data.dashboard.stats.expired_count', 'number'));
        results.push(checkField(response, 'data.dashboard.filters', 'object'));
        results.push(checkField(response, 'data.dashboard.filters.loc_categories', 'array'));
        results.push(checkField(response, 'data.dashboard.filters.jurisdictions', 'array'));
        // 检查 results 数组
        results.push(checkField(response, 'data.results', 'array'));
        if (response.data.results.length > 0) {
            const firstResult = response.data.results[0];
            // 检查 card_view (列表态)
            results.push(checkField(firstResult, 'card_view', 'object'));
            results.push(checkField(firstResult, 'card_view.id', 'string'));
            results.push(checkField(firstResult, 'card_view.title_en', 'string'));
            results.push(checkField(firstResult, 'card_view.title_cn', 'string'));
            results.push(checkField(firstResult, 'card_view.patent_no', 'string'));
            results.push(checkField(firstResult, 'card_view.country_code', 'string'));
            results.push(checkField(firstResult, 'card_view.country_name', 'string'));
            results.push(checkField(firstResult, 'card_view.thumbnail_url', 'string'));
            results.push(checkField(firstResult, 'card_view.risk_tags', 'array'));
            // 检查 thumbnail_unavailable_reason (当图片为空时)
            if (!firstResult.card_view.thumbnail_url) {
                results.push(checkField(firstResult, 'card_view.thumbnail_unavailable_reason', 'string'));
            }
            // 检查 detail_view (详情态)
            results.push(checkField(firstResult, 'detail_view', 'object'));
            results.push(checkField(firstResult, 'detail_view.status_badge', 'object'));
            results.push(checkField(firstResult, 'detail_view.status_badge.label', 'string'));
            results.push(checkField(firstResult, 'detail_view.status_badge.color', 'string'));
            // 检查 visual_comparison
            results.push(checkField(firstResult, 'detail_view.visual_comparison', 'object'));
            results.push(checkField(firstResult, 'detail_view.visual_comparison.user_upload_crop', 'string'));
            results.push(checkField(firstResult, 'detail_view.visual_comparison.patent_drawing', 'string'));
            results.push(checkField(firstResult, 'detail_view.visual_comparison.similarity_score', 'number'));
            // 检查 timeline
            results.push(checkField(firstResult, 'detail_view.timeline', 'array'));
            // 检查 classification_info
            results.push(checkField(firstResult, 'detail_view.classification_info', 'object'));
            results.push(checkField(firstResult, 'detail_view.classification_info.type', 'string'));
            results.push(checkField(firstResult, 'detail_view.classification_info.jurisdiction', 'string'));
            results.push(checkField(firstResult, 'detail_view.classification_info.class_code', 'string'));
            results.push(checkField(firstResult, 'detail_view.classification_info.class_desc', 'string'));
            results.push(checkField(firstResult, 'detail_view.classification_info.sub_class_desc', 'string'));
            // 检查 people
            results.push(checkField(firstResult, 'detail_view.people', 'object'));
            results.push(checkField(firstResult, 'detail_view.people.assignee', 'array'));
            results.push(checkField(firstResult, 'detail_view.people.applicant', 'array'));
            // 检查 all_drawings
            results.push(checkField(firstResult, 'detail_view.all_drawings', 'array'));
            // 检查 all_drawings_unavailable_reason (当图片为空时)
            if (firstResult.detail_view.all_drawings.length === 0) {
                results.push(checkField(firstResult, 'detail_view.all_drawings_unavailable_reason', 'string'));
            }
        }
        else {
            results.push({ field: 'data.results', expected: 'array with items', actual: '空数组', status: 'EMPTY', reason: '没有搜索到专利结果' });
        }
    }
    catch (error) {
        results.push({ field: 'module', expected: 'success', actual: 'error', status: 'MISSING', reason: String(error) });
    }
    return results;
}
// ============================================================
// 图形商标检测模块测试
// ============================================================
async function testGraphicTrademarkModule() {
    console.log('\n[测试] 图形商标检测模块...');
    const results = [];
    try {
        const response = await trademarkModule_1.trademarkModule.analyzeGraphic(mockSeedResult);
        // 检查顶层字段
        results.push(checkField(response, 'module', 'string'));
        results.push(checkField(response, 'status', 'string'));
        results.push(checkField(response, 'data', 'object'));
        // 检查 user_context
        results.push(checkField(response, 'data.user_context', 'object'));
        results.push(checkField(response, 'data.user_context.original_image', 'string'));
        results.push(checkField(response, 'data.user_context.crop_image', 'string'));
        results.push(checkField(response, 'data.user_context.detected_text', 'string'));
        results.push(checkField(response, 'data.user_context.detected_class', 'string'));
        results.push(checkField(response, 'data.user_context.search_query_used', 'string'));
        // 检查 filters
        results.push(checkField(response, 'data.filters', 'object'));
        results.push(checkField(response, 'data.filters.status', 'array'));
        results.push(checkField(response, 'data.filters.nice_class', 'array'));
        results.push(checkField(response, 'data.filters.jurisdiction', 'array'));
        // 检查 results 数组
        results.push(checkField(response, 'data.results', 'array'));
        if (response.data.results.length > 0) {
            const firstResult = response.data.results[0];
            // 检查 card_view
            results.push(checkField(firstResult, 'card_view', 'object'));
            results.push(checkField(firstResult, 'card_view.id', 'string'));
            results.push(checkField(firstResult, 'card_view.brand_name', 'string'));
            results.push(checkField(firstResult, 'card_view.logo_url', 'string'));
            results.push(checkField(firstResult, 'card_view.owner', 'string'));
            results.push(checkField(firstResult, 'card_view.reg_no', 'string'));
            results.push(checkField(firstResult, 'card_view.jurisdiction', 'object'));
            results.push(checkField(firstResult, 'card_view.jurisdiction.code', 'string'));
            results.push(checkField(firstResult, 'card_view.jurisdiction.name', 'string'));
            results.push(checkField(firstResult, 'card_view.jurisdiction.flag', 'string'));
            results.push(checkField(firstResult, 'card_view.risk_tag', 'object'));
            // 检查 detail_view
            results.push(checkField(firstResult, 'detail_view', 'object'));
            results.push(checkField(firstResult, 'detail_view.header', 'object'));
            results.push(checkField(firstResult, 'detail_view.intelligent_summary', 'object'));
            results.push(checkField(firstResult, 'detail_view.intelligent_summary.status_text', 'string'));
            results.push(checkField(firstResult, 'detail_view.intelligent_summary.items', 'array'));
            results.push(checkField(firstResult, 'detail_view.fields', 'array'));
            results.push(checkField(firstResult, 'detail_view.timeline', 'array'));
        }
        else {
            results.push({ field: 'data.results', expected: 'array with items', actual: '空数组', status: 'EMPTY', reason: '没有搜索到商标结果' });
        }
    }
    catch (error) {
        results.push({ field: 'module', expected: 'success', actual: 'error', status: 'MISSING', reason: String(error) });
    }
    return results;
}
// ============================================================
// 文字商标检测模块测试
// ============================================================
async function testTextTrademarkModule() {
    console.log('\n[测试] 文字商标检测模块...');
    const results = [];
    try {
        const response = await trademarkModule_1.trademarkModule.analyzeText(mockSeedResult);
        // 检查顶层字段
        results.push(checkField(response, 'module', 'string'));
        results.push(checkField(response, 'status', 'string'));
        results.push(checkField(response, 'data', 'object'));
        // 检查 user_context
        results.push(checkField(response, 'data.user_context', 'object'));
        results.push(checkField(response, 'data.user_context.full_text', 'string'));
        results.push(checkField(response, 'data.user_context.total_suggestions', 'number'));
        // 检查 sidebar_stats
        results.push(checkField(response, 'data.sidebar_stats', 'object'));
        results.push(checkField(response, 'data.sidebar_stats.high_risk', 'object'));
        results.push(checkField(response, 'data.sidebar_stats.high_risk.count', 'number'));
        results.push(checkField(response, 'data.sidebar_stats.high_risk.label', 'string'));
        results.push(checkField(response, 'data.sidebar_stats.high_risk.keywords', 'array'));
        results.push(checkField(response, 'data.sidebar_stats.medium_risk', 'object'));
        results.push(checkField(response, 'data.sidebar_stats.ignored', 'object'));
        // 检查 results 数组
        results.push(checkField(response, 'data.results', 'array'));
        if (response.data.results.length > 0) {
            const firstResult = response.data.results[0];
            results.push(checkField(firstResult, 'keyword', 'string'));
            results.push(checkField(firstResult, 'risk_level', 'string'));
            results.push(checkField(firstResult, 'risk_label', 'string'));
            results.push(checkField(firstResult, 'tags', 'array'));
            results.push(checkField(firstResult, 'text_indices', 'array'));
            results.push(checkField(firstResult, 'detail_view', 'object'));
            results.push(checkField(firstResult, 'detail_view.jurisdictions', 'array'));
            if (firstResult.detail_view.jurisdictions.length > 0) {
                const firstJurisdiction = firstResult.detail_view.jurisdictions[0];
                results.push(checkField(firstJurisdiction, 'region_code', 'string'));
                results.push(checkField(firstJurisdiction, 'region_name', 'string'));
                results.push(checkField(firstJurisdiction, 'flag', 'string'));
                results.push(checkField(firstJurisdiction, 'rights', 'array'));
                if (firstJurisdiction.rights.length > 0) {
                    const firstRight = firstJurisdiction.rights[0];
                    results.push(checkField(firstRight, 'owner', 'string'));
                    results.push(checkField(firstRight, 'is_tro', 'boolean'));
                    results.push(checkField(firstRight, 'reg_no', 'string'));
                    results.push(checkField(firstRight, 'status', 'string'));
                    results.push(checkField(firstRight, 'nice_classes', 'array'));
                }
            }
        }
        else {
            results.push({ field: 'data.results', expected: 'array with items', actual: '空数组', status: 'EMPTY', reason: '没有搜索到文字商标结果' });
        }
    }
    catch (error) {
        results.push({ field: 'module', expected: 'success', actual: 'error', status: 'MISSING', reason: String(error) });
    }
    return results;
}
// ============================================================
// 政策检测模块测试
// ============================================================
async function testPolicyModule() {
    console.log('\n[测试] 政策检测模块...');
    const results = [];
    try {
        const response = await policyModule_1.policyModule.analyze(mockSeedResult);
        // 检查顶层字段
        results.push(checkField(response, 'module', 'string'));
        results.push(checkField(response, 'status', 'string'));
        results.push(checkField(response, 'data', 'object'));
        // 检查 user_context
        results.push(checkField(response, 'data.user_context', 'object'));
        results.push(checkField(response, 'data.user_context.product_image', 'string'));
        results.push(checkField(response, 'data.user_context.risk_badge', 'string'));
        results.push(checkField(response, 'data.user_context.product_title_en', 'string'));
        results.push(checkField(response, 'data.user_context.product_desc_full', 'string'));
        // 检查 risk_features
        results.push(checkField(response, 'data.risk_features', 'array'));
        if (response.data.risk_features.length > 0) {
            const firstFeature = response.data.risk_features[0];
            results.push(checkField(firstFeature, 'feature_name', 'string'));
            results.push(checkField(firstFeature, 'relevance_text', 'string'));
            results.push(checkField(firstFeature, 'relevance_level', 'string'));
            results.push(checkField(firstFeature, 'reason', 'string'));
            results.push(checkField(firstFeature, 'suggestion', 'string'));
        }
        // 检查 compliance_overview
        results.push(checkField(response, 'data.compliance_overview', 'object'));
        results.push(checkField(response, 'data.compliance_overview.headers', 'array'));
        results.push(checkField(response, 'data.compliance_overview.rows', 'array'));
        if (response.data.compliance_overview.rows.length > 0) {
            const firstRow = response.data.compliance_overview.rows[0];
            results.push(checkField(firstRow, 'platform', 'string'));
            results.push(checkField(firstRow, 'restricted_countries', 'array'));
            results.push(checkField(firstRow, 'no_regulation_countries', 'array'));
        }
        // 检查 violation_details
        results.push(checkField(response, 'data.violation_details', 'object'));
        const platforms = Object.keys(response.data.violation_details);
        if (platforms.length > 0) {
            const firstPlatform = platforms[0];
            const violations = response.data.violation_details[firstPlatform];
            if (violations && violations.length > 0) {
                const firstViolation = violations[0];
                results.push(checkField(firstViolation, 'country', 'string'));
                results.push(checkField(firstViolation, 'policies', 'array'));
                if (firstViolation.policies.length > 0) {
                    const firstPolicy = firstViolation.policies[0];
                    results.push(checkField(firstPolicy, 'desc', 'string'));
                    results.push(checkField(firstPolicy, 'tag', 'string'));
                }
            }
        }
    }
    catch (error) {
        results.push({ field: 'module', expected: 'success', actual: 'error', status: 'MISSING', reason: String(error) });
    }
    return results;
}
// ============================================================
// 版权检测模块测试
// ============================================================
async function testCopyrightModule() {
    console.log('\n[测试] 版权检测模块...');
    const results = [];
    try {
        const response = await copyrightModule_1.copyrightModule.analyze(mockSeedResult);
        // 检查顶层字段
        results.push(checkField(response, 'module', 'string'));
        results.push(checkField(response, 'status', 'string'));
        results.push(checkField(response, 'data', 'object'));
        // 检查 analysis_report
        results.push(checkField(response, 'data.analysis_report', 'object'));
        results.push(checkField(response, 'data.analysis_report.ip_name', 'string'));
        results.push(checkField(response, 'data.analysis_report.risk_level', 'string'));
        results.push(checkField(response, 'data.analysis_report.summary_text', 'string'));
        results.push(checkField(response, 'data.analysis_report.reference_links', 'array'));
        results.push(checkField(response, 'data.analysis_report.similar_count', 'number'));
        // 检查 tabs
        results.push(checkField(response, 'data.tabs', 'object'));
        results.push(checkField(response, 'data.tabs.active_tab', 'string'));
        // 检查 ai_tro_match tab
        results.push(checkField(response, 'data.tabs.ai_tro_match', 'object'));
        results.push(checkField(response, 'data.tabs.ai_tro_match.tab_label', 'string'));
        results.push(checkField(response, 'data.tabs.ai_tro_match.risk_label', 'string'));
        results.push(checkField(response, 'data.tabs.ai_tro_match.description', 'string'));
        results.push(checkField(response, 'data.tabs.ai_tro_match.similar_items', 'array'));
        if (response.data.tabs.ai_tro_match.similar_items.length > 0) {
            const firstItem = response.data.tabs.ai_tro_match.similar_items[0];
            results.push(checkField(firstItem, 'id', 'string'));
            results.push(checkField(firstItem, 'image_url', 'string'));
            results.push(checkField(firstItem, 'copyright_owner', 'string'));
            results.push(checkField(firstItem, 'source_url', 'string'));
            results.push(checkField(firstItem, 'tag', 'string'));
        }
        // 检查 global_scan tab
        results.push(checkField(response, 'data.tabs.global_scan', 'object'));
        results.push(checkField(response, 'data.tabs.global_scan.tab_label', 'string'));
        results.push(checkField(response, 'data.tabs.global_scan.items', 'array'));
        if (response.data.tabs.global_scan.items.length > 0) {
            const firstItem = response.data.tabs.global_scan.items[0];
            results.push(checkField(firstItem, 'platform', 'string'));
            results.push(checkField(firstItem, 'title', 'string'));
            results.push(checkField(firstItem, 'product_url', 'string'));
            results.push(checkField(firstItem, 'image_url', 'string'));
            results.push(checkField(firstItem, 'risk_tags', 'array'));
            // 检查 image_unavailable_reason (当图片为空时)
            if (!firstItem.image_url) {
                results.push(checkField(firstItem, 'image_unavailable_reason', 'string'));
            }
            // 检查 all_images (可选)
            if (firstItem.all_images) {
                results.push(checkField(firstItem, 'all_images', 'array'));
            }
        }
        else {
            results.push({ field: 'data.tabs.global_scan.items', expected: 'array with items', actual: '空数组', status: 'EMPTY', reason: '没有搜索到版权结果' });
        }
    }
    catch (error) {
        results.push({ field: 'module', expected: 'success', actual: 'error', status: 'MISSING', reason: String(error) });
    }
    return results;
}
// ============================================================
// 主函数 - 运行所有测试
// ============================================================
async function main() {
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║     综合模块测试 - JSON 输出与 .md 规范文档对比            ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
    const allResults = [];
    // 测试专利模块
    try {
        const patentResults = await testPatentModule();
        allResults.push({ module: '专利检测 (Patent Detection)', results: patentResults });
        printResults('专利检测 (Patent Detection)', patentResults);
    }
    catch (error) {
        console.error('专利模块测试失败:', error);
    }
    // 测试图形商标模块
    try {
        const graphicTrademarkResults = await testGraphicTrademarkModule();
        allResults.push({ module: '图形商标检测 (Graphic Trademark)', results: graphicTrademarkResults });
        printResults('图形商标检测 (Graphic Trademark)', graphicTrademarkResults);
    }
    catch (error) {
        console.error('图形商标模块测试失败:', error);
    }
    // 测试文字商标模块
    try {
        const textTrademarkResults = await testTextTrademarkModule();
        allResults.push({ module: '文字商标检测 (Text Trademark)', results: textTrademarkResults });
        printResults('文字商标检测 (Text Trademark)', textTrademarkResults);
    }
    catch (error) {
        console.error('文字商标模块测试失败:', error);
    }
    // 测试政策模块
    try {
        const policyResults = await testPolicyModule();
        allResults.push({ module: '政策检测 (Policy Detection)', results: policyResults });
        printResults('政策检测 (Policy Detection)', policyResults);
    }
    catch (error) {
        console.error('政策模块测试失败:', error);
    }
    // 测试版权模块
    try {
        const copyrightResults = await testCopyrightModule();
        allResults.push({ module: '版权检测 (Copyright Detection)', results: copyrightResults });
        printResults('版权检测 (Copyright Detection)', copyrightResults);
    }
    catch (error) {
        console.error('版权模块测试失败:', error);
    }
    // 打印总结
    console.log('\n');
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║                        测试总结                            ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
    let totalOk = 0;
    let totalEmpty = 0;
    let totalMissing = 0;
    let totalMismatch = 0;
    for (const { module, results } of allResults) {
        const ok = results.filter(r => r.status === 'OK').length;
        const empty = results.filter(r => r.status === 'EMPTY').length;
        const missing = results.filter(r => r.status === 'MISSING').length;
        const mismatch = results.filter(r => r.status === 'MISMATCH').length;
        totalOk += ok;
        totalEmpty += empty;
        totalMissing += missing;
        totalMismatch += mismatch;
        const total = results.length;
        const passRate = total > 0 ? ((ok / total) * 100).toFixed(1) : '0.0';
        console.log(`${module}: ${passRate}% 通过 (${ok}/${total})`);
        if (empty > 0)
            console.log(`  ⚠️ 空字段: ${empty}`);
        if (missing > 0)
            console.log(`  ❌ 缺失字段: ${missing}`);
        if (mismatch > 0)
            console.log(`  🔴 类型不匹配: ${mismatch}`);
    }
    console.log('-'.repeat(60));
    const grandTotal = totalOk + totalEmpty + totalMissing + totalMismatch;
    const overallPassRate = grandTotal > 0 ? ((totalOk / grandTotal) * 100).toFixed(1) : '0.0';
    console.log(`总计: ${overallPassRate}% 通过 (${totalOk}/${grandTotal})`);
    console.log(`  ✅ OK: ${totalOk}`);
    console.log(`  ⚠️ EMPTY: ${totalEmpty}`);
    console.log(`  ❌ MISSING: ${totalMissing}`);
    console.log(`  🔴 MISMATCH: ${totalMismatch}`);
    // 列出所有空字段和缺失字段
    const issues = [];
    for (const { module, results } of allResults) {
        for (const r of results) {
            if (r.status !== 'OK') {
                issues.push({ module, field: r.field, status: r.status, reason: r.reason });
            }
        }
    }
    if (issues.length > 0) {
        console.log('\n');
        console.log('╔════════════════════════════════════════════════════════════╗');
        console.log('║                     需要修复的问题                         ║');
        console.log('╚════════════════════════════════════════════════════════════╝');
        for (const issue of issues) {
            const icon = issue.status === 'EMPTY' ? '⚠️' : issue.status === 'MISSING' ? '❌' : '🔴';
            console.log(`${icon} [${issue.module}] ${issue.field}`);
            if (issue.reason)
                console.log(`   原因: ${issue.reason}`);
        }
    }
}
// 运行测试
main().catch(console.error);
//# sourceMappingURL=test-full-modules.js.map