export interface Config {
    port: number;
    nodeEnv: string;
    apiKey: string;
    firecrawl: {
        apiKey: string;
        apiKeys: string[];
        baseUrl: string;
    };
    gemini: {
        apiKey: string;
        baseUrl: string;
        model: string;
    };
    imageSearch: {
        apiKey: string;
    };
    task: {
        timeoutMs: number;
        maxConcurrent: number;
    };
    rateLimit: {
        windowMs: number;
        maxRequests: number;
    };
}
export declare function validateConfig(config: Config): void;
export declare function loadConfig(): Config;
export declare const config: Config;
//# sourceMappingURL=index.d.ts.map