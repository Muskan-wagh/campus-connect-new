-- Add missing columns to clubs table
ALTER TABLE clubs 
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES profiles(id);

-- Add missing columns to events table
ALTER TABLE events 
ADD COLUMN IF NOT EXISTS start_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS end_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS max_attendees INTEGER,
ADD COLUMN IF NOT EXISTS image_url TEXT,
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES profiles(id);

-- Make sure is_approved defaults to false if not exists
ALTER TABLE clubs ALTER COLUMN is_approved SET DEFAULT false;

-- Make sure is_admin_approved defaults to false if not exists
ALTER TABLE events ALTER COLUMN is_admin_approved SET DEFAULT false;