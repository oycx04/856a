/**
 * DetailDrawer 模块化组件统一导出
 * 
 * 包含各检测模块的详情抽屉组件和共享组件
 */

// 共享组件
export { DrawerHeader } from './shared/DrawerHeader';
export { StatusBadge } from './shared/StatusBadge';
export { Timeline } from './shared/Timeline';
export { FieldList } from './shared/FieldList';
export { VisualComparison } from './shared/VisualComparison';
export { NavigationButtons } from './shared/NavigationButtons';

// 详情抽屉组件
export { PatentDetailDrawer } from './PatentDetailDrawer';
export { InventionPatentDetailDrawer } from './InventionPatentDetailDrawer';
export { TrademarkDetailDrawer } from './TrademarkDetailDrawer';
export { TextTrademarkDetailDrawer } from './TextTrademarkDetailDrawer';

// 类型导出
export type { DrawerHeaderProps } from './shared/DrawerHeader';
export type { StatusBadgeProps } from './shared/StatusBadge';
export type { TimelineProps, TimelineEventItem } from './shared/Timeline';
export type { FieldListProps, FieldItem } from './shared/FieldList';
export type { VisualComparisonProps } from './shared/VisualComparison';
export type { NavigationButtonsProps } from './shared/NavigationButtons';
