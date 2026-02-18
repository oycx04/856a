# Implementation Plan

## 核心服务

- [x] 1. 创建 SearchCrawlerService 核心服务
  - [x] 1.1 创建 `src/services/searchCrawler.ts` 文件
    - 实现 `searchAndGetDetailUrls` 方法：调用 Firecrawl Search API，提取详情页 URL
    - 实现 `scrapeDetailPages` 方法：并发爬取详情页，获取 markdown/html/links/images
    - 实现 `searchCrawlExtract` 方法：完整的搜索→爬取→提取流程
    - _需求: 1.1, 2.1, 3.1, 4.1, 5.1, 6.1_

  - [x] 1.2 实现详情页 URL 提取逻辑
    - 从搜索结果中提取详情页链接
    - 过滤掉非详情页链接（如分类页、搜索页）
    - 支持配置搜索结果数量限制
    - _需求: 1.3, 2.3, 3.3, 4.3_

  - [x] 1.3 实现并发爬取控制
    - 使用 p-limit 控制并发数（默认 3）
    - 实现请求间隔（默认 1 秒）
    - 实现超时和重试机制
    - _需求: 9.1, 9.2, 9.3_

## 模块1: 外观专利检测

- [x] 2. 创建 DesignPatentExtractor 数据提取器
  - [x] 2.1 创建 `src/extractors/designPatentExtractor.ts` 文件
    - 实现 `extract` 方法：从详情页内容提取外观专利数据
    - 提取专利号、标题（中英文）、国家代码
    - 提取申请人、受让人信息
    - 提取申请日、授权日、到期日
    - 提取洛迦诺分类信息
    - _需求: 1.2, 1.3, 1.5_

  - [x] 2.2 实现 Google Patents 适配器
    - 创建 `src/adapters/googlePatentsAdapter.ts`
    - 实现专利号提取（从 URL 和页面内容）
    - 实现专利图纸 URL 提取和构建
    - _需求: 1.1, 1.4_

  - [x] 2.3 实现外观专利输出格式化
    - 创建 `src/formatters/designPatentFormatter.ts`
    - 生成 card_view 数据
    - 生成 detail_view 数据（含 timeline、classification_info、people）
    - 生成 dashboard 统计信息
    - _需求: 1.3, 1.5_

## 模块2: 发明专利检测

- [x] 3. 创建 InventionPatentExtractor 数据提取器
  - [x] 3.1 创建 `src/extractors/inventionPatentExtractor.ts` 文件
    - 实现 `extract` 方法：从详情页内容提取发明专利数据
    - 提取专利号、标题、国家代码
    - 提取摘要（中英文）
    - 提取权利要求书
    - 提取说明书全文（分段）
    - _需求: 2.2, 2.3, 2.4_

  - [x] 3.2 实现 FreePatentsOnline 适配器
    - 创建 `src/adapters/freePatentsOnlineAdapter.ts`
    - 实现专利号提取
    - 实现摘要和权利要求提取
    - _需求: 2.1_

  - [x] 3.3 实现发明专利输出格式化
    - 创建 `src/formatters/inventionPatentFormatter.ts`
    - 生成 card_view 数据
    - 生成 detail_view 数据（含 tabs 结构：abstract、drawings、claims、description_full_text）
    - 生成 timeline 和 links
    - _需求: 2.3, 2.4, 2.5_

## 模块3: 图形商标检测

- [x] 4. 创建 GraphicTrademarkExtractor 数据提取器
  - [x] 4.1 创建 `src/extractors/graphicTrademarkExtractor.ts` 文件
    - 实现 `extract` 方法：从详情页内容提取图形商标数据
    - 提取品牌名称、Logo URL、所有人
    - 提取注册号、管辖区信息
    - 提取尼斯分类、状态、日期
    - _需求: 3.2, 3.3_

  - [x] 4.2 实现 Trademarkia 适配器
    - 创建 `src/adapters/trademarkiaAdapter.ts`
    - 实现商标信息提取
    - 实现 Logo 图片 URL 提取
    - _需求: 3.1_

  - [x] 4.3 实现 Justia Trademarks 适配器
    - 创建 `src/adapters/justiaTrademarkAdapter.ts`
    - 实现商标信息提取
    - _需求: 3.1_

  - [x] 4.4 实现图形商标输出格式化
    - 创建 `src/formatters/graphicTrademarkFormatter.ts`
    - 生成 card_view 数据
    - 生成 detail_view 数据（含 intelligent_summary、fields、timeline）
    - _需求: 3.3, 3.4_

## 模块4: 文字商标检测

- [x] 5. 创建 TextTrademarkExtractor 数据提取器
  - [x] 5.1 创建 `src/extractors/textTrademarkExtractor.ts` 文件
    - 实现 `extract` 方法：从详情页内容提取文字商标数据
    - 提取关键词、风险等级、标签
    - 提取各管辖区的商标权利信息
    - _需求: 4.2, 4.3_

  - [x] 5.2 实现 TRO 风险检测
    - 创建 `src/services/troDetector.ts`
    - 实现 SellerDefense 数据源爬取
    - 实现 Justia Dockets 数据源爬取
    - 实现 TRO 风险标记
    - _需求: 4.2_

  - [x] 5.3 实现通用词过滤
    - 创建 `src/services/genericWordFilter.ts`
    - 实现 Urban Dictionary 查询（排除俚语）
    - 实现 Acronym Finder 查询（排除缩写）
    - _需求: 4.1_

  - [x] 5.4 实现文字商标输出格式化
    - 创建 `src/formatters/textTrademarkFormatter.ts`
    - 生成 keyword_view 数据（含 tags、ai_suggestion、text_indices）
    - 生成 detail_view 数据（含 jurisdictions）
    - 生成 sidebar_stats 统计
    - _需求: 4.3, 4.4, 4.5_

## 模块5: 政策合规检测

- [x] 6. 创建 PolicyExtractor 数据提取器
  - [x] 6.1 创建 `src/extractors/policyExtractor.ts` 文件
    - 实现 `extract` 方法：从详情页内容提取政策合规数据
    - 提取风险特征（feature_name、relevance_level、reason、suggestion）
    - 提取证据引用（evidence_quote）
    - _需求: 5.2_

  - [x] 6.2 实现平台政策数据源爬取
    - 创建 `src/adapters/platformPolicyAdapter.ts`
    - 实现 Amazon Seller Central 政策爬取
    - 实现 eBay Security Center 政策爬取
    - _需求: 5.1_

  - [x] 6.3 实现法规认证数据源爬取
    - 创建 `src/adapters/regulationAdapter.ts`
    - 实现 CPSC、FCC、FDA 数据源爬取
    - _需求: 5.1_

  - [x] 6.4 实现政策合规输出格式化
    - 创建 `src/formatters/policyFormatter.ts`
    - 生成 risk_features 数据
    - 生成 compliance_overview 矩阵
    - 生成 violation_details（按国家分组）
    - _需求: 5.3, 5.4, 5.5_

## 模块6: 版权检测

- [x] 7. 创建 CopyrightExtractor 数据提取器
  - [x] 7.1 创建 `src/extractors/copyrightExtractor.ts` 文件
    - 实现 `extract` 方法：从详情页内容提取版权检测数据
    - 提取产品信息（platform、title、product_url）
    - 提取图片 URL 列表
    - _需求: 6.2_

  - [x] 7.2 实现电商平台数据源爬取
    - 创建 `src/adapters/ecommerceAdapter.ts`
    - 实现 Amazon、eBay、Walmart 等平台爬取
    - 实现产品图片提取
    - _需求: 6.1_

  - [x] 7.3 实现图库数据源爬取
    - 创建 `src/adapters/stockImageAdapter.ts`
    - 实现 Shutterstock、Getty Images 等图库爬取
    - 实现版权所有人提取
    - _需求: 6.1_

  - [x] 7.4 实现版权检测输出格式化
    - 创建 `src/formatters/copyrightFormatter.ts`
    - 生成 analysis_report 数据
    - 生成 tabs 数据（ai_tro_match、global_scan）
    - _需求: 6.3, 6.4, 6.5_

## 模块7: 综合雷达评估

- [x] 8. 创建 RadarAggregator 聚合器
  - [x] 8.1 创建 `src/aggregators/radarAggregator.ts` 文件
    - 实现 `aggregate` 方法：聚合所有模块结果
    - 计算各维度分数（TRO、专利、商标、政策、版权）
    - 计算综合风险分数（加权计算）
    - _需求: 7.1, 7.2_

  - [x] 8.2 实现风险等级计算
    - 实现权重配置（TRO 35%、专利 25%、商标 20%、版权 10%、政策 10%）
    - 实现风险等级阈值判断（high ≥70、medium 40-70、low 20-40、safe <20）
    - 实现 TRO 命中特殊规则（直接判定为 high）
    - _需求: 7.2_

  - [x] 8.3 实现综合雷达输出格式化
    - 创建 `src/formatters/radarFormatter.ts`
    - 生成 radar_chart 数据
    - 生成 risk_factors 列表（按分数降序）
    - 生成 summary 统计
    - _需求: 7.3, 7.4, 7.5_

## 图片过滤服务

- [x] 9. 创建 ImageFilterService 图片过滤服务
  - [x] 9.1 创建 `src/services/imageFilter.ts` 文件
    - 实现 `filterImages` 方法：过滤模块相关图片
    - 实现 `selectBestThumbnail` 方法：选择最佳缩略图
    - 实现 `isValidImage` 方法：验证图片 URL
    - _需求: 8.1, 8.2, 8.3, 8.4_

  - [x] 9.2 实现图片过滤规则
    - 排除网站 logo 图片（logo、icon、favicon）
    - 排除广告和装饰性图片（banner、ad、promo）
    - 排除 UI 元素（arrow、chevron、menu）
    - 排除特定网站的无关图片（justatic.com、images/G/、images/S/）
    - _需求: 8.1_

  - [x] 9.3 实现各模块图片识别
    - 识别专利图片 URL 模式（patentimages.storage.googleapis.com 等）
    - 识别商标图片 URL 模式（static.trademarkia.com 等）
    - 识别电商图片 URL 模式（m.media-amazon.com 等）
    - _需求: 8.2, 8.3, 8.4_

## 错误处理和日志

- [x] 10. 实现错误处理和日志
  - [x] 10.1 创建错误类型定义
    - 在 `src/models/errors.ts` 中定义 CrawlError 类型
    - 定义 CrawlErrorType 枚举
    - 实现错误重试判断逻辑
    - _需求: 9.1, 9.2_

  - [x] 10.2 实现错误处理策略
    - 搜索失败：记录错误，返回空结果
    - 单页爬取失败：记录错误，继续处理其他页面
    - 提取失败：使用默认值或标记为缺失
    - 图片不可用：设置 unavailable_reason 字段
    - _需求: 9.1, 9.2, 9.3, 8.5_

  - [x] 10.3 实现日志记录
    - 记录每个步骤的处理时间
    - 记录成功/失败数量统计
    - 记录错误详情和原始数据
    - _需求: 9.4, 9.5_

## 测试

- [x] 11. 集成测试
  - [x] 11.1 创建各模块提取器测试
    - 测试 DesignPatentExtractor
    - 测试 InventionPatentExtractor
    - 测试 GraphicTrademarkExtractor
    - 测试 TextTrademarkExtractor
    - 测试 PolicyExtractor
    - 测试 CopyrightExtractor
    - 测试 RadarAggregator
    - _需求: 1.3, 2.3, 3.3, 4.4, 5.3, 6.3, 7.3_

  - [x] 11.2 创建端到端测试脚本
    - 创建 `src/test-search-crawl-extract.ts`
    - 测试完整的搜索→爬取→提取流程
    - 验证输出 JSON 格式符合 API-Data-Models-Backup.md
    - 验证图片 URL 可访问性
    - _需求: 1.3, 2.3, 3.3, 4.4, 5.3, 6.3, 7.3_
