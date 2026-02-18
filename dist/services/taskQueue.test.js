"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const taskQueue_1 = require("./taskQueue");
describe('TaskQueue', () => {
    let queue;
    beforeEach(() => {
        queue = new taskQueue_1.TaskQueue();
    });
    const createMockTask = (id) => ({
        id,
        inputType: 'url',
        input: 'https://example.com/product',
        marketplace: 'amazon',
        mode: 'radar',
        status: 'pending',
        progress: {
            percentage: 0,
            currentStep: 'pending',
            completedModules: [],
            pendingModules: ['radar', 'patent', 'trademark', 'policy', 'copyright'],
        },
        createdAt: new Date(),
        updatedAt: new Date(),
    });
    describe('enqueue', () => {
        it('should add task to queue', async () => {
            const task = createMockTask('task-1');
            await queue.enqueue(task);
            expect(await queue.getQueueLength()).toBe(1);
        });
        it('should maintain FIFO order', async () => {
            await queue.enqueue(createMockTask('task-1'));
            await queue.enqueue(createMockTask('task-2'));
            await queue.enqueue(createMockTask('task-3'));
            const first = await queue.dequeue();
            expect(first?.id).toBe('task-1');
        });
    });
    describe('dequeue', () => {
        it('should remove and return first task', async () => {
            await queue.enqueue(createMockTask('task-1'));
            await queue.enqueue(createMockTask('task-2'));
            const task = await queue.dequeue();
            expect(task?.id).toBe('task-1');
            expect(await queue.getQueueLength()).toBe(1);
        });
        it('should return null when queue is empty', async () => {
            const task = await queue.dequeue();
            expect(task).toBeNull();
        });
    });
    describe('getQueueLength', () => {
        it('should return correct queue length', async () => {
            expect(await queue.getQueueLength()).toBe(0);
            await queue.enqueue(createMockTask('task-1'));
            expect(await queue.getQueueLength()).toBe(1);
            await queue.enqueue(createMockTask('task-2'));
            expect(await queue.getQueueLength()).toBe(2);
        });
    });
    describe('peek', () => {
        it('should return first task without removing', async () => {
            await queue.enqueue(createMockTask('task-1'));
            const peeked = await queue.peek();
            expect(peeked?.id).toBe('task-1');
            expect(await queue.getQueueLength()).toBe(1);
        });
        it('should return null when queue is empty', async () => {
            const peeked = await queue.peek();
            expect(peeked).toBeNull();
        });
    });
    describe('clear', () => {
        it('should remove all tasks from queue', async () => {
            await queue.enqueue(createMockTask('task-1'));
            await queue.enqueue(createMockTask('task-2'));
            await queue.clear();
            expect(await queue.getQueueLength()).toBe(0);
        });
    });
    describe('isEmpty', () => {
        it('should return true when queue is empty', () => {
            expect(queue.isEmpty()).toBe(true);
        });
        it('should return false when queue has tasks', async () => {
            await queue.enqueue(createMockTask('task-1'));
            expect(queue.isEmpty()).toBe(false);
        });
    });
});
//# sourceMappingURL=taskQueue.test.js.map