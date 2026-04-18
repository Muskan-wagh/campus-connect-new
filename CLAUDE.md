@AGENTS.md

# Campus Connect - Project Context

## Project Overview
A centralized clubs and events management platform for colleges with role-based security.

## Tech Stack
- **Framework**: Next.js 16 (App Router, React 19)
- **UI**: shadcn/ui components, Tailwind CSS v4
- **Auth**: Supabase Auth
- **Database**: Supabase (PostgreSQL with RLS)
- **State**: Zustand
- **Icons**: Lucide React

## Key Conventions

### Next.js 16 Specifics
- This is NOT the Next.js you know - check `node_modules/next/dist/docs/` for APIs
- Uses React canary releases built-in
- New App Router conventions apply
- Turbopack enabled by default

### File Structure
```
app/
├── page.tsx              # Landing page
├── layout.tsx            # Root layout
├── login/page.tsx        # Login
├── register/page.tsx     # Registration
├── admin/page.tsx        # Admin dashboard (server)
├── lead/page.tsx         # Lead dashboard (server)
├── student/page.tsx      # Student dashboard (server)
├── dashboard/page.tsx    # Role-based redirect
├── clubs/page.tsx        # Clubs listing
├── events/page.tsx       # Events listing
└── profile/page.tsx      # User profile (client)
```

### Components Organization
- `components/ui/` - shadcn/ui components (auto-generated)
- `components/layouts/` - Header, Footer, MainLayout
- `components/providers/` - ThemeProvider, AuthProvider
- `components/forms/` - Form components

### State Management
- `lib/store/auth-store.ts` - Auth state with Zustand
- Uses `persist` middleware for local storage

### Supabase Setup
- `lib/supabase/server.ts` - Server-side client
- `lib/supabase/client.ts` - Browser client
- `lib/supabase/middleware.ts` - Auth middleware
- `types/database.ts` - TypeScript types

## User Roles
1. **student** - Browse clubs/events, join clubs, register for events
2. **lead** - Manage clubs, create events, approve members
3. **admin** - Full system control, user management

## Routes Protection
- `/admin/*` - Admin only
- `/lead/*` - Lead and Admin
- `/student/*` - Authenticated users
- `/profile` - Authenticated users
- `/clubs`, `/events` - Public

## Database Tables
- profiles (extends auth.users)
- clubs
- club_members (with status: pending/approved/rejected)
- events
- event_registrations
- announcements

## Key Features to Implement
1. Club creation/editing (leads only)
2. Event creation/management (leads only)
3. Member approval workflow
4. Event registration and attendance
5. Announcements system
6. Image uploads for clubs/events
7. Real-time notifications
8. Search and filtering
9. Analytics dashboards

## UI Design Principles
- Clean, modern campus aesthetic
- Consistent 4px spacing grid
- Cards with subtle shadows
- Smooth transitions (200ms ease)
- Accessible color contrast
- Loading skeletons
- Empty states with illustrations

## Important Notes
- All database queries must respect RLS policies
- Server components fetch data directly via Supabase
- Client components use Zustand store for auth state
- Theme switching is supported via next-themes
- Mobile-first responsive design

## Build & Deploy
```bash
npm run dev      # Development
npm run build    # Production build
npm run start    # Production server
```

## Supabase SQL Schema
See: `supabase_schema.sql` for complete database setup

## Environment Variables
```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```
