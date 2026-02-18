"use strict";
/**
 * 调试图片获取问题
 */
Object.defineProperty(exports, "__esModule", { value: true });
const firecrawlAdapter_1 = require("./adapters/firecrawlAdapter");
async function main() {
    console.log('调试图片获取:\n');
    // 测试 searchWithImages
    const query = 'site:amazon.com JBL headphones';
    console.log(`查询: ${query}\n`);
    const result = await firecrawlAdapter_1.firecrawlAdapter.searchWithImages(query, {
        limit: 5,
        extractImages: true,
        maxImageFetch: 3,
    });
    console.log(`成功: ${result.success}`);
    console.log(`结果数: ${result.results.length}\n`);
    for (let i = 0; i < result.results.length; i++) {
        const item = result.results[i];
        console.log(`结果 ${i + 1}:`);
        console.log(`  URL: ${item.url}`);
        console.log(`  Title: ${item.title?.substring(0, 50)}`);
        console.log(`  ImageUrl: ${item.imageUrl || '(空)'}`);
        console.log(`  Thumbnail: ${item.thumbnail || '(空)'}`);
        console.log();
    }
}
main().catch(console.error);
//# sourceMappingURL=test-image-debug.js.map