import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { registerForEvent, cancelEventRegistration, deleteEvent } from '@/app/actions'
import { Calendar, MapPin, Users, Clock, ArrowLeft, CheckCircle, XCircle, Edit, Trash2 } from 'lucide-react'
import { getInitials, formatDateTime } from '@/lib/utils'

interface EventPageProps {
  params: {
    id: string
  }
}

export default async function EventDetailPage({ params }: EventPageProps) {
  const supabase = await createClient()
  const { id } = await params
  
  // Get current user
  const { data: { user } } = await supabase.auth.getUser()
  
  // Fetch event details with club info
  const { data: event } = await supabase
    .from('events')
    .select(`
      *,
      club:clubs(*),
      created_by:profiles(*)
    `)
    .eq('id', id)
    .single()
  
  if (!event || !event.is_admin_approved) {
    notFound()
  }
  
  // Fetch registered attendees
  const { data: registrations } = await supabase
    .from('event_registrations')
    .select(`
      *,
      user:profiles(*)
    `)
    .eq('event_id', id)
    .neq('status', 'cancelled')
    .order('registered_at', { ascending: false })
  
  // Check if current user is registered
  let isRegistered = false
  let isLead = false
  let isAdmin = false
  
  if (user) {
    const { data: userRegistration } = await supabase
      .from('event_registrations')
      .select('*')
      .eq('event_id', id)
      .eq('user_id', user.id)
      .neq('status', 'cancelled')
      .single()
    
    isRegistered = !!userRegistration
    
    // Check if user is lead of the club
    const { data: membership } = await supabase
      .from('club_members')
      .select('role')
      .eq('club_id', event.club_id)
      .eq('user_id', user.id)
      .eq('status', 'approved')
      .single()
    
    isLead = membership?.role === 'lead' || membership?.role === 'admin'
    
    // Check if user is admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    
    isAdmin = profile?.role === 'admin'
  }
  
  const attendeeCount = registrations?.length || 0
  const isFull = event.max_attendees && attendeeCount >= event.max_attendees
  
  // Format dates
  const startDate = new Date(event.start_date)
  const endDate = event.end_date ? new Date(event.end_date) : null

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <Link href="/events" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Event Header */}
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <Badge variant="secondary">{event.club?.name || 'Campus Event'}</Badge>
                {isRegistered && (
                  <Badge>
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Registered
                  </Badge>
                )}
                {isFull && <Badge variant="destructive">Event Full</Badge>}
              </div>
              
              <h1 className="text-3xl font-bold mb-4">{event.title}</h1>
              
              {/* Event Meta */}
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  {formatDateTime(event.start_date)}
                </div>
                {event.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    {event.location}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  {attendeeCount}
                  {event.max_attendees && ` / ${event.max_attendees}`} registered
                </div>
              </div>
            </div>
            
            {/* Event Image */}
            <div className="aspect-video rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
              {event.image_url ? (
                <img 
                  src={event.image_url} 
                  alt={event.title}
                  className="w-full h-full object-cover rounded-xl"
                />
              ) : (
                <Calendar className="h-16 w-16 text-primary/40" />
              )}
            </div>
            
            {/* Description */}
            <Card>
              <CardHeader>
                <CardTitle>About This Event</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground whitespace-pre-wrap">
                  {event.description || 'No description available for this event.'}
                </p>
                
                <Separator className="my-6" />
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-1">Start Time</h4>
                    <p className="text-sm text-muted-foreground">
                      {formatDateTime(event.start_date)}
                    </p>
                  </div>
                  {event.end_date && (
                    <div>
                      <h4 className="font-medium mb-1">End Time</h4>
                      <p className="text-sm text-muted-foreground">
                        {formatDateTime(event.end_date)}
                      </p>
                    </div>
                  )}
                  <div>
                    <h4 className="font-medium mb-1">Location</h4>
                    <p className="text-sm text-muted-foreground">
                      {event.location || 'TBA'}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-1">Organized by</h4>
                    <Link 
                      href={`/clubs/${event.club_id}`}
                      className="text-sm text-primary hover:underline"
                    >
                      {event.club?.name}
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Attendees */}
            <Card>
              <CardHeader>
                <CardTitle>Attendees ({attendeeCount}{event.max_attendees && ` / ${event.max_attendees}`})</CardTitle>
                <CardDescription>People registered for this event</CardDescription>
              </CardHeader>
              <CardContent>
                {registrations && registrations.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {registrations.slice(0, 8).map((registration) => (
                      <div 
                        key={registration.id}
                        className="flex items-center gap-2 p-2 rounded-lg border"
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {getInitials(registration.user?.full_name || registration.user?.email)}
                          </AvatarFallback>
                        </Avatar>
                        <p className="text-sm truncate">
                          {registration.user?.full_name || 'Unknown'}
                        </p>
                      </div>
                    ))}
                    {registrations.length > 8 && (
                      <div className="flex items-center justify-center p-2 rounded-lg border bg-muted">
                        <p className="text-sm text-muted-foreground">
                          +{registrations.length - 8} more
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No registrations yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          
          {/* Sidebar */}
          <div className="space-y-6">
            {/* Registration Card */}
            <Card>
              <CardContent className="pt-6">
                {user ? (
                  isRegistered ? (
                    <form action={cancelEventRegistration.bind(null, id)}>
                      <div className="text-center mb-4">
                        <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-2" />
                        <p className="font-medium">You're registered!</p>
                        <p className="text-sm text-muted-foreground">
                          We look forward to seeing you there
                        </p>
                      </div>
                      <Button 
                        type="submit" 
                        variant="outline" 
                        className="w-full gap-2"
                      >
                        <XCircle className="h-4 w-4" />
                        Cancel Registration
                      </Button>
                    </form>
                  ) : (
                    <form action={registerForEvent.bind(null, id)}>
                      <div className="text-center mb-4">
                        <Calendar className="h-12 w-12 mx-auto text-primary mb-2" />
                        <p className="font-medium">
                          {isFull ? 'Event is full' : 'Join this event'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {isFull 
                            ? 'All spots have been filled' 
                            : 'Register to secure your spot'}
                        </p>
                      </div>
                      <Button 
                        type="submit" 
                        className="w-full"
                        disabled={isFull}
                      >
                        {isFull ? 'Event Full' : 'Register Now'}
                      </Button>
                    </form>
                  )
                ) : (
                  <div className="text-center">
                    <Calendar className="h-12 w-12 mx-auto text-primary mb-2" />
                    <p className="font-medium mb-1">Want to attend?</p>
                    <p className="text-sm text-muted-foreground mb-4">
                      Log in or create an account to register
                    </p>
                    <Link href="/login">
                      <Button className="w-full">Log in to Register</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Management Actions (for leads/admins) */}
            {(isLead || isAdmin) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Event Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Link href={`/events/${id}/edit`} className="block">
                    <Button variant="outline" className="w-full gap-2">
                      <Edit className="h-4 w-4" />
                      Edit Event
                    </Button>
                  </Link>
                  <form action={deleteEvent.bind(null, id)}>
                    <Button 
                      type="submit" 
                      variant="outline" 
                      className="w-full gap-2 text-red-600 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete Event
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
            
            {/* Club Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Organized by</CardTitle>
              </CardHeader>
              <CardContent>
                <Link 
                  href={`/clubs/${event.club_id}`}
                  className="flex items-center gap-3 hover:bg-muted/50 p-2 rounded-lg transition-colors"
                >
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">{event.club?.name}</p>
                    <p className="text-sm text-muted-foreground">View club page</p>
                  </div>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
