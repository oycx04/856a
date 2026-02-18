"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { TrademarkResult } from "@/lib/types";
import { DrawerHeader } from "./shared/DrawerHeader";
import { Timeline, type TimelineEventItem } from "./shared/Timeline";
import { FieldList, type FieldItem } from "./shared/FieldList";
import { getStatusColor } from "./shared/StatusBadge";
import { SafeImage } from "../safe-image";

export interface TrademarkDetailDrawerProps {
  /** 商标数据 */
  trademark: TrademarkResult;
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

type TabType = '详情' | '时间轴';

export function TrademarkDetailDrawer({
  trademark,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: TrademarkDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabType>('详情');

  const { card_view, detail_view } = trademark;
  const tabs: TabType[] = ['详情', '时间轴'];

  // 智能摘要
  const intelligentSummary = detail_view?.intelligent_summary;

  // 字段列表
  const fields = detail_view?.fields || [];

  // 构建时间轴数据
  const timelineEvents: TimelineEventItem[] = detail_view?.timeline?.map(t => ({
    date: t.date,
    title: t.title,
    subInfo: t.sub_info,
    isHighlight: t.is_highlight,
    isFuture: t.is_future,
    status: t.status,
  })) || [];

  // 转换字段数据
  const fieldItems: FieldItem[] = fields.map(f => ({
    label: f.label,
    value: f.value,
    copyable: f.copyable,
    tagColor: f.tag_color as FieldItem['tagColor'],
  }));

  // 如果没有字段数据，使用 card_view 中的基本信息
  const fallbackFields: FieldItem[] = [
    { label: '注册号', value: card_view.reg_no, copyable: true },
    { label: '所有人', value: card_view.owner, isLink: true },
    { label: '受理局', value: `${card_view.jurisdiction.flag} ${card_view.jurisdiction.name}` },
  ];

  const displayFields = fieldItems.length > 0 ? fieldItems : fallbackFields;

  // 状态徽章
  const riskTag = card_view.risk_tag;

  // 渲染详情标签页
  const renderDetailsTab = () => (
    <>
      {/* AI 智能摘要 */}
      {intelligentSummary && (
        <div className="mb-6 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
          <div className="flex items-center gap-2 text-indigo-600 mb-2">
            <span className="text-sm">✦</span>
            <span className="text-sm font-medium">智能摘要</span>
          </div>
          {intelligentSummary.status_text && (
            <p className="text-sm text-gray-700 mb-3">{intelligentSummary.status_text}</p>
          )}
          {intelligentSummary.items && intelligentSummary.items.length > 0 && (
            <div className="space-y-2">
              {intelligentSummary.items.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                  <span>{item.flag}</span>
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 商标图样 */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-900 mb-3">商标图样</h4>
        <div className="w-32 h-32 bg-gray-900 rounded-xl flex items-center justify-center overflow-hidden">
          {card_view.logo_url ? (
            <SafeImage 
              src={card_view.logo_url} 
              alt={card_view.brand_name}
              className="w-full h-full object-contain p-4"
              fallbackText={card_view.brand_name}
              fallbackClassName="text-white text-2xl font-bold"
            />
          ) : (
            <span className="text-white text-2xl font-bold">{card_view.brand_name}</span>
          )}
        </div>
      </div>

      {/* 商标信息 */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-900 mb-3">商标信息</h4>
        <FieldList fields={displayFields} labelWidth="w-20" />
      </div>
    </>
  );

  // 渲染时间轴标签页
  const renderTimelineTab = () => (
    <Timeline 
      events={timelineEvents} 
      title="商标时间轴" 
    />
  );

  return (
    <div className="h-full flex flex-col bg-white border-l border-gray-200 animate-slide-in-right">
      {/* 头部 */}
      <DrawerHeader
        title={detail_view?.header?.title || card_view.brand_name}
        registrationNo={card_view.reg_no}
        statusBadge={riskTag ? {
          label: riskTag.label,
          color: riskTag.is_flagged ? 'red' : 'green',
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
        {activeTab === '详情' && renderDetailsTab()}
        {activeTab === '时间轴' && renderTimelineTab()}
      </div>
    </div>
  );
}
