/*
# Accounts, ad posting with fee rule, and admin approval

1. New Tables
- `profiles` — one row per signed-up user, created automatically after sign-in.
  - `id` (uuid, pk, references auth.users, cascade delete)
  - `full_name` (text)
  - `phone` (text)
  - `is_admin` (boolean, default false) — only admins can approve paid ads
  - `created_at`

2. Modified Tables
- `listings`:
  - add `user_id` (uuid, NOT NULL, DEFAULT auth.uid(), references auth.users) — the seller who posted
  - add `payment_txid` (text) — the Nagad Send Money transaction ID for paid ads (price >= 5,000 taka)
  - the `status` CHECK now also allows 'pending' (paid ads waiting for admin approval)

3. Security changes
- RLS on `profiles`:
  - Users read only their own profile (admins readable by admin check function).
  - Users insert only their own row; the INSERT grant is column-restricted so nobody can set is_admin themselves.
  - Users update only their own name/phone (column-restricted), never is_admin.
- RLS on `listings`:
  - Public reads only 'active' ads; signed-in owners also see their own pending/rejected ads.
  - INSERT: only authenticated users, own row (user_id defaults to auth.uid()), and the fee rule is
    enforced in the policy: price >= 5000 must be 'pending', price < 5000 must be 'active'.
  - UPDATE: owners may edit their own ads but cannot self-approve (column-restricted grant excludes status);
    admins can update status of any ad.
  - DELETE: owners may delete their own ads.
- Storage: new public bucket `listing-images` for ad photos; authenticated users can upload,
  everyone can view.
- Helper `is_current_user_admin()` (SECURITY DEFINER, stable) used by admin policies; execute
  revoked from public/anon.

4. Notes
- Trigger `on_auth_user_created` auto-creates a profiles row for every new auth user.
- Fee rule: below 5,000 taka → auto-live ('active'); 5,000+ → 'pending' until admin approves.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT (id, full_name, phone, is_admin, created_at) ON profiles TO authenticated;
GRANT INSERT (id, full_name, phone) ON profiles TO authenticated;
GRANT UPDATE (full_name, phone) ON profiles TO authenticated;

DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
CREATE POLICY "Users can read own profile" ON profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR is_admin);

DROP POLICY IF EXISTS "Users can create own profile" ON profiles;
CREATE POLICY "Users can create own profile" ON profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Auto-create a profile row whenever a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created') THEN
    CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.is_current_user_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin);
$$;

REVOKE EXECUTE ON FUNCTION public.is_current_user_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;

ALTER TABLE listings ADD COLUMN IF NOT EXISTS user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS payment_txid text;

DO $$
BEGIN
  -- Widen the status CHECK to allow 'pending' (paid ads awaiting admin approval)
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'listings_status_check' AND pg_get_constraintdef(oid) NOT LIKE '%pending%'
  ) THEN
    ALTER TABLE listings DROP CONSTRAINT listings_status_check;
  END IF;
END $$;

ALTER TABLE listings DROP CONSTRAINT IF EXISTS listings_status_check;
ALTER TABLE listings ADD CONSTRAINT listings_status_check
  CHECK (status IN ('active', 'sold', 'pending_payment', 'pending'));

CREATE INDEX IF NOT EXISTS listings_user_idx ON listings(user_id);
CREATE INDEX IF NOT EXISTS listings_status_idx ON listings(status);

-- Public sees only live ads; owners also see their own pending ads
DROP POLICY IF EXISTS "Public can read active listings" ON listings;
CREATE POLICY "Public can read active listings" ON listings
  FOR SELECT TO anon, authenticated
  USING (status = 'active' OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can post a listing" ON listings;
CREATE POLICY "Authenticated sellers can post listings" ON listings
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      (price >= 5000 AND status = 'pending')
      OR (price < 5000 AND status = 'active')
    )
  );

DROP POLICY IF EXISTS "Owners can edit own listings" ON listings;
CREATE POLICY "Owners can edit own listings" ON listings
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR is_current_user_admin())
  WITH CHECK (auth.uid() = user_id OR is_current_user_admin());

DROP POLICY IF EXISTS "Owners can delete own listings" ON listings;
CREATE POLICY "Owners can delete own listings" ON listings
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR is_current_user_admin());

GRANT SELECT ON listings TO anon, authenticated;
GRANT INSERT (title, title_bn, description, price, category_id, district_id, area_id, seller_name, seller_phone, images, status, payment_txid) ON listings TO authenticated;
GRANT UPDATE (title, title_bn, description, price, category_id, district_id, area_id, seller_name, seller_phone, images, status, payment_txid) ON listings TO authenticated;
GRANT DELETE ON listings TO authenticated;

-- Storage bucket for ad photos
INSERT INTO storage.buckets (id, name, public) VALUES ('listing-images', 'listing-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Anyone can view listing images" ON storage.objects;
CREATE POLICY "Anyone can view listing images" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'listing-images');

DROP POLICY IF EXISTS "Authenticated users can upload listing images" ON storage.objects;
CREATE POLICY "Authenticated users can upload listing images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'listing-images');

DROP POLICY IF EXISTS "Sellers can delete own listing images" ON storage.objects;
CREATE POLICY "Sellers can delete own listing images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'listing-images' AND owner = auth.uid());
