import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { registerForEvent, cancelEventRegistration } from '@/app/actions'
import { Calendar, MapPin, Users, Clock, CheckCircle, XCircle, ArrowRight } from 'lucide-react'

function formatEventDate(dateStr: string) {
  const date = new Date(dateStr)
  return {
    day: date.getDate(),
    month: date.toLocaleString('default', { month: 'short' }),
    time: date.toLocaleString('default', { hour: 'numeric', minute: 'numeric' }),
    full: date.toLocaleString('default', { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric'
    }),
  }
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  const supabase = await createClient()
  
  // Get current user
  const { data: { user } } = await supabase.auth.getUser()
  
  // Get user profile and registered events
  let userProfile = null
  let registeredEventIds: string[] = []
  
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    
    userProfile = profile
    
    // Get user's registered events
    const { data: registrations } = await supabase
      .from('event_registrations')
      .select('event_id, status')
      .eq('user_id', user.id)
      .neq('status', 'cancelled')
    
    registeredEventIds = registrations?.map(r => r.event_id) || []
  }
  
  // Fetch events from database
  let query = supabase
    .from('events')
    .select(`
      *,
      club:clubs(name),
      event_registrations(count)
    `)
    .eq('is_admin_approved', true)
    .eq('is_admin_approved', true)
    .gte('start_date', new Date().toISOString())
    .order('start_date', { ascending: true })
  
  // Apply tab filter
  const tab = (searchParams.tab as string) || 'upcoming'
  
  if (tab === 'my-events' && user) {
    // Fetch user's registered events
    const { data: myRegistrations } = await supabase
      .from('event_registrations')
      .select('event_id')
      .eq('user_id', user.id)
      .neq('status', 'cancelled')
    
    const myEventIds = myRegistrations?.map(r => r.event_id) || []
    
    if (myEventIds.length > 0) {
      query = query.in('id', myEventIds)
    } else {
      query = query.eq('id', 'no-events') // Will return empty
    }
  }
  
  // Apply category filter if provided
  const category = searchParams.category as string
  if (category && category !== 'All') {
    // This would need a join to filter by club category
    // For now, skip this filter
  }
  
  const { data: events, error } = await query
  
  if (error) {
    console.error('Error fetching events:', error)
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="outline" className="mb-4">Upcoming</Badge>
          <h1 className="text-3xl font-bold tracking-tight mb-4">
            Campus Events
          </h1>
          <p className="text-muted-foreground">
            Discover workshops, competitions, meetups, and more happening on campus.
          </p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue={tab} className="w-full mb-8">
          <div className="flex justify-center">
            <TabsList>
              <Link href="/events?tab=upcoming">
                <TabsTrigger value="upcoming">All Events</TabsTrigger>
              </Link>
              {user && (
                <Link href="/events?tab=my-events">
                  <TabsTrigger value="my-events">My Events</TabsTrigger>
                </Link>
              )}
            </TabsList>
          </div>
        </Tabs>

        {/* Events List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {events && events.length > 0 ? (
            events.map((event) => {
              const startDate = formatEventDate(event.start_date)
              const endDate = event.end_date ? formatEventDate(event.end_date) : null
              const isRegistered = registeredEventIds.includes(event.id)
              const attendeeCount = event.event_registrations?.[0]?.count || 0
              const isFull = event.max_attendees && attendeeCount >= event.max_attendees
              
              return (
                <Card key={event.id} className="group hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        {/* Date Badge */}
                        <div className="flex-shrink-0 w-16 text-center p-2 rounded-lg bg-primary/10">
                          <div className="text-2xl font-bold text-primary">
                            {startDate.day}
                          </div>
                          <div className="text-xs text-muted-foreground uppercase font-medium">
                            {startDate.month}
                          </div>
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <Badge variant="secondary" className="mb-2">
                            {event.club?.name || 'Campus Event'}
                          </Badge>
                          <CardTitle className="text-xl mb-1 line-clamp-1">{event.title}</CardTitle>
                          <CardDescription className="text-sm line-clamp-2">
                            {event.description || 'No description available.'}
                          </CardDescription>
                        </div>
                      </div>
                      
                      {isRegistered && (
                        <Badge className="flex-shrink-0">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Registered
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col gap-2 text-sm text-muted-foreground mb-4">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        {startDate.time}
                        {endDate && ` - ${endDate.time}`}
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        {event.location || 'Location TBA'}
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        {attendeeCount}
                        {event.max_attendees && ` / ${event.max_attendees}`} registered
                        {isFull && (
                          <Badge variant="destructive" className="ml-2 text-xs">
                            Full
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Capacity Bar */}
                    {event.max_attendees && (
                      <div className="mb-4">
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all ${
                              isFull ? 'bg-red-500' : 'bg-primary'
                            }`}
                            style={{ width: `${Math.min((attendeeCount / event.max_attendees) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Link href={`/events/${event.id}`} className="flex-1">
                        <Button variant="outline" className="w-full">
                          View Details
                        </Button>
                      </Link>
                      
                      {user && (
                        isRegistered ? (
                          <form action={cancelEventRegistration.bind(null, event.id)} className="flex-1">
                            <Button 
                              type="submit" 
                              variant="outline" 
                              className="w-full gap-2"
                            >
                              <XCircle className="h-4 w-4" />
                              Cancel
                            </Button>
                          </form>
                        ) : (
                          <form action={registerForEvent.bind(null, event.id)} className="flex-1">
                            <Button 
                              type="submit" 
                              className="w-full gap-2"
                              disabled={isFull}
                            >
                              {isFull ? 'Event Full' : (
                                <>
                                  Register <ArrowRight className="h-4 w-4" />
                                </>
                              )}
                            </Button>
                          </form>
                        )
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })
          ) : (
            <div className="col-span-full text-center py-16">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {tab === 'my-events' ? 'No registered events' : 'No upcoming events'}
              </h3>
              <p className="text-muted-foreground">
                {tab === 'my-events' 
                  ? 'Browse events and register for ones that interest you'
                  : 'Check back later for new events'}
              </p>
              {tab === 'my-events' && (
                <Link href="/events?tab=upcoming">
                  <Button variant="outline" className="mt-4">
                    Browse Events
                  </Button>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  )
}
