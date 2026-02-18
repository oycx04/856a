import { ImageData } from '../models/types';
export interface ImageValidationResult {
    isValid: boolean;
    error?: string;
    mimeType?: string;
    sizeBytes?: number;
    sizeMB?: number;
}
/**
 * 验证图片数据
 */
export declare function validateImage(image: ImageData): ImageValidationResult;
/**
 * 验证 Base64 字符串格式
 */
export declare function isValidBase64(str: string): boolean;
/**
 * 计算 Base64 编码数据的实际字节大小
 */
export declare function calculateBase64Size(base64String: string): number;
/**
 * 从文件名获取 MIME 类型
 */
export declare function getMimeTypeFromFileName(fileName: string): string | null;
/**
 * 验证文件扩展名
 */
export declare function isValidExtension(fileName: string): boolean;
/**
 * 从 Data URL 提取图片数据
 */
export declare function parseDataUrl(dataUrl: string): ImageData | null;
/**
 * 将图片数据转换为 Data URL
 */
export declare function toDataUrl(image: ImageData): string;
export declare const imageValidator: {
    validate: typeof validateImage;
    isValidBase64: typeof isValidBase64;
    calculateBase64Size: typeof calculateBase64Size;
    getMimeTypeFromFileName: typeof getMimeTypeFromFileName;
    isValidExtension: typeof isValidExtension;
    parseDataUrl: typeof parseDataUrl;
    toDataUrl: typeof toDataUrl;
    SUPPORTED_MIME_TYPES: string[];
    SUPPORTED_EXTENSIONS: string[];
    MAX_FILE_SIZE_BYTES: number;
};
//# sourceMappingURL=imageValidator.d.ts.map