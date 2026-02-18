/**
 * PlatformPolicyAdapter - 平台政策数据源适配器
 * 
 * 实现 Amazon Seller Central 和 eBay Security Center 政策爬取
 * 
 * Requirements: 5.1
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

export interface PlatformPolicyData {
  platform: string;
  category: string;
  policies: PolicyItem[];
  restrictions: RestrictionItem[];
  certifications: CertificationItem[];
  sourceUrl: string;
}

export interface PolicyItem {
  title: string;
  description: string;
  type: 'prohibited' | 'restricted' | 'allowed';
  countries?: string[];
}

export interface RestrictionItem {
  feature: string;
  restriction: string;
  countries: string[];
  requirements?: string[];
}

export interface CertificationItem {
  name: string;
  required: boolean;
  countries: string[];
  description?: string;
}

// ============================================================================
// Constants
// ============================================================================

const AMAZON_POLICY_PATTERNS = {
  prohibited: [
    /prohibited/i, /not\s+allowed/i, /banned/i, /forbidden/i,
    /禁止/, /不允许/,
  ],
  restricted: [
    /restricted/i, /requires?\s+approval/i, /gated/i, /limited/i,
    /限制/, /需要审批/,
  ],
  certification: [
    /certification/i, /certificate/i, /compliance/i, /testing/i,
    /认证/, /证书/, /合规/,
  ],
};

const EBAY_POLICY_PATTERNS = {
  prohibited: [
    /prohibited/i, /not\s+permitted/i, /banned/i,
    /禁止/, /不允许/,
  ],
  restricted: [
    /restricted/i, /requires/i, /must\s+have/i,
    /限制/, /必须/,
  ],
};

// ============================================================================
// PlatformPolicyAdapter Class
// ============================================================================

export class PlatformPolicyAdapter {
  /**
   * 从 Amazon Seller Central 提取政策数据
   */
  async extractAmazonPolicy(content: DetailPageContent): Promise<PlatformPolicyData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[PlatformPolicyAdapter] Amazon 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      // 提取类目
      const category = this.extractCategory(markdown, url);

      // 提取政策项
      const policies = this.extractPolicies(markdown, AMAZON_POLICY_PATTERNS);

      // 提取限制项
      const restrictions = this.extractRestrictions(markdown);

      // 提取认证要求
      const certifications = this.extractCertifications(markdown);

      return {
        platform: 'Amazon',
        category,
        policies,
        restrictions,
        certifications,
        sourceUrl: url,
      };
    } catch (error) {
      console.error(`[PlatformPolicyAdapter] Amazon 提取失败:`, error);
      return null;
    }
  }

  /**
   * 从 eBay Security Center 提取政策数据
   */
  async extractEbayPolicy(content: DetailPageContent): Promise<PlatformPolicyData | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[PlatformPolicyAdapter] eBay 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;

      // 提取类目
      const category = this.extractCategory(markdown, url);

      // 提取政策项
      const policies = this.extractPolicies(markdown, EBAY_POLICY_PATTERNS);

      // 提取限制项
      const restrictions = this.extractRestrictions(markdown);

      // 提取认证要求
      const certifications = this.extractCertifications(markdown);

      return {
        platform: 'eBay',
        category,
        policies,
        restrictions,
        certifications,
        sourceUrl: url,
      };
    } catch (error) {
      console.error(`[PlatformPolicyAdapter] eBay 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 提取类目
   */
  private extractCategory(markdown: string, url: string): string {
    // 从 URL 提取
    const urlMatch = url.match(/category[=\/]([^&\/]+)/i);
    if (urlMatch) return decodeURIComponent(urlMatch[1]);

    // 从内容提取
    const patterns = [
      /Category[:\s]+([^\n]+)/i,
      /Product\s+Type[:\s]+([^\n]+)/i,
    ];

    for (const pattern of patterns) {
      const match = markdown.match(pattern);
      if (match && match[1].trim()) return match[1].trim();
    }

    return 'General';
  }

  /**
   * 提取政策项
   */
  private extractPolicies(
    markdown: string,
    patterns: Record<string, RegExp[]>
  ): PolicyItem[] {
    const policies: PolicyItem[] = [];
    const lines = markdown.split('\n');

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine || trimmedLine.length < 10) continue;

      // 检查是否是禁止项
      if (patterns.prohibited.some(p => p.test(trimmedLine))) {
        policies.push({
          title: this.extractPolicyTitle(trimmedLine),
          description: trimmedLine,
          type: 'prohibited',
        });
        continue;
      }

      // 检查是否是限制项
      if (patterns.restricted.some(p => p.test(trimmedLine))) {
        policies.push({
          title: this.extractPolicyTitle(trimmedLine),
          description: trimmedLine,
          type: 'restricted',
        });
      }
    }

    return policies.slice(0, 20); // 限制数量
  }

  /**
   * 提取政策标题
   */
  private extractPolicyTitle(line: string): string {
    // 移除 markdown 格式
    let title = line.replace(/^[#*\-\d.]+\s*/, '').trim();
    // 截取前 50 个字符
    if (title.length > 50) {
      title = title.substring(0, 50) + '...';
    }
    return title;
  }

  /**
   * 提取限制项
   */
  private extractRestrictions(markdown: string): RestrictionItem[] {
    const restrictions: RestrictionItem[] = [];
    const content = markdown.toLowerCase();

    // 常见限制特征
    const features = [
      { name: '锂电池', patterns: [/lithium/i, /battery/i] },
      { name: '蓝牙', patterns: [/bluetooth/i, /wireless/i] },
      { name: '食品', patterns: [/food/i, /edible/i] },
      { name: '儿童产品', patterns: [/children/i, /kids/i, /toy/i] },
    ];

    for (const feature of features) {
      if (feature.patterns.some(p => p.test(content))) {
        // 查找相关限制描述
        const restriction = this.findRestrictionDescription(markdown, feature.patterns);
        if (restriction) {
          restrictions.push({
            feature: feature.name,
            restriction,
            countries: this.extractCountries(markdown),
          });
        }
      }
    }

    return restrictions;
  }

  /**
   * 查找限制描述
   */
  private findRestrictionDescription(markdown: string, patterns: RegExp[]): string | null {
    for (const pattern of patterns) {
      const match = markdown.match(new RegExp(`.{0,100}${pattern.source}.{0,100}`, 'i'));
      if (match) {
        return match[0].trim();
      }
    }
    return null;
  }

  /**
   * 提取认证要求
   */
  private extractCertifications(markdown: string): CertificationItem[] {
    const certifications: CertificationItem[] = [];
    const content = markdown.toLowerCase();

    // 常见认证
    const certList = [
      { name: 'FCC', pattern: /fcc/i, countries: ['US'] },
      { name: 'CE', pattern: /\bce\b/i, countries: ['EU'] },
      { name: 'UL', pattern: /\bul\b/i, countries: ['US'] },
      { name: 'FDA', pattern: /fda/i, countries: ['US'] },
      { name: 'CPSIA', pattern: /cpsia/i, countries: ['US'] },
      { name: 'RoHS', pattern: /rohs/i, countries: ['EU'] },
    ];

    for (const cert of certList) {
      if (cert.pattern.test(content)) {
        certifications.push({
          name: cert.name,
          required: /required|must|需要|必须/i.test(content),
          countries: cert.countries,
        });
      }
    }

    return certifications;
  }

  /**
   * 提取涉及的国家
   */
  private extractCountries(markdown: string): string[] {
    const countries: string[] = [];
    const countryPatterns: Record<string, RegExp> = {
      'US': /united\s+states|usa|\bus\b|美国/i,
      'EU': /european\s+union|\beu\b|欧盟/i,
      'UK': /united\s+kingdom|\buk\b|英国/i,
      'CA': /canada|加拿大/i,
      'AU': /australia|澳大利亚/i,
      'JP': /japan|日本/i,
      'DE': /germany|德国/i,
    };

    for (const [code, pattern] of Object.entries(countryPatterns)) {
      if (pattern.test(markdown)) {
        countries.push(code);
      }
    }

    return countries.length > 0 ? countries : ['US'];
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const platformPolicyAdapter = new PlatformPolicyAdapter();
