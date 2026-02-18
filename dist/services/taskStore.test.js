"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const taskStore_1 = require("./taskStore");
describe('TaskStore', () => {
    let store;
    beforeEach(() => {
        store = new taskStore_1.TaskStore();
    });
    const createMockTask = (id, overrides) => ({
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
        ...overrides,
    });
    describe('create', () => {
        it('should create a new task', () => {
            const task = createMockTask('task-1');
            const created = store.create(task);
            expect(created.id).toBe('task-1');
            expect(created.status).toBe('pending');
            expect(store.exists('task-1')).toBe(true);
        });
        it('should throw error when creating task with duplicate id', () => {
            const task = createMockTask('task-1');
            store.create(task);
            expect(() => store.create(task)).toThrow('Task with id task-1 already exists');
        });
    });
    describe('get', () => {
        it('should return task by id', () => {
            const task = createMockTask('task-1');
            store.create(task);
            const retrieved = store.get('task-1');
            expect(retrieved).toBeDefined();
            expect(retrieved?.id).toBe('task-1');
        });
        it('should return undefined for non-existent task', () => {
            const retrieved = store.get('non-existent');
            expect(retrieved).toBeUndefined();
        });
    });
    describe('update', () => {
        it('should update task fields', () => {
            const task = createMockTask('task-1');
            store.create(task);
            const updated = store.update('task-1', { status: 'processing' });
            expect(updated?.status).toBe('processing');
        });
        it('should return undefined for non-existent task', () => {
            const updated = store.update('non-existent', { status: 'processing' });
            expect(updated).toBeUndefined();
        });
        it('should set completedAt when status becomes completed', () => {
            const task = createMockTask('task-1');
            store.create(task);
            const updated = store.update('task-1', { status: 'completed' });
            expect(updated?.completedAt).toBeDefined();
        });
    });
    describe('delete', () => {
        it('should delete existing task', () => {
            const task = createMockTask('task-1');
            store.create(task);
            const result = store.delete('task-1');
            expect(result).toBe(true);
            expect(store.exists('task-1')).toBe(false);
        });
        it('should return false for non-existent task', () => {
            const result = store.delete('non-existent');
            expect(result).toBe(false);
        });
    });
    describe('getAll', () => {
        it('should return all tasks', () => {
            store.create(createMockTask('task-1'));
            store.create(createMockTask('task-2'));
            store.create(createMockTask('task-3'));
            const all = store.getAll();
            expect(all).toHaveLength(3);
        });
    });
    describe('cancelTask', () => {
        it('should cancel pending task', () => {
            store.create(createMockTask('task-1', { status: 'pending' }));
            const updated = store.cancelTask('task-1');
            expect(updated?.status).toBe('cancelled');
        });
        it('should be idempotent for completed tasks', () => {
            store.create(createMockTask('task-1', { status: 'completed' }));
            const updated = store.cancelTask('task-1');
            expect(updated?.status).toBe('completed');
        });
    });
    describe('getByStatus', () => {
        it('should return tasks with specified status', () => {
            store.create(createMockTask('task-1', { status: 'pending' }));
            store.create(createMockTask('task-2', { status: 'processing' }));
            store.create(createMockTask('task-3', { status: 'pending' }));
            const pending = store.getByStatus('pending');
            expect(pending).toHaveLength(2);
        });
    });
    describe('size', () => {
        it('should return correct task count', () => {
            expect(store.size()).toBe(0);
            store.create(createMockTask('task-1'));
            expect(store.size()).toBe(1);
        });
    });
});
//# sourceMappingURL=taskStore.test.js.map