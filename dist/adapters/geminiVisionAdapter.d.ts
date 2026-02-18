/**
 * Gemini Vision Adapter - 使用 OpenAI 兼容 API (支持视觉)
 */
import { VisualFeatures, ImageData } from '../models/types';
export interface VisionAnalysisResult {
    success: boolean;
    features?: VisualFeatures;
    error?: string;
}
export declare class GeminiVisionAdapter {
    private client;
    constructor();
    /**
     * 调用视觉 Chat Completions API
     */
    visionCompletion(prompt: string, imageBase64: string, mimeType: string): Promise<string>;
    /**
     * 分析单张图片
     */
    analyzeImage(image: ImageData): Promise<VisionAnalysisResult>;
    /**
     * 分析多张图片
     */
    analyzeImages(images: ImageData[]): Promise<VisionAnalysisResult[]>;
    /**
     * 从 URL 分析图片
     */
    analyzeImageFromUrl(imageUrl: string): Promise<VisionAnalysisResult>;
    /**
     * 从多个 URL 分析图片
     */
    analyzeImagesFromUrls(imageUrls: string[]): Promise<VisionAnalysisResult[]>;
    /**
     * 提取图片中的文字
     */
    extractText(image: ImageData): Promise<string>;
    /**
     * 自定义视觉分析
     */
    customAnalysis(image: ImageData, prompt: string): Promise<string>;
    private fetchImageAsBase64;
    private parseJsonResponse;
    private mapToVisualFeatures;
    private parseStringArray;
    private parseColors;
    private parseLogos;
    /**
     * 两轮迭代分析图片 - 第一轮提取信息，第二轮整理搜索策略
     * 这是推荐的分析方法，产出更清晰、结构化的结果
     */
    analyzeImageWithIteration(image: ImageData): Promise<VisionAnalysisResult>;
    /**
     * 从 URL 进行两轮迭代分析
     */
    analyzeImageFromUrlWithIteration(imageUrl: string): Promise<VisionAnalysisResult>;
    /**
     * 构建第二轮分析的 prompt - 让 AI 自己制定各模块搜索策略
     */
    private buildSecondRoundPrompt;
    /**
     * 合并两轮迭代的结果
     */
    private mergeIterationResults;
}
export declare const geminiVisionAdapter: GeminiVisionAdapter;
//# sourceMappingURL=geminiVisionAdapter.d.ts.map