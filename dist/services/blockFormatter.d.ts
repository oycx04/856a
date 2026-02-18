/**
 * 块状格式化器
 * 将聚合结果格式化为 OutputBlock 数组，按风险严重程度排序
 *
 * Requirements: 11.6
 */
import { OutputBlock } from '../models/types';
import { PatentDetectionResponse, GraphicTrademarkDetectionResponse, PolicyDetectionResponse, CopyrightDetectionResponse } from '../models/responses';
export declare class BlockFormatter {
    /**
     * 格式化专利检测结果为块
     */
    formatPatentBlocks(response: PatentDetectionResponse): OutputBlock[];
    /**
     * 格式化商标检测结果为块
     */
    formatTrademarkBlocks(response: GraphicTrademarkDetectionResponse): OutputBlock[];
    /**
     * 格式化政策检测结果为块
     */
    formatPolicyBlocks(response: PolicyDetectionResponse): OutputBlock[];
    /**
     * 格式化版权检测结果为块
     */
    formatCopyrightBlocks(response: CopyrightDetectionResponse): OutputBlock[];
    /**
     * 映射风险等级
     */
    private mapRiskLevel;
    /**
     * 获取专利相关建议操作
     */
    private getPatentActions;
    /**
     * 获取商标相关建议操作
     */
    private getTrademarkActions;
    /**
     * 获取政策相关建议操作
     */
    private getPolicyActions;
    /**
     * 获取版权相关建议操作
     */
    private getCopyrightActions;
}
export declare const blockFormatter: BlockFormatter;
//# sourceMappingURL=blockFormatter.d.ts.map