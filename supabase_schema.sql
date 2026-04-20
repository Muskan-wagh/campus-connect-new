-- Campus Connect - Supabase Database Schema
-- Run this SQL in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- PROFILES TABLE (Extended user data)
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'lead', 'admin')),
    avatar_url TEXT,
    bio TEXT,
    department TEXT,
    year_of_study INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- CLUBS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS clubs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    category TEXT NOT NULL,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected'))
);

CREATE TRIGGER update_clubs_updated_at BEFORE UPDATE ON clubs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- CLUB MEMBERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS club_members (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    club_id UUID REFERENCES clubs(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'lead', 'admin')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(club_id, user_id)
);

CREATE TRIGGER update_club_members_updated_at BEFORE UPDATE ON club_members
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- EVENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS events (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    club_id UUID REFERENCES clubs(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT,
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE,
    image_url TEXT,
    max_attendees INTEGER,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    is_published BOOLEAN DEFAULT false,
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected'))
);

CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- EVENT REGISTRATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS event_registrations (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    event_id UUID REFERENCES events(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    status TEXT NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'attended', 'cancelled')),
    registered_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(event_id, user_id)
);

CREATE TRIGGER update_event_registrations_updated_at BEFORE UPDATE ON event_registrations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ANNOUNCEMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS announcements (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    club_id UUID REFERENCES clubs(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    is_global BOOLEAN DEFAULT false,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON announcements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- RLS POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PROFILES POLICIES
-- ============================================

-- Allow users to view all profiles
CREATE POLICY "Profiles are viewable by everyone" ON profiles
    FOR SELECT USING (true);

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- Allow trigger to create profile on signup
CREATE POLICY "Enable insert for authenticated users only" ON profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================
-- CLUBS POLICIES
-- ============================================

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

-- Only club creator or admin can update/delete (excluding verification_status)
CREATE POLICY "Club creator or admin can update clubs" ON clubs
    FOR UPDATE USING (
        auth.uid() = created_by OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        ) OR
        EXISTS (
            SELECT 1 FROM club_members
            WHERE club_id = clubs.id
            AND user_id = auth.uid()
            AND role = 'lead'
            AND status = 'approved'
        )
    );

-- Only admins can update verification_status
CREATE POLICY "Admins can update club verification status" ON clubs
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

CREATE POLICY "Club creator or admin can delete clubs" ON clubs
    FOR DELETE USING (
        auth.uid() = created_by OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- ============================================
-- CLUB MEMBERS POLICIES
-- ============================================

-- Users can view approved members of clubs they're in
CREATE POLICY "Club members are viewable by club members" ON club_members
    FOR SELECT USING (
        status = 'approved' OR
        user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        ) OR
        EXISTS (
            SELECT 1 FROM club_members cm
            WHERE cm.club_id = club_members.club_id
            AND cm.user_id = auth.uid()
            AND cm.role IN ('lead', 'admin')
            AND cm.status = 'approved'
        )
    );

-- Users can request to join clubs
CREATE POLICY "Users can request to join clubs" ON club_members
    FOR INSERT WITH CHECK (
        user_id = auth.uid() AND
        role = 'member' AND
        status = 'pending'
    );

-- Club leads and admins can update member status
CREATE POLICY "Leads can update members" ON club_members
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        ) OR
        EXISTS (
            SELECT 1 FROM club_members cm
            WHERE cm.club_id = club_members.club_id
            AND cm.user_id = auth.uid()
            AND cm.role IN ('lead', 'admin')
            AND cm.status = 'approved'
        )
    );

-- Users can leave clubs
CREATE POLICY "Users can delete own membership" ON club_members
    FOR DELETE USING (user_id = auth.uid());

-- ============================================
-- EVENTS POLICIES
-- ============================================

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

-- Event creator or club lead can update events (excluding verification_status)
CREATE POLICY "Leads can update events" ON events
    FOR UPDATE USING (
        auth.uid() = created_by OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        ) OR
        EXISTS (
            SELECT 1 FROM club_members cm
            WHERE cm.club_id = events.club_id
            AND cm.user_id = auth.uid()
            AND cm.role IN ('lead', 'admin')
            AND cm.status = 'approved'
        )
    );

-- Only admins can update verification_status
CREATE POLICY "Admins can update event verification status" ON events
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- ============================================
-- EVENT REGISTRATIONS POLICIES
-- ============================================

-- Users can view their own registrations
CREATE POLICY "Users can view own registrations" ON event_registrations
    FOR SELECT USING (
        user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM events e
            JOIN club_members cm ON cm.club_id = e.club_id
            WHERE e.id = event_registrations.event_id
            AND cm.user_id = auth.uid()
            AND cm.role IN ('lead', 'admin')
            AND cm.status = 'approved'
        ) OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

-- Users can register for events
CREATE POLICY "Users can register for events" ON event_registrations
    FOR INSERT WITH CHECK (user_id = auth.uid());

-- Users can update their own registration status
CREATE POLICY "Users can update own registrations" ON event_registrations
    FOR UPDATE USING (user_id = auth.uid());

-- ============================================
-- ANNOUNCEMENTS POLICIES
-- ============================================

-- Everyone can view global and club announcements
CREATE POLICY "Announcements are viewable by everyone" ON announcements
    FOR SELECT USING (
        is_global = true OR
        EXISTS (
            SELECT 1 FROM club_members cm
            WHERE cm.club_id = announcements.club_id
            AND cm.user_id = auth.uid()
            AND cm.status = 'approved'
        ) OR
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        ) OR
        EXISTS (
            SELECT 1 FROM club_members cm
            WHERE cm.club_id = announcements.club_id
            AND cm.user_id = auth.uid()
            AND cm.role IN ('lead', 'admin')
            AND cm.status = 'approved'
        )
    );

-- Club leads and admins can create announcements
CREATE POLICY "Leads can create announcements" ON announcements
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND role = 'admin'
        ) OR
        (
            club_id IS NOT NULL AND
            EXISTS (
                SELECT 1 FROM club_members cm
                WHERE cm.club_id = announcements.club_id
                AND cm.user_id = auth.uid()
                AND cm.role IN ('lead', 'admin')
                AND cm.status = 'approved'
            )
        )
    );

-- ============================================
-- TRIGGERS
-- ============================================

-- Create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role, department, year_of_study)
    VALUES (
        NEW.id,
        NEW.email,
        NEW.raw_user_meta_data->>'full_name',
        COALESCE(NEW.raw_user_meta_data->>'role', 'student'),
        NULLIF(NEW.raw_user_meta_data->>'department', '')::text,
        (NEW.raw_user_meta_data->>'year_of_study')::integer
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile after user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX idx_clubs_category ON clubs(category);
CREATE INDEX idx_clubs_is_active ON clubs(is_active);
CREATE INDEX idx_clubs_verification_status ON clubs(verification_status);
CREATE INDEX idx_events_verification_status ON events(verification_status);
CREATE INDEX idx_club_members_club_id ON club_members(club_id);
CREATE INDEX idx_club_members_user_id ON club_members(user_id);
CREATE INDEX idx_club_members_status ON club_members(status);
CREATE INDEX idx_events_club_id ON events(club_id);
CREATE INDEX idx_events_start_date ON events(start_date);
CREATE INDEX idx_events_is_published ON events(is_published);
CREATE INDEX idx_event_registrations_event_id ON event_registrations(event_id);
CREATE INDEX idx_event_registrations_user_id ON event_registrations(user_id);
CREATE INDEX idx_announcements_club_id ON announcements(club_id);
CREATE INDEX idx_announcements_is_global ON announcements(is_global);
CREATE INDEX idx_announcements_created_at ON announcements(created_at);

-- ============================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================

-- Insert sample clubs
INSERT INTO clubs (name, description, category, is_active) VALUES
('Computer Science Society', 'A community for CS enthusiasts', 'Technology', true),
('Photography Club', 'Capture beautiful moments', 'Arts', true),
('Entrepreneurship Club', 'For aspiring entrepreneurs', 'Business', true)
ON CONFLICT DO NOTHING;
