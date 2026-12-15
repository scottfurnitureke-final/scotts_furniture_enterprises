import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import {
  DEFAULT_WHATSAPP,
  DEFAULT_MPESA_PAYBILL,
  DEFAULT_MPESA_ACCOUNT,
  DEFAULT_EMAIL_HELP,
  DEFAULT_EMAIL_DIRECTOR,
} from './config';

export interface SiteSettings {
  whatsapp_number: string;
  mpesa_paybill: string;
  mpesa_account: string;
  email_help: string;
  email_director: string;
}

export const FALLBACK_SETTINGS: SiteSettings = {
  whatsapp_number: DEFAULT_WHATSAPP,
  mpesa_paybill: DEFAULT_MPESA_PAYBILL,
  mpesa_account: DEFAULT_MPESA_ACCOUNT,
  email_help: DEFAULT_EMAIL_HELP,
  email_director: DEFAULT_EMAIL_DIRECTOR,
};

/**
 * Reads the admin-editable site settings. Falls back to the hardcoded
 * defaults if the table is missing or the read fails.
 */
export function useSettings(): { settings: SiteSettings; loading: boolean } {
  const [settings, setSettings] = useState<SiteSettings>(FALLBACK_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        if (data) {
          setSettings({
            whatsapp_number: data.whatsapp_number || FALLBACK_SETTINGS.whatsapp_number,
            mpesa_paybill: data.mpesa_paybill || FALLBACK_SETTINGS.mpesa_paybill,
            mpesa_account: data.mpesa_account || FALLBACK_SETTINGS.mpesa_account,
            email_help: data.email_help || FALLBACK_SETTINGS.email_help,
            email_director: data.email_director || FALLBACK_SETTINGS.email_director,
          });
        }
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  return { settings, loading };
}
