-- Complete migration for Campus Connect
-- Run this in your Supabase SQL Editor

-- === CLUBS TABLE ===
-- Add category column
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS category TEXT;

-- Add created_by column
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES profiles(id);

-- Set default for is_approved
ALTER TABLE clubs ALTER COLUMN is_approved SET DEFAULT false;


-- === EVENTS TABLE ===
-- Add start_date column
ALTER TABLE events ADD COLUMN IF NOT EXISTS start_date TIMESTAMP WITH TIME ZONE;

-- Add end_date column  
ALTER TABLE events ADD COLUMN IF NOT EXISTS end_date TIMESTAMP WITH TIME ZONE;

-- Add max_attendees column
ALTER TABLE events ADD COLUMN IF NOT EXISTS max_attendees INTEGER;

-- Add image_url column
ALTER TABLE events ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Add created_by column
ALTER TABLE events ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES profiles(id);

-- Set default for is_admin_approved
ALTER TABLE events ALTER COLUMN is_admin_approved SET DEFAULT false;

-- Set default for status
ALTER TABLE events ALTER COLUMN status SET DEFAULT 'pending';