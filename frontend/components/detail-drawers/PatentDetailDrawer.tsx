"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import type { PatentResult } from "@/lib/types";
import { getCountryFlag } from "@/lib/types";
import { DrawerHeader } from "./shared/DrawerHeader";
import { VisualComparison } from "./shared/VisualComparison";
import { Timeline, type TimelineEventItem } from "./shared/Timeline";
import { FieldList, type FieldItem } from "./shared/FieldList";
import { StatusBadge, getStatusColor } from "./shared/StatusBadge";
import { SafeImage } from "../safe-image";

export interface PatentDetailDrawerProps {
  /** 专利数据 */
  patent: PatentResult;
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

type TabType = '摘要' | '附图' | '说明书';

export function PatentDetailDrawer({
  patent,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: PatentDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabType>('摘要');
  const [selectedDrawingIndex, setSelectedDrawingIndex] = useState(0);

  const { card_view, detail_view } = patent;
  const tabs: TabType[] = ['摘要', '附图', '说明书'];

  // 构建时间轴数据
  const timelineEvents: TimelineEventItem[] = detail_view?.timeline?.map(t => ({
    date: t.date,
    title: t.title,
    subInfo: t.sub_info,
    isHighlight: t.is_highlight,
    isFuture: t.is_future,
    status: t.status,
  })) || [];

  // 视觉对比数据
  const visualComparison = detail_view?.visual_comparison;

  // 分类信息
  const classificationInfo = detail_view?.classification_info;

  // 相关人信息
  const people = detail_view?.people;

  // 所有图纸
  const allDrawings = detail_view?.all_drawings || [];

  // 状态徽章
  const statusBadge = detail_view?.status_badge;

  // 构建分类信息字段
  const classificationFields: FieldItem[] = [
    { label: '专利类型', value: classificationInfo?.type || '外观设计' },
    { label: '受理局', value: `${getCountryFlag(card_view.country_code)} ${card_view.country_name}` },
    { label: '分类号', value: classificationInfo?.class_code || '未知', copyable: true },
  ];

  if (classificationInfo?.class_desc) {
    classificationFields.push({ label: '分类描述', value: classificationInfo.class_desc });
  }

  // 构建相关人字段
  const peopleFields: FieldItem[] = [];
  if (people?.assignee?.length) {
    peopleFields.push({ label: '权利人', value: people.assignee.join(', '), isLink: true });
  }
  if (people?.applicant?.length) {
    peopleFields.push({ label: '申请人', value: people.applicant.join(', ') });
  }

  // 渲染摘要标签页
  const renderSummaryTab = () => (
    <>
      {/* AI 智能总结 */}
      <div className="mb-6 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
        <div className="flex items-center gap-2 text-indigo-600 mb-2">
          <span className="text-sm">✦</span>
          <span className="text-sm font-medium">智能总结</span>
        </div>
        <p className="text-sm text-gray-700 leading-relaxed">
          该专利由 <span className="text-indigo-600 font-medium">{people?.assignee?.[0] || '未知权利人'}</span> 提交申请，
          目前状态为<span className="font-medium">{statusBadge?.label || '未知'}</span>。
          {visualComparison && (
            <>与您的产品相似度为 <span className="text-red-500 font-medium">{visualComparison.similarity_score}%</span>，建议进一步核实。</>
          )}
        </p>
      </div>

      {/* 视觉对比 */}
      {visualComparison && (
        <VisualComparison
          leftImage={visualComparison.user_upload_crop}
          leftLabel="用户上传"
          rightImage={visualComparison.patent_drawing}
          rightLabel="专利图纸"
          similarityScore={visualComparison.similarity_score}
        />
      )}

      {/* 时间轴 */}
      <Timeline events={timelineEvents} title="专利时间轴" />

      {/* 分类信息 */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-900 mb-3">分类号</h4>
        <FieldList fields={classificationFields} labelWidth="w-24" />
      </div>

      {/* 相关人 */}
      {peopleFields.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3">相关人</h4>
          <FieldList fields={peopleFields} labelWidth="w-16" />
        </div>
      )}
    </>
  );

  // 渲染附图标签页
  const renderDrawingsTab = () => (
    <div>
      {allDrawings.length > 0 ? (
        <>
          {/* 主图展示 */}
          <div className="mb-4">
            <div className="aspect-square bg-white rounded-xl border border-gray-200 overflow-hidden">
              <SafeImage
                src={allDrawings[selectedDrawingIndex] || "/placeholder.svg"}
                alt={`专利图纸 ${selectedDrawingIndex + 1}`}
                className="w-full h-full object-contain p-4"
                fallbackText="图纸加载失败"
              />
            </div>
            <p className="text-xs text-gray-500 text-center mt-2">
              图 {selectedDrawingIndex + 1} / {allDrawings.length}
            </p>
          </div>

          {/* 缩略图网格 */}
          <div className="grid grid-cols-4 gap-2">
            {allDrawings.map((drawing, idx) => (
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
    <div className="text-sm text-gray-700 leading-relaxed">
      <p className="text-gray-500 text-center py-8">
        说明书内容暂未提供
      </p>
    </div>
  );

  return (
    <div className="h-full flex flex-col bg-white border-l border-gray-200 animate-slide-in-right">
      {/* 头部 */}
      <DrawerHeader
        title={card_view.title_cn || card_view.title_en || '未知专利'}
        subtitle={card_view.title_en}
        registrationNo={card_view.patent_no}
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
        {activeTab === '摘要' && renderSummaryTab()}
        {activeTab === '附图' && renderDrawingsTab()}
        {activeTab === '说明书' && renderDescriptionTab()}
      </div>
    </div>
  );
}
