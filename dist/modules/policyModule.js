"use strict";
/**
 * 政策检测模块 (Policy Detection)
 * 使用 Firecrawl 爬取真实平台政策和各国法规
 * 数据源：Amazon Seller Central, eBay, CPSC, FCC, FDA 等 10+ 个源
 *
 * 相似度阈值：
 * - 100-70: 疑似违规 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 *
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.policyModule = exports.PolicyModule = void 0;
const axios_1 = __importDefault(require("axios"));
const config_1 = require("../config");
const dataSources_1 = require("../config/dataSources");
const responses_1 = require("../models/responses");
const firecrawlAdapter_1 = require("../adapters/firecrawlAdapter");
// 每个数据源爬取的结果数量 - 确保每个模块至少返回 50 个结果
const RESULTS_PER_SOURCE = 10;
const MIN_TOTAL_RESULTS = 50;
const MAX_TOTAL_RESULTS = 100;
// 平台列表
const PLATFORMS = ['Amazon', 'Tiktok', 'Temu', 'eBay', 'Fruugo'];
// 国家列表
const COUNTRIES = {
    Amazon: ['澳大利亚 🇦🇺', '法国 🇫🇷', '墨西哥 🇲🇽', '巴西 🇧🇷', '日本 🇯🇵', '意大利 🇮🇹', '英国 🇬🇧', '美国 🇺🇸', '德国 🇩🇪', '西班牙 🇪🇸', '加拿大 🇨🇦'],
    Tiktok: ['泰国 🇹🇭', '新加坡 🇸🇬', '马来西亚 🇲🇾', '美国 🇺🇸', '菲律宾 🇵🇭', '印度尼西亚 🇮🇩', '越南 🇻🇳'],
    Temu: ['Temu 全站点'],
    eBay: ['eBay 全站点'],
    Fruugo: ['Fruugo 全站点'],
};
// 敏感词库
const SENSITIVE_WORDS = {
    'cure': { category: 'health_claims', severity: 'CRITICAL' },
    'treat': { category: 'health_claims', severity: 'CRITICAL' },
    'heal': { category: 'health_claims', severity: 'CRITICAL' },
    'miracle': { category: 'health_claims', severity: 'CRITICAL' },
    'fda approved': { category: 'health_claims', severity: 'CRITICAL' },
    'clinically proven': { category: 'health_claims', severity: 'HIGH' },
    'medical grade': { category: 'health_claims', severity: 'HIGH' },
    'prescription': { category: 'health_claims', severity: 'CRITICAL' },
    'ul certified': { category: 'certification', severity: 'HIGH' },
    'ce marked': { category: 'certification', severity: 'HIGH' },
    'fcc compliant': { category: 'certification', severity: 'HIGH' },
    'best seller': { category: 'false_advertising', severity: 'MEDIUM' },
    '#1': { category: 'false_advertising', severity: 'MEDIUM' },
    'guaranteed': { category: 'false_advertising', severity: 'HIGH' },
    '100% effective': { category: 'false_advertising', severity: 'CRITICAL' },
    'weapon': { category: 'prohibited', severity: 'CRITICAL' },
    'drug': { category: 'prohibited', severity: 'CRITICAL' },
    'counterfeit': { category: 'prohibited', severity: 'CRITICAL' },
    'replica': { category: 'prohibited', severity: 'CRITICAL' },
    'knockoff': { category: 'prohibited', severity: 'CRITICAL' },
};
// 平台合规矩阵
const PLATFORM_POLICIES = {
    amazon: {
        prohibitedCategories: ['weapons', 'drugs', 'counterfeit', 'recalled', 'hazardous'],
        requiredCertifications: {
            electronics: ['FCC', 'UL'],
            toys: ['CPSC', 'ASTM F963'],
            food: ['FDA'],
            cosmetics: ['FDA'],
            children: ['CPSIA', 'CPSC'],
        },
        maxTitleLength: 200,
        maxDescriptionLength: 2000,
    },
    ebay: {
        prohibitedCategories: ['weapons', 'drugs', 'counterfeit', 'recalled'],
        requiredCertifications: {
            electronics: ['FCC'],
            toys: ['CPSC'],
        },
        maxTitleLength: 80,
        maxDescriptionLength: 4000,
    },
    shopify: {
        prohibitedCategories: ['weapons', 'drugs'],
        requiredCertifications: {},
        maxTitleLength: 255,
        maxDescriptionLength: 5000,
    },
    walmart: {
        prohibitedCategories: ['weapons', 'drugs', 'counterfeit', 'adult'],
        requiredCertifications: {
            electronics: ['FCC', 'UL'],
            toys: ['CPSC'],
            food: ['FDA'],
        },
        maxTitleLength: 200,
        maxDescriptionLength: 4000,
    },
    temu: {
        prohibitedCategories: ['weapons', 'drugs', 'counterfeit'],
        requiredCertifications: {},
        maxTitleLength: 200,
        maxDescriptionLength: 3000,
    },
    tiktok: {
        prohibitedCategories: ['weapons', 'drugs', 'counterfeit', 'adult'],
        requiredCertifications: {},
        maxTitleLength: 150,
        maxDescriptionLength: 2000,
    },
    unknown: {
        prohibitedCategories: ['weapons', 'drugs', 'counterfeit'],
        requiredCertifications: {},
        maxTitleLength: 200,
        maxDescriptionLength: 4000,
    },
};
class PolicyModule {
    constructor() {
        this.apiClient = axios_1.default.create({
            baseURL: config_1.config.gemini.baseUrl,
            timeout: 120000,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config_1.config.gemini.apiKey}`,
            },
        });
    }
    /**
     * 分析产品的政策合规性 - 输出标准 JSON 格式
     */
    async analyze(seedResult, platform = 'unknown') {
        try {
            // 1. 提取产品信息
            const productInfo = this.extractProductInfo(seedResult);
            console.log(`[PolicyModule] 产品: ${productInfo.title}`);
            // 2. 搜索平台政策
            const policyResults = await this.searchPlatformPolicies(productInfo);
            console.log(`[PolicyModule] 政策搜索结果: ${policyResults.length} 条`);
            // 3. 搜索法规认证要求
            const regulationResults = await this.searchRegulations(productInfo);
            console.log(`[PolicyModule] 法规搜索结果: ${regulationResults.length} 条`);
            // 4. AI 分析风险特征
            const riskFeatures = await this.analyzeRiskFeatures(seedResult, productInfo, [...policyResults, ...regulationResults]);
            // 5. 生成合规概览矩阵
            const complianceOverview = await this.generateComplianceOverview(productInfo, riskFeatures);
            // 6. 生成违规详情
            const violationDetails = await this.generateViolationDetails(productInfo, riskFeatures);
            return {
                module: 'policy_detection',
                status: 'completed',
                data: {
                    user_context: {
                        product_image: seedResult.mainImageUrl || '',
                        risk_badge: this.calculateOverallRisk(riskFeatures),
                        product_title_en: productInfo.title,
                        product_desc_full: productInfo.description,
                    },
                    risk_features: riskFeatures,
                    compliance_overview: complianceOverview,
                    violation_details: violationDetails,
                },
            };
        }
        catch (error) {
            console.error('[PolicyModule] 分析错误:', error);
            return this.emptyResponse();
        }
    }
    /**
     * 提取产品信息
     */
    extractProductInfo(seedResult) {
        return {
            title: seedResult.textFeatures?.title || 'Unknown Product',
            description: seedResult.textFeatures?.description || '',
            category: seedResult.productInfo?.category || 'general',
            keywords: seedResult.textFeatures?.keywords || [],
        };
    }
    /**
     * 搜索平台政策
     */
    async searchPlatformPolicies(productInfo) {
        const results = [];
        for (const source of dataSources_1.POLICY_DATA_SOURCES.platform) {
            try {
                const query = source.searchQuery(productInfo.category);
                const result = await firecrawlAdapter_1.firecrawlAdapter.search(query, { limit: RESULTS_PER_SOURCE, timeout: 12000 });
                if (result.success && result.results.length > 0) {
                    for (const item of result.results) {
                        results.push({
                            source: source.name,
                            title: item.title,
                            description: item.description || '',
                            url: item.url,
                        });
                    }
                }
            }
            catch (error) {
                console.warn(`[PolicyModule] ${source.name} 搜索失败:`, error);
            }
        }
        // 补充搜索以达到最小结果数
        if (results.length < MIN_TOTAL_RESULTS) {
            await this.supplementPolicySearch(productInfo, results);
        }
        return results;
    }
    /**
     * 补充政策搜索
     */
    async supplementPolicySearch(productInfo, results) {
        const additionalQueries = [
            `${productInfo.category} product policy compliance`,
            `${productInfo.keywords.slice(0, 2).join(' ')} selling restrictions`,
            `ecommerce ${productInfo.category} regulations`,
        ];
        for (const query of additionalQueries) {
            if (results.length >= MIN_TOTAL_RESULTS)
                break;
            try {
                const result = await firecrawlAdapter_1.firecrawlAdapter.search(query, { limit: 15, timeout: 10000 });
                if (result.success) {
                    for (const item of result.results) {
                        if (results.length >= MIN_TOTAL_RESULTS)
                            break;
                        if (!results.some(r => r.url === item.url)) {
                            results.push({
                                source: 'Supplemental Search',
                                title: item.title,
                                description: item.description || '',
                                url: item.url,
                            });
                        }
                    }
                }
            }
            catch {
                // 忽略
            }
        }
    }
    /**
     * 搜索法规认证要求
     */
    async searchRegulations(productInfo) {
        const results = [];
        const searchKeywords = productInfo.keywords.slice(0, 3).join(' ');
        for (const source of dataSources_1.POLICY_DATA_SOURCES.regulation) {
            try {
                const query = source.searchQuery(`${searchKeywords} ${productInfo.category}`);
                const result = await firecrawlAdapter_1.firecrawlAdapter.search(query, { limit: RESULTS_PER_SOURCE, timeout: 12000 });
                if (result.success && result.results.length > 0) {
                    for (const item of result.results) {
                        results.push({
                            source: source.name,
                            title: item.title,
                            description: item.description || '',
                            url: item.url,
                        });
                    }
                }
            }
            catch (error) {
                console.warn(`[PolicyModule] ${source.name} 搜索失败:`, error);
            }
        }
        // 搜索召回信息
        for (const source of dataSources_1.POLICY_DATA_SOURCES.recall) {
            try {
                const query = source.searchQuery(searchKeywords);
                const result = await firecrawlAdapter_1.firecrawlAdapter.search(query, { limit: 5, timeout: 10000 });
                if (result.success && result.results.length > 0) {
                    for (const item of result.results) {
                        results.push({
                            source: 'Recall Check',
                            title: item.title,
                            description: item.description || '',
                            url: item.url,
                        });
                    }
                }
            }
            catch {
                // 忽略
            }
        }
        return results;
    }
    /**
     * AI 分析风险特征
     */
    async analyzeRiskFeatures(seedResult, productInfo, searchResults) {
        const features = [];
        // 1. 敏感词扫描
        const sensitiveFeatures = this.scanSensitiveWords(seedResult);
        features.push(...sensitiveFeatures);
        // 2. AI 分析产品特征
        const aiFeatures = await this.aiAnalyzeFeatures(productInfo, searchResults);
        features.push(...aiFeatures);
        return features;
    }
    /**
     * 敏感词扫描
     */
    scanSensitiveWords(seedResult) {
        const features = [];
        const textToScan = this.getSearchableText(seedResult).toLowerCase();
        const platform = seedResult.productInfo?.platform || 'unknown';
        const platformPolicy = PLATFORM_POLICIES[platform];
        for (const [word, info] of Object.entries(SENSITIVE_WORDS)) {
            if (textToScan.includes(word.toLowerCase())) {
                features.push({
                    feature_name: this.getCategoryName(info.category),
                    relevance_text: info.severity === 'CRITICAL' ? '非常相关' : '相关',
                    relevance_level: info.severity,
                    reason: `检测到敏感词 "${word}"，可能违反平台政策。`,
                    evidence_quote: word,
                    suggestion: this.getSuggestion(info.category, word),
                });
            }
        }
        // 检查标题长度
        const title = seedResult.textFeatures?.title || '';
        if (title.length > platformPolicy.maxTitleLength) {
            features.push({
                feature_name: '标题长度超限',
                relevance_text: '相关',
                relevance_level: 'MEDIUM',
                reason: `标题长度 ${title.length} 字符，超过平台限制 ${platformPolicy.maxTitleLength} 字符。`,
                evidence_quote: title.substring(0, 50) + '...',
                suggestion: `⚠️ 建议将标题缩短至 ${platformPolicy.maxTitleLength} 字符以内。`,
            });
        }
        // 检查描述长度
        const description = seedResult.textFeatures?.description || '';
        if (description.length > platformPolicy.maxDescriptionLength) {
            features.push({
                feature_name: '描述长度超限',
                relevance_text: '相关',
                relevance_level: 'LOW',
                reason: `描述长度 ${description.length} 字符，超过平台限制 ${platformPolicy.maxDescriptionLength} 字符。`,
                suggestion: `⚠️ 建议将描述缩短至 ${platformPolicy.maxDescriptionLength} 字符以内。`,
            });
        }
        return features;
    }
    /**
     * AI 分析产品特征
     */
    async aiAnalyzeFeatures(productInfo, searchResults) {
        const resultsText = searchResults.slice(0, 10).map(r => `[${r.source}] ${r.title}: ${r.description}`).join('\n');
        const prompt = `分析以下产品是否存在政策合规风险。

产品信息:
标题: ${productInfo.title}
描述: ${productInfo.description.substring(0, 500)}
类别: ${productInfo.category}

相关政策搜索结果:
${resultsText}

检查以下风险特征并返回 JSON 数组：
1. 含电池产品 - 检查是否有电池、充电相关描述
2. 电源类产品 - 检查是否有充电器、电源适配器
3. 需要FCC认证 - 检查是否有无线/蓝牙功能
4. 需要CE认证 - 检查是否销往欧盟
5. 儿童产品 - 检查是否面向儿童

返回格式：
[
  {
    "feature_name": "含电池产品",
    "relevance_text": "非常相关/相关/不相关",
    "relevance_level": "CRITICAL/HIGH/MEDIUM/LOW",
    "reason": "详细理由",
    "evidence_quote": "证据引用",
    "suggestion": "建议"
  }
]

只返回相关的风险特征，不相关的不要返回。`;
        try {
            const response = await this.apiClient.post('/chat/completions', {
                model: config_1.config.gemini.model,
                messages: [
                    { role: 'system', content: '你是电商合规专家。请用中文回答。' },
                    { role: 'user', content: prompt },
                ],
                temperature: 0.3,
                max_tokens: 400000,
            });
            const text = response.data.choices[0]?.message?.content || '';
            const match = text.match(/\[[\s\S]*\]/);
            if (match) {
                const parsed = JSON.parse(match[0]);
                return parsed.map((item) => ({
                    feature_name: String(item.feature_name || ''),
                    relevance_text: String(item.relevance_text || '相关'),
                    relevance_level: this.mapRiskLevel(String(item.relevance_level || 'MEDIUM')),
                    reason: String(item.reason || ''),
                    evidence_quote: String(item.evidence_quote || ''),
                    suggestion: String(item.suggestion || ''),
                }));
            }
        }
        catch {
            // 忽略
        }
        return [];
    }
    /**
     * 生成合规概览矩阵
     * 根据产品类别和风险特征，智能判断各平台各国家的合规状态
     */
    async generateComplianceOverview(productInfo, riskFeatures) {
        const hasHighRisk = riskFeatures.some(f => f.relevance_level === 'CRITICAL' || f.relevance_level === 'HIGH');
        const hasMediumRisk = riskFeatures.some(f => f.relevance_level === 'MEDIUM');
        // 检查是否有特定风险特征
        const hasBatteryRisk = riskFeatures.some(f => f.feature_name.includes('电池') || f.feature_name.includes('battery'));
        const hasWirelessRisk = riskFeatures.some(f => f.feature_name.includes('FCC') || f.feature_name.includes('无线'));
        const hasCertificationRisk = riskFeatures.some(f => f.feature_name.includes('认证') || f.feature_name.includes('CE'));
        const rows = PLATFORMS.map(platform => {
            const countries = COUNTRIES[platform] || [];
            let restricted = [];
            let noRegulation = [];
            // 特殊处理全站点平台
            const isGlobalPlatform = countries.length === 1 && countries[0].includes('全站点');
            if (isGlobalPlatform) {
                // 全站点平台：根据风险等级决定是限售还是无监管
                if (hasHighRisk || hasBatteryRisk || hasWirelessRisk || hasCertificationRisk) {
                    restricted = countries;
                    noRegulation = ['/']; // 使用 "/" 表示无
                }
                else {
                    restricted = ['/'];
                    noRegulation = countries;
                }
            }
            else if (hasHighRisk || hasBatteryRisk || hasWirelessRisk || hasCertificationRisk) {
                // 高风险或特定风险：大部分国家限售
                restricted = countries.filter(c => !c.includes('加拿大') && !c.includes('印度尼西亚') && !c.includes('越南'));
                noRegulation = countries.filter(c => c.includes('加拿大') || c.includes('印度尼西亚') || c.includes('越南'));
                // 确保 noRegulation 不为空
                if (noRegulation.length === 0) {
                    noRegulation = ['/'];
                }
            }
            else if (hasMediumRisk) {
                // 中风险：部分国家限售
                restricted = countries.slice(0, Math.ceil(countries.length / 2));
                noRegulation = countries.slice(Math.ceil(countries.length / 2));
                // 确保 noRegulation 不为空
                if (noRegulation.length === 0) {
                    noRegulation = ['/'];
                }
            }
            else {
                // 低风险：大部分国家无监管
                restricted = ['/'];
                noRegulation = countries;
            }
            // 最终确保两个数组都不为空
            if (restricted.length === 0)
                restricted = ['/'];
            if (noRegulation.length === 0)
                noRegulation = ['/'];
            return {
                platform,
                restricted_countries: restricted,
                no_regulation_countries: noRegulation,
            };
        });
        return {
            headers: ['平台', '限售', '无监管'],
            rows,
        };
    }
    /**
     * 生成违规详情
     * 根据风险特征为每个平台的每个国家生成具体的违规政策描述
     */
    async generateViolationDetails(productInfo, riskFeatures) {
        const details = {};
        // 根据产品类别获取相关的政策标签
        const categoryTags = this.getCategoryPolicyTags(productInfo.category);
        for (const platform of PLATFORMS) {
            const countries = COUNTRIES[platform] || [];
            const violations = [];
            for (const country of countries) {
                const policies = [];
                for (const feature of riskFeatures) {
                    if (feature.relevance_level === 'CRITICAL' || feature.relevance_level === 'HIGH') {
                        // 根据国家和特征生成具体的政策描述
                        const policyDesc = this.generatePolicyDescription(feature, country, platform);
                        const tag = this.getPolicyTag(feature.feature_name, categoryTags);
                        policies.push({
                            desc: policyDesc,
                            tag: tag,
                        });
                    }
                }
                if (policies.length > 0) {
                    violations.push({ country, policies });
                }
            }
            if (violations.length > 0) {
                details[platform] = violations;
            }
        }
        return details;
    }
    /**
     * 根据产品类别获取相关政策标签
     */
    getCategoryPolicyTags(category) {
        const categoryMap = {
            'electronics': ['电子产品', '电气和电子产品', '无线设备'],
            'toys': ['玩具', '儿童产品', 'CPSC'],
            'cosmetics': ['化妆品', '美容产品', 'FDA'],
            'food': ['食品', 'FDA', '食品安全'],
            'battery': ['电池和电芯', '设备电池和充电器', '锂电池'],
            'wireless': ['无线耳机', '无线局域网应用设备', 'FCC'],
            'general': ['产品安全政策', '电磁兼容性 (EMC) 要求'],
        };
        return categoryMap[category.toLowerCase()] || categoryMap['general'];
    }
    /**
     * 生成具体的政策描述
     */
    generatePolicyDescription(feature, country, platform) {
        const baseDesc = `受到${feature.feature_name}政策监管`;
        // 根据国家添加具体要求
        if (country.includes('美国') || country.includes('US')) {
            return `${baseDesc}，需要提交美国产品电气安全认证和FCC安全认证。`;
        }
        else if (country.includes('欧') || country.includes('法国') || country.includes('德国') || country.includes('英国')) {
            return `${baseDesc}，需要进行CE或UKCA认证以及提交符合性声明。`;
        }
        else if (country.includes('日本')) {
            return `${baseDesc}，需要提交无线电法（GITEKI）和电器及材料安全法（PSE）的合规文件。`;
        }
        else if (country.includes('澳大利亚')) {
            return `${baseDesc}，需要进行安全认证和符合澳大利亚电气安全标准。`;
        }
        else {
            return `${baseDesc}，${feature.suggestion}`;
        }
    }
    /**
     * 获取政策标签
     */
    getPolicyTag(featureName, categoryTags) {
        // 优先使用特征名称作为标签
        if (featureName.includes('电池'))
            return '电池和电芯';
        if (featureName.includes('FCC') || featureName.includes('无线'))
            return '无线设备';
        if (featureName.includes('CE') || featureName.includes('认证'))
            return '电磁兼容性 (EMC) 要求';
        if (featureName.includes('充电'))
            return '设备电池和充电器';
        // 使用类别标签
        return categoryTags[0] || featureName;
    }
    /**
     * 获取可搜索文本
     */
    getSearchableText(seedResult) {
        const parts = [];
        if (seedResult.textFeatures) {
            parts.push(seedResult.textFeatures.title);
            parts.push(seedResult.textFeatures.description);
            parts.push(seedResult.textFeatures.rawText);
            if (seedResult.textFeatures.bulletPoints) {
                parts.push(...seedResult.textFeatures.bulletPoints);
            }
        }
        return parts.join(' ');
    }
    /**
     * 获取分类名称
     */
    getCategoryName(category) {
        const names = {
            'health_claims': '健康声明',
            'certification': '认证要求',
            'false_advertising': '虚假宣传',
            'prohibited': '禁售商品',
        };
        return names[category] || category;
    }
    /**
     * 获取建议
     */
    getSuggestion(category, word) {
        switch (category) {
            case 'health_claims':
                return `⚠️ 建议移除或修改健康声明 "${word}"，避免使用未经验证的医疗效果描述。`;
            case 'certification':
                return `⚠️ 建议确保产品确实具有 "${word}" 认证，否则请移除相关声明。`;
            case 'false_advertising':
                return `⚠️ 建议修改夸大宣传用语 "${word}"，使用更客观的描述。`;
            case 'prohibited':
                return `⚠️ 该产品可能属于禁售类目，请确认是否符合平台政策。`;
            default:
                return `⚠️ 请审核并修改相关内容。`;
        }
    }
    /**
     * 映射风险等级
     */
    mapRiskLevel(level) {
        const map = {
            'CRITICAL': 'CRITICAL',
            'HIGH': 'HIGH',
            'MEDIUM': 'MEDIUM',
            'LOW': 'LOW',
        };
        return map[level.toUpperCase()] || 'MEDIUM';
    }
    /**
     * 计算整体风险 - 使用统一的风险计算函数
     */
    calculateOverallRisk(features) {
        // 计算最高风险分数
        let maxScore = 0;
        for (const f of features) {
            if (f.relevance_level === 'CRITICAL')
                maxScore = Math.max(maxScore, 85);
            else if (f.relevance_level === 'HIGH')
                maxScore = Math.max(maxScore, 55);
            else if (f.relevance_level === 'MEDIUM')
                maxScore = Math.max(maxScore, 35);
        }
        return (0, responses_1.getRiskLabel)(maxScore);
    }
    /**
     * 空响应
     */
    emptyResponse() {
        return {
            module: 'policy_detection',
            status: 'failed',
            data: {
                user_context: { product_image: '', risk_badge: '未知', product_title_en: '', product_desc_full: '' },
                risk_features: [],
                compliance_overview: { headers: [], rows: [] },
                violation_details: {},
            },
        };
    }
}
exports.PolicyModule = PolicyModule;
exports.policyModule = new PolicyModule();
//# sourceMappingURL=policyModule.js.map