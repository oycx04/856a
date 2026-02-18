/**
 * Seed Layer Service
 * 使用 Firecrawl 爬取真实电商网站数据
 * 支持多平台、多策略的数据提取
 *
 * Requirements: 3.1, 3.2, 4.1, 5.1
 */
import { SeedResult, ImageData, CropRegion } from '../models/types';
export interface SeedLayerOptions {
    extractImages?: boolean;
    maxImages?: number;
    timeout?: number;
    cropRegion?: CropRegion;
}
export declare class SeedLayer {
    /**
     * 处理 URL 输入 - 使用真实爬取
     */
    processUrl(url: string, options?: SeedLayerOptions): Promise<SeedResult>;
    /**
     * 尝试直接爬取
     */
    private tryScrape;
    /**
     * 搜索回退策略
     */
    private fallbackSearch;
    /**
     * 通用搜索策略
     */
    private genericSearch;
    /**
     * 处理直接图片输入
     */
    processImage(image: ImageData, cropRegion?: CropRegion): Promise<SeedResult>;
    /**
     * 处理多张图片
     */
    processImages(images: ImageData[]): Promise<SeedResult[]>;
    /**
     * 推断产品类别
     */
    private inferCategory;
}
export declare const seedLayer: SeedLayer;
//# sourceMappingURL=seedLayer.d.ts.map