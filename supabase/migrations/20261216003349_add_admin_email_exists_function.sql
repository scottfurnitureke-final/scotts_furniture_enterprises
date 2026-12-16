/*
# Admin email existence check for exact login errors

1. Purpose
   Supabase Auth returns the same generic "Invalid login credentials" error for
   both a wrong password and an unknown email. The admin login page now calls
   the SQL function `admin_email_exists` to distinguish the two cases and show
   an exact message ("no account with this email" vs "wrong password").

2. New Functions
   - `admin_email_exists(lookup_email text) RETURNS boolean`
     SECURITY DEFINER. Returns true only when the given email is one of the
     two allowlisted admin emails AND exists in `auth.users`. Any other email
     returns false, so the function reveals nothing about non-admin users.

3. Security
   - The function is intentionally callable before sign-in, so EXECUTE is
     granted to `anon` and `authenticated`; all other roles are revoked.
   - Restricted to the admin allowlist, so it cannot be used to enumerate
     arbitrary user emails.
   - `search_path` is pinned to prevent search-path hijacking.

4. Notes
   - Read-only: the function performs a single SELECT and mutates nothing.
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
        'director.admin@scottfurniture.co.uk'
      )
  );
$$;

REVOKE EXECUTE ON FUNCTION public.admin_email_exists(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_email_exists(text) TO anon, authenticated;
