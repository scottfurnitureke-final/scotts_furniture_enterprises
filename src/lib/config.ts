export const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ??
  (import.meta.env.VITE_PUBLIC_SUPABASE_URL as string | undefined);
export const SUPABASE_KEY =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ??
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ??
  (import.meta.env.VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string | undefined);

export const R2_PUBLIC_URL =
  (import.meta.env.VITE_PUBLIC_R2_URL as string | undefined) ??
  (import.meta.env.VITE_R2_PUBLIC_URL as string | undefined) ??
  'https://media.scottsfurniture.co.ke';

// Emails allowed into the admin panel. A successful sign-in with one of these
// is granted admin access immediately; no admin record has to exist first.
export const ADMIN_EMAILS = [
  'director@scottfurniture.co.ke',
  'director.admin@scottfurniture.co.uk',
  'scottfurnitureke@gmail.com',
];

export const STORE_NAME = 'Scott Furniture Enterprises';
export const STORE_ADDRESS = 'KenAfric Business Park, Ruaraka, Nairobi, Kenya';
export const STORE_MAP_URL = 'https://share.google/1caoDY6xaChWZ9ywe';

// Defaults; the admin can override these via the site_settings table.
export const DEFAULT_WHATSAPP = '254112560559';
export const DEFAULT_MPESA_PAYBILL = '247247';
export const DEFAULT_MPESA_ACCOUNT = '560559';
export const DEFAULT_EMAIL_HELP = 'help@scottfurniture.co.ke';
export const DEFAULT_EMAIL_DIRECTOR = 'director@scottfurniture.co.ke';

export const SOCIALS = [
  { name: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61577391937996' },
  { name: 'Instagram', url: 'https://www.instagram.com/scott_furniture_enteprises' },
  { name: 'TikTok', url: 'https://www.tiktok.com/@scottenterprise7' },
];

export function missingEnvVars(): string[] {
  const missing: string[] = [];
  if (!SUPABASE_URL) missing.push('VITE_PUBLIC_SUPABASE_URL');
  if (!SUPABASE_KEY) missing.push('VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  return missing;
}

export function isConfigured(): boolean {
  return missingEnvVars().length === 0;
}
