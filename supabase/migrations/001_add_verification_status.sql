-- Migration: Add verification_status to clubs and events tables
-- Run this SQL in your Supabase SQL Editor

-- Add is_active column to clubs if it doesn't exist
ALTER TABLE clubs 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Add verification_status column to clubs table
ALTER TABLE clubs 
ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'pending' 
CHECK (verification_status IN ('pending', 'approved', 'rejected'));

-- Add is_published column to events if it doesn't exist  
ALTER TABLE events 
ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT false;

-- Add verification_status column to events table
ALTER TABLE events 
ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'pending' 
CHECK (verification_status IN ('pending', 'approved', 'rejected'));

-- Create indexes for verification_status
CREATE INDEX IF NOT EXISTS idx_clubs_verification_status ON clubs(verification_status);
CREATE INDEX IF NOT EXISTS idx_events_verification_status ON events(verification_status);

-- Drop existing RLS policies that might conflict
DROP POLICY IF EXISTS "Clubs are viewable by everyone" ON clubs;
DROP POLICY IF EXISTS "Published events are viewable by everyone" ON events;
DROP POLICY IF EXISTS "Admins and leads can create clubs" ON clubs;
DROP POLICY IF EXISTS "Leads can create events" ON clubs;

-- Create new RLS policies for clubs

-- Everyone can view approved and active clubs
CREATE POLICY "Clubs are viewable by everyone" ON clubs
    FOR SELECT USING (
        verification_status = 'approved' AND is_active = true
    );

-- Admins can view all clubs for verification
CREATE POLICY "Admins can view all clubs" ON clubs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Club leads can view their own clubs regardless of verification status
CREATE POLICY "Leads can view their own clubs" ON clubs
    FOR SELECT USING (
        created_by = auth.uid()
    );

-- Only leads can create clubs (admin approval required after)
CREATE POLICY "Leads can create clubs" ON clubs
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'lead'
        )
    );

-- Only admins can update verification_status
DROP POLICY IF EXISTS "Admins can update club verification status" ON clubs;
CREATE POLICY "Admins can update club verification status" ON clubs
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Create new RLS policies for events

-- Everyone can view approved and published events
CREATE POLICY "Published events are viewable by everyone" ON events
    FOR SELECT USING (
        verification_status = 'approved' AND is_published = true
    );

-- Admins can view all events for verification
CREATE POLICY "Admins can view all events" ON events
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Club leads can view their own events regardless of verification status
CREATE POLICY "Leads can view their own events" ON events
    FOR SELECT USING (
        created_by = auth.uid()
    );

-- Club leads can create events (admin approval required after)
CREATE POLICY "Leads can create events" ON events
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM club_members cm
            WHERE cm.club_id = events.club_id
            AND cm.user_id = auth.uid()
            AND cm.role = 'lead'
            AND cm.status = 'approved'
        )
    );

-- Only admins can update verification_status
DROP POLICY IF EXISTS "Admins can update event verification status" ON events;
CREATE POLICY "Admins can update event verification status" ON events
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Update existing clubs and events to 'approved' if they were already active/published
UPDATE clubs SET verification_status = 'approved' WHERE is_active = true AND verification_status = 'pending';
UPDATE events SET verification_status = 'approved', is_published = true WHERE verification_status = 'pending';
