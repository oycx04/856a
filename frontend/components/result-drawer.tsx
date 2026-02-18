"use client";

import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  IconClose,
  IconRadar,
  IconCopyright,
  IconFileText,
  IconTrademark,
  IconText,
  IconShield,
  IconPic,
  IconChevronRight,
  IconChevronDown,
  IconSearch,
  IconWarning,
  IconGlobe,
} from "./icons";
import type { 
  Block, 
  PatentBlockContent, 
  PatentResult,
  InventionPatentBlockContent, 
  InventionPatentResult,
  TrademarkBlockContent, 
  TrademarkResult,
  TextTrademarkBlockContent,
  TextTrademarkKeyword,
  PolicyBlockContent,
  CopyrightBlockContent,
  RadarBlockContent,
} from "@/lib/types";
import { getCountryFlag } from "@/lib/types";
import { SafeImage } from "./safe-image";

// 导入新的模块化详情抽屉组件
import { 
  PatentDetailDrawer,
  InventionPatentDetailDrawer,
  TrademarkDetailDrawer,
  TextTrademarkDetailDrawer,
} from "./detail-drawers";

interface ResultDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  blocks: Block[];
  overallRisk: string;
  riskScore: number;
}

const moduleIcons: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  radar: IconRadar,
  patent: IconCopyright,
  invention_patent: IconFileText,
  trademark: IconTrademark,
  text_trademark: IconText,
  policy: IconShield,
  copyright: IconPic,
};

const moduleLabels: Record<string, string> = {
  radar: "综合雷达预测",
  patent: "外观专利检测",
  invention_patent: "发明专利检测",
  trademark: "图形商标检测",
  text_trademark: "文本商标检测",
  policy: "政策检测",
  copyright: "版权检测",
};

const riskLabels: Record<string, string> = {
  high: "高风险",
  medium: "中风险",
  low: "低风险",
  safe: "安全",
};

const riskColors: Record<string, string> = {
  high: "text-red-500",
  medium: "text-amber-500",
  low: "text-blue-500",
  safe: "text-emerald-500",
};

const riskBgColors: Record<string, string> = {
  high: "bg-red-50 border-red-200",
  medium: "bg-amber-50 border-amber-200",
  low: "bg-blue-50 border-blue-200",
  safe: "bg-emerald-50 border-emerald-200",
};

const riskDotColors: Record<string, string> = {
  high: "bg-red-500",
  medium: "bg-amber-500",
  low: "bg-blue-500",
  safe: "bg-emerald-500",
};

// Patent/Trademark card item
interface CardItem {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  country: string;
  countryFlag: string;
  registrationNo: string;
  owner: string;
  status: string;
  riskLevel: "high" | "medium" | "low" | "safe";
  similarity?: number;
  data: Record<string, unknown>;
}

// Risk word item for text trademark
interface RiskWord {
  id: string;
  word: string;
  riskLevel: "high" | "medium" | "low";
  troOwner?: boolean;
  details?: string;
}

// Policy violation item
interface PolicyViolation {
  platform: string;
  country: string;
  items: Array<{
    id: string;
    title: string;
    description: string;
    severity: "high" | "medium" | "low";
  }>;
}

// Detail Drawer Component - 根据模块类型显示不同的详情视图
interface DetailDrawerProps {
  item: CardItem | null;
  type: string;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}

function DetailDrawer({ item, type, onClose, onPrev, onNext, hasPrev, hasNext }: DetailDrawerProps) {
  const [activeTab, setActiveTab] = useState("摘要");
  
  // 根据模块类型选择不同的标签页
  const tabs = type === "patent" 
    ? ["摘要", "附图", "说明书"] 
    : type === "invention_patent"
    ? ["摘要", "权利要求", "附图", "说明书"]
    : type === "trademark"
    ? ["详情", "时间轴"]  // 商标使用不同的标签页
    : ["摘要", "附图", "说明书"];

  if (!item) return null;

  // 获取详情视图数据
  const detailView = item.data._detailView as Record<string, unknown> | undefined;
  
  // 外观专利/发明专利的视觉对比数据
  const visualComparisonData = detailView?.visual_comparison as { user_upload_crop?: string; patent_drawing?: string; similarity_score?: number } | undefined;
  const visualComparison = {
    user_upload_crop: visualComparisonData?.user_upload_crop || item.imageUrl || "/placeholder.svg",
    patent_drawing: visualComparisonData?.patent_drawing || "/placeholder.svg",
    similarity_score: visualComparisonData?.similarity_score || item.similarity || 0,
  };

  // 从真实数据构建时间轴
  const timelineData = (detailView?.timeline as Array<{ date: string; title: string; is_future?: boolean; sub_info?: string; is_highlight?: boolean }>) || [];
  const timeline = timelineData.length > 0 
    ? timelineData.map(t => ({
        date: t.date || "",
        title: t.title || "",
        status: t.is_future ? "future" as const : "completed" as const,
        isFuture: t.is_future || false,
        subInfo: t.sub_info,
        isHighlight: t.is_highlight || false,
      }))
    : [
        { date: String(item.data.到期日期 || ""), title: "预估到期日", status: "future" as const, isFuture: true },
        { date: String(item.data.公开日期 || ""), title: "公开（公告）日", status: "completed" as const, subInfo: `公开(公告)号：${item.registrationNo}` },
        { date: String(item.data.申请日期 || ""), title: "申请日", status: "completed" as const, subInfo: `申请号：${String(item.data.申请号 || "")}` },
      ].filter(t => t.date);

  // 图形商标的智能摘要数据
  const intelligentSummary = detailView?.intelligent_summary as { status_text?: string; items?: Array<{ flag: string; text: string }> } | undefined;
  const trademarkFields = (detailView?.fields as Array<{ label: string; value: string; copyable?: boolean; tag_color?: string }>) || [];

  // 渲染专利详情内容
  const renderPatentContent = () => (
    <>
      {/* AI Summary - 智能总结 */}
      <div className="mb-6 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
        <div className="flex items-center gap-2 text-indigo-600 mb-2">
          <span className="text-sm">✦</span>
          <span className="text-sm font-medium">智能总结</span>
        </div>
        <p className="text-sm text-gray-700 leading-relaxed">
          该专利由 <span className="text-indigo-600 font-medium">{item.owner}</span> 于 {String(item.data.申请日期 || "未知日期")} 提交申请，
          目前状态为<span className="font-medium">{item.status}</span>。与您的产品相似度为 <span className="text-red-500 font-medium">{item.similarity || 0}%</span>，建议进一步核实。
        </p>
      </div>

      {/* Visual Comparison - 视觉对比 */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
          视觉对比
          <span className="text-gray-400 text-xs cursor-help">ⓘ</span>
        </h4>
        <div className="flex gap-4 items-start">
          <div className="flex-1">
            <div className="aspect-square bg-gray-50 rounded-xl border border-gray-200 overflow-hidden mb-2">
              <SafeImage
                src={visualComparison.user_upload_crop || "/placeholder.svg"}
                alt="用户上传"
                className="w-full h-full object-cover"
                fallbackText="图片加载失败"
              />
            </div>
            <p className="text-xs text-gray-500 text-center">用户上传</p>
          </div>
          
          <div className="flex flex-col items-center justify-center py-8">
            <div className={cn(
              "text-2xl font-bold",
              visualComparison.similarity_score >= 70 ? "text-red-500" : 
              visualComparison.similarity_score >= 50 ? "text-amber-500" : "text-emerald-500"
            )}>
              {visualComparison.similarity_score}%
            </div>
            <p className="text-xs text-gray-500 mt-1">相似度</p>
          </div>
          
          <div className="flex-1">
            <div className="aspect-square bg-white rounded-xl border border-gray-200 overflow-hidden mb-2">
              <SafeImage
                src={visualComparison.patent_drawing || "/placeholder.svg"}
                alt="专利图纸"
                className="w-full h-full object-contain p-2"
                fallbackText="专利图纸"
              />
            </div>
            <p className="text-xs text-gray-500 text-center">专利图纸</p>
          </div>
        </div>
      </div>

      {/* Timeline - 专利时间轴 */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
          专利时间轴
          <span className="text-gray-400 text-xs cursor-help">ⓘ</span>
        </h4>
        <div className="relative pl-4 border-l-2 border-gray-200 space-y-5">
          {timeline.map((step, idx) => (
            <div key={idx} className="relative">
              <span className={cn(
                "absolute -left-[21px] w-3 h-3 rounded-full",
                step.isFuture ? "bg-gray-300" : "bg-indigo-500"
              )} />
              <div>
                <p className={cn(
                  "text-sm",
                  step.isFuture ? "text-gray-500" : "font-medium text-gray-900"
                )}>
                  {step.date} {step.title}
                </p>
                {step.subInfo && (
                  <p className="text-xs text-gray-500 mt-0.5">{step.subInfo}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Classification Info - 分类号 */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-900 mb-3">分类号</h4>
        <div className="space-y-2 text-sm">
          <div className="flex gap-4">
            <span className="text-gray-500 w-24 flex-shrink-0">专利类型：</span>
            <span className="text-gray-900">{type === "patent" ? "外观设计" : "发明专利"}</span>
          </div>
          <div className="flex gap-4">
            <span className="text-gray-500 w-24 flex-shrink-0">受理局：</span>
            <span className="text-gray-900">{item.countryFlag} {item.country}</span>
          </div>
          <div className="flex gap-4">
            <span className="text-gray-500 w-24 flex-shrink-0">分类号：</span>
            <span className="text-gray-900">{String(item.data.分类号 || "未知")}</span>
          </div>
        </div>
      </div>

      {/* People Info - 相关人 */}
      <div>
        <h4 className="text-sm font-medium text-gray-900 mb-3">相关人</h4>
        <div className="space-y-2 text-sm">
          <div className="flex gap-4">
            <span className="text-gray-500 w-16 flex-shrink-0">权利人：</span>
            <span className="text-indigo-600 hover:underline cursor-pointer">{item.owner}</span>
          </div>
          <div className="flex gap-4">
            <span className="text-gray-500 w-16 flex-shrink-0">申请人：</span>
            <span className="text-gray-900">{item.owner}</span>
          </div>
        </div>
      </div>
    </>
  );

  // 渲染图形商标详情内容
  const renderTrademarkContent = () => (
    <>
      {/* AI Summary - 智能摘要 */}
      {intelligentSummary && (
        <div className="mb-6 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
          <div className="flex items-center gap-2 text-indigo-600 mb-2">
            <span className="text-sm">✦</span>
            <span className="text-sm font-medium">智能摘要</span>
          </div>
          <p className="text-sm text-gray-700 mb-3">{intelligentSummary.status_text}</p>
          <div className="space-y-2">
            {intelligentSummary.items?.map((summaryItem, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                <span>{summaryItem.flag}</span>
                <span>{summaryItem.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Logo Display */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-900 mb-3">商标图样</h4>
        <div className="w-32 h-32 bg-gray-900 rounded-xl flex items-center justify-center overflow-hidden">
          {item.imageUrl ? (
            <SafeImage 
              src={item.imageUrl} 
              alt={item.title}
              className="w-full h-full object-contain p-4"
              fallbackText={item.title}
              fallbackClassName="text-white text-2xl font-bold"
            />
          ) : (
            <span className="text-white text-2xl font-bold">{item.title}</span>
          )}
        </div>
      </div>

      {/* Trademark Fields - 商标详细信息 */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-900 mb-3">商标信息</h4>
        <div className="space-y-3 text-sm">
          {trademarkFields.length > 0 ? trademarkFields.map((field, idx) => (
            <div key={idx} className="flex gap-4">
              <span className="text-gray-500 w-20 flex-shrink-0">{field.label}：</span>
              <div className="flex items-center gap-2">
                {field.tag_color ? (
                  <span className={cn(
                    "px-2 py-0.5 text-xs rounded",
                    field.tag_color === "green" ? "bg-emerald-100 text-emerald-600" :
                    field.tag_color === "blue" ? "bg-blue-100 text-blue-600" :
                    field.tag_color === "red" ? "bg-red-100 text-red-600" :
                    "bg-gray-100 text-gray-600"
                  )}>
                    {field.value}
                  </span>
                ) : (
                  <span className="text-gray-900">{field.value}</span>
                )}
                {field.copyable && (
                  <button type="button" className="text-gray-400 hover:text-gray-600">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          )) : (
            // 如果没有 fields 数据，使用 item 中的基本信息
            <>
              <div className="flex gap-4">
                <span className="text-gray-500 w-20 flex-shrink-0">注册号：</span>
                <span className="text-gray-900">{item.registrationNo}</span>
              </div>
              <div className="flex gap-4">
                <span className="text-gray-500 w-20 flex-shrink-0">所有人：</span>
                <span className="text-indigo-600 hover:underline cursor-pointer">{item.owner}</span>
              </div>
              <div className="flex gap-4">
                <span className="text-gray-500 w-20 flex-shrink-0">受理局：</span>
                <span className="text-gray-900">{item.countryFlag} {item.country}</span>
              </div>
              <div className="flex gap-4">
                <span className="text-gray-500 w-20 flex-shrink-0">状态：</span>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-xs rounded">{item.status}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Timeline - 商标时间轴 */}
      {activeTab === "时间轴" && timeline.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-4">商标时间轴</h4>
          <div className="relative pl-4 border-l-2 border-gray-200 space-y-5">
            {timeline.map((step, idx) => (
              <div key={idx} className="relative">
                <span className={cn(
                  "absolute -left-[21px] w-3 h-3 rounded-full",
                  step.isHighlight ? "bg-indigo-500" : step.isFuture ? "bg-gray-300" : "bg-indigo-400"
                )} />
                <div>
                  <p className={cn(
                    "text-sm",
                    step.isHighlight ? "font-semibold text-indigo-600" : step.isFuture ? "text-gray-500" : "font-medium text-gray-900"
                  )}>
                    {step.date} {step.title}
                  </p>
                  {step.subInfo && (
                    <p className="text-xs text-gray-500 mt-0.5">{step.subInfo}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="h-full flex flex-col bg-white border-l border-gray-200 animate-slide-in-right">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-gray-100 p-4">
        {/* Top row: Registration number + status + navigation */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm text-gray-900">{item.registrationNo}</span>
            <span className={cn(
              "px-2 py-0.5 rounded text-xs font-medium",
              item.status === "有效" || item.status === "已注册" ? "bg-emerald-100 text-emerald-600" :
              item.status === "疑似侵权" || item.riskLevel === "high" ? "bg-red-100 text-red-600" :
              "bg-gray-100 text-gray-600"
            )}>
              {item.status}
            </span>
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
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <IconClose size={18} className="text-gray-400" />
            </button>
          </div>
        </div>
        
        {/* Title */}
        <h3 className="text-base font-semibold text-gray-900 mb-4 leading-tight">
          {type === "trademark" ? item.title : item.subtitle || item.title}
        </h3>
        
        {/* Tabs */}
        <div className="flex gap-6 border-b border-gray-100 -mb-4">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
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
      </div>

      {/* Content - 根据模块类型渲染不同内容 */}
      <div className="flex-1 overflow-auto p-5">
        {type === "trademark" ? renderTrademarkContent() : renderPatentContent()}
      </div>
    </div>
  );
}

// Risk Word Detail Drawer
interface RiskWordDetailProps {
  word: RiskWord | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

function RiskWordDetail({ word, onClose, onPrev, onNext }: RiskWordDetailProps) {
  if (!word) return null;

  // Get jurisdictions from word's detail_view data
  const jurisdictions = (word as unknown as TextTrademarkKeyword)?.detail_view?.jurisdictions || [];
  
  // If no jurisdictions data available, show a message
  if (jurisdictions.length === 0) {
    return (
      <div className="h-full flex flex-col bg-white border-l border-gray-200 animate-slide-in-right">
        <div className="flex-shrink-0 border-b border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">风险词详情</h3>
            <button type="button" onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
              <IconClose size={18} className="text-gray-400" />
            </button>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center p-5">
          <p className="text-gray-500">暂无详细信息</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white border-l border-gray-200 animate-slide-in-right">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-gray-100 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">风险词详情</h3>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onPrev} className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700">
              {"< 上一个"}
            </button>
            <button type="button" onClick={onNext} className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700">
              {"下一个 >"}
            </button>
            <button type="button" onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
              <IconClose size={18} className="text-gray-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-5">
        {jurisdictions.map((jurisdiction, jIdx) => (
          jurisdiction.rights.map((right, rIdx) => (
            <div key={`${jIdx}-${rIdx}`} className="mb-6 p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">{jurisdiction.flag}</span>
                <span className="font-medium text-gray-900">{jurisdiction.region_name}</span>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex gap-4">
                  <span className="text-gray-500 w-16 flex-shrink-0">权利人</span>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-900">{right.owner}</span>
                    {right.is_tro && (
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-600 text-xs rounded">TRO权利人</span>
                    )}
                  </div>
                </div>
                {right.app_no && (
                  <div className="flex gap-4">
                    <span className="text-gray-500 w-16 flex-shrink-0">申请号</span>
                    <span className="text-gray-900">{right.app_no}</span>
                  </div>
                )}
                <div className="flex gap-4">
                  <span className="text-gray-500 w-16 flex-shrink-0">注册号</span>
                  <span className="text-gray-900">{right.reg_no}</span>
                </div>
                <div className="flex gap-4">
                  <span className="text-gray-500 w-16 flex-shrink-0">状态</span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-xs rounded">{right.status}</span>
                </div>
                <div className="flex gap-4">
                  <span className="text-gray-500 w-16 flex-shrink-0">经营范围</span>
                  <div className="flex-1">
                    {right.nice_classes.map((c, i) => (
                      <p key={i} className="text-indigo-600 hover:underline cursor-pointer mb-1">[{c.code}] {c.desc}</p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))
        ))}
      </div>
    </div>
  );
}

// Main Module Content Components
interface ModuleContentProps {
  block: Block;
  onSelectCard: (card: CardItem) => void;
  selectedCard: CardItem | null;
  // 新增：用于设置原始结果数据的回调
  onSelectPatentResult?: (result: PatentResult) => void;
  onSelectInventionPatentResult?: (result: InventionPatentResult) => void;
  onSelectTrademarkResult?: (result: TrademarkResult) => void;
}



// Design Patent Module (外观专利) - 显示产品实物图
function PatentModuleContent({ block, onSelectCard, selectedCard, onSelectPatentResult }: ModuleContentProps & { onSelectPatentResult?: (result: PatentResult) => void }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [detectionMode, setDetectionMode] = useState<"comprehensive" | "product" | "line">("comprehensive");
  const [validityFilter, setValidityFilter] = useState<string[]>(["valid"]);
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string[]>([]);
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>(["AND 筛选"]);
  const [activeCategory, setActiveCategory] = useState("all");
  
  // Get real data from block.content
  const patentContent = block.content as PatentBlockContent;
  const dashboard = patentContent?.data?.dashboard;
  const results = patentContent?.data?.results || [];
  
  // Stats from real data
  const stats = dashboard?.stats || { valid_count: 0, expired_count: 0 };
  
  // Jurisdictions from real data
  const jurisdictions = dashboard?.filters?.jurisdictions?.map(j => ({
    code: j.code,
    name: j.name,
    flag: getCountryFlag(j.code),
    count: j.count,
  })) || [];

  // LOC classification from real data
  const locCategories = dashboard?.filters?.loc_categories || [];

  // Product category tags - 从 LOC 分类动态生成，不再硬编码
  const categoryTags = [
    { id: "all", label: "全部" },
    ...locCategories.map(cat => ({
      id: cat.code,
      label: cat.name,
      icon: getCategoryIcon(cat.code), // 根据分类代码获取图标
    })),
  ];
  
  // 根据 LOC 分类代码获取对应图标
  function getCategoryIcon(code: string): string {
    const iconMap: Record<string, string> = {
      "14": "📱", // 电子设备
      "21": "🏋️", // 运动器材
      "06": "🪑", // 家具
      "02": "👕", // 服装
      "09": "📦", // 包装
      "12": "🚗", // 交通工具
      "15": "🔧", // 机械
      "19": "✏️", // 文具
      "26": "💡", // 照明
      "28": "💊", // 医疗
    };
    const majorClass = code.split("-")[0];
    return iconMap[majorClass] || "📋";
  }
  
  // Convert real results to CardItem format
  const cards: CardItem[] = results.map((result: PatentResult, index: number) => {
    const cardView = result.card_view;
    const detailView = result.detail_view;
    const riskLevel = cardView.risk_tags?.[0]?.level?.toLowerCase() as "high" | "medium" | "low" | "safe" || "medium";
    
    return {
      id: cardView.id || `patent-${index}`,
      title: cardView.title_cn || cardView.title_en || "未知专利",
      subtitle: cardView.title_en || cardView.title_cn || "",
      imageUrl: cardView.thumbnail_url || "/placeholder.svg",
      country: cardView.country_name || "未知",
      countryFlag: getCountryFlag(cardView.country_code || ""),
      registrationNo: cardView.patent_no || "",
      owner: detailView?.people?.assignee?.[0] || "未知权利人",
      status: detailView?.status_badge?.label || "有效",
      riskLevel,
      similarity: detailView?.visual_comparison?.similarity_score || 0,
      data: {
        申请号: cardView.patent_no,
        注册号: cardView.patent_no,
        权利人: detailView?.people?.assignee?.join(", ") || "",
        状态: detailView?.status_badge?.label || "有效",
        受理局: `${getCountryFlag(cardView.country_code || "")} ${cardView.country_name || ""}`,
        分类号: detailView?.classification_info?.class_code || "",
        申请日期: detailView?.timeline?.find(t => t.title.includes("申请"))?.date || "",
        公开日期: detailView?.timeline?.find(t => t.title.includes("公开") || t.title.includes("公告"))?.date || "",
        到期日期: detailView?.timeline?.find(t => t.title.includes("到期"))?.date || "",
        // Store detail view for expanded content (说明书等)
        _detailView: detailView,
      },
    };
  });
  
  const filteredCards = cards.filter(c => 
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.registrationNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Get product image from first result's visual comparison or use placeholder
  const firstResult = results[0];
  const productImage = firstResult?.detail_view?.visual_comparison?.user_upload_crop || "/placeholder.svg";
  const productThumbnails = results.slice(0, 3).map(r => r.detail_view?.visual_comparison?.user_upload_crop || r.card_view?.thumbnail_url || "/placeholder.svg");

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Product Info & Filters */}
      <div className="w-72 flex-shrink-0 border-r border-gray-100 p-4 overflow-auto bg-white">
        {/* Product Image with Risk Badge */}
        <div className="relative mb-4">
          <div className="aspect-square rounded-xl overflow-hidden bg-gray-100">
            <SafeImage 
              src={productImage} 
              alt="产品图片" 
              className="w-full h-full object-cover"
              fallbackText="产品图片"
            />
          </div>
          <div className="absolute top-2 left-2 px-2 py-1 bg-red-500 text-white text-xs font-medium rounded flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            疑似侵权
          </div>
          <button type="button" className="absolute top-2 right-2 p-1.5 bg-white/80 rounded-lg hover:bg-white transition-colors">
            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </button>
        </div>

        {/* Product Thumbnails */}
        <div className="flex gap-2 mb-6">
          {productThumbnails.map((img, i) => (
            <div key={i} className="w-10 h-10 rounded-lg overflow-hidden border border-gray-200 cursor-pointer hover:border-indigo-400 transition-colors">
              <SafeImage src={img} alt="" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>

        {/* Detection Mode */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-1">
            检测模式 <span className="text-gray-400 text-xs cursor-help">ⓘ</span>
          </h4>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "comprehensive", label: "综合图检测" },
              { id: "product", label: "实物图检测" },
              { id: "line", label: "线条图检测" },
            ].map((mode) => (
              <label key={mode.id} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="detectionMode"
                  checked={detectionMode === mode.id}
                  onChange={() => setDetectionMode(mode.id as typeof detectionMode)}
                  className="w-3.5 h-3.5 text-indigo-600"
                />
                <span className="text-xs text-gray-700">{mode.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Selected Keywords */}
        <div className="mb-4">
          <div className="flex flex-wrap gap-2">
            {selectedKeywords.map((kw, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-600 text-xs rounded-lg">
                {kw}
                <button type="button" onClick={() => setSelectedKeywords(selectedKeywords.filter((_, idx) => idx !== i))} className="hover:text-indigo-800">
                  ×
                </button>
              </span>
            ))}
            <span className="text-xs text-gray-500">LOC大类 14</span>
          </div>
        </div>

        {/* Keyword Search */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center gap-1">
            关键词 <span className="text-gray-400 text-xs cursor-help">ⓘ</span>
          </h4>
          <div className="relative">
            <input
              type="text"
              placeholder="过滤关键词/ID"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 pr-8"
            />
            <IconSearch size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
        </div>

        {/* Patent Validity Filter */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-3">专利有效性</h4>
          <div className="space-y-2">
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={validityFilter.includes("valid")}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setValidityFilter([...validityFilter, "valid"]);
                    } else {
                      setValidityFilter(validityFilter.filter(v => v !== "valid"));
                    }
                  }}
                  className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500" 
                />
                <span className="px-2 py-0.5 bg-indigo-100 text-indigo-600 text-xs rounded font-medium">有效专利</span>
              </div>
              <span className="text-sm text-gray-500">{stats.valid_count}</span>
            </label>
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={validityFilter.includes("expired")}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setValidityFilter([...validityFilter, "expired"]);
                    } else {
                      setValidityFilter(validityFilter.filter(v => v !== "expired"));
                    }
                  }}
                  className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500" 
                />
                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded font-medium">失效专利</span>
              </div>
              <span className="text-sm text-gray-500">{stats.expired_count}</span>
            </label>
          </div>
        </div>

        {/* LOC Classification */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-1">
            LOC分类 <span className="text-gray-400 text-xs cursor-help">ⓘ</span>
          </h4>
          <div className="flex gap-2 mb-2">
            <button type="button" className="px-3 py-1 text-xs bg-indigo-100 text-indigo-600 rounded-lg">大类</button>
            <button type="button" className="px-3 py-1 text-xs bg-gray-100 text-gray-600 rounded-lg">小类</button>
            <div className="flex-1" />
            <button type="button" className="text-xs text-gray-500 flex items-center gap-1">
              <IconSearch size={12} />
              1个
            </button>
          </div>
          <div className="space-y-2">
            {locCategories.map((cat) => (
              <label key={cat.code} className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <input type="checkbox" defaultChecked className="w-4 h-4 text-indigo-600 rounded" />
                  <span className="text-xs text-gray-700">{cat.name}</span>
                </div>
                <span className="text-xs text-gray-500">{cat.count}</span>
              </label>
            ))}
            <button type="button" className="text-xs text-indigo-600 hover:underline">添加更多分类</button>
          </div>
        </div>

        {/* Jurisdiction Filter */}
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-1">
            受理局（国家）<span className="text-gray-400 text-xs cursor-help">ⓘ</span>
          </h4>
          <div className="space-y-2">
            {jurisdictions.map((j) => (
              <label key={j.code} className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={jurisdictionFilter.includes(j.code)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setJurisdictionFilter([...jurisdictionFilter, j.code]);
                      } else {
                        setJurisdictionFilter(jurisdictionFilter.filter(v => v !== j.code));
                      }
                    }}
                    className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500" 
                  />
                  <span className="text-sm text-gray-700">{j.flag} {j.name}</span>
                </div>
                <span className="text-sm text-gray-500">{j.count}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Right - Patent Card Grid */}
      <div className="flex-1 flex flex-col overflow-hidden bg-gray-50/30">
        {/* Search Bar */}
        <div className="flex-shrink-0 p-4 pb-0">
          <div className="relative">
            <IconSearch size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="adaptive noise"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Category Tags */}
        <div className="flex-shrink-0 px-4 py-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categoryTags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setActiveCategory(tag.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full whitespace-nowrap transition-colors",
                  activeCategory === tag.id
                    ? "bg-indigo-100 text-indigo-600"
                    : "bg-white text-gray-600 hover:bg-gray-100"
                )}
              >
                {tag.icon && <span>{tag.icon}</span>}
                {tag.label}
              </button>
            ))}
          </div>
        </div>

        {/* Card Grid - 4 columns with product photos */}
        <div className="flex-1 overflow-auto p-4 pt-0">
          <div className="grid grid-cols-4 gap-4">
            {filteredCards.map((card, index) => {
              // 找到对应的原始结果
              const originalResult = results.find((r: PatentResult) => 
                (r.card_view.id || `patent-${results.indexOf(r)}`) === card.id
              );
              return (
              <button
                key={`patent-${card.id}-${index}`}
                type="button"
                onClick={() => {
                  onSelectCard(card);
                  if (onSelectPatentResult && originalResult) {
                    onSelectPatentResult(originalResult);
                  }
                }}
                className={cn(
                  "group text-left rounded-xl border bg-white overflow-hidden transition-all hover:shadow-lg hover:-translate-y-0.5 cursor-pointer",
                  selectedCard?.id === card.id ? "ring-2 ring-indigo-500 border-indigo-500" : "border-gray-200"
                )}
              >
                {/* Product Photo */}
                <div className="aspect-square bg-gray-50 relative overflow-hidden">
                  <SafeImage 
                    src={card.imageUrl || "/placeholder.svg"} 
                    alt={card.title}
                    className="w-full h-full object-contain p-2"
                    fallbackText={card.title}
                  />
                </div>
                {/* Card Info */}
                <div className="p-3 border-t border-gray-100">
                  <h4 className="text-sm font-medium text-gray-900 truncate leading-tight">{card.title}</h4>
                  <p className="text-xs text-gray-500 truncate mt-0.5">{card.subtitle}</p>
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-gray-500">
                    <span>{card.countryFlag}</span>
                    <span>{card.country}</span>
                    <span className="font-mono text-indigo-600 truncate">{card.registrationNo}</span>
                  </div>
                </div>
              </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// Invention Patent Module (发明专利) - 显示专利文本内容
function InventionPatentModuleContent({ block, onSelectCard, selectedCard, onSelectInventionPatentResult }: ModuleContentProps & { onSelectInventionPatentResult?: (result: InventionPatentResult) => void }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [validityFilter, setValidityFilter] = useState<string[]>(["valid"]);
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string[]>([]);
  const [expandedPatent, setExpandedPatent] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"摘要" | "附图" | "说明书">("摘要");
  
  // Get real data from block.content
  const inventionContent = block.content as InventionPatentBlockContent;
  const userContext = inventionContent?.data?.user_context;
  const filters = inventionContent?.data?.filters;
  const results = inventionContent?.data?.results || [];
  
  // Stats from real data filters
  const stats = {
    valid_count: filters?.validity?.find(v => v.value === "valid")?.count || 0,
    expired_count: filters?.validity?.find(v => v.value === "expired")?.count || 0,
  };
  
  // Mock jurisdiction data (can be extended from real data if available)
  const jurisdictions = [
    { code: "US", name: "美国", flag: "🇺🇸", count: results.filter(r => r.card_view.country_code === "US").length },
    { code: "CN", name: "中国", flag: "🇨🇳", count: results.filter(r => r.card_view.country_code === "CN").length },
    { code: "EU", name: "欧盟", flag: "🇪🇺", count: results.filter(r => r.card_view.country_code === "EU").length },
  ].filter(j => j.count > 0);

  // Convert real results to CardItem format
  const cards: CardItem[] = results.map((result: InventionPatentResult, index: number) => {
    const cardView = result.card_view;
    const detailView = result.detail_view;
    const riskLevel = cardView.risk_tag?.toLowerCase().includes("high") ? "high" : 
                      cardView.risk_tag?.toLowerCase().includes("medium") ? "medium" : "low";
    
    return {
      id: cardView.id || `invention-patent-${index}`,
      title: cardView.title || "未知专利",
      subtitle: cardView.title || "",
      imageUrl: cardView.thumbnail_url || "/placeholder.svg",
      country: cardView.country_name || "未知",
      countryFlag: getCountryFlag(cardView.country_code || ""),
      registrationNo: cardView.patent_no || "",
      owner: "未知权利人",
      status: detailView?.header?.status_badge?.label || "有效",
      riskLevel: riskLevel as "high" | "medium" | "low" | "safe",
      similarity: 0,
      data: {
        申请号: cardView.patent_no,
        注册号: cardView.patent_no,
        权利人: "",
        状态: detailView?.header?.status_badge?.label || "有效",
        受理局: `${getCountryFlag(cardView.country_code || "")} ${cardView.country_name || ""}`,
        分类号: "",
        申请日期: detailView?.timeline?.find(t => t.title.includes("申请"))?.date || "",
        公开日期: detailView?.timeline?.find(t => t.title.includes("公开") || t.title.includes("公告"))?.date || "",
        到期日期: detailView?.timeline?.find(t => t.title.includes("到期"))?.date || "",
        申请号_raw: cardView.patent_no,
        // Store detail view for expanded content
        _detailView: detailView,
      },
    };
  });
  
  const filteredCards = cards.filter(c => 
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.registrationNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Get patent abstract text from selected card's detail view
  const getPatentAbstract = () => {
    if (!selectedCard) return "";
    const detailView = selectedCard.data._detailView as InventionPatentResult["detail_view"];
    if (detailView?.tabs?.abstract) {
      return detailView.tabs.abstract.text_cn || detailView.tabs.abstract.text_en || "";
    }
    return "";
  };

  const patentAbstract = getPatentAbstract();

  // Get product image from first result's thumbnail or use placeholder
  const firstResult = results[0];
  const productImage = firstResult?.card_view?.thumbnail_url || "/placeholder.svg";

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Product Info & Filters */}
      <div className="w-72 flex-shrink-0 border-r border-gray-100 p-4 overflow-auto bg-white">
        {/* Product Image with Risk Badge */}
        <div className="relative mb-4">
          <div className="aspect-square rounded-xl overflow-hidden bg-gray-100">
            <SafeImage 
              src={productImage} 
              alt="产品图片" 
              className="w-full h-full object-cover"
              fallbackText="产品图片"
            />
          </div>
          <div className="absolute top-2 left-2 px-2 py-1 bg-red-500 text-white text-xs font-medium rounded flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            疑似侵权
          </div>
        </div>

        {/* Keyword Search */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center gap-1">
            关键词 <span className="text-gray-400 text-xs cursor-help">ⓘ</span>
          </h4>
          <div className="relative">
            <input
              type="text"
              placeholder="过滤关键词/ID"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 pr-8"
            />
            <IconSearch size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
        </div>

        {/* Patent Validity Filter */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-3">专利有效性</h4>
          <div className="space-y-2">
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={validityFilter.includes("valid")}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setValidityFilter([...validityFilter, "valid"]);
                    } else {
                      setValidityFilter(validityFilter.filter(v => v !== "valid"));
                    }
                  }}
                  className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500" 
                />
                <span className="px-2 py-0.5 bg-indigo-100 text-indigo-600 text-xs rounded font-medium">有效专利</span>
              </div>
              <span className="text-sm text-gray-500">{stats.valid_count}</span>
            </label>
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={validityFilter.includes("expired")}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setValidityFilter([...validityFilter, "expired"]);
                    } else {
                      setValidityFilter(validityFilter.filter(v => v !== "expired"));
                    }
                  }}
                  className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500" 
                />
                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded font-medium">失效专利</span>
              </div>
              <span className="text-sm text-gray-500">{stats.expired_count}</span>
            </label>
          </div>
        </div>

        {/* Jurisdiction Filter */}
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-1">
            受理局（国家）<span className="text-gray-400 text-xs cursor-help">ⓘ</span>
          </h4>
          <div className="space-y-2">
            {jurisdictions.map((j) => (
              <label key={j.code} className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={jurisdictionFilter.includes(j.code)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setJurisdictionFilter([...jurisdictionFilter, j.code]);
                      } else {
                        setJurisdictionFilter(jurisdictionFilter.filter(v => v !== j.code));
                      }
                    }}
                    className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500" 
                  />
                  <span className="text-sm text-gray-700">{j.flag} {j.name}</span>
                </div>
                <span className="text-sm text-gray-500">{j.count}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Middle - Patent Card List */}
      <div className={cn(
        "flex-shrink-0 border-r border-gray-100 overflow-auto bg-white transition-all duration-300",
        expandedPatent ? "w-64" : "flex-1"
      )}>
        {/* Search Bar */}
        <div className="sticky top-0 bg-white p-4 border-b border-gray-100 z-10">
          <div className="relative">
            <IconSearch size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="adaptive noise"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          
          {/* Category Tags - 从筛选器动态生成 */}
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
            <button type="button" className="px-3 py-1.5 text-xs bg-indigo-100 text-indigo-600 rounded-full whitespace-nowrap">全部</button>
            {filters?.validity?.slice(0, 3).map((v, i) => (
              <button key={i} type="button" className="flex items-center gap-1 px-3 py-1.5 text-xs bg-white text-gray-600 rounded-full whitespace-nowrap hover:bg-gray-100">
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* Risk Count Header */}
        <div className="px-4 py-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-sm font-medium text-gray-900">疑似侵权（{filteredCards.length}）</span>
          </div>
        </div>

        {/* Patent Cards */}
        <div className={cn(
          "p-4",
          expandedPatent ? "space-y-3" : "grid grid-cols-3 gap-4"
        )}>
          {filteredCards.map((card, index) => {
            // 找到对应的原始结果
            const originalResult = results.find((r: InventionPatentResult) => 
              (r.card_view.id || `invention-patent-${results.indexOf(r)}`) === card.id
            );
            return (
            <button
              key={`invention-patent-${card.id}-${index}`}
              type="button"
              onClick={() => {
                setExpandedPatent(expandedPatent === card.id ? null : card.id);
                onSelectCard(card);
                if (onSelectInventionPatentResult && originalResult) {
                  onSelectInventionPatentResult(originalResult);
                }
              }}
              className={cn(
                "group text-left rounded-xl border bg-white overflow-hidden transition-all hover:shadow-lg cursor-pointer w-full",
                (selectedCard?.id === card.id || expandedPatent === card.id) ? "ring-2 ring-indigo-500 border-indigo-500" : "border-gray-200"
              )}
            >
              {/* Product Photo */}
              <div className={cn(
                "bg-gray-50 relative overflow-hidden",
                expandedPatent ? "h-24" : "aspect-square"
              )}>
                <SafeImage 
                  src={card.imageUrl || "/placeholder.svg"} 
                  alt={card.title}
                  className="w-full h-full object-contain p-2"
                  fallbackText={card.title}
                />
              </div>
              {/* Card Info */}
              <div className="p-3 border-t border-gray-100">
                <h4 className="text-sm font-medium text-gray-900 truncate leading-tight">{card.title}</h4>
                <p className="text-xs text-gray-500 truncate mt-0.5">{card.subtitle}</p>
                <div className="flex items-center gap-1.5 mt-2 text-xs text-gray-500">
                  <span>{card.countryFlag}</span>
                  <span>{card.country}</span>
                  <span className="font-mono text-indigo-600 truncate">{card.registrationNo}</span>
                </div>
              </div>
            </button>
            );
          })}
        </div>
      </div>

      {/* Right - Patent Detail Panel (展开时显示) */}
      {expandedPatent && selectedCard && (
        <div className="flex-1 flex flex-col overflow-hidden bg-white">
          {/* Header */}
          <div className="flex-shrink-0 border-b border-gray-100 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm text-gray-900">{selectedCard.registrationNo}</span>
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-xs rounded font-medium">有效</span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" className="text-xs text-gray-500 hover:text-gray-700">🌐 翻译全文</button>
                <button type="button" className="text-xs text-gray-500 hover:text-gray-700">{"<"}</button>
                <button type="button" className="text-xs text-gray-500 hover:text-gray-700">{">"}</button>
                <button 
                  type="button" 
                  onClick={() => setExpandedPatent(null)}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <IconClose size={16} className="text-gray-400" />
                </button>
              </div>
            </div>
            <h3 className="text-base font-semibold text-gray-900 mb-3">{selectedCard.subtitle}</h3>
            
            {/* Tabs */}
            <div className="flex gap-6">
              {(["摘要", "附图", "说明书"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "pb-2 text-sm font-medium transition-colors relative",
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
          </div>

          {/* Content */}
          <div className="flex-1 overflow-auto p-5">
            {activeTab === "摘要" && (
              <>
                {/* Visual Comparison */}
                <div className="mb-6 flex items-center gap-4">
                  <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden">
                    <SafeImage src={selectedCard.imageUrl || "/placeholder.svg"} alt="" className="w-full h-full object-contain" fallbackText="专利图" />
                  </div>
                  <button type="button" className="px-3 py-1.5 text-xs bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors">
                    🔍 比对
                  </button>
                </div>

                {/* Timeline */}
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                    专利时间轴 <span className="text-gray-400 text-xs cursor-help">ⓘ</span>
                  </h4>
                  <div className="relative pl-4 border-l-2 border-gray-200 space-y-4">
                    <div className="relative">
                      <span className="absolute -left-[21px] w-3 h-3 rounded-full bg-gray-300" />
                      <p className="text-sm text-gray-500">2037-03-01 预估到期日</p>
                    </div>
                    <div className="relative">
                      <span className="absolute -left-[21px] w-3 h-3 rounded-full bg-indigo-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">2022-03-01 分开（公告）日</p>
                        <p className="text-xs text-gray-500 mt-0.5">分开(公告)号：{selectedCard.registrationNo}</p>
                      </div>
                    </div>
                    <div className="relative">
                      <span className="absolute -left-[21px] w-3 h-3 rounded-full bg-indigo-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">2020-01-02 申请日</p>
                        <p className="text-xs text-gray-500 mt-0.5">申请号：{String(selectedCard.data.申请号_raw) || "29719305"}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Classification */}
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">分类号</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex gap-4">
                      <span className="text-gray-500 w-24 flex-shrink-0">专利类型：</span>
                      <span className="text-gray-900">发明专利</span>
                    </div>
                    <div className="flex gap-4">
                      <span className="text-gray-500 w-24 flex-shrink-0">受理局（国家）：</span>
                      <span className="text-gray-900">{selectedCard.countryFlag} {selectedCard.country}</span>
                    </div>
                    <div className="flex gap-4">
                      <span className="text-gray-500 w-24 flex-shrink-0">分类号：</span>
                      <span className="text-gray-900">{String(selectedCard.data.分类号) || "未知"}</span>
                    </div>
                  </div>
                </div>

                {/* Related People */}
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">相关人</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex gap-4">
                      <span className="text-gray-500 w-16 flex-shrink-0">权利人：</span>
                      <span className="text-indigo-600 hover:underline cursor-pointer">{selectedCard.owner}</span>
                    </div>
                    <div className="flex gap-4">
                      <span className="text-gray-500 w-16 flex-shrink-0">申请人：</span>
                      <span className="text-gray-900">{selectedCard.owner}</span>
                    </div>
                  </div>
                </div>

                {/* Patent Abstract Text */}
                <div>
                  <h4 className="text-sm font-medium text-gray-900 mb-3">附图</h4>
                  <div className="prose prose-sm text-gray-600 leading-relaxed text-xs">
                    <p>{patentAbstract}</p>
                  </div>
                </div>
              </>
            )}

            {activeTab === "附图" && (
              <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="aspect-square bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-center">
                    <div className="text-center text-gray-400">
                      <svg viewBox="0 0 100 100" className="w-24 h-24 mx-auto mb-2">
                        <rect x="20" y="30" width="60" height="40" fill="none" stroke="currentColor" strokeWidth="1"/>
                        <circle cx="50" cy="50" r="15" fill="none" stroke="currentColor" strokeWidth="1"/>
                      </svg>
                      <p className="text-xs">Fig. {i}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "说明书" && (
              <div className="prose prose-sm text-gray-600 leading-relaxed">
                {/* 从真实数据渲染说明书内容 */}
                {selectedCard?.data?._detailView?.tabs?.description_full_text && 
                 Array.isArray(selectedCard.data._detailView.tabs.description_full_text) &&
                 selectedCard.data._detailView.tabs.description_full_text.length > 0 ? (
                  selectedCard.data._detailView.tabs.description_full_text.map((section: { section_title: string; content: string; is_risk_highlight?: boolean; risk_reason?: string }, idx: number) => (
                    <div key={idx} className={section.is_risk_highlight ? "bg-red-50 p-2 rounded border-l-2 border-red-400" : ""}>
                      <h5 className="text-gray-900 font-medium mt-4 first:mt-0">{section.section_title}</h5>
                      <p className="text-xs">{section.content}</p>
                      {section.is_risk_highlight && section.risk_reason && (
                        <p className="text-xs text-red-600 mt-1">⚠️ {section.risk_reason}</p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-400">暂无说明书数据</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Trademark Module (图形商标) - 按照参考图重新设计
function TrademarkModuleContent({ block, onSelectCard, selectedCard, onSelectTrademarkResult }: ModuleContentProps & { onSelectTrademarkResult?: (result: TrademarkResult) => void }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [ownerQuery, setOwnerQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string[]>(["registered"]);
  const [classFilter, setClassFilter] = useState<string[]>(["all"]);
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string[]>([]);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  // Get real data from block.content
  const trademarkContent = block.content as TrademarkBlockContent;
  const userContext = trademarkContent?.data?.user_context;
  const filters = trademarkContent?.data?.filters;
  const results = trademarkContent?.data?.results || [];

  // Jurisdictions from real data
  const jurisdictions = filters?.jurisdiction?.map(j => ({
    code: j.value,
    name: j.label,
    flag: getCountryFlag(j.value),
    count: j.count,
  })) || [];

  // Status filters from real data
  const statusOptions = filters?.status?.map(s => ({
    id: s.value,
    label: s.label,
    count: s.count,
    highlight: s.value === "registered",
  })) || [];

  // Nice class filters from real data
  const classOptions = filters?.nice_class?.map(c => ({
    id: c.value,
    label: c.label,
    count: c.count,
  })) || [];

  // Convert real results to CardItem format
  const cards: CardItem[] = results.map((result: TrademarkResult, index: number) => {
    const cardView = result.card_view;
    const detailView = result.detail_view;
    const riskLevel = cardView.risk_tag?.is_flagged ? "high" : "medium";
    
    return {
      id: cardView.id || `trademark-${index}`,
      title: cardView.brand_name || "未知商标",
      subtitle: "商标",
      imageUrl: cardView.logo_url || "",
      country: cardView.jurisdiction?.name || "未知",
      countryFlag: cardView.jurisdiction?.flag || getCountryFlag(cardView.jurisdiction?.code || ""),
      registrationNo: cardView.reg_no || "",
      owner: cardView.owner || "未知权利人",
      status: cardView.risk_tag?.label || "已注册",
      riskLevel: riskLevel as "high" | "medium" | "low" | "safe",
      similarity: 0,
      data: {
        申请号: cardView.reg_no,
        注册号: cardView.reg_no,
        权利人: cardView.owner || "",
        状态: cardView.risk_tag?.label || "已注册",
        受理局: `${cardView.jurisdiction?.flag || ""} ${cardView.jurisdiction?.name || ""}`,
        国际分类: "",
        申请日期: "",
        注册日期: "",
        有效期至: "",
        _detailView: detailView,
      },
    };
  });

  const filteredCards = cards.filter(c => 
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.registrationNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Get product image from user_context or use placeholder
  const productImage = userContext?.original_image || userContext?.crop_image || "/placeholder.svg";
  const cropImage = userContext?.crop_image || "/placeholder.svg";

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Product Info & Filters */}
      <div className="w-72 flex-shrink-0 border-r border-gray-100 p-4 overflow-auto bg-white">
        {/* Product Image with Risk Badge */}
        <div className="relative mb-4">
          <div className="aspect-square rounded-xl overflow-hidden bg-gray-100">
            <SafeImage 
              src={productImage} 
              alt="产品图片" 
              className="w-full h-full object-cover"
              fallbackText="产品图片"
            />
            {/* Dashed selection box overlay */}
            <div className="absolute inset-4 border-2 border-dashed border-indigo-400 rounded-lg pointer-events-none" />
          </div>
          <div className="absolute top-2 left-2 px-2 py-1 bg-red-500 text-white text-xs font-medium rounded flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            疑似侵权
          </div>
        </div>

        {/* Product Thumbnails */}
        <div className="flex gap-2 mb-6">
          {[productImage, cropImage].filter(img => img !== "/placeholder.svg").slice(0, 2).map((img, i) => (
            <div key={i} className="w-10 h-10 rounded-lg overflow-hidden border border-gray-200 cursor-pointer hover:border-indigo-400 transition-colors">
              <SafeImage src={img} alt="" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>

        {/* Owner Search */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-2">权利人</h4>
          <input
            type="text"
            placeholder="请输入权利人/商标号"
            value={ownerQuery}
            onChange={(e) => setOwnerQuery(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* Status Filter */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-3">状态</h4>
          <div className="space-y-2">
            {(statusOptions.length > 0 ? statusOptions : [
              { id: "pending", label: "注册申请中", count: 0, highlight: false },
              { id: "registered", label: "已注册", count: filteredCards.length, highlight: true },
              { id: "terminated", label: "终止", count: 0, highlight: false },
            ]).map((status) => (
              <label key={status.id} className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={statusFilter.includes(status.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setStatusFilter([...statusFilter, status.id]);
                      } else {
                        setStatusFilter(statusFilter.filter(s => s !== status.id));
                      }
                    }}
                    className="w-4 h-4 text-indigo-600 rounded" 
                  />
                  <span className={cn(
                    "px-2 py-0.5 text-xs rounded",
                    status.highlight ? "bg-emerald-100 text-emerald-600" : "bg-gray-100 text-gray-600"
                  )}>
                    {status.label}
                  </span>
                </div>
                <span className="text-sm text-gray-500">{status.count}</span>
              </label>
            ))}
          </div>
        </div>

        {/* International Classification */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-1">
            国际分类 <span className="text-gray-400 text-xs cursor-help">ⓘ</span>
          </h4>
          <div className="relative mb-2">
            <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="搜索分类"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div className="space-y-2">
            {(classOptions.length > 0 ? [{ id: "all", label: "全选", count: filteredCards.length }, ...classOptions] : [
              { id: "all", label: "全选", count: filteredCards.length },
            ]).map((cls) => (
              <label key={cls.id} className="flex items-start justify-between cursor-pointer">
                <div className="flex items-start gap-2">
                  <input 
                    type="checkbox" 
                    checked={classFilter.includes(cls.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setClassFilter([...classFilter, cls.id]);
                      } else {
                        setClassFilter(classFilter.filter(c => c !== cls.id));
                      }
                    }}
                    className="w-4 h-4 text-indigo-600 rounded mt-0.5" 
                  />
                  <span className="text-xs text-gray-700 leading-relaxed">{cls.label}</span>
                </div>
                <span className="text-xs text-gray-500 flex-shrink-0 ml-2">{cls.count}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Jurisdiction Filter */}
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-1">
            受理局（国家）<span className="text-gray-400 text-xs cursor-help">ⓘ</span>
          </h4>
          <div className="space-y-2">
            {jurisdictions.slice(0, 5).map((j) => (
              <label key={j.code} className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={jurisdictionFilter.includes(j.code)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setJurisdictionFilter([...jurisdictionFilter, j.code]);
                      } else {
                        setJurisdictionFilter(jurisdictionFilter.filter(v => v !== j.code));
                      }
                    }}
                    className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500" 
                  />
                  <span className="text-sm text-gray-700">{j.flag} {j.name}</span>
                </div>
                <span className="text-sm text-gray-500">{j.count}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Right - Trademark Card Grid */}
      <div className="flex-1 flex flex-col overflow-hidden bg-gray-50/30">
        {/* Search Bar */}
        <div className="flex-shrink-0 p-4 pb-0">
          <div className="relative">
            <IconSearch size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="请输入商标名"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Results Header */}
        <div className="flex-shrink-0 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-sm font-medium text-gray-900">疑似侵权（{filteredCards.length}）</span>
          </div>
        </div>

        {/* Card Grid - 4 columns */}
        <div className="flex-1 overflow-auto px-4 pb-4">
          <div className="grid grid-cols-4 gap-4">
            {filteredCards.map((card, index) => {
              // 找到对应的原始结果
              const originalResult = results.find((r: TrademarkResult) => 
                (r.card_view.id || `trademark-${results.indexOf(r)}`) === card.id
              );
              return (
              <button
                key={`trademark-${card.id}-${index}`}
                type="button"
                onClick={() => {
                  onSelectCard(card);
                  if (onSelectTrademarkResult && originalResult) {
                    onSelectTrademarkResult(originalResult);
                  }
                }}
                onMouseEnter={() => setHoveredCard(card.id)}
                onMouseLeave={() => setHoveredCard(null)}
                className={cn(
                  "group text-left rounded-xl border bg-white overflow-hidden transition-all hover:shadow-lg hover:-translate-y-0.5 cursor-pointer relative",
                  selectedCard?.id === card.id ? "ring-2 ring-indigo-500 border-indigo-500" : "border-gray-200"
                )}
              >
                {/* Logo Display - show image if available, otherwise show text on black background */}
                <div className="aspect-square bg-gray-900 flex items-center justify-center relative">
                  {card.imageUrl ? (
                    <SafeImage 
                      src={card.imageUrl} 
                      alt={card.title}
                      className="w-full h-full object-contain p-4"
                      fallbackText={card.title}
                      fallbackClassName="w-full h-full bg-gray-900 text-white text-3xl font-bold tracking-wider"
                    />
                  ) : (
                    <span className="text-white text-3xl font-bold tracking-wider">{card.title}</span>
                  )}
                  
                  {/* Hover Action Button */}
                  {hoveredCard === card.id && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity">
                      <span 
                        className="flex items-center gap-1.5 px-3 py-2 bg-white rounded-lg text-xs font-medium text-gray-700 shadow-lg"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                        </svg>
                        标为疑似侵权
                      </span>
                    </div>
                  )}
                </div>
                
                {/* Card Info */}
                <div className="p-3">
                  <h4 className="text-sm font-medium text-gray-900">{card.title}</h4>
                  <p className="text-xs text-gray-500 mt-1 truncate">权利人 {card.owner}</p>
                  <p className="text-xs text-gray-500 mt-1">商标号 {card.registrationNo}</p>
                  <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                    <span>受理局</span>
                    <span>{card.countryFlag}</span>
                    <span>{card.country}</span>
                  </div>
                </div>
              </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// Text Trademark Module (文本商标) - 新版布局：左侧文本+风险词列表，右侧详情面板
function TextTrademarkModuleContent({ block, onSelectWord, onSelectTextTrademarkKeyword }: { block: Block; onSelectWord: (word: RiskWord) => void; onSelectTextTrademarkKeyword?: (keyword: TextTrademarkKeyword) => void }) {
  const [selectedKeyword, setSelectedKeyword] = useState<TextTrademarkKeyword | null>(null);
  const [expandedKeywords, setExpandedKeywords] = useState<Set<string>>(new Set());
  
  // Get real data from block.content
  const textTrademarkContent = block.content as TextTrademarkBlockContent;
  const userContext = textTrademarkContent?.data?.user_context;
  const results = textTrademarkContent?.data?.results || [];

  // 按风险等级分组
  const highRiskWords = results.filter((r: TextTrademarkKeyword) => r.risk_level === "HIGH");
  const mediumRiskWords = results.filter((r: TextTrademarkKeyword) => r.risk_level === "MEDIUM");
  const lowRiskWords = results.filter((r: TextTrademarkKeyword) => r.risk_level === "LOW");

  // 如果没有数据，显示空状态
  if (results.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-gray-500">暂无文本商标检测结果</p>
      </div>
    );
  }
  
  const fullText = userContext?.full_text || "";
  const totalSuggestions = userContext?.total_suggestions || results.length;

  // 切换关键词展开状态
  const toggleKeywordExpand = (keyword: string) => {
    setExpandedKeywords(prev => {
      const newSet = new Set(prev);
      if (newSet.has(keyword)) {
        newSet.delete(keyword);
      } else {
        newSet.add(keyword);
      }
      return newSet;
    });
  };

  // 高亮文本渲染函数
  const renderHighlightedText = () => {
    if (!fullText) return null;
    
    // 收集所有需要高亮的位置
    const allHighlights: Array<{
      start: number;
      end: number;
      keyword: string;
      riskLevel: "HIGH" | "MEDIUM" | "LOW";
      isSelected: boolean;
    }> = [];
    
    results.forEach((word: TextTrademarkKeyword) => {
      word.text_indices?.forEach(idx => {
        allHighlights.push({
          start: idx.start,
          end: idx.end,
          keyword: word.keyword,
          riskLevel: word.risk_level,
          isSelected: selectedKeyword?.keyword === word.keyword,
        });
      });
    });
    
    // 按起始位置排序
    allHighlights.sort((a, b) => a.start - b.start);
    
    // 构建带高亮的文本片段
    const segments: React.ReactNode[] = [];
    let lastEnd = 0;
    
    allHighlights.forEach((highlight, idx) => {
      // 添加高亮前的普通文本
      if (highlight.start > lastEnd) {
        segments.push(
          <span key={`text-${idx}`}>{fullText.substring(lastEnd, highlight.start)}</span>
        );
      }
      
      // 添加高亮文本
      const highlightClass = cn(
        "px-0.5 rounded cursor-pointer transition-all underline decoration-dotted",
        highlight.riskLevel === "HIGH" 
          ? "text-red-600 decoration-red-400 hover:bg-red-50" 
          : highlight.riskLevel === "MEDIUM"
          ? "text-amber-600 decoration-amber-400 hover:bg-amber-50"
          : "text-blue-600 decoration-blue-400 hover:bg-blue-50",
        highlight.isSelected && "bg-indigo-100 ring-1 ring-indigo-400"
      );
      
      segments.push(
        <span 
          key={`highlight-${idx}`}
          className={highlightClass}
          onClick={() => {
            const word = results.find((r: TextTrademarkKeyword) => r.keyword === highlight.keyword);
            if (word) {
              setSelectedKeyword(word);
              setExpandedKeywords(prev => new Set(prev).add(word.keyword));
            }
          }}
        >
          {fullText.substring(highlight.start, highlight.end)}
        </span>
      );
      
      lastEnd = highlight.end;
    });
    
    // 添加最后的普通文本
    if (lastEnd < fullText.length) {
      segments.push(<span key="text-end">{fullText.substring(lastEnd)}</span>);
    }
    
    return segments.length > 0 ? segments : fullText;
  };

  // 渲染风险词卡片（可展开）
  const renderKeywordCard = (word: TextTrademarkKeyword, riskColor: string, dotColor: string) => {
    const isExpanded = expandedKeywords.has(word.keyword);
    const isSelected = selectedKeyword?.keyword === word.keyword;
    const hasTro = word.tags?.some(t => t.text.includes("TRO"));
    const jurisdictions = word.detail_view?.jurisdictions || [];

    return (
      <div 
        key={word.keyword}
        className={cn(
          "rounded-xl border transition-all overflow-hidden",
          isSelected ? `border-${riskColor}-400 bg-${riskColor}-50/50` : "border-gray-200 bg-white hover:border-gray-300"
        )}
      >
        {/* 卡片头部 - 可点击展开 */}
        <button
          type="button"
          onClick={() => {
            toggleKeywordExpand(word.keyword);
            setSelectedKeyword(word);
            if (onSelectTextTrademarkKeyword) {
              onSelectTextTrademarkKeyword(word);
            }
          }}
          className="w-full p-3 text-left flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <span className={cn("w-2 h-2 rounded-full", dotColor)} />
            <span className={cn(
              "font-medium",
              riskColor === "red" ? "text-red-600" : riskColor === "amber" ? "text-amber-600" : "text-gray-700"
            )}>
              {word.keyword}
            </span>
            {hasTro && (
              <span className="px-1.5 py-0.5 bg-amber-100 text-amber-600 text-xs rounded font-medium">
                TRO权利人
              </span>
            )}
          </div>
          <span className="text-sm text-gray-400">
            {isExpanded ? "收起" : "更多详情"} {isExpanded ? "∧" : ">"}
          </span>
        </button>

        {/* 展开的详情内容 */}
        {isExpanded && jurisdictions.length > 0 && (
          <div className="border-t border-gray-100 p-4 space-y-4 bg-gray-50/50">
            {jurisdictions.map((jurisdiction, jIdx) => (
              <div key={`${word.keyword}-${jurisdiction.region_code}-${jIdx}`}>
                {/* 地区标题 */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">{jurisdiction.flag}</span>
                  <span className="font-medium text-gray-900">{jurisdiction.region_name}</span>
                </div>

                {/* 权利信息列表 */}
                {jurisdiction.rights.map((right, rIdx) => (
                  <div key={`${jurisdiction.region_code}-${rIdx}`} className="mb-4 p-3 bg-white rounded-lg border border-gray-100">
                    <div className="space-y-2 text-sm">
                      {/* 权利人 */}
                      <div className="flex gap-3">
                        <span className="text-gray-500 w-14 flex-shrink-0">权利人</span>
                        <div className="flex items-center gap-2 flex-1">
                          <span className="text-gray-900">{right.owner}</span>
                          {right.is_tro && (
                            <span className="px-1.5 py-0.5 bg-amber-100 text-amber-600 text-xs rounded font-medium">
                              TRO权利人
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 申请号 */}
                      {right.app_no && (
                        <div className="flex gap-3">
                          <span className="text-gray-500 w-14 flex-shrink-0">申请号</span>
                          <span className="text-gray-900">{right.app_no}</span>
                        </div>
                      )}

                      {/* 注册号 */}
                      <div className="flex gap-3">
                        <span className="text-gray-500 w-14 flex-shrink-0">注册号</span>
                        <span className="text-gray-900">{right.reg_no}</span>
                      </div>

                      {/* 状态 */}
                      <div className="flex gap-3">
                        <span className="text-gray-500 w-14 flex-shrink-0">状态</span>
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-xs rounded">
                          {right.status}
                        </span>
                      </div>

                      {/* 尼斯分类 */}
                      {right.nice_classes && right.nice_classes.length > 0 && (
                        <div className="flex gap-3">
                          <span className="text-gray-500 w-14 flex-shrink-0">经营范围</span>
                          <div className="flex-1 space-y-1">
                            {right.nice_classes.map((niceClass, i) => (
                              <a
                                key={i}
                                href={`https://www.wipo.int/classifications/nice/nclpub/en/fr/?basic_numbers=show&class_number=${niceClass.code}&explanatory_notes=show&lang=en&menulang=en&mode=flat&notion=&pagination=no&version=20240101`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-indigo-600 hover:underline cursor-pointer block text-sm"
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
        )}

        {/* 如果没有详情数据但展开了 */}
        {isExpanded && jurisdictions.length === 0 && (
          <div className="border-t border-gray-100 p-4 text-center text-gray-500 text-sm">
            暂无详细商标注册信息
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-full">
      {/* Left - Product Description with Highlighting */}
      <div className="w-1/2 border-r border-gray-100 p-6 overflow-auto">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">产品文本</h3>
          <p className="text-xs text-gray-500">点击高亮词查看详情</p>
        </div>
        <div className="prose prose-sm text-gray-700 leading-relaxed whitespace-pre-wrap text-sm">
          {renderHighlightedText()}
        </div>
      </div>

      {/* Right - Risk Words List with Expandable Details */}
      <div className="w-1/2 p-6 overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-gray-900">文本商标审核</h3>
            <span className="text-sm text-gray-500">共{totalSuggestions}处</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-indigo-600">AI替换建议 1个/处，共 {totalSuggestions}个</span>
            <button type="button" className="text-gray-500 hover:text-gray-700 flex items-center gap-1">
              <span>≡</span> 更改经营范围
            </button>
          </div>
        </div>

        {/* High Risk Words */}
        {highRiskWords.length > 0 && (
          <div className="mb-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-sm font-medium text-gray-900">高风险词（{highRiskWords.length}）</span>
            </div>
            <div className="space-y-2">
              {highRiskWords.map((word: TextTrademarkKeyword) => renderKeywordCard(word, "red", "bg-red-500"))}
            </div>
          </div>
        )}

        {/* Medium Risk Words */}
        {mediumRiskWords.length > 0 && (
          <div className="mb-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="text-sm font-medium text-gray-900">中风险词（{mediumRiskWords.length}）</span>
            </div>
            <div className="space-y-2">
              {mediumRiskWords.map((word: TextTrademarkKeyword) => renderKeywordCard(word, "amber", "bg-amber-500"))}
            </div>
          </div>
        )}

        {/* Low Risk Words */}
        {lowRiskWords.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="text-sm font-medium text-gray-900">已过滤低风险词（{lowRiskWords.length}）</span>
            </div>
            <div className="space-y-2">
              {lowRiskWords.map((word: TextTrademarkKeyword) => renderKeywordCard(word, "blue", "bg-blue-500"))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Policy Module
function PolicyModuleContent({ block }: { block: Block }) {
  // Get real data from block.content
  const policyContent = block.content as PolicyBlockContent;
  const userContext = policyContent?.data?.user_context;
  const riskFeatures = policyContent?.data?.risk_features || [];
  const complianceOverview = policyContent?.data?.compliance_overview;
  const violationDetails = policyContent?.data?.violation_details;

  // 如果没有数据，显示空状态而不是抛出错误
  if (!riskFeatures || riskFeatures.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-gray-500">暂无政策合规检测结果</p>
      </div>
    );
  }
  const violations = violationDetails ? Object.entries(violationDetails).map(([platform, countries]) => ({
    platform,
    country: "全球站点",
    items: countries.flatMap(c => c.policies.map((p, i) => ({
      id: `${platform}-${c.country}-${i}`,
      title: p.desc,
      description: p.desc,
      severity: p.tag.includes("高") ? "high" as const : p.tag.includes("中") ? "medium" as const : "low" as const,
    }))),
  })) : [];

  const productImage = userContext?.product_image || "/placeholder.svg";
  const riskBadge = userContext?.risk_badge || "高风险";
  const productTitle = userContext?.product_title_en || "JBL Tune 670NC";

  return (
    <div className="h-full overflow-auto p-6">
      {/* Product Overview */}
      <div className="flex gap-6 mb-8">
        <div className="w-64 flex-shrink-0">
          <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 mb-3">
            <SafeImage src={productImage || "/placeholder.svg"} alt="产品图片" className="w-full h-full object-cover" fallbackText="产品图片" />
            <div className={cn(
              "absolute top-2 left-2 px-2 py-1 text-white text-xs rounded flex items-center gap-1",
              riskBadge.includes("高") ? "bg-amber-500" : riskBadge.includes("中") ? "bg-yellow-500" : "bg-emerald-500"
            )}>
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              {riskBadge}
            </div>
          </div>
        </div>
        
        {/* AI Risk Summary */}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-indigo-600">⚡</span>
            <span className="text-sm font-medium text-indigo-600">智能识别出 {riskFeatures.length} 项风险特征</span>
            <button type="button" className="ml-auto text-sm text-gray-500 hover:text-gray-700">
              ↓ 下载合规清单
            </button>
          </div>
          
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">相关程度</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">风险特征</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">理由及建议</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {riskFeatures.map((feature, idx) => (
                  <tr key={idx} className={feature.relevance_level === "HIGH" ? "bg-red-50" : ""}>
                    <td className={cn(
                      "px-4 py-3 font-medium",
                      feature.relevance_level === "HIGH" ? "text-red-600" : "text-amber-600"
                    )}>
                      {feature.relevance_text || (feature.relevance_level === "HIGH" ? "非常相关" : "相关")}
                    </td>
                    <td className="px-4 py-3 text-gray-900">{feature.feature_name}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs leading-relaxed">
                      {feature.reason}
                      {feature.suggestion && (
                        <div className="mt-1 text-amber-600">⚠ {feature.suggestion}</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Compliance Overview */}
      <div className="mb-8">
        <h3 className="text-base font-semibold text-gray-900 mb-4">1. 合规概览</h3>
        <div className="border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">平台</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    限售
                  </span>
                </th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    无监管
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {complianceOverview?.rows?.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-3 font-medium text-gray-900">{row.platform}</td>
                  <td className="px-4 py-3 text-gray-600">{row.restricted_countries?.join(", ") || "/"}</td>
                  <td className="px-4 py-3 text-gray-600">{row.no_regulation_countries?.join(", ") || "/"}</td>
                </tr>
              )) || (
                <tr>
                  <td colSpan={3} className="px-4 py-3 text-center text-gray-500">暂无合规数据</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Violation List */}
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-4">2. 违规清单</h3>
        {violations.map((v, idx) => (
          <div key={idx} className="mb-6">
            <h4 className="text-sm font-medium text-gray-900 mb-3">2.{idx + 1} {v.platform}</h4>
            {v.items.map((item) => (
              <div key={item.id} className="mb-4 p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <span className={cn(
                    "w-2 h-2 rounded-full",
                    item.severity === "high" ? "bg-red-500" : item.severity === "medium" ? "bg-amber-500" : "bg-blue-500"
                  )} />
                  <span className="font-medium text-gray-900">{item.title}</span>
                </div>
                <p className="text-sm text-gray-600 ml-4">{item.description}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// Copyright Module (版权检测) - 按照参考图设计
function CopyrightModuleContent({ block }: { block: Block }) {
  const [activeTab, setActiveTab] = useState<"ai" | "global">("ai");
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string[]>([]);
  
  // Get real data from block.content
  const copyrightContent = block.content as CopyrightBlockContent;
  const analysisReport = copyrightContent?.data?.analysis_report;
  const tabs = copyrightContent?.data?.tabs;
  
  // Get AI detection items from real data
  const aiDetectionItems = tabs?.ai_tro_match?.similar_items?.map((item, idx) => ({
    id: item.id || `ai-${idx}`,
    imageUrl: item.image_url || "/placeholder.svg",
    brand: item.copyright_owner || "未知版权方",
    source: item.source_url || "",
    hasTro: item.tag?.includes("TRO") || false,
  })) || [];

  // Get global scan items from real data
  const globalScanItems = tabs?.global_scan?.items?.map((item, idx) => ({
    id: `gs-${idx}`,
    imageUrl: item.image_url || "/placeholder.svg",
    title: item.title || "未知标题",
    platform: item.platform?.toLowerCase() || "unknown",
    url: item.product_url || "",
    hasInfringement: item.risk_tags?.some(t => t.label.includes("侵权")) || false,
  })) || [];

  // No fallback - use real data only, show empty state if no data
  const displayAiItems = aiDetectionItems;
  const displayGlobalItems = globalScanItems;

  // 使用真实数据，不再硬编码 fallback
  const ipName = analysisReport?.ip_name || "未识别IP";
  const riskLevel = analysisReport?.risk_level || "待检测";
  const summaryText = analysisReport?.summary_text || "正在分析产品版权信息...";
  const referenceLinks = analysisReport?.reference_links || [];
  const similarCount = analysisReport?.similar_count || displayGlobalItems.length;
  
  // 从真实数据生成受理局分布，不再硬编码
  const jurisdictionMap = new Map<string, number>();
  displayAiItems.forEach(item => {
    // 尝试从 source URL 推断国家
    const url = item.source || "";
    let countryCode = "US"; // 默认
    if (url.includes(".cn") || url.includes("china")) countryCode = "CN";
    else if (url.includes(".eu") || url.includes("europe")) countryCode = "EU";
    else if (url.includes(".jp") || url.includes("japan")) countryCode = "JP";
    else if (url.includes(".uk") || url.includes("britain")) countryCode = "GB";
    jurisdictionMap.set(countryCode, (jurisdictionMap.get(countryCode) || 0) + 1);
  });
  
  const jurisdictions = Array.from(jurisdictionMap.entries()).map(([code, count]) => ({
    code,
    name: code === "US" ? "美国" : code === "CN" ? "中国" : code === "EU" ? "欧盟" : code === "JP" ? "日本" : code === "GB" ? "英国" : code,
    flag: getCountryFlag(code),
    count,
  })).filter(j => j.count > 0);

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case "amazon":
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
            <path d="M.045 18.02c.072-.116.187-.124.348-.022 3.636 2.11 7.594 3.166 11.87 3.166 2.852 0 5.668-.533 8.447-1.595l.315-.14c.138-.06.234-.1.293-.13.226-.088.39-.046.493.126.112.18.032.36-.24.54-.272.18-.578.39-.918.63-.34.24-.72.48-1.14.72-.42.24-.87.45-1.35.63-.48.18-.99.33-1.53.45-.54.12-1.11.18-1.71.18-2.04 0-3.93-.39-5.67-1.17-1.74-.78-3.24-1.86-4.5-3.24-.12-.12-.18-.24-.18-.36 0-.06.03-.12.09-.18l.33-.33c.06-.06.12-.09.18-.09.06 0 .12.03.18.09 1.08 1.08 2.34 1.92 3.78 2.52 1.44.6 2.97.9 4.59.9 1.44 0 2.82-.24 4.14-.72 1.32-.48 2.52-1.14 3.6-1.98.12-.12.24-.18.36-.18.06 0 .12.03.18.09l.33.33c.06.06.09.12.09.18 0 .12-.06.24-.18.36-1.26 1.02-2.7 1.8-4.32 2.34-1.62.54-3.3.81-5.04.81-1.86 0-3.63-.33-5.31-.99-1.68-.66-3.15-1.59-4.41-2.79-.06-.06-.09-.12-.09-.18 0-.06.03-.12.09-.18z"/>
          </svg>
        );
      case "walmart":
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
            <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 2.4c5.302 0 9.6 4.298 9.6 9.6s-4.298 9.6-9.6 9.6S2.4 17.302 2.4 12 6.698 2.4 12 2.4z"/>
          </svg>
        );
      case "ebay":
        return (
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
            <path d="M5.939 9.163c-.612 0-1.14.096-1.584.288-.444.192-.804.456-1.08.792-.276.336-.48.732-.612 1.188-.132.456-.198.948-.198 1.476 0 .528.066 1.02.198 1.476.132.456.336.852.612 1.188.276.336.636.6 1.08.792.444.192.972.288 1.584.288.612 0 1.14-.096 1.584-.288.444-.192.804-.456 1.08-.792.276-.336.48-.732.612-1.188.132-.456.198-.948.198-1.476 0-.528-.066-1.02-.198-1.476-.132-.456-.336-.852-.612-1.188-.276-.336-.636-.6-1.08-.792-.444-.192-.972-.288-1.584-.288z"/>
          </svg>
        );
      default:
        return <IconGlobe size={16} />;
    }
  };

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Product Info & AI Analysis */}
      <div className="w-72 flex-shrink-0 border-r border-gray-100 p-5 overflow-auto bg-white">
        {/* Product Image with Risk Badge */}
        <div className="relative mb-4">
          <div className="aspect-square rounded-xl overflow-hidden bg-gray-100">
            <SafeImage 
              src={displayAiItems[0]?.imageUrl || "/placeholder.svg"} 
              alt="产品图片" 
              className="w-full h-full object-cover"
              fallbackText="产品图片"
            />
          </div>
          <div className={cn(
            "absolute top-2 left-2 px-2 py-1 text-white text-xs font-medium rounded flex items-center gap-1",
            riskLevel.includes("高") ? "bg-red-500" : riskLevel.includes("中") ? "bg-amber-500" : "bg-emerald-500"
          )}>
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            {riskLevel}
          </div>
        </div>

        {/* AI Analysis Badge */}
        <div className="flex items-center gap-2 mb-3">
          <span className="text-indigo-500">🔮</span>
          <span className="text-sm font-medium text-indigo-600">版权IP智能识别</span>
        </div>

        {/* IP Name */}
        <div className="mb-4">
          <span className="text-xs text-gray-500">IP名称：</span>
          <span className="text-sm font-semibold text-gray-900 ml-1">{ipName}</span>
        </div>

        {/* AI Analysis Report */}
        <div className="mb-4 text-xs text-gray-600 leading-relaxed">
          <p>{summaryText}</p>
        </div>

        {/* Source Links - 使用真实数据，无数据时显示空状态 */}
        <div className="space-y-2 mb-4">
          {referenceLinks.length > 0 ? referenceLinks.slice(0, 2).map((link, idx) => (
            <a key={idx} href={link.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-indigo-600 hover:underline">
              <span className="text-amber-500">⭐</span>
              {link.url.substring(0, 35)}...
            </a>
          )) : (
            <p className="text-xs text-gray-400">暂无参考来源</p>
          )}
        </div>

        {/* Similar Sources Count */}
        <button type="button" className="text-xs text-indigo-600 hover:underline">
          相似来源 ({similarCount}条) &gt;
        </button>

        {/* Disclaimer */}
        <div className="mt-6 pt-4 border-t border-gray-100">
          <p className="text-[10px] text-gray-400 leading-relaxed">
            免责声明：检测结果由AI生成，仅供参考，建议人工核实确认准确性；检测结果版权仅供展示，所有权利归版权归属人所有
          </p>
        </div>

        {/* Jurisdiction Filter (受理局/国家) */}
        <div className="mt-6 pt-4 border-t border-gray-100">
          <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-1">
            受理局（国家）<span className="text-gray-400 text-xs cursor-help">ⓘ</span>
          </h4>
          <div className="space-y-2">
            {jurisdictions.map((j) => (
              <label key={j.code} className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={jurisdictionFilter.includes(j.code)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setJurisdictionFilter([...jurisdictionFilter, j.code]);
                      } else {
                        setJurisdictionFilter(jurisdictionFilter.filter(v => v !== j.code));
                      }
                    }}
                    className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500" 
                  />
                  <span className="text-sm text-gray-700">{j.flag} {j.name}</span>
                </div>
                <span className="text-sm text-gray-500">{j.count}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Right - Tabs Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Tab Headers */}
        <div className="flex-shrink-0 border-b border-gray-100 px-5 pt-4">
          <div className="flex gap-6">
            <button
              type="button"
              onClick={() => setActiveTab("ai")}
              className={cn(
                "pb-3 text-sm font-medium transition-colors relative",
                activeTab === "ai" 
                  ? "text-indigo-600" 
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              睿观AI检测
              {activeTab === "ai" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("global")}
              className={cn(
                "pb-3 text-sm font-medium transition-colors relative",
                activeTab === "global" 
                  ? "text-indigo-600" 
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              全网扫描 (9)
              {activeTab === "global" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
              )}
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-auto p-5">
          {activeTab === "ai" ? (
            <>
              {/* Risk Count */}
              <div className="flex items-center gap-2 mb-4">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span className="text-sm text-gray-700">低风险（{displayAiItems.length}）</span>
              </div>

              {/* AI Detection Grid */}
              <div className="grid grid-cols-4 gap-4">
                {displayAiItems.map((item) => (
                  <div
                    key={item.id}
                    className="group rounded-xl border border-gray-200 bg-white overflow-hidden transition-all hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
                  >
                    {/* TRO Badge */}
                    {item.hasTro && (
                      <div className="px-2 py-1 bg-purple-100 text-purple-600 text-[10px] font-medium flex items-center gap-1">
                        <span className="w-1 h-1 rounded-full bg-purple-500" />
                        TRO维权史
                      </div>
                    )}
                    
                    {/* Image */}
                    <div className="aspect-square bg-indigo-50 flex items-center justify-center p-4">
                      <SafeImage 
                        src={item.imageUrl || "/placeholder.svg"} 
                        alt="" 
                        className="w-full h-full object-contain"
                        fallbackText="图片"
                      />
                    </div>
                    
                    {/* Info */}
                    <div className="p-3 border-t border-gray-100">
                      <div className="flex items-center gap-1 text-xs text-gray-500 mb-1">
                        <span>版权</span>
                        <span className="font-medium text-gray-900 truncate">{item.brand}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-gray-400">
                        <span>来源</span>
                        <span className="text-indigo-600 truncate">{item.source}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              {/* Source Count */}
              <div className="mb-4">
                <span className="text-sm text-gray-700">共 {displayGlobalItems.length} 条相似来源</span>
              </div>

              {/* Global Scan Grid */}
              <div className="grid grid-cols-4 gap-4">
                {displayGlobalItems.map((item) => (
                  <div
                    key={item.id}
                    className="group rounded-xl border border-gray-200 bg-white overflow-hidden transition-all hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
                  >
                    {/* Infringement Badge */}
                    {item.hasInfringement && (
                      <div className="px-2 py-1 bg-purple-100 text-purple-600 text-[10px] font-medium flex items-center gap-1">
                        <span className="w-1 h-1 rounded-full bg-purple-500" />
                        标记为疑似侵权
                      </div>
                    )}
                    
                    {/* Image */}
                    <div className="aspect-square bg-indigo-50 flex items-center justify-center p-4">
                      <SafeImage 
                        src={item.imageUrl || "/placeholder.svg"} 
                        alt="" 
                        className="w-full h-full object-contain"
                        fallbackText="图片"
                      />
                    </div>
                    
                    {/* Info */}
                    <div className="p-3 border-t border-gray-100">
                      <p className="text-xs font-medium text-gray-900 truncate mb-2">{item.title}</p>
                      <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                        <span className="text-gray-400">{getPlatformIcon(item.platform)}</span>
                        <span className="text-indigo-600 truncate">{item.url}</span>
                        <span className="ml-auto">↗</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Radar Overview Module
function RadarOverviewContent({ block }: { block: Block }) {
  // Get real data from block.content
  const radarContent = block.content as RadarBlockContent;
  const data = radarContent?.data;
  
  const overallScore = data?.overall_score || 75;
  const overallRisk = data?.overall_risk || "high";
  const riskFactors = data?.risk_factors || [];
  const summary = data?.summary;
  
  const riskLabel = overallRisk === "high" ? "高风险" : overallRisk === "medium" ? "中风险" : "低风险";
  const riskBgColor = overallRisk === "high" ? "bg-amber-500" : overallRisk === "medium" ? "bg-yellow-500" : "bg-emerald-500";

  return (
    <div className="h-full overflow-auto p-6">
      {/* Product with Risk Badge */}
      <div className="flex gap-6 mb-8">
        <div className="w-80 flex-shrink-0">
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100">
            <SafeImage src="/placeholder.svg" alt="产品图片" className="w-full h-full object-cover" fallbackText="产品图片" />
            <div className={cn(
              "absolute top-3 left-3 px-3 py-1.5 text-white text-sm font-medium rounded-lg flex items-center gap-2",
              riskBgColor
            )}>
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              {riskLabel}
            </div>
          </div>
          <h3 className="mt-4 text-base font-semibold text-gray-900 line-clamp-3">
            {summary?.recommendation || "产品风险评估"}
          </h3>
          <p className="mt-2 text-sm text-gray-500 line-clamp-4">
            综合风险评分: {overallScore}分，共检测到 {summary?.total_risks || riskFactors.length} 项风险因素
          </p>
        </div>

        {/* AI Risk Summary */}
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-indigo-600">⚡</span>
            <span className="text-sm font-medium text-indigo-600">智能识别出 {riskFactors.length || 4} 项风险特征</span>
            <button type="button" className="ml-auto text-sm text-gray-500 hover:text-gray-700">
              ↓ 下载合规清单
            </button>
          </div>
          
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">相关程度</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">风险特征</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">理由及建议</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {riskFactors.map((factor, idx) => (
                  <tr key={idx} className={factor.level === "high" ? "bg-red-50" : ""}>
                    <td className={cn(
                      "px-4 py-3 font-medium",
                      factor.level === "high" ? "text-red-600" : "text-amber-600"
                    )}>
                      {factor.level === "high" ? "非常相关" : "相关"}
                    </td>
                    <td className="px-4 py-3 text-gray-900">{factor.name}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs leading-relaxed">
                      {factor.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main Result Drawer Component
export function ResultDrawer({
  isOpen,
  onClose,
  blocks,
  overallRisk,
  riskScore,
}: ResultDrawerProps) {
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<CardItem | null>(null);
  const [selectedWord, setSelectedWord] = useState<RiskWord | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  // 新增：存储选中的原始结果数据用于新的模块化组件
  const [selectedPatentResult, setSelectedPatentResult] = useState<PatentResult | null>(null);
  const [selectedInventionPatentResult, setSelectedInventionPatentResult] = useState<InventionPatentResult | null>(null);
  const [selectedTrademarkResult, setSelectedTrademarkResult] = useState<TrademarkResult | null>(null);
  const [selectedTextTrademarkKeyword, setSelectedTextTrademarkKeyword] = useState<TextTrademarkKeyword | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIsClosing(false);
    }
  }, [isOpen]);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
      setActiveModule(null);
      setSelectedCard(null);
      setSelectedWord(null);
      // 清除新的模块化组件状态
      setSelectedPatentResult(null);
      setSelectedInventionPatentResult(null);
      setSelectedTrademarkResult(null);
      setSelectedTextTrademarkKeyword(null);
    }, 300);
  };

  const selectedBlock = blocks.find((b) => b.id === activeModule);
  
  // 从真实数据中获取原始结果列表
  const getPatentResults = (block: Block | undefined): PatentResult[] => {
    if (!block || block.type !== 'patent') return [];
    const content = block.content as PatentBlockContent;
    return content?.data?.results || [];
  };

  const getInventionPatentResults = (block: Block | undefined): InventionPatentResult[] => {
    if (!block || block.type !== 'invention_patent') return [];
    const content = block.content as InventionPatentBlockContent;
    return content?.data?.results || [];
  };

  const getTrademarkResults = (block: Block | undefined): TrademarkResult[] => {
    if (!block || block.type !== 'trademark') return [];
    const content = block.content as TrademarkBlockContent;
    return content?.data?.results || [];
  };

  const getTextTrademarkKeywords = (block: Block | undefined): TextTrademarkKeyword[] => {
    if (!block || block.type !== 'text_trademark') return [];
    const content = block.content as TextTrademarkBlockContent;
    return content?.data?.results || [];
  };

  // 获取当前模块的原始结果列表
  const patentResults = getPatentResults(selectedBlock);
  const inventionPatentResults = getInventionPatentResults(selectedBlock);
  const trademarkResults = getTrademarkResults(selectedBlock);
  const textTrademarkKeywords = getTextTrademarkKeywords(selectedBlock);

  // 计算当前选中项的索引
  const currentPatentIndex = selectedPatentResult 
    ? patentResults.findIndex(r => r.card_view.id === selectedPatentResult.card_view.id) 
    : -1;
  const currentInventionPatentIndex = selectedInventionPatentResult 
    ? inventionPatentResults.findIndex(r => r.card_view.id === selectedInventionPatentResult.card_view.id) 
    : -1;
  const currentTrademarkIndex = selectedTrademarkResult 
    ? trademarkResults.findIndex(r => r.card_view.id === selectedTrademarkResult.card_view.id) 
    : -1;
  const currentTextTrademarkIndex = selectedTextTrademarkKeyword 
    ? textTrademarkKeywords.findIndex(k => k.keyword === selectedTextTrademarkKeyword.keyword) 
    : -1;

  // 从真实数据中获取卡片列表用于导航
  const getCardsFromBlock = (block: Block | undefined): CardItem[] => {
    if (!block) return [];
    
    if (block.type === 'patent') {
      const content = block.content as PatentBlockContent;
      return content?.data?.results?.map((result, index) => {
        const cardView = result.card_view;
        const detailView = result.detail_view;
        const riskLevel = cardView.risk_tags?.[0]?.level?.toLowerCase() as "high" | "medium" | "low" | "safe" || "medium";
        return {
          id: cardView.id || `patent-${index}`,
          title: cardView.title_cn || cardView.title_en || "未知专利",
          subtitle: cardView.title_en || cardView.title_cn || "",
          imageUrl: cardView.thumbnail_url || "/placeholder.svg",
          country: cardView.country_name || "未知",
          countryFlag: getCountryFlag(cardView.country_code || ""),
          registrationNo: cardView.patent_no || "",
          owner: detailView?.people?.assignee?.[0] || "未知权利人",
          status: detailView?.status_badge?.label || "有效",
          riskLevel,
          similarity: detailView?.visual_comparison?.similarity_score || 0,
          data: {},
        };
      }) || [];
    }
    
    if (block.type === 'trademark') {
      const content = block.content as TrademarkBlockContent;
      return content?.data?.results?.map((result, index) => {
        const cardView = result.card_view;
        const riskLevel = cardView.risk_tag?.is_flagged ? "high" : "medium";
        return {
          id: cardView.id || `trademark-${index}`,
          title: cardView.brand_name || "未知商标",
          subtitle: "商标",
          imageUrl: cardView.logo_url || "",
          country: cardView.jurisdiction?.name || "未知",
          countryFlag: cardView.jurisdiction?.flag || getCountryFlag(cardView.jurisdiction?.code || ""),
          registrationNo: cardView.reg_no || "",
          owner: cardView.owner || "未知权利人",
          status: cardView.risk_tag?.label || "已注册",
          riskLevel: riskLevel as "high" | "medium" | "low" | "safe",
          similarity: 0,
          data: {},
        };
      }) || [];
    }
    
    return [];
  };
  
  const cards = getCardsFromBlock(selectedBlock);
  const currentCardIndex = selectedCard ? cards.findIndex(c => c.id === selectedCard.id) : -1;

  if (!isOpen && !isClosing) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/20 backdrop-blur-sm transition-opacity duration-300",
          isClosing ? "opacity-0" : "opacity-100"
        )}
        onClick={handleClose}
      />

      {/* Drawer */}
      <div
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full max-w-[1400px] shadow-2xl transition-transform duration-300 ease-out bg-white",
          isClosing ? "translate-x-full" : "translate-x-0"
        )}
      >
        {/* Left Navigation (1/5) */}
        <div className="w-44 flex-shrink-0 border-r border-gray-100 bg-gray-50/50 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-100">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <span>工作空间</span>
              <IconChevronRight size={14} />
              <span className="font-medium text-gray-900">检测详情</span>
            </div>
          </div>

          {/* Risk Score */}
          <div className="p-4 border-b border-gray-100">
            <div className={cn(
              "relative rounded-2xl p-4 text-center",
              riskBgColors[overallRisk]
            )}>
              <div className={cn(
                "text-4xl font-bold mb-1",
                riskColors[overallRisk]
              )}>
                {riskScore}
              </div>
              <div className="flex items-center justify-center gap-1.5">
                <span className={cn("w-2 h-2 rounded-full", riskDotColors[overallRisk])} />
                <span className={cn("text-sm font-medium", riskColors[overallRisk])}>
                  {riskLabels[overallRisk]}
                </span>
              </div>
              {/* Radar visualization placeholder */}
              <div className="mt-3 flex justify-center">
                <div className="w-16 h-16 rounded-full border-2 border-current opacity-20" />
              </div>
            </div>
          </div>

          {/* Module List */}
          <nav className="flex-1 overflow-auto p-2">
            <ul className="space-y-1">
              {blocks.map((block) => {
                const IconComponent = moduleIcons[block.type] || IconRadar;
                const label = moduleLabels[block.type] || block.title;
                const isActive = activeModule === block.id;

                return (
                  <li key={block.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModule(block.id);
                        setSelectedCard(null);
                        setSelectedWord(null);
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-all",
                        isActive
                          ? "bg-white shadow-sm border border-indigo-100 text-indigo-600"
                          : "text-gray-600 hover:bg-white hover:shadow-sm"
                      )}
                    >
                      <IconComponent size={18} />
                      <span className="flex-1 truncate text-xs">{label}</span>
                    </button>
                    {/* Risk indicator */}
                    <div className="ml-9 mt-1 flex items-center gap-1 text-[10px]">
                      <span className={cn("w-1.5 h-1.5 rounded-full", riskDotColors[block.riskLevel])} />
                      <span className={cn(riskColors[block.riskLevel])}>
                        {block.riskLevel === "high" ? "疑似侵权" : block.riskLevel === "medium" ? "高风险" : "低风险"}
                      </span>
                    </div>
                  </li>
                );
              })}

              {/* Generate Report Button */}
              <li className="pt-4">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs text-gray-600 hover:bg-white hover:shadow-sm transition-all"
                >
                  <IconFileText size={18} />
                  <span>生成检测报告</span>
                </button>
              </li>
            </ul>
          </nav>
        </div>

        {/* Main Content Area (4/5 - detail drawer width) */}
        <div className={cn(
          "flex-1 flex overflow-hidden transition-all duration-300",
          (selectedCard || selectedWord || selectedPatentResult || selectedInventionPatentResult || selectedTrademarkResult || selectedTextTrademarkKeyword) ? "mr-96" : ""
        )}>
          {!activeModule ? (
            // Overview when no module selected
            <div className="flex-1 overflow-auto">
              <RadarOverviewContent block={blocks[0]} />
            </div>
          ) : selectedBlock?.type === "patent" ? (
            <PatentModuleContent
              block={selectedBlock}
              onSelectCard={setSelectedCard}
              selectedCard={selectedCard}
              onSelectPatentResult={setSelectedPatentResult}
            />
          ) : selectedBlock?.type === "invention_patent" ? (
            <InventionPatentModuleContent
              block={selectedBlock}
              onSelectCard={setSelectedCard}
              selectedCard={selectedCard}
              onSelectInventionPatentResult={setSelectedInventionPatentResult}
            />
          ) : selectedBlock?.type === "trademark" ? (
            <TrademarkModuleContent
              block={selectedBlock}
              onSelectCard={setSelectedCard}
              selectedCard={selectedCard}
              onSelectTrademarkResult={setSelectedTrademarkResult}
            />
          ) : selectedBlock?.type === "text_trademark" ? (
            <TextTrademarkModuleContent
              block={selectedBlock}
              onSelectWord={setSelectedWord}
              onSelectTextTrademarkKeyword={setSelectedTextTrademarkKeyword}
            />
          ) : selectedBlock?.type === "policy" ? (
            <PolicyModuleContent block={selectedBlock} />
          ) : selectedBlock?.type === "copyright" ? (
            <CopyrightModuleContent block={selectedBlock} />
          ) : (
            <RadarOverviewContent block={selectedBlock || blocks[0]} />
          )}
        </div>

        {/* Detail Drawer - 使用新的模块化组件 */}
        {selectedPatentResult && selectedBlock?.type === 'patent' && (
          <div className="absolute right-0 top-0 bottom-0 w-96 z-10">
            <PatentDetailDrawer
              patent={selectedPatentResult}
              onClose={() => setSelectedPatentResult(null)}
              onPrev={() => {
                if (currentPatentIndex > 0) {
                  setSelectedPatentResult(patentResults[currentPatentIndex - 1]);
                }
              }}
              onNext={() => {
                if (currentPatentIndex < patentResults.length - 1) {
                  setSelectedPatentResult(patentResults[currentPatentIndex + 1]);
                }
              }}
              hasPrev={currentPatentIndex > 0}
              hasNext={currentPatentIndex < patentResults.length - 1}
            />
          </div>
        )}

        {selectedInventionPatentResult && selectedBlock?.type === 'invention_patent' && (
          <div className="absolute right-0 top-0 bottom-0 w-96 z-10">
            <InventionPatentDetailDrawer
              patent={selectedInventionPatentResult}
              onClose={() => setSelectedInventionPatentResult(null)}
              onPrev={() => {
                if (currentInventionPatentIndex > 0) {
                  setSelectedInventionPatentResult(inventionPatentResults[currentInventionPatentIndex - 1]);
                }
              }}
              onNext={() => {
                if (currentInventionPatentIndex < inventionPatentResults.length - 1) {
                  setSelectedInventionPatentResult(inventionPatentResults[currentInventionPatentIndex + 1]);
                }
              }}
              hasPrev={currentInventionPatentIndex > 0}
              hasNext={currentInventionPatentIndex < inventionPatentResults.length - 1}
            />
          </div>
        )}

        {selectedTrademarkResult && selectedBlock?.type === 'trademark' && (
          <div className="absolute right-0 top-0 bottom-0 w-96 z-10">
            <TrademarkDetailDrawer
              trademark={selectedTrademarkResult}
              onClose={() => setSelectedTrademarkResult(null)}
              onPrev={() => {
                if (currentTrademarkIndex > 0) {
                  setSelectedTrademarkResult(trademarkResults[currentTrademarkIndex - 1]);
                }
              }}
              onNext={() => {
                if (currentTrademarkIndex < trademarkResults.length - 1) {
                  setSelectedTrademarkResult(trademarkResults[currentTrademarkIndex + 1]);
                }
              }}
              hasPrev={currentTrademarkIndex > 0}
              hasNext={currentTrademarkIndex < trademarkResults.length - 1}
            />
          </div>
        )}

        {selectedTextTrademarkKeyword && selectedBlock?.type === 'text_trademark' && (
          <div className="absolute right-0 top-0 bottom-0 w-96 z-10">
            <TextTrademarkDetailDrawer
              keyword={selectedTextTrademarkKeyword}
              onClose={() => setSelectedTextTrademarkKeyword(null)}
              onPrev={() => {
                if (currentTextTrademarkIndex > 0) {
                  setSelectedTextTrademarkKeyword(textTrademarkKeywords[currentTextTrademarkIndex - 1]);
                }
              }}
              onNext={() => {
                if (currentTextTrademarkIndex < textTrademarkKeywords.length - 1) {
                  setSelectedTextTrademarkKeyword(textTrademarkKeywords[currentTextTrademarkIndex + 1]);
                }
              }}
              hasPrev={currentTextTrademarkIndex > 0}
              hasNext={currentTextTrademarkIndex < textTrademarkKeywords.length - 1}
            />
          </div>
        )}

        {/* 保留旧的 DetailDrawer 作为后备（用于其他模块类型） */}
        {selectedCard && !selectedPatentResult && !selectedInventionPatentResult && !selectedTrademarkResult && (
          <div className="absolute right-0 top-0 bottom-0 w-96 z-10">
            <DetailDrawer
              item={selectedCard}
              type={selectedBlock?.type || "patent"}
              onClose={() => setSelectedCard(null)}
              onPrev={() => {
                if (currentCardIndex > 0) {
                  setSelectedCard(cards[currentCardIndex - 1]);
                }
              }}
              onNext={() => {
                if (currentCardIndex < cards.length - 1) {
                  setSelectedCard(cards[currentCardIndex + 1]);
                }
              }}
              hasPrev={currentCardIndex > 0}
              hasNext={currentCardIndex < cards.length - 1}
            />
          </div>
        )}

        {selectedWord && !selectedTextTrademarkKeyword && (
          <div className="absolute right-0 top-0 bottom-0 w-96 z-10">
            <RiskWordDetail
              word={selectedWord}
              onClose={() => setSelectedWord(null)}
              onPrev={() => {}}
              onNext={() => {}}
            />
          </div>
        )}
      </div>
    </>
  );
}
