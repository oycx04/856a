/**
 * RegulationAdapter - 法规认证数据源适配器
 * 
 * 实现 CPSC、FCC、FDA 等法规数据源爬取
 * 
 * Requirements: 5.1
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

export interface RegulationData {
  agency: string;
  productType: string;
  requirements: RegulationRequirement[];
  recalls?: RecallInfo[];
  standards?: StandardInfo[];
  sourceUrl: string;
}

export interface RegulationRequirement {
  name: string;
  description: string;
  mandatory: boolean;
  applicableProducts: string[];
  testingRequired: boolean;
}

export interface RecallInfo {
  recallNumber: string;
  productName: string;
  hazard: string;
  recallDate?: string;
  remedy?: string;
}

export interface StandardInfo {
  standardNumber: string;
  title: string;
  description?: string;
  mandatory: boolean;
}

// ============================================================================
// Constants
// ============================================================================

const AGENCY_PATTERNS: Record<string, { name: string; patterns: RegExp[] }> = {
  CPSC: {
    name: 'Consumer Product Safety Commission',
    patterns: [/cpsc/i, /consumer\s+product\s+safety/i],
  },
  FCC: {
    name: 'Federal Communications Commission',
    patterns: [/fcc/i, /federal\s+communications/i],
  },
  FDA: {
    name: 'Food and Drug Administration',
    patterns: [/fda/i, /food\s+and\s+drug/i],
  },
};

// ============================================================================
// RegulationAdapter Class
// ============================================================================

export class RegulationAdapter {
  /**
   * 从 CPSC 提取法规数据
   */
  async extractCPSC(content: DetailPageContent): Promise<RegulationData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[RegulationAdapter] CPSC 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      // 提取产品类型
      const productType = this.extractProductType(markdown, url);

      // 提取要求
      const requirements = this.extractCPSCRequirements(markdown);

      // 提取召回信息
      const recalls = this.extractRecalls(markdown);

      // 提取标准信息
      const standards = this.extractStandards(markdown, 'CPSC');

      return {
        agency: 'CPSC',
        productType,
        requirements,
        recalls,
        standards,
        sourceUrl: url,
      };
    } catch (error) {
      console.error(`[RegulationAdapter] CPSC 提取失败:`, error);
      return null;
    }
  }

  /**
   * 从 FCC 提取法规数据
   */
  async extractFCC(content: DetailPageContent): Promise<RegulationData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[RegulationAdapter] FCC 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      const productType = this.extractProductType(markdown, url);
      const requirements = this.extractFCCRequirements(markdown);
      const standards = this.extractStandards(markdown, 'FCC');

      return {
        agency: 'FCC',
        productType,
        requirements,
        standards,
        sourceUrl: url,
      };
    } catch (error) {
      console.error(`[RegulationAdapter] FCC 提取失败:`, error);
      return null;
    }
  }

  /**
   * 从 FDA 提取法规数据
   */
  async extractFDA(content: DetailPageContent): Promise<RegulationData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[RegulationAdapter] FDA 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      const productType = this.extractProductType(markdown, url);
      const requirements = this.extractFDARequirements(markdown);
      const standards = this.extractStandards(markdown, 'FDA');

      return {
        agency: 'FDA',
        productType,
        requirements,
        standards,
        sourceUrl: url,
      };
    } catch (error) {
      console.error(`[RegulationAdapter] FDA 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 提取产品类型
   */
  private extractProductType(markdown: string, url: string): string {
    const patterns = [
      /Product[:\s]+([^\n]+)/i,
      /Category[:\s]+([^\n]+)/i,
      /Type[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }

    // 从 URL 提取
    const urlMatch = url.match(/\/([^\/]+)\/?$/);
    if (urlMatch) return decodeURIComponent(urlMatch[1]).replace(/-/g, ' ');

    return 'General';
  }

  /**
   * 提取 CPSC 要求
   */
  private extractCPSCRequirements(markdown: string): RegulationRequirement[] {
    const requirements: RegulationRequirement[] = [];
    const content = markdown.toLowerCase();

    // CPSIA 要求
    if (/cpsia/i.test(content)) {
      requirements.push({
        name: 'CPSIA Compliance',
        description: 'Consumer Product Safety Improvement Act compliance required',
        mandatory: true,
        applicableProducts: ['children\'s products'],
        testingRequired: true,
      });
    }

    // CPC 要求
    if (/cpc|children.*product.*certificate/i.test(content)) {
      requirements.push({
        name: 'CPC Certificate',
        description: 'Children\'s Product Certificate required',
        mandatory: true,
        applicableProducts: ['children\'s products'],
        testingRequired: true,
      });
    }

    // 铅含量要求
    if (/lead/i.test(content)) {
      requirements.push({
        name: 'Lead Content Limits',
        description: 'Lead content must not exceed 100 ppm',
        mandatory: true,
        applicableProducts: ['children\'s products', 'paint', 'coatings'],
        testingRequired: true,
      });
    }

    return requirements;
  }

  /**
   * 提取 FCC 要求
   */
  private extractFCCRequirements(markdown: string): RegulationRequirement[] {
    const requirements: RegulationRequirement[] = [];
    const content = markdown.toLowerCase();

    // FCC Part 15
    if (/part\s*15/i.test(content)) {
      requirements.push({
        name: 'FCC Part 15',
        description: 'Radio frequency device regulations',
        mandatory: true,
        applicableProducts: ['electronic devices', 'wireless devices'],
        testingRequired: true,
      });
    }

    // FCC ID
    if (/fcc\s*id/i.test(content)) {
      requirements.push({
        name: 'FCC ID Certification',
        description: 'FCC ID required for intentional radiators',
        mandatory: true,
        applicableProducts: ['wireless devices', 'bluetooth devices'],
        testingRequired: true,
      });
    }

    // SDoC
    if (/sdoc|supplier.*declaration/i.test(content)) {
      requirements.push({
        name: 'Supplier\'s Declaration of Conformity',
        description: 'SDoC required for unintentional radiators',
        mandatory: true,
        applicableProducts: ['electronic devices'],
        testingRequired: true,
      });
    }

    return requirements;
  }

  /**
   * 提取 FDA 要求
   */
  private extractFDARequirements(markdown: string): RegulationRequirement[] {
    const requirements: RegulationRequirement[] = [];
    const content = markdown.toLowerCase();

    // 510(k)
    if (/510\s*\(?\s*k\s*\)?/i.test(content)) {
      requirements.push({
        name: 'FDA 510(k) Clearance',
        description: 'Premarket notification required for medical devices',
        mandatory: true,
        applicableProducts: ['medical devices'],
        testingRequired: true,
      });
    }

    // Food Contact
    if (/food\s*contact/i.test(content)) {
      requirements.push({
        name: 'Food Contact Compliance',
        description: 'FDA food contact substance regulations',
        mandatory: true,
        applicableProducts: ['food contact materials', 'kitchenware'],
        testingRequired: true,
      });
    }

    // Cosmetics
    if (/cosmetic/i.test(content)) {
      requirements.push({
        name: 'Cosmetic Registration',
        description: 'FDA cosmetic facility registration',
        mandatory: false,
        applicableProducts: ['cosmetics', 'skincare'],
        testingRequired: false,
      });
    }

    return requirements;
  }

  /**
   * 提取召回信息
   */
  private extractRecalls(markdown: string): RecallInfo[] {
    const recalls: RecallInfo[] = [];

    // 匹配召回编号
    const recallPattern = /Recall\s*(?:Number|#)?[:\s]*([^\n]+)/gi;
    const matches = markdown.matchAll(recallPattern);

    for (const match of matches) {
      const recallNumber = match[1].trim();
      
      // 查找相关的危害描述
      const hazardMatch = markdown.match(new RegExp(`${recallNumber}.{0,200}(hazard|danger|risk)[:\s]*([^\n]+)`, 'i'));
      
      recalls.push({
        recallNumber,
        productName: this.extractProductType(markdown, ''),
        hazard: hazardMatch ? hazardMatch[2].trim() : 'Safety hazard',
      });
    }

    return recalls.slice(0, 10);
  }

  /**
   * 提取标准信息
   */
  private extractStandards(markdown: string, agency: string): StandardInfo[] {
    const standards: StandardInfo[] = [];

    // 常见标准模式
    const standardPatterns: Record<string, RegExp[]> = {
      CPSC: [/ASTM\s*F\d+/gi, /16\s*CFR\s*\d+/gi],
      FCC: [/47\s*CFR\s*Part\s*\d+/gi, /FCC\s*Part\s*\d+/gi],
      FDA: [/21\s*CFR\s*\d+/gi, /FDA\s*\d+/gi],
    };

    const patterns = standardPatterns[agency] || [];

    for (const pattern of patterns) {
      const matches = markdown.matchAll(pattern);
      for (const match of matches) {
        const standardNumber = match[0].trim();
        if (!standards.some(s => s.standardNumber === standardNumber)) {
          standards.push({
            standardNumber,
            title: standardNumber,
            mandatory: /required|must|shall/i.test(markdown),
          });
        }
      }
    }

    return standards;
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const regulationAdapter = new RegulationAdapter();
