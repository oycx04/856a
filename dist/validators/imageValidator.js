"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.imageValidator = void 0;
exports.validateImage = validateImage;
exports.isValidBase64 = isValidBase64;
exports.calculateBase64Size = calculateBase64Size;
exports.getMimeTypeFromFileName = getMimeTypeFromFileName;
exports.isValidExtension = isValidExtension;
exports.parseDataUrl = parseDataUrl;
exports.toDataUrl = toDataUrl;
// 支持的图片 MIME 类型
const SUPPORTED_MIME_TYPES = [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
];
// 支持的文件扩展名
const SUPPORTED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
// 最大文件大小 (10MB)
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
// Base64 图片数据 URL 前缀正则
const DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp);base64,/i;
/**
 * 验证图片数据
 */
function validateImage(image) {
    // 检查是否提供了图片数据
    if (!image || typeof image !== 'object') {
        return {
            isValid: false,
            error: 'Image data is required',
        };
    }
    // 检查 data 字段
    if (!image.data || typeof image.data !== 'string') {
        return {
            isValid: false,
            error: 'Image data must be a non-empty string',
        };
    }
    // 检查 mimeType 字段
    if (!image.mimeType || typeof image.mimeType !== 'string') {
        return {
            isValid: false,
            error: 'Image mimeType is required',
        };
    }
    // 验证 MIME 类型
    const normalizedMimeType = image.mimeType.toLowerCase();
    if (!SUPPORTED_MIME_TYPES.includes(normalizedMimeType)) {
        return {
            isValid: false,
            error: `Unsupported image format. Supported formats: ${SUPPORTED_MIME_TYPES.join(', ')}`,
        };
    }
    // 计算 Base64 数据大小
    let base64Data = image.data;
    // 如果是 Data URL 格式，提取纯 Base64 部分
    if (DATA_URL_REGEX.test(base64Data)) {
        base64Data = base64Data.replace(DATA_URL_REGEX, '');
    }
    // 验证 Base64 格式
    if (!isValidBase64(base64Data)) {
        return {
            isValid: false,
            error: 'Invalid Base64 encoding',
        };
    }
    // 计算实际文件大小
    const sizeBytes = calculateBase64Size(base64Data);
    const sizeMB = sizeBytes / (1024 * 1024);
    // 检查文件大小
    if (sizeBytes > MAX_FILE_SIZE_BYTES) {
        return {
            isValid: false,
            error: `Image size (${sizeMB.toFixed(2)}MB) exceeds maximum allowed size (10MB)`,
            sizeBytes,
            sizeMB,
        };
    }
    return {
        isValid: true,
        mimeType: normalizedMimeType,
        sizeBytes,
        sizeMB,
    };
}
/**
 * 验证 Base64 字符串格式
 */
function isValidBase64(str) {
    if (!str || typeof str !== 'string') {
        return false;
    }
    // 移除可能的空白字符
    const cleanStr = str.replace(/\s/g, '');
    // Base64 字符集验证
    const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
    // 长度必须是 4 的倍数
    if (cleanStr.length % 4 !== 0) {
        return false;
    }
    return base64Regex.test(cleanStr);
}
/**
 * 计算 Base64 编码数据的实际字节大小
 */
function calculateBase64Size(base64String) {
    // 移除可能的空白字符
    const cleanStr = base64String.replace(/\s/g, '');
    // 计算填充字符数量
    let padding = 0;
    if (cleanStr.endsWith('==')) {
        padding = 2;
    }
    else if (cleanStr.endsWith('=')) {
        padding = 1;
    }
    // Base64 编码后的长度 * 3/4 - 填充字符数 = 原始字节数
    return (cleanStr.length * 3) / 4 - padding;
}
/**
 * 从文件名获取 MIME 类型
 */
function getMimeTypeFromFileName(fileName) {
    if (!fileName || typeof fileName !== 'string') {
        return null;
    }
    const extension = fileName.toLowerCase().match(/\.[^.]+$/)?.[0];
    if (!extension) {
        return null;
    }
    const mimeTypeMap = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp',
    };
    return mimeTypeMap[extension] || null;
}
/**
 * 验证文件扩展名
 */
function isValidExtension(fileName) {
    if (!fileName || typeof fileName !== 'string') {
        return false;
    }
    const extension = fileName.toLowerCase().match(/\.[^.]+$/)?.[0];
    return extension ? SUPPORTED_EXTENSIONS.includes(extension) : false;
}
/**
 * 从 Data URL 提取图片数据
 */
function parseDataUrl(dataUrl) {
    const match = dataUrl.match(/^data:(image\/[^;]+);base64,(.+)$/i);
    if (!match) {
        return null;
    }
    return {
        mimeType: match[1],
        data: match[2],
    };
}
/**
 * 将图片数据转换为 Data URL
 */
function toDataUrl(image) {
    return `data:${image.mimeType};base64,${image.data}`;
}
exports.imageValidator = {
    validate: validateImage,
    isValidBase64,
    calculateBase64Size,
    getMimeTypeFromFileName,
    isValidExtension,
    parseDataUrl,
    toDataUrl,
    SUPPORTED_MIME_TYPES,
    SUPPORTED_EXTENSIONS,
    MAX_FILE_SIZE_BYTES,
};
//# sourceMappingURL=imageValidator.js.map