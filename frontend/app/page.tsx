"use client";

import { useState, useCallback, useEffect } from "react";
import { Sidebar } from "@/components/sidebar";
import { SearchInput } from "@/components/search-input";
import { ScrollableTimeline } from "@/components/scrollable-timeline";
import { BottomSearchBar } from "@/components/bottom-search-bar";
import { ResultDrawer } from "@/components/result-drawer";
import { ErrorBoundary } from "@/components/error-boundary";
import { taskService } from "@/lib/api/task-service";
import { useTaskPolling } from "@/hooks/use-task-polling";
import { showApiError, showSuccess } from "@/lib/api/toast-utils";
import type { DetectionSettings, TimelineNode, Block } from "@/lib/types";
import { DEFAULT_DETECTION_SETTINGS } from "@/lib/types";
import { IconRadar } from "@/components/icons";
import { ApiError } from "@/lib/api/errors";

type ViewMode = "initial" | "analysis";

export default function HomePage() {
  // 视图状态
  const [viewMode, setViewMode] = useState<ViewMode>("initial");
  
  // 设置状态
  const [settings, setSettings] = useState<DetectionSettings>(DEFAULT_DETECTION_SETTINGS);
  
  // 任务状态
  const [taskId, setTaskId] = useState<string | null>(null);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  
  // 时间轴状态
  const [timelineNodes, setTimelineNodes] = useState<TimelineNode[]>([]);
  
  // 抽屉状态
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  
  // 结果数据
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [overallRisk, setOverallRisk] = useState<string>("medium");
  const [riskScore, setRiskScore] = useState<number>(0);

  // 使用轮询Hook
  const { status, result, error, isPolling, retry } = useTaskPolling(taskId);

  // 重试当前任务
  const handleRetry = useCallback(() => {
    if (taskId) {
      retry();
      showSuccess("正在重试...");
    }
  }, [taskId, retry]);

  // 处理轮询结果
  useEffect(() => {
    if (status) {
      // 根据任务状态更新时间轴节点
      updateTimelineFromStatus(status);
    }
  }, [status]);

  // 处理检测结果
  useEffect(() => {
    if (result) {
      setBlocks(result.blocks);
      setOverallRisk(result.overallRisk);
      setRiskScore(result.riskScore);
      setAnalysisComplete(true);
      showSuccess("分析完成！点击查看详细报告");
    }
  }, [result]);

  // 处理轮询错误 - 支持重试
  useEffect(() => {
    if (error) {
      if (error instanceof ApiError && error.isRetryable()) {
        // 可重试错误，显示带重试按钮的 Toast
        showApiError(error, handleRetry);
      } else {
        showApiError(error);
      }
    }
  }, [error, handleRetry]);

  // 根据任务状态更新时间轴
  const updateTimelineFromStatus = (taskStatus: typeof status) => {
    if (!taskStatus) return;

    const { progress } = taskStatus;
    const newNodes: TimelineNode[] = [];

    // 添加已完成的模块节点
    progress.completedModules.forEach((module, index) => {
      newNodes.push({
        id: `node-${module}`,
        title: getModuleTitle(module),
        description: getModuleDescription(module),
        status: "completed",
        timestamp: formatTimestamp(index * 5),
        subNodes: getModuleSubNodes(module),
      });
    });

    // 添加当前处理中的模块
    if (progress.currentStep && progress.currentStep !== "completed") {
      // 使用真实的爬取 URL 数据（如果有的话），限制只显示前5个
      const crawlingSubNodes = (progress.crawlingUrls?.slice(0, 5).map(crawlUrl => ({
        id: crawlUrl.id,
        url: crawlUrl.url,
        title: crawlUrl.title,
        favicon: crawlUrl.favicon,
        status: crawlUrl.status,
      })) || getModuleSubNodes(progress.currentStep)).slice(0, 5);

      newNodes.push({
        id: `node-${progress.currentStep}`,
        title: getModuleTitle(progress.currentStep),
        description: getModuleDescription(progress.currentStep),
        status: "processing",
        subNodes: crawlingSubNodes,
        aiThinking: progress.aiThinking, // 传递 AI 思考过程
      });
    }

    // 如果任务完成，添加终端节点
    if (taskStatus.status === "completed") {
      newNodes.push({
        id: "node-terminal",
        title: "分析完成",
        description: "点击查看综合风险报告",
        status: "completed",
        timestamp: formatTimestamp(progress.completedModules.length * 5 + 5),
        isTerminal: true,
      });
    }

    setTimelineNodes(newNodes);
  };

  // 新建对话
  const handleNewConversation = () => {
    setViewMode("initial");
    setTaskId(null);
    setTimelineNodes([]);
    setIsDrawerOpen(false);
    setAnalysisComplete(false);
    setBlocks([]);
  };

  // 处理搜索
  const handleSearch = async (url: string) => {
    console.log("[Search] Starting analysis for URL:", url);
    
    // 切换到分析视图
    setViewMode("analysis");
    setTimelineNodes([]);
    setAnalysisComplete(false);
    setIsCreatingTask(true);

    try {
      // 创建任务
      const response = await taskService.createTaskFromSettings(url, settings);
      setTaskId(response.taskId);
      showSuccess("任务已创建，正在分析中...");
    } catch (err) {
      console.error("[Search] Task creation failed:", err);
      
      if (err instanceof ApiError) {
        // 根据错误类型显示不同的提示
        if (err.code === 'INVALID_URL') {
          showApiError(err);
          setViewMode("initial"); // 返回初始视图让用户修改URL
        } else {
          // 显示错误，不使用 mock 数据
          showApiError(err);
          setViewMode("initial"); // 返回初始视图
        }
      } else {
        showApiError(err);
        setViewMode("initial"); // 返回初始视图
      }
    } finally {
      setIsCreatingTask(false);
    }
  };

  // 点击终端节点
  const handleTerminalClick = () => {
    if (analysisComplete) {
      setIsDrawerOpen(true);
    }
  };

  const isLoading = isCreatingTask || isPolling;

  return (
    <ErrorBoundary>
      <div className="flex h-screen overflow-hidden bg-background">
        {/* 左侧导航栏 */}
        <Sidebar onNewConversation={handleNewConversation} />

        {/* 主内容区域 */}
        <main className="flex flex-1 flex-col overflow-hidden relative">
          {viewMode === "initial" ? (
            /* 初始状态 - 搜索栏居中 */
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
              <div className="mb-10 text-center">
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 shadow-lg shadow-primary/10">
                  <IconRadar size={40} className="text-primary" />
                </div>
                <h1 className="text-3xl font-bold text-foreground">
                  合规检测引擎
                </h1>
                <p className="mx-auto mt-3 max-w-lg text-base text-muted-foreground">
                  输入商品链接，智能分析专利、商标、政策等合规风险
                </p>
              </div>

              <SearchInput
                onSearch={handleSearch}
                settings={settings}
                onSettingsChange={setSettings}
                isLoading={isLoading}
              />

              {/* 快速提示 */}
              <div className="mt-10 grid max-w-xl gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card p-5 transition-all duration-300 hover:shadow-md hover:border-primary/20 cursor-pointer">
                  <h3 className="text-sm font-semibold text-foreground">
                    支持平台
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    亚马逊、eBay、沃尔玛、速卖通、Shopify
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5 transition-all duration-300 hover:shadow-md hover:border-primary/20 cursor-pointer">
                  <h3 className="text-sm font-semibold text-foreground">
                    检测模块
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    专利、商标、政策、版权、TRO情报
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* 分析状态 - 时间轴 + 底部搜索栏 */
            <div className="flex flex-1 flex-col overflow-hidden">
              {/* 可滚动时间轴区域 */}
              <ScrollableTimeline
                nodes={timelineNodes}
                onTerminalClick={handleTerminalClick}
                autoScrollToLatest={true}
                className="pb-24" // 为底部搜索栏留出空间
              />

              {/* 底部固定搜索栏 */}
              <BottomSearchBar
                onSearch={handleSearch}
                settings={settings}
                onSettingsChange={setSettings}
                isLoading={isLoading}
              />
            </div>
          )}
        </main>

        {/* 结果抽屉 */}
        <ResultDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          blocks={blocks}
          overallRisk={overallRisk}
          riskScore={riskScore}
        />
      </div>
    </ErrorBoundary>
  );
}

// 辅助函数
function getModuleTitle(module: string): string {
  const titles: Record<string, string> = {
    seed: "初始化分析",
    scrape: "抓取商品数据",
    tro: "TRO 威胁情报",
    patent: "外观专利分析",
    invention_patent: "发明专利分析",
    trademark: "商标检测",
    policy: "政策合规检查",
    copyright: "版权扫描",
    radar: "综合雷达评估",
  };
  return titles[module] || module;
}

function getModuleDescription(module: string): string {
  const descriptions: Record<string, string> = {
    seed: "解析商品链接并提取元数据",
    scrape: "提取图片、标题和描述信息",
    tro: "扫描TRO数据库检测品牌风险",
    patent: "将视觉特征与专利数据库进行比对",
    invention_patent: "分析技术特征与发明专利的相似性",
    trademark: "分析Logo和文字是否存在商标冲突",
    policy: "验证是否符合电商平台政策",
    copyright: "反向图片搜索检测版权问题",
    radar: "汇总所有检测结果生成风险评估",
  };
  return descriptions[module] || "";
}

function getModuleSubNodes(module: string) {
  const subNodes: Record<string, Array<{ id: string; url: string; title: string; status: "completed" | "crawling" }>> = {
    patent: [
      { id: "sub-patent-1", url: "https://patents.google.com/", title: "Google Patents", status: "completed" },
      { id: "sub-patent-2", url: "https://patents.justia.com/", title: "Justia Patents", status: "completed" },
      { id: "sub-patent-3", url: "https://www.freepatentsonline.com/", title: "FreePatentsOnline", status: "completed" },
      { id: "sub-patent-4", url: "https://www.lens.org/", title: "Lens.org", status: "completed" },
      { id: "sub-patent-5", url: "https://worldwide.espacenet.com/", title: "Espacenet EPO", status: "completed" },
    ],
    trademark: [
      { id: "sub-tm-1", url: "https://www.trademarkia.com/", title: "Trademarkia", status: "completed" },
      { id: "sub-tm-2", url: "https://trademarks.justia.com/", title: "Justia Trademarks", status: "completed" },
      { id: "sub-tm-3", url: "https://www3.wipo.int/branddb/en/", title: "WIPO Global Brand", status: "completed" },
      { id: "sub-tm-4", url: "https://euipo.europa.eu/eSearch/", title: "EUIPO eSearch", status: "completed" },
      { id: "sub-tm-5", url: "https://sbj.cnipa.gov.cn/", title: "中国商标网", status: "completed" },
    ],
    policy: [
      { id: "sub-policy-1", url: "https://sellercentral.amazon.com/help", title: "Amazon 卖家政策", status: "completed" },
      { id: "sub-policy-2", url: "https://www.ebay.com/help/policies", title: "eBay 政策中心", status: "completed" },
      { id: "sub-policy-3", url: "https://seller.walmart.com/help", title: "Walmart 卖家规则", status: "completed" },
      { id: "sub-policy-4", url: "https://seller.temu.com/help", title: "Temu 卖家规则", status: "completed" },
      { id: "sub-policy-5", url: "https://sell.aliexpress.com/help", title: "速卖通政策", status: "completed" },
    ],
    copyright: [
      { id: "sub-cr-1", url: "https://images.google.com/", title: "Google 图片搜索", status: "completed" },
      { id: "sub-cr-2", url: "https://tineye.com/", title: "TinEye 反向搜索", status: "completed" },
      { id: "sub-cr-3", url: "https://www.shutterstock.com/", title: "Shutterstock 图库", status: "completed" },
      { id: "sub-cr-4", url: "https://www.gettyimages.com/", title: "Getty Images", status: "completed" },
      { id: "sub-cr-5", url: "https://stock.adobe.com/", title: "Adobe Stock", status: "completed" },
    ],
  };
  return subNodes[module] || [];
}

function formatTimestamp(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:00`;
}
