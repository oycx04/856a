/**
 * 图片裁剪服务
 * 支持用户指定区域裁剪 (FR-SEED-004)
 */
import { ImageData, CropRegion } from '../models/types';
export interface CropResult {
    success: boolean;
    croppedImage?: ImageData;
    error?: string;
}
export declare class ImageCropper {
    /**
     * 裁剪 Base64 图片
     */
    cropImage(image: ImageData, region: CropRegion): Promise<CropResult>;
    /**
     * 从 URL 获取并裁剪图片
     */
    cropImageFromUrl(imageUrl: string, region: CropRegion): Promise<CropResult>;
    /**
     * 验证裁剪区域
     */
    private validateRegion;
    /**
     * 获取图片尺寸
     */
    getImageDimensions(image: ImageData): Promise<{
        width: number;
        height: number;
    } | null>;
}
export declare const imageCropper: ImageCropper;
//# sourceMappingURL=imageCropper.d.ts.map