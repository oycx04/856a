"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

export interface FieldItem {
  /** 字段标签 */
  label: string;
  /** 字段值 */
  value: string;
  /** 是否可复制 */
  copyable?: boolean;
  /** 标签颜色 */
  tagColor?: 'green' | 'red' | 'orange' | 'yellow' | 'gray' | 'blue';
  /** 链接URL */
  linkUrl?: string;
  /** 是否为链接样式（不跳转） */
  isLink?: boolean;
}

export interface FieldListProps {
  /** 字段列表 */
  fields: FieldItem[];
  /** 标签宽度 */
  labelWidth?: string;
  /** 自定义类名 */
  className?: string;
}

const tagColorMap: Record<string, string> = {
  green: "bg-emerald-100 text-emerald-600",
  red: "bg-red-100 text-red-600",
  orange: "bg-amber-100 text-amber-600",
  yellow: "bg-yellow-100 text-yellow-600",
  gray: "bg-gray-100 text-gray-600",
  blue: "bg-blue-100 text-blue-600",
};

export function FieldList({ 
  fields, 
  labelWidth = "w-20",
  className 
}: FieldListProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  if (!fields || fields.length === 0) {
    return null;
  }

  return (
    <div className={cn("space-y-3 text-sm", className)}>
      {fields.map((field, idx) => (
        <div key={`${field.label}-${idx}`} className="flex gap-4">
          <span className={cn("text-gray-500 flex-shrink-0", labelWidth)}>
            {field.label}：
          </span>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {/* 值渲染 */}
            {field.tagColor ? (
              <span className={cn(
                "px-2 py-0.5 text-xs rounded",
                tagColorMap[field.tagColor] || tagColorMap.gray
              )}>
                {field.value}
              </span>
            ) : field.linkUrl ? (
              <a 
                href={field.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:underline truncate"
              >
                {field.value}
              </a>
            ) : field.isLink ? (
              <span className="text-indigo-600 hover:underline cursor-pointer truncate">
                {field.value}
              </span>
            ) : (
              <span className="text-gray-900 truncate">{field.value}</span>
            )}
            
            {/* 复制按钮 */}
            {field.copyable && (
              <button 
                type="button"
                onClick={() => handleCopy(field.value, field.label)}
                className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                title={copiedField === field.label ? "已复制" : "复制"}
              >
                {copiedField === field.label ? (
                  <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                )}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
