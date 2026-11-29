import { create } from 'zustand';

interface SpaceState {
  /** Không gian đang chọn (cá nhân hoặc nhóm); mọi API `/spaces/{sid}/…` dùng id này. */
  spaceId: string | null;
  setSpaceId: (id: string | null) => void;
  reset: () => void;
}

export const useSpaceStore = create<SpaceState>((set) => ({
  spaceId: null,
  setSpaceId: (spaceId) => set({ spaceId }),
  reset: () => set({ spaceId: null }),
}));
