"use strict";
/**
 * 测试图片 URL 是否可以访问
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const testUrls = [
    // 从 searchWithImages 获取的图片
    'https://m.media-amazon.com/images/S/al-na-9d5791cf-3faf/1f63692b-58f9-4c9d-bd88-fa2284ee43c2._CR0,0,3300,2550_AC_SX175_SY100_QL70_.jpg',
    'https://m.media-amazon.com/images/S/al-na-9d5791cf-3faf/9cc920b3-f340-416d-92d7-7819990b9983._SL5000_CR0%2C0%2C5000%2C755_SX1500_.jpg',
    // 从 markdown 中提取的图片
    'https://m.media-amazon.com/images/G/01/gno/sprites/nav-sprite-global-1x-reorg-privacy._CB779528203_.png',
    // 推断的 Amazon 图片 URL 格式
    'https://m.media-amazon.com/images/I/B0CT5N7X7N._AC_SL1500_.jpg',
    // 真实的 Amazon 产品图片格式
    'https://m.media-amazon.com/images/I/71o8Q5XJS5L._AC_SL1500_.jpg',
    // eBay 图片
    'https://i.ebayimg.com/images/g/example/s-l500.jpg',
];
async function testImageUrl(url) {
    try {
        const response = await axios_1.default.head(url, {
            timeout: 10000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });
        return {
            url: url.substring(0, 80) + '...',
            status: `✅ ${response.status}`,
            contentType: response.headers['content-type']
        };
    }
    catch (error) {
        if (error.response) {
            return {
                url: url.substring(0, 80) + '...',
                status: `❌ ${error.response.status}`
            };
        }
        return {
            url: url.substring(0, 80) + '...',
            status: `❌ ${error.message}`
        };
    }
}
async function main() {
    console.log('测试图片 URL 可访问性:\n');
    for (const url of testUrls) {
        const result = await testImageUrl(url);
        console.log(`${result.status} - ${result.url}`);
        if (result.contentType) {
            console.log(`   Content-Type: ${result.contentType}`);
        }
        console.log();
    }
}
main().catch(console.error);
//# sourceMappingURL=test-image-urls.js.map