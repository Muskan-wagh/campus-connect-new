-- Storage Buckets for Campus Connect
-- Run this SQL in your Supabase SQL Editor

-- Club Images Bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('club-images', 'club-images', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('event-images', 'event-images', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);

-- Allow authenticated users to upload club images
CREATE POLICY "Authenticated users can upload club images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'club-images');

-- Allow public read access to club images
CREATE POLICY "Public read access to club images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'club-images');

-- Allow authenticated users to upload event images
CREATE POLICY "Authenticated users can upload event images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'event-images');

-- Allow public read access to event images
CREATE POLICY "Public read access to event images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'event-images');

-- Allow authenticated users to upload avatars
CREATE POLICY "Authenticated users can upload avatars"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'avatars');

-- Allow public read access to avatars
CREATE POLICY "Public read access to avatars"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'avatars');

-- Allow users to update their own uploads
CREATE POLICY "Users can update own club images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'club-images' AND auth.uid()::text = SUBSTRING(storage.path(name), 1, 36));

CREATE POLICY "Users can update own event images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'event-images' AND auth.uid()::text = SUBSTRING(storage.path(name), 1, 36));

CREATE POLICY "Users can update own avatars"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'avatars' AND auth.uid()::text = SUBSTRING(storage.path(name), 1, 36));

-- Allow users to delete their own uploads
CREATE POLICY "Users can delete own club images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'club-images');

CREATE POLICY "Users can delete own event images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'event-images');

CREATE POLICY "Users can delete own avatars"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'avatars');