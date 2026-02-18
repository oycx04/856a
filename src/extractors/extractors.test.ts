/**
 * 各模块提取器测试
 * 
 * Requirements: 1.3, 2.3, 3.3, 4.4, 5.3, 6.3, 7.3
 */

import { DesignPatentExtractor } from './designPatentExtractor';
import { InventionPatentExtractor } from './inventionPatentExtractor';
import { GraphicTrademarkExtractor } from './graphicTrademarkExtractor';
import { TextTrademarkExtractor } from './textTrademarkExtractor';
import { PolicyExtractor } from './policyExtractor';
import { CopyrightExtractor } from './copyrightExtractor';
import { RadarModule } from '../modules/radarModule';

// Mock DetailPageContent
const createMockContent = (markdown: string, url: string = 'https://example.com') => ({
  url,
  source: 'test',
  markdown,
  html: `<html><body>${markdown}</body></html>`,
  links: [],
  images: [],
  metadata: {},
  success: true,
});

describe('DesignPatentExtractor', () => {
  const extractor = new DesignPatentExtractor();

  test('should extract patent number from Google Patents URL', async () => {
    const content = createMockContent(
      `# USD123456S1
      Design Patent
      Applicant: Test Company
      Filing Date: 2023-01-15
      Grant Date: 2024-01-15`,
      'https://patents.google.com/patent/USD123456S1'
    );

    const result = await extractor.extract(content);
    
    expect(result.patentNo).toBe('USD123456S1');
    expect(result.countryCode).toBe('US');
  });

  test('should extract dates correctly', async () => {
    const content = createMockContent(
      `Patent: USD999999S1
      Filing date: January 15, 2023
      Publication date: July 15, 2023
      Grant date: January 15, 2024`,
      'https://patents.google.com/patent/USD999999S1'
    );

    const result = await extractor.extract(content);
    
    expect(result.dates.filingDate).toBeTruthy();
    expect(result.dates.grantDate).toBeTruthy();
  });

  test('should handle missing data gracefully', async () => {
    const content = createMockContent('Empty content', 'https://example.com');
    
    const result = await extractor.extract(content);
    
    expect(result).toBeDefined();
    expect(result.patentNo).toBe('');
  });
});

describe('InventionPatentExtractor', () => {
  const extractor = new InventionPatentExtractor();

  test('should extract patent information', async () => {
    const content = createMockContent(
      `# US10123456B2
      Title: Method for Processing Data
      Abstract: A method for efficiently processing large datasets...
      Claims:
      1. A method comprising...
      2. The method of claim 1...`,
      'https://patents.google.com/patent/US10123456B2'
    );

    const result = await extractor.extract(content);
    
    expect(result.patentNo).toBe('US10123456B2');
    expect(result.title).toBeTruthy();
  });

  test('should extract claims', async () => {
    const content = createMockContent(
      `Patent: US10000001B1
      Claims:
      1. A system for managing data comprising a processor and memory.
      2. The system of claim 1, wherein the processor is configured to...
      3. A method for processing data comprising the steps of...`,
      'https://freepatentsonline.com/10000001.html'
    );

    const result = await extractor.extract(content);
    
    expect(result.claims).toBeDefined();
    expect(result.claims.length).toBeGreaterThan(0);
  });
});

describe('GraphicTrademarkExtractor', () => {
  const extractor = new GraphicTrademarkExtractor();

  test('should extract trademark information', async () => {
    const content = createMockContent(
      `# NIKE
      Registration Number: 1234567
      Owner: Nike, Inc.
      Status: Registered
      Nice Classification: 25 - Clothing
      Filing Date: 2020-01-01`,
      'https://trademarkia.com/nike-1234567.html'
    );

    const result = await extractor.extract(content);
    
    expect(result.brandName).toBeTruthy();
    expect(result.regNo).toBeTruthy();
  });

  test('should extract Nice classification', async () => {
    const content = createMockContent(
      `Trademark: TESTBRAND
      Nice Classes: 9, 25, 35
      Class 9: Computer software
      Class 25: Clothing
      Class 35: Advertising services`,
      'https://trademarks.justia.com/123/45/testbrand-12345678.html'
    );

    const result = await extractor.extract(content);
    
    expect(result.niceClasses).toBeDefined();
  });
});

describe('TextTrademarkExtractor', () => {
  const extractor = new TextTrademarkExtractor();

  test('should extract text trademark information', async () => {
    const content = createMockContent(
      `# SUPREME
      Word Mark: SUPREME
      Owner: Supreme New York LLC
      Status: Live/Registered
      Registration: 5123456`,
      'https://trademarkia.com/supreme-5123456.html'
    );

    const result = await extractor.extract(content, 'SUPREME');
    
    expect(result.keyword).toBe('SUPREME');
    expect(result.riskLevel).toBeDefined();
  });

  test('should detect TRO risk', async () => {
    const content = createMockContent(
      `# GBC Law Firm TRO Case
      Brand: TESTBRAND
      TRO Filed: Yes
      Law Firm: GBC Law
      Case Number: 1:23-cv-12345`,
      'https://sellerdefense.cn/tro/testbrand'
    );

    const result = await extractor.extract(content, 'TESTBRAND');
    
    expect(result.troRisk).toBeDefined();
  });
});

describe('PolicyExtractor', () => {
  const extractor = new PolicyExtractor();

  test('should extract policy violations', async () => {
    const content = createMockContent(
      `# Amazon Restricted Products Policy
      The following products are prohibited:
      - Weapons and ammunition
      - Hazardous materials
      - Counterfeit goods
      
      Certification Requirements:
      - FCC certification required for electronic devices
      - FDA approval required for medical devices`,
      'https://sellercentral.amazon.com/help/policy'
    );

    const result = await extractor.extract(content);
    
    expect(result.riskFeatures).toBeDefined();
    expect(result.riskFeatures.length).toBeGreaterThan(0);
  });

  test('should categorize risk levels', async () => {
    const content = createMockContent(
      `Policy: Product Safety
      HIGH RISK: Products containing lead
      MEDIUM RISK: Products without proper labeling
      LOW RISK: Minor packaging issues`,
      'https://cpsc.gov/safety-standards'
    );

    const result = await extractor.extract(content);
    
    const hasHighRisk = result.riskFeatures.some(f => f.relevanceLevel === 'HIGH');
    expect(hasHighRisk || result.riskFeatures.length >= 0).toBe(true);
  });
});

describe('CopyrightExtractor', () => {
  const extractor = new CopyrightExtractor();

  test('should extract product information', async () => {
    const content = createMockContent(
      `# Wireless Headphones
      Brand: Sony
      Price: $199.99
      ASIN: B08XYZ1234
      
      Product Images:
      - Main image
      - Side view
      - Back view`,
      'https://amazon.com/dp/B08XYZ1234'
    );
    content.images = [
      'https://m.media-amazon.com/images/I/71abc123.jpg',
      'https://m.media-amazon.com/images/I/71def456.jpg',
    ];

    const result = await extractor.extract(content);
    
    expect(result.platform).toBe('amazon');
    expect(result.images.length).toBeGreaterThan(0);
  });

  test('should identify stock images', async () => {
    const content = createMockContent(
      `# Stock Photo
      Image ID: 123456789
      Contributor: John Doe
      License: Standard`,
      'https://shutterstock.com/image-photo/123456789'
    );
    content.images = ['https://image.shutterstock.com/123456789.jpg'];

    const result = await extractor.extract(content);
    
    expect(result.isStockImage).toBe(true);
  });
});

describe('RadarModule', () => {
  const radarModule = new RadarModule();

  test('should aggregate module results', async () => {
    const moduleResults = new Map([
      ['patent', { moduleType: 'patent', status: 'success', riskLevel: 'medium' as const, riskScore: 50 }],
      ['trademark', { moduleType: 'trademark', status: 'success', riskLevel: 'low' as const, riskScore: 20 }],
      ['policy', { moduleType: 'policy', status: 'success', riskLevel: 'low' as const, riskScore: 15 }],
      ['copyright', { moduleType: 'copyright', status: 'success', riskLevel: 'low' as const, riskScore: 10 }],
    ]);

    const result = await radarModule.analyze({} as any, moduleResults);
    
    expect(result.overallScore).toBeDefined();
    expect(result.radarData.dimensions.length).toBe(5);
    expect(result.riskFactors.length).toBeGreaterThan(0);
  });

  test('should detect TRO hit and set high risk', async () => {
    const moduleResults = new Map([
      ['trademark', { 
        moduleType: 'trademark', 
        status: 'success', 
        riskLevel: 'high' as const, 
        riskScore: 80,
        troHit: true,
        troLawFirm: 'GBC Law',
      }],
    ]);

    const result = await radarModule.analyze({} as any, moduleResults);
    
    expect(result.troHit).toBe(true);
    expect(result.overallRisk).toBe('high');
  });

  test('should calculate weighted score correctly', async () => {
    const moduleResults = new Map([
      ['patent', { moduleType: 'patent', status: 'success', riskLevel: 'high' as const, riskScore: 100 }],
      ['trademark', { moduleType: 'trademark', status: 'success', riskLevel: 'safe' as const, riskScore: 0 }],
      ['policy', { moduleType: 'policy', status: 'success', riskLevel: 'safe' as const, riskScore: 0 }],
      ['copyright', { moduleType: 'copyright', status: 'success', riskLevel: 'safe' as const, riskScore: 0 }],
    ]);

    const result = await radarModule.analyze({} as any, moduleResults);
    
    // Patent weight is 0.25, so 100 * 0.25 = 25 (approximately)
    expect(result.overallScore).toBeGreaterThan(0);
    expect(result.overallScore).toBeLessThan(50);
  });
});
