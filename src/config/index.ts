import dotenv from 'dotenv';

dotenv.config();

export interface Config {
  port: number;
  nodeEnv: string;
  apiKey: string;
  firecrawl: {
    apiKey: string;
    apiKeys: string[];  // API key pool for rotation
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

function getEnvVar(key: string, defaultValue?: string): string {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function getEnvVarOptional(key: string, defaultValue: string = ''): string {
  return process.env[key] || defaultValue;
}

function getEnvVarNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (value === undefined) {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number`);
  }
  return parsed;
}

/**
 * Parse comma-separated API keys from environment variable
 */
function parseApiKeys(value: string): string[] {
  if (!value || value.trim() === '') {
    return [];
  }
  return value.split(',').map(k => k.trim()).filter(k => k.length > 0);
}

export function validateConfig(config: Config): void {
  const errors: string[] = [];

  if (!config.firecrawl.apiKey && config.firecrawl.apiKeys.length === 0) {
    errors.push('FIRECRAWL_API_KEY or FIRECRAWL_API_KEYS is required');
  }

  if (!config.gemini.apiKey) {
    errors.push('GEMINI_API_KEY is required');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

export function loadConfig(): Config {
  const config: Config = {
    port: getEnvVarNumber('PORT', 3000),
    nodeEnv: getEnvVarOptional('NODE_ENV', 'development'),
    apiKey: getEnvVarOptional('API_KEY', 'dev-api-key'),
    firecrawl: {
      apiKey: getEnvVarOptional('FIRECRAWL_API_KEY', 'fc-78266e5bb64a47bbb5f76613d134f914'),
      apiKeys: parseApiKeys(getEnvVarOptional('FIRECRAWL_API_KEYS', '')),
      baseUrl: getEnvVarOptional('FIRECRAWL_BASE_URL', 'https://api.firecrawl.dev'),
    },
    gemini: {
      apiKey: getEnvVarOptional('GEMINI_API_KEY', 'sk-ae411fcb2ceb46f4a763b76efb82388f'),
      baseUrl: getEnvVarOptional('GEMINI_BASE_URL', 'https://grsaiapi.com/v1'),
      model: getEnvVarOptional('GEMINI_MODEL', 'gemini-2.5-flash-lite'),
    },
    imageSearch: {
      apiKey: getEnvVarOptional('IMAGE_SEARCH_API_KEY', ''),
    },
    task: {
      timeoutMs: getEnvVarNumber('TASK_TIMEOUT_MS', 300000),
      maxConcurrent: getEnvVarNumber('MAX_CONCURRENT_TASKS', 10),
    },
    rateLimit: {
      windowMs: getEnvVarNumber('RATE_LIMIT_WINDOW_MS', 60000),
      maxRequests: getEnvVarNumber('RATE_LIMIT_MAX_REQUESTS', 100),
    },
  };

  return config;
}

export const config = loadConfig();
