"use strict";
/**
 * 任务队列服务
 * 实现简单的内存队列，支持入队、出队、获取队列长度
 *
 * Requirements: 12.2
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.taskQueue = exports.TaskQueue = void 0;
class TaskQueue {
    constructor() {
        this.queue = [];
        this.processing = false;
    }
    /**
     * 入队任务
     */
    async enqueue(task) {
        this.queue.push(task);
        // 如果设置了回调且未在处理中，触发处理
        if (this.onTaskCallback && !this.processing) {
            this.processNext();
        }
    }
    /**
     * 出队任务
     */
    async dequeue() {
        return this.queue.shift() || null;
    }
    /**
     * 获取队列长度
     */
    async getQueueLength() {
        return this.queue.length;
    }
    /**
     * 查看队首任务（不移除）
     */
    async peek() {
        return this.queue[0] || null;
    }
    /**
     * 清空队列
     */
    async clear() {
        this.queue = [];
    }
    /**
     * 设置任务处理回调
     */
    setTaskHandler(callback) {
        this.onTaskCallback = callback;
    }
    /**
     * 启动队列消费者
     */
    startConsumer() {
        if (!this.processing && this.onTaskCallback) {
            this.processNext();
        }
    }
    /**
     * 停止队列消费者
     */
    stopConsumer() {
        this.processing = false;
    }
    /**
     * 处理下一个任务
     */
    async processNext() {
        if (!this.onTaskCallback || this.processing)
            return;
        const task = await this.dequeue();
        if (!task) {
            this.processing = false;
            return;
        }
        this.processing = true;
        try {
            await this.onTaskCallback(task);
        }
        catch (error) {
            console.error('Task processing error:', error);
        }
        this.processing = false;
        // 继续处理下一个任务
        if (this.queue.length > 0) {
            setImmediate(() => this.processNext());
        }
    }
    /**
     * 检查是否正在处理
     */
    isProcessing() {
        return this.processing;
    }
    /**
     * 检查队列是否为空
     */
    isEmpty() {
        return this.queue.length === 0;
    }
}
exports.TaskQueue = TaskQueue;
exports.taskQueue = new TaskQueue();
//# sourceMappingURL=taskQueue.js.map