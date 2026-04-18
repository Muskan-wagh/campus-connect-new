import Link from 'next/link'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Users,
  Calendar,
  Shield,
  UserCog,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  GraduationCap,
  Building2,
} from 'lucide-react'

const features = [
  {
    icon: Users,
    title: 'Club Management',
    description: 'Create, join, and manage college clubs with ease. Track members, assign roles, and streamline club operations.',
  },
  {
    icon: Calendar,
    title: 'Event Planning',
    description: 'Organize events, manage registrations, and keep everyone informed. From workshops to hackathons.',
  },
  {
    icon: Shield,
    title: 'Role-Based Access',
    description: 'Secure access control with three user roles - Admin, Club Lead, and Student - each with appropriate permissions.',
  },
  {
    icon: UserCog,
    title: 'Student Portal',
    description: 'Personalized dashboards for students to track their clubs, registered events, and announcements.',
  },
]

const userRoles = [
  {
    icon: GraduationCap,
    role: 'Students',
    description: 'Browse clubs, join communities, register for events, and track your campus activities.',
    features: ['Join multiple clubs', 'Event registration', 'Personal dashboard', 'Club announcements'],
    color: 'bg-blue-500',
  },
  {
    icon: Building2,
    role: 'Club Leads',
    description: 'Manage your club, create events, approve member requests, and view analytics.',
    features: ['Club management', 'Event creation', 'Member approval', 'Analytics dashboard'],
    color: 'bg-amber-500',
  },
  {
    icon: Shield,
    role: 'Admins',
    description: 'Full system control, user management, and oversight of all clubs and events.',
    features: ['System overview', 'User management', 'Club oversight', 'Platform settings'],
    color: 'bg-emerald-500',
  },
]

export default function HomePage() {
  return (
    <MainLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-background to-muted/50 pt-16 pb-24">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-4">
              <Sparkles className="mr-1 h-3 w-3" />
              Campus Community Platform
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-6xl mb-6">
              Connect Your{' '}
              <span className="bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                Campus Community
              </span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              A centralized platform for managing college clubs, events, and student activities. 
              Built with role-based security for admins, club leads, and students.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register">
                <Button size="lg" className="gap-2">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/clubs">
                <Button size="lg" variant="outline">
                  Explore Clubs
                </Button>
              </Link>
            </div>
          </div>
        </div>
        
        {/* Decorative gradient blur */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-gradient-to-r from-primary/20 to-primary/5 rounded-full blur-3xl -z-10" />
      </section>

      {/* Stats Section */}
      <section className="border-y bg-background">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-3xl font-bold text-foreground">50+</p>
              <p className="text-sm text-muted-foreground">Active Clubs</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-foreground">1000+</p>
              <p className="text-sm text-muted-foreground">Students</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-foreground">200+</p>
              <p className="text-sm text-muted-foreground">Events/Year</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-foreground">100%</p>
              <p className="text-sm text-muted-foreground">Secure</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <Badge variant="outline" className="mb-4">Features</Badge>
            <h2 className="text-3xl font-bold tracking-tight mb-4">
              Everything you need to manage campus life
            </h2>
            <p className="text-muted-foreground">
              A comprehensive platform designed for colleges to streamline club management 
              and event coordination.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
            {features.map((feature) => (
              <Card key={feature.title} className="group hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* User Roles Section */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <Badge variant="outline" className="mb-4">Role-Based Access</Badge>
            <h2 className="text-3xl font-bold tracking-tight mb-4">
              Built for everyone on campus
            </h2>
            <p className="text-muted-foreground">
              Three distinct user roles with tailored experiences and permissions.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {userRoles.map((role) => (
              <Card key={role.role} className="relative overflow-hidden">
                <div className={`absolute top-0 left-0 w-full h-1 ${role.color}`} />
                <CardHeader>
                  <div className={`w-12 h-12 rounded-lg ${role.color} flex items-center justify-center mb-4`}>
                    <role.icon className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="text-2xl">{role.role}</CardTitle>
                  <p className="text-muted-foreground text-sm">{role.description}</p>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {role.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-b from-muted/50 to-background">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold tracking-tight mb-4">
              Ready to transform your campus experience?
            </h2>
            <p className="text-muted-foreground mb-8">
              Join thousands of students already connecting through Campus Connect.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register">
                <Button size="lg" className="gap-2">
                  Join Now <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/clubs">
                <Button size="lg" variant="outline">
                  Browse Clubs
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  )
}
