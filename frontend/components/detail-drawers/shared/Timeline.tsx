"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface TimelineEventItem {
  /** 日期 */
  date: string;
  /** 标题 */
  title: string;
  /** 附加信息 */
  subInfo?: string;
  /** 是否高亮 */
  isHighlight?: boolean;
  /** 是否为未来日期 */
  isFuture?: boolean;
  /** 状态 */
  status?: 'completed' | 'current' | 'future';
}

export interface TimelineProps {
  /** 时间轴事件列表 */
  events: TimelineEventItem[];
  /** 标题 */
  title?: string;
  /** 是否显示信息图标 */
  showInfoIcon?: boolean;
  /** 自定义类名 */
  className?: string;
}

export function Timeline({ 
  events, 
  title, 
  showInfoIcon = true,
  className 
}: TimelineProps) {
  if (!events || events.length === 0) {
    return null;
  }

  // 按日期降序排列（最新在前）
  const sortedEvents = [...events].sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    // 如果日期无效，保持原顺序
    if (isNaN(dateA) || isNaN(dateB)) return 0;
    return dateB - dateA;
  });

  return (
    <div className={cn("mb-6", className)}>
      {title && (
        <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
          {title}
          {showInfoIcon && (
            <span className="text-gray-400 text-xs cursor-help" title="时间轴显示关键日期节点">ⓘ</span>
          )}
        </h4>
      )}
      <div className="relative pl-4 border-l-2 border-gray-200 space-y-5">
        {sortedEvents.map((event, idx) => {
          const isFuture = event.isFuture || event.status === 'future';
          const isHighlight = event.isHighlight || event.status === 'current';
          
          return (
            <div key={`${event.date}-${idx}`} className="relative">
              {/* 时间轴节点 */}
              <span 
                className={cn(
                  "absolute -left-[21px] w-3 h-3 rounded-full",
                  isHighlight ? "bg-indigo-500 ring-2 ring-indigo-200" :
                  isFuture ? "bg-gray-300" : "bg-indigo-400"
                )} 
              />
              <div>
                {/* 日期和标题 */}
                <p className={cn(
                  "text-sm",
                  isHighlight ? "font-semibold text-indigo-600" :
                  isFuture ? "text-gray-500" : "font-medium text-gray-900"
                )}>
                  {event.date} {event.title}
                </p>
                {/* 附加信息 */}
                {event.subInfo && (
                  <p className="text-xs text-gray-500 mt-0.5">{event.subInfo}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 从专利/商标数据构建时间轴事件
 */
export function buildTimelineFromData(data: {
  申请日期?: string;
  公开日期?: string;
  授权日期?: string;
  到期日期?: string;
  申请号?: string;
  公开号?: string;
}): TimelineEventItem[] {
  const events: TimelineEventItem[] = [];
  
  if (data.到期日期) {
    events.push({
      date: data.到期日期,
      title: "预估到期日",
      isFuture: true,
      status: 'future',
    });
  }
  
  if (data.授权日期) {
    events.push({
      date: data.授权日期,
      title: "授权日",
      status: 'completed',
    });
  }
  
  if (data.公开日期) {
    events.push({
      date: data.公开日期,
      title: "公开（公告）日",
      subInfo: data.公开号 ? `公开(公告)号：${data.公开号}` : undefined,
      status: 'completed',
    });
  }
  
  if (data.申请日期) {
    events.push({
      date: data.申请日期,
      title: "申请日",
      subInfo: data.申请号 ? `申请号：${data.申请号}` : undefined,
      status: 'completed',
    });
  }
  
  return events.filter(e => e.date);
}
