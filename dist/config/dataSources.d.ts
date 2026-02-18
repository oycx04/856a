/**
 * 数据源配置
 * 为各模块配置精准的爬取目标源
 * 基于 Project Aegis 数据资产清单
 */
export declare const TRO_DATA_SOURCES: {
    name: string;
    url: string;
    searchQuery: (brand: string) => string;
    value: string;
    priority: number;
}[];
export declare const DESIGN_PATENT_DATA_SOURCES: ({
    name: string;
    url: string;
    searchQuery: (keywords: string) => string;
    directSearchUrl: {
        baseUrl: string;
        searchPath: string;
        note?: undefined;
    };
    value: string;
    priority: number;
} | {
    name: string;
    url: string;
    searchQuery: (keywords: string) => string;
    directSearchUrl: {
        baseUrl: string;
        searchPath: string;
        note: string;
    };
    value: string;
    priority: number;
})[];
export declare const INVENTION_PATENT_DATA_SOURCES: {
    name: string;
    url: string;
    searchQuery: (keywords: string) => string;
    directSearchUrl: {
        baseUrl: string;
        searchPath: string;
    };
    value: string;
    priority: number;
}[];
export declare const PATENT_DATA_SOURCES: ({
    name: string;
    url: string;
    searchQuery: (keywords: string) => string;
    directSearchUrl: {
        baseUrl: string;
        searchPath: string;
        note?: undefined;
    };
    value: string;
    priority: number;
} | {
    name: string;
    url: string;
    searchQuery: (keywords: string) => string;
    directSearchUrl: {
        baseUrl: string;
        searchPath: string;
        note: string;
    };
    value: string;
    priority: number;
})[];
export declare const TRADEMARK_DATA_SOURCES: {
    image: ({
        name: string;
        url: string;
        searchQuery: (desc: string) => string;
        directSearchUrl: {
            baseUrl: string;
            searchPath: string;
            note?: undefined;
        };
        value: string;
        priority: number;
    } | {
        name: string;
        url: string;
        searchQuery: (desc: string) => string;
        directSearchUrl: {
            baseUrl: string;
            searchPath: string;
            note: string;
        };
        value: string;
        priority: number;
    })[];
    text: ({
        name: string;
        url: string;
        searchQuery: (brand: string) => string;
        directSearchUrl: {
            baseUrl: string;
            searchPath: string;
            note?: undefined;
        };
        value: string;
        priority: number;
    } | {
        name: string;
        url: string;
        searchQuery: (brand: string) => string;
        directSearchUrl: {
            baseUrl: string;
            searchPath: string;
            note: string;
        };
        value: string;
        priority: number;
    })[];
    tro: {
        name: string;
        searchQuery: (brand: string) => string;
    }[];
};
export declare const COPYRIGHT_DATA_SOURCES: {
    ecommerce: {
        name: string;
        url: string;
        searchQuery: (desc: string) => string;
        value: string;
        priority: number;
    }[];
    stock: {
        name: string;
        domain: string;
        searchQuery: (desc: string) => string;
    }[];
};
export declare const POLICY_DATA_SOURCES: {
    platform: {
        name: string;
        url: string;
        searchQuery: (category: string) => string;
        value: string;
        platform: string;
        priority: number;
    }[];
    regulation: {
        name: string;
        url: string;
        searchQuery: (product: string) => string;
        value: string;
        priority: number;
    }[];
    recall: {
        name: string;
        searchQuery: (product: string) => string;
    }[];
};
export declare const KNOWN_TRO_BRANDS: Record<string, {
    lawFirm: string;
    riskLevel: 'extreme' | 'high' | 'medium';
}>;
export declare const LOCARNO_CLASSES: Record<string, string>;
export declare const COUNTRY_FLAGS: Record<string, string>;
export declare const STOCK_DOMAINS: string[];
/**
 * 数据源图片 URL 提取规则
 * 用于从不同数据源精准提取带后缀的图片 URL
 */
export declare const IMAGE_EXTRACTION_RULES: {
    patent: {
        'patents.google.com': {
            pattern: RegExp;
            buildUrl: (patentNo: string) => string;
            validExtensions: string[];
        };
        'uspto.gov': {
            pattern: RegExp;
            buildUrl: (patentNo: string) => string;
            validExtensions: never[];
        };
        'patents.justia.com': {
            pattern: RegExp;
            buildUrl: (patentNo: string) => string;
            validExtensions: string[];
        };
        'espacenet.com': {
            pattern: RegExp;
            buildUrl: (patentNo: string) => string;
            validExtensions: never[];
        };
        'lens.org': {
            pattern: RegExp;
            buildUrl: (patentNo: string) => string;
            validExtensions: string[];
        };
        'freepatentsonline.com': {
            pattern: RegExp;
            buildUrl: (patentNo: string) => string;
            validExtensions: string[];
        };
    };
    trademark: {
        'trademarkia.com': {
            pattern: RegExp;
            buildUrl: (serial: string) => string;
            validExtensions: never[];
            needsExtensionFallback: boolean;
        };
        'trademarks.justia.com': {
            pattern: RegExp;
            buildUrl: (serial: string) => string;
            validExtensions: never[];
            needsExtensionFallback: boolean;
        };
        'tsdr.uspto.gov': {
            pattern: RegExp;
            buildUrl: (serial: string) => string;
            validExtensions: never[];
        };
        'euipo.europa.eu': {
            pattern: RegExp;
            buildUrl: (appNo: string) => string;
            validExtensions: never[];
        };
        'wipo.int': {
            pattern: RegExp;
            buildUrl: (id: string) => string;
            validExtensions: never[];
        };
    };
    ecommerce: {
        amazon: {
            pattern: RegExp;
            cdnPatterns: string[];
            validExtensions: string[];
        };
        ebay: {
            pattern: RegExp;
            cdnPatterns: string[];
            validExtensions: string[];
        };
        walmart: {
            pattern: RegExp;
            cdnPatterns: string[];
            validExtensions: string[];
        };
        aliexpress: {
            pattern: RegExp;
            cdnPatterns: string[];
            validExtensions: string[];
        };
        temu: {
            pattern: RegExp;
            cdnPatterns: string[];
            validExtensions: string[];
        };
        etsy: {
            pattern: RegExp;
            cdnPatterns: string[];
            validExtensions: string[];
        };
        alibaba: {
            pattern: RegExp;
            cdnPatterns: string[];
            validExtensions: string[];
        };
        shein: {
            pattern: RegExp;
            cdnPatterns: string[];
            validExtensions: string[];
        };
        wayfair: {
            pattern: RegExp;
            cdnPatterns: string[];
            validExtensions: string[];
        };
    };
};
//# sourceMappingURL=dataSources.d.ts.map