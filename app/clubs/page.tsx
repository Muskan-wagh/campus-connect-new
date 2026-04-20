import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Search, Users, ArrowRight, Filter } from 'lucide-react'

const categories = ['All', 'Technology', 'Arts', 'Business', 'Engineering', 'Academic', 'Sports', 'Social']

export default async function ClubsPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  const supabase = await createClient()
  
  // Get current user
  const { data: { user } } = await supabase.auth.getUser()
  
  // Get user profile and club memberships if logged in
  let userProfile = null
  let userClubs: string[] = []
  
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    
    userProfile = profile
    
    // Get user's clubs
    const { data: memberships } = await supabase
      .from('club_members')
      .select('club_id, status')
      .eq('user_id', user.id)
    
    userClubs = memberships?.map(m => m.club_id) || []
  }
  
  // Fetch clubs from database
  let query = supabase
    .from('clubs')
    .select(`
      *,
      club_members(count)
    `)
    .eq('is_approved', true)
    .eq('is_approved', true)
    .order('created_at', { ascending: false })
  
  // Apply category filter if provided
  const category = searchParams.category as string
  if (category && category !== 'All') {
    query = query.eq('category', category)
  }
  
  // Apply search filter if provided
  const search = searchParams.search as string
  if (search) {
    query = query.ilike('name', `%${search}%`)
  }
  
  const { data: clubs, error } = await query
  
  if (error) {
    console.error('Error fetching clubs:', error)
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="outline" className="mb-4">Discover</Badge>
          <h1 className="text-3xl font-bold tracking-tight mb-4">
            Campus Clubs
          </h1>
          <p className="text-muted-foreground">
            Explore and join clubs that match your interests. Connect with like-minded students and expand your horizons.
          </p>
        </div>

        {/* Search and Filter */}
        <form className="flex flex-col sm:flex-row gap-4 mb-8 max-w-2xl mx-auto">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              name="search"
              placeholder="Search clubs..."
              className="pl-10"
              defaultValue={search || ''}
            />
          </div>
          <Button type="submit" variant="outline" className="gap-2">
            <Filter className="h-4 w-4" />
            Search
          </Button>
        </form>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 justify-center mb-8">
          {categories.map((cat) => (
            <Link 
              key={cat} 
              href={`/clubs?category=${cat === 'All' ? '' : cat}`}
            >
              <Button
                variant={category === cat || (!category && cat === 'All') ? 'default' : 'outline'}
                size="sm"
              >
                {cat}
              </Button>
            </Link>
          ))}
        </div>

        {/* Clubs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clubs && clubs.length > 0 ? (
            clubs.map((club) => {
              const isMember = userClubs.includes(club.id)
              const memberCount = club.club_members?.[0]?.count || 0
              
              return (
                <Card key={club.id} className="group overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="aspect-video bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                    {club.image_url ? (
                      <img 
                        src={club.image_url} 
                        alt={club.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Users className="h-12 w-12 text-primary/40" />
                    )}
                  </div>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge variant="secondary" className="mb-2">
                          {club.category}
                        </Badge>
                        <CardTitle className="text-xl">{club.name}</CardTitle>
                      </div>
                      {isMember && (
                        <Badge variant="default" className="ml-2">Joined</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm mb-4 line-clamp-2">
                      {club.description || 'No description available.'}
                    </CardDescription>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        {memberCount} members
                      </div>
                      <Link href={`/clubs/${club.id}`}>
                        <Button variant="ghost" size="sm" className="gap-1">
                          View <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              )
            })
          ) : (
            <div className="col-span-full text-center py-16">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No clubs found</h3>
              <p className="text-muted-foreground">
                {search || category 
                  ? 'Try adjusting your search or filters' 
                  : 'No clubs available yet. Check back later!'}
              </p>
            </div>
          )}
        </div>

        {/* Create Club Button for Leads */}
        {userProfile && (userProfile.role === 'lead' || userProfile.role === 'admin') && (
          <div className="fixed bottom-8 right-8">
            <Link href="/clubs/create">
              <Button size="lg" className="shadow-lg">
                Create Club
              </Button>
            </Link>
          </div>
        )}
      </div>
    </MainLayout>
  )
}
