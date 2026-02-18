"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { TextTrademarkKeyword } from "@/lib/types";
import { DrawerHeader } from "./shared/DrawerHeader";
import { StatusBadge } from "./shared/StatusBadge";
import { IconClose } from "../icons";

export interface TextTrademarkDetailDrawerProps {
  /** 风险词数据 */
  keyword: TextTrademarkKeyword;
  /** 关闭回调 */
  onClose: () => void;
  /** 上一个回调 */
  onPrev: () => void;
  /** 下一个回调 */
  onNext: () => void;
  /** 是否有上一个 */
  hasPrev: boolean;
  /** 是否有下一个 */
  hasNext: boolean;
}

export function TextTrademarkDetailDrawer({
  keyword,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: TextTrademarkDetailDrawerProps) {
  const [expandedJurisdictions, setExpandedJurisdictions] = useState<string[]>([]);

  // 管辖区数据
  const jurisdictions = keyword.detail_view?.jurisdictions || [];

  // 切换管辖区展开状态
  const toggleJurisdiction = (regionCode: string) => {
    setExpandedJurisdictions(prev => 
      prev.includes(regionCode) 
        ? prev.filter(c => c !== regionCode)
        : [...prev, regionCode]
    );
  };

  // 风险等级颜色映射
  const riskColorMap: Record<string, 'red' | 'orange' | 'green'> = {
    HIGH: 'red',
    MEDIUM: 'orange',
    LOW: 'green',
  };

  // 如果没有管辖区数据，显示空状态
  if (jurisdictions.length === 0) {
    return (
      <div className="h-full flex flex-col bg-white border-l border-gray-200 animate-slide-in-right">
        <div className="flex-shrink-0 border-b border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold text-gray-900">风险词详情</h3>
              <StatusBadge 
                label={keyword.risk_label} 
                color={riskColorMap[keyword.risk_level] || 'gray'} 
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                disabled={!hasPrev}
                className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {"< 上一个"}
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={!hasNext}
                className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {"下一个 >"}
              </button>
              <button 
                type="button" 
                onClick={onClose} 
                className="p-1.5 hover:bg-gray-100 rounded-lg"
              >
                <IconClose size={18} className="text-gray-400" />
              </button>
            </div>
          </div>
          <p className="text-xl font-bold text-gray-900 mt-2">{keyword.keyword}</p>
        </div>
        <div className="flex-1 flex items-center justify-center p-5">
          <p className="text-gray-500">暂无详细信息</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white border-l border-gray-200 animate-slide-in-right">
      {/* 头部 */}
      <div className="flex-shrink-0 border-b border-gray-100 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-semibold text-gray-900">风险词详情</h3>
            <StatusBadge 
              label={keyword.risk_label} 
              color={riskColorMap[keyword.risk_level] || 'gray'} 
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              disabled={!hasPrev}
              className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {"< 上一个"}
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!hasNext}
              className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {"下一个 >"}
            </button>
            <button 
              type="button" 
              onClick={onClose} 
              className="p-1.5 hover:bg-gray-100 rounded-lg"
            >
              <IconClose size={18} className="text-gray-400" />
            </button>
          </div>
        </div>
        <p className="text-xl font-bold text-gray-900 mt-2">{keyword.keyword}</p>
        {keyword.ai_suggestion && (
          <p className="text-sm text-gray-500 mt-1">{keyword.ai_suggestion}</p>
        )}
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-auto p-5">
        {/* 管辖区列表 */}
        {jurisdictions.map((jurisdiction) => (
          <div key={jurisdiction.region_code} className="mb-4">
            {jurisdiction.rights.map((right, rIdx) => (
              <div 
                key={`${jurisdiction.region_code}-${rIdx}`} 
                className="mb-4 p-4 bg-gray-50 rounded-xl"
              >
                {/* 地区标题 */}
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-lg">{jurisdiction.flag}</span>
                  <span className="font-medium text-gray-900">{jurisdiction.region_name}</span>
                </div>

                {/* 权利信息 */}
                <div className="space-y-3 text-sm">
                  {/* 权利人 */}
                  <div className="flex gap-4">
                    <span className="text-gray-500 w-16 flex-shrink-0">权利人</span>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-900">{right.owner}</span>
                      {right.is_tro && (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-600 text-xs rounded font-medium">
                          TRO权利人
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 申请号 */}
                  {right.app_no && (
                    <div className="flex gap-4">
                      <span className="text-gray-500 w-16 flex-shrink-0">申请号</span>
                      <span className="text-gray-900">{right.app_no}</span>
                    </div>
                  )}

                  {/* 注册号 */}
                  <div className="flex gap-4">
                    <span className="text-gray-500 w-16 flex-shrink-0">注册号</span>
                    <span className="text-gray-900">{right.reg_no}</span>
                  </div>

                  {/* 状态 */}
                  <div className="flex gap-4">
                    <span className="text-gray-500 w-16 flex-shrink-0">状态</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-xs rounded">
                      {right.status}
                    </span>
                  </div>

                  {/* 尼斯分类 */}
                  {right.nice_classes && right.nice_classes.length > 0 && (
                    <div className="flex gap-4">
                      <span className="text-gray-500 w-16 flex-shrink-0">经营范围</span>
                      <div className="flex-1">
                        {right.nice_classes.map((niceClass, i) => (
                          <a
                            key={i}
                            href={`https://www.wipo.int/classifications/nice/nclpub/en/fr/?basic_numbers=show&class_number=${niceClass.code}&explanatory_notes=show&lang=en&menulang=en&mode=flat&notion=&pagination=no&version=20240101`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 hover:underline cursor-pointer block mb-1"
                          >
                            [{niceClass.code}] {niceClass.desc}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
