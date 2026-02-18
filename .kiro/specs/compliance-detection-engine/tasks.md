# 实现计划: 跨境合规检测引擎

## 概述

本实现计划将跨境合规检测引擎分解为可执行的编码任务。采用 TypeScript + Node.js 技术栈，使用真实的第三方服务（Firecrawl、Gemini），API 密钥通过环境变量配置。

## 任务列表

- [x] 1. 项目初始化和基础架构
  - [x] 1.1 初始化 Node.js 项目并配置 TypeScript
    - 创建 package.json，配置 TypeScript 编译选项
    - 安装核心依赖：express、typescript、dotenv、uuid
    - 配置 ESLint 和 Prettier
    - _Requirements: 13.1_
  
  - [x] 1.2 创建项目目录结构
    - 创建 src/controllers、src/services、src/models、src/adapters、src/utils 目录
    - 创建 .env.example 文件，定义所有环境变量占位符
    - _Requirements: 13.1_
  
  - [x] 1.3 实现配置管理模块
    - 创建 src/config/index.ts，从环境变量加载配置
    - 实现配置验证，确保必需的 API 密钥已配置
    - _Requirements: 13.5_

- [x] 2. 数据模型和类型定义
  - [x] 2.1 定义核心类型和接口
    - 创建 src/models/types.ts，定义所有 TypeScript 接口
    - 包含：CreateTaskRequest、DetectionTask、TaskStatus、TextFeatures、VisualFeatures
    - _Requirements: 1.1, 1.2, 4.3, 5.3_
  
  - [x] 2.2 定义检测结果类型
    - 创建 src/models/results.ts
    - 包含：PatentMatch、TrademarkMatch、PolicyViolation、CopyrightResult、OutputBlock
    - _Requirements: 7.2, 8.4, 9.3, 10.2, 11.6_
  
  - [x] 2.3 定义 API 响应类型
    - 创建 src/models/responses.ts
    - 包含：CreateTaskResponse、TaskStatusResponse、TaskResultResponse、ErrorResponse
    - _Requirements: 13.3, 13.4_
  
  - [ ]* 2.4 编写类型验证属性测试
    - **Property 4: 文本特征结构完整性**
    - **Property 5: 视觉特征结构完整性**
    - **Validates: Requirements 4.3, 5.3**

- [x] 3. 输入验证层
  - [x] 3.1 实现 URL 验证器
    - 创建 src/validators/urlValidator.ts
    - 验证 URL 格式、协议、可访问性
    - 识别电商平台类型（Amazon、eBay、Shopify 等）
    - _Requirements: 1.1, 1.3_
  
  - [x] 3.2 实现图片验证器
    - 创建 src/validators/imageValidator.ts
    - 验证图片格式（PNG、JPG、JPEG、WEBP）
    - 验证文件大小（不超过 10MB）
    - _Requirements: 1.2, 1.4, 1.5, 1.6, 1.7_
  
  - [ ]* 3.3 编写输入验证属性测试
    - **Property 1: 有效输入创建任务**
    - **Property 2: 无效输入拒绝**
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.6**

- [x] 4. 检查点 - 基础架构验证
  - 确保所有测试通过，如有问题请询问用户

- [x] 5. 外部服务适配器
  - [x] 5.1 实现 Firecrawl 适配器
    - 创建 src/adapters/firecrawlAdapter.ts
    - 实现 scrape 方法，调用真实 Firecrawl API
    - 实现超时处理（30 秒）和错误处理
    - 提取 HTML、文本和图片 URL
    - _Requirements: 3.1, 3.2, 3.4, 3.5, 3.6_
  
  - [x] 5.2 实现 Gemini 文本提取适配器
    - 创建 src/adapters/geminiTextAdapter.ts
    - 调用真实 Gemini API 解析 HTML
    - 提取产品标题、描述、品牌、关键词、价格
    - 实现降级解析（正则表达式）
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
  
  - [x] 5.3 实现 Gemini Vision 适配器
    - 创建 src/adapters/geminiVisionAdapter.ts
    - 调用真实 Gemini Vision API 分析图片
    - 提取形状、颜色、设计元素、文字、Logo
    - 支持批量图片处理
    - _Requirements: 5.1, 5.2, 5.3, 5.5, 5.6_
  
  - [ ]* 5.4 编写批量处理属性测试
    - **Property 6: 批量图片处理一致性**
    - **Validates: Requirements 5.6**

- [x] 6. 任务管理层
  - [x] 6.1 实现任务存储服务
    - 创建 src/services/taskStore.ts
    - 使用内存存储（Map）管理任务状态
    - 实现 CRUD 操作：create、get、update、delete
    - _Requirements: 12.1, 12.3, 12.4_
  
  - [x] 6.2 实现任务队列
    - 创建 src/services/taskQueue.ts
    - 实现简单的内存队列
    - 支持入队、出队、获取队列长度
    - _Requirements: 12.2_
  
  - [x] 6.3 实现任务执行器
    - 创建 src/services/taskExecutor.ts
    - 协调种子层和检测模块的执行
    - 更新任务进度
    - 处理超时和错误
    - _Requirements: 12.2, 12.5, 12.6, 12.7_
  
  - [ ]* 6.4 编写任务状态属性测试
    - **Property 21: 任务状态有效性**
    - **Property 22: 任务取消幂等性**
    - **Validates: Requirements 12.4, 12.7**

- [x] 7. 检查点 - 任务管理验证
  - 确保所有测试通过，如有问题请询问用户

- [x] 8. 种子层实现
  - [x] 8.1 实现种子层服务
    - 创建 src/services/seedLayer.ts
    - 整合 URL 解析、Firecrawl 抓取、Gemini 分析
    - 返回统一的 SeedResult（文本特征 + 视觉特征）
    - _Requirements: 3.1, 3.2, 4.1, 5.1_
  
  - [x] 8.2 实现图片输入处理
    - 扩展 seedLayer.ts 支持直接图片输入
    - 跳过 Firecrawl，直接进行 Gemini Vision 分析
    - _Requirements: 1.2, 5.1_

- [x] 9. 检测模块实现
  - [x] 9.1 实现综合雷达模块
    - 创建 src/modules/radarModule.ts
    - 聚合各模块风险评分
    - 实现加权风险计算（TRO 权重最高）
    - 生成雷达图数据
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_
  
  - [ ]* 9.2 编写雷达模块属性测试
    - **Property 7: TRO 匹配强制高风险**
    - **Property 8: 风险等级有效性**
    - **Property 9: 风险因素排序正确性**
    - **Validates: Requirements 6.2, 6.3, 6.5, 6.6**
  
  - [x] 9.3 实现专利检测模块
    - 创建 src/modules/patentModule.ts
    - 实现专利相似性搜索（使用 Gemini 描述匹配）
    - 计算视觉相似度分数
    - 计算专利时间轴和有效期
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_
  
  - [ ]* 9.4 编写专利模块属性测试
    - **Property 10: 相似度分数范围**
    - **Property 11: 相似度阈值触发风险标记**
    - **Property 12: 过期专利低风险标记**
    - **Property 13: 专利时间轴计算正确性**
    - **Validates: Requirements 7.3, 7.4, 7.5, 7.6**
  
  - [x] 9.5 实现商标检测模块
    - 创建 src/modules/trademarkModule.ts
    - 实现文本商标扫描
    - 实现图形商标匹配（使用 Gemini Vision）
    - 生成权利人画像
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_
  
  - [ ]* 9.6 编写商标模块属性测试
    - **Property 14: 商标状态不稳定标记**
    - **Validates: Requirements 8.6**
  
  - [x] 9.7 实现政策检测模块
    - 创建 src/modules/policyModule.ts
    - 实现敏感词扫描
    - 维护平台合规矩阵
    - 检查认证要求
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_
  
  - [ ]* 9.8 编写政策模块属性测试
    - **Property 15: 敏感词检测返回结构**
    - **Validates: Requirements 9.3**
  
  - [x] 9.9 实现版权检测模块
    - 创建 src/modules/copyrightModule.ts
    - 实现反向图片搜索（使用 Gemini 或第三方服务）
    - 溯源图片来源
    - 判断授权状态
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_
  
  - [ ]* 9.10 编写版权模块属性测试
    - **Property 16: 品牌官网图片盗图风险标记**
    - **Property 17: 未知来源图片建议**
    - **Validates: Requirements 10.4, 10.6**

- [x] 10. 检查点 - 检测模块验证
  - 确保所有测试通过，如有问题请询问用户

- [x] 11. 数据聚合层
  - [x] 11.1 实现结果聚合器
    - 创建 src/services/resultAggregator.ts
    - 聚合各模块检测结果
    - 实现筛选功能（风险等级、类型、专利状态、LOC）
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_
  
  - [ ]* 11.2 编写筛选功能属性测试
    - **Property 18: 筛选功能正确性**
    - **Validates: Requirements 11.1, 11.2, 11.3, 11.4, 11.5**
  
  - [x] 11.3 实现块状格式化器
    - 创建 src/services/blockFormatter.ts
    - 将聚合结果格式化为 OutputBlock 数组
    - 按风险严重程度排序
    - _Requirements: 11.6_
  
  - [ ]* 11.4 编写块状输出属性测试
    - **Property 19: 块状输出结构**
    - **Validates: Requirements 11.6**

- [x] 12. API 控制器层
  - [x] 12.1 实现任务控制器
    - 创建 src/controllers/taskController.ts
    - POST /api/v1/tasks - 创建检测任务
    - GET /api/v1/tasks/:id - 查询任务状态
    - GET /api/v1/tasks/:id/result - 获取检测结果
    - DELETE /api/v1/tasks/:id - 取消任务
    - _Requirements: 12.1, 12.3, 12.5, 12.7, 13.1_
  
  - [x] 12.2 实现认证中间件
    - 创建 src/middleware/auth.ts
    - 验证 API Key
    - _Requirements: 13.5_
  
  - [x] 12.3 实现频率限制中间件
    - 创建 src/middleware/rateLimit.ts
    - 实现基于 IP 或 API Key 的频率限制
    - _Requirements: 13.6_
  
  - [x] 12.4 实现错误处理中间件
    - 创建 src/middleware/errorHandler.ts
    - 统一错误响应格式
    - _Requirements: 13.4_
  
  - [ ]* 12.5 编写 API 属性测试
    - **Property 20: 异步任务立即响应**
    - **Property 23: API 响应 JSON 格式**
    - **Property 24: API 响应结构一致性**
    - **Property 25: API 认证强制性**
    - **Property 26: 频率限制生效**
    - **Validates: Requirements 12.1, 13.2, 13.3, 13.4, 13.5, 13.6**

- [x] 13. 应用入口和路由
  - [x] 13.1 创建 Express 应用
    - 创建 src/app.ts
    - 配置中间件（JSON 解析、CORS、认证、频率限制、错误处理）
    - 注册路由
    - _Requirements: 13.1, 13.2_
  
  - [x] 13.2 创建服务器入口
    - 创建 src/index.ts
    - 启动 HTTP 服务器
    - 启动任务队列消费者
    - _Requirements: 13.1_

- [x] 14. 检查点 - 完整系统验证
  - 确保所有测试通过，如有问题请询问用户

- [x] 15. 检测模式实现
  - [x] 15.1 实现检测模式路由
    - 扩展 taskExecutor.ts 支持三种检测模式
    - 综合雷达：执行所有模块
    - 实物图：优先视觉特征
    - 线条图：专注外观专利
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  
  - [ ]* 15.2 编写检测模式属性测试
    - **Property 3: 检测模式影响处理逻辑**
    - **Validates: Requirements 2.2, 2.3, 2.4**

- [x] 16. 最终检查点
  - 确保所有测试通过
  - 验证 API 端点可正常访问
  - 如有问题请询问用户

## 备注

- 所有标记 `*` 的任务为可选的属性测试任务
- 每个任务引用了对应的需求编号以确保可追溯性
- 检查点用于阶段性验证，确保增量开发的稳定性
- 第三方 API 密钥通过 .env 文件配置，代码中使用占位符
