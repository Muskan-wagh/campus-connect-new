export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          role: 'student' | 'lead' | 'admin'
          avatar_url: string | null
          bio: string | null
          department: string | null
          year_of_study: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          role?: 'student' | 'lead' | 'admin'
          avatar_url?: string | null
          bio?: string | null
          department?: string | null
          year_of_study?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          role?: 'student' | 'lead' | 'admin'
          avatar_url?: string | null
          bio?: string | null
          department?: string | null
          year_of_study?: number | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'profiles_id_fkey'
            columns: ['id']
            isOneToOne: true
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      clubs: {
        Row: {
          id: string
          name: string
          description: string | null
          image_url: string | null
          category: string
          created_by: string
          created_at: string
          updated_at: string
          is_active: boolean
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          image_url?: string | null
          category: string
          created_by: string
          created_at?: string
          updated_at?: string
          is_active?: boolean
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          image_url?: string | null
          category?: string
          created_by?: string
          created_at?: string
          updated_at?: string
          is_active?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'clubs_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      club_members: {
        Row: {
          id: string
          club_id: string
          user_id: string
          role: 'member' | 'lead' | 'admin'
          status: 'pending' | 'approved' | 'rejected'
          joined_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          club_id: string
          user_id: string
          role?: 'member' | 'lead' | 'admin'
          status?: 'pending' | 'approved' | 'rejected'
          joined_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          club_id?: string
          user_id?: string
          role?: 'member' | 'lead' | 'admin'
          status?: 'pending' | 'approved' | 'rejected'
          joined_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'club_members_club_id_fkey'
            columns: ['club_id']
            isOneToOne: false
            referencedRelation: 'clubs'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'club_members_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      events: {
        Row: {
          id: string
          club_id: string
          title: string
          description: string | null
          location: string | null
          start_date: string
          end_date: string | null
          image_url: string | null
          max_attendees: number | null
          created_by: string
          created_at: string
          updated_at: string
          is_published: boolean
        }
        Insert: {
          id?: string
          club_id: string
          title: string
          description?: string | null
          location?: string | null
          start_date: string
          end_date?: string | null
          image_url?: string | null
          max_attendees?: number | null
          created_by: string
          created_at?: string
          updated_at?: string
          is_published?: boolean
        }
        Update: {
          id?: string
          club_id?: string
          title?: string
          description?: string | null
          location?: string | null
          start_date?: string
          end_date?: string | null
          image_url?: string | null
          max_attendees?: number | null
          created_by?: string
          created_at?: string
          updated_at?: string
          is_published?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'events_club_id_fkey'
            columns: ['club_id']
            isOneToOne: false
            referencedRelation: 'clubs'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'events_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      event_registrations: {
        Row: {
          id: string
          event_id: string
          user_id: string
          status: 'registered' | 'attended' | 'cancelled'
          registered_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          event_id: string
          user_id: string
          status?: 'registered' | 'attended' | 'cancelled'
          registered_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          event_id?: string
          user_id?: string
          status?: 'registered' | 'attended' | 'cancelled'
          registered_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'event_registrations_event_id_fkey'
            columns: ['event_id']
            isOneToOne: false
            referencedRelation: 'events'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'event_registrations_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      announcements: {
        Row: {
          id: string
          club_id: string | null
          title: string
          content: string
          is_global: boolean
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          club_id?: string | null
          title: string
          content: string
          is_global?: boolean
          created_by: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          club_id?: string | null
          title?: string
          content?: string
          is_global?: boolean
          created_by?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'announcements_club_id_fkey'
            columns: ['club_id']
            isOneToOne: false
            referencedRelation: 'clubs'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'announcements_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']
export type Insertables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']
export type Updateables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']
