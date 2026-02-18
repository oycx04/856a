/**
 * PolicyFormatter - 政策合规输出格式化器
 * 
 * 将提取的政策合规数据转换为 API 输出格式
 * 输出格式符合 API-Data-Models-Backup.md 定义
 * 
 * Requirements: 5.3, 5.4, 5.5
 */

import {
  PolicyResult,
  PolicyRiskFeature,
  PolicyComplianceOverview,
  PolicyViolationDetails,
} from '../extractors/policyExtractor';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * 政策合规模块输出
 */
export interface PolicyModuleOutput {
  id: 'block-policy';
  type: 'policy';
  riskLevel: 'high' | 'medium' | 'low';
  title: '政策合规检测';
  content: {
    module: 'policy_detection';
    status: 'completed' | 'processing' | 'error';
    data: PolicyModuleData;
  };
}

/**
 * 政策合规模块数据
 */
export interface PolicyModuleData {
  user_context: {
    product_image: string;
    risk_badge: string;
    product_title_en: string;
    product_desc_full?: string;
  };
  risk_features: PolicyRiskFeature[];
  compliance_overview: PolicyComplianceOverview;
  violation_details?: PolicyViolationDetails;
}

// ============================================================================
// PolicyFormatter Class
// ============================================================================

export class PolicyFormatter {
  /**
   * 格式化政策合规结果为模块输出
   */
  format(
    results: PolicyResult[],
    userContext?: {
      product_image?: string;
      product_title_en?: string;
      product_desc_full?: string;
    }
  ): PolicyModuleOutput {
    // 合并所有结果
    const mergedResult = this.mergeResults(results);
    
    // 计算整体风险等级
    const riskLevel = this.calculateOverallRiskLevel(mergedResult.risk_features);

    // 生成风险徽章
    const riskBadge = this.generateRiskBadge(riskLevel);

    return {
      id: 'block-policy',
      type: 'policy',
      riskLevel,
      title: '政策合规检测',
      content: {
        module: 'policy_detection',
        status: 'completed',
        data: {
          user_context: {
            product_image: userContext?.product_image || '',
            risk_badge: riskBadge,
            product_title_en: userContext?.product_title_en || '',
            product_desc_full: userContext?.product_desc_full,
          },
          risk_features: mergedResult.risk_features,
          compliance_overview: mergedResult.compliance_overview,
          violation_details: mergedResult.violation_details,
        },
      },
    };
  }

  /**
   * 生成 risk_features 数据
   */
  generateRiskFeatures(results: PolicyResult[]): PolicyRiskFeature[] {
    const allFeatures: PolicyRiskFeature[] = [];
    const seenFeatures = new Set<string>();

    for (const result of results) {
      for (const feature of result.risk_features) {
        if (!seenFeatures.has(feature.feature_name)) {
          seenFeatures.add(feature.feature_name);
          allFeatures.push(feature);
        }
      }
    }

    // 按风险等级排序
    return allFeatures.sort((a, b) => {
      const levelOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };
      return levelOrder[a.relevance_level] - levelOrder[b.relevance_level];
    });
  }

  /**
   * 生成 compliance_overview 矩阵
   */
  generateComplianceOverview(results: PolicyResult[]): PolicyComplianceOverview {
    const platformMap = new Map<string, { restricted: Set<string>; noRegulation: Set<string> }>();

    for (const result of results) {
      for (const row of result.compliance_overview.rows) {
        if (!platformMap.has(row.platform)) {
          platformMap.set(row.platform, {
            restricted: new Set(),
            noRegulation: new Set(),
          });
        }
        const entry = platformMap.get(row.platform)!;
        row.restricted_countries.forEach(c => entry.restricted.add(c));
        row.no_regulation_countries.forEach(c => entry.noRegulation.add(c));
      }
    }

    const rows = Array.from(platformMap.entries()).map(([platform, data]) => ({
      platform,
      restricted_countries: Array.from(data.restricted),
      no_regulation_countries: Array.from(data.noRegulation),
    }));

    return {
      headers: ['平台', '受限国家', '无限制国家'],
      rows,
    };
  }

  /**
   * 生成 violation_details（按国家分组）
   */
  generateViolationDetails(results: PolicyResult[]): PolicyViolationDetails {
    const details: PolicyViolationDetails = {};

    for (const result of results) {
      for (const [countryCode, countryData] of Object.entries(result.violation_details)) {
        if (!details[countryCode]) {
          details[countryCode] = {
            country: countryData.country,
            policies: [],
          };
        }
        
        // 合并政策，避免重复
        for (const policy of countryData.policies) {
          const exists = details[countryCode].policies.some(
            p => p.desc === policy.desc && p.tag === policy.tag
          );
          if (!exists) {
            details[countryCode].policies.push(policy);
          }
        }
      }
    }

    return details;
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * 合并多个结果
   */
  private mergeResults(results: PolicyResult[]): PolicyResult {
    if (results.length === 0) {
      return {
        risk_features: [],
        compliance_overview: { headers: ['平台', '受限国家', '无限制国家'], rows: [] },
        violation_details: {},
      };
    }

    if (results.length === 1) {
      return results[0];
    }

    return {
      risk_features: this.generateRiskFeatures(results),
      compliance_overview: this.generateComplianceOverview(results),
      violation_details: this.generateViolationDetails(results),
    };
  }

  /**
   * 计算整体风险等级
   */
  private calculateOverallRiskLevel(features: PolicyRiskFeature[]): 'high' | 'medium' | 'low' {
    if (features.length === 0) return 'low';

    const highCount = features.filter(f => f.relevance_level === 'HIGH').length;
    const mediumCount = features.filter(f => f.relevance_level === 'MEDIUM').length;

    if (highCount >= 2) return 'high';
    if (highCount >= 1 || mediumCount >= 3) return 'medium';
    return 'low';
  }

  /**
   * 生成风险徽章
   */
  private generateRiskBadge(riskLevel: 'high' | 'medium' | 'low'): string {
    switch (riskLevel) {
      case 'high': return '高风险';
      case 'medium': return '中风险';
      case 'low': return '低风险';
    }
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const policyFormatter = new PolicyFormatter();
