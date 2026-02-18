"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { IconClose } from "../../icons";

export interface DrawerHeaderProps {
  /** 主标题 */
  title: string;
  /** 副标题 */
  subtitle?: string;
  /** 注册号/专利号 */
  registrationNo?: string;
  /** 状态徽章 */
  statusBadge?: {
    label: string;
    color: 'green' | 'red' | 'orange' | 'yellow' | 'gray' | 'blue';
  };
  /** 关闭回调 */
  onClose: () => void;
  /** 上一个回调 */
  onPrev?: () => void;
  /** 下一个回调 */
  onNext?: () => void;
  /** 是否有上一个 */
  hasPrev?: boolean;
  /** 是否有下一个 */
  hasNext?: boolean;
  /** 标签页配置 */
  tabs?: string[];
  /** 当前激活的标签页 */
  activeTab?: string;
  /** 标签页切换回调 */
  onTabChange?: (tab: string) => void;
}

const statusColorMap: Record<string, string> = {
  green: "bg-emerald-100 text-emerald-600",
  red: "bg-red-100 text-red-600",
  orange: "bg-amber-100 text-amber-600",
  yellow: "bg-yellow-100 text-yellow-600",
  gray: "bg-gray-100 text-gray-600",
  blue: "bg-blue-100 text-blue-600",
};

export function DrawerHeader({
  title,
  subtitle,
  registrationNo,
  statusBadge,
  onClose,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
  tabs,
  activeTab,
  onTabChange,
}: DrawerHeaderProps) {
  return (
    <div className="flex-shrink-0 border-b border-gray-100 p-4">
      {/* 顶部行：注册号 + 状态 + 导航 */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {registrationNo && (
            <span className="font-mono text-sm text-gray-900">{registrationNo}</span>
          )}
          {statusBadge && (
            <span className={cn(
              "px-2 py-0.5 rounded text-xs font-medium",
              statusColorMap[statusBadge.color] || statusColorMap.gray
            )}>
              {statusBadge.label}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {onPrev && (
            <button
              type="button"
              onClick={onPrev}
              disabled={!hasPrev}
              className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="上一个"
            >
              {"< 上一个"}
            </button>
          )}
          {onNext && (
            <button
              type="button"
              onClick={onNext}
              disabled={!hasNext}
              className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="下一个"
            >
              {"下一个 >"}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="关闭"
          >
            <IconClose size={18} className="text-gray-400" />
          </button>
        </div>
      </div>
      
      {/* 标题 */}
      <h3 className="text-base font-semibold text-gray-900 mb-1 leading-tight">
        {title}
      </h3>
      
      {/* 副标题 */}
      {subtitle && (
        <p className="text-sm text-gray-500 mb-4">{subtitle}</p>
      )}
      
      {/* 标签页 */}
      {tabs && tabs.length > 0 && (
        <div className="flex gap-6 border-b border-gray-100 -mb-4 mt-4">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => onTabChange?.(tab)}
              className={cn(
                "pb-3 text-sm font-medium transition-colors relative",
                activeTab === tab 
                  ? "text-indigo-600" 
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              {tab}
              {activeTab === tab && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
