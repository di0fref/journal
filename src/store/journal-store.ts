import { create } from 'zustand';
import { table } from '@devvai/devv-code-backend';

export interface JournalEntry {
  _id: string;
  _uid: string;
  horse_id: string;
  category_id: string;
  entry_date: string;
  notes: string;
  image_url?: string;
  cost?: number;
  created_at: string;
}

export interface Category {
  _id: string;
  _uid: string;
  name: string;
  description: string;
  color_code: string;
}

interface JournalStore {
  entries: JournalEntry[];
  categories: Category[];
  isLoading: boolean;
  
  fetchEntries: () => Promise<void>;
  fetchCategories: () => Promise<void>;
  addEntry: (entry: Omit<JournalEntry, '_id' | '_uid' | 'created_at'>) => Promise<void>;
  updateEntry: (id: string, uid: string, updates: Partial<JournalEntry>) => Promise<void>;
  deleteEntry: (id: string, uid: string) => Promise<void>;
  
  addCategory: (category: Omit<Category, '_id' | '_uid'>) => Promise<void>;
  updateCategory: (id: string, uid: string, updates: Partial<Category>) => Promise<void>;
  
  getEntriesByHorse: (horseId: string) => JournalEntry[];
  getCategoryById: (categoryId: string) => Category | undefined;
}

export const useJournalStore = create<JournalStore>((set, get) => ({
  entries: [],
  categories: [],
  isLoading: false,

  fetchEntries: async () => {
    set({ isLoading: true });
    try {
      const response = await table.getItems('f2apsjfkjbb4', {
        sort: 'created_at',
        order: 'desc',
        limit: 100
      });
      
      set({ entries: response.items as JournalEntry[] });
    } catch (error) {
      console.error('Failed to fetch entries:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  fetchCategories: async () => {
    try {
      const response = await table.getItems('f2aps419kk5c', {
        limit: 100
      });
      
      set({ categories: response.items as Category[] });
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  },

  addEntry: async (entry) => {
    try {
      const newEntry = {
        ...entry,
        created_at: new Date().toISOString()
      };
      
      await table.addItem('f2apsjfkjbb4', newEntry);
      
      await get().fetchEntries();
    } catch (error) {
      console.error('Failed to add entry:', error);
      throw error;
    }
  },

  updateEntry: async (id, uid, updates) => {
    try {
      await table.updateItem('f2apsjfkjbb4', {
        _id: id,
        _uid: uid,
        ...updates
      });
      
      await get().fetchEntries();
    } catch (error) {
      console.error('Failed to update entry:', error);
      throw error;
    }
  },

  deleteEntry: async (id, uid) => {
    try {
      await table.deleteItem('f2apsjfkjbb4', {
        _id: id,
        _uid: uid
      });
      
      set(state => ({
        entries: state.entries.filter(e => e._id !== id)
      }));
    } catch (error) {
      console.error('Failed to delete entry:', error);
      throw error;
    }
  },

  addCategory: async (category) => {
    try {
      await table.addItem('f2aps419kk5c', category);
      
      await get().fetchCategories();
    } catch (error) {
      console.error('Failed to add category:', error);
      throw error;
    }
  },

  updateCategory: async (id, uid, updates) => {
    try {
      await table.updateItem('f2aps419kk5c', {
        _id: id,
        _uid: uid,
        ...updates
      });
      
      await get().fetchCategories();
    } catch (error) {
      console.error('Failed to update category:', error);
      throw error;
    }
  },

  getEntriesByHorse: (horseId) => {
    return get().entries.filter(e => e.horse_id === horseId);
  },

  getCategoryById: (categoryId) => {
    return get().categories.find(c => c._id === categoryId);
  }
}));
