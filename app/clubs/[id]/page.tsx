import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { requestToJoinClub, leaveClub } from '@/app/actions'
import { Users, Calendar, MapPin, ArrowLeft, UserPlus, UserMinus, Edit } from 'lucide-react'
import { getInitials } from '@/lib/utils'

interface ClubPageProps {
  params: {
    id: string
  }
}

export default async function ClubDetailPage({ params }: ClubPageProps) {
  const supabase = await createClient()
  const { id } = await params
  
  // Get current user
  const { data: { user } } = await supabase.auth.getUser()
  
  // Fetch club details
  const { data: club } = await supabase
    .from('clubs')
    .select(`
      *,
      created_by:profiles(*)
    `)
    .eq('id', id)
    .single()
  
  if (!club) {
    notFound()
  }
  
  // Fetch club members with profiles
  const { data: members } = await supabase
    .from('club_members')
    .select(`
      *,
      user:profiles(*)
    `)
    .eq('club_id', id)
    .eq('status', 'approved')
    .order('joined_at', { ascending: false })
  
  // Fetch pending members (for leads)
  let pendingMembers: typeof members = []
  if (user) {
    const { data: userMembership } = await supabase
      .from('club_members')
      .select('role')
      .eq('club_id', id)
      .eq('user_id', user.id)
      .eq('status', 'approved')
      .single()
    
    if (userMembership?.role === 'lead' || userMembership?.role === 'admin') {
      const { data: pending } = await supabase
        .from('club_members')
        .select(`
          *,
          user:profiles(*)
        `)
        .eq('club_id', id)
        .eq('status', 'pending')
      
      pendingMembers = pending || []
    }
  }
  
  // Fetch club events
  const { data: events } = await supabase
    .from('events')
    .select('*')
    .eq('club_id', id)
    .eq('is_admin_approved', true)
    .gte('start_date', new Date().toISOString())
    .order('start_date', { ascending: true })
    .limit(5)
  
  // Check if current user is a member
  const { data: userMembership } = user ? await supabase
    .from('club_members')
    .select('*')
    .eq('club_id', id)
    .eq('user_id', user.id)
    .single() : { data: null }
  
  const isMember = userMembership?.status === 'approved'
  const isPending = userMembership?.status === 'pending'
  const isLead = userMembership?.role === 'lead' || userMembership?.role === 'admin'
  const isAdmin = user ? (await supabase.from('profiles').select('role').eq('id', user.id).single())?.data?.role === 'admin' : false

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <Link href="/clubs" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" />
          Back to clubs
        </Link>
        
        {/* Club Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-start gap-6">
            {/* Club Image */}
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center flex-shrink-0">
              {club.image_url ? (
                <img 
                  src={club.image_url} 
                  alt={club.name}
                  className="w-full h-full object-cover rounded-xl"
                />
              ) : (
                <Users className="h-12 w-12 md:h-16 md:w-16 text-primary/50" />
              )}
            </div>
            
            {/* Club Info */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge>{club.category}</Badge>
                {isMember && <Badge variant="secondary">Member</Badge>}
                {isLead && <Badge variant="default">Lead</Badge>}
              </div>
              <h1 className="text-3xl font-bold mb-2">{club.name}</h1>
              <p className="text-muted-foreground mb-4 max-w-2xl">
                {club.description || 'No description available.'}
              </p>
              
              {/* Stats */}
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  {members?.length || 0} members
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {events?.length || 0} upcoming events
                </div>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex flex-col gap-2">
              {isLead || isAdmin ? (
                <Link href={`/clubs/${id}/edit`}>
                  <Button variant="outline" className="gap-2">
                    <Edit className="h-4 w-4" />
                    Edit Club
                  </Button>
                </Link>
              ) : isMember ? (
                <form action={leaveClub.bind(null, id)}>
                  <Button type="submit" variant="outline" className="gap-2">
                    <UserMinus className="h-4 w-4" />
                    Leave Club
                  </Button>
                </form>
              ) : isPending ? (
                <Button variant="outline" disabled>
                  Request Pending
                </Button>
              ) : user ? (
                <form action={requestToJoinClub.bind(null, id)}>
                  <Button type="submit" className="gap-2">
                    <UserPlus className="h-4 w-4" />
                    Join Club
                  </Button>
                </form>
              ) : (
                <Link href="/login">
                  <Button>Log in to join</Button>
                </Link>
              )}
            </div>
          </div>
        </div>
        
        {/* Tabs */}
        <Tabs defaultValue="about" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="about">About</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
            {(isLead || isAdmin) && (
              <TabsTrigger value="pending">
                Pending ({pendingMembers?.length || 0})
              </TabsTrigger>
            )}
          </TabsList>
          
          <TabsContent value="about" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>About {club.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {club.description || 'No detailed description available for this club yet.'}
                </p>
                
                <Separator className="my-6" />
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-1">Category</h4>
                    <p className="text-sm text-muted-foreground">{club.category}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">Created</h4>
                    <p className="text-sm text-muted-foreground">
                      {new Date(club.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="members">
            <Card>
              <CardHeader>
                <CardTitle>Members ({members?.length || 0})</CardTitle>
                <CardDescription>People who are part of this club</CardDescription>
              </CardHeader>
              <CardContent>
                {members && members.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {members.map((member) => (
                      <div 
                        key={member.id} 
                        className="flex items-center gap-3 p-3 rounded-lg border bg-card"
                      >
                        <Avatar>
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {getInitials(member.user?.full_name || member.user?.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {member.user?.full_name || 'Unknown'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {member.role === 'lead' ? 'Lead' : 'Member'}
                          </p>
                        </div>
                        {member.role === 'lead' && (
                          <Badge variant="secondary">Lead</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No members yet</p>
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
                    <CardTitle>Upcoming Events</CardTitle>
                    <CardDescription>Events organized by this club</CardDescription>
                  </div>
                  {(isLead || isAdmin) && (
                    <Link href={`/clubs/${id}/events/create`}>
                      <Button>Create Event</Button>
                    </Link>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {events && events.length > 0 ? (
                  <div className="space-y-4">
                    {events.map((event) => (
                      <div 
                        key={event.id} 
                        className="flex items-start gap-4 p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex-shrink-0 w-14 text-center">
                          <div className="text-2xl font-bold text-primary">
                            {new Date(event.start_date).getDate()}
                          </div>
                          <div className="text-xs text-muted-foreground uppercase">
                            {new Date(event.start_date).toLocaleString('default', { month: 'short' })}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold mb-1">{event.title}</h4>
                          <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {event.location || 'TBA'}
                            </span>
                          </div>
                        </div>
                        <Link href={`/events/${event.id}`}>
                          <Button variant="ghost" size="sm">
                            Details
                          </Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-2">No upcoming events</p>
                    {(isLead || isAdmin) && (
                      <Link href={`/clubs/${id}/events/create`}>
                        <Button variant="outline" size="sm">Create your first event</Button>
                      </Link>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {(isLead || isAdmin) && (
            <TabsContent value="pending">
              <Card>
                <CardHeader>
                  <CardTitle>Pending Requests</CardTitle>
                  <CardDescription>Students waiting to join this club</CardDescription>
                </CardHeader>
                <CardContent>
                  {pendingMembers && pendingMembers.length > 0 ? (
                    <div className="space-y-3">
                      {pendingMembers.map((member) => (
                        <div 
                          key={member.id} 
                          className="flex items-center justify-between p-4 rounded-lg border"
                        >
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarFallback className="bg-primary/10 text-primary">
                                {getInitials(member.user?.full_name || member.user?.email)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">
                                {member.user?.full_name || 'Unknown'}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {member.user?.email}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <form action={async () => {
                              'use server'
                              const { approveMember } = await import('@/app/actions')
                              await approveMember(id, member.user_id)
                            }}>
                              <Button type="submit" size="sm" variant="default">
                                Approve
                              </Button>
                            </form>
                            <form action={async () => {
                              'use server'
                              const { rejectMember } = await import('@/app/actions')
                              await rejectMember(id, member.user_id)
                            }}>
                              <Button type="submit" size="sm" variant="outline">
                                Reject
                              </Button>
                            </form>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground">No pending requests</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </MainLayout>
  )
}
