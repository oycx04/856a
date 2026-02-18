"use strict";
/**
 * 综合雷达模块
 * 聚合各模块风险评分，实现加权风险计算，生成雷达图数据
 *
 * 相似度阈值：
 * - 100-70: 疑似侵权 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 *
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.radarModule = exports.RadarModule = void 0;
// 模块权重配置 - TRO 权重最高
const MODULE_WEIGHTS = {
    tro: 0.35, // TRO 权重最高
    patent: 0.25,
    trademark: 0.20,
    policy: 0.10,
    copyright: 0.10,
};
// 风险等级阈值
const RISK_THRESHOLDS = {
    high: 70,
    medium: 40,
    low: 20,
};
class RadarModule {
    /**
     * 分析并生成雷达图数据
     */
    async analyze(_seedResult, moduleResults) {
        const riskFactors = [];
        let troHit = false;
        let troLawFirm;
        // 收集各模块风险分数
        const scores = {
            tro: 0,
            patent: 0,
            trademark: 0,
            policy: 0,
            copyright: 0,
        };
        // 处理各模块结果
        for (const [moduleType, result] of moduleResults) {
            if (moduleType === 'patent') {
                scores.patent = result.riskScore;
                riskFactors.push({
                    name: '专利风险',
                    score: result.riskScore,
                    weight: MODULE_WEIGHTS.patent,
                    level: result.riskLevel,
                    description: this.getPatentDescription(result.riskScore),
                });
            }
            else if (moduleType === 'trademark') {
                scores.trademark = result.riskScore;
                // 检查是否命中 TRO
                if (this.checkTroHit(result)) {
                    troHit = true;
                    scores.tro = 100;
                    troLawFirm = this.extractTroLawFirm(result);
                }
                riskFactors.push({
                    name: '商标风险',
                    score: result.riskScore,
                    weight: MODULE_WEIGHTS.trademark,
                    level: result.riskLevel,
                    description: this.getTrademarkDescription(result.riskScore),
                });
            }
            else if (moduleType === 'policy') {
                scores.policy = result.riskScore;
                riskFactors.push({
                    name: '政策风险',
                    score: result.riskScore,
                    weight: MODULE_WEIGHTS.policy,
                    level: result.riskLevel,
                    description: this.getPolicyDescription(result.riskScore),
                });
            }
            else if (moduleType === 'copyright') {
                scores.copyright = result.riskScore;
                riskFactors.push({
                    name: '版权风险',
                    score: result.riskScore,
                    weight: MODULE_WEIGHTS.copyright,
                    level: result.riskLevel,
                    description: this.getCopyrightDescription(result.riskScore),
                });
            }
        }
        // 如果命中 TRO，添加 TRO 风险因素
        if (troHit) {
            riskFactors.unshift({
                name: 'TRO 风险',
                score: 100,
                weight: MODULE_WEIGHTS.tro,
                level: 'high',
                description: `命中 TRO 名单${troLawFirm ? `，涉及律所: ${troLawFirm}` : ''}`,
            });
        }
        // 计算加权总分
        const overallScore = this.calculateWeightedScore(scores);
        const overallRisk = troHit ? 'high' : this.determineRiskLevel(overallScore);
        // 按风险分数排序
        riskFactors.sort((a, b) => b.score - a.score);
        // 生成雷达图数据
        const radarData = {
            dimensions: ['TRO', '专利', '商标', '政策', '版权'],
            values: [scores.tro, scores.patent, scores.trademark, scores.policy, scores.copyright],
            maxValue: 100,
        };
        return {
            moduleType: 'radar',
            status: 'success',
            riskLevel: overallRisk,
            riskScore: overallScore,
            radarData,
            overallScore,
            overallRisk,
            riskFactors,
            troHit,
            troLawFirm,
        };
    }
    /**
     * 计算加权风险分数
     */
    calculateWeightedScore(scores) {
        let totalWeight = 0;
        let weightedSum = 0;
        for (const [module, score] of Object.entries(scores)) {
            const weight = MODULE_WEIGHTS[module] || 0;
            weightedSum += score * weight;
            totalWeight += weight;
        }
        return totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;
    }
    /**
     * 确定风险等级
     */
    determineRiskLevel(score) {
        if (score >= RISK_THRESHOLDS.high)
            return 'high';
        if (score >= RISK_THRESHOLDS.medium)
            return 'medium';
        if (score >= RISK_THRESHOLDS.low)
            return 'low';
        return 'safe';
    }
    /**
     * 检查是否命中 TRO
     */
    checkTroHit(result) {
        const details = result;
        return details.troHit === true || details.isTroMatch === true;
    }
    /**
     * 提取 TRO 律所信息
     */
    extractTroLawFirm(result) {
        const details = result;
        return details.troLawFirm;
    }
    getPatentDescription(score) {
        if (score >= 70)
            return '发现高度相似的外观专利，疑似侵权，建议立即下架';
        if (score >= 40)
            return '存在潜在专利风险，高风险，建议进一步核实';
        return '低风险，未发现明显专利风险';
    }
    getTrademarkDescription(score) {
        if (score >= 70)
            return '发现商标侵权风险，疑似侵权，可能涉及知名品牌';
        if (score >= 40)
            return '存在商标相似性，高风险，建议核实授权状态';
        return '低风险，未发现商标风险';
    }
    getPolicyDescription(score) {
        if (score >= 70)
            return '违反平台政策，疑似违规，可能导致下架或封店';
        if (score >= 40)
            return '存在政策合规问题，高风险，建议修改';
        return '低风险，符合平台政策要求';
    }
    getCopyrightDescription(score) {
        if (score >= 70)
            return '发现盗图风险，疑似侵权，图片可能来自品牌官网';
        if (score >= 40)
            return '图片来源存疑，高风险，建议核实版权';
        return '低风险，未发现版权问题';
    }
    /**
     * 将 RadarResult 转换为符合 API 文档格式的 RadarAggregationResponse
     */
    toApiResponse(result, moduleResults) {
        // 统计各模块风险数量
        let patentCount = 0;
        let trademarkRisks = 0;
        let copyrightSources = 0;
        let policyIssues = 0;
        let highRisks = 0;
        let mediumRisks = 0;
        let lowRisks = 0;
        for (const [moduleType, moduleResult] of moduleResults) {
            const details = moduleResult;
            if (moduleType === 'patent') {
                const data = details.data;
                const results = data?.results;
                patentCount = results?.length || 0;
            }
            else if (moduleType === 'trademark') {
                const data = details.data;
                const results = data?.results;
                trademarkRisks = results?.length || 0;
            }
            else if (moduleType === 'copyright') {
                const data = details.data;
                const analysisReport = data?.analysis_report;
                copyrightSources = analysisReport?.similar_count || 0;
            }
            else if (moduleType === 'policy') {
                const data = details.data;
                const riskFeatures = data?.risk_features;
                policyIssues = riskFeatures?.length || 0;
            }
            // 统计风险等级
            if (moduleResult.riskLevel === 'high')
                highRisks++;
            else if (moduleResult.riskLevel === 'medium')
                mediumRisks++;
            else if (moduleResult.riskLevel === 'low')
                lowRisks++;
        }
        const totalRisks = patentCount + trademarkRisks + copyrightSources + policyIssues;
        return {
            module: 'radar_aggregation',
            status: 'completed',
            data: {
                overall_score: result.overallScore,
                overall_risk: result.overallRisk,
                tro_hit: result.troHit,
                tro_law_firm: result.troLawFirm,
                radar_chart: {
                    dimensions: result.radarData.dimensions,
                    values: result.radarData.values,
                    max_value: result.radarData.maxValue,
                },
                risk_factors: result.riskFactors,
                summary: {
                    total_risks: totalRisks,
                    high_risks: highRisks,
                    medium_risks: mediumRisks,
                    low_risks: lowRisks,
                    scan_stats: {
                        patent_count: patentCount,
                        trademark_risks: trademarkRisks,
                        copyright_sources: copyrightSources,
                        policy_issues: policyIssues,
                    },
                },
            },
        };
    }
}
exports.RadarModule = RadarModule;
exports.radarModule = new RadarModule();
//# sourceMappingURL=radarModule.js.map