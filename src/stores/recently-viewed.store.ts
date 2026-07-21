import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface RecentlyViewedItem {
  id: string;
  title: string;
  price: number;
  type: string;
  address: string;
  image_url?: string;
  bedrooms?: number;
  bathrooms?: number;
  owner_name?: string;
  owner_verified?: boolean;
  is_furnished?: boolean;
  has_parking?: boolean;
  has_lift?: boolean;
  has_generator?: boolean;
  location?: {
    area?: string;
    upazila?: string;
    district?: string;
  };
  viewedAt: number;
}

interface RecentlyViewedState {
  items: RecentlyViewedItem[];
  addItem: (item: Omit<RecentlyViewedItem, 'viewedAt'>) => void;
  clearAll: () => void;
}

const MAX_ITEMS = 20;

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          const filtered = state.items.filter((i) => i.id !== item.id);
          return {
            items: [{ ...item, viewedAt: Date.now() }, ...filtered].slice(0, MAX_ITEMS),
          };
        }),
      clearAll: () => set({ items: [] }),
    }),
    {
      name: 'nestora-recently-viewed',
      version: 2,
      migrate: () => ({ items: [] }),
    }
  )
);
