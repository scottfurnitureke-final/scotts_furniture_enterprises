/*
# Tighten anon privileges to match policies

1. Purpose
   The RLS policies already separate public reads (catalog, settings) from
   admin writes (authenticated), but the table GRANTS still give the `anon`
   role full INSERT/UPDATE/DELETE on every table. Privileges and policies must
   both allow an action for it to succeed, so this migration revokes the anon
   write privileges that no anon policy permits anyway. It is a hardening
   change with no effect on how the app behaves:

   - Storefront (anon): can still read categories, subcategories, products and
     site settings, and can still submit orders and bulk quote requests.
   - Admin (authenticated): unchanged — full management access via existing
     authenticated policies.

2. Security changes
   - `categories`: anon keeps SELECT only.
   - `subcategories`: anon keeps SELECT only.
   - `products`: anon keeps SELECT only.
   - `site_settings`: anon keeps SELECT only.
   - `orders`: anon keeps SELECT (needed for order confirmations) and INSERT
     (placing an order); UPDATE/DELETE revoked.
   - `bulk_quotes`: anon keeps INSERT (submitting a quote request); even SELECT
     is revoked so other visitors' requests stay private.

3. Other
   - No policy, table, or column changes. RLS stays enabled on every table.
*/

REVOKE INSERT, UPDATE, DELETE ON categories FROM anon;
REVOKE INSERT, UPDATE, DELETE ON subcategories FROM anon;
REVOKE INSERT, UPDATE, DELETE ON products FROM anon;
REVOKE INSERT, UPDATE, DELETE ON site_settings FROM anon;
REVOKE UPDATE, DELETE ON orders FROM anon;
REVOKE SELECT, UPDATE, DELETE ON bulk_quotes FROM anon;
