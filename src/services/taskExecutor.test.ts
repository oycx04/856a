import { TaskExecutor } from './taskExecutor';
import { TaskStore } from './taskStore';
import { TaskQueue } from './taskQueue';
import { DetectionTask, ModuleType } from '../models/types';

describe('TaskExecutor', () => {
  let executor: TaskExecutor;
  let store: TaskStore;
  let queue: TaskQueue;

  beforeEach(() => {
    store = new TaskStore();
    queue = new TaskQueue();
    executor = new TaskExecutor(store, queue, { maxConcurrent: 2, timeoutMs: 5000 });
  });

  afterEach(() => {
    executor.stop();
  });

  const createMockTask = (id: string): DetectionTask => ({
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
      pendingModules: ['radar', 'patent', 'trademark', 'policy', 'copyright'] as ModuleType[],
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  describe('execute', () => {
    it('should execute task and return result', async () => {
      const task = createMockTask('task-1');
      store.create(task);
      
      const result = await executor.execute(task);
      
      expect(result).toBeDefined();
      expect(result?.taskId).toBe('task-1');
    });

    it('should update task status to completed', async () => {
      const task = createMockTask('task-1');
      store.create(task);
      
      await executor.execute(task);
      
      const updatedTask = store.get('task-1');
      expect(updatedTask?.status).toBe('completed');
    });
  });

  describe('updateProgress', () => {
    it('should update task progress', async () => {
      const task = createMockTask('task-1');
      store.create(task);
      
      await executor.updateProgress('task-1', { percentage: 50, currentStep: 'analyzing' });
      
      const updatedTask = store.get('task-1');
      expect(updatedTask?.progress.percentage).toBe(50);
      expect(updatedTask?.progress.currentStep).toBe('analyzing');
    });
  });

  describe('handleTimeout', () => {
    it('should set task status to timeout', async () => {
      const task = createMockTask('task-1');
      store.create(task);
      
      await executor.handleTimeout('task-1');
      
      const updatedTask = store.get('task-1');
      expect(updatedTask?.status).toBe('timeout');
    });
  });

  describe('cancelTask', () => {
    it('should cancel pending task', async () => {
      const task = createMockTask('task-1');
      store.create(task);
      
      const result = await executor.cancelTask('task-1');
      
      expect(result).toBe(true);
      const updatedTask = store.get('task-1');
      expect(updatedTask?.status).toBe('cancelled');
    });
  });

  describe('start/stop', () => {
    it('should start and stop executor', () => {
      expect(executor.isExecutorRunning()).toBe(false);
      
      executor.start();
      expect(executor.isExecutorRunning()).toBe(true);
      
      executor.stop();
      expect(executor.isExecutorRunning()).toBe(false);
    });
  });
});
