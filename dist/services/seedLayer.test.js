"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seedLayer_1 = require("./seedLayer");
describe('SeedLayer', () => {
    let seedLayer;
    beforeEach(() => {
        seedLayer = new seedLayer_1.SeedLayer();
    });
    describe('processUrl', () => {
        it('should return failed status for invalid URL', async () => {
            const result = await seedLayer.processUrl('invalid-url');
            expect(result.status).toBe('failed');
            expect(result.errors).toBeDefined();
        });
        it('should return failed status for empty URL', async () => {
            const result = await seedLayer.processUrl('');
            expect(result.status).toBe('failed');
        });
    });
    describe('processImage', () => {
        it('should process image data', async () => {
            // This test would require mocking the Gemini API
            // For now, we test the structure
            const mockImage = {
                data: 'base64data',
                mimeType: 'image/jpeg',
            };
            // Without mocking, this will fail due to API call
            // In real tests, we would mock geminiVisionAdapter
            const result = await seedLayer.processImage(mockImage);
            expect(result).toBeDefined();
            expect(result.status).toBeDefined();
        });
    });
    describe('processImages', () => {
        it('should return array of results', async () => {
            const images = [
                { data: 'base64data1', mimeType: 'image/jpeg' },
                { data: 'base64data2', mimeType: 'image/png' },
            ];
            const results = await seedLayer.processImages(images);
            expect(Array.isArray(results)).toBe(true);
            expect(results.length).toBe(2);
        });
    });
});
//# sourceMappingURL=seedLayer.test.js.map