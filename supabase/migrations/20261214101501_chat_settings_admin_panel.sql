/*
# Chat, settings fields, user blocking, and admin panel

1. New Tables
- `chat_rooms` — one conversation per (listing, buyer). `listing_id` (nullable, ON DELETE SET NULL),
  `listing_title` (text snapshot so history survives ad deletion), `buyer_id`, `seller_id`,
  `blocked` (boolean, default false), `created_at`.
- `chat_messages` — `room_id` (fk chat_rooms, cascade), `sender_id`, `body`, `created_at`.
  No UPDATE/DELETE policies or grants exist for anyone: users can never edit or erase messages.

2. Modified Tables
- `profiles`: add `photo_url` (text), `address` (text), `is_blocked` (boolean, default false).
- `listings`: the status CHECK now also allows 'rejected' (admin rejected a paid ad).
  The SELECT policy now also lets admins see every ad. The DELETE policy only lets owners
  delete ads that are NOT sold (admins may delete any). The INSERT policy additionally
  refuses ads from blocked users.
- The broad UPDATE grant on listings no longer includes `status`: sellers cannot self-approve
  their pending paid ads. Marking an ad sold is done through the `mark_listing_sold` function.

3. Security changes
- profiles: SELECT widened (photo_url, address, is_blocked readable; any admin can read all users);
  UPDATE grant now covers (full_name, phone, photo_url, address) for the owner only.
- chat_rooms / chat_messages: RLS on; SELECT for participants + admin; INSERT for participants only
  (blocked users and blocked chats cannot send); NO update/delete for any role.
- Storage: public bucket `profile-images`; authenticated users upload, everyone views.
- SECURITY DEFINER admin functions (execute revoked from public/anon, granted to authenticated):
  `admin_set_user_block(user, blocked)`, `admin_set_listing_status(listing, status)`,
  `admin_set_chat_block(room, blocked)` — each verifies the caller is admin before acting.
  `mark_listing_sold(listing)` lets the seller mark their own active ad as sold.
- New-user trigger updated: the very first account created becomes the admin automatically.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS photo_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_blocked boolean NOT NULL DEFAULT false;

DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
CREATE POLICY "Users can read own profile" ON profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR is_current_user_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

GRANT SELECT (id, full_name, phone, photo_url, address, is_admin, is_blocked, created_at) ON profiles TO authenticated;
GRANT UPDATE (full_name, phone, photo_url, address) ON profiles TO authenticated;

-- Allow 'rejected' status
ALTER TABLE listings DROP CONSTRAINT IF EXISTS listings_status_check;
ALTER TABLE listings ADD CONSTRAINT listings_status_check
  CHECK (status IN ('active', 'sold', 'pending_payment', 'pending', 'rejected'));

DROP POLICY IF EXISTS "Public can read active listings" ON listings;
CREATE POLICY "Public can read active listings" ON listings
  FOR SELECT TO anon, authenticated
  USING (status = 'active' OR auth.uid() = user_id OR is_current_user_admin());

DROP POLICY IF EXISTS "Authenticated sellers can post listings" ON listings;
CREATE POLICY "Authenticated sellers can post listings" ON listings
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_blocked)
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
CREATE POLICY "Owners can delete not-sold listings" ON listings
  FOR DELETE TO authenticated
  USING ((auth.uid() = user_id AND status <> 'sold') OR is_current_user_admin());

-- status removed from the owner's UPDATE grant: sellers cannot flip pending -> active
GRANT INSERT (title, title_bn, description, price, category_id, district_id, area_id, seller_name, seller_phone, images, status, payment_txid) ON listings TO authenticated;
GRANT UPDATE (title, title_bn, description, price, category_id, district_id, area_id, seller_name, seller_phone, images, payment_txid) ON listings TO authenticated;
GRANT DELETE ON listings TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_listing_sold(p_listing_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE listings SET status = 'sold'
  WHERE id = p_listing_id AND user_id = auth.uid() AND status IN ('active', 'pending');
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_user_block(p_user_id uuid, p_blocked boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_current_user_admin() THEN
    RAISE EXCEPTION 'Only the admin can block users';
  END IF;
  UPDATE profiles SET is_blocked = p_blocked WHERE id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_listing_status(p_listing_id uuid, p_status text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_current_user_admin() THEN
    RAISE EXCEPTION 'Only the admin can change listing status';
  END IF;
  IF p_status NOT IN ('active', 'pending', 'rejected', 'sold') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;
  UPDATE listings SET status = p_status WHERE id = p_listing_id;
END;
$$;

CREATE TABLE IF NOT EXISTS chat_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) ON DELETE SET NULL,
  listing_title text NOT NULL DEFAULT '',
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, buyer_id)
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_messages_room_idx ON chat_messages(room_id, created_at);
CREATE INDEX IF NOT EXISTS chat_rooms_participant_idx ON chat_rooms(buyer_id, seller_id);

ALTER TABLE chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON chat_rooms, chat_messages TO authenticated;

DROP POLICY IF EXISTS "Participants and admin can read chat rooms" ON chat_rooms;
CREATE POLICY "Participants and admin can read chat rooms" ON chat_rooms
  FOR SELECT TO authenticated
  USING (auth.uid() IN (buyer_id, seller_id) OR is_current_user_admin());

DROP POLICY IF EXISTS "Buyers can start a chat room" ON chat_rooms;
CREATE POLICY "Buyers can start a chat room" ON chat_rooms
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = buyer_id
    AND buyer_id <> seller_id
    AND NOT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_blocked)
    AND EXISTS (SELECT 1 FROM listings WHERE id = listing_id AND user_id = seller_id)
  );

DROP POLICY IF EXISTS "Participants and admin can read messages" ON chat_messages;
CREATE POLICY "Participants and admin can read messages" ON chat_messages
  FOR SELECT TO authenticated
  USING (
    is_current_user_admin()
    OR EXISTS (
      SELECT 1 FROM chat_rooms r
      WHERE r.id = room_id AND auth.uid() IN (r.buyer_id, r.seller_id)
    )
  );

DROP POLICY IF EXISTS "Participants can send messages" ON chat_messages;
CREATE POLICY "Participants can send messages" ON chat_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND NOT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_blocked)
    AND EXISTS (
      SELECT 1 FROM chat_rooms r
      WHERE r.id = room_id
        AND auth.uid() IN (r.buyer_id, r.seller_id)
        AND NOT r.blocked
    )
  );

-- Intentionally NO UPDATE or DELETE policies on chat_rooms / chat_messages:
-- users can never edit or erase chats, and history is permanently kept for the admin.

CREATE OR REPLACE FUNCTION public.admin_set_chat_block(p_room_id uuid, p_blocked boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_current_user_admin() THEN
    RAISE EXCEPTION 'Only the admin can block chats';
  END IF;
  UPDATE chat_rooms SET blocked = p_blocked WHERE id = p_room_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.mark_listing_sold(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_listing_sold(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_set_user_block(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_block(uuid, boolean) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_set_listing_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_listing_status(uuid, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_set_chat_block(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_chat_block(uuid, boolean) TO authenticated;

-- First account ever created becomes the owner/admin
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''))
  ON CONFLICT (id) DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE is_admin AND id <> NEW.id) THEN
    UPDATE profiles SET is_admin = true WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

-- Profile photos bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('profile-images', 'profile-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Anyone can view profile images" ON storage.objects;
CREATE POLICY "Anyone can view profile images" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'profile-images');

DROP POLICY IF EXISTS "Users can upload own profile image" ON storage.objects;
CREATE POLICY "Users can upload own profile image" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'profile-images' AND (storage.foldername(name))[1] = auth.uid()::text);
