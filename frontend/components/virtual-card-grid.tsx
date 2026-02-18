"use client";

import { useRef, useMemo } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@/lib/utils";

// 通用卡片项接口
export interface CardItem {
  id: string;
  [key: string]: unknown;
}

interface VirtualCardGridProps<T extends CardItem> {
  items: T[];
  columns?: number;
  rowHeight?: number;
  gap?: number;
  renderCard: (item: T, isSelected: boolean) => React.ReactNode;
  onCardClick?: (item: T) => void;
  selectedId?: string;
  className?: string;
  overscan?: number;
}

/**
 * 虚拟滚动卡片网格组件
 * 使用 @tanstack/react-virtual 实现高性能的大量卡片渲染
 */
export function VirtualCardGrid<T extends CardItem>({
  items,
  columns = 3,
  rowHeight = 280,
  gap = 16,
  renderCard,
  onCardClick,
  selectedId,
  className,
  overscan = 2,
}: VirtualCardGridProps<T>) {
  const parentRef = useRef<HTMLDivElement>(null);

  // 计算行数
  const rowCount = Math.ceil(items.length / columns);

  // 创建虚拟化器
  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight + gap,
    overscan,
  });

  // 获取虚拟行
  const virtualRows = rowVirtualizer.getVirtualItems();

  // 计算总高度
  const totalHeight = rowVirtualizer.getTotalSize();

  return (
    <div
      ref={parentRef}
      className={cn("h-full overflow-auto", className)}
    >
      <div
        style={{
          height: `${totalHeight}px`,
          width: "100%",
          position: "relative",
        }}
      >
        {virtualRows.map((virtualRow) => {
          const startIndex = virtualRow.index * columns;
          const rowItems = items.slice(startIndex, startIndex + columns);

          return (
            <div
              key={virtualRow.key}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: `${virtualRow.size - gap}px`,
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              <div
                className="grid h-full"
                style={{
                  gridTemplateColumns: `repeat(${columns}, 1fr)`,
                  gap: `${gap}px`,
                }}
              >
                {rowItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onCardClick?.(item)}
                    className="cursor-pointer"
                  >
                    {renderCard(item, item.id === selectedId)}
                  </div>
                ))}
                {/* 填充空白单元格以保持网格对齐 */}
                {rowItems.length < columns &&
                  Array.from({ length: columns - rowItems.length }).map((_, i) => (
                    <div key={`empty-${i}`} />
                  ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 响应式虚拟卡片网格
 * 根据容器宽度自动调整列数
 */
interface ResponsiveVirtualCardGridProps<T extends CardItem>
  extends Omit<VirtualCardGridProps<T>, "columns"> {
  minCardWidth?: number;
}

export function ResponsiveVirtualCardGrid<T extends CardItem>({
  minCardWidth = 200,
  ...props
}: ResponsiveVirtualCardGridProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // 计算列数（简化版，实际可以使用ResizeObserver）
  const columns = useMemo(() => {
    if (typeof window === "undefined") return 3;
    // 假设容器宽度约为视口宽度的60%
    const containerWidth = window.innerWidth * 0.6;
    return Math.max(1, Math.floor(containerWidth / minCardWidth));
  }, [minCardWidth]);

  return (
    <div ref={containerRef} className="h-full">
      <VirtualCardGrid {...props} columns={columns} />
    </div>
  );
}
