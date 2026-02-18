/**
 * 版权检测模块 (Copyright Detection)
 * 使用 Firecrawl 爬取真实电商平台和图库进行图片溯源
 * 数据源：Amazon, eBay, AliExpress, Etsy, Shutterstock 等 10+ 个源
 *
 * 相似度阈值：
 * - 100-70: 疑似侵权 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 *
 * Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6
 */
import { SeedResult, ImageData } from '../models/types';
import { CopyrightDetectionResponse } from '../models/responses';
export declare class CopyrightModule {
    private apiClient;
    /**
     * 分析产品图片的版权风险 - 输出标准 JSON 格式
     */
    analyze(seedResult: SeedResult): Promise<CopyrightDetectionResponse>;
    /**
     * 搜索电商平台
     * 使用 searchWithImages 获取带图片的搜索结果
     * 从 markdown 中提取真实的产品图片 URL
     * 使用 extractProductDataFromMarkdown 从 markdown 中提取结构化数据
     */
    private searchEcommercePlatforms;
    /**
     * 从 markdown 中提取产品图片 URL
     * 优先提取电商平台 CDN 的产品图片（带有效后缀）
     * 增强版：支持更多电商平台和图片格式
     */
    private extractProductImagesFromMarkdown;
    /**
     * 从 URL 推断产品图片（后备方案）
     * 仅用于无法从 markdown 提取图片时
     */
    private inferProductImageFromUrl;
    /**
     * 补充电商搜索 - 使用 searchWithImages 获取图片
     * 使用 extractProductDataFromMarkdown 从 markdown 中提取结构化数据
     */
    private supplementEcommerceSearch;
    /**
     * 搜索图库网站
     */
    private searchStockSites;
    /**
     * 搜索 TRO 数据库
     */
    private searchTroDatabase;
    /**
     * 生成 AI 分析报告
     */
    private generateAnalysisReport;
    /**
     * 构建全网扫描 Tab
     */
    private buildGlobalScanTab;
    /**
     * 构建 TRO 比对 Tab
     */
    private buildTroMatchTab;
    /**
     * 获取图片描述
     */
    private getImageDescription;
    /**
     * 判断是否是品牌官网
     */
    private isBrandSite;
    /**
     * 从 URL 提取平台名称
     */
    private extractPlatformFromUrl;
    /**
     * 提取平台名称
     */
    private extractPlatformName;
    /**
     * 从标题提取权利人
     */
    private extractOwnerFromTitle;
    /**
     * 去重搜索结果
     */
    private deduplicateResults;
    /**
     * 空响应
     */
    private emptyResponse;
    /**
     * 分析直接上传的图片
     */
    analyzeImage(image: ImageData): Promise<CopyrightDetectionResponse>;
    /**
     * 解析 JSON 响应
     */
    private parseResponse;
    /**
     * 代理全网扫描结果中的图片到 OSS
     */
    private proxyGlobalScanImages;
    /**
     * 代理 TRO 比对结果中的图片到 OSS
     */
    private proxyTroMatchImages;
}
export declare const copyrightModule: CopyrightModule;
//# sourceMappingURL=copyrightModule.d.ts.map