import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { leaveClub } from '@/app/actions'
import { Users, Calendar, MapPin, ArrowRight, UserMinus, Clock } from 'lucide-react'
import { getInitials, formatDate } from '@/lib/utils'

export default async function StudentDashboardPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  // Get user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // Get user's clubs
  const { data: myClubs } = await supabase
    .from('club_members')
    .select(`
      *,
      club:clubs(*)
    `)
    .eq('user_id', user.id)
    .eq('status', 'approved')
    .order('joined_at', { ascending: false })

  // Get upcoming events from user's clubs
  const clubIds = myClubs?.map(m => m.club_id) || []
  
  let upcomingEvents: any[] = []
  if (clubIds.length > 0) {
    const { data: events } = await supabase
      .from('events')
      .select(`
        *,
        club:clubs(name),
        event_registrations!inner(status)
      `)
      .in('club_id', clubIds)
      .eq('is_admin_approved', true)
      .gte('start_date', new Date().toISOString())
      .order('start_date', { ascending: true })
      .limit(5)
    
    upcomingEvents = events || []
  }

  // Get registered events
  const { data: registeredEvents } = await supabase
    .from('event_registrations')
    .select(`
      *,
      event:events(*, club:clubs(name))
    `)
    .eq('user_id', user.id)
    .neq('status', 'cancelled')
    .order('registered_at', { ascending: false })
    .limit(10)

  // Get announcements from user's clubs
  let announcements: any[] = []
  if (clubIds.length > 0) {
    const { data: ann } = await supabase
      .from('announcements')
      .select(`
        *,
        club:clubs(name),
        created_by:profiles(full_name)
      `)
      .in('club_id', clubIds)
      .order('created_at', { ascending: false })
      .limit(5)
    
    announcements = ann || []
  }

  // Calculate stats
  const stats = {
    clubsCount: myClubs?.length || 0,
    registeredEventsCount: registeredEvents?.length || 0,
    upcomingEventsCount: upcomingEvents?.length || 0,
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'Student'}!
          </h1>
          <p className="text-muted-foreground">
            Here's what's happening in your campus community
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.clubsCount}</p>
                  <p className="text-sm text-muted-foreground">My Clubs</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-lg">
                  <Calendar className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.registeredEventsCount}</p>
                  <p className="text-sm text-muted-foreground">Registered Events</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-100 rounded-lg">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.upcomingEventsCount}</p>
                  <p className="text-sm text-muted-foreground">Upcoming from My Clubs</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="my-clubs">My Clubs</TabsTrigger>
            <TabsTrigger value="my-events">My Events</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Quick Actions */}
            <div className="flex flex-wrap gap-3">
              <Link href="/clubs">
                <Button variant="outline">Browse Clubs</Button>
              </Link>
              <Link href="/events">
                <Button variant="outline">Find Events</Button>
              </Link>
            </div>

            {/* Upcoming Events from My Clubs */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Upcoming from My Clubs</CardTitle>
                    <CardDescription>Events happening soon in clubs you've joined</CardDescription>
                  </div>
                  <Link href="/events">
                    <Button variant="ghost" size="sm">
                      View All <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {upcomingEvents.length > 0 ? (
                  <div className="space-y-3">
                    {upcomingEvents.slice(0, 3).map((event) => (
                      <Link 
                        key={event.id} 
                        href={`/events/${event.id}`}
                        className="flex items-start gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex-shrink-0 w-12 text-center">
                          <div className="text-lg font-bold text-primary">
                            {new Date(event.start_date).getDate()}
                          </div>
                          <div className="text-xs text-muted-foreground uppercase">
                            {new Date(event.start_date).toLocaleString('default', { month: 'short' })}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium truncate">{event.title}</h4>
                          <p className="text-sm text-muted-foreground">{event.club?.name}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                            <Clock className="h-3 w-3" />
                            {new Date(event.start_date).toLocaleString('default', { hour: 'numeric', minute: 'numeric' })}
                            <MapPin className="h-3 w-3 ml-2" />
                            {event.location || 'TBA'}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">
                      No upcoming events from your clubs
                    </p>
                    <Link href="/clubs">
                      <Button variant="outline" size="sm" className="mt-2">
                        Join More Clubs
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Announcements */}
            {announcements.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Recent Announcements</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {announcements.slice(0, 3).map((ann) => (
                      <div key={ann.id} className="p-3 rounded-lg border">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="secondary">{ann.club?.name}</Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(ann.created_at)}
                          </span>
                        </div>
                        <h4 className="font-medium mb-1">{ann.title}</h4>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {ann.content}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="my-clubs">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>My Clubs</CardTitle>
                    <CardDescription>Clubs you're a member of</CardDescription>
                  </div>
                  <Link href="/clubs">
                    <Button variant="outline" size="sm">Discover More</Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {myClubs && myClubs.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {myClubs.map((membership) => (
                      <div 
                        key={membership.id}
                        className="flex items-center justify-between p-4 rounded-lg border"
                      >
                        <Link 
                          href={`/clubs/${membership.club_id}`}
                          className="flex items-center gap-3 flex-1 min-w-0"
                        >
                          <Avatar className="h-10 w-10">
                            <AvatarFallback className="bg-primary/10 text-primary text-sm">
                              {getInitials(membership.club?.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="font-medium truncate">{membership.club?.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {membership.role === 'lead' ? 'Club Lead' : 'Member'} since {formatDate(membership.joined_at)}
                            </p>
                          </div>
                        </Link>
                        {membership.role !== 'lead' && (
                          <form action={leaveClub.bind(null, membership.club_id)}>
                            <Button 
                              type="submit" 
                              variant="ghost" 
                              size="icon"
                              className="text-muted-foreground hover:text-red-600"
                            >
                              <UserMinus className="h-4 w-4" />
                            </Button>
                          </form>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-2">You haven't joined any clubs yet</p>
                    <Link href="/clubs">
                      <Button>Browse Clubs</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="my-events">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>My Events</CardTitle>
                    <CardDescription>Events you're registered for</CardDescription>
                  </div>
                  <Link href="/events">
                    <Button variant="outline" size="sm">Find Events</Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {registeredEvents && registeredEvents.length > 0 ? (
                  <div className="space-y-3">
                    {registeredEvents.map((registration) => (
                      <Link 
                        key={registration.id}
                        href={`/events/${registration.event_id}`}
                        className="flex items-start gap-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex-shrink-0 w-14 text-center p-2 rounded-lg bg-primary/10">
                          <div className="text-xl font-bold text-primary">
                            {new Date(registration.event?.start_date).getDate()}
                          </div>
                          <div className="text-xs text-muted-foreground uppercase">
                            {new Date(registration.event?.start_date).toLocaleString('default', { month: 'short' })}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium mb-1">{registration.event?.title}</h4>
                          <p className="text-sm text-muted-foreground">
                            {registration.event?.club?.name}
                          </p>
                          <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mt-2">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(registration.event?.start_date).toLocaleString('default', { hour: 'numeric', minute: 'numeric' })}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {registration.event?.location || 'TBA'}
                            </span>
                          </div>
                        </div>
                        <Badge>
                          {registration.status === 'registered' ? 'Registered' : registration.status}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-2">No registered events</p>
                    <Link href="/events">
                      <Button>Browse Events</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  )
}
