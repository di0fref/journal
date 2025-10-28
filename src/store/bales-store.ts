import { create } from 'zustand';
import { table } from '@devvai/devv-code-backend';
import { useAuthStore } from './auth-store';
import { differenceInDays } from 'date-fns';

const TABLE_ID = 'f2e4qc1hewap';

export interface Bale {
  _id: string;
  _uid: string;
  delivery_id: string;
  bale_number: number;
  status_open: string; // 'true' or 'false'
  status_closed: string; // 'true' or 'false'
  status_reimbursed: string; // 'true' or 'false'
  status_bad: string; // 'true' or 'false'
  opened_date: string;
  closed_date: string;
  warm_date: string; // Date when bale starts to go bad
  notes: string;
  created_at: string;
}

interface BalesState {
  bales: Bale[];
  loading: boolean;
  error: string | null;
  
  fetchBales: (deliveryId?: string) => Promise<void>;
  fetchBalesByDelivery: (deliveryId: string) => Promise<void>;
  addBale: (bale: Omit<Bale, '_id' | '_uid' | 'created_at'>) => Promise<void>;
  updateBale: (id: string, bale: Partial<Bale>) => Promise<void>;
  deleteBale: (id: string) => Promise<void>;
  deleteBalesByDelivery: (deliveryId: string) => Promise<void>;
  createBalesForDelivery: (deliveryId: string, totalBales: number) => Promise<void>;
  getBaleById: (id: string) => Bale | undefined;
  getBalesByDelivery: (deliveryId: string) => Bale[];
  getDeliveryStats: (deliveryId: string) => {
    total: number;
    left: number;
    bad: number;
    open: number;
  };
  isBaleOverdue: (bale: Bale, warningConfig: { winterDays: number; summerDays: number; summerStartMonth: number; summerEndMonth: number }) => boolean;
  getBaleWarningDays: (bale: Bale, warningConfig: { winterDays: number; summerDays: number; summerStartMonth: number; summerEndMonth: number }) => number | null;
}

export const useBalesStore = create<BalesState>((set, get) => ({
  bales: [],
  loading: false,
  error: null,

  fetchBales: async (deliveryId?: string) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      console.log('Fetching bales for user:', userId, 'deliveryId:', deliveryId);

      // Fetch all bales for user
      const result = await table.getItems(TABLE_ID, {
        query: { _uid: userId },
        limit: 500
      });

      console.log('Total bales fetched:', result.items.length);

      let bales = result.items as Bale[];

      // Filter by delivery_id if specified
      if (deliveryId) {
        bales = bales.filter(bale => bale.delivery_id === deliveryId);
        console.log('Bales for delivery', deliveryId, ':', bales.length);
        // Sort by bale_number
        bales.sort((a, b) => a.bale_number - b.bale_number);
      }

      set({ bales, loading: false });
    } catch (error) {
      console.error('Error fetching bales:', error);
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte hämta balar';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  fetchBalesByDelivery: async (deliveryId: string) => {
    await get().fetchBales(deliveryId);
  },

  addBale: async (baleData) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      const newBale = {
        ...baleData,
        _uid: userId,
        created_at: new Date().toISOString()
      };

      await table.addItem(TABLE_ID, newBale);
      
      // Refresh the list for this delivery
      await get().fetchBalesByDelivery(baleData.delivery_id);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte lägga till bal';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  updateBale: async (id, baleData) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      const existingBale = get().bales.find(b => b._id === id);
      if (!existingBale) {
        throw new Error('Bal hittades inte');
      }

      console.log('🔄 Updating bale:', id);
      console.log('📦 Current bale data:', existingBale);
      console.log('✏️ Update data:', baleData);

      const updatePayload = {
        _uid: userId,
        _id: id,
        ...baleData
      };

      console.log('📤 Sending update payload:', updatePayload);

      await table.updateItem(TABLE_ID, updatePayload);

      console.log('✅ Bale updated successfully, refreshing list...');

      // Refresh the list for this delivery
      await get().fetchBalesByDelivery(existingBale.delivery_id);
      
      console.log('✅ List refreshed');
    } catch (error) {
      console.error('❌ Error updating bale:', error);
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte uppdatera bal';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  deleteBale: async (id) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      const existingBale = get().bales.find(b => b._id === id);
      if (!existingBale) {
        throw new Error('Bal hittades inte');
      }

      await table.deleteItem(TABLE_ID, {
        _uid: userId,
        _id: id
      });

      // Refresh the list for this delivery
      await get().fetchBalesByDelivery(existingBale.delivery_id);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte radera bal';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  deleteBalesByDelivery: async (deliveryId) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      // Get all bales for this delivery
      const deliveryBales = get().bales.filter(b => b.delivery_id === deliveryId);

      console.log(`Deleting ${deliveryBales.length} bales for delivery ${deliveryId}`);

      // Delete each bale
      const deletePromises = deliveryBales.map(bale =>
        table.deleteItem(TABLE_ID, {
          _uid: userId,
          _id: bale._id
        })
      );

      await Promise.all(deletePromises);

      console.log('All bales deleted successfully');

      // Refresh the list
      await get().fetchBales();
      set({ loading: false });
    } catch (error) {
      console.error('Error deleting bales:', error);
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte radera balar';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  createBalesForDelivery: async (deliveryId: string, totalBales: number) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      // Create all bales for the delivery
      const balePromises = [];
      for (let i = 1; i <= totalBales; i++) {
        const bale = {
          delivery_id: deliveryId,
          bale_number: i,
          status_open: 'false',
          status_closed: 'false',
          status_reimbursed: 'false',
          status_bad: 'false',
          opened_date: '',
          closed_date: '',
          notes: '',
          _uid: userId,
          created_at: new Date().toISOString()
        };
        balePromises.push(table.addItem(TABLE_ID, bale));
      }

      await Promise.all(balePromises);
      
      // Refresh the list for this delivery
      await get().fetchBalesByDelivery(deliveryId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte skapa balar';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  getBaleById: (id) => {
    return get().bales.find(bale => bale._id === id);
  },

  getBalesByDelivery: (deliveryId) => {
    return get().bales.filter(bale => bale.delivery_id === deliveryId);
  },

  getDeliveryStats: (deliveryId) => {
    const deliveryBales = get().bales.filter(bale => bale.delivery_id === deliveryId);
    const total = deliveryBales.length;
    const bad = deliveryBales.filter(bale => bale.status_bad === 'true').length;
    const closed = deliveryBales.filter(bale => bale.status_closed === 'true').length;
    const open = deliveryBales.filter(bale => bale.status_open === 'true').length;
    const left = total - closed - bad;

    return { total, left, bad, open };
  },

  isBaleOverdue: (bale, warningConfig) => {
    // Only check if bale is currently open and has an opened_date
    if (bale.status_open !== 'true' || !bale.opened_date) {
      return false;
    }

    const openedDate = new Date(bale.opened_date);
    const now = new Date();
    const daysOpen = differenceInDays(now, openedDate);

    // Determine if current date is in summer period
    const currentMonth = now.getMonth() + 1; // getMonth() returns 0-11
    const isSummer = currentMonth >= warningConfig.summerStartMonth && 
                     currentMonth <= warningConfig.summerEndMonth;

    // Check against appropriate threshold
    const threshold = isSummer ? warningConfig.summerDays : warningConfig.winterDays;
    return daysOpen >= threshold;
  },

  getBaleWarningDays: (bale, warningConfig) => {
    // Only return warning days if bale is currently open and has an opened_date
    if (bale.status_open !== 'true' || !bale.opened_date) {
      return null;
    }

    const openedDate = new Date(bale.opened_date);
    const now = new Date();
    const daysOpen = differenceInDays(now, openedDate);

    // Determine if current date is in summer period
    const currentMonth = now.getMonth() + 1;
    const isSummer = currentMonth >= warningConfig.summerStartMonth && 
                     currentMonth <= warningConfig.summerEndMonth;

    // Return appropriate threshold
    const threshold = isSummer ? warningConfig.summerDays : warningConfig.winterDays;
    
    // Return how many days over the threshold (negative means still within safe range)
    return daysOpen - threshold;
  }
}));
