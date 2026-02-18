/**
 * PolicyExtractor - 政策合规数据提取器
 * 
 * 从详情页内容中提取政策合规的结构化数据
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 5.2
 */

import { DetailPageContent } from '../services/searchCrawler';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 风险特征
 */
export interface PolicyRiskFeature {
  feature_name: string;
  relevance_text: string;
  relevance_level: 'HIGH' | 'MEDIUM' | 'LOW';
  reason: string;
  evidence_quote?: string;
  suggestion: string;
}

/**
 * 合规概览
 */
export interface PolicyComplianceOverview {
  headers: string[];
  rows: Array<{
    platform: string;
    restricted_countries: string[];
    no_regulation_countries: string[];
  }>;
}

/**
 * 违规详情
 */
export interface PolicyViolationDetails {
  [countryCode: string]: {
    country: string;
    policies: Array<{
      desc: string;
      tag: string;
    }>;
  };
}

/**
 * 政策提取结果
 */
export interface PolicyResult {
  risk_features: PolicyRiskFeature[];
  compliance_overview: PolicyComplianceOverview;
  violation_details: PolicyViolationDetails;
  raw_data?: Record<string, unknown>;
}

// ============================================================================
// Constants
// ============================================================================

/**
 * 风险特征关键词映射
 */
const RISK_FEATURE_KEYWORDS: Record<string, { keywords: RegExp[]; suggestion: string }> = {
  '锂电池': {
    keywords: [/lithium/i, /battery/i, /锂电池/, /电池/],
    suggestion: '需要提供 UN38.3 测试报告和 MSDS 文件',
  },
  '蓝牙无线': {
    keywords: [/bluetooth/i, /wireless/i, /wifi/i, /蓝牙/, /无线/],
    suggestion: '需要 FCC 认证（美国）或 CE 认证（欧盟）',
  },
  '食品接触': {
    keywords: [/food.*contact/i, /食品.*接触/, /餐具/, /厨具/],
    suggestion: '需要 FDA 认证（美国）或食品级材料证明',
  },
  '儿童产品': {
    keywords: [/children/i, /kids/i, /toy/i, /儿童/, /玩具/],
    suggestion: '需要 CPSIA 认证和 CPC 证书',
  },
  '电子产品': {
    keywords: [/electronic/i, /electrical/i, /电子/, /电器/],
    suggestion: '需要 FCC/CE 认证和安全测试报告',
  },
  '化妆品': {
    keywords: [/cosmetic/i, /beauty/i, /skincare/i, /化妆品/, /护肤/],
    suggestion: '需要 FDA 注册和成分安全评估',
  },
  '医疗器械': {
    keywords: [/medical/i, /health.*device/i, /医疗/, /器械/],
    suggestion: '需要 FDA 510(k) 或 CE 医疗器械认证',
  },
};

/**
 * 平台政策关键词
 */
const PLATFORM_POLICY_KEYWORDS: Record<string, RegExp[]> = {
  'Amazon': [/amazon/i, /亚马逊/],
  'eBay': [/ebay/i, /易贝/],
  'Walmart': [/walmart/i, /沃尔玛/],
  'AliExpress': [/aliexpress/i, /速卖通/],
};

/**
 * 国家代码映射
 */
const COUNTRY_NAMES: Record<string, string> = {
  'US': '美国', 'EU': '欧盟', 'UK': '英国', 'DE': '德国', 'FR': '法国',
  'JP': '日本', 'AU': '澳大利亚', 'CA': '加拿大', 'CN': '中国',
};

// ============================================================================
// PolicyExtractor Class
// ============================================================================

export class PolicyExtractor {
  /**
   * 从详情页内容提取政策合规数据
   */
  async extract(content: DetailPageContent, productInfo?: { category?: string; features?: string[] }): Promise<PolicyResult | null> {
    if (!content.success || !content.markdown) {
      console.warn(`[PolicyExtractor] 内容无效: ${content.url}`);
      return null;
    }

    try {
      const markdown = content.markdown;
      const url = content.url;
      const source = content.source;

      // 提取风险特征
      const riskFeatures = this.extractRiskFeatures(markdown, productInfo);

      // 构建合规概览
      const complianceOverview = this.buildComplianceOverview(markdown, riskFeatures);

      // 构建违规详情
      const violationDetails = this.buildViolationDetails(markdown, riskFeatures);

      return {
        risk_features: riskFeatures,
        compliance_overview: complianceOverview,
        violation_details: violationDetails,
        raw_data: { url, source, extractedAt: new Date().toISOString() },
      };
    } catch (error) {
      console.error(`[PolicyExtractor] 提取失败:`, error);
      return null;
    }
  }

  // ============================================================================
  // Private Extraction Methods
  // ============================================================================

  /**
   * 提取风险特征
   */
  private extractRiskFeatures(
    markdown: string,
    productInfo?: { category?: string; features?: string[] }
  ): PolicyRiskFeature[] {
    const features: PolicyRiskFeature[] = [];
    const content = markdown.toLowerCase();

    for (const [featureName, config] of Object.entries(RISK_FEATURE_KEYWORDS)) {
      // 检查是否匹配关键词
      const matched = config.keywords.some(kw => kw.test(content));
      if (!matched) continue;

      // 提取证据引用
      const evidenceQuote = this.extractEvidenceQuote(markdown, config.keywords);

      // 确定相关度
      const relevanceLevel = this.determineRelevanceLevel(markdown, config.keywords);

      features.push({
        feature_name: featureName,
        relevance_text: this.getRelevanceText(relevanceLevel),
        relevance_level: relevanceLevel,
        reason: this.generateReason(featureName, markdown),
        evidence_quote: evidenceQuote,
        suggestion: config.suggestion,
      });
    }

    return features;
  }

  /**
   * 提取证据引用
   */
  private extractEvidenceQuote(markdown: string, keywords: RegExp[]): string | undefined {
    for (const keyword of keywords) {
      const match = markdown.match(new RegExp(`.{0,50}${keyword.source}.{0,50}`, 'i'));
      if (match) {
        return match[0].trim();
      }
    }
    return undefined;
  }

  /**
   * 确定相关度等级
   */
  private determineRelevanceLevel(markdown: string, keywords: RegExp[]): 'HIGH' | 'MEDIUM' | 'LOW' {
    const content = markdown.toLowerCase();
    let matchCount = 0;

    for (const keyword of keywords) {
      const matches = content.match(new RegExp(keyword.source, 'gi'));
      if (matches) {
        matchCount += matches.length;
      }
    }

    // 检查是否有禁止/限制关键词
    const restrictedKeywords = [/prohibited/i, /restricted/i, /banned/i, /禁止/, /限制/];
    const hasRestriction = restrictedKeywords.some(kw => kw.test(content));

    if (hasRestriction || matchCount >= 5) return 'HIGH';
    if (matchCount >= 2) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * 获取相关度文本
   */
  private getRelevanceText(level: 'HIGH' | 'MEDIUM' | 'LOW'): string {
    switch (level) {
      case 'HIGH': return '高度相关';
      case 'MEDIUM': return '中度相关';
      case 'LOW': return '低度相关';
    }
  }

  /**
   * 生成原因说明
   */
  private generateReason(featureName: string, markdown: string): string {
    const content = markdown.toLowerCase();

    // 检查是否有具体的政策说明
    if (/prohibited/i.test(content) || /禁止/.test(content)) {
      return `产品包含${featureName}特征，部分平台或国家禁止销售`;
    }
    if (/restricted/i.test(content) || /限制/.test(content)) {
      return `产品包含${featureName}特征，需要特定认证或许可`;
    }
    if (/certification/i.test(content) || /认证/.test(content)) {
      return `产品包含${featureName}特征，需要相关认证`;
    }

    return `产品包含${featureName}特征，建议检查相关合规要求`;
  }

  /**
   * 构建合规概览
   */
  private buildComplianceOverview(
    markdown: string,
    riskFeatures: PolicyRiskFeature[]
  ): PolicyComplianceOverview {
    const rows: PolicyComplianceOverview['rows'] = [];

    // 检测涉及的平台
    for (const [platform, keywords] of Object.entries(PLATFORM_POLICY_KEYWORDS)) {
      if (keywords.some(kw => kw.test(markdown))) {
        const { restricted, noRegulation } = this.analyzeCountryRestrictions(markdown, platform);
        rows.push({
          platform,
          restricted_countries: restricted,
          no_regulation_countries: noRegulation,
        });
      }
    }

    // 如果没有检测到平台，添加默认平台
    if (rows.length === 0 && riskFeatures.length > 0) {
      rows.push({
        platform: 'Amazon',
        restricted_countries: ['US', 'EU'],
        no_regulation_countries: [],
      });
    }

    return {
      headers: ['平台', '受限国家', '无限制国家'],
      rows,
    };
  }

  /**
   * 分析国家限制
   */
  private analyzeCountryRestrictions(
    markdown: string,
    platform: string
  ): { restricted: string[]; noRegulation: string[] } {
    const restricted: string[] = [];
    const noRegulation: string[] = [];
    const content = markdown.toLowerCase();

    // 检查各国家的限制情况
    for (const [code, name] of Object.entries(COUNTRY_NAMES)) {
      const countryPattern = new RegExp(`${name}|${code}`, 'i');
      if (countryPattern.test(content)) {
        // 检查是否有限制关键词
        const restrictionPattern = new RegExp(`(${name}|${code}).{0,50}(prohibited|restricted|banned|禁止|限制)`, 'i');
        if (restrictionPattern.test(content)) {
          restricted.push(code);
        } else {
          noRegulation.push(code);
        }
      }
    }

    return { restricted, noRegulation };
  }

  /**
   * 构建违规详情
   */
  private buildViolationDetails(
    markdown: string,
    riskFeatures: PolicyRiskFeature[]
  ): PolicyViolationDetails {
    const details: PolicyViolationDetails = {};

    // 根据风险特征生成违规详情
    for (const feature of riskFeatures) {
      if (feature.relevance_level !== 'HIGH') continue;

      // 默认添加美国和欧盟的违规详情
      for (const countryCode of ['US', 'EU']) {
        if (!details[countryCode]) {
          details[countryCode] = {
            country: COUNTRY_NAMES[countryCode],
            policies: [],
          };
        }

        details[countryCode].policies.push({
          desc: feature.reason,
          tag: this.getFeatureTag(feature.feature_name),
        });
      }
    }

    return details;
  }

  /**
   * 获取特征标签
   */
  private getFeatureTag(featureName: string): string {
    const tagMap: Record<string, string> = {
      '锂电池': '运输限制',
      '蓝牙无线': '认证要求',
      '食品接触': '安全标准',
      '儿童产品': '安全标准',
      '电子产品': '认证要求',
      '化妆品': '安全标准',
      '医疗器械': '认证要求',
    };
    return tagMap[featureName] || '合规要求';
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const policyExtractor = new PolicyExtractor();
