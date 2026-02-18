"use strict";
/**
 * 合规总结模块 (Compliance Summary Module)
 * 汇总所有检测模块的结果，生成综合合规报告和改进建议
 *
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.complianceSummaryModule = exports.ComplianceSummaryModule = void 0;
class ComplianceSummaryModule {
    /**
     * 生成合规总结报告
     */
    generateSummary(designPatentResult, inventionPatentResult, trademarkResult, policyResult, copyrightResult) {
        const moduleSummaries = [];
        const topRisks = [];
        let totalIssues = 0;
        let criticalIssues = 0;
        let highRiskIssues = 0;
        let mediumRiskIssues = 0;
        let lowRiskIssues = 0;
        let modulesCompleted = 0;
        let modulesFailed = 0;
        // 1. 处理外观专利模块
        if (designPatentResult) {
            const summary = this.processDesignPatent(designPatentResult);
            moduleSummaries.push(summary);
            topRisks.push(...this.extractDesignPatentRisks(designPatentResult));
            if (designPatentResult.status === 'completed')
                modulesCompleted++;
            else
                modulesFailed++;
            totalIssues += summary.totalItems;
            criticalIssues += summary.highRiskCount;
            highRiskIssues += summary.mediumRiskCount;
        }
        // 2. 处理发明专利模块
        if (inventionPatentResult) {
            const summary = this.processInventionPatent(inventionPatentResult);
            moduleSummaries.push(summary);
            topRisks.push(...this.extractInventionPatentRisks(inventionPatentResult));
            if (inventionPatentResult.status === 'completed')
                modulesCompleted++;
            else
                modulesFailed++;
            totalIssues += summary.totalItems;
            criticalIssues += summary.highRiskCount;
            highRiskIssues += summary.mediumRiskCount;
        }
        // 3. 处理商标模块
        if (trademarkResult) {
            const summary = this.processTrademark(trademarkResult);
            moduleSummaries.push(summary);
            topRisks.push(...this.extractTrademarkRisks(trademarkResult));
            if (trademarkResult.status === 'completed')
                modulesCompleted++;
            else
                modulesFailed++;
            totalIssues += summary.totalItems;
            criticalIssues += summary.highRiskCount;
            highRiskIssues += summary.mediumRiskCount;
        }
        // 4. 处理政策模块
        if (policyResult) {
            const summary = this.processPolicy(policyResult);
            moduleSummaries.push(summary);
            topRisks.push(...this.extractPolicyRisks(policyResult));
            if (policyResult.status === 'completed')
                modulesCompleted++;
            else
                modulesFailed++;
            totalIssues += summary.totalItems;
            criticalIssues += summary.highRiskCount;
            highRiskIssues += summary.mediumRiskCount;
            mediumRiskIssues += summary.lowRiskCount;
        }
        // 5. 处理版权模块
        if (copyrightResult) {
            const summary = this.processCopyright(copyrightResult);
            moduleSummaries.push(summary);
            topRisks.push(...this.extractCopyrightRisks(copyrightResult));
            if (copyrightResult.status === 'completed')
                modulesCompleted++;
            else
                modulesFailed++;
            totalIssues += summary.totalItems;
            criticalIssues += summary.highRiskCount;
            highRiskIssues += summary.mediumRiskCount;
        }
        // 6. 计算整体风险等级
        const overallRiskLevel = this.calculateOverallRisk(criticalIssues, highRiskIssues, mediumRiskIssues);
        const riskScore = this.calculateRiskScore(criticalIssues, highRiskIssues, mediumRiskIssues, lowRiskIssues);
        // 7. 生成改进建议
        const improvementSuggestions = this.generateImprovementSuggestions(topRisks, designPatentResult, inventionPatentResult, trademarkResult, policyResult, copyrightResult);
        // 8. 排序风险项（按严重程度）
        topRisks.sort((a, b) => {
            const order = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
            return order[a.riskLevel] - order[b.riskLevel];
        });
        return {
            module: 'compliance_summary',
            status: 'completed',
            data: {
                overall_assessment: {
                    risk_level: overallRiskLevel,
                    risk_score: riskScore,
                    summary_text: this.generateSummaryText(overallRiskLevel, totalIssues, criticalIssues, highRiskIssues),
                    recommendation: this.generateRecommendation(overallRiskLevel, topRisks),
                },
                module_summaries: moduleSummaries,
                top_risks: topRisks.slice(0, 10), // 只返回前 10 个最重要的风险
                improvement_suggestions: improvementSuggestions,
                statistics: {
                    total_issues: totalIssues,
                    critical_issues: criticalIssues,
                    high_risk_issues: highRiskIssues,
                    medium_risk_issues: mediumRiskIssues,
                    low_risk_issues: lowRiskIssues,
                    modules_completed: modulesCompleted,
                    modules_failed: modulesFailed,
                },
            },
        };
    }
    /**
     * 处理外观专利模块结果
     */
    processDesignPatent(result) {
        let highRisk = 0;
        let mediumRisk = 0;
        let lowRisk = 0;
        const keyFindings = [];
        for (const patent of result.data.results) {
            const riskLevel = patent.card_view.risk_tags[0]?.level;
            if (riskLevel === 'CRITICAL' || riskLevel === 'HIGH') {
                highRisk++;
                if (keyFindings.length < 3) {
                    keyFindings.push(`发现相似外观专利: ${patent.card_view.patent_no} (${patent.card_view.title_cn || patent.card_view.title_en})`);
                }
            }
            else if (riskLevel === 'MEDIUM') {
                mediumRisk++;
            }
            else {
                lowRisk++;
            }
        }
        if (result.data.dashboard.stats.valid_count > 0) {
            keyFindings.push(`${result.data.dashboard.stats.valid_count} 个有效专利需要关注`);
        }
        return {
            moduleName: '外观专利检测',
            status: result.status,
            totalItems: result.data.results.length,
            highRiskCount: highRisk,
            mediumRiskCount: mediumRisk,
            lowRiskCount: lowRisk,
            keyFindings,
        };
    }
    /**
     * 处理发明专利模块结果
     */
    processInventionPatent(result) {
        let highRisk = 0;
        let mediumRisk = 0;
        let lowRisk = 0;
        const keyFindings = [];
        for (const patent of result.data.results) {
            const riskTag = patent.card_view.risk_tag?.toLowerCase() || '';
            if (riskTag.includes('high') || riskTag.includes('critical') || riskTag.includes('高')) {
                highRisk++;
                if (keyFindings.length < 3) {
                    keyFindings.push(`发现相关发明专利: ${patent.card_view.patent_no} (${patent.card_view.title})`);
                }
            }
            else if (riskTag.includes('medium') || riskTag.includes('中')) {
                mediumRisk++;
            }
            else {
                lowRisk++;
            }
        }
        return {
            moduleName: '发明专利检测',
            status: result.status,
            totalItems: result.data.results.length,
            highRiskCount: highRisk,
            mediumRiskCount: mediumRisk,
            lowRiskCount: lowRisk,
            keyFindings,
        };
    }
    /**
     * 处理商标模块结果
     */
    processTrademark(result) {
        let highRisk = 0;
        let mediumRisk = 0;
        let lowRisk = 0;
        const keyFindings = [];
        for (const tm of result.data.results) {
            if (tm.card_view.risk_tag.is_flagged) {
                highRisk++;
                if (keyFindings.length < 3) {
                    keyFindings.push(`发现相似商标: ${tm.card_view.brand_name} (${tm.card_view.reg_no})`);
                }
            }
            else {
                mediumRisk++;
            }
        }
        if (result.data.user_context.detected_text) {
            keyFindings.push(`检测到文字: "${result.data.user_context.detected_text}"`);
        }
        return {
            moduleName: '商标检测',
            status: result.status,
            totalItems: result.data.results.length,
            highRiskCount: highRisk,
            mediumRiskCount: mediumRisk,
            lowRiskCount: lowRisk,
            keyFindings,
        };
    }
    /**
     * 处理政策模块结果
     */
    processPolicy(result) {
        let highRisk = 0;
        let mediumRisk = 0;
        let lowRisk = 0;
        const keyFindings = [];
        for (const feature of result.data.risk_features) {
            if (feature.relevance_level === 'CRITICAL' || feature.relevance_level === 'HIGH') {
                highRisk++;
                if (keyFindings.length < 3) {
                    keyFindings.push(`政策风险: ${feature.feature_name} - ${feature.reason}`);
                }
            }
            else if (feature.relevance_level === 'MEDIUM') {
                mediumRisk++;
            }
            else {
                lowRisk++;
            }
        }
        // 检查合规概览
        const restrictedCount = result.data.compliance_overview.rows.reduce((sum, row) => sum + row.restricted_countries.length, 0);
        if (restrictedCount > 0) {
            keyFindings.push(`${restrictedCount} 个国家/地区有销售限制`);
        }
        return {
            moduleName: '政策合规检测',
            status: result.status,
            totalItems: result.data.risk_features.length,
            highRiskCount: highRisk,
            mediumRiskCount: mediumRisk,
            lowRiskCount: lowRisk,
            keyFindings,
        };
    }
    /**
     * 处理版权模块结果
     */
    processCopyright(result) {
        const report = result.data.analysis_report;
        let highRisk = 0;
        let mediumRisk = 0;
        let lowRisk = 0;
        const keyFindings = [];
        if (report.risk_level === 'CRITICAL' || report.risk_level === 'HIGH') {
            highRisk = 1;
            keyFindings.push(`版权风险: ${report.summary_text}`);
        }
        else if (report.risk_level === 'MEDIUM') {
            mediumRisk = 1;
        }
        else {
            lowRisk = 1;
        }
        if (report.similar_count > 0) {
            keyFindings.push(`发现 ${report.similar_count} 个相似来源`);
        }
        const troItems = result.data.tabs.ai_tro_match.similar_items.length;
        if (troItems > 0) {
            keyFindings.push(`TRO 数据库匹配: ${troItems} 条记录`);
        }
        return {
            moduleName: '版权检测',
            status: result.status,
            totalItems: report.similar_count,
            highRiskCount: highRisk,
            mediumRiskCount: mediumRisk,
            lowRiskCount: lowRisk,
            keyFindings,
        };
    }
    /**
     * 提取外观专利风险项
     */
    extractDesignPatentRisks(result) {
        const risks = [];
        for (const patent of result.data.results) {
            const riskLevel = patent.card_view.risk_tags[0]?.level || 'LOW';
            if (riskLevel === 'CRITICAL' || riskLevel === 'HIGH') {
                risks.push({
                    module: 'design_patent',
                    moduleName: '外观专利',
                    riskLevel,
                    title: patent.card_view.title_cn || patent.card_view.title_en,
                    description: `专利号: ${patent.card_view.patent_no}, 相似度: ${patent.detail_view.visual_comparison.similarity_score}%`,
                    source: patent.card_view.country_name,
                });
            }
        }
        return risks;
    }
    /**
     * 提取发明专利风险项
     */
    extractInventionPatentRisks(result) {
        const risks = [];
        for (const patent of result.data.results) {
            const riskTag = patent.card_view.risk_tag?.toLowerCase() || '';
            let riskLevel = 'LOW';
            if (riskTag.includes('high') || riskTag.includes('critical') || riskTag.includes('高')) {
                riskLevel = 'HIGH';
            }
            else if (riskTag.includes('medium') || riskTag.includes('中')) {
                riskLevel = 'MEDIUM';
            }
            if (riskLevel === 'HIGH' || riskLevel === 'MEDIUM') {
                risks.push({
                    module: 'invention_patent',
                    moduleName: '发明专利',
                    riskLevel,
                    title: patent.card_view.title,
                    description: `专利号: ${patent.card_view.patent_no}`,
                    source: patent.card_view.country_name,
                    sourceUrl: patent.detail_view.links.source_url,
                });
            }
        }
        return risks;
    }
    /**
     * 提取商标风险项
     */
    extractTrademarkRisks(result) {
        const risks = [];
        for (const tm of result.data.results) {
            if (tm.card_view.risk_tag.is_flagged) {
                risks.push({
                    module: 'trademark',
                    moduleName: '商标',
                    riskLevel: 'HIGH',
                    title: tm.card_view.brand_name,
                    description: `注册号: ${tm.card_view.reg_no}, 权利人: ${tm.card_view.owner}`,
                    source: tm.card_view.jurisdiction.name,
                });
            }
        }
        return risks;
    }
    /**
     * 提取政策风险项
     */
    extractPolicyRisks(result) {
        const risks = [];
        for (const feature of result.data.risk_features) {
            if (feature.relevance_level === 'CRITICAL' || feature.relevance_level === 'HIGH') {
                risks.push({
                    module: 'policy',
                    moduleName: '政策合规',
                    riskLevel: feature.relevance_level,
                    title: feature.feature_name,
                    description: feature.reason,
                });
            }
        }
        return risks;
    }
    /**
     * 提取版权风险项
     */
    extractCopyrightRisks(result) {
        const risks = [];
        const report = result.data.analysis_report;
        if (report.risk_level === 'CRITICAL' || report.risk_level === 'HIGH') {
            risks.push({
                module: 'copyright',
                moduleName: '版权',
                riskLevel: report.risk_level,
                title: report.ip_name,
                description: report.summary_text,
            });
        }
        // 添加 TRO 匹配项
        for (const item of result.data.tabs.ai_tro_match.similar_items) {
            risks.push({
                module: 'copyright_tro',
                moduleName: '版权 (TRO)',
                riskLevel: 'HIGH',
                title: item.copyright_owner,
                description: item.tag,
                sourceUrl: item.source_url,
            });
        }
        return risks;
    }
    /**
     * 计算整体风险等级
     */
    calculateOverallRisk(critical, high, medium) {
        if (critical > 0)
            return 'CRITICAL';
        if (high > 2)
            return 'HIGH';
        if (high > 0 || medium > 5)
            return 'MEDIUM';
        return 'LOW';
    }
    /**
     * 计算风险分数 (0-100)
     */
    calculateRiskScore(critical, high, medium, low) {
        const score = critical * 30 + high * 15 + medium * 5 + low * 1;
        return Math.min(100, score);
    }
    /**
     * 生成总结文本
     */
    generateSummaryText(riskLevel, totalIssues, criticalIssues, highRiskIssues) {
        if (riskLevel === 'CRITICAL') {
            return `检测发现 ${criticalIssues} 个严重风险问题，建议立即处理。共发现 ${totalIssues} 个潜在问题需要关注。`;
        }
        if (riskLevel === 'HIGH') {
            return `检测发现 ${highRiskIssues} 个高风险问题，建议尽快处理。共发现 ${totalIssues} 个潜在问题。`;
        }
        if (riskLevel === 'MEDIUM') {
            return `检测发现一些中等风险问题，建议在上架前进行评估。共发现 ${totalIssues} 个潜在问题。`;
        }
        return `检测未发现重大风险问题，产品合规性良好。共检查 ${totalIssues} 个相关项目。`;
    }
    /**
     * 生成建议
     */
    generateRecommendation(riskLevel, topRisks) {
        if (riskLevel === 'CRITICAL') {
            return '强烈建议暂停上架，优先处理专利和商标侵权风险，必要时咨询知识产权律师。';
        }
        if (riskLevel === 'HIGH') {
            return '建议在上架前解决高风险问题，特别关注专利相似度和商标冲突。';
        }
        if (riskLevel === 'MEDIUM') {
            return '建议评估中等风险问题，考虑修改产品设计或描述以降低风险。';
        }
        return '产品合规性良好，可以正常上架。建议定期进行合规检测。';
    }
    /**
     * 生成改进建议
     */
    generateImprovementSuggestions(topRisks, designPatent, inventionPatent, trademark, policy, copyright) {
        const suggestions = [];
        // 根据风险类型生成建议
        const hasPatentRisk = topRisks.some(r => r.module.includes('patent'));
        const hasTrademarkRisk = topRisks.some(r => r.module === 'trademark');
        const hasPolicyRisk = topRisks.some(r => r.module === 'policy');
        const hasCopyrightRisk = topRisks.some(r => r.module.includes('copyright'));
        if (hasPatentRisk) {
            suggestions.push({
                priority: 'HIGH',
                category: '专利风险',
                title: '修改产品外观设计',
                description: '检测到与现有专利相似的设计元素，建议进行差异化设计。',
                actionItems: [
                    '分析相似专利的保护范围',
                    '修改产品的外形、纹理或结构',
                    '考虑申请自己的外观设计专利',
                    '咨询专利律师评估侵权风险',
                ],
            });
        }
        if (hasTrademarkRisk) {
            suggestions.push({
                priority: 'HIGH',
                category: '商标风险',
                title: '避免商标侵权',
                description: '检测到与注册商标相似的元素，建议修改品牌标识。',
                actionItems: [
                    '移除或修改相似的 Logo 和文字',
                    '使用原创品牌名称和标识',
                    '进行商标检索确认可用性',
                    '考虑注册自己的商标',
                ],
            });
        }
        if (hasPolicyRisk) {
            suggestions.push({
                priority: 'MEDIUM',
                category: '政策合规',
                title: '调整产品描述和分类',
                description: '部分产品特征可能触发平台政策限制。',
                actionItems: [
                    '修改产品标题和描述中的敏感词汇',
                    '确认产品分类是否正确',
                    '检查目标市场的销售限制',
                    '准备必要的合规证明文件',
                ],
            });
        }
        if (hasCopyrightRisk) {
            suggestions.push({
                priority: 'HIGH',
                category: '版权风险',
                title: '使用原创图片',
                description: '检测到可能存在版权问题的图片来源。',
                actionItems: [
                    '使用自己拍摄的产品图片',
                    '购买正版图库授权',
                    '移除可能侵权的图片元素',
                    '保留图片来源和授权证明',
                ],
            });
        }
        // 通用建议
        suggestions.push({
            priority: 'LOW',
            category: '持续合规',
            title: '建立合规检测流程',
            description: '建议在产品上架前进行常规合规检测。',
            actionItems: [
                '定期进行产品合规扫描',
                '关注行业知识产权动态',
                '建立内部合规审核流程',
                '培训团队的知识产权意识',
            ],
        });
        return suggestions;
    }
}
exports.ComplianceSummaryModule = ComplianceSummaryModule;
exports.complianceSummaryModule = new ComplianceSummaryModule();
//# sourceMappingURL=complianceSummaryModule.js.map