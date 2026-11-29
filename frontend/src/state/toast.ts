import { create } from 'zustand';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

interface ToastState {
  message: string | null;
  action: ToastAction | null;
  show: (message: string, action?: ToastAction) => void;
  hide: () => void;
}

/** Toast toàn ứng dụng (ví dụ MSG10 sau khi lưu, MSG33 kèm "Thử lại"); tự ẩn sau vài giây ở `Toast`. */
export const useToastStore = create<ToastState>((set) => ({
  message: null,
  action: null,
  show: (message, action) => set({ message, action: action ?? null }),
  hide: () => set({ message: null, action: null }),
}));
