"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { InventionPatentResult } from "@/lib/types";
import { getCountryFlag } from "@/lib/types";
import { DrawerHeader } from "./shared/DrawerHeader";
import { Timeline, type TimelineEventItem } from "./shared/Timeline";
import { FieldList, type FieldItem } from "./shared/FieldList";
import { getStatusColor } from "./shared/StatusBadge";
import { SafeImage } from "../safe-image";
import { IconGlobe } from "../icons";

export interface InventionPatentDetailDrawerProps {
  /** 发明专利数据 */
  patent: InventionPatentResult;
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

type TabType = '摘要' | '权利要求' | '附图' | '说明书';

export function InventionPatentDetailDrawer({
  patent,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: InventionPatentDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabType>('摘要');
  const [expandedClaims, setExpandedClaims] = useState<number[]>([]);
  const [selectedDrawingIndex, setSelectedDrawingIndex] = useState(0);

  const { card_view, detail_view } = patent;
  const tabs: TabType[] = ['摘要', '权利要求', '附图', '说明书'];

  // 构建时间轴数据
  const timelineEvents: TimelineEventItem[] = detail_view?.timeline?.map(t => ({
    date: t.date,
    title: t.title,
    subInfo: t.sub_info,
    isHighlight: t.is_highlight,
    isFuture: t.is_future,
    status: t.status,
  })) || [];

  // 标签页数据
  const tabsData = detail_view?.tabs;
  const abstractData = tabsData?.abstract;
  const claimsData = tabsData?.claims || [];
  const drawingsData = tabsData?.drawings || [];
  const descriptionData = tabsData?.description_full_text || [];

  // 外部链接
  const links = detail_view?.links;

  // 状态徽章
  const statusBadge = detail_view?.header?.status_badge;

  // 切换权利要求展开状态
  const toggleClaim = (index: number) => {
    setExpandedClaims(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  // 渲染摘要标签页
  const renderAbstractTab = () => (
    <>
      {/* 摘要文本 */}
      {abstractData && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-3">摘要</h4>
          {abstractData.text_cn && (
            <p className="text-sm text-gray-700 leading-relaxed mb-3">
              {abstractData.text_cn}
            </p>
          )}
          {abstractData.text_en && (
            <p className="text-sm text-gray-500 leading-relaxed italic">
              {abstractData.text_en}
            </p>
          )}
        </div>
      )}

      {/* 摘要附图 */}
      {abstractData?.main_drawing && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-3">摘要附图</h4>
          <div className="aspect-video bg-white rounded-xl border border-gray-200 overflow-hidden">
            <SafeImage
              src={abstractData.main_drawing}
              alt="摘要附图"
              className="w-full h-full object-contain p-4"
              fallbackText="附图加载失败"
            />
          </div>
        </div>
      )}

      {/* 时间轴 */}
      <Timeline events={timelineEvents} title="专利时间轴" />

      {/* 外部链接 */}
      {links && (
        <div className="mt-6 flex gap-3">
          {links.source_url && (
            <a
              href={links.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 text-sm text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
            >
              <IconGlobe size={16} />
              查看原文
            </a>
          )}
          {links.pdf_url && (
            <a
              href={links.pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              下载PDF
            </a>
          )}
        </div>
      )}
    </>
  );

  // 渲染权利要求标签页
  const renderClaimsTab = () => (
    <div className="space-y-3">
      {claimsData.length > 0 ? (
        claimsData.map((claim) => {
          const isExpanded = expandedClaims.includes(claim.index);
          const isLongText = claim.text.length > 200;
          
          return (
            <div 
              key={claim.index}
              className="border border-gray-200 rounded-lg overflow-hidden"
            >
              <button
                type="button"
                onClick={() => isLongText && toggleClaim(claim.index)}
                className={cn(
                  "w-full text-left p-4",
                  isLongText && "cursor-pointer hover:bg-gray-50"
                )}
              >
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 text-xs font-medium flex items-center justify-center">
                    {claim.index}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className={cn(
                      "text-sm text-gray-700 leading-relaxed",
                      !isExpanded && isLongText && "line-clamp-3"
                    )}>
                      {claim.text}
                    </p>
                    {isLongText && (
                      <span className="text-xs text-indigo-600 mt-2 inline-block">
                        {isExpanded ? '收起' : '展开全文'}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </div>
          );
        })
      ) : (
        <div className="flex items-center justify-center h-48 text-gray-500">
          暂无权利要求数据
        </div>
      )}
    </div>
  );

  // 渲染附图标签页
  const renderDrawingsTab = () => (
    <div>
      {drawingsData.length > 0 ? (
        <>
          {/* 主图展示 */}
          <div className="mb-4">
            <div className="aspect-video bg-white rounded-xl border border-gray-200 overflow-hidden">
              <SafeImage
                src={drawingsData[selectedDrawingIndex] || "/placeholder.svg"}
                alt={`专利附图 ${selectedDrawingIndex + 1}`}
                className="w-full h-full object-contain p-4"
                fallbackText="附图加载失败"
              />
            </div>
            <p className="text-xs text-gray-500 text-center mt-2">
              图 {selectedDrawingIndex + 1} / {drawingsData.length}
            </p>
          </div>

          {/* 缩略图网格 */}
          <div className="grid grid-cols-4 gap-2">
            {drawingsData.map((drawing, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedDrawingIndex(idx)}
                className={cn(
                  "aspect-square rounded-lg border overflow-hidden transition-all",
                  selectedDrawingIndex === idx 
                    ? "border-indigo-500 ring-2 ring-indigo-200" 
                    : "border-gray-200 hover:border-gray-300"
                )}
              >
                <SafeImage
                  src={drawing}
                  alt={`缩略图 ${idx + 1}`}
                  className="w-full h-full object-contain p-1"
                />
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="flex items-center justify-center h-48 text-gray-500">
          暂无附图
        </div>
      )}
    </div>
  );

  // 渲染说明书标签页
  const renderDescriptionTab = () => (
    <div className="space-y-6">
      {descriptionData.length > 0 ? (
        descriptionData.map((section, idx) => (
          <div 
            key={idx}
            className={cn(
              "rounded-lg p-4",
              section.is_risk_highlight 
                ? "bg-red-50 border border-red-200" 
                : "bg-gray-50"
            )}
          >
            <h4 className={cn(
              "text-sm font-medium mb-2",
              section.is_risk_highlight ? "text-red-700" : "text-gray-900"
            )}>
              {section.section_title}
              {section.is_risk_highlight && (
                <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-600 text-xs rounded">
                  风险段落
                </span>
              )}
            </h4>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
              {section.content}
            </p>
            {section.is_risk_highlight && section.risk_reason && (
              <div className="mt-3 p-3 bg-red-100 rounded-lg">
                <p className="text-xs text-red-700">
                  <span className="font-medium">风险原因：</span>
                  {section.risk_reason}
                </p>
              </div>
            )}
          </div>
        ))
      ) : (
        <div className="flex items-center justify-center h-48 text-gray-500">
          暂无说明书内容
        </div>
      )}
    </div>
  );

  return (
    <div className="h-full flex flex-col bg-white border-l border-gray-200 animate-slide-in-right">
      {/* 头部 */}
      <DrawerHeader
        title={detail_view?.header?.title || card_view.title || '未知专利'}
        registrationNo={detail_view?.header?.patent_no || card_view.patent_no}
        statusBadge={statusBadge ? {
          label: statusBadge.label,
          color: getStatusColor(statusBadge.label),
        } : undefined}
        onClose={onClose}
        onPrev={onPrev}
        onNext={onNext}
        hasPrev={hasPrev}
        hasNext={hasNext}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab as TabType)}
      />

      {/* 内容区域 */}
      <div className="flex-1 overflow-auto p-5">
        {activeTab === '摘要' && renderAbstractTab()}
        {activeTab === '权利要求' && renderClaimsTab()}
        {activeTab === '附图' && renderDrawingsTab()}
        {activeTab === '说明书' && renderDescriptionTab()}
      </div>
    </div>
  );
}
