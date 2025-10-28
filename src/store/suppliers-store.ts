import { create } from 'zustand';
import { table } from '@devvai/devv-code-backend';
import { useAuthStore } from './auth-store';

const TABLE_ID = 'f2f5guqwepds';

export interface Supplier {
  _id: string;
  _uid: string;
  name: string;
  contact_person: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  created_at: string;
}

interface SuppliersState {
  suppliers: Supplier[];
  loading: boolean;
  error: string | null;
  
  fetchSuppliers: () => Promise<void>;
  addSupplier: (supplier: Omit<Supplier, '_id' | '_uid' | 'created_at'>) => Promise<void>;
  updateSupplier: (id: string, supplier: Partial<Supplier>) => Promise<void>;
  deleteSupplier: (id: string) => Promise<void>;
  getSupplierByName: (name: string) => Supplier | undefined;
}

export const useSuppliersStore = create<SuppliersState>((set, get) => ({
  suppliers: [],
  loading: false,
  error: null,

  fetchSuppliers: async () => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      const result = await table.getItems(TABLE_ID, {
        query: { _uid: userId },
        limit: 100
      });

      // Sort suppliers by name
      const sortedSuppliers = (result.items as Supplier[]).sort((a, b) => 
        a.name.localeCompare(b.name, 'sv')
      );

      set({ suppliers: sortedSuppliers, loading: false });
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte hämta leverantörer';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  addSupplier: async (supplierData) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      const newSupplier = {
        ...supplierData,
        _uid: userId,
        created_at: new Date().toISOString()
      };

      await table.addItem(TABLE_ID, newSupplier);
      
      // Refresh the list
      await get().fetchSuppliers();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte lägga till leverantör';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  updateSupplier: async (id, supplierData) => {
    set({ loading: true, error: null });
    try {
      const userId = useAuthStore.getState().user?.uid;
      if (!userId) {
        throw new Error('Användaren är inte autentiserad');
      }

      await table.updateItem(TABLE_ID, {
        _uid: userId,
        _id: id,
        ...supplierData
      });

      // Refresh the list
      await get().fetchSuppliers();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte uppdatera leverantör';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  deleteSupplier: async (id) => {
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
      await get().fetchSuppliers();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kunde inte radera leverantör';
      set({ error: errorMessage, loading: false });
      throw error;
    }
  },

  getSupplierByName: (name) => {
    return get().suppliers.find(supplier => 
      supplier.name.toLowerCase() === name.toLowerCase()
    );
  }
}));
