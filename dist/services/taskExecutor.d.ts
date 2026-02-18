/**
 * 任务执行器
 * 协调种子层和检测模块的执行，更新任务进度，处理超时和错误
 * 支持三种检测模式：综合雷达、实物图、线条图
 *
 * Requirements: 12.2, 12.5, 12.6, 12.7, 2.1, 2.2, 2.3, 2.4, 2.5
 */
import { DetectionTask, TaskProgress, AggregatedResult } from '../models/types';
import { TaskStore } from './taskStore';
import { TaskQueue } from './taskQueue';
export interface ExecutorOptions {
    maxConcurrent?: number;
    timeoutMs?: number;
}
export declare class TaskExecutor {
    private store;
    private queue;
    private isRunning;
    private activeTaskCount;
    private maxConcurrent;
    private timeoutMs;
    private processingLoop;
    constructor(store?: TaskStore, queue?: TaskQueue, options?: ExecutorOptions);
    /**
     * Start the task executor processing loop
     */
    start(): void;
    /**
     * Stop the task executor
     */
    stop(): void;
    /**
     * Process tasks from the queue
     */
    private processQueue;
    /**
     * Execute a single task with timeout
     */
    private executeTask;
    /**
     * Execute detection task with real module calls
     */
    execute(task: DetectionTask): Promise<AggregatedResult | null>;
    /**
     * Execute a single detection module
     * 返回各模块的检测响应，类型为各自的 Response 类型
     */
    private executeModule;
    /**
     * Get modules to execute based on detection mode
     */
    private getModulesForMode;
    /**
     * 获取模块对应的爬取 URL 列表
     * 与后端实际搜索的数据源保持一致
     */
    private getCrawlingUrlsForModule;
    /**
     * 获取模块对应的 AI 思考过程描述
     */
    private getAiThinkingForModule;
    /**
     * 获取模块执行完成后的 AI 输出摘要
     */
    private getAiOutputForModule;
    /**
     * Update task progress
     */
    updateProgress(taskId: string, progress: Partial<TaskProgress>): Promise<void>;
    /**
     * Handle task timeout
     */
    handleTimeout(taskId: string): Promise<void>;
    /**
     * Cancel a task
     */
    cancelTask(taskId: string): Promise<boolean>;
    /**
     * Get current active task count
     */
    getActiveTaskCount(): number;
    /**
     * Check if executor is running
     */
    isExecutorRunning(): boolean;
    /**
     * 将模块响应转换为 ModuleResult 格式（供雷达模块使用）
     */
    private convertToModuleResult;
    private createDefaultPatentResult;
    private createDefaultTrademarkResult;
    private createDefaultPolicyResult;
    private createDefaultCopyrightResult;
}
export declare const taskExecutor: TaskExecutor;
//# sourceMappingURL=taskExecutor.d.ts.map