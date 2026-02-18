/**
 * 任务队列服务
 * 实现简单的内存队列，支持入队、出队、获取队列长度
 *
 * Requirements: 12.2
 */
import { DetectionTask } from '../models/types';
export interface ITaskQueue {
    enqueue(task: DetectionTask): Promise<void>;
    dequeue(): Promise<DetectionTask | null>;
    getQueueLength(): Promise<number>;
    peek(): Promise<DetectionTask | null>;
    clear(): Promise<void>;
}
export declare class TaskQueue implements ITaskQueue {
    private queue;
    private processing;
    private onTaskCallback?;
    /**
     * 入队任务
     */
    enqueue(task: DetectionTask): Promise<void>;
    /**
     * 出队任务
     */
    dequeue(): Promise<DetectionTask | null>;
    /**
     * 获取队列长度
     */
    getQueueLength(): Promise<number>;
    /**
     * 查看队首任务（不移除）
     */
    peek(): Promise<DetectionTask | null>;
    /**
     * 清空队列
     */
    clear(): Promise<void>;
    /**
     * 设置任务处理回调
     */
    setTaskHandler(callback: (task: DetectionTask) => Promise<void>): void;
    /**
     * 启动队列消费者
     */
    startConsumer(): void;
    /**
     * 停止队列消费者
     */
    stopConsumer(): void;
    /**
     * 处理下一个任务
     */
    private processNext;
    /**
     * 检查是否正在处理
     */
    isProcessing(): boolean;
    /**
     * 检查队列是否为空
     */
    isEmpty(): boolean;
}
export declare const taskQueue: TaskQueue;
//# sourceMappingURL=taskQueue.d.ts.map