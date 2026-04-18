# Campus Connect

A centralized clubs and events management platform for colleges with role-based security and access control.

## Features

- **Role-Based Access Control**: Three user roles - Admin, Club Lead, and Student
- **Club Management**: Create, join, and manage college clubs
- **Event Planning**: Organize events, manage registrations, and track attendance
- **Student Portal**: Personalized dashboards for students
- **Admin Dashboard**: System overview and user management
- **Secure Authentication**: Supabase Auth with email/password and social login
- **Modern UI**: Built with shadcn/ui, Tailwind CSS v4, and Next.js 16

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **UI**: shadcn/ui components, Tailwind CSS v4
- **Auth**: Supabase Auth
- **Database**: Supabase (PostgreSQL with RLS)
- **State Management**: Zustand
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+
- Supabase account
- Git

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd campus-connect-new
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create `.env.local` with your Supabase credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Set up the database:
Run the SQL schema in Supabase SQL Editor:
```bash
# Located at: supabase_schema.sql
```

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000)

## User Roles

### Student
- Browse and join clubs
- Register for events
- View personal dashboard
- Track club memberships

### Club Lead
- Manage their club(s)
- Create and edit events
- Approve/reject member requests
- View club analytics

### Admin
- Full system control
- Manage all users and clubs
- Oversee platform activities
- System settings and configuration

## Database Schema

### Tables
- **profiles**: Extended user data with roles
- **clubs**: Club information
- **club_members**: Club memberships with status
- **events**: Event details
- **event_registrations**: Event attendance tracking
- **announcements**: Club/school announcements

### Security
- Row Level Security (RLS) enabled on all tables
- Role-based access policies
- Authentication required for sensitive operations

## Project Structure

```
app/
├── page.tsx              # Landing page
├── layout.tsx            # Root layout with providers
├── login/page.tsx        # Login page
├── register/page.tsx     # Registration page
├── admin/page.tsx        # Admin dashboard
├── lead/page.tsx         # Club lead dashboard
├── student/page.tsx      # Student dashboard
├── clubs/page.tsx        # Clubs listing
├── events/page.tsx       # Events listing
├── profile/page.tsx      # User profile
components/
├── ui/                   # shadcn/ui components
├── layouts/              # Layout components
│   ├── header.tsx
│   ├── footer.tsx
│   └── main-layout.tsx
├── providers/            # Context providers
│   ├── theme-provider.tsx
│   └── auth-provider.tsx
lib/
├── supabase/             # Supabase configuration
│   ├── server.ts
│   ├── client.ts
│   └── middleware.ts
├── store/                # Zustand stores
│   └── auth-store.ts
└── utils.ts              # Utility functions
types/
└── database.ts           # TypeScript types for Supabase
```

## Development

### Adding New Components

```bash
npx shadcn@latest add <component-name>
```

### Building for Production

```bash
npm run build
```

### Running Production Build

```bash
npm run start
```

## Deployment

This app can be deployed to:
- Vercel (recommended for Next.js)
- Any platform supporting Node.js

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

MIT License - see LICENSE file for details

## Support

For questions or support, please open an issue on GitHub.
