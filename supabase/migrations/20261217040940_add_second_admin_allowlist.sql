/*
# Add second admin email to allowlist and (re)create admin_email_exists

1. Purpose
   Scott Furniture now has a second administrator: scottfurnitureke@gmail.com.
   The admin panel authorizes sign-ins by an email allowlist (there is no
   admins table), so adding an email to the allowlist grants the same full
   rights as the existing director admin: products, prices, stock, categories,
   photos, orders (Pending/Paid/Delivered), bulk quotes, settings
   (WhatsApp, M-PESA, emails) and the dashboard.

2. Functions
   - `admin_email_exists(lookup_email text) RETURNS boolean`
     SECURITY DEFINER. Returns true only when the given email is one of the
     allowlisted admin emails AND exists in auth.users. Recreated here with
     the allowlist now containing three emails:
       * director@scottfurniture.co.ke
       * director.admin@scottfurniture.co.uk
       * scottfurnitureke@gmail.com
     Any other email returns false, so it reveals nothing about non-admins.

3. Security
   - EXECUTE granted to anon + authenticated (the login page calls it before
     sign-in to show an exact "wrong password" vs "no account" message);
     revoked from PUBLIC. search_path pinned.
   - Creating the auth user row itself is done by the Supabase migration
     owner, not through public access.

4. Notes
   - Idempotent: CREATE OR REPLACE replaces any prior version of the function.
*/

CREATE OR REPLACE FUNCTION public.admin_email_exists(lookup_email text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE lower(u.email) = lower(trim(lookup_email))
      AND lower(u.email) IN (
        'director@scottfurniture.co.ke',
        'director.admin@scottfurniture.co.uk',
        'scottfurnitureke@gmail.com'
      )
  );
$$;

REVOKE EXECUTE ON FUNCTION public.admin_email_exists(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_email_exists(text) TO anon, authenticated;
