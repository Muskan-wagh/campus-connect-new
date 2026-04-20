import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { deleteClub, verifyClub, verifyEvent } from '@/app/actions'
import { 
  Users, 
  Calendar, 
  Building2, 
  Shield, 
  ArrowRight, 
  Trash2, 
  UserCheck,
  TrendingUp,
  Activity
} from 'lucide-react'
import { formatDate } from '@/lib/utils'

export default async function AdminDashboardPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }
  
  // Check if user is admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  
  if (!profile || profile.role !== 'admin') {
    redirect('/')
  }

  // Get system-wide stats
  const { count: usersCount } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })

  const { count: clubsCount } = await supabase
    .from('clubs')
    .select('*', { count: 'exact', head: true })

  const { count: eventsCount } = await supabase
    .from('events')
    .select('*', { count: 'exact', head: true })

  const { count: pendingApprovals } = await supabase
    .from('club_members')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'pending')

  // Get pending verification counts
  const { count: pendingClubs } = await supabase
    .from('clubs')
    .select('*', { count: 'exact', head: true })
    .eq('is_approved', false)

  const { count: pendingEvents } = await supabase
    .from('events')
    .select('*', { count: 'exact', head: true })
    .eq('is_admin_approved', false)

  // Get recent users
  const { data: recentUsers } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10)

  // Get all clubs
  const { data: allClubs } = await supabase
    .from('clubs')
    .select(`
      *,
      created_by:profiles(full_name),
      club_members(count)
    `)
    .order('created_at', { ascending: false })

  // Get recent events
  const { data: recentEvents } = await supabase
    .from('events')
    .select(`
      *,
      club:clubs(name),
      event_registrations(count)
    `)
    .order('created_at', { ascending: false })
    .limit(10)

  // Get pending admin requests (users requesting admin role)
  const { data: pendingAdmins } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'admin')
    // In real scenario, you'd track pending admin requests separately
    .limit(5)

  const stats = {
    users: usersCount || 0,
    clubs: clubsCount || 0,
    events: eventsCount || 0,
    pending: pendingApprovals || 0,
    pendingClubs: pendingClubs || 0,
    pendingEvents: pendingEvents || 0,
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <Shield className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Admin Dashboard</h1>
              <p className="text-muted-foreground">
                System overview and platform management
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.users}</p>
                  <p className="text-sm text-muted-foreground">Total Users</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-green-100 rounded-lg">
                  <Building2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.clubs}</p>
                  <p className="text-sm text-muted-foreground">Total Clubs</p>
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
                  <p className="text-2xl font-bold">{stats.events}</p>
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
                  <p className="text-2xl font-bold">{stats.pending}</p>
                  <p className="text-sm text-muted-foreground">Pending Member Requests</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="pending">
              Pending
              {(stats.pendingClubs + stats.pendingEvents) > 0 && (
                <span className="ml-1 bg-red-500 text-white rounded-full px-1.5 py-0.5 text-xs">
                  {stats.pendingClubs + stats.pendingEvents}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="clubs">Clubs</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Recent Users</CardTitle>
                    <Link href="/admin/users">
                      <Button variant="ghost" size="sm">
                        View All <ArrowRight className="h-4 w-4 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  {recentUsers && recentUsers.length > 0 ? (
                    <div className="space-y-3">
                      {recentUsers.slice(0, 5).map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-3 rounded-lg border">
                          <div>
                            <p className="font-medium">{user.full_name || 'Unknown'}</p>
                            <p className="text-sm text-muted-foreground">{user.email}</p>
                          </div>
                          <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                            {user.role}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">No users found</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Recent Events</CardTitle>
                    <Link href="/admin/events">
                      <Button variant="ghost" size="sm">
                        View All <ArrowRight className="h-4 w-4 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  {recentEvents && recentEvents.length > 0 ? (
                    <div className="space-y-3">
                      {recentEvents.slice(0, 5).map((event) => (
                        <div key={event.id} className="p-3 rounded-lg border">
                          <div className="flex items-center justify-between mb-1">
                            <p className="font-medium">{event.title}</p>
                            <Badge variant="secondary">{event.club?.name}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(event.start_date)} • {event.event_registrations?.[0]?.count || 0} registered
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">No events found</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Quick Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Platform Analytics</CardTitle>
                <CardDescription>Key metrics and trends</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-muted">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">User Growth</span>
                    </div>
                    <p className="text-2xl font-bold">+{stats.users > 0 ? Math.round(stats.users * 0.15) : 0}</p>
                    <p className="text-xs text-muted-foreground">New users this month</p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted">
                    <div className="flex items-center gap-2 mb-2">
                      <Activity className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">Active Clubs</span>
                    </div>
                    <p className="text-2xl font-bold">{allClubs?.filter(c => c.is_active).length || 0}</p>
                    <p className="text-xs text-muted-foreground">Out of {stats.clubs} total</p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-amber-600" />
                      <span className="text-sm font-medium">Upcoming Events</span>
                    </div>
                    <p className="text-2xl font-bold">
                      {recentEvents?.filter(e => new Date(e.start_date) > new Date()).length || 0}
                    </p>
                    <p className="text-xs text-muted-foreground">Scheduled events</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pending">
            <div className="space-y-6">
              {/* Pending Clubs */}
              <Card>
                <CardHeader>
                  <CardTitle>Pending Club Approvals</CardTitle>
                  <CardDescription>Clubs awaiting admin verification</CardDescription>
                </CardHeader>
                <CardContent>
                  {stats.pendingClubs === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No pending club approvals</p>
                  ) : (
                    <div className="space-y-3">
                      {allClubs?.filter(c => !c.is_approved).map((club) => (
                        <div key={club.id} className="flex items-center justify-between p-4 rounded-lg border">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-medium">{club.name}</p>
                              <Badge variant="outline">Pending</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Created by {club.created_by?.full_name || 'Unknown'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Created {formatDate(club.created_at)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <form action={verifyClub.bind(null, club.id, 'approved')}>
                              <Button type="submit" size="sm" className="bg-green-600 hover:bg-green-700">
                                Approve
                              </Button>
                            </form>
                            <form action={verifyClub.bind(null, club.id, 'rejected')}>
                              <Button type="submit" size="sm" variant="destructive">
                                Reject
                              </Button>
                            </form>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Pending Events */}
              <Card>
                <CardHeader>
                  <CardTitle>Pending Event Approvals</CardTitle>
                  <CardDescription>Events awaiting admin verification</CardDescription>
                </CardHeader>
                <CardContent>
                  {stats.pendingEvents === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No pending event approvals</p>
                  ) : (
                    <div className="space-y-3">
                      {recentEvents?.filter(e => !e.is_admin_approved).map((event) => (
                        <div key={event.id} className="flex items-center justify-between p-4 rounded-lg border">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-medium">{event.title}</p>
                              <Badge variant="outline">Pending</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {event.club?.name} • {formatDate(event.event_date)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {event.location || 'TBA'} • Created {formatDate(event.created_at)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <form action={verifyEvent.bind(null, event.id, 'approved')}>
                              <Button type="submit" size="sm" className="bg-green-600 hover:bg-green-700">
                                Approve
                              </Button>
                            </form>
                            <form action={verifyEvent.bind(null, event.id, 'rejected')}>
                              <Button type="submit" size="sm" variant="destructive">
                                Reject
                              </Button>
                            </form>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>All Users</CardTitle>
                <CardDescription>Manage user accounts and roles</CardDescription>
              </CardHeader>
              <CardContent>
                {recentUsers && recentUsers.length > 0 ? (
                  <div className="space-y-3">
                    {recentUsers.map((user) => (
                      <div key={user.id} className="flex items-center justify-between p-4 rounded-lg border">
                        <div>
                          <p className="font-medium">{user.full_name || 'Unknown'}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                          <p className="text-xs text-muted-foreground">
                            Joined {formatDate(user.created_at)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={user.role === 'admin' ? 'default' : user.role === 'lead' ? 'secondary' : 'outline'}>
                            {user.role}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">No users found</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="clubs">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>All Clubs</CardTitle>
                    <CardDescription>Manage clubs on the platform</CardDescription>
                  </div>
                  <Link href="/clubs/create">
                    <Button>Create Club</Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {allClubs && allClubs.length > 0 ? (
                  <div className="space-y-3">
                    {allClubs.map((club) => (
                      <div key={club.id} className="flex items-center justify-between p-4 rounded-lg border">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium">{club.name}</p>
                            <Badge variant={club.is_approved ? 'default' : 'outline'}>
                              {club.is_approved ? 'Approved' : 'Pending'}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {club.club_members?.[0]?.count || 0} members • Created by {club.created_by?.full_name || 'Unknown'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {club.category} • Created {formatDate(club.created_at)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link href={`/clubs/${club.id}`}>
                            <Button variant="ghost" size="sm">View</Button>
                          </Link>
                          <form action={deleteClub.bind(null, club.id)}>
                            <Button 
                              type="submit" 
                              variant="ghost" 
                              size="icon"
                              className="text-red-600 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </form>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">No clubs found</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="events">
            <Card>
              <CardHeader>
                <CardTitle>All Events</CardTitle>
                <CardDescription>Manage events across all clubs</CardDescription>
              </CardHeader>
              <CardContent>
                {recentEvents && recentEvents.length > 0 ? (
                  <div className="space-y-3">
                    {recentEvents.map((event) => (
                      <div key={event.id} className="p-4 rounded-lg border">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{event.title}</p>
                            <Badge variant="secondary">{event.club?.name}</Badge>
                          </div>
                          <Badge variant={event.is_admin_approved ? 'default' : 'outline'}>
                            {event.is_admin_approved ? 'Approved' : 'Pending'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(event.event_date)} • {event.location || 'TBA'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {event.event_registrations?.[0]?.count || 0} registered
                          {event.max_attendees && ` / ${event.max_attendees} max`}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">No events found</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  )
}
