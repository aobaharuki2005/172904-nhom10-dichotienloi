import { create } from 'zustand';

interface ToastState {
  message: string | null;
  show: (message: string) => void;
  hide: () => void;
}

/** Toast toàn ứng dụng (ví dụ MSG10 sau khi lưu); tự ẩn sau vài giây ở `Toast`. */
export const useToastStore = create<ToastState>((set) => ({
  message: null,
  show: (message) => set({ message }),
  hide: () => set({ message: null }),
}));
