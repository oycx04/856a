# 跨境合规检测引擎 API 接口文档

## 目录

1. [概述](#概述)
2. [基础信息](#基础信息)
3. [认证方式](#认证方式)
4. [通用响应格式](#通用响应格式)
5. [API 端点](#api-端点)
   - [健康检查](#1-健康检查)
   - [创建检测任务](#2-创建检测任务)
   - [查询任务状态](#3-查询任务状态)
   - [获取检测结果](#4-获取检测结果)
   - [取消任务](#5-取消任务)
6. [数据模型](#数据模型)
7. [错误码](#错误码)
8. [使用示例](#使用示例)
9. [最佳实践](#最佳实践)
10. [频率限制](#频率限制)

---

## 概述

跨境合规检测引擎提供了一套完整的 RESTful API，用于检测跨境电商产品的合规风险，包括：

- **外观专利检测**: 检测产品外观设计是否侵犯已注册的外观专利
- **发明专利检测**: 检测产品技术特征是否侵犯发明专利
- **图形商标检测**: 检测产品Logo是否侵犯已注册商标
- **文字商标检测**: 检测产品标题和描述中的文字是否侵犯商标权
- **政策合规检测**: 检测产品是否符合各国电商平台的政策要求
- **版权检测**: 检测产品图片是否存在版权风险
- **TRO 威胁情报**: 识别高风险品牌和律所的TRO诉讼历史
- **综合雷达评估**: 提供多维度风险评分和可视化雷达图

---

## 基础信息

- **Base URL**: `http://localhost:3000/api/v1`
- **协议**: HTTP/HTTPS
- **数据格式**: JSON
- **字符编码**: UTF-8
- **API 版本**: v1
- **默认端口**: 3000

---

## 认证方式

所有 API 请求（除健康检查外）都需要在请求头中包含 API Key。

### 方式一：使用 X-API-Key 头

```http
X-API-Key: YOUR_API_KEY
```

### 方式二：使用 Authorization Bearer Token

```http
Authorization: Bearer YOUR_API_KEY
```

### 获取 API Key

在 `.env` 文件中配置 `API_KEY` 环境变量，或联系系统管理员获取。

开发环境默认 API Key: `dev-api-key`

---

## 通用响应格式

### 成功响应

```json
{
  "success": true,
  "data": {
    // 响应数据
  }
}
```

### 错误响应

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "错误描述",
    "details": {}
  }
}
```

---

## API 端点

### 1. 健康检查

检查 API 服务器状态。

**端点**: `GET /health`

**认证**: 不需要

**请求示例**:
```http
GET /health HTTP/1.1
Host: localhost:3000
```

**响应示例**:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "version": "1.0.0"
  }
}
```

**HTTP 状态码**:
- `200 OK`: 服务正常

---

### 2. 创建检测任务

创建一个新的合规检测任务。

**端点**: `POST /api/v1/tasks`

**认证**: 需要

**请求头**:
```http
Content-Type: application/json
X-API-Key: YOUR_API_KEY
```

**请求体参数**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `requestId` | string | 否 | 客户端请求ID，用于追踪 |
| `inputType` | string | 是 | 输入类型：`url` 或 `image` |
| `url` | string | 条件 | 产品URL（当 inputType=url 时必填） |
| `image` | object | 条件 | 图片数据（当 inputType=image 时必填） |
| `image.data` | string | 是 | Base64 编码的图片数据（支持 data URI 格式） |
| `image.mimeType` | string | 是 | 图片MIME类型（如 `image/jpeg`, `image/png`） |
| `image.fileName` | string | 否 | 图片文件名 |
| `marketplace` | string | 否 | 电商平台（如 `amazon`, `ebay`, `walmart`） |
| `mode` | string | 否 | 检测模式：`radar`（默认）, `physical`, `sketch` |
| `cropRegion` | object | 否 | 图片裁剪区域 |
| `cropRegion.x` | number | 是 | 裁剪起始X坐标（像素） |
| `cropRegion.y` | number | 是 | 裁剪起始Y坐标（像素） |
| `cropRegion.width` | number | 是 | 裁剪宽度（像素） |
| `cropRegion.height` | number | 是 | 裁剪高度（像素） |

**请求示例 1 - URL 输入**:
```json
{
  "requestId": "req-12345",
  "inputType": "url",
  "url": "https://www.amazon.com/dp/B09LDF7HT5",
  "marketplace": "amazon",
  "mode": "radar"
}
```

**请求示例 2 - 图片输入（Base64）**:
```json
{
  "requestId": "req-67890",
  "inputType": "image",
  "image": {
    "data": "data:image/jpeg;base64,/9j/4AAQSkZJRg...",
    "mimeType": "image/jpeg",
    "fileName": "product.jpg"
  },
  "marketplace": "amazon",
  "mode": "physical",
  "cropRegion": {
    "x": 100,
    "y": 100,
    "width": 500,
    "height": 500
  }
}
```

**响应示例**:
```json
{
  "success": true,
  "data": {
    "taskId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "pending",
    "message": "任务已创建，正在排队处理",
    "estimatedTime": 30
  }
}
```

**HTTP 状态码**:
- `202 Accepted`: 任务创建成功
- `400 Bad Request`: 请求参数错误
- `401 Unauthorized`: 认证失败（缺少API Key）
- `403 Forbidden`: API Key无效
- `429 Too Many Requests`: 请求频率超限

---

### 3. 查询任务状态

查询检测任务的当前状态和进度。

**端点**: `GET /api/v1/tasks/:id`

**认证**: 需要

**路径参数**:
- `id`: 任务ID（UUID格式）

**请求示例**:
```http
GET /api/v1/tasks/550e8400-e29b-41d4-a716-446655440000 HTTP/1.1
Host: localhost:3000
X-API-Key: YOUR_API_KEY
```

**响应示例 - 处理中**:
```json
{
  "success": true,
  "data": {
    "taskId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "processing",
    "progress": {
      "percentage": 45,
      "currentStep": "patent_detection",
      "completedModules": ["radar", "seed"],
      "pendingModules": ["patent", "trademark", "policy", "copyright"]
    },
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:15.000Z"
  }
}
```

**响应示例 - 已完成**:
```json
{
  "success": true,
  "data": {
    "taskId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "completed",
    "progress": {
      "percentage": 100,
      "currentStep": "completed",
      "completedModules": ["radar", "patent", "trademark", "policy", "copyright"],
      "pendingModules": []
    },
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:45.000Z",
    "completedAt": "2024-01-15T10:30:45.000Z"
  }
}
```

**响应示例 - 失败**:
```json
{
  "success": true,
  "data": {
    "taskId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "failed",
    "progress": {
      "percentage": 30,
      "currentStep": "patent_detection",
      "completedModules": ["radar"],
      "pendingModules": ["patent", "trademark", "policy", "copyright"]
    },
    "error": {
      "code": "SCRAPE_FAILED",
      "message": "无法访问产品页面",
      "details": {}
    },
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:20.000Z"
  }
}
```

**任务状态说明**:
- `pending`: 等待处理
- `processing`: 正在处理
- `completed`: 处理完成
- `failed`: 处理失败
- `cancelled`: 已取消
- `timeout`: 超时

**HTTP 状态码**:
- `200 OK`: 查询成功
- `404 Not Found`: 任务不存在
- `401 Unauthorized`: 认证失败

---

### 4. 获取检测结果

获取已完成任务的详细检测结果。

**端点**: `GET /api/v1/tasks/:id/result`

**认证**: 需要

**路径参数**:
- `id`: 任务ID（UUID格式）

**请求示例**:
```http
GET /api/v1/tasks/550e8400-e29b-41d4-a716-446655440000/result HTTP/1.1
Host: localhost:3000
X-API-Key: YOUR_API_KEY
```

**响应结构**:
```json
{
  "success": true,
  "data": {
    "taskId": "550e8400-e29b-41d4-a716-446655440000",
    "overallRisk": "high",
    "riskScore": 75,
    "radarData": {
      "dimensions": ["专利", "商标", "政策", "版权", "TRO"],
      "values": [80, 70, 60, 50, 90],
      "maxValue": 100
    },
    "blocks": [
      {
        "id": "block-1",
        "type": "tro",
        "riskLevel": "high",
        "title": "TRO 威胁情报",
        "content": { /* 详见数据模型章节 */ },
        "metadata": {},
        "actions": []
      }
    ],
    "summary": {
      "totalRisks": 15,
      "highRisks": 5,
      "mediumRisks": 7,
      "lowRisks": 3,
      "troHit": true,
      "troLawFirm": "Smith & Associates",
      "scanStats": {
        "patentCount": 8,
        "trademarkRisks": 3,
        "copyrightSources": 2,
        "policyIssues": 2
      }
    },
    "processedAt": "2024-01-15T10:30:45.000Z"
  }
}
```

**HTTP 状态码**:
- `200 OK`: 获取成功
- `400 Bad Request`: 任务未完成
- `404 Not Found`: 任务不存在
- `401 Unauthorized`: 认证失败
- `500 Internal Server Error`: 任务完成但无结果

---

### 5. 取消任务

取消一个正在处理或等待中的任务。

**端点**: `DELETE /api/v1/tasks/:id`

**认证**: 需要

**路径参数**:
- `id`: 任务ID（UUID格式）

**请求示例**:
```http
DELETE /api/v1/tasks/550e8400-e29b-41d4-a716-446655440000 HTTP/1.1
Host: localhost:3000
X-API-Key: YOUR_API_KEY
```

**响应示例**:
```json
{
  "success": true,
  "data": {
    "taskId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "cancelled",
    "message": "任务已取消"
  }
}
```

**HTTP 状态码**:
- `200 OK`: 取消成功
- `400 Bad Request`: 任务无法取消（已完成或已失败）
- `404 Not Found`: 任务不存在
- `401 Unauthorized`: 认证失败

---

## 数据模型

本章节详细说明了检测结果中各个模块的数据结构，包括未展开状态（卡片视图）和展开状态（详情视图）。

## 目录

1. [外观专利检测](#1-外观专利检测)
2. [发明专利检测](#2-发明专利检测)
3. [图形商标检测](#3-图形商标检测)
4. [文字商标检测](#4-文字商标检测)
5. [政策合规检测](#5-政策合规检测)
6. [版权检测](#6-版权检测)
7. [综合雷达评估](#7-综合雷达评估)

---

## 数据结构说明

### 整体结构

检测结果由多个"块"（Block）组成，每个块代表一个检测模块的结果。

```json
{
  "success": true,
  "data": {
    "taskId": "550e8400-e29b-41d4-a716-446655440000",
    "overallRisk": "high",
    "riskScore": 75,
    "blocks": [
      {
        "id": "block-1",
        "type": "patent",
        "riskLevel": "high",
        "title": "外观专利检测",
        "content": { /* 模块具体数据 */ }
      }
    ]
  }
}
```

### 块类型（BlockType）

- `patent`: 外观专利检测
- `invention_patent`: 发明专利检测
- `trademark`: 商标检测（图形+文字）
- `policy`: 政策合规检测
- `copyright`: 版权检测
- `radar`: 综合雷达评估

---

## 1. 外观专利检测

### 未展开状态（卡片列表视图）

当用户首次获取结果时，只返回卡片视图数据，用于在列表中展示：

```json
{
  "id": "block-patent-design",
  "type": "patent",
  "riskLevel": "high",
  "title": "外观专利检测",
  "content": {
    "module": "patent_detection",
    "status": "completed",
    "data": {
      "dashboard": {
        "stats": {
          "valid_count": 5,
          "expired_count": 2
        },
        "filters": {
          "loc_categories": [
            {
              "code": "14-01",
              "name": "录音和播放设备",
              "count": 3
            },
            {
              "code": "09-01",
              "name": "包装和容器",
              "count": 2
            }
          ],
          "jurisdictions": [
            {
              "code": "US",
              "name": "美国",
              "count": 4
            },
            {
              "code": "CN",
              "name": "中国",
              "count": 2
            },
            {
              "code": "EU",
              "name": "欧盟",
              "count": 1
            }
          ]
        }
      },
      "results": [
        {
          "card_view": {
            "id": "patent-1",
            "title_en": "Wireless Headphone Design",
            "title_cn": "无线耳机设计",
            "patent_no": "USD123456S",
            "country_code": "US",
            "country_name": "美国",
            "thumbnail_url": "https://patentimages.storage.googleapis.com/USD123456S/thumb.png",
            "risk_tags": [
              {
                "label": "疑似侵权",
                "level": "CRITICAL",
                "color": "red"
              },
              {
                "label": "有效专利",
                "level": "HIGH",
                "color": "orange"
              }
            ]
          }
        },
        {
          "card_view": {
            "id": "patent-2",
            "title_en": "Portable Speaker Housing",
            "title_cn": "便携式扬声器外壳",
            "patent_no": "USD789012S",
            "country_code": "CN",
            "country_name": "中国",
            "thumbnail_url": "https://patentimages.storage.googleapis.com/USD789012S/thumb.png",
            "risk_tags": [
              {
                "label": "高风险",
                "level": "HIGH",
                "color": "orange"
              }
            ]
          }
        }
      ]
    }
  }
}
```

**卡片视图字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | string | 专利唯一标识 |
| `title_en` | string | 专利英文标题 |
| `title_cn` | string | 专利中文标题 |
| `patent_no` | string | 专利号 |
| `country_code` | string | 国家代码（US/CN/EU等） |
| `country_name` | string | 国家名称 |
| `thumbnail_url` | string | 缩略图URL |
| `risk_tags` | array | 风险标签列表 |
| `risk_tags[].label` | string | 标签文本 |
| `risk_tags[].level` | string | 风险等级：CRITICAL/HIGH/MEDIUM/LOW |
| `risk_tags[].color` | string | 标签颜色：red/orange/yellow/green |

---

### 展开状态（详情视图）

当用户点击某个专利卡片时，返回该专利的完整详情：

```json
{
  "card_view": {
    "id": "patent-1",
    "title_en": "Wireless Headphone Design",
    "title_cn": "无线耳机设计",
    "patent_no": "USD123456S",
    "country_code": "US",
    "country_name": "美国",
    "thumbnail_url": "https://patentimages.storage.googleapis.com/USD123456S/thumb.png",
    "risk_tags": [
      {
        "label": "疑似侵权",
        "level": "CRITICAL",
        "color": "red"
      }
    ]
  },
  "detail_view": {
    "status_badge": {
      "label": "有效",
      "color": "green"
    },
    "visual_comparison": {
      "user_upload_crop": "https://cdn.example.com/user-crop-abc123.jpg",
      "patent_drawing": "https://patentimages.storage.googleapis.com/USD123456S/drawing-1.png",
      "similarity_score": 85
    },
    "timeline": [
      {
        "date": "2020-01-15",
        "title": "申请日",
        "sub_info": "Application Date",
        "is_highlight": false,
        "status": "completed",
        "step": 1
      },
      {
        "date": "2021-06-20",
        "title": "授权日",
        "sub_info": "Grant Date",
        "is_highlight": true,
        "status": "completed",
        "step": 2
      },
      {
        "date": "2034-01-15",
        "title": "到期日",
        "sub_info": "剩余 3650 天",
        "is_highlight": false,
        "is_future": true,
        "status": "future",
        "step": 3
      }
    ],
    "classification_info": {
      "type": "外观设计",
      "jurisdiction": "美国",
      "class_code": "14-01",
      "class_desc": "录音和播放设备",
      "sub_class_desc": "耳机和耳塞"
    },
    "people": {
      "assignee": ["ABC Electronics Inc.", "XYZ Technology Corp."],
      "applicant": ["John Doe", "Jane Smith"]
    },
    "all_drawings": [
      "https://patentimages.storage.googleapis.com/USD123456S/drawing-1.png",
      "https://patentimages.storage.googleapis.com/USD123456S/drawing-2.png",
      "https://patentimages.storage.googleapis.com/USD123456S/drawing-3.png",
      "https://patentimages.storage.googleapis.com/USD123456S/drawing-4.png"
    ]
  }
}
```

**详情视图字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `status_badge` | object | 专利状态徽章 |
| `status_badge.label` | string | 状态文本：有效/已过期/待审 |
| `status_badge.color` | string | 徽章颜色 |
| `visual_comparison` | object | 视觉对比 |
| `visual_comparison.user_upload_crop` | string | 用户上传图片裁剪后的URL |
| `visual_comparison.patent_drawing` | string | 专利图纸URL |
| `visual_comparison.similarity_score` | number | 相似度分数（0-100），≥70为疑似侵权 |
| `timeline` | array | 专利时间轴 |
| `timeline[].date` | string | 日期（ISO格式） |
| `timeline[].title` | string | 步骤标题 |
| `timeline[].status` | string | 状态：completed/current/future |
| `classification_info` | object | 洛迦诺分类信息 |
| `people` | object | 相关人员信息 |
| `people.assignee` | array | 受让人列表 |
| `people.applicant` | array | 申请人列表 |
| `all_drawings` | array | 所有专利图纸URL列表 |

**图片获取注意事项**：
- 所有图片URL需在前端使用 `referrerPolicy="no-referrer"` 属性
- 如果图片无法获取，会提供 `thumbnail_unavailable_reason` 或 `patent_drawing_unavailable_reason` 字段

---

## 2. 发明专利检测

### 未展开状态（卡片列表视图）

```json
{
  "id": "block-patent-invention",
  "type": "invention_patent",
  "riskLevel": "medium",
  "title": "发明专利检测",
  "content": {
    "module": "invention_patent_detection",
    "status": "completed",
    "data": {
      "user_context": {
        "product_name": "Wireless Bluetooth Headphones",
        "technical_summary": "无线蓝牙耳机，采用主动降噪技术，支持快速充电",
        "extraction_tags": ["蓝牙", "降噪", "快充", "无线", "音频"]
      },
      "filters": {
        "validity": [
          {
            "label": "有效",
            "count": 8,
            "value": "valid",
            "checked": true
          },
          {
            "label": "已过期",
            "count": 3,
            "value": "expired",
            "checked": false
          }
        ]
      },
      "results": [
        {
          "card_view": {
            "id": "inv-patent-1",
            "patent_no": "US10123456B2",
            "country_code": "US",
            "country_name": "美国",
            "title": "Active Noise Cancellation System for Wireless Headphones",
            "thumbnail_url": "https://patentimages.storage.googleapis.com/US10123456B2/abstract-drawing.png",
            "risk_tag": "中风险"
          }
        },
        {
          "card_view": {
            "id": "inv-patent-2",
            "patent_no": "CN109876543A",
            "country_code": "CN",
            "country_name": "中国",
            "title": "一种无线耳机的快速充电方法",
            "thumbnail_url": "https://patentimages.storage.googleapis.com/CN109876543A/abstract-drawing.png",
            "risk_tag": "低风险"
          }
        }
      ]
    }
  }
}
```

**卡片视图字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `user_context` | object | 用户产品上下文 |
| `user_context.product_name` | string | 产品名称 |
| `user_context.technical_summary` | string | 技术摘要 |
| `user_context.extraction_tags` | array | 提取的技术标签 |
| `card_view.id` | string | 专利唯一标识 |
| `card_view.patent_no` | string | 专利号 |
| `card_view.title` | string | 专利标题 |
| `card_view.thumbnail_url` | string | 摘要附图URL |
| `card_view.risk_tag` | string | 风险标签文本 |

---

### 展开状态（详情视图）

```json
{
  "card_view": {
    "id": "inv-patent-1",
    "patent_no": "US10123456B2",
    "country_code": "US",
    "country_name": "美国",
    "title": "Active Noise Cancellation System for Wireless Headphones",
    "thumbnail_url": "https://patentimages.storage.googleapis.com/US10123456B2/abstract-drawing.png",
    "risk_tag": "中风险"
  },
  "detail_view": {
    "header": {
      "status_badge": {
        "label": "有效",
        "color": "green"
      },
      "patent_no": "US10123456B2",
      "title": "Active Noise Cancellation System for Wireless Headphones"
    },
    "tabs": {
      "abstract": {
        "text_en": "An active noise cancellation system for wireless headphones comprising...",
        "text_cn": "一种用于无线耳机的主动降噪系统，包括...",
        "main_drawing": "https://patentimages.storage.googleapis.com/US10123456B2/abstract-drawing.png"
      },
      "drawings": [
        "https://patentimages.storage.googleapis.com/US10123456B2/fig-1.png",
        "https://patentimages.storage.googleapis.com/US10123456B2/fig-2.png",
        "https://patentimages.storage.googleapis.com/US10123456B2/fig-3.png"
      ],
      "claims": [
        {
          "index": 1,
          "text": "1. A wireless headphone system comprising: a noise cancellation circuit..."
        },
        {
          "index": 2,
          "text": "2. The system of claim 1, wherein the noise cancellation circuit further comprises..."
        },
        {
          "index": 3,
          "text": "3. The system of claim 1, wherein the wireless communication module supports..."
        }
      ],
      "description_full_text": [
        {
          "section_title": "BACKGROUND",
          "content": "The present invention relates to wireless headphones...",
          "is_risk_highlight": false
        },
        {
          "section_title": "DETAILED DESCRIPTION",
          "content": "As shown in FIG. 1, the noise cancellation system includes...",
          "is_risk_highlight": true,
          "risk_reason": "该段落描述的技术特征与您的产品高度相似"
        }
      ]
    },
    "timeline": [
      {
        "date": "2018-03-15",
        "title": "申请日",
        "status": "completed"
      },
      {
        "date": "2019-11-12",
        "title": "授权日",
        "status": "completed"
      },
      {
        "date": "2038-03-15",
        "title": "到期日",
        "is_future": true,
        "status": "future"
      }
    ],
    "links": {
      "source_url": "https://patents.google.com/patent/US10123456B2",
      "pdf_url": "https://patents.google.com/patent/US10123456B2/en?download=true"
    }
  }
}
```

**详情视图字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `tabs.abstract` | object | 摘要标签页 |
| `tabs.abstract.text_en` | string | 英文摘要 |
| `tabs.abstract.text_cn` | string | 中文摘要 |
| `tabs.abstract.main_drawing` | string | 摘要附图URL |
| `tabs.drawings` | array | 附图标签页，所有附图URL列表 |
| `tabs.claims` | array | 权利要求标签页 |
| `tabs.claims[].index` | number | 权利要求序号 |
| `tabs.claims[].text` | string | 权利要求文本 |
| `tabs.description_full_text` | array | 说明书全文标签页 |
| `tabs.description_full_text[].section_title` | string | 章节标题 |
| `tabs.description_full_text[].content` | string | 章节内容 |
| `tabs.description_full_text[].is_risk_highlight` | boolean | 是否高亮显示（风险段落） |
| `tabs.description_full_text[].risk_reason` | string | 风险原因说明 |
| `links.source_url` | string | 专利原文链接 |
| `links.pdf_url` | string | PDF下载链接 |

---

## 3. 图形商标检测

### 未展开状态（卡片列表视图）

```json
{
  "id": "block-trademark-graphic",
  "type": "trademark",
  "riskLevel": "high",
  "title": "图形商标检测",
  "content": {
    "module": "graphic_trademark_detection",
    "status": "completed",
    "data": {
      "user_context": {
        "original_image": "https://cdn.example.com/original-product.jpg",
        "crop_image": "https://cdn.example.com/logo-crop.jpg",
        "detected_text": "BRAND NAME",
        "detected_class": "Class 9 - 电子产品",
        "search_query_used": "BRAND NAME logo electronics"
      },
      "filters": {
        "status": [
          {
            "label": "已注册",
            "count": 5,
            "value": "registered",
            "checked": true
          },
          {
            "label": "申请中",
            "count": 2,
            "value": "pending",
            "checked": false
          }
        ],
        "nice_class": [
          {
            "label": "第9类",
            "count": 3,
            "value": "9"
          },
          {
            "label": "第35类",
            "count": 2,
            "value": "35"
          }
        ],
        "jurisdiction": [
          {
            "label": "美国",
            "count": 4,
            "value": "US"
          },
          {
            "label": "欧盟",
            "count": 2,
            "value": "EU"
          },
          {
            "label": "中国",
            "count": 1,
            "value": "CN"
          }
        ]
      },
      "results": [
        {
          "card_view": {
            "id": "tm-graphic-1",
            "brand_name": "BRAND NAME",
            "logo_url": "https://static.trademarkia.com/images/12345678",
            "owner": "ABC Company Inc.",
            "reg_no": "1234567",
            "jurisdiction": {
              "code": "US",
              "name": "美国",
              "flag": "🇺🇸"
            },
            "risk_tag": {
              "label": "高风险",
              "is_flagged": true
            }
          }
        },
        {
          "card_view": {
            "id": "tm-graphic-2",
            "brand_name": "SIMILAR BRAND",
            "logo_url": "https://static.trademarkia.com/images/87654321",
            "owner": "XYZ Corporation",
            "reg_no": "7654321",
            "jurisdiction": {
              "code": "EU",
              "name": "欧盟",
              "flag": "🇪🇺"
            },
            "risk_tag": {
              "label": "中风险",
              "is_flagged": false
            }
          }
        }
      ]
    }
  }
}
```

**卡片视图字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `user_context` | object | 用户上下文 |
| `user_context.original_image` | string | 原始产品图片URL |
| `user_context.crop_image` | string | 裁剪后的Logo图片URL |
| `user_context.detected_text` | string | 检测到的文字 |
| `user_context.detected_class` | string | 检测到的尼斯分类 |
| `card_view.brand_name` | string | 品牌名称 |
| `card_view.logo_url` | string | 商标Logo图片URL |
| `card_view.owner` | string | 商标所有人 |
| `card_view.reg_no` | string | 注册号 |
| `card_view.jurisdiction` | object | 管辖区信息 |
| `card_view.risk_tag.is_flagged` | boolean | 是否标记为高风险 |

---

### 展开状态（详情视图）

```json
{
  "card_view": {
    "id": "tm-graphic-1",
    "brand_name": "BRAND NAME",
    "logo_url": "https://static.trademarkia.com/images/12345678",
    "owner": "ABC Company Inc.",
    "reg_no": "1234567",
    "jurisdiction": {
      "code": "US",
      "name": "美国",
      "flag": "🇺🇸"
    },
    "risk_tag": {
      "label": "高风险",
      "is_flagged": true
    }
  },
  "detail_view": {
    "header": {
      "title": "BRAND NAME"
    },
    "intelligent_summary": {
      "status_text": "已注册商标，存在侵权风险",
      "items": [
        {
          "flag": "🚨",
          "text": "该商标在美国已注册，权利人为 ABC Company Inc."
        },
        {
          "flag": "⚠️",
          "text": "商标所有人有诉讼历史，曾发起过 5 起 TRO 案件"
        },
        {
          "flag": "📋",
          "text": "商标覆盖第9类（电子产品）和第35类（广告销售）"
        }
      ]
    },
    "fields": [
      {
        "label": "注册号",
        "value": "1234567",
        "copyable": true
      },
      {
        "label": "所有人",
        "value": "ABC Company Inc."
      },
      {
        "label": "尼斯分类",
        "value": "第9类, 第35类",
        "tag_color": "blue"
      },
      {
        "label": "状态",
        "value": "已注册",
        "tag_color": "green"
      },
      {
        "label": "申请日",
        "value": "2018-03-15"
      },
      {
        "label": "注册日",
        "value": "2019-08-20"
      },
      {
        "label": "商品/服务",
        "value": "电子设备；音频设备；无线耳机；蓝牙设备"
      }
    ],
    "timeline": [
      {
        "date": "2018-03-15",
        "title": "申请日",
        "sub_info": "Application Filed"
      },
      {
        "date": "2019-02-10",
        "title": "公告日",
        "sub_info": "Published for Opposition"
      },
      {
        "date": "2019-08-20",
        "title": "注册日",
        "sub_info": "Registration Granted",
        "is_highlight": true
      }
    ]
  }
}
```

**详情视图字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `intelligent_summary` | object | AI智能摘要 |
| `intelligent_summary.status_text` | string | 状态文本 |
| `intelligent_summary.items` | array | 摘要要点列表 |
| `intelligent_summary.items[].flag` | string | Emoji标记 |
| `intelligent_summary.items[].text` | string | 要点文本 |
| `fields` | array | 详细字段列表 |
| `fields[].label` | string | 字段标签 |
| `fields[].value` | string | 字段值 |
| `fields[].copyable` | boolean | 是否可复制 |
| `fields[].tag_color` | string | 标签颜色（用于状态/分类字段） |

---

## 4. 文字商标检测

### 未展开状态（关键词列表视图）

```json
{
  "id": "block-trademark-text",
  "type": "trademark",
  "riskLevel": "high",
  "title": "文字商标检测",
  "content": {
    "module": "text_trademark_detection",
    "status": "completed",
    "data": {
      "user_context": {
        "full_text": "BRAND NAME Wireless Bluetooth Headphones with Active Noise Cancellation...",
        "total_suggestions": 5
      },
      "sidebar_stats": {
        "high_risk": {
          "count": 2,
          "label": "高风险",
          "keywords": ["BRAND NAME", "LOGO TEXT"]
        },
        "medium_risk": {
          "count": 3,
          "label": "中风险",
          "keywords": ["Premium", "Pro", "Elite"]
        },
        "ignored": {
          "count": 0,
          "label": "已忽略",
          "keywords": []
        }
      },
      "results": [
        {
          "keyword": "BRAND NAME",
          "risk_level": "HIGH",
          "risk_label": "高风险",
          "tags": [
            {
              "text": "已注册",
              "style": "danger"
            },
            {
              "text": "TRO风险",
              "style": "warning"
            },
            {
              "text": "多国保护",
              "style": "info"
            }
          ],
          "ai_suggestion": "建议立即移除该品牌名称，使用通用产品描述替代，如'无线蓝牙耳机'",
          "text_indices": [
            {
              "start": 0,
              "end": 10
            },
            {
              "start": 156,
              "end": 166
            }
          ]
        },
        {
          "keyword": "Premium",
          "risk_level": "MEDIUM",
          "risk_label": "中风险",
          "tags": [
            {
              "text": "常见词汇",
              "style": "info"
            }
          ],
          "ai_suggestion": "该词汇较为通用，但建议谨慎使用，避免与特定品牌混淆",
          "text_indices": [
            {
              "start": 45,
              "end": 52
            }
          ]
        }
      ]
    }
  }
}
```

**关键词列表字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `user_context.full_text` | string | 完整产品文本 |
| `sidebar_stats` | object | 侧边栏统计 |
| `sidebar_stats.high_risk.keywords` | array | 高风险关键词列表 |
| `keyword` | string | 检测到的关键词 |
| `risk_level` | string | 风险等级：HIGH/MEDIUM/LOW |
| `tags` | array | 标签列表 |
| `tags[].text` | string | 标签文本 |
| `tags[].style` | string | 标签样式：danger/warning/info/success |
| `ai_suggestion` | string | AI建议 |
| `text_indices` | array | 关键词在原文中的位置 |
| `text_indices[].start` | number | 起始位置 |
| `text_indices[].end` | number | 结束位置 |

---

### 展开状态（详情视图）

```json
{
  "keyword": "BRAND NAME",
  "risk_level": "HIGH",
  "risk_label": "高风险",
  "tags": [
    {
      "text": "已注册",
      "style": "danger"
    },
    {
      "text": "TRO风险",
      "style": "warning"
    }
  ],
  "ai_suggestion": "建议立即移除该品牌名称，使用通用产品描述替代",
  "text_indices": [
    {
      "start": 0,
      "end": 10
    }
  ],
  "detail_view": {
    "jurisdictions": [
      {
        "region_code": "US",
        "region_name": "美国",
        "flag": "🇺🇸",
        "rights": [
          {
            "owner": "ABC Company Inc.",
            "is_tro": true,
            "app_no": "87654321",
            "reg_no": "1234567",
            "status": "已注册",
            "nice_classes": [
              {
                "code": "9",
                "desc": "电子产品、音频设备"
              },
              {
                "code": "35",
                "desc": "广告、商业管理"
              }
            ]
          }
        ]
      },
      {
        "region_code": "EU",
        "region_name": "欧盟",
        "flag": "🇪🇺",
        "rights": [
          {
            "owner": "ABC Company Inc.",
            "is_tro": false,
            "reg_no": "018123456",
            "status": "已注册",
            "nice_classes": [
              {
                "code": "9",
                "desc": "电子产品"
              }
            ]
          }
        ]
      },
      {
        "region_code": "CN",
        "region_name": "中国",
        "flag": "🇨🇳",
        "rights": [
          {
            "owner": "ABC公司",
            "is_tro": false,
            "reg_no": "12345678",
            "status": "已注册",
            "nice_classes": [
              {
                "code": "9",
                "desc": "电子产品"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

**详情视图字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `detail_view.jurisdictions` | array | 各管辖区的商标权利 |
| `jurisdictions[].region_code` | string | 地区代码 |
| `jurisdictions[].region_name` | string | 地区名称 |
| `jurisdictions[].flag` | string | 国旗Emoji |
| `jurisdictions[].rights` | array | 该地区的商标权利列表 |
| `rights[].owner` | string | 商标所有人 |
| `rights[].is_tro` | boolean | 是否有TRO风险 |
| `rights[].app_no` | string | 申请号（可选） |
| `rights[].reg_no` | string | 注册号 |
| `rights[].status` | string | 状态 |
| `rights[].nice_classes` | array | 尼斯分类列表 |
| `nice_classes[].code` | string | 分类代码 |
| `nice_classes[].desc` | string | 分类描述 |

---

## 5. 政策合规检测

### 未展开状态（概览视图）

```json
{
  "id": "block-policy",
  "type": "policy",
  "riskLevel": "medium",
  "title": "政策合规检测",
  "content": {
    "module": "policy_detection",
    "status": "completed",
    "data": {
      "user_context": {
        "product_image": "https://cdn.example.com/product.jpg",
        "risk_badge": "中风险",
        "product_title_en": "Wireless Bluetooth Headphones with Built-in Battery",
        "product_desc_full": "Premium wireless headphones featuring active noise cancellation, 30-hour battery life, fast charging..."
      },
      "risk_features": [
        {
          "feature_name": "锂电池",
          "relevance_text": "高度相关",
          "relevance_level": "HIGH",
          "reason": "产品包含内置锂电池",
          "evidence_quote": "Built-in rechargeable lithium battery",
          "suggestion": "需要提供UN38.3测试报告和MSDS"
        },
        {
          "feature_name": "蓝牙无线",
          "relevance_text": "高度相关",
          "relevance_level": "HIGH",
          "reason": "产品使用蓝牙无线技术",
          "evidence_quote": "Bluetooth 5.0 wireless connectivity",
          "suggestion": "需要FCC认证（美国）、CE认证（欧盟）"
        },
        {
          "feature_name": "主动降噪",
          "relevance_text": "中度相关",
          "relevance_level": "MEDIUM",
          "reason": "产品具有主动降噪功能",
          "suggestion": "确保符合听力安全标准"
        }
      ],
      "compliance_overview": {
        "headers": ["平台", "受限国家", "无限制国家"],
        "rows": [
          {
            "platform": "Amazon",
            "restricted_countries": ["US", "UK", "DE", "FR"],
            "no_regulation_countries": ["CN", "JP", "KR"]
          },
          {
            "platform": "eBay",
            "restricted_countries": ["US", "UK", "AU"],
            "no_regulation_countries": ["CN", "HK"]
          }
        ]
      }
    }
  }
}
```

**概览视图字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `user_context` | object | 产品上下文 |
| `user_context.product_image` | string | 产品图片URL |
| `user_context.risk_badge` | string | 风险徽章文本 |
| `risk_features` | array | 风险特征列表 |
| `risk_features[].feature_name` | string | 特征名称 |
| `risk_features[].relevance_level` | string | 相关度：HIGH/MEDIUM/LOW |
| `risk_features[].reason` | string | 原因说明 |
| `risk_features[].evidence_quote` | string | 证据引用（从产品描述中提取） |
| `risk_features[].suggestion` | string | 合规建议 |
| `compliance_overview` | object | 合规概览矩阵 |
| `compliance_overview.rows` | array | 各平台的合规情况 |

---

### 展开状态（详情视图）

```json
{
  "user_context": {
    "product_image": "https://cdn.example.com/product.jpg",
    "risk_badge": "中风险",
    "product_title_en": "Wireless Bluetooth Headphones with Built-in Battery",
    "product_desc_full": "Premium wireless headphones..."
  },
  "risk_features": [
    {
      "feature_name": "锂电池",
      "relevance_text": "高度相关",
      "relevance_level": "HIGH",
      "reason": "产品包含内置锂电池",
      "evidence_quote": "Built-in rechargeable lithium battery",
      "suggestion": "需要提供UN38.3测试报告和MSDS"
    }
  ],
  "compliance_overview": {
    "headers": ["平台", "受限国家", "无限制国家"],
    "rows": [
      {
        "platform": "Amazon",
        "restricted_countries": ["US", "UK", "DE", "FR"],
        "no_regulation_countries": ["CN", "JP", "KR"]
      }
    ]
  },
  "violation_details": {
    "US": [
      {
        "country": "美国",
        "policies": [
          {
            "desc": "需要FCC认证 - 所有无线电子产品必须通过FCC认证",
            "tag": "认证要求"
          },
          {
            "desc": "锂电池运输限制 - 需符合DOT危险品运输规定",
            "tag": "运输限制"
          },
          {
            "desc": "产品安全标准 - 需符合UL安全标准",
            "tag": "安全标准"
          }
        ]
      }
    ],
    "UK": [
      {
        "country": "英国",
        "policies": [
          {
            "desc": "需要UKCA标志 - 替代CE标志",
            "tag": "认证要求"
          },
          {
            "desc": "电池回收计划 - 需注册WEEE回收计划",
            "tag": "环保要求"
          }
        ]
      }
    ],
    "DE": [
      {
        "country": "德国",
        "policies": [
          {
            "desc": "需要CE认证和GS认证",
            "tag": "认证要求"
          },
          {
            "desc": "包装法规 - 需注册包装回收系统",
            "tag": "环保要求"
          }
        ]
      }
    ]
  }
}
```

**详情视图字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `violation_details` | object | 违规详情（按国家分组） |
| `violation_details.{COUNTRY_CODE}` | array | 该国家的政策列表 |
| `policies[].desc` | string | 政策描述 |
| `policies[].tag` | string | 政策标签：认证要求/运输限制/安全标准/环保要求 |

---

## 6. 版权检测

### 未展开状态（分析报告视图）

```json
{
  "id": "block-copyright",
  "type": "copyright",
  "riskLevel": "high",
  "title": "版权检测",
  "content": {
    "module": "copyright_detection",
    "status": "completed",
    "data": {
      "analysis_report": {
        "ip_name": "Wireless Bluetooth Headphones",
        "risk_level": "HIGH",
        "summary_text": "报告内容明确指出该产品为 **Wireless Bluetooth Headphones**。文本块中列出了多个知名零售商销售此产品。全网扫描发现 **52 个** 高度相似来源，且部分链接来自品牌官网，存在盗图风险，检测到可能来自图库的图片。",
        "reference_links": [
          {
            "source": "Amazon",
            "url": "https://www.amazon.com/dp/B08XYZ1234"
          },
          {
            "source": "eBay",
            "url": "https://www.ebay.com/itm/123456789"
          },
          {
            "source": "Walmart",
            "url": "https://www.walmart.com/ip/987654321"
          }
        ],
        "similar_count": 52
      },
      "tabs": {
        "active_tab": "global_scan",
        "ai_tro_match": {
          "tab_label": "睿观AI检测",
          "risk_label": "中风险 (8)",
          "description": "在 TRO 视觉指纹库和图库中发现相似图片。",
          "similar_items": [
            {
              "id": "tro_1234567890_abc123",
              "image_url": "https://cdn.example.com/tro-match-1.jpg",
              "copyright_owner": "ABC Electronics Inc.",
              "source_url": "https://tro-database.example.com/case/12345",
              "tag": "TRO维权史"
            },
            {
              "id": "stock_1234567891_def456",
              "image_url": "https://cdn.shutterstock.com/image-12345.jpg",
              "copyright_owner": "Shutterstock",
              "source_url": "https://www.shutterstock.com/image-photo/12345",
              "tag": "图库来源"
            }
          ]
        },
        "global_scan": {
          "tab_label": "全网扫描 (52)",
          "items": [
            {
              "platform": "Amazon",
              "title": "Premium Wireless Headphones - Active Noise Cancelling",
              "product_url": "https://www.amazon.com/dp/B08XYZ1234",
              "image_url": "https://m.media-amazon.com/images/I/71sNGYq5l-L._AC_SL1500_.jpg",
              "all_images": [
                "https://m.media-amazon.com/images/I/71sNGYq5l-L._AC_SL1500_.jpg",
                "https://m.media-amazon.com/images/I/61aBcDeFgH._AC_SL1500_.jpg",
                "https://m.media-amazon.com/images/I/51XyZaBcDe._AC_SL1500_.jpg"
              ],
              "risk_tags": [
                {
                  "label": "疑似侵权",
                  "color": "purple",
                  "icon": "flag"
                }
              ]
            },
            {
              "platform": "eBay",
              "title": "Bluetooth Headphones with Noise Cancellation",
              "product_url": "https://www.ebay.com/itm/123456789",
              "image_url": "https://i.ebayimg.com/images/g/abc123/s-l1600.jpg",
              "risk_tags": [
                {
                  "label": "高风险",
                  "color": "orange",
                  "icon": "flag"
                }
              ]
            },
            {
              "platform": "Walmart",
              "title": "Wireless Over-Ear Headphones",
              "product_url": "https://www.walmart.com/ip/987654321",
              "image_url": "",
              "image_unavailable_reason": "无法从 Walmart 获取商品图片，该平台可能不支持图片提取",
              "risk_tags": []
            }
          ]
        }
      }
    }
  }
}
```

**分析报告字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `analysis_report` | object | AI分析报告 |
| `analysis_report.ip_name` | string | 产品名称 |
| `analysis_report.risk_level` | string | 风险等级：CRITICAL/HIGH/MEDIUM/LOW |
| `analysis_report.summary_text` | string | 摘要文本（Markdown格式） |
| `analysis_report.reference_links` | array | 参考链接列表 |
| `analysis_report.similar_count` | number | 相似来源总数 |
| `tabs.active_tab` | string | 默认激活的标签页：global_scan/ai_tro_match |

**睿观AI检测标签页字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `ai_tro_match.tab_label` | string | 标签页标题 |
| `ai_tro_match.risk_label` | string | 风险标签 |
| `ai_tro_match.description` | string | 描述文本 |
| `ai_tro_match.similar_items` | array | 相似项列表 |
| `similar_items[].id` | string | 唯一标识 |
| `similar_items[].image_url` | string | 图片URL |
| `similar_items[].image_unavailable_reason` | string | 图片不可用原因（可选） |
| `similar_items[].copyright_owner` | string | 版权所有人 |
| `similar_items[].source_url` | string | 来源URL |
| `similar_items[].tag` | string | 标签：TRO维权史/图库来源 |

**全网扫描标签页字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `global_scan.tab_label` | string | 标签页标题（包含数量） |
| `global_scan.items` | array | 扫描结果列表 |
| `items[].platform` | string | 平台名称 |
| `items[].title` | string | 产品标题 |
| `items[].product_url` | string | 产品链接 |
| `items[].image_url` | string | 主图URL |
| `items[].all_images` | array | 所有产品图片URL列表（可选） |
| `items[].image_unavailable_reason` | string | 图片不可用原因（可选） |
| `items[].risk_tags` | array | 风险标签列表 |
| `risk_tags[].label` | string | 标签文本 |
| `risk_tags[].color` | string | 标签颜色：purple/orange/yellow |
| `risk_tags[].icon` | string | 图标名称 |

---

### 展开状态（详情视图）

版权检测模块没有单独的详情视图，所有信息都在未展开状态中展示。用户可以：
- 切换"睿观AI检测"和"全网扫描"两个标签页
- 点击参考链接跳转到原始来源
- 查看所有相似图片

---

## 7. 综合雷达评估

### 概览视图

综合雷达评估是对所有检测模块的汇总，提供整体风险评分和雷达图数据。

```json
{
  "id": "block-radar",
  "type": "radar",
  "riskLevel": "high",
  "title": "综合雷达评估",
  "content": {
    "module": "radar_aggregation",
    "status": "completed",
    "data": {
      "overall_score": 75,
      "overall_risk": "high",
      "tro_hit": true,
      "tro_law_firm": "Smith & Associates Law Firm",
      "radar_chart": {
        "dimensions": ["TRO", "专利", "商标", "政策", "版权"],
        "values": [100, 85, 70, 45, 60],
        "max_value": 100
      },
      "risk_factors": [
        {
          "name": "TRO 风险",
          "score": 100,
          "weight": 0.35,
          "level": "high",
          "description": "命中 TRO 名单，涉及律所: Smith & Associates Law Firm"
        },
        {
          "name": "专利风险",
          "score": 85,
          "weight": 0.25,
          "level": "high",
          "description": "发现高度相似的外观专利，疑似侵权，建议立即下架"
        },
        {
          "name": "商标风险",
          "score": 70,
          "weight": 0.20,
          "level": "high",
          "description": "发现商标侵权风险，疑似侵权，可能涉及知名品牌"
        },
        {
          "name": "版权风险",
          "score": 60,
          "weight": 0.10,
          "level": "medium",
          "description": "图片来源存疑，高风险，建议核实版权"
        },
        {
          "name": "政策风险",
          "score": 45,
          "weight": 0.10,
          "level": "medium",
          "description": "存在政策合规问题，高风险，建议修改"
        }
      ],
      "summary": {
        "total_risks": 67,
        "high_risks": 15,
        "medium_risks": 28,
        "low_risks": 24,
        "scan_stats": {
          "patent_count": 12,
          "trademark_risks": 8,
          "copyright_sources": 52,
          "policy_issues": 5
        }
      }
    }
  }
}
```

**雷达评估字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `overall_score` | number | 综合风险分数（0-100） |
| `overall_risk` | string | 综合风险等级：high/medium/low/safe |
| `tro_hit` | boolean | 是否命中TRO |
| `tro_law_firm` | string | TRO律所名称（可选） |
| `radar_chart` | object | 雷达图数据 |
| `radar_chart.dimensions` | array | 维度名称列表 |
| `radar_chart.values` | array | 各维度分数（0-100） |
| `radar_chart.max_value` | number | 最大值（通常为100） |
| `risk_factors` | array | 风险因素列表（按分数降序） |
| `risk_factors[].name` | string | 因素名称 |
| `risk_factors[].score` | number | 分数（0-100） |
| `risk_factors[].weight` | number | 权重（0-1） |
| `risk_factors[].level` | string | 风险等级：high/medium/low/safe |
| `risk_factors[].description` | string | 描述文本 |
| `summary` | object | 统计摘要 |
| `summary.total_risks` | number | 总风险数 |
| `summary.high_risks` | number | 高风险数 |
| `summary.medium_risks` | number | 中风险数 |
| `summary.low_risks` | number | 低风险数 |
| `summary.scan_stats` | object | 扫描统计 |
| `scan_stats.patent_count` | number | 专利数量 |
| `scan_stats.trademark_risks` | number | 商标风险数 |
| `scan_stats.copyright_sources` | number | 版权来源数 |
| `scan_stats.policy_issues` | number | 政策问题数 |

---

### 风险等级计算规则

综合风险分数采用加权计算：

```
综合分数 = TRO分数 × 0.35 + 专利分数 × 0.25 + 商标分数 × 0.20 + 版权分数 × 0.10 + 政策分数 × 0.10
```

**权重说明**：
- TRO风险：35%（权重最高，一旦命中直接判定为高风险）
- 专利风险：25%
- 商标风险：20%
- 版权风险：10%
- 政策风险：10%

**风险等级阈值**：
- 高风险（high）：分数 ≥ 70
- 中风险（medium）：40 ≤ 分数 < 70
- 低风险（low）：20 ≤ 分数 < 40
- 安全（safe）：分数 < 20

**特殊规则**：
- 如果命中TRO，无论其他分数如何，综合风险等级直接判定为"high"
- TRO分数固定为100

---

## 附录：通用字段说明

### 图片URL处理

所有图片URL在前端使用时需要添加 `referrerPolicy="no-referrer"` 属性，以绕过防盗链限制：

```html
<img src="https://m.media-amazon.com/images/I/71sNGYq5l-L._AC_SL1500_.jpg" 
     referrerPolicy="no-referrer" 
     alt="Product Image" />
```

### 图片不可用处理

当图片无法获取时，会提供 `image_unavailable_reason` 或类似字段说明原因：

```json
{
  "image_url": "",
  "image_unavailable_reason": "无法从该平台获取图片，该平台可能不支持图片提取"
}
```

前端应显示占位符并展示原因说明。

### 风险等级映射

| 后端值 | 前端显示 | 颜色 |
|--------|---------|------|
| CRITICAL | 疑似侵权 | 红色 (red) |
| HIGH | 高风险 | 橙色 (orange) |
| MEDIUM | 中风险 | 黄色 (yellow) |
| LOW | 低风险 | 绿色 (green) |

### 日期格式

所有日期字段使用 ISO 8601 格式：`YYYY-MM-DD`

示例：`2021-06-20`

### 国家代码

使用 ISO 3166-1 alpha-2 标准：
- `US` - 美国
- `CN` - 中国
- `EU` - 欧盟
- `UK` - 英国
- `DE` - 德国
- `FR` - 法国
- `JP` - 日本
- `KR` - 韩国

---

## 完整示例

完整的API响应示例请参考 `API-Documentation.md` 中的"完整响应示例"章节。



---

## 错误码

### 通用错误码

| 错误码 | HTTP状态码 | 说明 |
|--------|-----------|------|
| `VALIDATION_ERROR` | 400 | 请求参数验证失败 |
| `INVALID_JSON` | 400 | 请求体JSON格式无效 |
| `UNAUTHORIZED` | 401 | 认证失败或缺少API Key |
| `INVALID_API_KEY` | 403 | API Key无效 |
| `FORBIDDEN` | 403 | 无权限访问 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `RATE_LIMIT_EXCEEDED` | 429 | 请求频率超限 |
| `INTERNAL_ERROR` | 500 | 服务器内部错误 |
| `SERVICE_UNAVAILABLE` | 503 | 服务暂时不可用 |

### 任务相关错误码

| 错误码 | HTTP状态码 | 说明 |
|--------|-----------|------|
| `TASK_NOT_FOUND` | 404 | 任务不存在 |
| `RESULT_NOT_READY` | 400 | 结果尚未准备好 |
| `NO_RESULT` | 500 | 任务完成但无结果 |
| `CANCEL_FAILED` | 400 | 任务无法取消 |
| `TASK_TIMEOUT` | 408 | 任务处理超时 |

### 输入验证错误码

| 错误码 | HTTP状态码 | 说明 |
|--------|-----------|------|
| `INVALID_URL` | 400 | URL格式无效 |
| `INVALID_IMAGE` | 400 | 图片格式无效 |
| `IMAGE_TOO_LARGE` | 400 | 图片文件过大（>10MB） |
| `UNSUPPORTED_FORMAT` | 400 | 不支持的文件格式 |

### 处理错误码

| 错误码 | HTTP状态码 | 说明 |
|--------|-----------|------|
| `SCRAPE_FAILED` | 500 | 页面抓取失败 |
| `FEATURE_EXTRACTION_FAILED` | 500 | 特征提取失败 |
| `MODULE_EXECUTION_FAILED` | 500 | 模块执行失败 |
| `AI_SERVICE_ERROR` | 500 | AI服务错误 |

---

## 使用示例

### 示例 1: 检测 Amazon 产品

```javascript
// 1. 创建任务
const createResponse = await fetch('http://localhost:3000/api/v1/tasks', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': 'YOUR_API_KEY'
  },
  body: JSON.stringify({
    inputType: 'url',
    url: 'https://www.amazon.com/dp/B09LDF7HT5',
    marketplace: 'amazon',
    mode: 'radar'
  })
});

const { data: { taskId } } = await createResponse.json();
console.log('Task created:', taskId);

// 2. 轮询任务状态
let status = 'processing';
while (status === 'processing' || status === 'pending') {
  await new Promise(resolve => setTimeout(resolve, 2000)); // 等待2秒
  
  const statusResponse = await fetch(
    `http://localhost:3000/api/v1/tasks/${taskId}`,
    {
      headers: {
        'X-API-Key': 'YOUR_API_KEY'
      }
    }
  );
  
  const statusData = await statusResponse.json();
  status = statusData.data.status;
  console.log('Status:', status, 'Progress:', statusData.data.progress.percentage + '%');
}

// 3. 获取结果
if (status === 'completed') {
  const resultResponse = await fetch(
    `http://localhost:3000/api/v1/tasks/${taskId}/result`,
    {
      headers: {
        'X-API-Key': 'YOUR_API_KEY'
      }
    }
  );
  
  const result = await resultResponse.json();
  console.log('Result:', result.data);
}
```

---

### 示例 2: 上传图片检测

```javascript
// 读取图片文件并转换为 Base64
const fileInput = document.getElementById('fileInput');
const file = fileInput.files[0];

const reader = new FileReader();
reader.onload = async (e) => {
  const base64Data = e.target.result;
  
  // 创建任务
  const response = await fetch('http://localhost:3000/api/v1/tasks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': 'YOUR_API_KEY'
    },
    body: JSON.stringify({
      inputType: 'image',
      image: {
        data: base64Data,
        mimeType: file.type,
        fileName: file.name
      },
      mode: 'physical',
      cropRegion: {
        x: 100,
        y: 100,
        width: 500,
        height: 500
      }
    })
  });
  
  const { data: { taskId } } = await response.json();
  console.log('Task created:', taskId);
};

reader.readAsDataURL(file);
```

---

### 示例 3: React 前端集成

```typescript
import { useState, useEffect } from 'react';

interface TaskStatus {
  taskId: string;
  status: string;
  progress: {
    percentage: number;
    currentStep: string;
  };
}

interface DetectionResult {
  overallRisk: string;
  riskScore: number;
  blocks: any[];
}

function useDetectionTask(url: string) {
  const [taskId, setTaskId] = useState<string | null>(null);
  const [status, setStatus] = useState<TaskStatus | null>(null);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 创建任务
  const createTask = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/v1/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.REACT_APP_API_KEY || 'dev-api-key'
        },
        body: JSON.stringify({
          inputType: 'url',
          url,
          marketplace: 'amazon',
          mode: 'radar'
        })
      });

      const data = await response.json();
      if (data.success) {
        setTaskId(data.data.taskId);
      } else {
        setError(data.error.message);
      }
    } catch (err) {
      setError('Failed to create task');
    }
  };

  // 轮询任务状态
  useEffect(() => {
    if (!taskId) return;

    const pollStatus = async () => {
      try {
        const response = await fetch(
          `http://localhost:3000/api/v1/tasks/${taskId}`,
          {
            headers: {
              'X-API-Key': process.env.REACT_APP_API_KEY || 'dev-api-key'
            }
          }
        );

        const data = await response.json();
        if (data.success) {
          setStatus(data.data);

          // 如果完成，获取结果
          if (data.data.status === 'completed') {
            fetchResult();
          }
        }
      } catch (err) {
        setError('Failed to fetch status');
      }
    };

    const interval = setInterval(pollStatus, 2000);
    pollStatus(); // 立即执行一次

    return () => clearInterval(interval);
  }, [taskId]);

  // 获取结果
  const fetchResult = async () => {
    if (!taskId) return;

    try {
      const response = await fetch(
        `http://localhost:3000/api/v1/tasks/${taskId}/result`,
        {
          headers: {
            'X-API-Key': process.env.REACT_APP_API_KEY || 'dev-api-key'
          }
        }
      );

      const data = await response.json();
      if (data.success) {
        setResult(data.data);
      }
    } catch (err) {
      setError('Failed to fetch result');
    }
  };

  return { createTask, status, result, error };
}

// 使用示例
function DetectionPage() {
  const [url, setUrl] = useState('');
  const { createTask, status, result, error } = useDetectionTask(url);

  return (
    <div>
      <input
        type="text"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="输入产品URL"
      />
      <button onClick={createTask}>开始检测</button>

      {status && (
        <div>
          <p>状态: {status.status}</p>
          <p>进度: {status.progress.percentage}%</p>
          <p>当前步骤: {status.progress.currentStep}</p>
        </div>
      )}

      {result && (
        <div>
          <h2>检测结果</h2>
          <p>总体风险: {result.overallRisk}</p>
          <p>风险分数: {result.riskScore}</p>
          {/* 渲染各个检测块 */}
        </div>
      )}

      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
}
```

---

## 最佳实践

### 1. 轮询策略

建议使用指数退避策略进行轮询：

```javascript
async function pollWithBackoff(taskId, maxAttempts = 30) {
  let attempt = 0;
  let delay = 1000; // 初始延迟1秒

  while (attempt < maxAttempts) {
    const response = await fetch(`/api/v1/tasks/${taskId}`, {
      headers: { 'X-API-Key': 'YOUR_API_KEY' }
    });
    const data = await response.json();

    if (data.data.status === 'completed' || data.data.status === 'failed') {
      return data;
    }

    await new Promise(resolve => setTimeout(resolve, delay));
    delay = Math.min(delay * 1.5, 10000); // 最大延迟10秒
    attempt++;
  }

  throw new Error('Polling timeout');
}
```

### 2. 错误处理

```javascript
async function createTaskWithRetry(payload, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': 'YOUR_API_KEY'
        },
        body: JSON.stringify(payload)
      });

      if (response.status === 429) {
        // 频率限制，等待后重试
        const retryAfter = response.headers.get('Retry-After');
        await new Promise(resolve => setTimeout(resolve, (retryAfter || 5) * 1000));
        continue;
      }

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error.message);
      }

      return data;
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
```

### 3. 图片处理

```javascript
// 压缩图片后上传
async function compressAndUpload(file) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();

  return new Promise((resolve, reject) => {
    img.onload = async () => {
      // 限制最大尺寸
      const maxSize = 2048;
      let width = img.width;
      let height = img.height;

      if (width > maxSize || height > maxSize) {
        if (width > height) {
          height = (height / width) * maxSize;
          width = maxSize;
        } else {
          width = (width / height) * maxSize;
          height = maxSize;
        }
      }

      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);

      // 转换为 Base64
      const base64 = canvas.toDataURL('image/jpeg', 0.8);

      // 创建任务
      const response = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': 'YOUR_API_KEY'
        },
        body: JSON.stringify({
          inputType: 'image',
          image: {
            data: base64,
            mimeType: 'image/jpeg',
            fileName: file.name
          }
        })
      });

      resolve(await response.json());
    };

    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
```

---

## 频率限制

### 限制规则

- 每个 API Key 每分钟最多 **100 次请求**（可配置）
- 每个 IP 地址每分钟最多 **100 次请求**（无API Key时）
- 默认时间窗口：**60 秒**

### 响应头

当接近频率限制时，响应头会包含以下信息：

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1642234567
```

### 超限响应

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. Try again in 30 seconds.",
    "details": {
      "limit": 100,
      "windowMs": 60000,
      "retryAfter": 30
    }
  }
}
```

**响应头**:
```http
Retry-After: 30
```

### 配置

在 `.env` 文件中配置频率限制：

```env
RATE_LIMIT_WINDOW_MS=60000      # 时间窗口（毫秒）
RATE_LIMIT_MAX_REQUESTS=100     # 最大请求数
```

---

## 图片处理说明

### 图片URL使用

所有返回的图片URL（专利图纸、商标Logo、产品图片等）都需要在前端使用时添加 `referrerPolicy="no-referrer"` 属性来绕过防盗链：

```html
<img 
  src="https://m.media-amazon.com/images/I/71sNGYq5l-L._AC_SL1500_.jpg" 
  referrerPolicy="no-referrer"
  alt="Product Image"
/>
```

### 图片不可用处理

当图片无法获取时，API会返回 `*_unavailable_reason` 字段说明原因：

```json
{
  "thumbnail_url": "",
  "thumbnail_unavailable_reason": "图片服务器拒绝访问"
}
```

前端应该显示占位图或错误提示。

---

## 附录

### A. 检测模式说明

| 模式 | 说明 | 适用场景 |
|------|------|---------|
| `radar` | 雷达模式 | 快速全面扫描，适合初步评估 |
| `physical` | 实物模式 | 针对实物产品的深度检测 |
| `sketch` | 草图模式 | 针对设计草图的专利检测 |

### B. 支持的电商平台

- Amazon (`amazon`)
- eBay (`ebay`)
- Walmart (`walmart`)
- Shopify (`shopify`)
- Temu (`temu`)
- TikTok Shop (`tiktok`)

### C. 支持的图片格式

- JPEG (`.jpg`, `.jpeg`)
- PNG (`.png`)
- WebP (`.webp`)
- GIF (`.gif`)

**最大文件大小**: 10MB

### D. 环境变量配置

在 `.env` 文件中配置以下环境变量：

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# API 认证
API_KEY=your-api-key-here

# Firecrawl API（网页抓取）
FIRECRAWL_API_KEY=your-firecrawl-key
FIRECRAWL_API_KEYS=key1,key2,key3  # API密钥池（逗号分隔）

# Gemini API（AI分析）
GEMINI_API_KEY=your-gemini-key
GEMINI_MODEL=gemini-2.5-flash-lite

# 任务配置
TASK_TIMEOUT_MS=300000          # 任务超时时间（5分钟）
MAX_CONCURRENT_TASKS=10         # 最大并发任务数

# 频率限制
RATE_LIMIT_WINDOW_MS=60000      # 时间窗口（1分钟）
RATE_LIMIT_MAX_REQUESTS=100     # 最大请求数
```

---

## 联系支持

如有问题或需要技术支持，请联系：

- **项目仓库**: [GitHub Repository]
- **技术文档**: 本文档
- **API 版本**: v1.0.0
- **最后更新**: 2024-01-15

---

**文档版本**: v1.0.0  
**最后更新**: 2024-01-15
