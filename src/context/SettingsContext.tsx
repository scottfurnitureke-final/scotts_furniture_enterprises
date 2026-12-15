import { createContext, useContext, type ReactNode } from 'react';
import { useSettings, FALLBACK_SETTINGS, type SiteSettings } from '@/lib/settings';

const SettingsContext = createContext<SiteSettings>(FALLBACK_SETTINGS);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

export function useStoreSettings(): SiteSettings {
  return useContext(SettingsContext);
}
