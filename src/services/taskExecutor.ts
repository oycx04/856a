/**
 * 任务执行器
 * 协调种子层和检测模块的执行，更新任务进度，处理超时和错误
 * 支持三种检测模式：综合雷达、实物图、线条图
 * 
 * Requirements: 12.2, 12.5, 12.6, 12.7, 2.1, 2.2, 2.3, 2.4, 2.5
 */

import { DetectionTask, TaskProgress, ModuleType, AggregatedResult, RiskLevel, SeedResult, ModuleResult, PlatformType, CrawlingUrl, AiThinking } from '../models/types';
import { TaskStore, taskStore } from './taskStore';
import { TaskQueue, taskQueue } from './taskQueue';
import { config } from '../config';
import { seedLayer } from './seedLayer';
import { radarModule, RadarResult } from '../modules/radarModule';
import { patentModule } from '../modules/patentModule';
import { trademarkModule } from '../modules/trademarkModule';
import { policyModule } from '../modules/policyModule';
import { copyrightModule } from '../modules/copyrightModule';
import { resultAggregator } from './resultAggregator';
import {
  PatentDetectionResponse,
  GraphicTrademarkDetectionResponse,
  PolicyDetectionResponse,
  CopyrightDetectionResponse,
  InventionPatentDetectionResponse,
  TextTrademarkDetectionResponse,
} from '../models/responses';

export interface ExecutorOptions {
  maxConcurrent?: number;
  timeoutMs?: number;
}

export class TaskExecutor {
  private store: TaskStore;
  private queue: TaskQueue;
  private isRunning: boolean = false;
  private activeTaskCount: number = 0;
  private maxConcurrent: number;
  private timeoutMs: number;
  private processingLoop: NodeJS.Timeout | null = null;

  constructor(
    store: TaskStore = taskStore,
    queue: TaskQueue = taskQueue,
    options: ExecutorOptions = {}
  ) {
    this.store = store;
    this.queue = queue;
    this.maxConcurrent = options.maxConcurrent || config.task.maxConcurrent;
    this.timeoutMs = options.timeoutMs || config.task.timeoutMs;
  }

  /**
   * Start the task executor processing loop
   */
  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.processQueue();
  }

  /**
   * Stop the task executor
   */
  stop(): void {
    this.isRunning = false;
    if (this.processingLoop) {
      clearTimeout(this.processingLoop);
      this.processingLoop = null;
    }
  }

  /**
   * Process tasks from the queue
   */
  private async processQueue(): Promise<void> {
    if (!this.isRunning) return;

    while (this.activeTaskCount < this.maxConcurrent) {
      const task = await this.queue.dequeue();
      if (!task) break;

      this.activeTaskCount++;
      this.executeTask(task).finally(() => {
        this.activeTaskCount--;
      });
    }

    this.processingLoop = setTimeout(() => this.processQueue(), 100);
  }

  /**
   * Execute a single task with timeout
   */
  private async executeTask(task: DetectionTask): Promise<void> {
    const timeoutPromise = new Promise<void>((_, reject) => {
      setTimeout(() => reject(new Error('Task timeout')), this.timeoutMs);
    });

    try {
      await Promise.race([
        this.execute(task),
        timeoutPromise,
      ]);
    } catch (error) {
      if (error instanceof Error && error.message === 'Task timeout') {
        await this.handleTimeout(task.id);
      } else {
        this.store.setError(task.id, {
          code: 'EXECUTION_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
  }

  /**
   * Execute detection task with real module calls
   */
  async execute(task: DetectionTask): Promise<AggregatedResult | null> {
    this.store.updateStatus(task.id, 'processing');
    
    await this.updateProgress(task.id, {
      percentage: 5,
      currentStep: 'initializing',
    });

    try {
      // Step 1: Seed Layer - Extract features
      await this.updateProgress(task.id, {
        percentage: 10,
        currentStep: 'seed_layer',
      });

      let seedResult: SeedResult;
      if (task.inputType === 'url') {
        seedResult = await seedLayer.processUrl(task.input as string, {
          cropRegion: task.cropRegion,  // 传递裁剪区域
        });
      } else {
        seedResult = await seedLayer.processImage(task.input as any, task.cropRegion);
      }

      if (seedResult.status === 'failed') {
        this.store.setError(task.id, {
          code: 'SEED_LAYER_ERROR',
          message: seedResult.errors?.join(', ') || 'Seed layer processing failed',
        });
        return null;
      }

      // Step 2: Execute detection modules based on mode
      const modules = this.getModulesForMode(task.mode);
      const moduleResults = new Map<string, PatentDetectionResponse | InventionPatentDetectionResponse | GraphicTrademarkDetectionResponse | TextTrademarkDetectionResponse | PolicyDetectionResponse | CopyrightDetectionResponse>();
      const moduleResultsForRadar = new Map<string, ModuleResult>();
      const completedModules: ModuleType[] = [];
      const platform = (seedResult.productInfo?.platform || 'unknown') as PlatformType;

      for (let i = 0; i < modules.length; i++) {
        const moduleType = modules[i];
        const progress = 20 + ((i + 1) / modules.length) * 60;
        
        // 获取当前模块的爬取 URL 列表
        const crawlingUrls = this.getCrawlingUrlsForModule(moduleType);
        
        // 设置 AI 思考过程
        const aiThinking: AiThinking = {
          model: 'gemini-2.0-flash',
          stage: 'analyzing',
          thought: this.getAiThinkingForModule(moduleType),
        };
        
        await this.updateProgress(task.id, {
          percentage: Math.round(progress),
          currentStep: moduleType,
          completedModules: [...completedModules],
          pendingModules: modules.slice(i + 1),
          crawlingUrls,
          aiThinking,
        });

        // Execute module
        const result = await this.executeModule(moduleType, seedResult, platform);
        
        // 更新爬取 URL 状态为完成，AI 思考完成
        const completedCrawlingUrls = crawlingUrls.map(url => ({
          ...url,
          status: 'completed' as const,
        }));
        
        await this.updateProgress(task.id, {
          crawlingUrls: completedCrawlingUrls,
          aiThinking: {
            ...aiThinking,
            stage: 'completed',
            output: this.getAiOutputForModule(moduleType, result),
          },
        });
        
        if (result) {
          moduleResults.set(moduleType, result);
          // 为雷达模块创建兼容的 ModuleResult
          moduleResultsForRadar.set(moduleType, this.convertToModuleResult(moduleType, result));
        }
        completedModules.push(moduleType);
      }

      // Step 3: Aggregate results
      await this.updateProgress(task.id, {
        percentage: 90,
        currentStep: 'aggregating',
      });

      // Get individual results with defaults
      const patentResult = (moduleResults.get('patent') as PatentDetectionResponse) || this.createDefaultPatentResult();
      const inventionPatentResult = moduleResults.get('invention_patent') as InventionPatentDetectionResponse | undefined;
      const trademarkResult = (moduleResults.get('trademark') as GraphicTrademarkDetectionResponse) || this.createDefaultTrademarkResult();
      const textTrademarkResult = moduleResults.get('text_trademark') as TextTrademarkDetectionResponse | undefined;
      const policyResult = (moduleResults.get('policy') as PolicyDetectionResponse) || this.createDefaultPolicyResult();
      const copyrightResult = (moduleResults.get('copyright') as CopyrightDetectionResponse) || this.createDefaultCopyrightResult();

      // Generate radar result
      const radarResult = await radarModule.analyze(seedResult, moduleResultsForRadar);

      // Aggregate all results (including new modules)
      const aggregatedResult = resultAggregator.aggregate(
        task.id,
        radarResult,
        patentResult,
        trademarkResult,
        policyResult,
        copyrightResult,
        task.result ? undefined : undefined, // Apply filters if needed
        inventionPatentResult,
        textTrademarkResult
      );

      // Step 4: Complete
      await this.updateProgress(task.id, {
        percentage: 100,
        currentStep: 'completed',
        completedModules: modules,
        pendingModules: [],
      });

      this.store.setResult(task.id, aggregatedResult);
      return aggregatedResult;

    } catch (error) {
      this.store.setError(task.id, {
        code: 'EXECUTION_ERROR',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
      return null;
    }
  }

  /**
   * Execute a single detection module
   * 返回各模块的检测响应，类型为各自的 Response 类型
   */
  private async executeModule(
    moduleType: ModuleType,
    seedResult: SeedResult,
    platform: PlatformType
  ): Promise<PatentDetectionResponse | InventionPatentDetectionResponse | GraphicTrademarkDetectionResponse | TextTrademarkDetectionResponse | PolicyDetectionResponse | CopyrightDetectionResponse | null> {
    try {
      switch (moduleType) {
        case 'patent':
          return await patentModule.analyze(seedResult);
        case 'invention_patent':
          // 发明专利使用同一个模块，但返回发明专利格式
          return await patentModule.analyzeInvention(seedResult);
        case 'trademark':
          return await trademarkModule.analyze(seedResult);
        case 'text_trademark':
          // 文本商标使用同一个模块，但返回文本商标格式
          return await trademarkModule.analyzeText(seedResult);
        case 'policy':
          return await policyModule.analyze(seedResult, platform);
        case 'copyright':
          return await copyrightModule.analyze(seedResult);
        case 'radar':
          // Radar is handled separately after all modules
          return null;
        default:
          return null;
      }
    } catch (error) {
      console.error(`Module ${moduleType} failed:`, error);
      return null;
    }
  }

  /**
   * Get modules to execute based on detection mode
   */
  private getModulesForMode(mode: string): ModuleType[] {
    switch (mode) {
      case 'radar':
        // 综合雷达：执行所有模块（包括发明专利和文本商标）
        return ['patent', 'invention_patent', 'trademark', 'text_trademark', 'policy', 'copyright'];
      case 'physical':
        // 实物图：优先视觉特征，跳过政策检测
        return ['patent', 'invention_patent', 'trademark', 'text_trademark', 'copyright'];
      case 'sketch':
        // 线条图：专注外观专利
        return ['patent', 'invention_patent'];
      default:
        return ['patent', 'invention_patent', 'trademark', 'text_trademark', 'policy', 'copyright'];
    }
  }

  /**
   * 获取模块对应的爬取 URL 列表
   * 与后端实际搜索的数据源保持一致
   */
  private getCrawlingUrlsForModule(moduleType: ModuleType): CrawlingUrl[] {
    const urlsByModule: Record<ModuleType, CrawlingUrl[]> = {
      patent: [
        { id: 'patent-google', url: 'https://patents.google.com/', title: 'Google Patents', status: 'crawling' },
        { id: 'patent-justia', url: 'https://patents.justia.com/', title: 'Justia Patents', status: 'crawling' },
        { id: 'patent-freepatents', url: 'https://www.freepatentsonline.com/', title: 'FreePatentsOnline', status: 'crawling' },
        { id: 'patent-lens', url: 'https://www.lens.org/', title: 'Lens.org', status: 'crawling' },
        { id: 'patent-espacenet', url: 'https://worldwide.espacenet.com/', title: 'Espacenet EPO', status: 'crawling' },
        { id: 'patent-wipo', url: 'https://patentscope.wipo.int/', title: 'WIPO PATENTSCOPE', status: 'crawling' },
        { id: 'patent-patentguru', url: 'https://www.patentguru.com/', title: 'PatentGuru', status: 'crawling' },
        { id: 'patent-uspto', url: 'https://www.uspto.gov/', title: 'USPTO', status: 'crawling' },
        { id: 'patent-auspat', url: 'http://pericles.ipaustralia.gov.au/ols/auspat/', title: 'IP Australia AusPat', status: 'crawling' },
        { id: 'patent-jplatpat', url: 'https://www.j-platpat.inpit.go.jp/', title: 'J-PlatPat Japan', status: 'crawling' },
      ],
      invention_patent: [
        { id: 'inv-google', url: 'https://patents.google.com/', title: 'Google Patents (发明)', status: 'crawling' },
        { id: 'inv-justia', url: 'https://patents.justia.com/', title: 'Justia Patents (发明)', status: 'crawling' },
        { id: 'inv-uspto', url: 'https://www.uspto.gov/', title: 'USPTO (发明)', status: 'crawling' },
        { id: 'inv-wipo', url: 'https://patentscope.wipo.int/', title: 'WIPO PATENTSCOPE (发明)', status: 'crawling' },
        { id: 'inv-espacenet', url: 'https://worldwide.espacenet.com/', title: 'Espacenet EPO (发明)', status: 'crawling' },
        { id: 'inv-lens', url: 'https://www.lens.org/', title: 'Lens.org (发明)', status: 'crawling' },
        { id: 'inv-cnipa', url: 'https://pss-system.cponline.cnipa.gov.cn/', title: 'CNIPA 中国专利', status: 'crawling' },
        { id: 'inv-epo', url: 'https://www.epo.org/', title: 'EPO 欧洲专利局', status: 'crawling' },
        { id: 'inv-kipo', url: 'https://www.kipo.go.kr/', title: 'KIPO 韩国专利', status: 'crawling' },
        { id: 'inv-jpo', url: 'https://www.jpo.go.jp/', title: 'JPO 日本专利', status: 'crawling' },
      ],
      trademark: [
        { id: 'tm-trademarkia', url: 'https://www.trademarkia.com/', title: 'Trademarkia', status: 'crawling' },
        { id: 'tm-justia', url: 'https://trademarks.justia.com/', title: 'Justia Trademarks', status: 'crawling' },
        { id: 'tm-wipo', url: 'https://www3.wipo.int/branddb/en/', title: 'WIPO Global Brand Database', status: 'crawling' },
        { id: 'tm-elite', url: 'https://www.trademarkelite.com/', title: 'Trademark Elite', status: 'crawling' },
        { id: 'tm-gerben', url: 'https://www.gerbenlaw.com/trademarks/', title: 'Gerben Law', status: 'crawling' },
        { id: 'tm-euipo', url: 'https://euipo.europa.eu/eSearch/', title: 'EUIPO eSearch Plus', status: 'crawling' },
        { id: 'tm-cnipa', url: 'https://sbj.cnipa.gov.cn/', title: '中国商标网 CNIPA', status: 'crawling' },
        { id: 'tm-tmdn', url: 'https://www.tmdn.org/', title: 'TMview TMDN', status: 'crawling' },
        { id: 'tm-ipindia', url: 'https://ipindiaservices.gov.in/', title: 'IP India', status: 'crawling' },
        { id: 'tm-cipo', url: 'https://www.ic.gc.ca/app/opic-cipo/', title: 'CIPO Canada', status: 'crawling' },
      ],
      text_trademark: [
        { id: 'txt-trademarkia', url: 'https://www.trademarkia.com/', title: 'Trademarkia (文本)', status: 'crawling' },
        { id: 'txt-justia', url: 'https://trademarks.justia.com/', title: 'Justia Trademarks (文本)', status: 'crawling' },
        { id: 'txt-wipo', url: 'https://www3.wipo.int/branddb/en/', title: 'WIPO Global Brand (文本)', status: 'crawling' },
        { id: 'txt-uspto', url: 'https://tmsearch.uspto.gov/', title: 'USPTO TESS', status: 'crawling' },
        { id: 'txt-euipo', url: 'https://euipo.europa.eu/eSearch/', title: 'EUIPO eSearch (文本)', status: 'crawling' },
        { id: 'txt-cnipa', url: 'https://sbj.cnipa.gov.cn/', title: '中国商标网 (文本)', status: 'crawling' },
        { id: 'txt-tmdn', url: 'https://www.tmdn.org/', title: 'TMview TMDN (文本)', status: 'crawling' },
        { id: 'txt-ipindia', url: 'https://ipindiaservices.gov.in/', title: 'IP India (文本)', status: 'crawling' },
        { id: 'txt-cipo', url: 'https://www.ic.gc.ca/app/opic-cipo/', title: 'CIPO Canada (文本)', status: 'crawling' },
        { id: 'txt-jpo', url: 'https://www.j-platpat.inpit.go.jp/', title: 'J-PlatPat (文本)', status: 'crawling' },
      ],
      policy: [
        { id: 'policy-amazon', url: 'https://sellercentral.amazon.com/help', title: 'Amazon 卖家政策', status: 'crawling' },
        { id: 'policy-ebay', url: 'https://www.ebay.com/help/policies', title: 'eBay 政策中心', status: 'crawling' },
        { id: 'policy-walmart', url: 'https://seller.walmart.com/help', title: 'Walmart 卖家规则', status: 'crawling' },
        { id: 'policy-temu', url: 'https://seller.temu.com/help', title: 'Temu 卖家规则', status: 'crawling' },
        { id: 'policy-aliexpress', url: 'https://sell.aliexpress.com/help', title: '速卖通政策', status: 'crawling' },
        { id: 'policy-shopify', url: 'https://help.shopify.com/en/manual/your-account/legal', title: 'Shopify 法律政策', status: 'crawling' },
        { id: 'policy-etsy', url: 'https://www.etsy.com/legal/policy', title: 'Etsy 政策', status: 'crawling' },
        { id: 'policy-wish', url: 'https://merchant.wish.com/policy', title: 'Wish 商家政策', status: 'crawling' },
        { id: 'policy-mercado', url: 'https://www.mercadolibre.com/ayuda', title: 'MercadoLibre 政策', status: 'crawling' },
        { id: 'policy-lazada', url: 'https://sellercenter.lazada.com/help', title: 'Lazada 卖家中心', status: 'crawling' },
      ],
      copyright: [
        { id: 'cr-google', url: 'https://images.google.com/', title: 'Google 图片搜索', status: 'crawling' },
        { id: 'cr-tineye', url: 'https://tineye.com/', title: 'TinEye 反向搜索', status: 'crawling' },
        { id: 'cr-shutterstock', url: 'https://www.shutterstock.com/', title: 'Shutterstock 图库', status: 'crawling' },
        { id: 'cr-getty', url: 'https://www.gettyimages.com/', title: 'Getty Images', status: 'crawling' },
        { id: 'cr-adobe', url: 'https://stock.adobe.com/', title: 'Adobe Stock', status: 'crawling' },
        { id: 'cr-alamy', url: 'https://www.alamy.com/', title: 'Alamy', status: 'crawling' },
        { id: 'cr-123rf', url: 'https://www.123rf.com/', title: '123RF', status: 'crawling' },
        { id: 'cr-dreamstime', url: 'https://www.dreamstime.com/', title: 'Dreamstime', status: 'crawling' },
        { id: 'cr-istockphoto', url: 'https://www.istockphoto.com/', title: 'iStock', status: 'crawling' },
        { id: 'cr-pixabay', url: 'https://pixabay.com/', title: 'Pixabay', status: 'crawling' },
      ],
      radar: [],
    };
    return urlsByModule[moduleType] || [];
  }

  /**
   * 获取模块对应的 AI 思考过程描述
   */
  private getAiThinkingForModule(moduleType: ModuleType): string {
    const thinkingByModule: Record<ModuleType, string> = {
      patent: '正在分析产品视觉特征，提取外观设计元素，与专利数据库进行相似度比对...',
      invention_patent: '正在分析产品技术特征，提取发明要点，与发明专利数据库进行技术比对...',
      trademark: '正在识别产品Logo和品牌文字，检索商标注册数据库，分析潜在商标冲突...',
      text_trademark: '正在提取产品标题和描述中的关键词，检索文字商标数据库，分析文本侵权风险...',
      policy: '正在解析产品属性和分类，匹配各电商平台政策规则，评估合规风险...',
      copyright: '正在进行反向图片搜索，检测图片版权归属，分析潜在侵权风险...',
      radar: '正在汇总各模块检测结果，计算综合风险评分，生成风险雷达图...',
    };
    return thinkingByModule[moduleType] || '正在分析中...';
  }

  /**
   * 获取模块执行完成后的 AI 输出摘要
   */
  private getAiOutputForModule(
    moduleType: ModuleType,
    result: PatentDetectionResponse | InventionPatentDetectionResponse | GraphicTrademarkDetectionResponse | TextTrademarkDetectionResponse | PolicyDetectionResponse | CopyrightDetectionResponse | null
  ): string {
    if (!result) return '模块执行失败，未获取到结果';

    switch (moduleType) {
      case 'patent': {
        const patentRes = result as PatentDetectionResponse;
        const count = patentRes.data.results.length;
        const maxSim = Math.max(...patentRes.data.results.map(r => r.detail_view.visual_comparison.similarity_score), 0);
        return `发现 ${count} 项相关外观专利，最高相似度 ${maxSim}%`;
      }
      case 'invention_patent': {
        const invRes = result as InventionPatentDetectionResponse;
        const count = invRes.data.results.length;
        return `发现 ${count} 项相关发明专利`;
      }
      case 'trademark': {
        const tmRes = result as GraphicTrademarkDetectionResponse;
        const flagged = tmRes.data.results.filter(r => r.card_view.risk_tag.is_flagged).length;
        return `检测到 ${tmRes.data.results.length} 项相关图形商标，${flagged} 项存在风险`;
      }
      case 'text_trademark': {
        const txtRes = result as TextTrademarkDetectionResponse;
        const highRisk = txtRes.data.results.filter(r => r.risk_level === 'HIGH' || r.risk_level === 'CRITICAL').length;
        return `检测到 ${txtRes.data.results.length} 个关键词，${highRisk} 个高风险词`;
      }
      case 'policy': {
        const policyRes = result as PolicyDetectionResponse;
        const risks = policyRes.data.risk_features.length;
        return `识别出 ${risks} 项政策风险特征`;
      }
      case 'copyright': {
        const copyRes = result as CopyrightDetectionResponse;
        const similar = copyRes.data.analysis_report.similar_count;
        return `发现 ${similar} 个相似来源，风险等级: ${copyRes.data.analysis_report.risk_level}`;
      }
      default:
        return '分析完成';
    }
  }

  /**
   * Update task progress
   */
  async updateProgress(taskId: string, progress: Partial<TaskProgress>): Promise<void> {
    this.store.updateProgress(taskId, progress);
  }

  /**
   * Handle task timeout
   */
  async handleTimeout(taskId: string): Promise<void> {
    const task = this.store.get(taskId);
    if (!task) return;

    this.store.update(taskId, {
      status: 'timeout',
      error: {
        code: 'TASK_TIMEOUT',
        message: 'Task execution exceeded maximum time limit',
      },
    });
  }

  /**
   * Cancel a task
   */
  async cancelTask(taskId: string): Promise<boolean> {
    const task = this.store.cancelTask(taskId);
    return task?.status === 'cancelled';
  }

  /**
   * Get current active task count
   */
  getActiveTaskCount(): number {
    return this.activeTaskCount;
  }

  /**
   * Check if executor is running
   */
  isExecutorRunning(): boolean {
    return this.isRunning;
  }

  /**
   * 将模块响应转换为 ModuleResult 格式（供雷达模块使用）
   */
  private convertToModuleResult(
    moduleType: ModuleType,
    result: PatentDetectionResponse | InventionPatentDetectionResponse | GraphicTrademarkDetectionResponse | TextTrademarkDetectionResponse | PolicyDetectionResponse | CopyrightDetectionResponse
  ): ModuleResult {
    let riskScore = 0;
    let riskLevel: RiskLevel = 'safe';

    if (moduleType === 'patent') {
      const patentRes = result as PatentDetectionResponse;
      // 计算最高相似度作为风险分数
      const maxSimilarity = Math.max(
        ...patentRes.data.results.map(r => r.detail_view.visual_comparison.similarity_score),
        0
      );
      riskScore = maxSimilarity;
      riskLevel = maxSimilarity >= 70 ? 'high' : maxSimilarity >= 40 ? 'medium' : 'low';
    } else if (moduleType === 'invention_patent') {
      const invRes = result as InventionPatentDetectionResponse;
      // 发明专利默认中等风险
      riskScore = invRes.data.results.length > 0 ? 50 : 20;
      riskLevel = invRes.data.results.length > 0 ? 'medium' : 'safe';
    } else if (moduleType === 'trademark') {
      const tmRes = result as GraphicTrademarkDetectionResponse;
      const flaggedCount = tmRes.data.results.filter(r => r.card_view.risk_tag.is_flagged).length;
      riskScore = Math.min(flaggedCount * 20, 100);
      riskLevel = flaggedCount > 0 ? 'high' : 'safe';
    } else if (moduleType === 'text_trademark') {
      const txtRes = result as TextTrademarkDetectionResponse;
      const highRiskCount = txtRes.data.results.filter(r => r.risk_level === 'HIGH' || r.risk_level === 'CRITICAL').length;
      riskScore = Math.min(highRiskCount * 25, 100);
      riskLevel = highRiskCount > 0 ? 'high' : 'medium';
    } else if (moduleType === 'policy') {
      const policyRes = result as PolicyDetectionResponse;
      const criticalCount = policyRes.data.risk_features.filter(f => f.relevance_level === 'CRITICAL').length;
      const highCount = policyRes.data.risk_features.filter(f => f.relevance_level === 'HIGH').length;
      riskScore = Math.min(criticalCount * 30 + highCount * 15, 100);
      riskLevel = criticalCount > 0 ? 'high' : highCount > 0 ? 'medium' : 'safe';
    } else if (moduleType === 'copyright') {
      const copyRes = result as CopyrightDetectionResponse;
      const level = copyRes.data.analysis_report.risk_level;
      riskScore = level === 'CRITICAL' ? 85 : level === 'HIGH' ? 60 : level === 'MEDIUM' ? 40 : 20;
      riskLevel = level === 'CRITICAL' || level === 'HIGH' ? 'high' : level === 'MEDIUM' ? 'medium' : 'safe';
    }

    return {
      moduleType,
      status: 'success',
      riskLevel,
      riskScore,
    };
  }

  // Default result creators for when modules fail
  private createDefaultPatentResult(): PatentDetectionResponse {
    return {
      module: 'patent_detection',
      status: 'completed',
      data: {
        dashboard: {
          stats: { valid_count: 0, expired_count: 0 },
          filters: { loc_categories: [], jurisdictions: [] },
        },
        results: [],
      },
    };
  }

  private createDefaultTrademarkResult(): GraphicTrademarkDetectionResponse {
    return {
      module: 'graphic_trademark_detection',
      status: 'completed',
      data: {
        user_context: {
          original_image: '',
          crop_image: '',
          detected_text: '',
          detected_class: '',
          search_query_used: '',
        },
        filters: { status: [], nice_class: [], jurisdiction: [] },
        results: [],
      },
    };
  }

  private createDefaultPolicyResult(): PolicyDetectionResponse {
    return {
      module: 'policy_detection',
      status: 'completed',
      data: {
        user_context: {
          product_image: '',
          risk_badge: '低风险',
          product_title_en: '',
          product_desc_full: '',
        },
        risk_features: [],
        compliance_overview: { headers: [], rows: [] },
        violation_details: {},
      },
    };
  }

  private createDefaultCopyrightResult(): CopyrightDetectionResponse {
    return {
      module: 'copyright_detection',
      status: 'completed',
      data: {
        analysis_report: {
          ip_name: '',
          risk_level: 'LOW',
          summary_text: '',
          reference_links: [],
          similar_count: 0,
        },
        tabs: {
          active_tab: 'global_scan',
          ai_tro_match: {
            tab_label: '睿观AI检测',
            risk_label: '低风险',
            description: '',
            similar_items: [],
          },
          global_scan: {
            tab_label: '全网扫描 (0)',
            items: [],
          },
        },
      },
    };
  }
}

export const taskExecutor = new TaskExecutor();
