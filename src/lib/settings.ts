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
  site_name: string;
  hero_title: string;
  hero_subtitle: string;
  hero_banner_url: string;
  phone: string;
  location_address: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  whatsapp_number: string;
  mpesa_paybill: string;
  mpesa_account: string;
  email_help: string;
  email_director: string;
}

export const FALLBACK_SETTINGS: SiteSettings = {
  site_name: 'Scott Furniture Enterprises',
  hero_title: 'Quality Furniture for Every Kenyan Home',
  hero_subtitle: 'Handcrafted sofas, beds, dining sets and more — delivered across Nairobi and beyond.',
  hero_banner_url: '',
  phone: '+254 112 560 559',
  location_address: 'KenAfric Business Park, Ruaraka, Nairobi, Kenya',
  facebook_url: 'https://www.facebook.com/profile.php?id=61577391937996',
  instagram_url: 'https://www.instagram.com/scott_furniture_enteprises',
  tiktok_url: 'https://www.tiktok.com/@scottenterprise7',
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
            site_name: data.site_name || FALLBACK_SETTINGS.site_name,
            hero_title: data.hero_title || FALLBACK_SETTINGS.hero_title,
            hero_subtitle: data.hero_subtitle || FALLBACK_SETTINGS.hero_subtitle,
            hero_banner_url: data.hero_banner_url || FALLBACK_SETTINGS.hero_banner_url,
            phone: data.phone || FALLBACK_SETTINGS.phone,
            location_address: data.location_address || FALLBACK_SETTINGS.location_address,
            facebook_url: data.facebook_url || FALLBACK_SETTINGS.facebook_url,
            instagram_url: data.instagram_url || FALLBACK_SETTINGS.instagram_url,
            tiktok_url: data.tiktok_url || FALLBACK_SETTINGS.tiktok_url,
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
