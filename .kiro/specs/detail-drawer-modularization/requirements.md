# 需求文档

## 引言

本文档定义了合规检测系统前端 DetailDrawer 组件模块化重构的需求。当前系统包含七个检测模块，每个模块有其特定的数据结构和展示需求。本次重构旨在将通用的 DetailDrawer 组件拆分为针对各模块优化的独立组件，同时更新 Firecrawl 数据源配置。

## 术语表

- **DetailDrawer**: 详情抽屉组件，用于展示检测结果的详细信息
- **LOC分类**: 洛迦诺国际工业设计分类（Locarno Classification）
- **维也纳分类**: 商标图形要素国际分类
- **尼斯分类**: 商标注册用商品和服务国际分类
- **TRO**: 临时限制令（Temporary Restraining Order）
- **EARS**: 简易需求语法方法（Easy Approach to Requirements Syntax）

## 需求

### 需求 1：外观专利详情抽屉

**用户故事:** 作为一个合规检测用户，我想要查看外观专利的详细信息，以便评估产品的外观设计侵权风险。

#### 验收标准

1. WHEN 用户点击外观专利卡片 THEN 系统 SHALL 显示专利详情抽屉，包含视觉对比、时间轴、分类信息和相关人信息
2. WHEN 详情抽屉打开时 THEN 系统 SHALL 展示用户上传图片与专利图纸的并排对比，并显示相似度分数
3. WHEN 相似度分数大于等于70% THEN 系统 SHALL 以红色高亮显示相似度，标记为"疑似侵权"
4. WHEN 相似度分数在40%-70%之间 THEN 系统 SHALL 以橙色显示相似度，标记为"高风险"
5. WHEN 详情抽屉显示时间轴 THEN 系统 SHALL 展示申请日、授权日、到期日等关键节点，未来日期以灰色显示
6. WHEN 详情抽屉显示分类信息 THEN 系统 SHALL 展示LOC分类号、分类描述和受理局信息
7. WHEN 用户点击"上一个"或"下一个"按钮 THEN 系统 SHALL 切换到相邻的专利详情
8. WHEN 详情抽屉包含多张专利图纸 THEN 系统 SHALL 提供图纸切换功能

### 需求 2：发明专利详情抽屉

**用户故事:** 作为一个合规检测用户，我想要查看发明专利的详细技术信息，以便评估产品的技术侵权风险。

#### 验收标准

1. WHEN 用户点击发明专利卡片 THEN 系统 SHALL 显示发明专利详情抽屉，包含摘要、权利要求、附图和说明书标签页
2. WHEN 详情抽屉显示摘要标签页 THEN 系统 SHALL 展示中英文摘要文本和摘要附图
3. WHEN 详情抽屉显示权利要求标签页 THEN 系统 SHALL 按序号展示所有权利要求条款
4. WHEN 详情抽屉显示附图标签页 THEN 系统 SHALL 以网格形式展示所有专利附图
5. WHEN 详情抽屉显示说明书标签页 THEN 系统 SHALL 按章节展示说明书全文
6. IF 说明书某段落被标记为风险段落 THEN 系统 SHALL 以高亮背景显示该段落，并展示风险原因
7. WHEN 详情抽屉头部显示 THEN 系统 SHALL 展示专利号、标题和状态徽章
8. WHEN 用户点击来源链接 THEN 系统 SHALL 在新标签页打开专利原文页面

### 需求 3：图形商标详情抽屉

**用户故事:** 作为一个合规检测用户，我想要查看图形商标的详细信息，以便评估产品Logo的商标侵权风险。

#### 验收标准

1. WHEN 用户点击图形商标卡片 THEN 系统 SHALL 显示图形商标详情抽屉，包含智能摘要、商标图样、详细字段和时间轴
2. WHEN 详情抽屉显示智能摘要 THEN 系统 SHALL 展示AI生成的风险评估摘要，包含状态文本和要点列表
3. WHEN 详情抽屉显示商标图样 THEN 系统 SHALL 以深色背景展示商标Logo图片
4. WHEN 详情抽屉显示详细字段 THEN 系统 SHALL 展示注册号、所有人、尼斯分类、状态、申请日、注册日和商品/服务信息
5. WHEN 字段标记为可复制 THEN 系统 SHALL 在字段旁显示复制按钮
6. WHEN 字段有标签颜色 THEN 系统 SHALL 以对应颜色的标签样式显示字段值
7. WHEN 详情抽屉显示时间轴 THEN 系统 SHALL 展示申请日、公告日、注册日等关键节点
8. WHEN 时间轴节点被标记为高亮 THEN 系统 SHALL 以强调样式显示该节点

### 需求 4：文字商标详情抽屉

**用户故事:** 作为一个合规检测用户，我想要查看文字商标风险词的详细信息，以便了解各地区的商标权利情况。

#### 验收标准

1. WHEN 用户点击风险词条目 THEN 系统 SHALL 显示文字商标详情抽屉，展示各管辖区的商标权利信息
2. WHEN 详情抽屉显示管辖区信息 THEN 系统 SHALL 按地区分组展示，每组包含国旗、地区名称和权利列表
3. WHEN 详情抽屉显示权利信息 THEN 系统 SHALL 展示权利人、申请号、注册号、状态和尼斯分类
4. IF 权利人有TRO维权历史 THEN 系统 SHALL 在权利人旁显示"TRO权利人"标签
5. WHEN 详情抽屉显示尼斯分类 THEN 系统 SHALL 以可点击链接形式展示分类代码和描述
6. WHEN 用户点击"上一个"或"下一个"按钮 THEN 系统 SHALL 切换到相邻的风险词详情
7. IF 风险词没有详细信息 THEN 系统 SHALL 显示"暂无详细信息"提示

### 需求 5：政策合规详情视图

**用户故事:** 作为一个合规检测用户，我想要查看政策合规的详细违规信息，以便了解各国家的具体政策要求。

#### 验收标准

1. WHEN 用户展开政策合规模块 THEN 系统 SHALL 显示风险特征列表和合规概览矩阵
2. WHEN 详情视图显示风险特征 THEN 系统 SHALL 展示特征名称、相关度、原因、证据引用和建议
3. WHEN 详情视图显示合规概览矩阵 THEN 系统 SHALL 以表格形式展示各平台在各国家的合规状态
4. WHEN 用户点击受限国家 THEN 系统 SHALL 展开显示该国家的具体政策要求
5. WHEN 详情视图显示违规详情 THEN 系统 SHALL 按国家分组展示政策描述和政策标签
6. WHEN 政策标签显示 THEN 系统 SHALL 根据标签类型（认证要求/运输限制/安全标准/环保要求）使用不同颜色

### 需求 6：版权检测详情视图

**用户故事:** 作为一个合规检测用户，我想要查看版权检测的详细结果，以便了解图片来源和侵权风险。

#### 验收标准

1. WHEN 用户查看版权检测模块 THEN 系统 SHALL 显示AI分析报告和两个标签页（睿观AI检测、全网扫描）
2. WHEN 详情视图显示AI分析报告 THEN 系统 SHALL 展示产品名称、风险等级、摘要文本、参考链接和相似来源数量
3. WHEN 详情视图显示睿观AI检测标签页 THEN 系统 SHALL 展示TRO视觉指纹库和图库匹配结果
4. WHEN 详情视图显示全网扫描标签页 THEN 系统 SHALL 展示各电商平台的相似产品列表
5. WHEN 相似产品显示 THEN 系统 SHALL 展示平台名称、产品标题、产品链接、图片和风险标签
6. IF 图片无法获取 THEN 系统 SHALL 显示占位符并展示不可用原因
7. WHEN 用户点击参考链接 THEN 系统 SHALL 在新标签页打开原始来源页面

### 需求 7：综合雷达详情视图

**用户故事:** 作为一个合规检测用户，我想要查看综合风险评估的详细信息，以便全面了解产品的合规风险。

#### 验收标准

1. WHEN 用户查看综合雷达模块 THEN 系统 SHALL 显示雷达图、风险因素列表和统计摘要
2. WHEN 详情视图显示雷达图 THEN 系统 SHALL 以五维雷达图形式展示TRO、专利、商标、政策、版权的风险分数
3. WHEN 详情视图显示风险因素列表 THEN 系统 SHALL 按分数降序展示各风险因素的名称、分数、权重、等级和描述
4. IF 命中TRO THEN 系统 SHALL 在显著位置展示TRO警告，包含涉及律所名称
5. WHEN 详情视图显示统计摘要 THEN 系统 SHALL 展示总风险数、高/中/低风险数和扫描统计
6. WHEN 扫描统计显示 THEN 系统 SHALL 展示专利数量、商标风险数、版权来源数和政策问题数

### 需求 8：数据源配置更新

**用户故事:** 作为一个系统管理员，我想要更新Firecrawl数据源配置，以便系统能够从最新的数据源获取检测数据。

#### 验收标准

1. WHEN 系统配置外观专利数据源 THEN 系统 SHALL 包含以下数据源：Lens.org Patents、Google Patents (Design)、WIPO Global Design Database、DesignView、Espacenet、J-PlatPat、KIPRIS、PatentGuru、USPTO Vision
2. WHEN 系统配置发明专利数据源 THEN 系统 SHALL 包含以下数据源：Google Patents (Text)、FreePatentsOnline、Justia Patents、The Lens、WIPO PATENTSCOPE、IP.com Prior Art、ResearchGate、IEEE Xplore、PatentBuddy、Casetext Patent
3. WHEN 系统配置图形商标数据源 THEN 系统 SHALL 包含以下数据源：Trademarkia Logo Search、WIPO Global Brand DB、Justia Trademarks Design、EUIPO eSearch Plus、Trademark Elite、LogoLounge、Pinterest、Yandex Images
4. WHEN 系统配置文字商标数据源 THEN 系统 SHALL 包含以下数据源：Trademarkia (Text)、Justia Trademarks (Text)、Gerben Law、Alter.com、OpenCorporates、Urban Dictionary、Acronym Finder、Amazon Brand Registry

### 需求 9：组件架构重构

**用户故事:** 作为一个前端开发者，我想要将DetailDrawer组件模块化，以便提高代码可维护性和可扩展性。

#### 验收标准

1. WHEN 重构DetailDrawer组件 THEN 系统 SHALL 将通用DetailDrawer拆分为以下独立组件：PatentDetailDrawer、InventionPatentDetailDrawer、TrademarkDetailDrawer、TextTrademarkDetailDrawer
2. WHEN 创建模块化组件 THEN 系统 SHALL 将组件文件放置在 `frontend/components/detail-drawers/` 目录下
3. WHEN 创建共享组件 THEN 系统 SHALL 提取公共UI元素（时间轴、状态徽章、导航按钮）为可复用组件
4. WHEN 组件接收数据 THEN 系统 SHALL 使用TypeScript类型定义确保类型安全
5. WHEN 组件渲染 THEN 系统 SHALL 支持响应式布局，适配不同屏幕尺寸
6. WHEN 组件交互 THEN 系统 SHALL 支持键盘导航和无障碍访问
