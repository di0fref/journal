import { create } from 'zustand';
import { table } from '@devvai/devv-code-backend';
import { useAuthStore } from './auth-store';

const TABLE_ID = 'f2e4qc1hewao';

export interface Delivery {
  _id: string;
  _uid: string;
  supplier: string;
  delivery_date: string;
  invoice_number: string;
  total_bales: number;
  payment_status: 'pending' | 'paid';
  price_per_kg: number;
  kg_per_delivery: number;
  notes: string;
  created_at: string;
}

interface DeliveriesState {
  deliveries: Delivery[];
  loading: boolean;
  error: string | null;
  
  fetchDeliveries: () => Promise<void>;
  addDelivery: (delivery: Omit<Delivery, '_id' | '_uid' | 'created_at'>) => Promise<string>;
  updateDelivery: (id: string, delivery: Partial<Delivery>) => Promise<void>;
  deleteDelivery: (id: string) => Promise<void>;
  getDeliveryById: (id: string) => Delivery | undefined;
}

export const useDeliveriesStore = create<DeliveriesState>((set, get) => ({
  deliveries: [],
  loading: false,
  error: null,

  fetchDeliveries: async () => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      console.log('Fetching deliveries for user:', userId);

      const result = await table.getItems(TABLE_ID, {
        query: { _uid: userId },
        limit: 100
      });

      console.log('Deliveries fetched:', result.items.length);

      set({ deliveries: result.items as Delivery[], loading: false });
    } catch (error) {
      console.error('Error fetching deliveries:', error);
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte hämta leveranser';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  addDelivery: async (deliveryData) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      const newDelivery = {
        ...deliveryData,
        _uid: userId,
        created_at: new Date().toISOString()
      };

      await table.addItem(TABLE_ID, newDelivery);
      
      // Refresh the list to get the new delivery with its ID
      await get().fetchDeliveries();
      
      // Get the newly added delivery (most recent one)
      const deliveries = get().deliveries;
      const latestDelivery = deliveries[0]; // Since we sort by delivery_date desc, newest is first
      
      // Return the new delivery ID
      return latestDelivery._id;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte lägga till leverans';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  updateDelivery: async (id, deliveryData) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      await table.updateItem(TABLE_ID, {
        _uid: userId,
        _id: id,
        ...deliveryData
      });

      // Refresh the list
      await get().fetchDeliveries();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte uppdatera leverans';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  deleteDelivery: async (id) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      console.log('Deleting delivery:', id);

      // First, delete all associated bales
      // Import bales store dynamically to avoid circular dependency
      const { useBalesStore } = await import('./bales-store');
      await useBalesStore.getState().deleteBalesByDelivery(id);

      console.log('Bales deleted, now deleting delivery');

      // Then delete the delivery
      await table.deleteItem(TABLE_ID, {
        _uid: userId,
        _id: id
      });

      console.log('Delivery deleted successfully');

      // Refresh the list
      await get().fetchDeliveries();
    } catch (error) {
      console.error('Error deleting delivery:', error);
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte radera leverans';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  getDeliveryById: (id) => {
    return get().deliveries.find(delivery => delivery._id === id);
  }
}));
