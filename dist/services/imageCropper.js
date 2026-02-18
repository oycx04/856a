"use strict";
/**
 * 图片裁剪服务
 * 支持用户指定区域裁剪 (FR-SEED-004)
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.imageCropper = exports.ImageCropper = void 0;
const sharp_1 = __importDefault(require("sharp"));
class ImageCropper {
    /**
     * 裁剪 Base64 图片
     */
    async cropImage(image, region) {
        try {
            // 解码 Base64
            const buffer = Buffer.from(image.data, 'base64');
            // 获取图片元数据
            const metadata = await (0, sharp_1.default)(buffer).metadata();
            if (!metadata.width || !metadata.height) {
                return { success: false, error: '无法获取图片尺寸' };
            }
            // 验证裁剪区域
            const validRegion = this.validateRegion(region, metadata.width, metadata.height);
            if (!validRegion.valid) {
                return { success: false, error: validRegion.error };
            }
            // 执行裁剪
            const croppedBuffer = await (0, sharp_1.default)(buffer)
                .extract({
                left: Math.round(region.x),
                top: Math.round(region.y),
                width: Math.round(region.width),
                height: Math.round(region.height),
            })
                .toBuffer();
            // 转换回 Base64
            const croppedBase64 = croppedBuffer.toString('base64');
            return {
                success: true,
                croppedImage: {
                    data: croppedBase64,
                    mimeType: image.mimeType,
                    fileName: image.fileName ? `cropped_${image.fileName}` : undefined,
                },
            };
        }
        catch (error) {
            console.error('Image crop error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : '裁剪失败',
            };
        }
    }
    /**
     * 从 URL 获取并裁剪图片
     */
    async cropImageFromUrl(imageUrl, region) {
        try {
            // 获取图片
            const response = await fetch(imageUrl);
            if (!response.ok) {
                return { success: false, error: '无法获取图片' };
            }
            const contentType = response.headers.get('content-type') || 'image/jpeg';
            const arrayBuffer = await response.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            // 获取图片元数据
            const metadata = await (0, sharp_1.default)(buffer).metadata();
            if (!metadata.width || !metadata.height) {
                return { success: false, error: '无法获取图片尺寸' };
            }
            // 验证裁剪区域
            const validRegion = this.validateRegion(region, metadata.width, metadata.height);
            if (!validRegion.valid) {
                return { success: false, error: validRegion.error };
            }
            // 执行裁剪
            const croppedBuffer = await (0, sharp_1.default)(buffer)
                .extract({
                left: Math.round(region.x),
                top: Math.round(region.y),
                width: Math.round(region.width),
                height: Math.round(region.height),
            })
                .toBuffer();
            return {
                success: true,
                croppedImage: {
                    data: croppedBuffer.toString('base64'),
                    mimeType: contentType,
                },
            };
        }
        catch (error) {
            console.error('Image crop from URL error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : '裁剪失败',
            };
        }
    }
    /**
     * 验证裁剪区域
     */
    validateRegion(region, imageWidth, imageHeight) {
        if (region.x < 0 || region.y < 0) {
            return { valid: false, error: '裁剪区域坐标不能为负数' };
        }
        if (region.width <= 0 || region.height <= 0) {
            return { valid: false, error: '裁剪区域尺寸必须大于0' };
        }
        if (region.x + region.width > imageWidth) {
            return { valid: false, error: '裁剪区域超出图片宽度' };
        }
        if (region.y + region.height > imageHeight) {
            return { valid: false, error: '裁剪区域超出图片高度' };
        }
        return { valid: true };
    }
    /**
     * 获取图片尺寸
     */
    async getImageDimensions(image) {
        try {
            const buffer = Buffer.from(image.data, 'base64');
            const metadata = await (0, sharp_1.default)(buffer).metadata();
            if (metadata.width && metadata.height) {
                return { width: metadata.width, height: metadata.height };
            }
            return null;
        }
        catch {
            return null;
        }
    }
}
exports.ImageCropper = ImageCropper;
exports.imageCropper = new ImageCropper();
//# sourceMappingURL=imageCropper.js.map