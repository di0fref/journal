import { create } from 'zustand';
import { table } from '@devvai/devv-code-backend';
import { useAuthStore } from './auth-store';

const TABLE_ID = 'f2aprpw1rncw';

export interface Horse {
  _id: string;
  _uid: string;
  name: string;
  father: string;
  mother: string;
  sex: 'stallion' | 'mare' | 'gelding';
  date_of_birth: string;
  breed: string;
  registration_number: string;
  current_status: string;
  image_url: string;
  color: string;
  created_at: string;
}

interface HorsesState {
  horses: Horse[];
  loading: boolean;
  error: string | null;
  
  fetchHorses: () => Promise<void>;
  addHorse: (horse: Omit<Horse, '_id' | '_uid' | 'created_at'>) => Promise<void>;
  updateHorse: (id: string, horse: Partial<Horse>) => Promise<void>;
  deleteHorse: (id: string) => Promise<void>;
  getHorseById: (id: string) => Horse | undefined;
}

export const useHorsesStore = create<HorsesState>((set, get) => ({
  horses: [],
  loading: false,
  error: null,

  fetchHorses: async () => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      const result = await table.getItems(TABLE_ID, {
        query: { _uid: userId },
        sort: 'created_at',
        order: 'desc',
        limit: 100
      });

      set({ horses: result.items as Horse[], loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch horses';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  addHorse: async (horseData) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      const newHorse = {
        ...horseData,
        _uid: userId,
        created_at: new Date().toISOString()
      };

      await table.addItem(TABLE_ID, newHorse);
      
      // Refresh the list
      await get().fetchHorses();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte lägga till häst';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  updateHorse: async (id, horseData) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      await table.updateItem(TABLE_ID, {
        _uid: userId,
        _id: id,
        ...horseData
      });

      // Refresh the list
      await get().fetchHorses();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update horse';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  deleteHorse: async (id) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      await table.deleteItem(TABLE_ID, {
        _uid: userId,
        _id: id
      });

      // Refresh the list
      await get().fetchHorses();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte radera häst';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  getHorseById: (id) => {
    return get().horses.find(horse => horse._id === id);
  }
}));
