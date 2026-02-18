# Requirements Document

## Introduction

本功能实现一个完整的"搜索 → 爬取子页面 → 结构化提取"流程，为七个检测模块提供数据支持。每个模块有独立的数据源配置和输出格式，严格按照 API-Data-Models-Backup.md 中定义的 JSON 结构输出。

## 七个模块概览

| 模块 | BlockType | 数据源类型 | 输出格式 |
|------|-----------|-----------|---------|
| 外观专利检测 | `patent` | 专利数据库 | card_view + detail_view |
| 发明专利检测 | `invention_patent` | 专利数据库 | card_view + detail_view (含 tabs) |
| 图形商标检测 | `trademark` (graphic) | 商标数据库 | card_view + detail_view |
| 文字商标检测 | `trademark` (text) | 商标数据库 + TRO 数据源 | keyword_view + detail_view |
| 政策合规检测 | `policy` | 平台政策 + 法规认证 | risk_features + compliance_overview |
| 版权检测 | `copyright` | 电商平台 + 图库 | analysis_report + tabs |
| 综合雷达评估 | `radar` | 聚合所有模块 | radar_chart + risk_factors |

## Glossary

- **Search_Crawler**: 搜索爬取服务，负责执行搜索和子页面爬取
- **Data_Extractor**: 数据提取器，从爬取内容中提取结构化数据
- **Image_Filter**: 图片过滤器，识别并过滤无关图片
- **Module_Formatter**: 模块格式化器，将提取的数据转换为 API 输出格式
- **Data_Source**: 数据源，各模块配置的爬取目标

## Requirements

### Requirement 1: 模块1 - 外观专利检测 (Design Patent)

**User Story:** As a 合规检测系统, I want to 从专利数据库搜索外观专利, so that I can 检测产品外观是否侵权。

#### Acceptance Criteria

1. WHEN 执行外观专利检测 THEN 系统 SHALL 使用以下数据源搜索：
   - Google Patents: `https://patents.google.com/?q={query}&oq={query}`
   - Lens.org: `https://www.lens.org/lens/search/patent/list?q={query}`
   - Justia Patents: `https://patents.justia.com/search?q={query}`
   - PatentGuru: `https://www.patentguru.com/search?q={query}&type=design`
   - Espacenet: `https://worldwide.espacenet.com/patent/search?q={query}`

2. WHEN 提取外观专利数据 THEN 系统 SHALL 提取以下字段：
   - `patent_no`: 专利号 (如 USD123456S)
   - `title_en`: 英文标题
   - `title_cn`: 中文标题
   - `country_code`: 国家代码 (US/CN/EU)
   - `country_name`: 国家名称
   - `thumbnail_url`: 缩略图 URL
   - `risk_tags`: 风险标签数组

3. WHEN 输出外观专利数据 THEN 系统 SHALL 生成符合以下格式的 JSON：
   ```json
   {
     "id": "block-patent-design",
     "type": "patent",
     "content": {
       "module": "patent_detection",
       "data": {
         "dashboard": { "stats": {}, "filters": {} },
         "results": [{ "card_view": {}, "detail_view": {} }]
       }
     }
   }
   ```

4. WHEN 提取专利图片 THEN Image_Filter SHALL 优先选择 patentimages.storage.googleapis.com 域名的图片

5. WHEN 生成 detail_view THEN 系统 SHALL 包含：
   - `status_badge`: 专利状态徽章
   - `visual_comparison`: 视觉对比（用户图片 vs 专利图纸）
   - `timeline`: 时间轴（申请日、授权日、到期日）
   - `classification_info`: 洛迦诺分类信息
   - `people`: 申请人、受让人
   - `all_drawings`: 所有专利图纸 URL

### Requirement 2: 模块2 - 发明专利检测 (Invention Patent)

**User Story:** As a 合规检测系统, I want to 从专利数据库搜索发明专利, so that I can 检测产品技术是否侵权。

#### Acceptance Criteria

1. WHEN 执行发明专利检测 THEN 系统 SHALL 使用以下数据源搜索：
   - Google Patents: `https://patents.google.com/?q={query}&oq={query}`
   - FreePatentsOnline: `https://www.freepatentsonline.com/result.html?query_txt={query}`
   - Justia Patents: `https://patents.justia.com/search?q={query}`
   - Lens.org: `https://www.lens.org/lens/search/patent/list?q={query}`
   - WIPO PATENTSCOPE: `https://patentscope.wipo.int/search/en/search.jsf?query={query}`

2. WHEN 提取发明专利数据 THEN 系统 SHALL 提取以下字段：
   - `patent_no`: 专利号 (如 US10123456B2)
   - `title`: 专利标题
   - `country_code`: 国家代码
   - `thumbnail_url`: 摘要附图 URL
   - `risk_tag`: 风险标签文本

3. WHEN 输出发明专利数据 THEN 系统 SHALL 生成符合以下格式的 JSON：
   ```json
   {
     "id": "block-patent-invention",
     "type": "invention_patent",
     "content": {
       "module": "invention_patent_detection",
       "data": {
         "user_context": { "product_name": "", "technical_summary": "", "extraction_tags": [] },
         "filters": { "validity": [] },
         "results": [{ "card_view": {}, "detail_view": {} }]
       }
     }
   }
   ```

4. WHEN 生成 detail_view THEN 系统 SHALL 包含 tabs 结构：
   - `tabs.abstract`: 摘要（中英文 + 主图）
   - `tabs.drawings`: 附图 URL 列表
   - `tabs.claims`: 权利要求书
   - `tabs.description_full_text`: 说明书全文（分段，含风险高亮）

5. WHEN 生成 detail_view THEN 系统 SHALL 包含：
   - `timeline`: 时间轴
   - `links`: 原文链接和 PDF 下载链接

### Requirement 3: 模块3 - 图形商标检测 (Graphic Trademark)

**User Story:** As a 合规检测系统, I want to 从商标数据库搜索图形商标, so that I can 检测产品 Logo 是否侵权。

#### Acceptance Criteria

1. WHEN 执行图形商标检测 THEN 系统 SHALL 使用以下数据源搜索：
   - Trademarkia: `https://www.trademarkia.com/search?q={query}`
   - Justia Trademarks: `https://trademarks.justia.com/search?q={query}`
   - EUIPO eSearch: `https://euipo.europa.eu/eSearch/#basic/1+1+1+1/100+100+100+100/{query}`
   - WIPO Global Brand DB: 通过 `site:wipo.int branddb {query}` 搜索

2. WHEN 提取图形商标数据 THEN 系统 SHALL 提取以下字段：
   - `brand_name`: 品牌名称
   - `logo_url`: 商标 Logo 图片 URL
   - `owner`: 商标所有人
   - `reg_no`: 注册号
   - `jurisdiction`: 管辖区信息 (code, name, flag)
   - `risk_tag`: 风险标签 (label, is_flagged)

3. WHEN 输出图形商标数据 THEN 系统 SHALL 生成符合以下格式的 JSON：
   ```json
   {
     "id": "block-trademark-graphic",
     "type": "trademark",
     "content": {
       "module": "graphic_trademark_detection",
       "data": {
         "user_context": { "original_image": "", "crop_image": "", "detected_text": "" },
         "filters": { "status": [], "nice_class": [], "jurisdiction": [] },
         "results": [{ "card_view": {}, "detail_view": {} }]
       }
     }
   }
   ```

4. WHEN 生成 detail_view THEN 系统 SHALL 包含：
   - `intelligent_summary`: AI 智能摘要（status_text + items）
   - `fields`: 详细字段列表（注册号、所有人、尼斯分类、状态、日期等）
   - `timeline`: 时间轴（申请日、公告日、注册日）

### Requirement 4: 模块4 - 文字商标检测 (Text Trademark)

**User Story:** As a 合规检测系统, I want to 检测产品文案中的商标关键词, so that I can 识别潜在的商标侵权风险。

#### Acceptance Criteria

1. WHEN 执行文字商标检测 THEN 系统 SHALL 使用以下数据源搜索：
   - Trademarkia: `https://www.trademarkia.com/search?q={query}`
   - Justia Trademarks: `https://trademarks.justia.com/search?q={query}`
   - USPTO TESS: `https://tmsearch.uspto.gov/bin/gate.exe?f=searchss&state=4801:1.1.1&p_s_PARA1={query}`
   - Urban Dictionary: `https://www.urbandictionary.com/define.php?term={query}` (排除通用词)
   - Acronym Finder: `https://www.acronymfinder.com/{query}.html` (排除缩写)

2. WHEN 执行 TRO 风险检测 THEN 系统 SHALL 使用以下数据源：
   - SellerDefense: `site:sellerdefense.cn "{brand}" TRO`
   - Justia Dockets: `site:dockets.justia.com "{brand}" "temporary restraining order"`
   - Chicago Trademark Attorney: `site:chicagotrademarkattorney.net "{brand}" GBC`

3. WHEN 提取文字商标数据 THEN 系统 SHALL 提取以下字段：
   - `keyword`: 检测到的关键词
   - `risk_level`: 风险等级 (HIGH/MEDIUM/LOW)
   - `tags`: 标签数组 (text, style)
   - `ai_suggestion`: AI 建议
   - `text_indices`: 关键词在原文中的位置

4. WHEN 输出文字商标数据 THEN 系统 SHALL 生成符合以下格式的 JSON：
   ```json
   {
     "id": "block-trademark-text",
     "type": "trademark",
     "content": {
       "module": "text_trademark_detection",
       "data": {
         "user_context": { "full_text": "", "total_suggestions": 0 },
         "sidebar_stats": { "high_risk": {}, "medium_risk": {}, "ignored": {} },
         "results": [{ "keyword": "", "risk_level": "", "detail_view": {} }]
       }
     }
   }
   ```

5. WHEN 生成 detail_view THEN 系统 SHALL 包含：
   - `jurisdictions`: 各管辖区的商标权利列表
   - 每个 jurisdiction 包含: region_code, region_name, flag, rights[]
   - 每个 right 包含: owner, is_tro, app_no, reg_no, status, nice_classes[]

### Requirement 5: 模块5 - 政策合规检测 (Policy Compliance)

**User Story:** As a 合规检测系统, I want to 检测产品是否符合平台政策和法规要求, so that I can 识别合规风险。

#### Acceptance Criteria

1. WHEN 执行政策合规检测 THEN 系统 SHALL 使用以下数据源搜索：
   - Amazon Seller Central: `site:sellercentral.amazon.com {category} prohibited restricted`
   - eBay Security Center: `site:ebay.com policy {category} prohibited`
   - CPSC: `site:cpsc.gov {product} safety standard recall`
   - FCC: `site:fcc.gov {product} certification`
   - FDA: `site:fda.gov {product} regulation`

2. WHEN 提取政策合规数据 THEN 系统 SHALL 提取以下字段：
   - `risk_features`: 风险特征列表
     - `feature_name`: 特征名称（如"锂电池"、"蓝牙无线"）
     - `relevance_level`: 相关度 (HIGH/MEDIUM/LOW)
     - `reason`: 原因说明
     - `evidence_quote`: 证据引用
     - `suggestion`: 合规建议

3. WHEN 输出政策合规数据 THEN 系统 SHALL 生成符合以下格式的 JSON：
   ```json
   {
     "id": "block-policy",
     "type": "policy",
     "content": {
       "module": "policy_detection",
       "data": {
         "user_context": { "product_image": "", "risk_badge": "", "product_title_en": "" },
         "risk_features": [],
         "compliance_overview": { "headers": [], "rows": [] },
         "violation_details": {}
       }
     }
   }
   ```

4. WHEN 生成 compliance_overview THEN 系统 SHALL 包含：
   - `headers`: ["平台", "受限国家", "无限制国家"]
   - `rows`: 各平台的合规情况

5. WHEN 生成 violation_details THEN 系统 SHALL 按国家分组：
   - 每个国家包含 policies 数组
   - 每个 policy 包含 desc 和 tag

### Requirement 6: 模块6 - 版权检测 (Copyright Detection)

**User Story:** As a 合规检测系统, I want to 检测产品图片是否存在版权风险, so that I can 识别盗图和图库侵权。

#### Acceptance Criteria

1. WHEN 执行版权检测 THEN 系统 SHALL 使用以下数据源搜索：
   - 电商平台: Amazon, eBay, Walmart, AliExpress, Temu, Etsy
   - 图库网站: Shutterstock, Getty Images, iStock, Adobe Stock

2. WHEN 提取版权检测数据 THEN 系统 SHALL 提取以下字段：
   - `analysis_report`: AI 分析报告
     - `ip_name`: 产品名称
     - `risk_level`: 风险等级
     - `summary_text`: 摘要文本（Markdown）
     - `reference_links`: 参考链接
     - `similar_count`: 相似来源数量

3. WHEN 输出版权检测数据 THEN 系统 SHALL 生成符合以下格式的 JSON：
   ```json
   {
     "id": "block-copyright",
     "type": "copyright",
     "content": {
       "module": "copyright_detection",
       "data": {
         "analysis_report": {},
         "tabs": {
           "active_tab": "global_scan",
           "ai_tro_match": { "similar_items": [] },
           "global_scan": { "items": [] }
         }
       }
     }
   }
   ```

4. WHEN 生成 ai_tro_match 标签页 THEN 系统 SHALL 包含：
   - `similar_items`: TRO 视觉指纹库和图库匹配结果
   - 每个 item 包含: id, image_url, copyright_owner, source_url, tag

5. WHEN 生成 global_scan 标签页 THEN 系统 SHALL 包含：
   - `items`: 全网扫描结果
   - 每个 item 包含: platform, title, product_url, image_url, all_images, risk_tags

### Requirement 7: 模块7 - 综合雷达评估 (Radar Aggregation)

**User Story:** As a 合规检测系统, I want to 聚合所有模块的检测结果, so that I can 提供综合风险评估。

#### Acceptance Criteria

1. WHEN 执行综合雷达评估 THEN 系统 SHALL 聚合以下模块的结果：
   - 外观专利检测
   - 发明专利检测
   - 图形商标检测
   - 文字商标检测
   - 政策合规检测
   - 版权检测

2. WHEN 计算综合风险分数 THEN 系统 SHALL 使用以下权重：
   - TRO 风险: 35%
   - 专利风险: 25%
   - 商标风险: 20%
   - 版权风险: 10%
   - 政策风险: 10%

3. WHEN 输出综合雷达评估 THEN 系统 SHALL 生成符合以下格式的 JSON：
   ```json
   {
     "id": "block-radar",
     "type": "radar",
     "content": {
       "module": "radar_aggregation",
       "data": {
         "overall_score": 75,
         "overall_risk": "high",
         "tro_hit": true,
         "tro_law_firm": "",
         "radar_chart": { "dimensions": [], "values": [], "max_value": 100 },
         "risk_factors": [],
         "summary": { "total_risks": 0, "high_risks": 0, "scan_stats": {} }
       }
     }
   }
   ```

4. WHEN 生成 radar_chart THEN 系统 SHALL 包含：
   - `dimensions`: ["TRO", "专利", "商标", "政策", "版权"]
   - `values`: 各维度分数 (0-100)

5. WHEN 生成 risk_factors THEN 系统 SHALL 包含：
   - 每个因素: name, score, weight, level, description
   - 按分数降序排列

### Requirement 8: 通用 - 图片过滤与提取

**User Story:** As a 合规检测系统, I want to 准确提取各模块相关图片, so that I can 过滤掉无关图片。

#### Acceptance Criteria

1. WHEN 过滤专利图片 THEN Image_Filter SHALL 排除：
   - 网站 logo (包含 logo, icon, favicon)
   - 广告图片 (包含 banner, ad, promo)
   - UI 元素 (包含 arrow, chevron, menu, button)
   - 特定网站资源 (justatic.com, images/G/, images/S/)

2. WHEN 选择专利图片 THEN Image_Filter SHALL 优先：
   - patentimages.storage.googleapis.com (Google Patents)
   - patents.justia.com/patent/*/images (Justia)
   - worldwide.espacenet.com/patent/drawing (Espacenet)

3. WHEN 选择商标图片 THEN Image_Filter SHALL 优先：
   - static.trademarkia.com/images (Trademarkia)
   - trademarks.justia.com/media (Justia)
   - euipo.europa.eu/eSearch/images (EUIPO)

4. WHEN 选择电商图片 THEN Image_Filter SHALL 优先：
   - m.media-amazon.com/images/I/ (Amazon)
   - i.ebayimg.com/images/g/ (eBay)
   - i5.walmartimages.com (Walmart)

5. IF 无法获取图片 THEN 系统 SHALL 设置 `*_unavailable_reason` 字段说明原因

### Requirement 9: 通用 - 错误处理与日志

**User Story:** As a 开发者, I want to 完善的错误处理和日志记录, so that I can 调试和监控爬取过程。

#### Acceptance Criteria

1. WHEN 发生网络错误 THEN 系统 SHALL 记录错误并支持重试（最多 2 次）
2. WHEN 发生解析错误 THEN 系统 SHALL 记录错误详情和原始数据
3. WHEN API 配额耗尽 THEN 系统 SHALL 自动切换到备用 API Key
4. WHEN 爬取完成 THEN 系统 SHALL 输出统计信息（成功/失败数量、耗时）
5. WHEN 处理数据 THEN 系统 SHALL 记录每个步骤的处理时间
