/**
 * 阿里云 OSS 图片代理服务
 * 用于代理外部图片，解决跨域和防盗链问题
 */
interface ProxyResult {
    success: boolean;
    url?: string;
    error?: string;
    cached?: boolean;
}
/**
 * 代理外部图片到 OSS
 * @param originalUrl 原始图片 URL
 * @returns 代理后的 OSS URL 或原始 URL
 */
export declare function proxyImageToOSS(originalUrl: string): Promise<ProxyResult>;
/**
 * 批量代理图片（带请求间隔）
 */
export declare function proxyMultipleImages(urls: string[]): Promise<Map<string, ProxyResult>>;
/**
 * 处理模块结果中的所有图片 URL
 * 将外部图片代理到 OSS
 */
export declare function proxyModuleImages<T extends Record<string, unknown>>(moduleResult: T, imageFields: string[]): Promise<T>;
declare const _default: {
    proxyImageToOSS: typeof proxyImageToOSS;
    proxyMultipleImages: typeof proxyMultipleImages;
    proxyModuleImages: typeof proxyModuleImages;
};
export default _default;
//# sourceMappingURL=ossImageProxy.d.ts.map