import { create } from 'zustand';

import type { PeriodKey } from '../lib/dates';

export type DashboardView = 'month' | 'history';
/** History range: the running year, or every month since the first expense. */
export type HistoryRange = 'year' | 'all';

export type Toast = {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

type UiState = {
  /** Month shown on Home (and later Dashboard); null = the running month. */
  selectedPeriod: PeriodKey | null;
  setSelectedPeriod: (period: PeriodKey | null) => void;
  dashboardView: DashboardView;
  setDashboardView: (view: DashboardView) => void;
  /** History group filter; null = all categories. */
  historyGroupId: string | null;
  setHistoryGroupId: (groupId: string | null) => void;
  historyRange: HistoryRange;
  setHistoryRange: (range: HistoryRange) => void;
  toast: Toast | null;
  showToast: (toast: Omit<Toast, 'id'>) => void;
  /** Hides the toast; with an id, only if that toast is still showing. */
  hideToast: (id?: number) => void;
  /** Measured tab bar height, so toasts sit just above it. */
  tabBarHeight: number;
  setTabBarHeight: (height: number) => void;
  /** Height of the focused screen's pinned footer (e.g. Add expense), so toasts don't cover it. */
  footerHeight: number;
  setFooterHeight: (height: number) => void;
  /** False while a pushed screen (no tab bar) is focused, so toasts drop to the safe area. */
  overTabs: boolean;
  setOverTabs: (overTabs: boolean) => void;
};

let nextToastId = 1;

export const useUiStore = create<UiState>((set) => ({
  selectedPeriod: null,
  setSelectedPeriod: (selectedPeriod) => set({ selectedPeriod }),
  dashboardView: 'month',
  setDashboardView: (dashboardView) => set({ dashboardView }),
  historyGroupId: null,
  setHistoryGroupId: (historyGroupId) => set({ historyGroupId }),
  historyRange: 'year',
  setHistoryRange: (historyRange) => set({ historyRange }),
  toast: null,
  showToast: (toast) => set({ toast: { ...toast, id: nextToastId++ } }),
  hideToast: (id) => set((s) => (id === undefined || s.toast?.id === id ? { toast: null } : s)),
  tabBarHeight: 0,
  setTabBarHeight: (tabBarHeight) => set({ tabBarHeight }),
  footerHeight: 0,
  setFooterHeight: (footerHeight) => set({ footerHeight }),
  overTabs: true,
  setOverTabs: (overTabs) => set({ overTabs }),
}));
