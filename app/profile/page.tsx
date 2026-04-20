'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store/auth-store'
import { createClient } from '@/lib/supabase/client'
import { updateProfile } from '@/app/actions'
import { MainLayout } from '@/components/layouts/main-layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ImageUpload } from '@/components/ui/image-upload'
import { EmptyState } from '@/components/ui/empty-state'
import { getInitials } from '@/lib/utils'
import {
  User,
  Mail,
  Building2,
  GraduationCap,
  Edit2,
  Camera,
  Shield,
  Users,
  Calendar,
  Clock,
  Loader2,
  X,
  Check,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Tables } from '@/types/database'

type Club = Tables<'clubs'> & { club_members?: { count: number }[] }
type EventReg = Tables<'event_registrations'> & { event?: Tables<'events'> & { club?: Tables<'clubs'> } }

export default function ProfilePage() {
  const { profile, user } = useAuthStore()
  const router = useRouter()
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState('')
  const [myClubs, setMyClubs] = useState<Club[]>([])
  const [myEvents, setMyEvents] = useState<EventReg[]>([])
  const [clubsCount, setClubsCount] = useState(0)
  const [eventsCount, setEventsCount] = useState(0)
  const [loadingData, setLoadingData] = useState(true)
  const [editForm, setEditForm] = useState({
    fullName: '',
    bio: '',
    department: '',
    yearOfStudy: '',
  })

  useEffect(() => {
    setAvatarUrl(profile?.avatar_url || '')
    setEditForm({
      fullName: profile?.full_name || '',
      bio: profile?.bio || '',
      department: profile?.department || '',
      yearOfStudy: profile?.year_of_study?.toString() || '',
    })
  }, [profile])

  useEffect(() => {
    async function loadData() {
      if (!user) return
      const supabase = createClient()
      await useAuthStore.getState().fetchProfile()

      const [clubsRes, eventsRes] = await Promise.all([
        supabase
          .from('club_members')
          .select('club_id, clubs(*)')
          .eq('user_id', user.id)
          .eq('status', 'approved'),
        supabase
          .from('event_registrations')
          .select('*, event:events(*, club:clubs(*))')
          .eq('user_id', user.id)
          .neq('status', 'cancelled')
          .order('registered_at', { ascending: false }),
      ])

      const clubData = (clubsRes.data || []).map((m: any) => m.clubs).filter(Boolean)
      const eventData = (eventsRes.data || []).filter(Boolean)

      setMyClubs(clubData)
      setMyEvents(eventData)
      setClubsCount(clubData.length)
      setEventsCount(eventData.length)
      setLoadingData(false)
    }
    loadData()
  }, [user])

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
      case 'lead':
        return 'bg-primary/10 text-primary'
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
    }
  }

  const handleSave = async () => {
    setIsLoading(true)
    try {
      const formData = new FormData()
      formData.append('fullName', editForm.fullName)
      formData.append('bio', editForm.bio)
      formData.append('department', editForm.department)
      formData.append('yearOfStudy', editForm.yearOfStudy)
      formData.append('avatarUrl', avatarUrl)

      const result = await updateProfile(formData)
      if (result?.error) {
        toast.error(result.error)
      } else {
        toast.success('Profile updated successfully')
        setIsEditing(false)
        router.refresh()
        await useAuthStore.getState().fetchProfile()
      }
    } catch {
      toast.error('Failed to update profile')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Profile Header */}
          <Card className="mb-6 overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-primary/20 to-primary/5" />
            <CardContent className="pb-6 -mt-10">
              <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
                <div className="relative">
                  {isEditing ? (
                    <div className="h-20 w-20">
                      <ImageUpload
                        value={avatarUrl}
                        onChange={(url) => setAvatarUrl(url)}
                        onRemove={() => setAvatarUrl('')}
                        aspectRatio="1:1"
                        bucket="avatars"
                        className="[&_.relative]:h-20 [&_.relative]:w-20 [&_img]:rounded-full [&_.flex]:hidden"
                      />
                    </div>
                  ) : (
                    <Avatar className="h-20 w-20 border-4 border-background">
                      {profile?.avatar_url ? (
                        <AvatarImage src={profile.avatar_url} alt={profile.full_name || ''} />
                      ) : null}
                      <AvatarFallback className="text-2xl bg-primary/10 text-primary font-medium">
                        {getInitials(profile?.full_name || user?.email)}
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    {isEditing ? (
                      <Input
                        value={editForm.fullName}
                        onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                        className="text-lg font-bold max-w-xs"
                        placeholder="Your name"
                      />
                    ) : (
                      <h1 className="text-2xl font-bold truncate">
                        {profile?.full_name || 'User'}
                      </h1>
                    )}
                    {profile?.role && (
                      <Badge className={getRoleBadgeColor(profile.role)}>
                        <Shield className="h-3 w-3 mr-1" />
                        {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
                      </Badge>
                    )}
                  </div>
                  <p className="text-muted-foreground">{user?.email}</p>
                  <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                    {profile?.department && (
                      <div className="flex items-center gap-1">
                        <Building2 className="h-4 w-4" />
                        {profile.department}
                      </div>
                    )}
                    {profile?.year_of_study && (
                      <div className="flex items-center gap-1">
                        <GraduationCap className="h-4 w-4" />
                        Year {profile.year_of_study}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  {isEditing ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsEditing(false)}
                        disabled={isLoading}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Cancel
                      </Button>
                      <Button size="sm" onClick={handleSave} disabled={isLoading}>
                        {isLoading ? (
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4 mr-1" />
                        )}
                        Save
                      </Button>
                    </>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                      <Edit2 className="h-4 w-4 mr-1" />
                      Edit Profile
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Edit Form (shown when editing) */}
          {isEditing && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="text-lg">Edit Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea
                    id="bio"
                    value={editForm.bio}
                    onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                    placeholder="Tell us about yourself..."
                    rows={3}
                    maxLength={500}
                  />
                  <p className="text-xs text-muted-foreground">
                    {editForm.bio.length}/500 characters
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="department">Department</Label>
                    <Input
                      id="department"
                      value={editForm.department}
                      onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                      placeholder="e.g., Computer Science"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="yearOfStudy">Year of Study</Label>
                    <Input
                      id="yearOfStudy"
                      type="number"
                      min="1"
                      max="6"
                      value={editForm.yearOfStudy}
                      onChange={(e) => setEditForm({ ...editForm, yearOfStudy: e.target.value })}
                      placeholder="e.g., 3"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 rounded-xl">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{clubsCount}</p>
                    <p className="text-sm text-muted-foreground">Clubs Joined</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 rounded-xl">
                    <Calendar className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{eventsCount}</p>
                    <p className="text-sm text-muted-foreground">Events Registered</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/10 rounded-xl">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold capitalize">{profile?.role || 'Student'}</p>
                    <p className="text-sm text-muted-foreground">Role</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Bio Section (when not editing) */}
          {!isEditing && profile?.bio && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-5 w-5" />
                  About
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground whitespace-pre-wrap">{profile.bio}</p>
              </CardContent>
            </Card>
          )}

          {/* Tabs */}
          <Tabs defaultValue="clubs" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="clubs">My Clubs</TabsTrigger>
              <TabsTrigger value="events">My Events</TabsTrigger>
            </TabsList>

            <TabsContent value="clubs">
              {loadingData ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />
                  ))}
                </div>
              ) : myClubs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {myClubs.map((club) => (
                    <Link key={club.id} href={`/clubs/${club.id}`}>
                      <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardContent className="pt-6">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <Users className="h-5 w-5 text-primary" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium truncate">{club.name}</p>
                              <p className="text-sm text-muted-foreground">{club.category}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Users}
                  title="No clubs yet"
                  description="You haven't joined any clubs yet. Browse clubs and find ones that interest you."
                  action={{ label: 'Browse Clubs', href: '/clubs' }}
                />
              )}
            </TabsContent>

            <TabsContent value="events">
              {loadingData ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />
                  ))}
                </div>
              ) : myEvents.length > 0 ? (
                <div className="space-y-3">
                  {myEvents.map((reg) => (
                    <Link key={reg.id} href={`/events/${reg.event_id}`}>
                      <Card className="hover:shadow-md transition-shadow cursor-pointer mb-3">
                        <CardContent className="pt-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <Calendar className="h-5 w-5 text-primary" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium truncate">
                                  {(reg as any).event?.title || 'Event'}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {(reg as any).event?.club?.name || 'Campus Event'}
                                </p>
                              </div>
                            </div>
                            <Badge variant={reg.status === 'registered' ? 'default' : 'secondary'}>
                              {reg.status}
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Calendar}
                  title="No events yet"
                  description="You haven't registered for any events yet. Browse events and sign up."
                  action={{ label: 'Browse Events', href: '/events' }}
                />
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </MainLayout>
  )
}