import { PlatformType } from '../models/types';
export interface UrlValidationResult {
    isValid: boolean;
    error?: string;
    normalizedUrl?: string;
    platform?: PlatformType;
}
export interface ParsedUrl {
    protocol: string;
    hostname: string;
    pathname: string;
    searchParams: Record<string, string>;
    originalUrl: string;
}
/**
 * 验证 URL 格式
 */
export declare function validateUrl(url: string): UrlValidationResult;
/**
 * 解析 URL 组件
 */
export declare function parseUrl(url: string): ParsedUrl | null;
/**
 * 识别电商平台类型
 */
export declare function identifyPlatform(hostname: string): PlatformType;
/**
 * 检查是否为产品页面 URL
 */
export declare function isProductUrl(url: string): boolean;
/**
 * 从 Amazon URL 提取 ASIN
 */
export declare function extractAsin(url: string): string | null;
export declare const urlValidator: {
    validate: typeof validateUrl;
    parse: typeof parseUrl;
    identifyPlatform: typeof identifyPlatform;
    isProductUrl: typeof isProductUrl;
    extractAsin: typeof extractAsin;
};
//# sourceMappingURL=urlValidator.d.ts.map