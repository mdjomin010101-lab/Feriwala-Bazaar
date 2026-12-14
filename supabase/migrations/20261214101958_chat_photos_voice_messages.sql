/*
# Chat: photo and voice messages

1. Modified Tables
- `chat_messages`:
  - add `kind` (text, default 'text', CHECK: 'text' | 'image' | 'voice')
  - add `image_url` (text) — public URL of the photo in storage
  - add `voice_url` (text) — public URL of the voice recording in storage
  - `body` stays NOT NULL: text messages use it; photo/voice messages store ''.

2. Security changes
- INSERT grant on chat_messages widened to the three new columns (kind, image_url, voice_url).
- No UPDATE/DELETE added: photos and voice messages, like text, can never be edited or erased
  by users — history is permanent and visible to the admin.
- New public storage bucket `chat-files`: everyone can view, authenticated users can upload
  into their own folder. No delete policy — files stay permanently for the admin record.

3. Notes
- Existing text messages keep kind='text' via the default, so nothing breaks.
*/

ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'text';
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS voice_url text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chat_messages_kind_check') THEN
    ALTER TABLE chat_messages ADD CONSTRAINT chat_messages_kind_check
      CHECK (kind IN ('text', 'image', 'voice'));
  END IF;
END $$;

GRANT INSERT (id, room_id, sender_id, body, kind, image_url, voice_url, created_at) ON chat_messages TO authenticated;

INSERT INTO storage.buckets (id, name, public) VALUES ('chat-files', 'chat-files', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Anyone can view chat files" ON storage.objects;
CREATE POLICY "Anyone can view chat files" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'chat-files');

DROP POLICY IF EXISTS "Users can upload own chat files" ON storage.objects;
CREATE POLICY "Users can upload own chat files" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'chat-files' AND (storage.foldername(name))[1] = auth.uid()::text);
