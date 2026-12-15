/*
# Add checkout detail fields to orders

1. Plain-English summary
   Customers checking out now choose a delivery option (pickup or delivery),
   a payment method (pay on delivery or M-Pesa now), and — when paying now via
   M-Pesa — enter the M-Pesa confirmation code and the amount they paid.
   This migration adds columns to store those choices on every order.

2. Modified tables
   - `orders`: new columns, all nullable so existing saved orders are untouched:
     - `delivery_location` (text) — the area name picked from the dropdown (e.g. "Karen")
     - `delivery_address` (text) — the free-text exact estate / building / house number
     - `delivery_option` (text) — "pickup" or "delivery"
     - `delivery_fee` (numeric(12,2), default 0) — fee shown at checkout
     - `payment_method` (text) — "on_delivery" or "mpesa"
     - `mpesa_code` (text) — the M-Pesa confirmation code when paying now
     - `mpesa_amount` (numeric(12,2)) — the amount the customer says they paid
     - `notes` (text) — the customer's optional message
   - The existing `location` column is kept and continues to hold the combined
     delivery area + address, so nothing that already reads it breaks.

3. Security changes
   - None. Row level security, policies and grants are untouched; the new
     columns are covered by the existing orders policies.

4. Important notes
   - Purely additive: ADD COLUMN IF NOT EXISTS with NULL allowed, so re-running
     is safe and no existing order data is lost or changed.
*/

ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_location text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_option text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee numeric(12,2) NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS mpesa_code text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS mpesa_amount numeric(12,2);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes text;
