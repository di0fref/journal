import { create } from 'zustand';
import { table } from '@devvai/devv-code-backend';

const ADMIN_SETTINGS_TABLE_ID = 'f2cl5tr0giyo';

export interface SMTPConfig {
  provider: 'resend' | 'smtp';
  smtpHost?: string;
  smtpPort?: number;
  smtpUsername?: string;
  smtpPassword?: string;
  smtpSecure?: boolean;
  fromEmail: string;
  fromName: string;
}

export interface BaleWarningConfig {
  winterDays: number; // Warning threshold for winter (days)
  summerDays: number; // Warning threshold for summer (days)
  summerStartMonth: number; // Summer start month (1-12)
  summerEndMonth: number; // Summer end month (1-12)
}

export interface AdminSettings {
  _id: string;
  _uid: string;
  setting_key: string;
  setting_value: string;
  updated_at: string;
}

interface AdminSettingsStore {
  settings: AdminSettings[];
  smtpConfig: SMTPConfig | null;
  baleWarningConfig: BaleWarningConfig | null;
  loading: boolean;
  
  fetchSettings: (uid: string) => Promise<void>;
  getSMTPConfig: (uid: string) => Promise<SMTPConfig | null>;
  updateSMTPConfig: (uid: string, config: SMTPConfig) => Promise<void>;
  getBaleWarningConfig: (uid: string) => Promise<BaleWarningConfig>;
  updateBaleWarningConfig: (uid: string, config: BaleWarningConfig) => Promise<void>;
}

export const useAdminSettingsStore = create<AdminSettingsStore>((set, get) => ({
  settings: [],
  smtpConfig: null,
  baleWarningConfig: null,
  loading: false,
  
  fetchSettings: async (uid: string) => {
    set({ loading: true });
    try {
      const response = await table.getItems(ADMIN_SETTINGS_TABLE_ID, {
        query: { _uid: uid },
        limit: 100
      });
      
      set({ settings: response.items as AdminSettings[] });
    } catch (error) {
      console.error('Failed to fetch admin settings:', error);
    } finally {
      set({ loading: false });
    }
  },
  
  getSMTPConfig: async (uid: string) => {
    try {
      const response = await table.getItems(ADMIN_SETTINGS_TABLE_ID, {
        query: {
          _uid: uid,
          setting_key: 'smtp_config'
        },
        limit: 1
      });
      
      if (response.items.length > 0) {
        const item = response.items[0] as AdminSettings;
        const config = JSON.parse(item.setting_value) as SMTPConfig;
        set({ smtpConfig: config });
        return config;
      }
      
      // Return default config if not found
      const defaultConfig: SMTPConfig = {
        provider: 'resend',
        fromEmail: 'noreply@equinejournal.com',
        fromName: 'Equine Journal'
      };
      set({ smtpConfig: defaultConfig });
      return defaultConfig;
    } catch (error) {
      console.error('Failed to get SMTP config:', error);
      return null;
    }
  },
  
  updateSMTPConfig: async (uid: string, config: SMTPConfig) => {
    try {
      const existingSettings = get().settings;
      const existingSetting = existingSettings.find(s => s.setting_key === 'smtp_config');
      
      const settingData = {
        setting_key: 'smtp_config',
        setting_value: JSON.stringify(config),
        updated_at: new Date().toISOString()
      };
      
      if (existingSetting) {
        // Update existing setting
        await table.updateItem(ADMIN_SETTINGS_TABLE_ID, {
          _uid: uid,
          _id: existingSetting._id,
          ...settingData
        });
      } else {
        // Create new setting
        await table.addItem(ADMIN_SETTINGS_TABLE_ID, {
          _uid: uid,
          ...settingData
        });
      }
      
      set({ smtpConfig: config });
      await get().fetchSettings(uid);
    } catch (error) {
      console.error('Failed to update SMTP config:', error);
      throw error;
    }
  },

  getBaleWarningConfig: async (uid: string) => {
    try {
      const response = await table.getItems(ADMIN_SETTINGS_TABLE_ID, {
        query: {
          _uid: uid,
          setting_key: 'bale_warning_config'
        },
        limit: 1
      });
      
      if (response.items.length > 0) {
        const item = response.items[0] as AdminSettings;
        const config = JSON.parse(item.setting_value) as BaleWarningConfig;
        set({ baleWarningConfig: config });
        return config;
      }
      
      // Return default config if not found
      const defaultConfig: BaleWarningConfig = {
        winterDays: 7,
        summerDays: 5,
        summerStartMonth: 5, // May
        summerEndMonth: 9 // September
      };
      set({ baleWarningConfig: defaultConfig });
      return defaultConfig;
    } catch (error) {
      console.error('Failed to get bale warning config:', error);
      // Return default config on error
      const defaultConfig: BaleWarningConfig = {
        winterDays: 7,
        summerDays: 5,
        summerStartMonth: 5,
        summerEndMonth: 9
      };
      return defaultConfig;
    }
  },

  updateBaleWarningConfig: async (uid: string, config: BaleWarningConfig) => {
    try {
      const existingSettings = get().settings;
      const existingSetting = existingSettings.find(s => s.setting_key === 'bale_warning_config');
      
      const settingData = {
        setting_key: 'bale_warning_config',
        setting_value: JSON.stringify(config),
        updated_at: new Date().toISOString()
      };
      
      if (existingSetting) {
        // Update existing setting
        await table.updateItem(ADMIN_SETTINGS_TABLE_ID, {
          _uid: uid,
          _id: existingSetting._id,
          ...settingData
        });
      } else {
        // Create new setting
        await table.addItem(ADMIN_SETTINGS_TABLE_ID, {
          _uid: uid,
          ...settingData
        });
      }
      
      set({ baleWarningConfig: config });
      await get().fetchSettings(uid);
    } catch (error) {
      console.error('Failed to update bale warning config:', error);
      throw error;
    }
  }
}));
