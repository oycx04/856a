"use strict";
/**
 * 数据源配置
 * 为各模块配置精准的爬取目标源
 * 基于 Project Aegis 数据资产清单
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.IMAGE_EXTRACTION_RULES = exports.STOCK_DOMAINS = exports.COUNTRY_FLAGS = exports.LOCARNO_CLASSES = exports.KNOWN_TRO_BRANDS = exports.POLICY_DATA_SOURCES = exports.COPYRIGHT_DATA_SOURCES = exports.TRADEMARK_DATA_SOURCES = exports.PATENT_DATA_SOURCES = exports.INVENTION_PATENT_DATA_SOURCES = exports.DESIGN_PATENT_DATA_SOURCES = exports.TRO_DATA_SOURCES = void 0;
// TRO 威胁情报数据源
exports.TRO_DATA_SOURCES = [
    {
        name: 'SellerDefense 卖家维权网',
        url: 'https://sellerdefense.cn/',
        searchQuery: (brand) => `site:sellerdefense.cn "${brand}" TRO`,
        value: '全球最快 TRO 更新，GBC/Keith 案件首发地',
        priority: 1,
    },
    {
        name: 'Saibei IP 赛贝知识产权',
        url: 'https://www.saibeiip.com/news/case/',
        searchQuery: (brand) => `site:saibeiip.com "${brand}" 侵权`,
        value: '结构化好，有详细的品牌介绍和侵权点分析',
        priority: 2,
    },
    {
        name: 'MaiJiaSupport 麦家支持',
        url: 'https://www.maijiazhichi.com/archives/category/tro',
        searchQuery: (brand) => `site:maijiazhichi.com "${brand}" TRO`,
        value: '独家和解金数据和律所动向',
        priority: 3,
    },
    {
        name: 'Hugo 雨果网',
        url: 'https://www.cifnews.com/c/compliance',
        searchQuery: (brand) => `site:cifnews.com "${brand}" 侵权 合规`,
        value: '跨境电商第一门户，汇集大量卖家爆料',
        priority: 4,
    },
    {
        name: 'KJ123 跨境123',
        url: 'https://www.kj123.com/tro/',
        searchQuery: (brand) => `site:kj123.com "${brand}" TRO`,
        value: '专门的 TRO 案件聚合页',
        priority: 5,
    },
    {
        name: 'SellersLawyer',
        url: 'https://amazonsellerslawyer.com/blog/',
        searchQuery: (brand) => `site:amazonsellerslawyer.com "${brand}" lawsuit`,
        value: '美国本土律所博客，从被告视角分析案件',
        priority: 6,
    },
    {
        name: 'Chicago Trademark Attorney',
        url: 'https://chicagotrademarkattorney.net/',
        searchQuery: (brand) => `site:chicagotrademarkattorney.net "${brand}" GBC`,
        value: '专门盯着 GBC 律所的博客',
        priority: 7,
    },
    {
        name: 'Justia Dockets',
        url: 'https://dockets.justia.com/',
        searchQuery: (brand) => `site:dockets.justia.com "${brand}" trademark infringement`,
        value: '美国法院卷宗聚合',
        priority: 8,
    },
    {
        name: 'PacerMonitor',
        url: 'https://www.pacermonitor.com/articles/',
        searchQuery: (brand) => `site:pacermonitor.com "${brand}" trademark`,
        value: '美国联邦法院数据源',
        priority: 9,
    },
    {
        name: 'JUZITO 聚知兔',
        url: 'https://www.juzito.com/',
        searchQuery: (brand) => `site:juzito.com "${brand}" 预警`,
        value: '国内知名知识产权服务商，有详细案件预警',
        priority: 10,
    },
];
// 外观专利检测数据源 (Design Patent Detection)
// 每个数据源包含直接搜索 URL 配置，用于 Firecrawl 直接爬取
exports.DESIGN_PATENT_DATA_SOURCES = [
    {
        name: 'Lens.org Patents',
        url: 'https://www.lens.org/lens/search/patent/structured',
        searchQuery: (keywords) => `site:lens.org ${keywords} "ornamental design"`,
        // 直接搜索 URL: https://www.lens.org/lens/search/patent/list?q=关键词
        directSearchUrl: {
            baseUrl: 'https://www.lens.org',
            searchPath: '/lens/search/patent/list?q={query}',
        },
        value: '界面最现代化的专利库，外观专利的图片预览非常直观，反爬较温和',
        priority: 1,
    },
    {
        name: 'Google Patents (Design)',
        url: 'https://patents.google.com/?t=design',
        searchQuery: (keywords) => `site:patents.google.com ${keywords} type:design`,
        // 直接搜索 URL: https://patents.google.com/?q=关键词&oq=关键词
        // 用户示例: https://patents.google.com/?assignee=2&oq=2
        directSearchUrl: {
            baseUrl: 'https://patents.google.com',
            searchPath: '/?q={query}&oq={query}',
        },
        value: '可以直接过滤 Type: Design，且支持以缩略图模式浏览，适合批量获取外观图',
        priority: 2,
    },
    {
        name: 'WIPO Global Design Database',
        url: 'https://www3.wipo.int/designdb/en/index.jsp',
        searchQuery: (keywords) => `site:wipo.int designdb ${keywords}`,
        // WIPO Global Design Database 使用 POST 请求，需要特殊处理
        // 搜索页面: https://www3.wipo.int/designdb/en/index.jsp
        // 搜索参数通过表单提交，不支持 URL 参数直接搜索
        directSearchUrl: {
            baseUrl: 'https://www3.wipo.int',
            searchPath: '/designdb/designdb/search?query={query}',
            note: 'WIPO 使用复杂的搜索界面，可能需要特殊处理',
        },
        value: '专门针对"工业设计/外观"的全球库，涵盖海牙协定数据，图片质量极高',
        priority: 3,
    },
    {
        name: 'DesignView (TMview)',
        url: 'https://www.tmdn.org/tmdn/designview-web/welcome',
        searchQuery: (keywords) => `site:tmdn.org designview ${keywords}`,
        // DesignView 搜索 URL: https://www.tmdn.org/tmdn/designview-web/#/dsview/results?text=关键词
        directSearchUrl: {
            baseUrl: 'https://www.tmdn.org',
            searchPath: '/tmdn/designview-web/#/dsview/results?text={query}',
            note: 'SPA 应用，需要等待 JavaScript 渲染',
        },
        value: '欧盟知识产权局牵头的项目，聚合了全欧洲的外观设计，查 Amazon EU 站必用',
        priority: 4,
    },
    {
        name: 'Espacenet (Drawings)',
        url: 'https://worldwide.espacenet.com/',
        searchQuery: (keywords) => `site:espacenet.com ${keywords} drawings`,
        // Espacenet 搜索 URL: https://worldwide.espacenet.com/patent/search?q=关键词
        // 高级搜索: https://worldwide.espacenet.com/patent/search/family/xxx/publication/xxx
        directSearchUrl: {
            baseUrl: 'https://worldwide.espacenet.com',
            searchPath: '/patent/search?q={query}',
        },
        value: '进入详情页后直接爬取 "Drawings" 标签页，这里的线条图最标准',
        priority: 5,
    },
    {
        name: 'J-PlatPat (Design)',
        url: 'https://www.j-platpat.inpit.go.jp/web/all/top/BTmTopEnglishPage',
        searchQuery: (keywords) => `site:j-platpat.inpit.go.jp ${keywords} design`,
        // J-PlatPat 使用复杂的搜索界面，需要通过表单提交
        // 简单搜索页面: https://www.j-platpat.inpit.go.jp/
        // 搜索结果需要 JavaScript 渲染
        directSearchUrl: {
            baseUrl: 'https://www.j-platpat.inpit.go.jp',
            searchPath: '/c0100', // 简单搜索入口
            note: 'J-PlatPat 需要特殊处理，使用表单提交搜索',
        },
        value: '日本外观专利权威源，对于电子产品（Sony, Nintendo 周边）的外观侵权极具参考价值',
        priority: 6,
    },
    {
        name: 'KIPRIS (Design)',
        url: 'http://eng.kipris.or.kr/eng/main.jsp',
        searchQuery: (keywords) => `site:kipris.or.kr ${keywords} design`,
        // KIPRIS 搜索 URL: http://eng.kipris.or.kr/enghome/main.jsp
        // 搜索需要通过表单提交
        directSearchUrl: {
            baseUrl: 'http://eng.kipris.or.kr',
            searchPath: '/kipo/kiponet/search.do?query={query}',
            note: 'KIPRIS 可能需要特殊处理',
        },
        value: '韩国专利局。三星、LG 等电子产品的外观专利都在这，是电子类目重灾区',
        priority: 7,
    },
    {
        name: 'PatentGuru (Design)',
        url: 'https://www.patentguru.com/design-patents',
        searchQuery: (keywords) => `site:patentguru.com ${keywords} design`,
        // PatentGuru 搜索 URL: https://www.patentguru.com/search?q=关键词
        directSearchUrl: {
            baseUrl: 'https://www.patentguru.com',
            searchPath: '/search?q={query}&type=design',
        },
        value: '中文界面的二道贩子网站，结构化极好，方便提取 LOC 分类和图片',
        priority: 8,
    },
    {
        name: 'USPTO Vision',
        url: 'https://pdfpiw.uspto.gov/',
        searchQuery: (keywords) => `site:pdfpiw.uspto.gov ${keywords}`,
        // USPTO Patent Public Search: https://ppubs.uspto.gov/pubwebapp/
        // 搜索需要通过界面操作，不支持 URL 参数直接搜索
        directSearchUrl: {
            baseUrl: 'https://ppubs.uspto.gov',
            searchPath: '/pubwebapp/static/pages/ppubsbasic.html',
            note: 'USPTO 需要通过界面操作搜索',
        },
        value: '美国专利局的官方图库，通过 Google 搜索特定专利号直达 PDF 页可获取最原始线条图',
        priority: 9,
    },
];
// 发明专利检测数据源 (Utility/Invention Patent Detection)
// 每个数据源包含直接搜索 URL 配置，用于 Firecrawl 直接爬取
exports.INVENTION_PATENT_DATA_SOURCES = [
    {
        name: 'Google Patents (Text)',
        url: 'https://patents.google.com/',
        searchQuery: (keywords) => `site:patents.google.com ${keywords} utility patent`,
        // 直接搜索 URL: https://patents.google.com/?q=关键词&oq=关键词
        directSearchUrl: {
            baseUrl: 'https://patents.google.com',
            searchPath: '/?q={query}&oq={query}',
        },
        value: '文本 OCR 质量最好，且能自动翻译多国语言专利，最适合丢给 Gemini 分析技术原理',
        priority: 1,
    },
    {
        name: 'FreePatentsOnline',
        url: 'https://www.freepatentsonline.com/result.html',
        searchQuery: (keywords) => `site:freepatentsonline.com ${keywords}`,
        // 直接搜索 URL: https://www.freepatentsonline.com/result.html?query_txt=关键词
        // 完整格式: https://www.freepatentsonline.com/result.html?p=1&srch=top&query_txt=关键词
        directSearchUrl: {
            baseUrl: 'https://www.freepatentsonline.com',
            searchPath: '/result.html?query_txt={query}',
        },
        value: '页面纯 HTML，几乎无 JS 渲染，Firecrawl 抓取速度最快，文本极其干净',
        priority: 2,
    },
    {
        name: 'Justia Patents (Utility)',
        url: 'https://patents.justia.com/patents-by-us-classification',
        searchQuery: (keywords) => `site:patents.justia.com ${keywords}`,
        // 直接搜索 URL: https://patents.justia.com/search?q=关键词
        directSearchUrl: {
            baseUrl: 'https://patents.justia.com',
            searchPath: '/search?q={query}',
        },
        value: '按 USPC/CPC 技术分类整理得很好，适合按"功能类目"批量扫雷',
        priority: 3,
    },
    {
        name: 'The Lens (Scholar)',
        url: 'https://www.lens.org/',
        searchQuery: (keywords) => `site:lens.org ${keywords} patent`,
        // 直接搜索 URL: https://www.lens.org/lens/search/patent/list?q=关键词
        directSearchUrl: {
            baseUrl: 'https://www.lens.org',
            searchPath: '/lens/search/patent/list?q={query}',
        },
        value: '能同时关联到"非专利文献"（论文），防止"现有技术"被误判为侵权',
        priority: 4,
    },
    {
        name: 'WIPO PATENTSCOPE',
        url: 'https://patentscope.wipo.int/',
        searchQuery: (keywords) => `site:patentscope.wipo.int ${keywords}`,
        // 直接搜索 URL: https://patentscope.wipo.int/search/en/search.jsf?query=关键词
        // 也支持: https://patentscope.wipo.int/search/en/result.jsf?query=关键词
        directSearchUrl: {
            baseUrl: 'https://patentscope.wipo.int',
            searchPath: '/search/en/search.jsf?query={query}',
        },
        value: '提供官方的 CLIR（跨语言信息检索），适合查 PCT 国际专利的权利要求书',
        priority: 5,
    },
    {
        name: 'IP.com Prior Art',
        url: 'https://priorart.ip.com/',
        searchQuery: (keywords) => `site:priorart.ip.com ${keywords}`,
        // IP.com 搜索 URL: https://priorart.ip.com/search?q=关键词
        directSearchUrl: {
            baseUrl: 'https://priorart.ip.com',
            searchPath: '/search?q={query}',
        },
        value: '专门收录"防御性公开"的技术文档，用于验证产品是否使用了公有技术',
        priority: 6,
    },
    {
        name: 'ResearchGate',
        url: 'https://www.researchgate.net/',
        searchQuery: (keywords) => `site:researchgate.net ${keywords} patent`,
        // ResearchGate 搜索 URL: https://www.researchgate.net/search?q=关键词
        directSearchUrl: {
            baseUrl: 'https://www.researchgate.net',
            searchPath: '/search?q={query}',
        },
        value: '查找学术论文。很多发明专利是基于论文的，如果论文早于专利申请，可作为无效证据',
        priority: 7,
    },
    {
        name: 'IEEE Xplore',
        url: 'https://ieeexplore.ieee.org/',
        searchQuery: (keywords) => `site:ieeexplore.ieee.org ${keywords}`,
        // IEEE Xplore 搜索 URL: https://ieeexplore.ieee.org/search/searchresult.jsp?queryText=关键词
        directSearchUrl: {
            baseUrl: 'https://ieeexplore.ieee.org',
            searchPath: '/search/searchresult.jsp?queryText={query}',
        },
        value: '电子/通信类发明专利（蓝牙、WiFi协议）的源头，抓取摘要用于比对技术原理',
        priority: 8,
    },
    {
        name: 'PatentBuddy',
        url: 'http://www.patentbuddy.com/',
        searchQuery: (keywords) => `site:patentbuddy.com ${keywords}`,
        // PatentBuddy 搜索 URL: http://www.patentbuddy.com/Patent/Search?q=关键词
        directSearchUrl: {
            baseUrl: 'http://www.patentbuddy.com',
            searchPath: '/Patent/Search?q={query}',
        },
        value: '提供发明人（Inventor）画像，方便追踪某个人名下的所有技术专利',
        priority: 9,
    },
    {
        name: 'Casetext Patent',
        url: 'https://casetext.com/category/patent',
        searchQuery: (keywords) => `site:casetext.com ${keywords} patent`,
        // Casetext 搜索 URL: https://casetext.com/search?q=关键词&type=patent
        directSearchUrl: {
            baseUrl: 'https://casetext.com',
            searchPath: '/search?q={query}&type=patent',
        },
        value: '爬取法庭对发明专利的判决书，了解"权利要求"在实战中是如何被解释的',
        priority: 10,
    },
];
// 兼容旧代码的别名
exports.PATENT_DATA_SOURCES = exports.DESIGN_PATENT_DATA_SOURCES;
// 商标检测数据源
// 每个数据源包含直接搜索 URL 配置，用于 Firecrawl 直接爬取
exports.TRADEMARK_DATA_SOURCES = {
    // 图形商标搜索源 (Graphic/Logo Trademark)
    image: [
        {
            name: 'Trademarkia Logo Search',
            url: 'https://www.trademarkia.com/logo-search',
            searchQuery: (desc) => `site:trademarkia.com logo ${desc}`,
            // 直接搜索 URL: https://www.trademarkia.com/search?q=关键词
            directSearchUrl: {
                baseUrl: 'https://www.trademarkia.com',
                searchPath: '/search?q={query}',
            },
            value: '唯一好用的免费图形商标搜索引擎，允许通过描述（如 "cat with hat"）搜 Logo',
            priority: 1,
        },
        {
            name: 'WIPO Global Brand DB (Image)',
            url: 'https://www3.wipo.int/branddb/en/',
            searchQuery: (desc) => `site:wipo.int branddb image ${desc}`,
            // WIPO Global Brand Database 搜索 URL
            directSearchUrl: {
                baseUrl: 'https://www3.wipo.int',
                searchPath: '/branddb/en/index.jsp',
                note: 'WIPO 使用复杂的搜索界面，需要表单提交',
            },
            value: '支持上传图片进行 AI 检索，可以抓取其分类索引页',
            priority: 2,
        },
        {
            name: 'Justia Trademarks (Design Codes)',
            url: 'https://trademarks.justia.com/design-search.php',
            searchQuery: (desc) => `site:trademarks.justia.com design ${desc}`,
            // Justia Trademarks 搜索 URL: https://trademarks.justia.com/search?q=关键词
            directSearchUrl: {
                baseUrl: 'https://trademarks.justia.com',
                searchPath: '/search?q={query}',
            },
            value: '完全基于"设计代码"分类，适合爬虫遍历某一类图形',
            priority: 3,
        },
        {
            name: 'EUIPO eSearch Plus (Image)',
            url: 'https://euipo.europa.eu/eSearch/',
            searchQuery: (desc) => `site:euipo.europa.eu eSearch ${desc}`,
            // EUIPO eSearch Plus 搜索 URL (使用 hash 路由)
            directSearchUrl: {
                baseUrl: 'https://euipo.europa.eu',
                searchPath: '/eSearch/#basic/1+1+1+1/100+100+100+100/{query}',
                note: 'EUIPO 使用 hash 路由，需要等待 JavaScript 渲染',
            },
            value: '欧盟图形商标最全，且有清晰的维也纳分类标注',
            priority: 4,
        },
        {
            name: 'Trademark Elite (Device Mark)',
            url: 'https://www.trademarkelite.com/browse-trademarks-by-design-code',
            searchQuery: (desc) => `site:trademarkelite.com design ${desc}`,
            // Trademark Elite 搜索 URL
            directSearchUrl: {
                baseUrl: 'https://www.trademarkelite.com',
                searchPath: '/search?q={query}',
            },
            value: '提供了按设计代码浏览的静态页面，非常适合 Firecrawl 批量爬取',
            priority: 5,
        },
        {
            name: 'LogoLounge',
            url: 'https://www.logolounge.com/',
            searchQuery: (desc) => `site:logolounge.com ${desc}`,
            directSearchUrl: {
                baseUrl: 'https://www.logolounge.com',
                searchPath: '/search?q={query}',
            },
            value: '虽然不是官方库，但收录了大量商业 Logo 设计，用于检测"版权/设计侵权"极佳',
            priority: 6,
        },
        {
            name: 'Pinterest (Logo Tags)',
            url: 'https://www.pinterest.com/',
            searchQuery: (desc) => `site:pinterest.com logo ${desc}`,
            directSearchUrl: {
                baseUrl: 'https://www.pinterest.com',
                searchPath: '/search/pins/?q={query}%20logo',
            },
            value: '反向搜图神器。如果用户上传的 Logo 在这里能搜到，说明可能是知名设计，存在版权风险',
            priority: 7,
        },
        {
            name: 'Yandex Images',
            url: 'https://yandex.com/images/',
            searchQuery: (desc) => `site:yandex.com images ${desc} logo`,
            directSearchUrl: {
                baseUrl: 'https://yandex.com',
                searchPath: '/images/search?text={query}%20logo',
            },
            value: '俄罗斯搜索引擎，其"以图搜图"能力在识别 Logo 变体方面比 Google 更强，适合做反向验证',
            priority: 8,
        },
    ],
    // 文字商标搜索源 (Text Trademark)
    text: [
        {
            name: 'Trademarkia (Text)',
            url: 'https://www.trademarkia.com/',
            searchQuery: (brand) => `site:trademarkia.com "${brand}" registered`,
            // 直接搜索 URL: https://www.trademarkia.com/search?q=关键词
            directSearchUrl: {
                baseUrl: 'https://www.trademarkia.com',
                searchPath: '/search?q={query}',
            },
            value: '数据量最大，能显示详细的"注册过程"和"放弃原因"',
            priority: 1,
        },
        {
            name: 'Justia Trademarks (Text)',
            url: 'https://trademarks.justia.com/',
            searchQuery: (brand) => `site:trademarks.justia.com "${brand}"`,
            // 直接搜索 URL: https://trademarks.justia.com/search?q=关键词
            directSearchUrl: {
                baseUrl: 'https://trademarks.justia.com',
                searchPath: '/search?q={query}',
            },
            value: '更新极快，能按 Class 9 (电子), Class 25 (服装) 等类目精准过滤同名商标',
            priority: 2,
        },
        {
            name: 'Gerben Law',
            url: 'https://www.gerbenlaw.com/trademarks/',
            searchQuery: (brand) => `site:gerbenlaw.com "${brand}" trademark`,
            directSearchUrl: {
                baseUrl: 'https://www.gerbenlaw.com',
                searchPath: '/trademarks/search?q={query}',
            },
            value: '律所整理的知名品牌库，数据准确，误报率低',
            priority: 3,
        },
        {
            name: 'Alter.com',
            url: 'https://alter.com/trademarks',
            searchQuery: (brand) => `site:alter.com "${brand}" trademark`,
            directSearchUrl: {
                baseUrl: 'https://alter.com',
                searchPath: '/trademarks?q={query}',
            },
            value: '界面极其简洁（React构建），API 响应快，适合查域名和商标的占用情况',
            priority: 4,
        },
        {
            name: 'OpenCorporates',
            url: 'https://opencorporates.com/',
            searchQuery: (brand) => `site:opencorporates.com "${brand}"`,
            directSearchUrl: {
                baseUrl: 'https://opencorporates.com',
                searchPath: '/companies?q={query}',
            },
            value: '全球最大的开放公司数据库，用于验证商标持有者的真实身份',
            priority: 5,
        },
        {
            name: 'Urban Dictionary',
            url: 'https://www.urbandictionary.com/',
            searchQuery: (brand) => `site:urbandictionary.com "${brand}"`,
            directSearchUrl: {
                baseUrl: 'https://www.urbandictionary.com',
                searchPath: '/define.php?term={query}',
            },
            value: '反向清洗。很多"侵权词"其实是俚语。如果一个词在这里很火，可能它只是通用描述，不是商标',
            priority: 6,
        },
        {
            name: 'Acronym Finder',
            url: 'https://www.acronymfinder.com/',
            searchQuery: (brand) => `site:acronymfinder.com "${brand}"`,
            directSearchUrl: {
                baseUrl: 'https://www.acronymfinder.com',
                searchPath: '/{query}.html',
            },
            value: '查缩写。防止把通用的技术缩写（如 "ANC" - Active Noise Cancellation）误判为商标',
            priority: 7,
        },
        {
            name: 'Amazon Brand Registry',
            url: 'https://brandservices.amazon.com/',
            searchQuery: (brand) => `site:brandservices.amazon.com "${brand}"`,
            directSearchUrl: {
                baseUrl: 'https://brandservices.amazon.com',
                searchPath: '/search?q={query}',
                note: 'Amazon Brand Registry 需要登录',
            },
            value: '爬取亚马逊官方列出的"品牌保护案例"，这是最直接的电商黑名单',
            priority: 8,
        },
        {
            name: 'WIPO Global Brand Database',
            url: 'https://www3.wipo.int/branddb/en/',
            searchQuery: (brand) => `site:wipo.int branddb "${brand}"`,
            directSearchUrl: {
                baseUrl: 'https://www3.wipo.int',
                searchPath: '/branddb/en/index.jsp',
                note: 'WIPO 使用复杂的搜索界面',
            },
            value: '一站查全球马德里商标',
            priority: 9,
        },
        {
            name: 'EUIPO eSearch Plus',
            url: 'https://euipo.europa.eu/eSearch/',
            searchQuery: (brand) => `site:euipo.europa.eu "${brand}"`,
            directSearchUrl: {
                baseUrl: 'https://euipo.europa.eu',
                searchPath: '/eSearch/#basic/1+1+1+1/100+100+100+100/{query}',
            },
            value: '欧盟商标专用',
            priority: 10,
        },
        {
            name: 'USPTO TESS',
            url: 'https://tmsearch.uspto.gov/',
            searchQuery: (brand) => `site:uspto.gov "${brand}" trademark`,
            // USPTO TESS 搜索需要通过表单提交
            directSearchUrl: {
                baseUrl: 'https://tmsearch.uspto.gov',
                searchPath: '/bin/gate.exe?f=searchss&state=4801:1.1.1&p_s_PARA1={query}',
                note: 'USPTO TESS 使用复杂的表单提交',
            },
            value: '美国官方商标数据库',
            priority: 11,
        },
    ],
    // TRO 律所搜索源
    tro: [
        {
            name: 'SellerDefense TRO',
            searchQuery: (brand) => `site:sellerdefense.cn "${brand}" TRO 冻结`,
        },
        {
            name: 'Justia Dockets TRO',
            searchQuery: (brand) => `site:dockets.justia.com "${brand}" "temporary restraining order"`,
        },
        {
            name: 'GBC Watch',
            searchQuery: (brand) => `site:chicagotrademarkattorney.net "${brand}" GBC`,
        },
        {
            name: 'Hugo Compliance',
            searchQuery: (brand) => `site:cifnews.com "${brand}" TRO 侵权`,
        },
    ],
};
// 版权/盗图检测数据源
exports.COPYRIGHT_DATA_SOURCES = {
    // 电商平台（以图搜图）
    ecommerce: [
        {
            name: 'Amazon US',
            url: 'https://www.amazon.com/',
            searchQuery: (desc) => `site:amazon.com ${desc}`,
            value: '全球最大商品库，90% 盗图源头或受害者',
            priority: 1,
        },
        {
            name: 'Amazon UK',
            url: 'https://www.amazon.co.uk/',
            searchQuery: (desc) => `site:amazon.co.uk ${desc}`,
            value: '英国站查重',
            priority: 2,
        },
        {
            name: 'Amazon DE',
            url: 'https://www.amazon.de/',
            searchQuery: (desc) => `site:amazon.de ${desc}`,
            value: '德国站查重',
            priority: 3,
        },
        {
            name: 'Amazon JP',
            url: 'https://www.amazon.co.jp/',
            searchQuery: (desc) => `site:amazon.co.jp ${desc}`,
            value: '日本站查重',
            priority: 4,
        },
        {
            name: 'eBay',
            url: 'https://www.ebay.com/',
            searchQuery: (desc) => `site:ebay.com ${desc}`,
            value: '二手和翻新商品多，侵权产品流通地',
            priority: 5,
        },
        {
            name: 'Walmart',
            url: 'https://www.walmart.com/',
            searchQuery: (desc) => `site:walmart.com ${desc}`,
            value: '美国第二大电商，Listing 审核较松',
            priority: 6,
        },
        {
            name: 'AliExpress',
            url: 'https://www.aliexpress.com/',
            searchQuery: (desc) => `site:aliexpress.com ${desc}`,
            value: '供应链源头，验证是否为公模图',
            priority: 7,
        },
        {
            name: 'Temu',
            url: 'https://www.temu.com/',
            searchQuery: (desc) => `site:temu.com ${desc}`,
            value: '低价竞品聚集地，图片重复率高',
            priority: 8,
        },
        {
            name: 'Etsy',
            url: 'https://www.etsy.com/',
            searchQuery: (desc) => `site:etsy.com ${desc}`,
            value: '手工艺品/设计类，独立设计师版权高危',
            priority: 9,
        },
        {
            name: 'Alibaba',
            url: 'https://www.alibaba.com/',
            searchQuery: (desc) => `site:alibaba.com ${desc}`,
            value: 'B2B 源头，验证是否为通用模具',
            priority: 10,
        },
        {
            name: 'Wayfair',
            url: 'https://www.wayfair.com/',
            searchQuery: (desc) => `site:wayfair.com ${desc}`,
            value: '家居类目专用，查家具外观侵权',
            priority: 11,
        },
        {
            name: 'Shein',
            url: 'https://www.shein.com/',
            searchQuery: (desc) => `site:shein.com ${desc}`,
            value: '服装/时尚类目专用',
            priority: 12,
        },
    ],
    // 图库网站
    stock: [
        {
            name: 'Shutterstock',
            domain: 'shutterstock.com',
            searchQuery: (desc) => `site:shutterstock.com ${desc}`,
        },
        {
            name: 'Getty Images',
            domain: 'gettyimages.com',
            searchQuery: (desc) => `site:gettyimages.com ${desc}`,
        },
        {
            name: 'iStock',
            domain: 'istockphoto.com',
            searchQuery: (desc) => `site:istockphoto.com ${desc}`,
        },
        {
            name: 'Adobe Stock',
            domain: 'stock.adobe.com',
            searchQuery: (desc) => `site:stock.adobe.com ${desc}`,
        },
        {
            name: 'Dreamstime',
            domain: 'dreamstime.com',
            searchQuery: (desc) => `site:dreamstime.com ${desc}`,
        },
    ],
};
// 政策合规检测数据源
exports.POLICY_DATA_SOURCES = {
    // 平台政策源
    platform: [
        {
            name: 'Amazon Seller Central Help',
            url: 'https://sellercentral.amazon.com/help/hub/reference/external/200164330',
            searchQuery: (category) => `site:sellercentral.amazon.com ${category} prohibited restricted`,
            value: '官方受限商品政策全集，绝对权威',
            platform: 'amazon',
            priority: 1,
        },
        {
            name: 'eBay Security Center',
            url: 'https://www.ebay.com/help/policies/prohibited-restricted-items/prohibited-restricted-items?id=4207',
            searchQuery: (category) => `site:ebay.com policy ${category} prohibited`,
            value: 'eBay 禁售清单，比 Amazon 更细致',
            platform: 'ebay',
            priority: 2,
        },
        {
            name: 'TikTok Shop Academy',
            url: 'https://seller-us.tiktok.com/university/home',
            searchQuery: (category) => `site:tiktok.com seller ${category} policy`,
            value: '新兴平台规则中心，查直播禁售词',
            platform: 'tiktok',
            priority: 3,
        },
        {
            name: 'Walmart Marketplace',
            url: 'https://www.walmart.com/',
            searchQuery: (category) => `site:walmart.com marketplace policy ${category}`,
            value: 'Walmart 卖家政策',
            platform: 'walmart',
            priority: 4,
        },
        {
            name: 'Etsy Seller Handbook',
            url: 'https://www.etsy.com/seller-handbook',
            searchQuery: (category) => `site:etsy.com seller policy ${category}`,
            value: 'Etsy 卖家手册',
            platform: 'etsy',
            priority: 5,
        },
    ],
    // 法规认证源
    regulation: [
        {
            name: 'CPSC 美国消费品安全委员会',
            url: 'https://www.cpsc.gov/',
            searchQuery: (product) => `site:cpsc.gov ${product} safety standard recall`,
            value: '美国官方监管机构，查儿童产品、电池法规',
            priority: 1,
        },
        {
            name: 'FCC 联邦通信委员会',
            url: 'https://www.fcc.gov/',
            searchQuery: (product) => `site:fcc.gov ${product} certification`,
            value: '无线/蓝牙产品认证数据库',
            priority: 2,
        },
        {
            name: 'FDA 食品药品监督管理局',
            url: 'https://www.fda.gov/',
            searchQuery: (product) => `site:fda.gov ${product} regulation`,
            value: '查美容仪、按摩器是否属于医疗器械',
            priority: 3,
        },
        {
            name: 'UL Standards',
            url: 'https://www.ul.com/',
            searchQuery: (product) => `site:ul.com ${product} standard certification`,
            value: '电子产品安全标准源头',
            priority: 4,
        },
        {
            name: 'European Commission Blue Guide',
            url: 'https://single-market-economy.ec.europa.eu/',
            searchQuery: (product) => `site:ec.europa.eu ${product} CE marking directive`,
            value: '欧盟 CE 认证、RoHS 指令官方解释',
            priority: 5,
        },
        {
            name: 'IATA Lithium Batteries',
            url: 'https://www.iata.org/',
            searchQuery: (product) => `site:iata.org ${product} lithium battery UN38.3`,
            value: '航空运输协会，查电池空运规则',
            priority: 6,
        },
        {
            name: 'Prop 65 California',
            url: 'https://www.p65warnings.ca.gov/',
            searchQuery: (product) => `site:p65warnings.ca.gov ${product}`,
            value: '加州 65 号法案，查化学品致癌警告',
            priority: 7,
        },
    ],
    // 召回信息源
    recall: [
        {
            name: 'CPSC Recalls',
            searchQuery: (product) => `site:cpsc.gov recall ${product}`,
        },
        {
            name: 'FDA Recalls',
            searchQuery: (product) => `site:fda.gov recall ${product}`,
        },
        {
            name: 'Amazon Prohibited',
            searchQuery: (product) => `site:sellercentral.amazon.com prohibited ${product}`,
        },
    ],
};
// 知名品牌 TRO 律所数据库
exports.KNOWN_TRO_BRANDS = {
    'nike': { lawFirm: 'Greer Burns & Crain (GBC)', riskLevel: 'extreme' },
    'adidas': { lawFirm: 'Vorys', riskLevel: 'extreme' },
    'apple': { lawFirm: 'Morrison & Foerster', riskLevel: 'extreme' },
    'louis vuitton': { lawFirm: 'Fross Zelnick', riskLevel: 'extreme' },
    'gucci': { lawFirm: 'Fross Zelnick', riskLevel: 'extreme' },
    'chanel': { lawFirm: 'Arnold & Porter', riskLevel: 'extreme' },
    'rolex': { lawFirm: 'Rolex Watch USA', riskLevel: 'extreme' },
    'disney': { lawFirm: 'Kilpatrick Townsend', riskLevel: 'extreme' },
    'puma': { lawFirm: 'Vorys', riskLevel: 'high' },
    'under armour': { lawFirm: 'Vorys', riskLevel: 'high' },
    'new balance': { lawFirm: 'Fish & Richardson', riskLevel: 'high' },
    'converse': { lawFirm: 'Greer Burns & Crain (GBC)', riskLevel: 'high' },
    'vans': { lawFirm: 'Greenberg Traurig', riskLevel: 'high' },
    'supreme': { lawFirm: 'Pryor Cashman', riskLevel: 'high' },
    'off-white': { lawFirm: 'Pryor Cashman', riskLevel: 'high' },
    'yeezy': { lawFirm: 'Vorys', riskLevel: 'high' },
    'jordan': { lawFirm: 'Greer Burns & Crain (GBC)', riskLevel: 'extreme' },
    'hermes': { lawFirm: 'Arnold & Porter', riskLevel: 'extreme' },
    'prada': { lawFirm: 'Fross Zelnick', riskLevel: 'high' },
    'burberry': { lawFirm: 'Kilpatrick Townsend', riskLevel: 'high' },
    'coach': { lawFirm: 'Tapestry Legal', riskLevel: 'high' },
    'michael kors': { lawFirm: 'Capri Holdings Legal', riskLevel: 'medium' },
    'ray-ban': { lawFirm: 'EssilorLuxottica Legal', riskLevel: 'high' },
    'oakley': { lawFirm: 'EssilorLuxottica Legal', riskLevel: 'high' },
    'beats': { lawFirm: 'Morrison & Foerster', riskLevel: 'high' },
    'bose': { lawFirm: 'Fish & Richardson', riskLevel: 'high' },
    'sony': { lawFirm: 'Sony Legal', riskLevel: 'high' },
    'samsung': { lawFirm: 'Samsung Legal', riskLevel: 'high' },
    'lego': { lawFirm: 'LEGO Legal', riskLevel: 'extreme' },
    'marvel': { lawFirm: 'Kilpatrick Townsend', riskLevel: 'extreme' },
    'star wars': { lawFirm: 'Kilpatrick Townsend', riskLevel: 'extreme' },
    'pokemon': { lawFirm: 'The Pokemon Company Legal', riskLevel: 'extreme' },
    'nintendo': { lawFirm: 'Nintendo Legal', riskLevel: 'extreme' },
    'harley-davidson': { lawFirm: 'Harley-Davidson Legal', riskLevel: 'high' },
    'ferrari': { lawFirm: 'Ferrari Legal', riskLevel: 'extreme' },
    'lamborghini': { lawFirm: 'Automobili Lamborghini Legal', riskLevel: 'high' },
    'porsche': { lawFirm: 'Porsche Legal', riskLevel: 'high' },
};
// 洛迦诺分类表
exports.LOCARNO_CLASSES = {
    '01': '食品和饮料',
    '02': '服装和服饰用品',
    '03': '旅行用品、箱包、阳伞和个人用品',
    '04': '刷类制品',
    '05': '纺织品、人造和天然片材',
    '06': '家具',
    '07': '家用品',
    '08': '工具和五金器具',
    '09': '用于商品运输或装卸的包装和容器',
    '10': '钟表和其他计量仪器、检验和信号仪器',
    '11': '装饰品',
    '12': '运输或提升工具',
    '13': '发电、配电或变电设备',
    '14': '录音、通讯或信息再现设备',
    '15': '机器',
    '16': '摄影、电影和光学器械',
    '17': '乐器',
    '18': '印刷和办公机械',
    '19': '文具和办公设备、美术家和教学材料',
    '20': '销售和广告设备、标志',
    '21': '游戏、玩具、帐篷和体育用品',
    '22': '武器、烟火制品、狩猎、捕鱼和杀虫用品',
    '23': '流体分配设备、卫生、供暖、通风和空调设备、固体燃料',
    '24': '医疗和实验室设备',
    '25': '建筑构件和建筑元件',
    '26': '照明器具',
    '27': '烟草和吸烟者用品',
    '28': '药品和化妆品、梳妆用品和器具',
    '29': '防火、防事故和救援用的设备和器具',
    '30': '动物护理和处理用品',
    '31': '食品和饮料制备用机器和器具',
    '32': '图形符号和标识、表面图案、装饰',
    '99': '其他产品',
};
// 国家代码和国旗映射
exports.COUNTRY_FLAGS = {
    'US': '🇺🇸', 'DE': '🇩🇪', 'EU': '🇪🇺', 'EM': '🇪🇺', 'CN': '🇨🇳',
    'JP': '🇯🇵', 'KR': '🇰🇷', 'GB': '🇬🇧', 'FR': '🇫🇷', 'CA': '🇨🇦',
    'AU': '🇦🇺', 'IT': '🇮🇹', 'ES': '🇪🇸', 'BR': '🇧🇷', 'IN': '🇮🇳',
    'MX': '🇲🇽', 'RU': '🇷🇺', 'SG': '🇸🇬', 'HK': '🇭🇰', 'TW': '🇹🇼',
    'NL': '🇳🇱', 'SE': '🇸🇪', 'CH': '🇨🇭', 'AT': '🇦🇹', 'BE': '🇧🇪',
    'PL': '🇵🇱', 'TR': '🇹🇷', 'AE': '🇦🇪', 'SA': '🇸🇦', 'ZA': '🇿🇦',
};
// 图库网站域名列表
exports.STOCK_DOMAINS = [
    'shutterstock.com', 'gettyimages.com', 'istockphoto.com', 'stock.adobe.com',
    'dreamstime.com', '123rf.com', 'alamy.com', 'depositphotos.com', 'bigstockphoto.com',
    'canstockphoto.com', 'fotolia.com', 'pond5.com', 'vectorstock.com', 'freepik.com',
];
/**
 * 数据源图片 URL 提取规则
 * 用于从不同数据源精准提取带后缀的图片 URL
 */
exports.IMAGE_EXTRACTION_RULES = {
    // 专利数据源图片规则
    patent: {
        // Google Patents: https://patentimages.storage.googleapis.com/{hash}/{patent_no}-{date}-D{number}.png
        'patents.google.com': {
            pattern: /https?:\/\/patentimages\.storage\.googleapis\.com\/[a-f0-9]{2}\/[a-f0-9]{2}\/[a-f0-9]{2}\/[a-f0-9]+\/[A-Z0-9]+-\d+-D\d+\.png/gi,
            buildUrl: (patentNo) => `https://patentimages.storage.googleapis.com/${patentNo}/${patentNo}-drawings-page-1.png`,
            validExtensions: ['.png', '.jpg', '.gif'],
        },
        // USPTO: https://pdfpiw.uspto.gov/.piw?docid={patent_no}&PageNum=0
        'uspto.gov': {
            pattern: /https?:\/\/pdfpiw\.uspto\.gov\/\.piw\?docid=\d+&PageNum=\d+/gi,
            buildUrl: (patentNo) => `https://pdfpiw.uspto.gov/.piw?docid=${patentNo}&PageNum=0&IDKey=NONE`,
            validExtensions: [], // USPTO 使用动态 URL
        },
        // Justia Patents: https://patents.justia.com/patent/{patent_no}/images/patent-drawing-{n}.png
        'patents.justia.com': {
            pattern: /https?:\/\/patents\.justia\.com\/patent\/\d+\/images\/patent-drawing-\d+\.png/gi,
            buildUrl: (patentNo) => `https://patents.justia.com/patent/${patentNo}/images/patent-drawing-1.png`,
            validExtensions: ['.png'],
        },
        // Espacenet
        'espacenet.com': {
            pattern: /https?:\/\/worldwide\.espacenet\.com\/patent\/drawing\/[A-Z0-9]+/gi,
            buildUrl: (patentNo) => `https://worldwide.espacenet.com/patent/drawing/${patentNo}?page=1`,
            validExtensions: [],
        },
        // Lens.org
        'lens.org': {
            pattern: /https?:\/\/www\.lens\.org\/images\/patent\/[A-Z0-9_]+\/drawing-\d+\.png/gi,
            buildUrl: (patentNo) => `https://www.lens.org/images/patent/${patentNo}/drawing-1.png`,
            validExtensions: ['.png'],
        },
        // FreePatentsOnline
        'freepatentsonline.com': {
            pattern: /https?:\/\/www\.freepatentsonline\.com\/images\/\d+\/\d+\.png/gi,
            buildUrl: (patentNo) => `https://www.freepatentsonline.com/images/${patentNo}/0.png`,
            validExtensions: ['.png'],
        },
    },
    // 商标数据源图片规则
    trademark: {
        // Trademarkia: https://static.trademarkia.com/images/{serial_number}
        'trademarkia.com': {
            pattern: /https?:\/\/static\.trademarkia\.com\/images\/\d+/gi,
            buildUrl: (serial) => `https://static.trademarkia.com/images/${serial}`,
            validExtensions: [], // Trademarkia 不带扩展名但返回图片
            needsExtensionFallback: true,
        },
        // Justia Trademarks: https://trademarks.justia.com/media/image.php?serial={serial}
        'trademarks.justia.com': {
            pattern: /https?:\/\/trademarks\.justia\.com\/media\/image\.php\?serial=\d+/gi,
            buildUrl: (serial) => `https://trademarks.justia.com/media/image.php?serial=${serial}`,
            validExtensions: [],
            needsExtensionFallback: true,
        },
        // USPTO TSDR: https://tsdr.uspto.gov/img/{serial}/large
        'tsdr.uspto.gov': {
            pattern: /https?:\/\/tsdr\.uspto\.gov\/img\/\d+\/large/gi,
            buildUrl: (serial) => `https://tsdr.uspto.gov/img/${serial}/large`,
            validExtensions: [],
        },
        // EUIPO: https://euipo.europa.eu/eSearch/images/{app_no}
        'euipo.europa.eu': {
            pattern: /https?:\/\/euipo\.europa\.eu\/eSearch\/images\/\d+/gi,
            buildUrl: (appNo) => `https://euipo.europa.eu/eSearch/images/${appNo}`,
            validExtensions: [],
        },
        // WIPO: https://www3.wipo.int/branddb/images/{id}
        'wipo.int': {
            pattern: /https?:\/\/www3\.wipo\.int\/branddb\/images\/\d+/gi,
            buildUrl: (id) => `https://www3.wipo.int/branddb/images/${id}`,
            validExtensions: [],
        },
    },
    // 电商数据源图片规则 - 这些需要从 markdown 中提取真实图片 URL
    ecommerce: {
        // Amazon: https://m.media-amazon.com/images/I/{image_id}.{ext}
        'amazon': {
            pattern: /https?:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9+_-]+\._[A-Z_]+_\.(jpg|jpeg|png|webp|gif)/gi,
            cdnPatterns: [
                'm.media-amazon.com/images/I/',
                'images-na.ssl-images-amazon.com/images/I/',
            ],
            validExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
        },
        // eBay: https://i.ebayimg.com/images/g/{hash}/s-l{size}.{ext}
        'ebay': {
            pattern: /https?:\/\/i\.ebayimg\.com\/images\/g\/[A-Za-z0-9]+\/s-l\d+\.(jpg|jpeg|png|webp)/gi,
            cdnPatterns: ['i.ebayimg.com/images'],
            validExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
        },
        // Walmart: https://i5.walmartimages.com/{path}.{ext}
        'walmart': {
            pattern: /https?:\/\/i5\.walmartimages\.com\/[a-z0-9\/_-]+\.(jpg|jpeg|png|webp)/gi,
            cdnPatterns: ['i5.walmartimages.com'],
            validExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
        },
        // AliExpress: https://ae01.alicdn.com/{path}.{ext}
        'aliexpress': {
            pattern: /https?:\/\/ae0[1-4]\.alicdn\.com\/[a-z0-9\/_-]+\.(jpg|jpeg|png|webp)/gi,
            cdnPatterns: ['ae01.alicdn.com', 'ae04.alicdn.com'],
            validExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
        },
        // Temu: https://img.kwcdn.com/{path}.{ext}
        'temu': {
            pattern: /https?:\/\/img\.kwcdn\.com\/[a-z0-9\/_-]+\.(jpg|jpeg|png|webp)/gi,
            cdnPatterns: ['img.kwcdn.com'],
            validExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
        },
        // Etsy: https://i.etsystatic.com/{path}.{ext}
        'etsy': {
            pattern: /https?:\/\/i\.etsystatic\.com\/[a-z0-9\/_-]+\.(jpg|jpeg|png|webp)/gi,
            cdnPatterns: ['i.etsystatic.com'],
            validExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
        },
        // Alibaba: https://s.alicdn.com/{path}.{ext}
        'alibaba': {
            pattern: /https?:\/\/s\.alicdn\.com\/[a-z0-9\/_-]+\.(jpg|jpeg|png|webp)/gi,
            cdnPatterns: ['s.alicdn.com'],
            validExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
        },
        // Shein: https://img.ltwebstatic.com/{path}.{ext}
        'shein': {
            pattern: /https?:\/\/img\.ltwebstatic\.com\/[a-z0-9\/_-]+\.(jpg|jpeg|png|webp)/gi,
            cdnPatterns: ['img.ltwebstatic.com'],
            validExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
        },
        // Wayfair: https://secure.img1-fg.wfcdn.com/{path}.{ext}
        'wayfair': {
            pattern: /https?:\/\/secure\.img[1-9]-fg\.wfcdn\.com\/[a-z0-9\/_-]+\.(jpg|jpeg|png|webp)/gi,
            cdnPatterns: ['secure.img1-fg.wfcdn.com'],
            validExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
        },
    },
};
//# sourceMappingURL=dataSources.js.map