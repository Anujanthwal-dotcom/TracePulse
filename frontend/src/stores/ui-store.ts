import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ToastVariant = 'info' | 'success' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface UiState {
  sidebarCollapsed: boolean;
  digestEnabled: boolean;
  anomalyAlerts: boolean;
  compactTables: boolean;
  newQueryNonce: number;
  toasts: ToastItem[];
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setDigestEnabled: (enabled: boolean) => void;
  setAnomalyAlerts: (enabled: boolean) => void;
  setCompactTables: (compact: boolean) => void;
  triggerNewQuery: () => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      digestEnabled: true,
      anomalyAlerts: true,
      compactTables: false,
      newQueryNonce: 0,
      toasts: [],
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setDigestEnabled: (digestEnabled) => set({ digestEnabled }),
      setAnomalyAlerts: (anomalyAlerts) => set({ anomalyAlerts }),
      setCompactTables: (compactTables) => set({ compactTables }),
      triggerNewQuery: () => set((state) => ({ newQueryNonce: state.newQueryNonce + 1 })),
      pushToast: (toast) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        set((state) => ({
          toasts: [...state.toasts.slice(-3), { ...toast, id }],
        }));
        setTimeout(() => {
          set((state) => ({
            toasts: state.toasts.filter((t) => t.id !== id),
          }));
        }, 4500);
      },
      dismissToast: (id) =>
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        })),
    }),
    {
      name: 'tracepulse-ui-prefs',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        digestEnabled: state.digestEnabled,
        anomalyAlerts: state.anomalyAlerts,
        compactTables: state.compactTables,
      }),
    },
  ),
);
