import type { TimelineNode, Block, DetectionSettings } from './types';

export const defaultSettings: DetectionSettings = {
  marketplace: 'amazon',
  mode: 'radar',
  enabledModules: {
    patent: true,
    trademark: true,
    policy: true,
    copyright: true,
    tro: true,
  },
};

export const mockTimelineNodes: TimelineNode[] = [
  {
    id: 'node-1',
    title: '初始化分析',
    description: '解析商品链接并提取元数据',
    status: 'completed',
    timestamp: '00:00:02',
    subNodes: [
      {
        id: 'sub-1-1',
        url: 'https://www.amazon.com/dp/B09LDF7HT5',
        favicon: 'https://www.amazon.com/favicon.ico',
        title: '亚马逊商品页面',
        status: 'completed',
      },
    ],
  },
  {
    id: 'node-2',
    title: '抓取商品数据',
    description: '提取图片、标题和描述信息',
    status: 'completed',
    timestamp: '00:00:08',
    subNodes: [
      {
        id: 'sub-2-1',
        url: 'https://m.media-amazon.com/images/product',
        favicon: 'https://www.amazon.com/favicon.ico',
        title: '商品图片 (5张)',
        status: 'completed',
      },
      {
        id: 'sub-2-2',
        url: 'https://www.amazon.com/gp/product/features',
        favicon: 'https://www.amazon.com/favicon.ico',
        title: '商品特征信息',
        status: 'completed',
      },
    ],
  },
  {
    id: 'node-3',
    title: 'TRO 威胁情报',
    description: '扫描TRO数据库检测品牌风险',
    status: 'completed',
    timestamp: '00:00:12',
    subNodes: [
      {
        id: 'sub-3-1',
        url: 'https://tro-database.example.com/search',
        favicon: '/icons/tro-icon.png',
        title: 'TRO 数据库',
        status: 'completed',
      },
    ],
  },
  {
    id: 'node-4',
    title: '外观专利分析',
    description: '将视觉特征与专利数据库进行比对',
    status: 'completed',
    timestamp: '00:00:25',
    subNodes: [
      {
        id: 'sub-4-1',
        url: 'https://patents.google.com/search',
        favicon: 'https://www.google.com/favicon.ico',
        title: 'Google 专利',
        status: 'completed',
      },
      {
        id: 'sub-4-2',
        url: 'https://ppubs.uspto.gov/pubwebapp/',
        favicon: 'https://www.uspto.gov/favicon.ico',
        title: 'USPTO 数据库',
        status: 'completed',
      },
    ],
    aiThinking: {
      model: 'gemini-2.0-flash',
      stage: 'analyzing',
      thought: '正在分析产品外观特征，提取关键设计元素进行专利比对...',
      output: '检测到 3 项相似外观专利，相似度最高达 85%',
    },
  },
  {
    id: 'node-5',
    title: '商标检测',
    description: '分析Logo和文字是否存在商标冲突',
    status: 'completed',
    timestamp: '00:00:35',
    subNodes: [
      {
        id: 'sub-5-1',
        url: 'https://www.trademarkia.com/search',
        favicon: 'https://www.trademarkia.com/favicon.ico',
        title: 'Trademarkia 数据库',
        status: 'completed',
      },
      {
        id: 'sub-5-2',
        url: 'https://euipo.europa.eu/eSearch',
        favicon: 'https://euipo.europa.eu/favicon.ico',
        title: 'EUIPO 注册表',
        status: 'completed',
      },
    ],
    aiThinking: {
      model: 'gemini-2.0-flash',
      stage: 'comparing',
      thought: '正在对比商标图形特征，检索全球商标数据库...',
      output: '发现 JBL 商标存在潜在冲突风险，建议进一步核实',
    },
  },
  {
    id: 'node-6',
    title: '政策合规检查',
    description: '验证是否符合电商平台政策',
    status: 'completed',
    timestamp: '00:00:42',
    subNodes: [
      {
        id: 'sub-6-1',
        url: 'https://sellercentral.amazon.com/policies',
        favicon: 'https://www.amazon.com/favicon.ico',
        title: '亚马逊卖家政策',
        status: 'completed',
      },
    ],
  },
  {
    id: 'node-7',
    title: '版权扫描',
    description: '反向图片搜索检测版权问题',
    status: 'completed',
    timestamp: '00:00:55',
    subNodes: [
      {
        id: 'sub-7-1',
        url: 'https://images.google.com/search',
        favicon: 'https://www.google.com/favicon.ico',
        title: 'Google 图片搜索',
        status: 'completed',
      },
      {
        id: 'sub-7-2',
        url: 'https://www.shutterstock.com/search',
        favicon: 'https://www.shutterstock.com/favicon.ico',
        title: '图库版权检测',
        status: 'completed',
      },
    ],
    aiThinking: {
      model: 'gemini-2.0-flash',
      stage: 'summarizing',
      thought: '正在汇总版权检测结果，生成风险评估报告...',
      output: '识别出该产品为 JBL Tune 670NC，版权归属 Harman International',
    },
  },
  {
    id: 'node-terminal',
    title: '分析完成',
    description: '点击查看综合风险报告',
    status: 'completed',
    timestamp: '00:01:05',
    isTerminal: true,
  },
];

export const mockBlocks: Block[] = [
  {
    id: 'block-radar',
    type: 'radar',
    riskLevel: 'high',
    title: '综合雷达预测',
    content: {
      module: 'radar_aggregation',
      status: 'completed',
      data: {
        overall_score: 75,
        overall_risk: 'high',
        tro_hit: true,
        tro_law_firm: 'GBC Law Firm',
        radar_chart: {
          dimensions: ['专利', '商标', '版权', '政策', 'TRO'],
          values: [80, 65, 45, 70, 90],
          max_value: 100,
        },
        risk_factors: [
          { name: '外观专利风险', score: 80, weight: 0.25, level: 'high', description: '检测到3项相似外观专利' },
          { name: '商标风险', score: 65, weight: 0.25, level: 'medium', description: '发现JBL商标冲突' },
        ],
        summary: {
          total_risks: 12,
          high_risks: 4,
          medium_risks: 5,
          low_risks: 3,
          scan_stats: {
            patent_count: 500,
            trademark_risks: 18,
            copyright_sources: 9,
            policy_issues: 4,
          },
        },
      },
    },
  },
  {
    id: 'block-patent',
    type: 'patent',
    riskLevel: 'high',
    title: '外观专利检测',
    content: {
      module: 'patent_detection',
      status: 'completed',
      data: {
        dashboard: {
          stats: { valid_count: 409, expired_count: 91 },
          filters: {
            loc_categories: [{ code: '14-01', name: '录音和播放设备', count: 500 }],
            jurisdictions: [{ code: 'US', name: '美国', count: 500 }],
          },
        },
        results: [],
      },
    },
  },
  {
    id: 'block-invention-patent',
    type: 'invention_patent',
    riskLevel: 'medium',
    title: '发明专利检测',
    content: {
      module: 'invention_patent_detection',
      status: 'completed',
      data: {
        user_context: {
          product_name: 'JBL Tune 670NC',
          technical_summary: '自适应降噪无线头戴式耳机',
          extraction_tags: ['降噪', '蓝牙', '无线耳机'],
        },
        filters: {
          validity: [
            { label: '有效专利', count: 409, value: 'valid', checked: true },
            { label: '失效专利', count: 91, value: 'expired', checked: false },
          ],
        },
        results: [],
      },
    },
  },
  {
    id: 'block-trademark',
    type: 'trademark',
    riskLevel: 'medium',
    title: '图形商标检测',
    content: {
      module: 'graphic_trademark_detection',
      status: 'completed',
      data: {
        user_context: {
          original_image: '',
          crop_image: '',
          detected_text: 'JBL',
          detected_class: '09',
          search_query_used: 'JBL headphones',
        },
        filters: {
          status: [
            { label: '已注册', count: 13, value: 'registered', checked: true },
            { label: '注册申请中', count: 1, value: 'pending', checked: false },
          ],
          nice_class: [{ label: '[09类] 电子设备', count: 14, value: '09' }],
          jurisdiction: [{ label: '美国', count: 8, value: 'US' }],
        },
        results: [],
      },
    },
  },
  {
    id: 'block-text-trademark',
    type: 'text_trademark',
    riskLevel: 'high',
    title: '文本商标检测',
    content: {
      module: 'text_trademark_detection',
      status: 'completed',
      data: {
        user_context: {
          full_text: 'JBL Tune 670NC - Adaptive Noise Cancelling...',
          total_suggestions: 9,
        },
        sidebar_stats: {
          high_risk: { count: 4, label: '高风险词', keywords: ['famous music', 'one', 'focus', 'groove'] },
          medium_risk: { count: 5, label: '中风险词', keywords: ['google', 'jbl', 'siri', 'voiceaware', 'tune'] },
          ignored: { count: 4, label: '已过滤', keywords: ['hands', 'smartphone', 'optimal', 'taste'] },
        },
        results: [],
      },
    },
  },
  {
    id: 'block-policy',
    type: 'policy',
    riskLevel: 'high',
    title: '政策检测',
    content: {
      module: 'policy_detection',
      status: 'completed',
      data: {
        user_context: {
          product_image: '',
          risk_badge: '高风险',
          product_title_en: 'JBL Tune 670NC - Adaptive Noise Cancelling...',
          product_desc_full: 'Adaptive Noise Cancelling with Smart Ambient...',
        },
        risk_features: [
          { feature_name: '含电池产品', relevance_text: '非常相关', relevance_level: 'HIGH', reason: '产品包含可充电电池', suggestion: '需要安全认证' },
          { feature_name: 'FCC认证要求', relevance_text: '非常相关', relevance_level: 'HIGH', reason: '无线电子产品', suggestion: '确保FCC认证' },
        ],
        compliance_overview: {
          headers: ['平台', '限售', '无监管'],
          rows: [
            { platform: '亚马逊', restricted_countries: ['美国', '德国'], no_regulation_countries: ['加拿大'] },
          ],
        },
        violation_details: {},
      },
    },
  },
  {
    id: 'block-copyright',
    type: 'copyright',
    riskLevel: 'medium',
    title: '版权检测',
    content: {
      module: 'copyright_detection',
      status: 'completed',
      data: {
        analysis_report: {
          ip_name: 'JBL Tune 670NC',
          risk_level: 'MEDIUM',
          summary_text: '该产品为JBL Tune 670NC无线头戴式耳机，版权归属Harman International',
          reference_links: [
            { source: 'Amazon', url: 'https://www.amazon.com/JBL...' },
            { source: 'Walmart', url: 'https://www.walmart.com/ip...' },
          ],
          similar_count: 9,
        },
        tabs: {
          active_tab: 'ai',
          ai_tro_match: {
            tab_label: '睿观AI检测',
            risk_label: '低风险',
            description: 'AI检测到的TRO维权史产品',
            similar_items: [],
          },
          global_scan: {
            tab_label: '全网扫描',
            items: [],
          },
        },
      },
    },
  },
];

export const mockDetectionResult = {
  id: 'result-1',
  url: 'https://www.amazon.com/dp/B09LDF7HT5',
  status: 'completed',
  overallRisk: 'high',
  riskScore: 75,
  blocks: mockBlocks,
  createdAt: new Date().toISOString(),
  completedAt: new Date().toISOString(),
};
