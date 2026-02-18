"use client";

import { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Timeline } from "./timeline";
import type { TimelineNode } from "@/lib/types";

interface ScrollableTimelineProps {
  nodes: TimelineNode[];
  onTerminalClick?: () => void;
  autoScrollToLatest?: boolean;
  className?: string;
}

/**
 * 可滚动时间轴容器组件
 * 包装Timeline组件，提供滚动功能和自动滚动到最新节点
 */
export function ScrollableTimeline({
  nodes,
  onTerminalClick,
  autoScrollToLatest = true,
  className,
}: ScrollableTimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // 当节点数量变化时，自动滚动到底部
  useEffect(() => {
    if (autoScrollToLatest && bottomRef.current) {
      bottomRef.current.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [nodes.length, autoScrollToLatest]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex-1 overflow-y-auto scroll-smooth",
        // 自定义滚动条样式
        "scrollbar-thin scrollbar-track-transparent scrollbar-thumb-muted-foreground/20 hover:scrollbar-thumb-muted-foreground/30",
        className
      )}
    >
      <div className="w-full max-w-3xl mx-auto px-6 py-8">
        {/* 分析进度标题 */}
        {nodes.length > 0 && (
          <div className="mb-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
            <span className="rounded-full bg-muted px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              分析进度
            </span>
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
          </div>
        )}

        {/* 时间轴 */}
        <Timeline nodes={nodes} onTerminalClick={onTerminalClick} />

        {/* 底部锚点，用于自动滚动 */}
        <div ref={bottomRef} className="h-4" />
      </div>
    </div>
  );
}
