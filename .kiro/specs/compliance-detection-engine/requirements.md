# 需求文档

## 引言

跨境合规检测引擎是一个智能化的后端系统，旨在帮助跨境电商卖家快速识别产品的知识产权风险。系统采用"单链接输入 -> 异步多模态分析 -> 块状输出"的架构，通过整合 Firecrawl 网页抓取和 Gemini 多模态分析能力，对产品进行全方位的合规检测，包括 TRO 风险、专利侵权、商标侵权、政策违规和版权问题。

## 术语表

- **TRO (Temporary Restraining Order)**: 临时限制令，美国法院针对知识产权侵权发出的紧急禁令
- **LOC (Library of Congress Classification)**: 美国国会图书馆分类法，用于产品分类
- **Firecrawl**: 网页抓取服务，用于动态页面内容提取
- **Gemini**: Google 的多模态 AI 模型，支持文本和视觉分析
- **综合雷达 (Summary Radar)**: 聚合所有检测模块结果的风险评估视图
- **种子层 (Seed Layer)**: 系统的输入解析和特征提取层

## 需求

### 需求 1: 系统输入处理

**用户故事:** 作为一个跨境电商卖家，我想要通过提交产品 URL 或图片来启动合规检测，以便快速了解产品的知识产权风险。

#### 验收标准

1. WHEN 用户提交一个有效的产品 URL THEN 系统 SHALL 接受该 URL 并返回任务 ID
2. WHEN 用户提交一个有效的图片文件 THEN 系统 SHALL 接受该图片并返回任务 ID
3. WHEN 用户提交无效的 URL 格式 THEN 系统 SHALL 返回格式错误提示
4. WHEN 用户提交不支持的图片格式 THEN 系统 SHALL 返回格式不支持的错误提示
5. WHEN 用户提交的图片超过大小限制 THEN 系统 SHALL 返回文件过大的错误提示
6. THE 系统 SHALL 支持 PNG、JPG、JPEG、WEBP 图片格式
7. THE 系统 SHALL 限制单个图片文件大小不超过 10MB

### 需求 2: 检测模式选择

**用户故事:** 作为一个跨境电商卖家，我想要选择不同的检测模式，以便根据产品类型获得最相关的检测结果。

#### 验收标准

1. THE 系统 SHALL 提供三种检测模式：综合雷达检测、实物图检测、线条图检测
2. WHEN 用户选择综合雷达检测模式 THEN 系统 SHALL 执行所有检测模块并聚合结果
3. WHEN 用户选择实物图检测模式 THEN 系统 SHALL 优先使用视觉特征进行专利和商标匹配
4. WHEN 用户选择线条图检测模式 THEN 系统 SHALL 针对设计图纸进行外观专利检测
5. WHEN 用户未指定检测模式 THEN 系统 SHALL 默认使用综合雷达检测模式

### 需求 3: 种子层 - 动态页面抓取

**用户故事:** 作为系统，我需要从产品 URL 中提取页面内容，以便后续模块进行分析。

#### 验收标准

1. WHEN 系统接收到产品 URL THEN Seed_Layer SHALL 调用 Firecrawl 服务抓取页面内容
2. WHEN Firecrawl 成功返回页面内容 THEN Seed_Layer SHALL 提取 HTML、文本和图片资源
3. WHEN 目标页面需要 JavaScript 渲染 THEN Firecrawl SHALL 等待页面完全加载后再提取内容
4. IF Firecrawl 抓取超时 THEN Seed_Layer SHALL 记录错误并返回抓取失败状态
5. IF 目标页面返回 4xx 或 5xx 错误 THEN Seed_Layer SHALL 记录 HTTP 状态码并返回页面不可访问状态
6. THE Seed_Layer SHALL 在 30 秒内完成页面抓取操作

### 需求 4: 种子层 - 文本特征提取

**用户故事:** 作为系统，我需要从页面内容中提取结构化的文本特征，以便进行商标和政策检测。

#### 验收标准

1. WHEN Seed_Layer 获取到页面 HTML THEN 系统 SHALL 调用 Gemini 解析产品标题、描述、品牌名称
2. WHEN Gemini 解析完成 THEN 系统 SHALL 返回结构化的文本特征对象
3. THE 文本特征对象 SHALL 包含：产品标题、产品描述、品牌名称、关键词列表、价格信息
4. IF Gemini 解析失败 THEN 系统 SHALL 使用正则表达式进行降级解析
5. WHEN 页面内容为空 THEN 系统 SHALL 返回空特征对象并标记解析状态为"无内容"

### 需求 5: 种子层 - 视觉特征转译

**用户故事:** 作为系统，我需要从产品图片中提取视觉特征，以便进行专利和版权检测。

#### 验收标准

1. WHEN Seed_Layer 获取到产品图片 THEN 系统 SHALL 调用 Gemini Vision 分析图片内容
2. WHEN Gemini Vision 分析完成 THEN 系统 SHALL 返回视觉特征描述
3. THE 视觉特征描述 SHALL 包含：产品形状、颜色特征、设计元素、文字内容、Logo 识别结果
4. IF 图片质量过低 THEN 系统 SHALL 返回低质量警告并尝试增强处理
5. IF Gemini Vision 调用失败 THEN 系统 SHALL 记录错误并标记视觉分析状态为"失败"
6. THE 系统 SHALL 支持批量处理多张产品图片

### 需求 6: 综合雷达预测模块

**用户故事:** 作为一个跨境电商卖家，我想要看到产品的综合风险评估，以便快速判断产品是否安全上架。

#### 验收标准

1. WHEN 所有检测模块完成分析 THEN Radar_Module SHALL 聚合各模块的风险评分
2. THE Radar_Module SHALL 计算综合风险等级：高风险、中风险、低风险、安全
3. WHEN 检测到 TRO 案件匹配 THEN Radar_Module SHALL 将风险等级标记为"高风险"
4. THE Radar_Module SHALL 生成风险雷达图数据，包含各维度的风险分值
5. WHEN 存在多个风险因素 THEN Radar_Module SHALL 按严重程度排序展示
6. THE 综合风险评分 SHALL 基于加权算法计算，TRO 权重最高

### 需求 7: 外观专利检测模块

**用户故事:** 作为一个跨境电商卖家，我想要检测产品是否侵犯外观专利，以便避免专利侵权诉讼。

#### 验收标准

1. WHEN Design_Patent_Module 接收到视觉特征 THEN 系统 SHALL 在专利数据库中进行相似性检索
2. WHEN 检索到相似外观专利 THEN 系统 SHALL 提取专利元数据：专利号、权利人、申请日、授权日、专利状态
3. THE Design_Patent_Module SHALL 计算产品与专利的视觉相似度分数（0-100分）
4. WHEN 视觉相似度在 100-70 分范围 THEN 系统 SHALL 标记为"疑似侵权"（CRITICAL）
5. WHEN 视觉相似度在 70-40 分范围 THEN 系统 SHALL 标记为"高风险"（HIGH）
6. WHEN 视觉相似度低于 40 分 THEN 系统 SHALL 标记为"低风险"（LOW）
7. THE Design_Patent_Module SHALL 计算专利剩余有效期并展示时间轴
8. IF 专利已过期 THEN 系统 SHALL 标记为"专利已失效，风险较低"
9. THE 系统 SHALL 支持美国 USPTO、中国 CNIPA、欧洲 EPO 专利数据源
10. THE Design_Patent_Module SHALL 通过 Firecrawl 搜索返回至少 50 个相关外观专利结果
11. THE 输出 SHALL 支持列表态（card_view）和详情态（detail_view）的嵌套 JSON 结构
12. THE card_view SHALL 包含：id、title_en、title_cn、patent_no、country_code、country_name、thumbnail_url、risk_tags
13. THE detail_view SHALL 包含：status_badge、visual_comparison（user_upload_crop、patent_drawing、similarity_score）、timeline（date、title、sub_info、is_highlight、is_future）、classification_info（type、jurisdiction、class_code、class_desc、sub_class_desc）、people（assignee、applicant）、all_drawings
14. THE dashboard SHALL 包含 stats（valid_count、expired_count）和 filters（loc_categories、jurisdictions）
15. THE risk_tags 数组每项 SHALL 包含：label（风险标签文本）、level（CRITICAL/HIGH/LOW）、color（red/orange/green）

### 需求 7.5: 发明专利检测模块

**用户故事:** 作为一个跨境电商卖家，我想要检测产品是否侵犯发明专利，以便避免专利侵权诉讼。

#### 验收标准

1. WHEN Invention_Patent_Module 接收到文本特征和视觉特征 THEN 系统 SHALL 在专利数据库中进行技术方案检索
2. WHEN 检索到相似发明专利 THEN 系统 SHALL 提取专利元数据：专利号、权利人、申请日、授权日、专利状态
3. THE Invention_Patent_Module SHALL 计算产品与专利的技术相似度分数（0-100分）
4. WHEN 技术相似度在 100-70 分范围 THEN 系统 SHALL 标记为"疑似侵权"（CRITICAL）
5. WHEN 技术相似度在 70-40 分范围 THEN 系统 SHALL 标记为"高风险"（HIGH）
6. WHEN 技术相似度低于 40 分 THEN 系统 SHALL 标记为"低风险"（LOW）
7. THE Invention_Patent_Module SHALL 通过 Firecrawl 搜索返回至少 50 个相关发明专利结果
8. THE user_context SHALL 包含：product_name、technical_summary、extraction_tags（AI提取的技术关键词数组）
9. THE card_view SHALL 包含：id、patent_no、country_code、country_name、title、thumbnail_url、risk_tag（风险标签文本）
10. THE detail_view.header SHALL 包含：status_badge（label、color）、patent_no、title
11. THE detail_view.tabs.abstract SHALL 包含：text_en（英文摘要）、text_cn（中文翻译）、main_drawing
12. THE detail_view.tabs.drawings SHALL 为附图 URL 数组
13. THE detail_view.tabs.claims SHALL 为权利要求数组，每项包含 index 和 text
14. THE detail_view.tabs.description_full_text SHALL 为段落数组，每项包含：section_title（可选）、content、is_risk_highlight（布尔值）、risk_reason（当 is_risk_highlight 为 true 时的风险原因）
15. THE detail_view.timeline SHALL 为时间轴数组，每项包含：date、title、is_future（布尔值）、is_highlight（可选布尔值）
16. THE detail_view.links SHALL 包含：source_url、pdf_url
17. THE filters.validity SHALL 为有效性筛选数组，每项包含：label、count、value、checked（可选布尔值）

### 需求 8: 图形商标检测模块

**用户故事:** 作为一个跨境电商卖家，我想要检测产品是否使用了他人的注册图形商标，以便避免商标侵权。

#### 验收标准

1. WHEN Visual_Trademark_Module 接收到视觉特征 THEN 系统 SHALL 进行图形商标匹配
2. WHEN 匹配到注册图形商标 THEN 系统 SHALL 返回商标详情：商标号、权利人、注册类别、有效期
3. THE Visual_Trademark_Module SHALL 计算图形相似度分数（0-100分）
4. WHEN 图形相似度在 100-70 分范围 THEN 系统 SHALL 标记为"疑似侵权"（CRITICAL）
5. WHEN 图形相似度在 70-40 分范围 THEN 系统 SHALL 标记为"高风险"（HIGH）
6. WHEN 图形相似度低于 40 分 THEN 系统 SHALL 标记为"低风险"（LOW）
7. THE Visual_Trademark_Module SHALL 通过 Firecrawl 搜索返回至少 50 个相关图形商标结果
8. THE user_context SHALL 包含：original_image（原始产品图）、crop_image（用户框选的切片）、detected_text（OCR识别文字）、detected_class（AI推断的尼斯分类）、search_query_used（实际搜索词）
9. THE filters.status SHALL 为状态筛选数组，每项包含：label（如"已注册 (Registered)"）、count、value（live/pending/dead）、checked（可选布尔值）
10. THE filters.nice_class SHALL 为国际分类筛选数组，每项包含：label（如"[09类] 3C、电动工具、科研仪器"）、count、value
11. THE filters.jurisdiction SHALL 为受理局筛选数组，每项包含：label（如"🇺🇸 US 美国"）、count、value
12. THE card_view SHALL 包含：id、brand_name、logo_url（商标图，通常黑白）、owner、reg_no、jurisdiction（code、name、flag）、risk_tag（label、is_flagged）
13. THE detail_view.header SHALL 包含：title（固定为"商标详情"）
14. THE detail_view.intelligent_summary SHALL 包含：status_text（如"已注册 (1)"）、items 数组（每项包含 flag 和 text）
15. THE detail_view.fields SHALL 为字段数组，每项包含：label、value、copyable（可选布尔值）、tag_color（可选，如"green"）
16. THE detail_view.timeline SHALL 为商标进度时间轴数组，每项包含：step（步骤序号）、title、date（可为 null）、status（completed/current/future）
17. IF 商标处于异议期或无效宣告程序中 THEN 系统 SHALL 标记商标状态为"不稳定"

### 需求 8.5: 文本商标检测模块

**用户故事:** 作为一个跨境电商卖家，我想要检测产品描述中是否使用了他人的注册文本商标，以便避免商标侵权。

#### 验收标准

1. WHEN Text_Trademark_Module 接收到文本特征 THEN 系统 SHALL 扫描文本中的商标关键词
2. WHEN 检测到疑似商标文本 THEN 系统 SHALL 高亮标记并查询商标数据库
3. THE Text_Trademark_Module SHALL 计算文本匹配相似度分数（0-100分）
4. WHEN 文本相似度在 100-70 分范围 THEN 系统 SHALL 标记为"疑似侵权"（CRITICAL）
5. WHEN 文本相似度在 70-40 分范围 THEN 系统 SHALL 标记为"高风险"（HIGH）
6. WHEN 文本相似度低于 40 分 THEN 系统 SHALL 标记为"低风险"（LOW）
7. THE Text_Trademark_Module SHALL 通过 Firecrawl 搜索返回至少 50 个相关文本商标结果
8. THE user_context SHALL 包含：full_text（完整产品描述，标题+五点+描述拼接）、total_suggestions（AI替换建议总数）
9. THE sidebar_stats.high_risk SHALL 包含：count、label（"高风险词"）、keywords 数组
10. THE sidebar_stats.medium_risk SHALL 包含：count、label（"中风险词"）、keywords 数组
11. THE sidebar_stats.ignored SHALL 包含：count、label（"已过滤低风险词"）、keywords 数组
12. THE results 数组每项 SHALL 包含：keyword、risk_level（CRITICAL/HIGH/MEDIUM/LOW）、risk_label（如"高风险"）、tags 数组（每项包含 text 和 style，如 {text: "TRO权利人", style: "gold_badge"}）、ai_suggestion（替换建议）、text_indices 数组（每项包含 start 和 end 高亮坐标）
13. THE detail_view.jurisdictions SHALL 为按区域分组的数组，每项包含：region_code、region_name、flag、rights 数组
14. THE rights 数组每项 SHALL 包含：owner、is_tro（布尔值）、app_no（可选）、reg_no、status、nice_classes 数组（每项包含 code 和 desc）
15. THE Text_Trademark_Module SHALL 生成权利人画像，包含其商标组合和维权历史

### 需求 9: 政策检测模块

**用户故事:** 作为一个跨境电商卖家，我想要检测产品是否违反平台政策或法规，以便避免产品下架或账号处罚。

#### 验收标准

1. WHEN Policy_Module 接收到文本特征 THEN 系统 SHALL 进行敏感词扫描
2. THE 敏感词库 SHALL 包含：禁售品关键词、管制品关键词、虚假宣传词汇
3. WHEN 检测到敏感词 THEN 系统 SHALL 返回匹配的敏感词及其违规类型
4. THE Policy_Module SHALL 维护平台合规矩阵，覆盖 Amazon、eBay、Shopify、Tiktok、Temu、Fruugo 等主流平台
5. WHEN 产品属于特定类目 THEN 系统 SHALL 检查该类目的特殊合规要求
6. IF 产品涉及认证要求 THEN 系统 SHALL 提示所需的认证类型（如 FDA、CE、FCC）
7. THE Policy_Module SHALL 通过 Firecrawl 搜索返回至少 50 个相关政策法规结果
8. THE user_context SHALL 包含：product_image、risk_badge（整体风险标签如"高风险"）、product_title_en、product_desc_full
9. THE risk_features 数组每项 SHALL 包含：feature_name（如"含电池产品"）、relevance_text（如"非常相关"）、relevance_level（CRITICAL/HIGH/MEDIUM/LOW）、reason（详细理由）、evidence_quote（证据引用）、suggestion（建议，以⚠️开头）
10. THE compliance_overview.headers SHALL 为 ["平台", "限售", "无监管"]
11. THE compliance_overview.rows 数组每项 SHALL 包含：platform（平台名）、restricted_countries（限售国家数组）、no_regulation_countries（无监管国家数组）
12. THE violation_details SHALL 为按平台分组的对象，键为平台名（如"Amazon"、"Tiktok"、"Temu"、"eBay"）
13. THE violation_details 每个平台的值 SHALL 为国家违规数组，每项包含：country（如"澳大利亚 🇦🇺"）、policies 数组
14. THE policies 数组每项 SHALL 包含：desc（违规描述）、tag（类目标签如"电子产品"）

### 需求 10: 版权检测模块

**用户故事:** 作为一个跨境电商卖家，我想要检测产品图片是否侵犯他人版权，以便避免版权投诉。

#### 验收标准

1. WHEN Copyright_Module 接收到产品图片 THEN 系统 SHALL 执行反向图片搜索
2. WHEN 反向搜索返回结果 THEN 系统 SHALL 分析图片来源和使用情况
3. THE Copyright_Module SHALL 尝试溯源到图片的官方来源或原创作者
4. WHEN 图片来源为品牌官网 THEN 系统 SHALL 标记为"疑似盗图风险"
5. WHEN 图片来源为图库网站 THEN 系统 SHALL 检查授权类型
6. IF 无法确定图片来源 THEN 系统 SHALL 标记为"来源不明，建议使用原创图片"
7. THE Copyright_Module SHALL 通过 Firecrawl 搜索返回至少 50 个相关版权检测结果
8. THE Copyright_Module SHALL 计算版权风险分数（0-100分）
9. WHEN 版权风险分数在 100-70 分范围 THEN 系统 SHALL 标记为"疑似侵权"（CRITICAL）
10. WHEN 版权风险分数在 70-40 分范围 THEN 系统 SHALL 标记为"高风险"（HIGH）
11. WHEN 版权风险分数低于 40 分 THEN 系统 SHALL 标记为"低风险"（LOW）
12. THE analysis_report SHALL 包含：ip_name（AI识别的核心IP名称）、risk_level（CRITICAL/HIGH/LOW）、summary_text（Markdown格式的智能分析报告）、reference_links 数组（每项包含 source 和 url）、similar_count（相似来源数量）
13. THE tabs.active_tab SHALL 指定默认选中的标签页（"global_scan" 或 "ai_tro_match"）
14. THE tabs.ai_tro_match SHALL 包含：tab_label（"睿观AI检测"）、risk_label（如"低风险 (93)"）、description（描述文本）、similar_items 数组
15. THE similar_items 数组每项 SHALL 包含：id、image_url、copyright_owner、source_url、tag（如"TRO维权史"或"图库来源"）
16. THE tabs.global_scan SHALL 包含：tab_label（如"全网扫描 (9)"）、items 数组
17. THE global_scan.items 数组每项 SHALL 包含：platform（如"Amazon"）、title、product_url、image_url、risk_tags 数组
18. THE risk_tags 数组每项 SHALL 包含：label（如"标为疑似侵权"）、color（如"purple"）、icon（可选，如"flag"）

### 需求 11: 结果筛选与输出

**用户故事:** 作为一个跨境电商卖家，我想要按条件筛选检测结果，以便快速定位关注的风险类型。

#### 验收标准

1. THE 系统 SHALL 支持按风险等级筛选结果：高、中、低、安全
2. THE 系统 SHALL 支持按风险类型筛选：专利、商标、政策、版权
3. THE 系统 SHALL 支持按专利状态筛选：有效、已过期、待审
4. THE 系统 SHALL 支持按 LOC 分类筛选产品类目
5. WHEN 用户应用筛选条件 THEN 系统 SHALL 实时更新结果列表
6. THE 检测结果 SHALL 以块状结构输出，每个风险项为独立的数据块

### 需求 12: 异步任务处理

**用户故事:** 作为系统，我需要异步处理检测任务，以便支持长时间运行的分析操作。

#### 验收标准

1. WHEN 用户提交检测请求 THEN 系统 SHALL 立即返回任务 ID 和初始状态
2. THE 系统 SHALL 在后台异步执行各检测模块
3. WHEN 任务执行中 THEN 系统 SHALL 提供任务进度查询接口
4. THE 任务状态 SHALL 包含：pending、processing、completed、failed
5. WHEN 任务完成 THEN 系统 SHALL 通过回调或轮询方式通知结果可用
6. IF 任务执行超过最大时限 THEN 系统 SHALL 标记任务为超时并返回部分结果
7. THE 系统 SHALL 支持任务取消操作

### 需求 13: API 设计与错误处理

**用户故事:** 作为一个开发者，我想要通过 RESTful API 集成合规检测服务，以便在自己的系统中使用检测功能。

#### 验收标准

1. THE 系统 SHALL 提供 RESTful API 接口
2. THE API SHALL 使用 JSON 格式进行数据交换
3. WHEN API 调用成功 THEN 系统 SHALL 返回标准化的成功响应结构
4. WHEN API 调用失败 THEN 系统 SHALL 返回包含错误码和错误信息的响应
5. THE 系统 SHALL 实现 API 认证机制（API Key 或 OAuth）
6. THE 系统 SHALL 实现请求频率限制以防止滥用
7. THE API 文档 SHALL 遵循 OpenAPI 3.0 规范
