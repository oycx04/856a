"use strict";
/**
 * 直接测试 Firecrawl API 原始响应
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const config_1 = require("./config");
async function testRawFirecrawl() {
    console.log('测试 Firecrawl 原始 API 响应:\n');
    const client = axios_1.default.create({
        baseURL: config_1.config.firecrawl.baseUrl,
        timeout: 30000,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config_1.config.firecrawl.apiKey}`,
        },
    });
    // 测试 1: 不带 scrapeOptions
    console.log('=== 测试 1: 不带 scrapeOptions ===');
    try {
        const response1 = await client.post('/v1/search', {
            query: 'site:amazon.com JBL headphones',
            limit: 2,
        });
        console.log('响应结构:');
        console.log(`  success: ${response1.data.success}`);
        console.log(`  data 类型: ${typeof response1.data.data}`);
        console.log(`  data 是数组: ${Array.isArray(response1.data.data)}`);
        if (response1.data.data) {
            const data = response1.data.data;
            if (Array.isArray(data)) {
                console.log(`  data 长度: ${data.length}`);
                if (data.length > 0) {
                    console.log('  第一个元素的键:', Object.keys(data[0]));
                    console.log('  第一个元素:', JSON.stringify(data[0], null, 2).substring(0, 500));
                }
            }
            else if (typeof data === 'object') {
                console.log('  data 的键:', Object.keys(data));
                if (data.web) {
                    console.log(`  data.web 长度: ${data.web.length}`);
                }
            }
        }
    }
    catch (error) {
        console.error('测试 1 失败:', error);
    }
    // 测试 2: 带 scrapeOptions
    console.log('\n=== 测试 2: 带 scrapeOptions ===');
    try {
        const response2 = await client.post('/v1/search', {
            query: 'site:amazon.com JBL headphones',
            limit: 2,
            scrapeOptions: {
                formats: ['markdown'],
            },
        });
        console.log('响应结构:');
        console.log(`  success: ${response2.data.success}`);
        console.log(`  data 类型: ${typeof response2.data.data}`);
        console.log(`  data 是数组: ${Array.isArray(response2.data.data)}`);
        if (response2.data.data) {
            const data = response2.data.data;
            if (Array.isArray(data)) {
                console.log(`  data 长度: ${data.length}`);
                if (data.length > 0) {
                    console.log('  第一个元素的键:', Object.keys(data[0]));
                    console.log(`  markdown 长度: ${data[0].markdown?.length || 0}`);
                    // 检查 markdown 中的图片
                    const markdown = data[0].markdown || '';
                    const imageRegex = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
                    const images = [];
                    let match;
                    while ((match = imageRegex.exec(markdown)) !== null) {
                        images.push(match[2]);
                    }
                    console.log(`  markdown 中的图片数量: ${images.length}`);
                    if (images.length > 0) {
                        console.log('  前 3 个图片:');
                        for (const img of images.slice(0, 3)) {
                            console.log(`    - ${img.substring(0, 100)}`);
                        }
                    }
                }
            }
        }
    }
    catch (error) {
        console.error('测试 2 失败:', error);
    }
}
testRawFirecrawl().catch(console.error);
//# sourceMappingURL=test-firecrawl-raw.js.map