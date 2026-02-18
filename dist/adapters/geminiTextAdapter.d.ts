/**
 * Gemini Text Adapter - 使用 OpenAI 兼容 API
 */
import { TextFeatures } from '../models/types';
export interface TextExtractionResult {
    success: boolean;
    features?: TextFeatures;
    error?: string;
}
export interface ChatMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}
export interface ChatCompletionResponse {
    id: string;
    object: string;
    created: number;
    model: string;
    choices: {
        index: number;
        message: {
            role: string;
            content: string;
        };
        finish_reason: string;
    }[];
    usage?: {
        prompt_tokens: number;
        completion_tokens: number;
        total_tokens: number;
    };
}
export declare class GeminiTextAdapter {
    private client;
    constructor();
    /**
     * 调用 Chat Completions API
     */
    chatCompletion(messages: ChatMessage[], options?: {
        temperature?: number;
        maxTokens?: number;
    }): Promise<string>;
    /**
     * 从 HTML 提取文本特征
     */
    extractFromHtml(html: string): Promise<TextExtractionResult>;
    /**
     * 通用文本分析
     */
    analyzeText(prompt: string, content: string): Promise<string>;
    private parsePrice;
    private cleanHtml;
    private truncateHtml;
    private parseJsonResponse;
    private extractRawText;
    private fallbackExtraction;
    private extractTitle;
    private extractDescription;
    private extractBrand;
    private extractPrice;
    private extractAsin;
    private extractKeywords;
    private extractBulletPoints;
}
export declare const geminiTextAdapter: GeminiTextAdapter;
//# sourceMappingURL=geminiTextAdapter.d.ts.map