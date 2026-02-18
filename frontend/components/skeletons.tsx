"use client";

import { cn } from "@/lib/utils";
import { Skeleton } from "./ui/skeleton";

/**
 * 卡片骨架屏
 */
export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card overflow-hidden",
        className
      )}
    >
      {/* 图片区域 */}
      <Skeleton className="aspect-square w-full" />
      
      {/* 内容区域 */}
      <div className="p-3 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <div className="flex items-center gap-2 mt-2">
          <Skeleton className="w-6 h-6 rounded" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
    </div>
  );
}

/**
 * 卡片网格骨架屏
 */
export function CardGridSkeleton({
  count = 9,
  columns = 3,
  className,
}: {
  count?: number;
  columns?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("grid gap-4", className)}
      style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * 时间轴节点骨架屏
 */
export function TimelineNodeSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("relative pl-10", className)}>
      {/* 状态指示器 */}
      <Skeleton className="absolute left-2 top-2 w-7 h-7 rounded-full" />
      
      {/* 内容卡片 */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
        
        {/* 子节点 */}
        <div className="mt-3 space-y-2">
          <SubNodeSkeleton />
          <SubNodeSkeleton />
        </div>
      </div>
    </div>
  );
}

/**
 * 子节点骨架屏
 */
export function SubNodeSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg bg-muted/30 px-3 py-2",
        className
      )}
    >
      <Skeleton className="w-6 h-6 rounded-md flex-shrink-0" />
      <div className="flex-1 min-w-0 space-y-1">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-2 w-1/2" />
      </div>
      <Skeleton className="w-4 h-4 rounded flex-shrink-0" />
    </div>
  );
}

/**
 * 时间轴骨架屏
 */
export function TimelineSkeleton({
  count = 4,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <TimelineNodeSkeleton key={i} />
      ))}
    </div>
  );
}

/**
 * 详情面板骨架屏
 */
export function DetailPanelSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("p-5 space-y-6", className)}>
      {/* 头部 */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-8 w-8 rounded-lg" />
      </div>

      {/* AI摘要 */}
      <div className="p-4 bg-muted/30 rounded-xl space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>

      {/* 图片 */}
      <Skeleton className="aspect-square w-32 rounded-xl" />

      {/* 时间轴 */}
      <div className="space-y-4">
        <Skeleton className="h-4 w-24" />
        <div className="relative pl-4 border-l-2 border-muted space-y-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="relative">
              <Skeleton className="absolute -left-[13px] w-3 h-3 rounded-full" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>
      </div>

      {/* 字段列表 */}
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-4 w-16 flex-shrink-0" />
            <Skeleton className="h-4 flex-1" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 抽屉内容骨架屏
 */
export function DrawerContentSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-full", className)}>
      {/* 左侧筛选器 */}
      <div className="w-72 flex-shrink-0 border-r border-border p-4 space-y-6">
        <Skeleton className="aspect-square w-full rounded-xl" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-8" />
            </div>
          ))}
        </div>
      </div>

      {/* 右侧卡片网格 */}
      <div className="flex-1 p-4">
        <Skeleton className="h-12 w-full rounded-xl mb-4" />
        <CardGridSkeleton count={6} columns={3} />
      </div>
    </div>
  );
}
