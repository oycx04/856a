"use strict";
/**
 * Gemini Text Adapter - 使用 OpenAI 兼容 API
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.geminiTextAdapter = exports.GeminiTextAdapter = void 0;
const axios_1 = __importDefault(require("axios"));
const config_1 = require("../config");
const TEXT_EXTRACTION_PROMPT = `分析这个电商产品页面 HTML 并提取以下信息：
- title: 产品标题
- description: 产品描述
- brand: 品牌名称
- keywords: 关键词数组
- price: 价格信息 {amount, currency, formatted}
- asin: ASIN 编号（如果有）
- bulletPoints: 产品要点数组

返回 JSON 格式。`;
class GeminiTextAdapter {
    constructor() {
        this.client = axios_1.default.create({
            baseURL: config_1.config.gemini.baseUrl,
            timeout: 60000,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config_1.config.gemini.apiKey}`,
            },
        });
    }
    /**
     * 调用 Chat Completions API
     */
    async chatCompletion(messages, options = {}) {
        const { temperature = 0.7, maxTokens = 400000 } = options;
        const response = await this.client.post('/chat/completions', {
            model: config_1.config.gemini.model,
            messages,
            temperature,
            max_tokens: maxTokens,
        });
        return response.data.choices[0]?.message?.content || '';
    }
    /**
     * 从 HTML 提取文本特征
     */
    async extractFromHtml(html) {
        try {
            const cleanHtml = this.cleanHtml(html);
            const truncatedHtml = this.truncateHtml(cleanHtml, 50000);
            const messages = [
                { role: 'system', content: '你是一个专业的电商数据提取助手，擅长从 HTML 中提取产品信息。' },
                { role: 'user', content: `${TEXT_EXTRACTION_PROMPT}\n\nHTML:\n${truncatedHtml}` },
            ];
            const text = await this.chatCompletion(messages);
            const parsed = this.parseJsonResponse(text);
            if (!parsed) {
                return this.fallbackExtraction(html);
            }
            return {
                success: true,
                features: {
                    title: typeof parsed.title === 'string' ? parsed.title : '',
                    description: typeof parsed.description === 'string' ? parsed.description : '',
                    brand: typeof parsed.brand === 'string' ? parsed.brand : null,
                    keywords: Array.isArray(parsed.keywords) ? parsed.keywords.filter((k) => typeof k === 'string') : [],
                    price: this.parsePrice(parsed.price),
                    rawText: this.extractRawText(html),
                    asin: typeof parsed.asin === 'string' ? parsed.asin : undefined,
                    bulletPoints: Array.isArray(parsed.bulletPoints) ? parsed.bulletPoints.filter((b) => typeof b === 'string') : undefined,
                },
            };
        }
        catch (error) {
            console.error('Text extraction error:', error);
            return this.fallbackExtraction(html);
        }
    }
    /**
     * 通用文本分析
     */
    async analyzeText(prompt, content) {
        const messages = [
            { role: 'system', content: '你是一个专业的分析助手。' },
            { role: 'user', content: `${prompt}\n\n${content}` },
        ];
        return this.chatCompletion(messages);
    }
    parsePrice(price) {
        if (!price || typeof price !== 'object')
            return null;
        const p = price;
        if (typeof p.amount !== 'number')
            return null;
        return {
            amount: p.amount,
            currency: typeof p.currency === 'string' ? p.currency : 'USD',
            formatted: typeof p.formatted === 'string' ? p.formatted : String(p.amount),
        };
    }
    cleanHtml(html) {
        return html
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<!--[\s\S]*?-->/g, '')
            .replace(/\s+/g, ' ');
    }
    truncateHtml(html, maxLength) {
        return html.length <= maxLength ? html : html.substring(0, maxLength) + '...';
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
    extractRawText(html) {
        return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 5000);
    }
    fallbackExtraction(html) {
        try {
            return {
                success: true,
                features: {
                    title: this.extractTitle(html),
                    description: this.extractDescription(html),
                    brand: this.extractBrand(html),
                    keywords: this.extractKeywords(html),
                    price: this.extractPrice(html),
                    rawText: this.extractRawText(html),
                    asin: this.extractAsin(html),
                    bulletPoints: this.extractBulletPoints(html),
                },
            };
        }
        catch (error) {
            return { success: false, error: error instanceof Error ? error.message : 'Extraction failed' };
        }
    }
    extractTitle(html) {
        const ogTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
        if (ogTitle)
            return ogTitle[1];
        const title = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        if (title)
            return title[1].trim();
        const h1 = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
        if (h1)
            return h1[1].trim();
        return '';
    }
    extractDescription(html) {
        const ogDesc = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
        if (ogDesc)
            return ogDesc[1];
        const metaDesc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
        if (metaDesc)
            return metaDesc[1];
        return '';
    }
    extractBrand(html) {
        const amazonBrand = html.match(/by\s+<a[^>]*>([^<]+)<\/a>/i);
        if (amazonBrand)
            return amazonBrand[1].trim();
        const brandMeta = html.match(/<meta[^>]+(?:name|property)=["'](?:brand|og:brand)["'][^>]+content=["']([^"']+)["']/i);
        if (brandMeta)
            return brandMeta[1];
        return null;
    }
    extractPrice(html) {
        const pricePatterns = [
            /\$\s*([\d,]+\.?\d*)/,
            /price["\s:]+\$?([\d,]+\.?\d*)/i,
            /USD\s*([\d,]+\.?\d*)/i,
        ];
        for (const pattern of pricePatterns) {
            const match = html.match(pattern);
            if (match) {
                const amount = parseFloat(match[1].replace(/,/g, ''));
                if (!isNaN(amount)) {
                    return { amount, currency: 'USD', formatted: `${amount.toFixed(2)}` };
                }
            }
        }
        return null;
    }
    extractAsin(html) {
        const asinMatch = html.match(/(?:ASIN|asin)[:\s]*([A-Z0-9]{10})/i);
        return asinMatch ? asinMatch[1].toUpperCase() : undefined;
    }
    extractKeywords(html) {
        const text = this.extractRawText(html).toLowerCase();
        const words = text.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(word => word.length > 3);
        const wordCount = {};
        words.forEach(word => { wordCount[word] = (wordCount[word] || 0) + 1; });
        return Object.entries(wordCount).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([word]) => word);
    }
    extractBulletPoints(html) {
        const bullets = [];
        const liRegex = /<li[^>]*>([^<]+)<\/li>/gi;
        let match;
        while ((match = liRegex.exec(html)) !== null && bullets.length < 10) {
            const text = match[1].trim();
            if (text.length > 10 && text.length < 500)
                bullets.push(text);
        }
        return bullets;
    }
}
exports.GeminiTextAdapter = GeminiTextAdapter;
exports.geminiTextAdapter = new GeminiTextAdapter();
//# sourceMappingURL=geminiTextAdapter.js.map