import { create } from 'zustand';

interface UIState {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (isOpen: boolean) => void;
  
  // Example for global modals if needed
  // isSearchOpen: boolean;
  // toggleSearch: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  isSidebarOpen: false, // Default closed on mobile, ignored on desktop via CSS
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
}));
