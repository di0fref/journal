import { create } from 'zustand';
import { table } from '@devvai/devv-code-backend';
import { useAuthStore } from './auth-store';

const VACCINATIONS_TABLE_ID = 'f2apt9o74yrk';

export interface Vaccination {
  _id: string;
  _uid: string;
  horse_id: string;
  vaccination_date: string;
  vaccine_name: string;
  next_date: string;
  veterinarian: string;
  certificate_url?: string;
  notes?: string;
  created_at: string;
}

interface VaccinationsState {
  vaccinations: Vaccination[];
  loading: boolean;
  error: string | null;
  
  // CRUD Operations
  fetchVaccinations: () => Promise<void>;
  fetchByHorse: (horseId: string) => Promise<Vaccination[]>;
  addVaccination: (data: Omit<Vaccination, '_id' | '_uid' | 'created_at'>) => Promise<void>;
  updateVaccination: (id: string, data: Partial<Vaccination>) => Promise<void>;
  deleteVaccination: (id: string) => Promise<void>;
  
  // Alert helpers
  getUpcomingVaccinations: (daysAhead?: number) => Vaccination[];
  getOverdueVaccinations: () => Vaccination[];
}

export const useVaccinationsStore = create<VaccinationsState>((set, get) => ({
  vaccinations: [],
  loading: false,
  error: null,

  fetchVaccinations: async () => {
    try {
      set({ loading: true, error: null });
      const uid = useAuthStore.getState().user?.uid;
      if (!uid) throw new Error('Användaren är inte autentiserad');

      const response = await table.getItems(VACCINATIONS_TABLE_ID);

      set({ 
        vaccinations: response.items as Vaccination[], 
        loading: false 
      });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Kunde inte hämta vaccinationer',
        loading: false 
      });
    }
  },

  fetchByHorse: async (horseId: string) => {
    try {
      const uid = useAuthStore.getState().user?.uid;
      if (!uid) throw new Error('User not authenticated');

      const response = await table.getItems(VACCINATIONS_TABLE_ID, {
        query: {
          horse_id: horseId,
        },
      });

      return response.items as Vaccination[];
    } catch (error) {
      console.error('Error fetching horse vaccinations:', error);
      return [];
    }
  },

  addVaccination: async (data) => {
    try {
      set({ loading: true, error: null });
      const uid = useAuthStore.getState().user?.uid;
      if (!uid) throw new Error('User not authenticated');

      const vaccinationData = {
        _uid: uid,
        ...data,
        created_at: new Date().toISOString(),
      };

      await table.addItem(VACCINATIONS_TABLE_ID, vaccinationData);

      await get().fetchVaccinations();
      set({ loading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to add vaccination',
        loading: false 
      });
    }
  },

  updateVaccination: async (id, data) => {
    try {
      set({ loading: true, error: null });
      const uid = useAuthStore.getState().user?.uid;
      if (!uid) throw new Error('User not authenticated');

      await table.updateItem(VACCINATIONS_TABLE_ID, {
        _uid: uid,
        _id: id,
        ...data,
      });

      await get().fetchVaccinations();
      set({ loading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update vaccination',
        loading: false 
      });
    }
  },

  deleteVaccination: async (id) => {
    try {
      set({ loading: true, error: null });
      const uid = useAuthStore.getState().user?.uid;
      if (!uid) throw new Error('User not authenticated');

      await table.deleteItem(VACCINATIONS_TABLE_ID, {
        _uid: uid,
        _id: id,
      });

      await get().fetchVaccinations();
      set({ loading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete vaccination',
        loading: false 
      });
    }
  },

  getUpcomingVaccinations: (daysAhead = 14) => {
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + daysAhead);

    return get().vaccinations.filter((vacc) => {
      const nextDate = new Date(vacc.next_date);
      return nextDate >= today && nextDate <= futureDate;
    }).sort((a, b) => 
      new Date(a.next_date).getTime() - new Date(b.next_date).getTime()
    );
  },

  getOverdueVaccinations: () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return get().vaccinations.filter((vacc) => {
      const nextDate = new Date(vacc.next_date);
      nextDate.setHours(0, 0, 0, 0);
      return nextDate < today;
    }).sort((a, b) => 
      new Date(a.next_date).getTime() - new Date(b.next_date).getTime()
    );
  },
}));
