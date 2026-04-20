import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { approveMember, rejectMember } from '@/app/actions'
import { Users, Calendar, UserCheck, UserX, Plus, ArrowRight, Users2 } from 'lucide-react'
import { formatDate } from '@/lib/utils'

export default async function LeadDashboardPage() {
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
  
  // Check if user is lead or admin
  if (!profile || (profile.role !== 'lead' && profile.role !== 'admin')) {
    redirect('/')
  }

  // Get clubs where user is lead
  const { data: leadClubs } = await supabase
    .from('club_members')
    .select(`
      *,
      club:clubs(*)
    `)
    .eq('user_id', user.id)
    .eq('status', 'approved')
    .in('role', ['lead', 'admin'])

  const clubIds = leadClubs?.map(m => m.club_id) || []

  // Get pending members for these clubs
  let pendingMembers: any[] = []
  if (clubIds.length > 0) {
    const { data: pending } = await supabase
      .from('club_members')
      .select(`
        *,
        user:profiles(*),
        club:clubs(name)
      `)
      .in('club_id', clubIds)
      .eq('status', 'pending')
    
    pendingMembers = pending || []
  }

  // Get all members count for these clubs
  let totalMembers = 0
  if (clubIds.length > 0) {
    const { count } = await supabase
      .from('club_members')
      .select('*', { count: 'exact', head: true })
      .in('club_id', clubIds)
      .eq('status', 'approved')
    
    totalMembers = count || 0
  }

  // Get upcoming events for these clubs
  let upcomingEvents: any[] = []
  if (clubIds.length > 0) {
    const { data: events } = await supabase
      .from('events')
      .select(`
        *,
        club:clubs(name),
        event_registrations(count)
      `)
      .in('club_id', clubIds)
      .eq('is_admin_approved', true)
      .gte('start_date', new Date().toISOString())
      .order('start_date', { ascending: true })
    
    upcomingEvents = events || []
  }

  // Get all events count
  let totalEvents = 0
  if (clubIds.length > 0) {
    const { count } = await supabase
      .from('events')
      .select('*', { count: 'exact', head: true })
      .in('club_id', clubIds)
    
    totalEvents = count || 0
  }

  const stats = {
    clubsCount: leadClubs?.length || 0,
    membersCount: totalMembers,
    eventsCount: totalEvents,
    pendingCount: pendingMembers?.length || 0,
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            Club Lead Dashboard
          </h1>
          <p className="text-muted-foreground">
            Manage your clubs, events, and members
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Users2 className="h-5 w-5 text-blue-600" />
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
              <div className="flex items-center gap-3">
                <div className="p-3 bg-green-100 rounded-lg">
                  <Users className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.membersCount}</p>
                  <p className="text-sm text-muted-foreground">Total Members</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-amber-100 rounded-lg">
                  <Calendar className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.eventsCount}</p>
                  <p className="text-sm text-muted-foreground">Total Events</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-100 rounded-lg">
                  <UserCheck className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.pendingCount}</p>
                  <p className="text-sm text-muted-foreground">Pending Requests</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="clubs" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="clubs">My Clubs</TabsTrigger>
            <TabsTrigger value="pending">
              Pending ({stats.pendingCount})
            </TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
          </TabsList>

          <TabsContent value="clubs" className="space-y-6">
            <div className="flex gap-3">
              <Link href="/clubs/create">
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create New Club
                </Button>
              </Link>
              <Link href="/clubs">
                <Button variant="outline">Browse All Clubs</Button>
              </Link>
            </div>

            {leadClubs && leadClubs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {leadClubs.map((membership) => (
                  <Card key={membership.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <Badge className="w-fit mb-2">{membership.club?.category}</Badge>
                      <CardTitle className="text-xl">{membership.club?.name}</CardTitle>
                      <CardDescription className="line-clamp-2">
                        {membership.club?.description || 'No description'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <Link href={`/clubs/${membership.club_id}`}>
                          <Button variant="ghost" size="sm" className="gap-1">
                            Manage <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-8 text-center">
                  <Users2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-2">You are not a lead of any clubs yet</p>
                  <Link href="/clubs/create">
                    <Button>Create Your First Club</Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <CardTitle>Pending Member Requests</CardTitle>
                <CardDescription>Students waiting to join your clubs</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingMembers.length > 0 ? (
                  <div className="space-y-4">
                    {pendingMembers.map((member) => (
                      <div 
                        key={member.id}
                        className="flex items-center justify-between p-4 rounded-lg border"
                      >
                        <div>
                          <p className="font-medium">
                            {member.user?.full_name || member.user?.email}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Wants to join {member.club?.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Requested {formatDate(member.joined_at)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <form action={approveMember.bind(null, member.club_id, member.user_id)}>
                            <Button type="submit" size="sm" className="gap-1">
                              <UserCheck className="h-4 w-4" />
                              Approve
                            </Button>
                          </form>
                          <form action={rejectMember.bind(null, member.club_id, member.user_id)}>
                            <Button type="submit" size="sm" variant="outline" className="gap-1">
                              <UserX className="h-4 w-4" />
                              Reject
                            </Button>
                          </form>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <UserCheck className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No pending member requests</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="events">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>My Clubs Events</CardTitle>
                    <CardDescription>Events organized by your clubs</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {upcomingEvents.length > 0 ? (
                  <div className="space-y-3">
                    {upcomingEvents.map((event) => (
                      <div 
                        key={event.id}
                        className="flex items-start justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium">{event.title}</h4>
                            <Badge variant="secondary">{event.club?.name}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(event.start_date)} • {event.location || 'TBA'}
                          </p>
                          <p className="text-sm text-muted-foreground mt-1">
                            {event.event_registrations?.[0]?.count || 0} registered
                          </p>
                        </div>
                        <Link href={`/events/${event.id}`}>
                          <Button variant="ghost" size="sm">View</Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No upcoming events</p>
                    {leadClubs && leadClubs.length > 0 && (
                      <Link href={`/clubs/${leadClubs[0].club_id}/events/create`}>
                        <Button variant="outline" size="sm" className="mt-2">
                          Create Your First Event
                        </Button>
                      </Link>
                    )}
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
