"use strict";
/**
 * 真实 SOP 测试脚本
 *
 * 测试完整的 Firecrawl + Gemini 流程
 * 输入：一个真实的电商产品 URL
 * 输出：每个模块的完整 JSON 输出（显示具体字段值，而非统计）
 *
 * 使用方法：
 * npx ts-node src/test-real-sop.ts [product_url]
 * npx ts-node src/test-real-sop.ts --json  # 输出完整 JSON
 *
 * 示例：
 * npx ts-node src/test-real-sop.ts "https://www.amazon.com/dp/B0CTQBCQPN"
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
const patentModule_1 = require("./modules/patentModule");
const trademarkModule_1 = require("./modules/trademarkModule");
const copyrightModule_1 = require("./modules/copyrightModule");
const policyModule_1 = require("./modules/policyModule");
const config_1 = require("./config");
const axios_1 = __importDefault(require("axios"));
// 默认测试 URL（瑜伽垫）
const DEFAULT_TEST_URL = 'https://www.amazon.com/-/zh/dp/B09LDF7HT5';
// 颜色输出
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
};
function log(color, ...args) {
    console.log(color, ...args, colors.reset);
}
function logSection(title) {
    console.log('\n' + '═'.repeat(70));
    log(colors.bright + colors.cyan, `  ${title}`);
    console.log('═'.repeat(70));
}
function logField(label, value, indent = 0) {
    const prefix = '  '.repeat(indent);
    if (value === undefined || value === null || value === '') {
        log(colors.yellow, `${prefix}${label}: (空)`);
    }
    else if (typeof value === 'object') {
        if (Array.isArray(value)) {
            if (value.length === 0) {
                log(colors.yellow, `${prefix}${label}: []`);
            }
            else {
                log(colors.green, `${prefix}${label}: [${value.length} 项]`);
                // 显示前 3 项
                value.slice(0, 3).forEach((item, idx) => {
                    if (typeof item === 'object') {
                        log(colors.blue, `${prefix}  [${idx}]:`);
                        Object.entries(item).forEach(([k, v]) => {
                            logField(k, v, indent + 2);
                        });
                    }
                    else {
                        log(colors.blue, `${prefix}  [${idx}]: ${String(item).substring(0, 80)}`);
                    }
                });
                if (value.length > 3) {
                    log(colors.blue, `${prefix}  ... 还有 ${value.length - 3} 项`);
                }
            }
        }
        else {
            log(colors.green, `${prefix}${label}:`);
            Object.entries(value).forEach(([k, v]) => {
                logField(k, v, indent + 1);
            });
        }
    }
    else {
        const strValue = String(value);
        if (strValue.length > 100) {
            log(colors.green, `${prefix}${label}: ${strValue.substring(0, 100)}...`);
        }
        else {
            log(colors.green, `${prefix}${label}: ${strValue}`);
        }
    }
}
/**
 * Step 1: 使用 Firecrawl 爬取产品页面
 */
async function scrapeProductPage(url) {
    logSection('Step 1: Firecrawl 爬取产品页面');
    log(colors.blue, `URL: ${url}`);
    const result = await firecrawlAdapter_1.firecrawlAdapter.scrape(url, {
        waitFor: 3000,
        timeout: 30000,
        extractImages: true,
    });
    if (!result.success) {
        throw new Error(`Firecrawl 爬取失败: ${result.error}`);
    }
    log(colors.green, `✅ 爬取成功`);
    logField('标题', result.title);
    logField('Markdown 长度', result.markdown?.length || 0);
    logField('提取图片数量', result.images?.length || 0);
    logField('主图 URL', result.mainImageUrl);
    logField('OG Image', result.ogImage);
    // 显示前 5 张图片
    if (result.images && result.images.length > 0) {
        log(colors.cyan, '\n提取的图片 URL (前5张):');
        result.images.slice(0, 5).forEach((img, i) => {
            log(colors.blue, `  [${i + 1}] ${img.substring(0, 80)}...`);
        });
    }
    return {
        markdown: result.markdown || '',
        images: result.images || [],
        title: result.title || '',
    };
}
/**
 * Step 2: 使用 Gemini 提取产品特征
 */
async function extractProductFeatures(markdown, images, title) {
    logSection('Step 2: Gemini 提取产品特征');
    const apiClient = axios_1.default.create({
        baseURL: config_1.config.gemini.baseUrl,
        timeout: 180000, // 增加到 180 秒
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config_1.config.gemini.apiKey}`,
        },
    });
    // 清理 markdown 内容，减少发送的数据量
    const cleanedMarkdown = cleanMarkdownForPrompt(markdown);
    const prompt = `你是产品外观分析专家。请仔细分析以下电商产品页面内容，提取产品的视觉外观特征。

产品标题: ${title}

页面内容 (Markdown):
${cleanedMarkdown}

请提取以下信息并返回 JSON。注意：shapes、colors、designElements 是最重要的字段，必须填写具体内容：

{
  "brand": "品牌名（从标题或页面中提取）",
  "productName": "产品名称",
  "category": "产品类目 (electronics/clothing/home/sports等)",
  "keywords": ["关键词1", "关键词2", "关键词3", "关键词4", "关键词5"],
  "bulletPoints": ["卖点1", "卖点2", "卖点3"],
  "price": { "amount": 数字, "currency": "USD" },
  
  "shapes": [
    "描述产品的整体外形（如：矩形、圆形、椭圆形、不规则形状等）",
    "描述产品的轮廓特征（如：圆角、直角、弧形边缘等）",
    "描述产品的结构特征（如：折叠式、一体式、分体式等）"
  ],
  
  "colors": [
    "主色调（如：黑色、白色、银色、木纹色等）",
    "辅助色（如果有）",
    "装饰色（如果有）"
  ],
  
  "designElements": [
    "Logo 位置和样式（如：正面中央印有品牌 Logo）",
    "表面纹理（如：磨砂、光滑、编织纹理、软木纹理等）",
    "装饰元素（如：金属边框、缝线、图案等）",
    "功能性设计（如：按钮、接口、指示灯位置等）"
  ],
  
  "visualDescGeneral": "用一段话描述产品的整体外观，包括形状、颜色、材质、设计风格",
  "visualDescPatent": "用一段话描述产品的外观设计特征，重点描述可能涉及外观专利的独特设计元素",
  "logoText": "产品上的 Logo 文字（如果有）"
}

重要提示：
1. shapes 必须至少包含 2 个具体的外形描述
2. colors 必须至少包含 1 个具体的颜色
3. designElements 必须至少包含 2 个具体的设计元素描述
4. 不要返回空数组，如果不确定，请根据产品类型进行合理推断

只返回 JSON，不要其他文字。`;
    try {
        const response = await apiClient.post('/chat/completions', {
            model: config_1.config.gemini.model,
            messages: [
                { role: 'system', content: '你是产品分析专家。请用中文回答，返回严格的 JSON 格式。' },
                { role: 'user', content: prompt },
            ],
            temperature: 0.3,
            max_tokens: 2048,
        });
        const text = response.data.choices[0]?.message?.content || '';
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
        log(colors.green, '✅ Gemini 特征提取成功');
        logField('品牌', parsed.brand);
        logField('产品名', parsed.productName);
        logField('类目', parsed.category);
        logField('关键词', parsed.keywords);
        logField('价格', parsed.price);
        logField('外形特征', parsed.shapes);
        logField('颜色', parsed.colors);
        logField('设计元素', parsed.designElements);
        logField('Logo 文字', parsed.logoText);
        // 构建 SeedResult
        const seedResult = {
            status: 'success',
            mainImageUrl: images[0] || '',
            textFeatures: {
                title: title,
                brand: parsed.brand || '',
                description: markdown.substring(0, 500),
                keywords: parsed.keywords || [],
                price: parsed.price || { amount: 0, currency: 'USD', formatted: '' },
                rawText: markdown.substring(0, 1000),
                bulletPoints: parsed.bulletPoints || [],
            },
            visualFeatures: {
                shapes: parsed.shapes || [],
                colors: (parsed.colors || []).map((c, i) => ({
                    name: c,
                    hex: '#000000',
                    percentage: 100 / (parsed.colors?.length || 1),
                })),
                designElements: parsed.designElements || [],
                textContent: [parsed.logoText].filter(Boolean),
                logos: parsed.logoText ? [{ text: parsed.logoText, confidence: 0.9 }] : [],
                imageHash: '',
                logoText: parsed.logoText || '',
                visualDescGeneral: parsed.visualDescGeneral || '',
                visualDescPatent: parsed.visualDescPatent || '',
            },
            productInfo: {
                name: parsed.productName || title,
                platform: 'amazon',
                category: parsed.category || 'electronics',
                brand: parsed.brand || '',
                price: parsed.price || { amount: 0, currency: 'USD', formatted: '' },
                images: images,
            },
        };
        return seedResult;
    }
    catch (error) {
        log(colors.red, '❌ Gemini 特征提取失败:', error);
        throw error;
    }
}
/**
 * 清理 Markdown 内容，减少发送给 Gemini 的数据量
 */
function cleanMarkdownForPrompt(markdown) {
    let cleaned = markdown;
    // 移除导航菜单、页脚等无关内容
    cleaned = cleaned.replace(/\[Skip to main content\].*?\n/gi, '');
    cleaned = cleaned.replace(/\[Sign in\].*?\n/gi, '');
    cleaned = cleaned.replace(/\[Cart\].*?\n/gi, '');
    cleaned = cleaned.replace(/\[Account & Lists\].*?\n/gi, '');
    cleaned = cleaned.replace(/\[Returns & Orders\].*?\n/gi, '');
    cleaned = cleaned.replace(/\[Deliver to\].*?\n/gi, '');
    cleaned = cleaned.replace(/\[All\].*?\n/gi, '');
    // 移除 markdown 链接，保留文本
    cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    // 移除图片标记
    cleaned = cleaned.replace(/!\[([^\]]*)\]\([^)]+\)/g, '');
    // 移除多余的空行
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
    // 移除 HTML 标签
    cleaned = cleaned.replace(/<[^>]+>/g, '');
    // 限制长度到 5000 字符
    if (cleaned.length > 5000) {
        cleaned = cleaned.substring(0, 5000) + '\n...(内容已截断)';
    }
    return cleaned.trim();
}
/**
 * Step 3: 运行专利检测模块（外观专利 + 发明专利）
 */
async function runPatentModule(seedResult) {
    logSection('Step 3: 专利检测模块 (Patent Detection)');
    try {
        // 3.1 外观专利检测
        log(colors.cyan, '\n🎨 外观专利检测 (Design Patent):');
        const designResult = await patentModule_1.patentModule.analyze(seedResult);
        log(colors.green, `✅ 外观专利检测完成`);
        logField('module', designResult.module);
        logField('status', designResult.status);
        // Dashboard
        log(colors.cyan, '\n📊 Dashboard:');
        logField('有效专利数', designResult.data.dashboard.stats.valid_count, 1);
        logField('失效专利数', designResult.data.dashboard.stats.expired_count, 1);
        logField('LOC 分类', designResult.data.dashboard.filters.loc_categories, 1);
        logField('受理局', designResult.data.dashboard.filters.jurisdictions, 1);
        // Results
        log(colors.cyan, `\n📋 外观专利结果 (共 ${designResult.data.results.length} 条):`);
        // 显示前 3 个结果的详细信息
        designResult.data.results.slice(0, 3).forEach((patent, i) => {
            log(colors.magenta, `\n  [${i + 1}] ${patent.card_view.patent_no}`);
            logField('英文标题', patent.card_view.title_en, 2);
            logField('中文标题', patent.card_view.title_cn, 2);
            logField('国家', `${patent.card_view.country_code} ${patent.card_view.country_name}`, 2);
            logField('缩略图 URL', patent.card_view.thumbnail_url, 2);
            if (patent.card_view.thumbnail_unavailable_reason) {
                logField('图片不可用原因', patent.card_view.thumbnail_unavailable_reason, 2);
            }
            logField('风险标签', patent.card_view.risk_tags, 2);
            log(colors.blue, '    详情视图:');
            logField('状态', patent.detail_view.status_badge.label, 3);
            logField('相似度', patent.detail_view.visual_comparison.similarity_score, 3);
            logField('专利附图', patent.detail_view.visual_comparison.patent_drawing, 3);
            logField('分类号', patent.detail_view.classification_info.class_code, 3);
            logField('分类描述', patent.detail_view.classification_info.class_desc, 3);
            logField('权利人', patent.detail_view.people.assignee, 3);
            logField('所有附图', patent.detail_view.all_drawings, 3);
            if (patent.detail_view.all_drawings_unavailable_reason) {
                logField('附图不可用原因', patent.detail_view.all_drawings_unavailable_reason, 3);
            }
        });
        // 3.2 发明专利检测
        log(colors.cyan, '\n\n⚙️ 发明专利检测 (Invention Patent):');
        const inventionResult = await patentModule_1.patentModule.analyzeInvention(seedResult);
        log(colors.green, `✅ 发明专利检测完成`);
        logField('module', inventionResult.module);
        logField('status', inventionResult.status);
        // User Context
        log(colors.cyan, '\n用户上下文:');
        logField('产品名称', inventionResult.data.user_context.product_name, 1);
        logField('技术摘要', inventionResult.data.user_context.technical_summary?.substring(0, 100), 1);
        logField('技术标签', inventionResult.data.user_context.extraction_tags, 1);
        // Filters
        log(colors.cyan, '\n筛选器:');
        logField('有效性', inventionResult.data.filters.validity, 1);
        // Results
        log(colors.cyan, `\n📋 发明专利结果 (共 ${inventionResult.data.results.length} 条):`);
        inventionResult.data.results.slice(0, 3).forEach((patent, i) => {
            log(colors.magenta, `\n  [${i + 1}] ${patent.card_view.patent_no}`);
            logField('标题', patent.card_view.title, 2);
            logField('国家', `${patent.card_view.country_code} ${patent.card_view.country_name}`, 2);
            logField('缩略图 URL', patent.card_view.thumbnail_url, 2);
            logField('风险标签', patent.card_view.risk_tag, 2);
            log(colors.blue, '    详情视图:');
            logField('状态', patent.detail_view.header.status_badge.label, 3);
            logField('摘要(英)', patent.detail_view.tabs.abstract.text_en?.substring(0, 100), 3);
            logField('摘要(中)', patent.detail_view.tabs.abstract.text_cn?.substring(0, 100), 3);
            logField('附图数量', patent.detail_view.tabs.drawings.length, 3);
            logField('权利要求数', patent.detail_view.tabs.claims.length, 3);
            logField('风险段落数', patent.detail_view.tabs.description_full_text.length, 3);
            logField('来源链接', patent.detail_view.links.source_url, 3);
        });
        return { designResult, inventionResult };
    }
    catch (error) {
        log(colors.red, '❌ 专利检测失败:', error);
        throw error;
    }
}
/**
 * Step 4: 运行商标检测模块
 */
async function runTrademarkModule(seedResult) {
    logSection('Step 4: 商标检测模块 (Trademark Detection)');
    try {
        // 图形商标检测
        log(colors.cyan, '\n🖼️ 图形商标检测:');
        const graphicResult = await trademarkModule_1.trademarkModule.analyzeGraphic(seedResult);
        log(colors.green, `✅ 图形商标检测完成`);
        logField('module', graphicResult.module);
        logField('status', graphicResult.status);
        // User Context
        log(colors.cyan, '\n用户上下文:');
        logField('原图', graphicResult.data.user_context.original_image, 1);
        logField('裁剪图', graphicResult.data.user_context.crop_image, 1);
        logField('识别文字', graphicResult.data.user_context.detected_text, 1);
        logField('识别分类', graphicResult.data.user_context.detected_class, 1);
        logField('搜索词', graphicResult.data.user_context.search_query_used, 1);
        // Filters
        log(colors.cyan, '\n筛选器:');
        logField('状态', graphicResult.data.filters.status, 1);
        logField('尼斯分类', graphicResult.data.filters.nice_class, 1);
        logField('受理局', graphicResult.data.filters.jurisdiction, 1);
        // Results
        log(colors.cyan, `\n📋 商标结果 (共 ${graphicResult.data.results.length} 条):`);
        graphicResult.data.results.slice(0, 3).forEach((tm, i) => {
            log(colors.magenta, `\n  [${i + 1}] ${tm.card_view.brand_name}`);
            logField('Logo URL', tm.card_view.logo_url, 2);
            logField('权利人', tm.card_view.owner, 2);
            logField('注册号', tm.card_view.reg_no, 2);
            logField('受理局', tm.card_view.jurisdiction, 2);
            logField('风险标签', tm.card_view.risk_tag, 2);
            log(colors.blue, '    详情视图:');
            logField('智能总结', tm.detail_view.intelligent_summary, 3);
            logField('字段', tm.detail_view.fields, 3);
            logField('时间轴', tm.detail_view.timeline, 3);
        });
        // 文字商标检测
        log(colors.cyan, '\n\n📝 文字商标检测:');
        const textResult = await trademarkModule_1.trademarkModule.analyzeText(seedResult);
        log(colors.green, `✅ 文字商标检测完成`);
        logField('module', textResult.module);
        logField('status', textResult.status);
        // Sidebar Stats
        log(colors.cyan, '\n侧边栏统计:');
        logField('高风险词', textResult.data.sidebar_stats.high_risk, 1);
        logField('中风险词', textResult.data.sidebar_stats.medium_risk, 1);
        logField('已忽略', textResult.data.sidebar_stats.ignored, 1);
        // Results
        log(colors.cyan, `\n📋 文字商标结果 (共 ${textResult.data.results.length} 条):`);
        textResult.data.results.slice(0, 3).forEach((tm, i) => {
            log(colors.magenta, `\n  [${i + 1}] "${tm.keyword}"`);
            logField('风险等级', tm.risk_level, 2);
            logField('风险标签', tm.risk_label, 2);
            logField('标签', tm.tags, 2);
            logField('AI 建议', tm.ai_suggestion, 2);
            logField('受理局详情', tm.detail_view.jurisdictions, 2);
        });
        return { graphicResult, textResult };
    }
    catch (error) {
        log(colors.red, '❌ 商标检测失败:', error);
        throw error;
    }
}
/**
 * Step 5: 运行版权检测模块
 */
async function runCopyrightModule(seedResult) {
    logSection('Step 5: 版权检测模块 (Copyright Detection)');
    try {
        const result = await copyrightModule_1.copyrightModule.analyze(seedResult);
        log(colors.green, `✅ 版权检测完成`);
        logField('module', result.module);
        logField('status', result.status);
        // Analysis Report
        log(colors.cyan, '\n📊 分析报告:');
        logField('IP 名称', result.data.analysis_report.ip_name, 1);
        logField('风险等级', result.data.analysis_report.risk_level, 1);
        logField('摘要', result.data.analysis_report.summary_text, 1);
        logField('相似来源数', result.data.analysis_report.similar_count, 1);
        logField('参考链接', result.data.analysis_report.reference_links, 1);
        // AI TRO Match Tab
        log(colors.cyan, '\n🔍 睿观AI检测 Tab:');
        logField('标签', result.data.tabs.ai_tro_match.tab_label, 1);
        logField('风险标签', result.data.tabs.ai_tro_match.risk_label, 1);
        logField('描述', result.data.tabs.ai_tro_match.description, 1);
        logField('相似项', result.data.tabs.ai_tro_match.similar_items, 1);
        // Global Scan Tab
        log(colors.cyan, '\n🌐 全网扫描 Tab:');
        logField('标签', result.data.tabs.global_scan.tab_label, 1);
        log(colors.cyan, `\n📋 扫描结果 (共 ${result.data.tabs.global_scan.items.length} 条):`);
        result.data.tabs.global_scan.items.slice(0, 5).forEach((item, i) => {
            log(colors.magenta, `\n  [${i + 1}] ${item.platform}`);
            logField('标题', item.title, 2);
            logField('产品 URL', item.product_url, 2);
            logField('图片 URL', item.image_url, 2);
            if (item.image_unavailable_reason) {
                logField('图片不可用原因', item.image_unavailable_reason, 2);
            }
            if (item.all_images) {
                logField('所有图片', item.all_images, 2);
            }
            logField('风险标签', item.risk_tags, 2);
        });
        return result;
    }
    catch (error) {
        log(colors.red, '❌ 版权检测失败:', error);
        throw error;
    }
}
/**
 * Step 6: 运行政策检测模块
 */
async function runPolicyModule(seedResult) {
    logSection('Step 6: 政策检测模块 (Policy Detection)');
    try {
        const result = await policyModule_1.policyModule.analyze(seedResult);
        log(colors.green, `✅ 政策检测完成`);
        logField('module', result.module);
        logField('status', result.status);
        // User Context
        log(colors.cyan, '\n用户上下文:');
        logField('产品图片', result.data.user_context.product_image, 1);
        logField('风险标签', result.data.user_context.risk_badge, 1);
        logField('产品标题', result.data.user_context.product_title_en, 1);
        // Risk Features
        log(colors.cyan, `\n⚠️ 风险特征 (共 ${result.data.risk_features.length} 条):`);
        result.data.risk_features.slice(0, 5).forEach((feature, i) => {
            log(colors.magenta, `\n  [${i + 1}] ${feature.feature_name}`);
            logField('相关性', feature.relevance_text, 2);
            logField('相关性等级', feature.relevance_level, 2);
            logField('原因', feature.reason, 2);
            logField('建议', feature.suggestion, 2);
        });
        // Compliance Overview
        log(colors.cyan, '\n📊 合规概览:');
        logField('表头', result.data.compliance_overview.headers, 1);
        result.data.compliance_overview.rows.slice(0, 3).forEach((row, i) => {
            log(colors.blue, `  [${i + 1}] ${row.platform}:`);
            logField('限售国家', row.restricted_countries, 2);
            logField('无监管国家', row.no_regulation_countries, 2);
        });
        // Violation Details
        log(colors.cyan, '\n📋 违规详情:');
        const platforms = Object.keys(result.data.violation_details);
        platforms.slice(0, 2).forEach(platform => {
            log(colors.magenta, `\n  ${platform}:`);
            const violations = result.data.violation_details[platform];
            violations.slice(0, 2).forEach((v, i) => {
                log(colors.blue, `    [${i + 1}] ${v.country}:`);
                v.policies.slice(0, 2).forEach((p, j) => {
                    logField(`政策 ${j + 1}`, p.desc, 3);
                    logField('标签', p.tag, 3);
                });
            });
        });
        return result;
    }
    catch (error) {
        log(colors.red, '❌ 政策检测失败:', error);
        throw error;
    }
}
/**
 * 主函数
 */
async function main() {
    const args = process.argv.slice(2);
    const testUrl = args.find(a => !a.startsWith('-')) || DEFAULT_TEST_URL;
    console.log('╔════════════════════════════════════════════════════════════════════╗');
    console.log('║           真实 SOP 测试 - Firecrawl + Gemini 完整流程              ║');
    console.log('╚════════════════════════════════════════════════════════════════════╝');
    log(colors.cyan, `\n测试 URL: ${testUrl}`);
    log(colors.cyan, `Firecrawl API: ${config_1.config.firecrawl.baseUrl}`);
    log(colors.cyan, `Gemini Model: ${config_1.config.gemini.model}`);
    const startTime = Date.now();
    try {
        // Step 1: 爬取产品页面
        const { markdown, images, title } = await scrapeProductPage(testUrl);
        // 检查是否爬取成功
        if (markdown.length < 500 || title.includes('Page Not Found') || title.includes('Error')) {
            log(colors.red, '\n❌ 爬取的页面内容不完整，请检查 URL 是否正确');
            process.exit(1);
        }
        // Step 2: 提取产品特征
        const seedResult = await extractProductFeatures(markdown, images, title);
        // Step 3-6: 运行各模块
        const patentResult = await runPatentModule(seedResult);
        const trademarkResult = await runTrademarkModule(seedResult);
        const copyrightResult = await runCopyrightModule(seedResult);
        const policyResult = await runPolicyModule(seedResult);
        // 总结
        logSection('测试总结');
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        log(colors.green, `✅ 所有模块测试完成，耗时 ${elapsed} 秒`);
        // 统计图片提取情况
        const designPatentImagesCount = patentResult.designResult.data.results.filter(r => r.card_view.thumbnail_url).length;
        const inventionPatentImagesCount = patentResult.inventionResult.data.results.filter(r => r.card_view.thumbnail_url).length;
        const trademarkImagesCount = trademarkResult.graphicResult.data.results.filter(r => r.card_view.logo_url).length;
        const copyrightImagesCount = copyrightResult.data.tabs.global_scan.items.filter(i => i.image_url).length;
        log(colors.cyan, '\n📊 图片提取统计:');
        log(colors.blue, `  外观专利模块: ${designPatentImagesCount}/${patentResult.designResult.data.results.length} 条有图片`);
        log(colors.blue, `  发明专利模块: ${inventionPatentImagesCount}/${patentResult.inventionResult.data.results.length} 条有图片`);
        log(colors.blue, `  商标模块: ${trademarkImagesCount}/${trademarkResult.graphicResult.data.results.length} 条有图片`);
        log(colors.blue, `  版权模块: ${copyrightImagesCount}/${copyrightResult.data.tabs.global_scan.items.length} 条有图片`);
        // 检查是否满足需求文档要求
        log(colors.cyan, '\n📋 需求文档合规检查:');
        // 外观专利模块检查
        const designPatentChecks = [
            { name: 'dashboard.stats', ok: patentResult.designResult.data.dashboard.stats.valid_count >= 0 },
            { name: 'results[].card_view.thumbnail_url', ok: designPatentImagesCount > 0 },
            { name: 'results[].detail_view.all_drawings', ok: patentResult.designResult.data.results.some(r => r.detail_view.all_drawings.length > 0) },
            { name: 'results[].detail_view.timeline', ok: patentResult.designResult.data.results.every(r => r.detail_view.timeline.length > 0) },
            { name: 'results[].detail_view.visual_comparison.similarity_score', ok: patentResult.designResult.data.results.some(r => r.detail_view.visual_comparison.similarity_score > 0) },
        ];
        log(colors.magenta, '\n  外观专利模块:');
        designPatentChecks.forEach(c => {
            log(c.ok ? colors.green : colors.red, `    ${c.ok ? '✅' : '❌'} ${c.name}`);
        });
        // 发明专利模块检查
        const inventionPatentChecks = [
            { name: 'user_context.product_name', ok: !!patentResult.inventionResult.data.user_context.product_name },
            { name: 'filters.validity', ok: patentResult.inventionResult.data.filters.validity.length > 0 },
            { name: 'results[].detail_view.tabs.abstract', ok: patentResult.inventionResult.data.results.some(r => r.detail_view.tabs.abstract.text_en) },
            { name: 'results[].detail_view.tabs.claims', ok: patentResult.inventionResult.data.results.some(r => r.detail_view.tabs.claims.length > 0) },
            { name: 'results[].detail_view.links.source_url', ok: patentResult.inventionResult.data.results.every(r => r.detail_view.links.source_url) },
        ];
        log(colors.magenta, '\n  发明专利模块:');
        inventionPatentChecks.forEach(c => {
            log(c.ok ? colors.green : colors.red, `    ${c.ok ? '✅' : '❌'} ${c.name}`);
        });
        // 商标模块检查
        const trademarkChecks = [
            { name: 'user_context.detected_text', ok: !!trademarkResult.graphicResult.data.user_context.detected_text },
            { name: 'results[].card_view.logo_url', ok: trademarkImagesCount > 0 },
            { name: 'results[].detail_view.timeline', ok: trademarkResult.graphicResult.data.results.some(r => r.detail_view.timeline.length > 0) },
        ];
        log(colors.magenta, '\n  商标模块:');
        trademarkChecks.forEach(c => {
            log(c.ok ? colors.green : colors.red, `    ${c.ok ? '✅' : '❌'} ${c.name}`);
        });
        // 版权模块检查
        const copyrightChecks = [
            { name: 'analysis_report.ip_name', ok: !!copyrightResult.data.analysis_report.ip_name },
            { name: 'tabs.global_scan.items[].image_url', ok: copyrightImagesCount > 0 },
            { name: 'tabs.global_scan.items[].all_images', ok: copyrightResult.data.tabs.global_scan.items.some(i => i.all_images && i.all_images.length > 0) },
        ];
        log(colors.magenta, '\n  版权模块:');
        copyrightChecks.forEach(c => {
            log(c.ok ? colors.green : colors.red, `    ${c.ok ? '✅' : '❌'} ${c.name}`);
        });
        // 政策模块检查
        const policyChecks = [
            { name: 'risk_features', ok: policyResult.data.risk_features.length > 0 },
            { name: 'compliance_overview.rows', ok: policyResult.data.compliance_overview.rows.length > 0 },
            { name: 'violation_details', ok: Object.keys(policyResult.data.violation_details).length > 0 },
        ];
        log(colors.magenta, '\n  政策模块:');
        policyChecks.forEach(c => {
            log(c.ok ? colors.green : colors.red, `    ${c.ok ? '✅' : '❌'} ${c.name}`);
        });
        // 输出完整 JSON（可选）
        if (args.includes('--json')) {
            logSection('完整 JSON 输出');
            console.log('\n专利检测结果:');
            console.log(JSON.stringify(patentResult, null, 2));
            console.log('\n图形商标检测结果:');
            console.log(JSON.stringify(trademarkResult.graphicResult, null, 2));
            console.log('\n文字商标检测结果:');
            console.log(JSON.stringify(trademarkResult.textResult, null, 2));
            console.log('\n版权检测结果:');
            console.log(JSON.stringify(copyrightResult, null, 2));
            console.log('\n政策检测结果:');
            console.log(JSON.stringify(policyResult, null, 2));
        }
    }
    catch (error) {
        log(colors.red, '\n❌ 测试失败:', error);
        process.exit(1);
    }
}
// 运行测试
main().catch(console.error);
//# sourceMappingURL=test-real-sop.js.map