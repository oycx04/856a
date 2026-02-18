/**
 * 商标检测模块 (图形商标 + 文字商标)
 * 使用 Firecrawl 爬取真实商标数据库进行检索
 * 数据源：Trademarkia, Justia, WIPO, EUIPO, TRO 情报网站等 10+ 个源
 *
 * 相似度阈值：
 * - 100-70: 疑似侵权 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 *
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6
 */
import { SeedResult } from '../models/types';
import { GraphicTrademarkDetectionResponse, TextTrademarkDetectionResponse } from '../models/responses';
export declare class TrademarkModule {
    private apiClient;
    /**
     * 图形商标检测 - 基于用户裁剪的 Logo 图片
     */
    analyzeGraphic(seedResult: SeedResult, cropImage?: string): Promise<GraphicTrademarkDetectionResponse>;
    /**
     * 文字商标检测 - 基于产品描述全文
     */
    analyzeText(seedResult: SeedResult): Promise<TextTrademarkDetectionResponse>;
    /**
     * 综合分析 (兼容旧接口)
     */
    analyze(seedResult: SeedResult): Promise<GraphicTrademarkDetectionResponse>;
    /**
     * 提取品牌信息
     */
    private extractBrandInfo;
    /**
     * 搜索图形商标数据源
     * 使用精准的图片 URL 提取规则
     * 使用 extractTrademarkDataFromMarkdown 从 markdown 中提取结构化数据
     * 改进版：添加直接爬取数据源网站功能
     */
    private searchGraphicTrademarks;
    /**
     * 精准提取商标图片 URL
     * 根据不同数据源使用不同的提取规则
     */
    private extractTrademarkImages;
    /**
     * 判断是否是商标图片域名
     */
    private isTrademarkImageDomain;
    /**
     * 补充商标搜索
     */
    private supplementTrademarkSearch;
    /**
     * 检查 TRO 风险
     */
    private checkTroRisk;
    /**
     * 分析 TRO 搜索结果
     */
    private analyzeTroResults;
    /**
     * AI 分析图形商标结果
     */
    private analyzeGraphicResults;
    /**
     * 分析一批图形商标
     */
    private analyzeGraphicBatch;
    /**
     * 构建图形商标结果
     */
    private buildGraphicResult;
    /**
     * 从 URL 推断注册号
     */
    private inferRegNoFromUrl;
    /**
     * 获取完整文本
     */
    private getFullText;
    /**
     * 从文本提取关键词
     */
    private extractKeywordsFromText;
    /**
     * 搜索单个关键词的商标信息
     */
    private searchKeywordTrademark;
    /**
     * 解析商标权利信息
     */
    private parseTrademarkRights;
    /**
     * 生成图形商标筛选器
     */
    private generateGraphicFilters;
    /**
     * 生成文字商标统计
     */
    private generateSidebarStats;
    /**
     * 格式化尼斯分类
     */
    private formatNiceClasses;
    /**
     * 获取国家名称
     */
    private getCountryName;
    /**
     * 空响应
     */
    private emptyGraphicResponse;
    private emptyTextResponse;
    /**
     * 代理图形商标结果中的图片到 OSS
     */
    private proxyGraphicResultImages;
}
export declare const trademarkModule: TrademarkModule;
//# sourceMappingURL=trademarkModule.d.ts.map