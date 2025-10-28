import { create } from 'zustand';
import { table } from '@devvai/devv-code-backend';

export interface UserProfile {
  _id: string;
  _uid: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  status: 'active' | 'inactive';
  created_at: string;
}

interface UsersStore {
  users: UserProfile[];
  loading: boolean;
  currentUserProfile: UserProfile | null;
  
  // Actions
  fetchUsers: () => Promise<void>;
  fetchCurrentUserProfile: (uid: string) => Promise<void>;
  createUserProfile: (uid: string, name: string, email: string, role?: 'admin' | 'user') => Promise<void>;
  updateUserProfile: (uid: string, id: string, updates: Partial<UserProfile>) => Promise<void>;
  deleteUserProfile: (uid: string, id: string) => Promise<void>;
  isAdmin: () => boolean;
}

const TABLE_ID = 'f2auhaazp1q8';

export const useUsersStore = create<UsersStore>((set, get) => ({
  users: [],
  loading: false,
  currentUserProfile: null,
  
  fetchUsers: async () => {
    set({ loading: true });
    try {
      const response = await table.getItems(TABLE_ID, {
        limit: 100
      });
      
      set({ users: response.items as UserProfile[] });
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      set({ loading: false });
    }
  },
  
  fetchCurrentUserProfile: async (uid: string) => {
    try {
      const response = await table.getItems(TABLE_ID, {
        query: { _uid: uid },
        limit: 1
      });
      
      if (response.items.length > 0) {
        set({ currentUserProfile: response.items[0] as UserProfile });
      } else {
        // User profile not found - should not happen if login check is working
        console.warn('User profile not found for uid:', uid);
        set({ currentUserProfile: null });
      }
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
    }
  },
  
  createUserProfile: async (uid: string, name: string, email: string, role: 'admin' | 'user' = 'user') => {
    set({ loading: true });
    try {
      const newProfile = {
        _uid: uid,
        name,
        email,
        role,
        status: 'active' as const,
        created_at: new Date().toISOString()
      };
      
      await table.addItem(TABLE_ID, newProfile);
      
      // Fetch the created profile
      const response = await table.getItems(TABLE_ID, {
        query: { _uid: uid },
        limit: 1,
        sort: '_id',
        order: 'desc'
      });
      
      if (response.items.length > 0) {
        const createdProfile = response.items[0] as UserProfile;
        set(state => ({ 
          users: [...state.users, createdProfile],
          currentUserProfile: state.currentUserProfile || createdProfile
        }));
      }
    } catch (error) {
      console.error('Failed to create user profile:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },
  
  updateUserProfile: async (uid: string, id: string, updates: Partial<UserProfile>) => {
    set({ loading: true });
    try {
      await table.updateItem(TABLE_ID, {
        _uid: uid,
        _id: id,
        ...updates
      });
      
      set(state => ({
        users: state.users.map(u => 
          u._id === id ? { ...u, ...updates } : u
        ),
        currentUserProfile: state.currentUserProfile?._id === id 
          ? { ...state.currentUserProfile, ...updates }
          : state.currentUserProfile
      }));
    } catch (error) {
      console.error('Failed to update user profile:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },
  
  deleteUserProfile: async (uid: string, id: string) => {
    set({ loading: true });
    try {
      await table.deleteItem(TABLE_ID, {
        _uid: uid,
        _id: id
      });
      
      set(state => ({
        users: state.users.filter(u => u._id !== id)
      }));
    } catch (error) {
      console.error('Failed to delete user profile:', error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },
  
  isAdmin: () => {
    return get().currentUserProfile?.role === 'admin';
  }
}));
