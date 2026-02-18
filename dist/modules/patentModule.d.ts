/**
 * 专利检测模块 (外观专利 + 发明专利)
 * 使用 Firecrawl 爬取真实专利数据库进行检索
 * 数据源：Google Patents, Justia, USPTO, WIPO, Espacenet 等 10 个源
 *
 * 相似度阈值：
 * - 100-70: 疑似侵权 (CRITICAL)
 * - 70-40: 高风险 (HIGH)
 * - <40: 低风险 (LOW)
 *
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6
 */
import { SeedResult } from '../models/types';
import { PatentDetectionResponse, InventionPatentDetectionResponse } from '../models/responses';
export declare class PatentModule {
    private apiClient;
    /**
     * 分析产品的专利风险 - 输出标准 JSON 格式
     */
    analyze(seedResult: SeedResult): Promise<PatentDetectionResponse>;
    /**
     * 提取搜索关键词
     * 优化：限制关键词长度，提取核心产品词，过滤无效内容
     */
    private extractKeywords;
    /**
     * 并发搜索所有专利数据源
     * 改进版：直接爬取各数据源网站的搜索页面，然后爬取子链接
     *
     * 工作流程：
     * 1. 构建搜索 URL（如 https://patents.google.com/?q=关键词）
     * 2. 用 Firecrawl 爬取搜索结果页面
     * 3. 从搜索结果页面提取专利详情页链接
     * 4. 爬取每个专利详情页获取完整信息
     */
    private searchAllSources;
    /**
     * 从 markdown 中提取专利图片
     * 专利图片通常来自以下域名：
     * - patentimages.storage.googleapis.com (Google Patents)
     * - patentsgazette.uspto.gov (USPTO)
     * - worldwide.espacenet.com (Espacenet)
     * - patents.justia.com (Justia)
     *
     * 区分外观专利和发明专利：
     * - 外观专利 (Design Patent): 返回商品外观图片（所有视图）
     * - 发明专利 (Utility Patent): 返回专利文章中的技术附图
     */
    private extractPatentImages;
    /**
     * 判断是否是专利图片域名
     */
    private isPatentImageDomain;
    /**
     * 判断 URL 是否是专利页面
     * 过滤掉电商页面、新闻页面等非专利内容
     */
    private isPatentUrl;
    /**
     * 从专利 URL 推断所有图片 URL
     * 返回多张图片（外观专利的多个视图或发明专利的多个附图）
     *
     * 注意：推断的 URL 可能不存在（403/404），因此这只是一个后备方案
     * 优先使用从 markdown 中提取的实际图片 URL
     */
    private inferPatentImageUrls;
    /**
     * 获取专利类型
     */
    private getPatentType;
    /**
     * 补充搜索以达到最小结果数
     */
    private supplementSearch;
    /**
     * 使用 AI 分析原始数据并转换为标准格式
     */
    private analyzeWithAI;
    /**
     * 分析一批专利数据
     */
    private analyzeBatch;
    /**
     * 构建标准专利结果对象
     * 改进数据提取逻辑，减少 N/A 和空值
     * 优先使用从 Firecrawl markdown 中提取的数据
     */
    private buildPatentResult;
    /**
     * 生成 Dashboard 统计数据
     */
    private generateDashboard;
    /**
     * 从 URL 中提取专利信息
     */
    private extractPatentInfoFromUrl;
    /**
     * 获取国家名称
     */
    private getCountryName;
    /**
     * 解析 JSON 数组响应
     */
    private parseArrayResponse;
    /**
     * 计算专利到期日（申请日 + 20 年）
     */
    private calculateExpiryDate;
    /**
     * 计算公开日（申请日 + 18 个月）
     */
    private calculatePublicationDate;
    /**
     * 验证并获取有效值（排除 N/A、Unknown、空值等）
     */
    private getValidValue;
    /**
     * 从标题中提取专利号
     */
    private extractPatentNoFromTitle;
    /**
     * 从专利号推断国家代码
     */
    private inferCountryFromPatentNo;
    /**
     * 生成唯一专利 ID
     */
    private generatePatentId;
    /**
     * 从标题和描述中提取权利人
     */
    private extractAssigneeFromText;
    /**
     * 简单翻译标题（如果是英文）
     */
    private translateTitle;
    /**
     * 分析发明专利风险 - 输出标准 JSON 格式
     * 发明专利关注技术原理和权利要求，而非外观
     */
    analyzeInvention(seedResult: SeedResult): Promise<InventionPatentDetectionResponse>;
    /**
     * 提取技术关键词（用于发明专利搜索）
     */
    private extractTechnicalKeywords;
    /**
     * 搜索发明专利数据源
     * 搜索发明专利数据源
     * 改进版：直接爬取各数据源网站的搜索页面
     * 使用 crawlDataSourceSearch 直接从数据源网站搜索和爬取
     * 使用 extractPatentMainImage 精准提取专利附图
     */
    private searchInventionPatents;
    /**
     * 补充发明专利搜索
     */
    private supplementInventionSearch;
    /**
     * 使用 AI 分析发明专利
     */
    private analyzeInventionWithAI;
    /**
     * 分析一批发明专利数据
     */
    private analyzeInventionBatch;
    /**
     * 构建发明专利结果对象
     * 改进数据提取逻辑，减少 N/A 和空值
     */
    private buildInventionPatentResult;
    /**
     * 直接爬取 Google Patents 搜索页面（外观专利）
     * 从 https://patents.google.com/ 搜索并提取外观专利列表
     */
    private crawlGooglePatentsDesignSearch;
    /**
     * 直接爬取 Google Patents 搜索页面
     * 从 https://patents.google.com/ 搜索并提取专利列表
     * 然后爬取每个专利详情页获取完整数据
     */
    private crawlGooglePatentsSearch;
    /**
     * 从 Google Patents 搜索结果中提取专利链接
     */
    private extractGooglePatentLinks;
    /**
     * 代理专利结果中的图片到 OSS
     * 解决跨域和防盗链问题
     */
    private proxyResultImages;
    /**
     * 代理发明专利结果中的图片到 OSS
     */
    private proxyInventionResultImages;
}
export declare const patentModule: PatentModule;
//# sourceMappingURL=patentModule.d.ts.map