"use strict";
/**
 * Gemini Vision Adapter - 使用 OpenAI 兼容 API (支持视觉)
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.geminiVisionAdapter = exports.GeminiVisionAdapter = void 0;
const axios_1 = __importDefault(require("axios"));
const config_1 = require("../config");
const crypto = __importStar(require("crypto"));
const VISION_ANALYSIS_PROMPT = `你是一个专业的产品图片分析专家。请仔细分析这张产品图片，提取所有可见的视觉特征和商品信息。

请从以下多个维度进行分析：

1. **商品识别**: 这是什么商品？属于什么类别？
2. **品牌/标志**: 图片中是否有品牌 logo、商标或标志？文字是什么？
3. **文字内容**: 提取图片中所有可见的文字（包括产品名称、规格、成分等）
4. **外观设计**: 产品的形状、颜色、材质、包装设计特点
5. **设计元素**: 独特的设计特征、图案、装饰元素
6. **核心关键词**: 基于图片内容，提取最能代表这个产品的 3 个核心关键词（用于专利/商标搜索）

返回 JSON 格式：
{
  "productType": "商品类型（如：饮料、电子产品、服装等）",
  "productName": "从图片识别出的产品名称",
  "brand": "品牌名称（如果可见）",
  "shapes": ["形状描述数组"],
  "colors": [{"name": "颜色名", "hex": "#XXXXXX", "percentage": 百分比}],
  "designElements": ["设计元素数组：包装特点、图案、装饰等"],
  "textContent": ["图片中所有可见文字的数组，包括 logo 文字、产品名、规格等"],
  "logos": [{"text": "logo/商标文字", "confidence": 0-1}],
  "coreKeywords": ["最核心的3个关键词，用于搜索专利和商标"],
  "trademarkText": "图片中最显著的商标/品牌文字（用于文字商标搜索）",
  "visualDescGeneral": "通用视觉描述（详细描述产品外观）",
  "visualDescPatent": "专利相关视觉描述（外观设计特征，用于专利检索）",
  "logoText": "检测到的主要logo/品牌文字",
  "materials": ["材质描述：塑料、金属、玻璃等"],
  "packaging": "包装类型描述"
}

注意：
- coreKeywords 必须是最能代表产品本质的 3 个词，例如 "水瓶"、"运动水壶"、"保温杯"
- trademarkText 是图片中最显著的品牌/商标文字，用于后续商标搜索
- textContent 要尽可能完整地提取图片中的所有文字`;
class GeminiVisionAdapter {
    constructor() {
        this.client = axios_1.default.create({
            baseURL: config_1.config.gemini.baseUrl,
            timeout: 120000,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config_1.config.gemini.apiKey}`,
            },
        });
    }
    /**
     * 调用视觉 Chat Completions API
     */
    async visionCompletion(prompt, imageBase64, mimeType) {
        const dataUrl = `data:${mimeType};base64,${imageBase64}`;
        const messages = [
            {
                role: 'user',
                content: [
                    { type: 'text', text: prompt },
                    { type: 'image_url', image_url: { url: dataUrl } },
                ],
            },
        ];
        const response = await this.client.post('/chat/completions', {
            model: config_1.config.gemini.model,
            messages,
            max_tokens: 400000,
        });
        return response.data.choices[0]?.message?.content || '';
    }
    /**
     * 分析单张图片
     */
    async analyzeImage(image) {
        try {
            const text = await this.visionCompletion(VISION_ANALYSIS_PROMPT, image.data, image.mimeType);
            const parsed = this.parseJsonResponse(text);
            if (!parsed) {
                return { success: false, error: 'Failed to parse response' };
            }
            const features = this.mapToVisualFeatures(parsed, image.data);
            return { success: true, features };
        }
        catch (error) {
            console.error('Vision analysis error:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Analysis failed' };
        }
    }
    /**
     * 分析多张图片
     */
    async analyzeImages(images) {
        if (images.length === 0)
            return [];
        return Promise.all(images.map(image => this.analyzeImage(image)));
    }
    /**
     * 从 URL 分析图片
     */
    async analyzeImageFromUrl(imageUrl) {
        try {
            const imageData = await this.fetchImageAsBase64(imageUrl);
            if (!imageData) {
                return { success: false, error: 'Failed to fetch image' };
            }
            return this.analyzeImage(imageData);
        }
        catch (error) {
            return { success: false, error: error instanceof Error ? error.message : 'Failed' };
        }
    }
    /**
     * 从多个 URL 分析图片
     */
    async analyzeImagesFromUrls(imageUrls) {
        if (imageUrls.length === 0)
            return [];
        return Promise.all(imageUrls.map(url => this.analyzeImageFromUrl(url)));
    }
    /**
     * 提取图片中的文字
     */
    async extractText(image) {
        try {
            const text = await this.visionCompletion('提取这张图片中所有可见的文字。', image.data, image.mimeType);
            return text.trim();
        }
        catch {
            return '';
        }
    }
    /**
     * 自定义视觉分析
     */
    async customAnalysis(image, prompt) {
        try {
            return await this.visionCompletion(prompt, image.data, image.mimeType);
        }
        catch (error) {
            console.error('Custom vision analysis error:', error);
            return '';
        }
    }
    async fetchImageAsBase64(imageUrl) {
        try {
            const response = await fetch(imageUrl);
            if (!response.ok)
                return null;
            const contentType = response.headers.get('content-type') || 'image/jpeg';
            const arrayBuffer = await response.arrayBuffer();
            const base64 = Buffer.from(arrayBuffer).toString('base64');
            return { data: base64, mimeType: contentType };
        }
        catch {
            return null;
        }
    }
    parseJsonResponse(text) {
        try {
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch)
                return JSON.parse(jsonMatch[0]);
            return null;
        }
        catch {
            return null;
        }
    }
    mapToVisualFeatures(parsed, imageData) {
        return {
            shapes: this.parseStringArray(parsed.shapes),
            colors: this.parseColors(parsed.colors),
            designElements: this.parseStringArray(parsed.designElements),
            textContent: this.parseStringArray(parsed.textContent),
            logos: this.parseLogos(parsed.logos),
            imageHash: crypto.createHash('md5').update(imageData).digest('hex'),
            visualDescGeneral: typeof parsed.visualDescGeneral === 'string' ? parsed.visualDescGeneral : undefined,
            visualDescPatent: typeof parsed.visualDescPatent === 'string' ? parsed.visualDescPatent : undefined,
            logoText: typeof parsed.logoText === 'string' ? parsed.logoText : undefined,
            // 增强字段
            productType: typeof parsed.productType === 'string' ? parsed.productType : undefined,
            productName: typeof parsed.productName === 'string' ? parsed.productName : undefined,
            productNameCN: typeof parsed.productNameCN === 'string' ? parsed.productNameCN : undefined,
            brand: typeof parsed.brand === 'string' ? parsed.brand : undefined,
            keywords: this.parseStringArray(parsed.keywords),
            coreKeywords: this.parseStringArray(parsed.coreKeywords),
            trademarkText: typeof parsed.trademarkText === 'string' ? parsed.trademarkText : undefined,
            materials: this.parseStringArray(parsed.materials),
            packaging: typeof parsed.packaging === 'string' ? parsed.packaging : undefined,
            productDescription: typeof parsed.productDescription === 'string' ? parsed.productDescription : undefined,
            // 第二轮迭代分析的额外字段
            keywordReasoning: typeof parsed.keywordReasoning === 'string' ? parsed.keywordReasoning : undefined,
            logoDescription: typeof parsed.logoDescription === 'string' ? parsed.logoDescription : undefined,
            hasGraphicTrademark: typeof parsed.hasGraphicTrademark === 'boolean' ? parsed.hasGraphicTrademark : undefined,
            // 模块搜索策略
            moduleStrategies: parsed.moduleStrategies,
            overallRiskAssessment: typeof parsed.overallRiskAssessment === 'string' ? parsed.overallRiskAssessment : undefined,
        };
    }
    parseStringArray(value) {
        if (!Array.isArray(value))
            return [];
        return value.filter((item) => typeof item === 'string').map(item => item.trim()).filter(item => item.length > 0);
    }
    parseColors(value) {
        if (!Array.isArray(value))
            return [];
        return value
            .filter((item) => typeof item === 'object' && item !== null)
            .map(item => ({
            name: typeof item.name === 'string' ? item.name : 'unknown',
            hex: typeof item.hex === 'string' ? item.hex : undefined,
            percentage: typeof item.percentage === 'number' ? item.percentage : undefined,
        }))
            .filter(color => color.name !== 'unknown');
    }
    parseLogos(value) {
        if (!Array.isArray(value))
            return [];
        return value
            .filter((item) => typeof item === 'object' && item !== null)
            .map(item => ({
            text: typeof item.text === 'string' ? item.text : '',
            confidence: typeof item.confidence === 'number' ? item.confidence : 0.5,
        }))
            .filter(logo => logo.text.length > 0);
    }
    /**
     * 两轮迭代分析图片 - 第一轮提取信息，第二轮整理搜索策略
     * 这是推荐的分析方法，产出更清晰、结构化的结果
     */
    async analyzeImageWithIteration(image) {
        try {
            console.log(`[GeminiVision] 开始两轮迭代分析...`);
            // 第一轮：提取所有视觉信息
            console.log(`[GeminiVision] 第一轮：提取视觉信息...`);
            const firstRoundText = await this.visionCompletion(VISION_ANALYSIS_PROMPT, image.data, image.mimeType);
            const firstRoundParsed = this.parseJsonResponse(firstRoundText);
            if (!firstRoundParsed) {
                console.warn(`[GeminiVision] 第一轮分析失败，无法解析响应`);
                return { success: false, error: 'Failed to parse first round response' };
            }
            console.log(`[GeminiVision] 第一轮完成，开始第二轮整理...`);
            // 第二轮：基于第一轮结果，整理出清晰的搜索策略
            const secondRoundPrompt = this.buildSecondRoundPrompt(firstRoundParsed);
            const secondRoundText = await this.visionCompletion(secondRoundPrompt, image.data, image.mimeType);
            const secondRoundParsed = this.parseJsonResponse(secondRoundText);
            if (!secondRoundParsed) {
                console.warn(`[GeminiVision] 第二轮分析失败，使用第一轮结果`);
                // 回退到第一轮结果
                const features = this.mapToVisualFeatures(firstRoundParsed, image.data);
                return { success: true, features };
            }
            console.log(`[GeminiVision] 第二轮完成，合并结果...`);
            // 合并两轮结果，第二轮的搜索策略优先
            const mergedResult = this.mergeIterationResults(firstRoundParsed, secondRoundParsed);
            const features = this.mapToVisualFeatures(mergedResult, image.data);
            console.log(`[GeminiVision] 迭代分析完成:`);
            console.log(`  - 核心关键词: ${features.coreKeywords?.join(', ') || '无'}`);
            console.log(`  - 商标文字: ${features.trademarkText || '无'}`);
            console.log(`  - 图片文字: ${features.textContent?.slice(0, 3).join(', ') || '无'}...`);
            return { success: true, features };
        }
        catch (error) {
            console.error('[GeminiVision] 迭代分析错误:', error);
            return { success: false, error: error instanceof Error ? error.message : 'Iteration analysis failed' };
        }
    }
    /**
     * 从 URL 进行两轮迭代分析
     */
    async analyzeImageFromUrlWithIteration(imageUrl) {
        try {
            const imageData = await this.fetchImageAsBase64(imageUrl);
            if (!imageData) {
                return { success: false, error: 'Failed to fetch image' };
            }
            return this.analyzeImageWithIteration(imageData);
        }
        catch (error) {
            return { success: false, error: error instanceof Error ? error.message : 'Failed' };
        }
    }
    /**
     * 构建第二轮分析的 prompt - 让 AI 自己制定各模块搜索策略
     */
    buildSecondRoundPrompt(firstRoundResult) {
        const productType = firstRoundResult.productType || '未知';
        const productName = firstRoundResult.productName || '未知';
        const brand = firstRoundResult.brand || '未知';
        const allKeywords = Array.isArray(firstRoundResult.coreKeywords)
            ? firstRoundResult.coreKeywords
            : (Array.isArray(firstRoundResult.keywords) ? firstRoundResult.keywords : []);
        const textContent = Array.isArray(firstRoundResult.textContent) ? firstRoundResult.textContent : [];
        const logos = Array.isArray(firstRoundResult.logos) ? firstRoundResult.logos : [];
        const designElements = Array.isArray(firstRoundResult.designElements) ? firstRoundResult.designElements : [];
        return `你是一个知识产权合规检测专家。基于之前对这张产品图片的分析，请为以下各个检测模块制定具体的搜索策略。

## 第一轮分析结果：
- 商品类型: ${productType}
- 产品名称: ${productName}
- 品牌: ${brand}
- 提取的关键词: ${allKeywords.join(', ')}
- 图片中的文字: ${textContent.join(', ')}
- 检测到的 Logo: ${logos.map((l) => l.text || '').join(', ')}
- 设计元素: ${designElements.join(', ')}

## 需要制定策略的检测模块：

1. **外观专利检测 (Patent Module)**
   - 搜索与产品外观设计相关的专利
   - 需要：产品外观描述、设计特征关键词

2. **发明专利检测 (Invention Patent Module)**
   - 搜索与产品功能/技术相关的发明专利
   - 需要：产品功能描述、技术特征关键词

3. **图形商标检测 (Trademark Module)**
   - 搜索与产品 Logo/图案相关的注册商标
   - 需要：Logo 描述、图形特征

4. **文字商标检测 (Text Trademark Module)**
   - 搜索与产品品牌名称相关的注册商标
   - 需要：品牌名称、商标文字

5. **版权检测 (Copyright Module)**
   - 检测产品是否涉及版权内容（角色、艺术作品等）
   - 需要：版权相关描述

6. **平台政策检测 (Policy Module)**
   - 检测产品是否违反电商平台政策
   - 需要：产品类别、敏感特征

请仔细看图片，为每个模块制定搜索策略。返回 JSON 格式：

{
  "productSummary": {
    "type": "商品类型",
    "name": "产品名称（英文）",
    "nameCN": "产品名称（中文）",
    "brand": "品牌名称",
    "category": "产品类别",
    "description": "产品简要描述"
  },
  "moduleStrategies": {
    "patent": {
      "enabled": true/false,
      "reason": "为什么启用/禁用此模块",
      "keywords": ["外观设计相关关键词"],
      "designFeatures": "外观设计特征描述",
      "searchQuery": "建议的搜索查询语句"
    },
    "inventionPatent": {
      "enabled": true/false,
      "reason": "为什么启用/禁用此模块",
      "keywords": ["功能/技术相关关键词"],
      "technicalFeatures": "技术特征描述",
      "searchQuery": "建议的搜索查询语句"
    },
    "trademark": {
      "enabled": true/false,
      "reason": "为什么启用/禁用此模块",
      "logoDescription": "Logo 图形描述",
      "logoFeatures": ["Logo 特征：形状、颜色、元素"],
      "searchQuery": "建议的搜索查询语句"
    },
    "textTrademark": {
      "enabled": true/false,
      "reason": "为什么启用/禁用此模块",
      "trademarkText": "需要搜索的商标文字",
      "alternativeTexts": ["可能的变体或相关文字"],
      "searchQuery": "建议的搜索查询语句"
    },
    "copyright": {
      "enabled": true/false,
      "reason": "为什么启用/禁用此模块",
      "copyrightConcerns": ["版权相关内容描述"],
      "searchQuery": "建议的搜索查询语句"
    },
    "policy": {
      "enabled": true/false,
      "reason": "为什么启用/禁用此模块",
      "policyConcerns": ["可能违反的政策类型"],
      "riskFactors": ["风险因素"]
    }
  },
  "allTextInImage": ["图片中所有可见文字"],
  "overallRiskAssessment": "整体风险评估简述"
}

注意：
- 根据产品实际情况决定启用哪些模块，不需要全部启用
- 关键词尽量用英文（便于国际数据库搜索）
- 如果某个模块不适用（如普通商品没有版权问题），设置 enabled: false 并说明原因
- searchQuery 应该是可以直接用于搜索的查询语句`;
    }
    /**
     * 合并两轮迭代的结果
     */
    mergeIterationResults(firstRound, secondRound) {
        // 从第二轮提取搜索策略
        const productSummary = secondRound.productSummary;
        const moduleStrategies = secondRound.moduleStrategies;
        // 提取各模块的关键词合并为 coreKeywords
        const allKeywords = [];
        if (moduleStrategies) {
            // 从各模块策略中提取关键词
            const patent = moduleStrategies.patent;
            const inventionPatent = moduleStrategies.inventionPatent;
            const trademark = moduleStrategies.trademark;
            const textTrademark = moduleStrategies.textTrademark;
            if (patent?.keywords && Array.isArray(patent.keywords)) {
                allKeywords.push(...patent.keywords);
            }
            if (inventionPatent?.keywords && Array.isArray(inventionPatent.keywords)) {
                allKeywords.push(...inventionPatent.keywords);
            }
            if (trademark?.logoFeatures && Array.isArray(trademark.logoFeatures)) {
                allKeywords.push(...trademark.logoFeatures);
            }
        }
        // 去重
        const uniqueKeywords = [...new Set(allKeywords)];
        // 提取商标文字
        const textTrademark = moduleStrategies?.textTrademark;
        const trademarkText = textTrademark?.trademarkText;
        // 提取 Logo 描述
        const trademark = moduleStrategies?.trademark;
        const logoDescription = trademark?.logoDescription;
        // 合并结果
        return {
            // 基础信息来自第一轮
            shapes: firstRound.shapes,
            colors: firstRound.colors,
            designElements: firstRound.designElements,
            materials: firstRound.materials,
            packaging: firstRound.packaging,
            visualDescGeneral: firstRound.visualDescGeneral,
            visualDescPatent: firstRound.visualDescPatent,
            logos: firstRound.logos,
            // 产品信息优先使用第二轮的整理结果
            productType: productSummary?.type || firstRound.productType,
            productName: productSummary?.name || firstRound.productName,
            productNameCN: productSummary?.nameCN,
            brand: productSummary?.brand || firstRound.brand,
            productDescription: productSummary?.description,
            // 搜索策略来自第二轮
            coreKeywords: uniqueKeywords.length > 0 ? uniqueKeywords : this.parseStringArray(firstRound.coreKeywords),
            trademarkText: trademarkText || firstRound.trademarkText,
            logoText: trademarkText || firstRound.logoText,
            logoDescription: logoDescription,
            // 文字内容合并
            textContent: secondRound.allTextInImage || firstRound.textContent,
            // 保留第一轮的所有关键词作为备用
            keywords: firstRound.keywords || firstRound.coreKeywords,
            // 模块策略（新增）
            moduleStrategies: moduleStrategies,
            // 整体风险评估
            overallRiskAssessment: secondRound.overallRiskAssessment,
        };
    }
}
exports.GeminiVisionAdapter = GeminiVisionAdapter;
exports.geminiVisionAdapter = new GeminiVisionAdapter();
//# sourceMappingURL=geminiVisionAdapter.js.map