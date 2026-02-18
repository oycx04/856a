"use strict";
/**
 * API 响应格式定义
 * 严格按照前端 UI 需求设计的 JSON Schema
 *
 * 相似度阈值：
 * - 100-70: 疑似侵权 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateRiskLevel = calculateRiskLevel;
exports.getRiskLabel = getRiskLabel;
exports.getRiskColor = getRiskColor;
// ============================================================
// 风险等级计算工具函数
// ============================================================
/**
 * 根据相似度分数计算风险等级
 * 100-70: 疑似侵权 (CRITICAL)
 * 70-40: 高风险 (HIGH)
 * <40: 低风险 (LOW)
 */
function calculateRiskLevel(similarityScore) {
    if (similarityScore >= 70)
        return 'CRITICAL';
    if (similarityScore >= 40)
        return 'HIGH';
    return 'LOW';
}
/**
 * 根据相似度分数获取风险标签文本
 */
function getRiskLabel(similarityScore) {
    if (similarityScore >= 70)
        return '疑似侵权';
    if (similarityScore >= 40)
        return '高风险';
    return '低风险';
}
/**
 * 根据相似度分数获取风险标签颜色
 */
function getRiskColor(similarityScore) {
    if (similarityScore >= 70)
        return 'red';
    if (similarityScore >= 40)
        return 'orange';
    return 'green';
}
//# sourceMappingURL=responses.js.map