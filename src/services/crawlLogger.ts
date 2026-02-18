/**
 * 爬取日志服务
 * 记录每个步骤的处理时间、成功/失败统计、错误详情
 * 
 * Requirements: 9.4, 9.5
 */

import { CrawlError, CrawlErrorType } from '../models/errors';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface StepLog {
  step: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  success: boolean;
  itemCount?: number;
  successCount?: number;
  failureCount?: number;
  errors?: CrawlError[];
  metadata?: Record<string, unknown>;
}

export interface CrawlSession {
  sessionId: string;
  moduleType: string;
  query: string;
  startTime: Date;
  endTime?: Date;
  totalDuration?: number;
  steps: StepLog[];
  overallSuccess: boolean;
  summary?: CrawlSummary;
}

export interface CrawlSummary {
  totalSteps: number;
  successfulSteps: number;
  failedSteps: number;
  totalItems: number;
  successfulItems: number;
  failedItems: number;
  errorsByType: Record<CrawlErrorType, number>;
}

class CrawlLogger {
  private sessions: Map<string, CrawlSession> = new Map();
  private currentSessionId: string | null = null;
  private logLevel: LogLevel = 'info';

  /**
   * 设置日志级别
   */
  setLogLevel(level: LogLevel): void {
    this.logLevel = level;
  }

  /**
   * 开始新的爬取会话
   */
  startSession(moduleType: string, query: string): string {
    const sessionId = `${moduleType}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const session: CrawlSession = {
      sessionId,
      moduleType,
      query,
      startTime: new Date(),
      steps: [],
      overallSuccess: true,
    };

    this.sessions.set(sessionId, session);
    this.currentSessionId = sessionId;

    this.log('info', `[Session ${sessionId}] Started crawl session`, {
      moduleType,
      query,
    });

    return sessionId;
  }

  /**
   * 结束爬取会话
   */
  endSession(sessionId?: string): CrawlSession | null {
    const id = sessionId || this.currentSessionId;
    if (!id) return null;

    const session = this.sessions.get(id);
    if (!session) return null;

    session.endTime = new Date();
    session.totalDuration = session.endTime.getTime() - session.startTime.getTime();
    session.summary = this.calculateSummary(session);

    this.log('info', `[Session ${id}] Completed crawl session`, {
      duration: `${session.totalDuration}ms`,
      success: session.overallSuccess,
      summary: session.summary,
    });

    if (this.currentSessionId === id) {
      this.currentSessionId = null;
    }

    return session;
  }

  /**
   * 开始步骤
   */
  startStep(step: string, sessionId?: string): void {
    const id = sessionId || this.currentSessionId;
    if (!id) return;

    const session = this.sessions.get(id);
    if (!session) return;

    const stepLog: StepLog = {
      step,
      startTime: new Date(),
      success: true,
    };

    session.steps.push(stepLog);

    this.log('debug', `[Session ${id}] Starting step: ${step}`);
  }

  /**
   * 结束步骤
   */
  endStep(
    step: string,
    result: {
      success: boolean;
      itemCount?: number;
      successCount?: number;
      failureCount?: number;
      errors?: CrawlError[];
      metadata?: Record<string, unknown>;
    },
    sessionId?: string
  ): void {
    const id = sessionId || this.currentSessionId;
    if (!id) return;

    const session = this.sessions.get(id);
    if (!session) return;

    const stepLog = session.steps.find(s => s.step === step && !s.endTime);
    if (!stepLog) return;

    stepLog.endTime = new Date();
    stepLog.duration = stepLog.endTime.getTime() - stepLog.startTime.getTime();
    stepLog.success = result.success;
    stepLog.itemCount = result.itemCount;
    stepLog.successCount = result.successCount;
    stepLog.failureCount = result.failureCount;
    stepLog.errors = result.errors;
    stepLog.metadata = result.metadata;

    if (!result.success) {
      session.overallSuccess = false;
    }

    const level = result.success ? 'info' : 'warn';
    this.log(level, `[Session ${id}] Completed step: ${step}`, {
      duration: `${stepLog.duration}ms`,
      success: result.success,
      items: result.itemCount,
      successCount: result.successCount,
      failureCount: result.failureCount,
    });

    if (result.errors && result.errors.length > 0) {
      for (const error of result.errors) {
        this.logError(error, id);
      }
    }
  }

  /**
   * 记录错误
   */
  logError(error: CrawlError, sessionId?: string): void {
    const id = sessionId || this.currentSessionId;
    
    this.log('error', `[${error.type}] ${error.message}`, {
      sessionId: id,
      url: error.url,
      source: error.source,
      retryable: error.retryable,
      details: error.details,
    });
  }

  /**
   * 记录警告
   */
  logWarning(message: string, metadata?: Record<string, unknown>): void {
    this.log('warn', message, metadata);
  }

  /**
   * 记录信息
   */
  logInfo(message: string, metadata?: Record<string, unknown>): void {
    this.log('info', message, metadata);
  }

  /**
   * 记录调试信息
   */
  logDebug(message: string, metadata?: Record<string, unknown>): void {
    this.log('debug', message, metadata);
  }

  /**
   * 获取会话
   */
  getSession(sessionId: string): CrawlSession | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * 获取当前会话
   */
  getCurrentSession(): CrawlSession | null {
    if (!this.currentSessionId) return null;
    return this.sessions.get(this.currentSessionId) || null;
  }

  /**
   * 清理旧会话
   */
  cleanupOldSessions(maxAge: number = 3600000): void {
    const now = Date.now();
    for (const [id, session] of this.sessions) {
      if (now - session.startTime.getTime() > maxAge) {
        this.sessions.delete(id);
      }
    }
  }

  /**
   * 计算会话汇总
   */
  private calculateSummary(session: CrawlSession): CrawlSummary {
    const errorsByType: Record<CrawlErrorType, number> = {} as Record<CrawlErrorType, number>;
    let totalItems = 0;
    let successfulItems = 0;
    let failedItems = 0;
    let successfulSteps = 0;
    let failedSteps = 0;

    for (const step of session.steps) {
      if (step.success) {
        successfulSteps++;
      } else {
        failedSteps++;
      }

      if (step.itemCount) {
        totalItems += step.itemCount;
      }
      if (step.successCount) {
        successfulItems += step.successCount;
      }
      if (step.failureCount) {
        failedItems += step.failureCount;
      }

      if (step.errors) {
        for (const error of step.errors) {
          errorsByType[error.type] = (errorsByType[error.type] || 0) + 1;
        }
      }
    }

    return {
      totalSteps: session.steps.length,
      successfulSteps,
      failedSteps,
      totalItems,
      successfulItems,
      failedItems,
      errorsByType,
    };
  }

  /**
   * 内部日志方法
   */
  private log(level: LogLevel, message: string, metadata?: Record<string, unknown>): void {
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);

    if (messageLevelIndex < currentLevelIndex) {
      return;
    }

    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

    const logFn = level === 'error' ? console.error
      : level === 'warn' ? console.warn
      : level === 'debug' ? console.debug
      : console.log;

    if (metadata && Object.keys(metadata).length > 0) {
      logFn(prefix, message, metadata);
    } else {
      logFn(prefix, message);
    }
  }
}

export const crawlLogger = new CrawlLogger();
