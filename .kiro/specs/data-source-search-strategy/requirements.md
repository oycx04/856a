# 需求文档

## 引言

本功能旨在研究并文档化各数据源的搜索 URL 规律，设计由 Gemini 指挥的模块化智能搜索策略。系统将根据产品特征自动生成按侵权可能性排序的关键词，在 10 个数据源中执行搜索，爬取搜索结果的子页面获取详细信息，并在累计达到 50 个有效结果后停止搜索。

## 术语表

- **Search_URL_Pattern**: 数据源的搜索 URL 模板，包含可替换的查询参数占位符
- **Search_Strategy_Engine**: Gemini 驱动的智能搜索策略引擎，负责生成和排序关键词
- **Keyword_Generator**: 关键词生成器，根据产品特征生成按侵权可能性排序的搜索关键词
- **Result_Aggregator**: 结果聚合器，收集和去重搜索结果，判断是否达到目标数量
- **Sub_Page_Crawler**: 子页面爬虫，负责爬取搜索结果中的详情页链接
- **Module_Executor**: 模块执行器，按顺序执行各检测模块的搜索任务
- **Data_Source**: 数据源，指专利、商标、政策等检测所使用的外部网站
- **Infringement_Score**: 侵权可能性评分，用于对关键词进行优先级排序

## 需求

### 需求 1: 数据源 URL 模式研究与文档化

**用户故事:** 作为开发者，我想要研究并文档化所有模块的所有数据源的搜索 URL 规律，一个都不能遗漏，以便后续搜索时只需灵活填充参数即可构建有效的搜索 URL。

#### 验收标准

1. WHEN 系统初始化时 THEN Search_URL_Pattern 配置 SHALL 包含以下所有数据源的 URL 模板（共 77 个数据源，一个都不能遗漏）：

**TRO 威胁情报数据源（10 个）：**
- SellerDefense 卖家维权网 (sellerdefense.cn)
- Saibei IP 赛贝知识产权 (saibeiip.com)
- MaiJiaSupport 麦家支持 (maijiazhichi.com)
- Hugo 雨果网 (cifnews.com)
- KJ123 跨境123 (kj123.com)
- SellersLawyer (amazonsellerslawyer.com)
- Chicago Trademark Attorney (chicagotrademarkattorney.net)
- Justia Dockets (dockets.justia.com)
- PacerMonitor (pacermonitor.com)
- JUZITO 聚知兔 (juzito.com)

**外观专利数据源（9 个）：**
- Lens.org Patents (lens.org)
- Google Patents Design (patents.google.com)
- WIPO Global Design Database (wipo.int/designdb)
- DesignView TMview (tmdn.org/designview)
- Espacenet Drawings (espacenet.com)
- J-PlatPat Design (j-platpat.inpit.go.jp)
- KIPRIS Design (kipris.or.kr)
- PatentGuru Design (patentguru.com)
- USPTO Vision (pdfpiw.uspto.gov)

**发明专利数据源（10 个）：**
- Google Patents Text (patents.google.com)
- FreePatentsOnline (freepatentsonline.com)
- Justia Patents (patents.justia.com)
- The Lens Scholar (lens.org)
- WIPO PATENTSCOPE (patentscope.wipo.int)
- IP.com Prior Art (priorart.ip.com)
- ResearchGate (researchgate.net)
- IEEE Xplore (ieeexplore.ieee.org)
- PatentBuddy (patentbuddy.com)
- Casetext Patent (casetext.com)

**图形商标数据源（8 个）：**
- Trademarkia Logo Search (trademarkia.com/logo-search)
- WIPO Global Brand DB Image (wipo.int/branddb)
- Justia Trademarks Design Codes (trademarks.justia.com/design-search)
- EUIPO eSearch Plus Image (euipo.europa.eu/eSearch)
- Trademark Elite Device Mark (trademarkelite.com)
- LogoLounge (logolounge.com)
- Pinterest Logo Tags (pinterest.com)
- Yandex Images (yandex.com/images)

**文字商标数据源（11 个）：**
- Trademarkia Text (trademarkia.com)
- Justia Trademarks Text (trademarks.justia.com)
- Gerben Law (gerbenlaw.com)
- Alter.com (alter.com)
- OpenCorporates (opencorporates.com)
- Urban Dictionary (urbandictionary.com)
- Acronym Finder (acronymfinder.com)
- Amazon Brand Registry (brandservices.amazon.com)
- WIPO Global Brand Database (wipo.int/branddb)
- EUIPO eSearch Plus (euipo.europa.eu)
- USPTO TESS (tmsearch.uspto.gov)

**版权/盗图检测 - 电商平台（12 个）：**
- Amazon US (amazon.com)
- Amazon UK (amazon.co.uk)
- Amazon DE (amazon.de)
- Amazon JP (amazon.co.jp)
- eBay (ebay.com)
- Walmart (walmart.com)
- AliExpress (aliexpress.com)
- Temu (temu.com)
- Etsy (etsy.com)
- Alibaba (alibaba.com)
- Wayfair (wayfair.com)
- Shein (shein.com)

**版权/盗图检测 - 图库网站（5 个）：**
- Shutterstock (shutterstock.com)
- Getty Images (gettyimages.com)
- iStock (istockphoto.com)
- Adobe Stock (stock.adobe.com)
- Dreamstime (dreamstime.com)

**政策合规 - 平台政策源（5 个）：**
- Amazon Seller Central Help (sellercentral.amazon.com)
- eBay Security Center (ebay.com/help/policies)
- TikTok Shop Academy (seller-us.tiktok.com)
- Walmart Marketplace (walmart.com)
- Etsy Seller Handbook (etsy.com/seller-handbook)

**政策合规 - 法规认证源（7 个）：**
- CPSC 美国消费品安全委员会 (cpsc.gov)
- FCC 联邦通信委员会 (fcc.gov)
- FDA 食品药品监督管理局 (fda.gov)
- UL Standards (ul.com)
- European Commission Blue Guide (ec.europa.eu)
- IATA Lithium Batteries (iata.org)
- Prop 65 California (p65warnings.ca.gov)

2. WHEN 配置数据源 URL 模板时 THEN Search_URL_Pattern SHALL 支持以下参数占位符：{query}（搜索关键词）、{page}（页码）、{limit}（结果数量）、{country}（国家代码）、{class}（分类代码）
3. WHEN 数据源 URL 模板被解析时 THEN 系统 SHALL 正确替换所有占位符并生成有效的搜索 URL
4. WHEN 数据源返回搜索结果页面时 THEN Sub_Page_Crawler SHALL 能够从页面中提取详情页链接列表
5. IF 数据源的 URL 格式发生变化 THEN 系统 SHALL 支持通过配置文件更新 URL 模板而无需修改代码
6. WHEN 文档化 URL 模式时 THEN 系统 SHALL 为每个数据源记录：搜索 URL 模板、结果页链接提取规则、详情页数据提取规则

### 需求 2: Gemini 智能关键词生成策略

**用户故事:** 作为系统用户，我想要 Gemini 根据产品特征自动生成按侵权可能性排序的搜索关键词，以便优先搜索最可能侵权的内容。

#### 验收标准

1. WHEN 产品信息被输入时 THEN Keyword_Generator SHALL 调用 Gemini 分析产品特征并生成关键词列表
2. WHEN 关键词列表生成后 THEN 每个关键词 SHALL 包含侵权可能性评分（0-100）
3. WHEN 关键词列表返回时 THEN 关键词 SHALL 按侵权可能性评分从高到低排序
4. WHEN 生成关键词时 THEN Keyword_Generator SHALL 考虑以下因素：品牌名称、产品类型、外观特征、技术特征、商标文字
5. WHEN 生成关键词时 THEN Keyword_Generator SHALL 为每个检测模块（专利、商标、版权、政策）生成针对性的关键词
6. IF 产品信息不完整 THEN Keyword_Generator SHALL 基于可用信息生成最佳猜测的关键词

### 需求 3: 模块化搜索执行流程

**用户故事:** 作为系统用户，我想要系统按模块顺序执行搜索，每次只搜索一个关键词，直到累计达到 50 个有效结果后停止。

#### 验收标准

1. WHEN 模块开始执行时 THEN Module_Executor SHALL 从关键词列表中取出第一个关键词
2. WHEN 执行搜索时 THEN Module_Executor SHALL 在所有 10 个数据源中并发搜索当前关键词
3. WHEN 搜索完成后 THEN Result_Aggregator SHALL 收集并去重所有搜索结果
4. WHEN 结果数量不足 50 个时 THEN Module_Executor SHALL 继续搜索下一个关键词
5. WHEN 结果数量达到或超过 50 个时 THEN Module_Executor SHALL 停止当前模块的搜索
6. WHEN 当前模块完成后 THEN Module_Executor SHALL 自动开始下一个模块的搜索
7. IF 所有关键词都已搜索但结果仍不足 50 个 THEN Module_Executor SHALL 返回已收集的所有结果

### 需求 4: 搜索结果子页面爬取

**用户故事:** 作为系统用户，我想要系统爬取搜索结果中的子页面链接，以获取专利、商标等的详细信息。

#### 验收标准

1. WHEN 搜索结果返回时 THEN Sub_Page_Crawler SHALL 从结果中提取所有详情页链接
2. WHEN 爬取详情页时 THEN Sub_Page_Crawler SHALL 使用 Firecrawl 获取页面的完整内容
3. WHEN 详情页内容获取后 THEN 系统 SHALL 提取结构化数据（标题、描述、图片、专利号/商标号等）
4. WHEN 爬取失败时 THEN Sub_Page_Crawler SHALL 记录错误并继续处理其他链接
5. WHEN 爬取完成时 THEN 系统 SHALL 将提取的数据转换为统一的 JSON 格式

### 需求 5: 统一 JSON 输出格式

**用户故事:** 作为系统用户，我想要所有搜索结果以统一的 JSON 格式输出，以便后续处理和展示。

#### 验收标准

1. WHEN 搜索结果被处理时 THEN 系统 SHALL 输出符合预定义 schema 的 JSON 对象
2. WHEN 输出 JSON 时 THEN 每个结果 SHALL 包含以下字段：source（数据源）、url（原始链接）、title（标题）、description（描述）、imageUrl（图片链接）、metadata（元数据）
3. WHEN 输出专利结果时 THEN metadata SHALL 包含：patentNo（专利号）、country（国家）、filingDate（申请日期）、status（状态）
4. WHEN 输出商标结果时 THEN metadata SHALL 包含：regNo（注册号）、owner（权利人）、niceClasses（尼斯分类）、status（状态）
5. WHEN 输出政策结果时 THEN metadata SHALL 包含：platform（平台）、category（类别）、effectiveDate（生效日期）

### 需求 6: 搜索进度追踪与报告

**用户故事:** 作为系统用户，我想要实时了解搜索进度，包括当前关键词、已搜索数据源、已收集结果数量。

#### 验收标准

1. WHEN 搜索开始时 THEN 系统 SHALL 记录开始时间和当前模块名称
2. WHEN 每个关键词搜索完成时 THEN 系统 SHALL 更新进度信息（已搜索关键词数、当前结果数）
3. WHEN 搜索进行中时 THEN 系统 SHALL 提供查询当前进度的接口
4. WHEN 模块搜索完成时 THEN 系统 SHALL 生成搜索报告（总耗时、搜索关键词数、结果数、数据源命中率）
5. IF 搜索过程中发生错误 THEN 系统 SHALL 记录错误详情但不中断整体搜索流程

### 需求 7: 数据源健康检查与故障转移

**用户故事:** 作为系统管理员，我想要系统能够检测数据源的可用性，并在数据源不可用时自动跳过。

#### 验收标准

1. WHEN 系统启动时 THEN 系统 SHALL 对所有配置的数据源执行健康检查
2. WHEN 数据源响应超时或返回错误时 THEN 系统 SHALL 将该数据源标记为不可用
3. WHEN 执行搜索时 THEN 系统 SHALL 跳过标记为不可用的数据源
4. WHEN 数据源被标记为不可用后 THEN 系统 SHALL 定期重试以检测恢复状态
5. IF 超过 50% 的数据源不可用 THEN 系统 SHALL 发出警告但继续使用可用数据源执行搜索

### 需求 8: 搜索结果缓存与去重

**用户故事:** 作为系统用户，我想要系统缓存搜索结果并自动去重，以避免重复爬取和提高效率。

#### 验收标准

1. WHEN 搜索结果返回时 THEN Result_Aggregator SHALL 基于 URL 进行去重
2. WHEN 相同关键词在短时间内再次搜索时 THEN 系统 SHALL 返回缓存的结果
3. WHEN 缓存结果时 THEN 系统 SHALL 设置合理的过期时间（默认 24 小时）
4. WHEN 结果被缓存时 THEN 系统 SHALL 记录缓存时间和来源关键词
5. IF 缓存空间不足 THEN 系统 SHALL 按 LRU 策略清理旧缓存
