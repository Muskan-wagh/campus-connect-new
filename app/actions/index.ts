'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createActionClient } from '@/lib/supabase/server'

// Authentication Actions
export async function signInWithEmail(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const supabase = await createActionClient()
  
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function signUpWithEmail(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const fullName = formData.get('fullName') as string
  const role = formData.get('role') as 'student' | 'lead' | 'admin'
  const department = formData.get('department') as string
  const yearOfStudy = formData.get('yearOfStudy') as string

  const supabase = await createActionClient()
  
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role: role,
        department: department,
        year_of_study: yearOfStudy ? parseInt(yearOfStudy) : null,
      },
    },
  })

  if (error) {
    return { error: error.message }
  }

  return { success: true }
}

export async function signOut() {
  const supabase = await createActionClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/login')
}

export async function resetPassword(email: string) {
  const supabase = await createActionClient()
  
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/login`,
  })

  if (error) {
    return { error: error.message }
  }

  return { success: true }
}

// Club Actions
export async function createClub(formData: FormData) {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'lead') {
    return { error: 'Only leads can create clubs' }
  }

  const name = formData.get('name') as string
  const description = formData.get('description') as string
  const category = formData.get('category') as string
  const imageUrl = formData.get('imageUrl') as string

  const { data: club, error } = await supabase
    .from('clubs')
    .insert({
      name,
      description,
      cover_image: imageUrl || null,
      is_approved: false,
    })
    .select()
    .single()

  if (error) {
    return { error: error.message }
  }

  await supabase.from('club_members').insert({
    club_id: club.id,
    user_id: user.id,
    role: 'lead',
    status: 'approved',
  })

  revalidatePath('/clubs')
  revalidatePath('/lead')
  revalidatePath('/admin')
  return { success: true, message: 'Club submitted for admin approval' }
}

export async function updateClub(clubId: string, formData: FormData) {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: memberCheck } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', clubId)
    .eq('user_id', user.id)
    .eq('status', 'approved')
    .single()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAuthorized = profile?.role === 'admin' || 
    (memberCheck?.role === 'lead' || memberCheck?.role === 'admin')

  if (!isAuthorized) {
    return { error: 'Not authorized' }
  }

  const name = formData.get('name') as string
  const description = formData.get('description') as string
  const category = formData.get('category') as string
  const imageUrl = formData.get('imageUrl') as string
  const isActive = formData.get('isActive') === 'true'

  const { error } = await supabase
    .from('clubs')
    .update({
      name,
      description,
      category,
      image_url: imageUrl || null,
      is_active: isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', clubId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/clubs')
  revalidatePath(`/clubs/${clubId}`)
  revalidatePath('/lead')
  return { success: true }
}

export async function deleteClub(clubId: string) {
  'use server'
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    throw new Error('Only admins can delete clubs')
  }

  const { error } = await supabase
    .from('clubs')
    .delete()
    .eq('id', clubId)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/clubs')
  revalidatePath('/admin')
}

// Club Membership Actions
export async function requestToJoinClub(clubId: string) {
  'use server'
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data: existing } = await supabase
    .from('club_members')
    .select('*')
    .eq('club_id', clubId)
    .eq('user_id', user.id)
    .single()

  if (existing) {
    throw new Error('Already requested or joined this club')
  }

  const { error } = await supabase.from('club_members').insert({
    club_id: clubId,
    user_id: user.id,
    role: 'member',
    status: 'pending',
  })

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/clubs')
  revalidatePath('/student')
}

export async function approveMember(clubId: string, userId: string) {
  'use server'
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data: memberCheck } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', clubId)
    .eq('user_id', user.id)
    .eq('status', 'approved')
    .single()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAuthorized = profile?.role === 'admin' || 
    (memberCheck?.role === 'lead' || memberCheck?.role === 'admin')

  if (!isAuthorized) {
    throw new Error('Not authorized')
  }

  const { error } = await supabase
    .from('club_members')
    .update({ status: 'approved' })
    .eq('club_id', clubId)
    .eq('user_id', userId)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/lead')
  revalidatePath(`/clubs/${clubId}`)
}

export async function rejectMember(clubId: string, userId: string) {
  'use server'
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data: memberCheck } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', clubId)
    .eq('user_id', user.id)
    .eq('status', 'approved')
    .single()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAuthorized = profile?.role === 'admin' || 
    (memberCheck?.role === 'lead' || memberCheck?.role === 'admin')

  if (!isAuthorized) {
    throw new Error('Not authorized')
  }

  const { error } = await supabase
    .from('club_members')
    .update({ status: 'rejected' })
    .eq('club_id', clubId)
    .eq('user_id', userId)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/lead')
  revalidatePath(`/clubs/${clubId}`)
}

export async function leaveClub(clubId: string) {
  'use server'
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('club_members')
    .delete()
    .eq('club_id', clubId)
    .eq('user_id', user.id)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/student')
  revalidatePath('/clubs')
}

// Event Actions
export async function createEvent(clubId: string, formData: FormData) {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: memberCheck } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', clubId)
    .eq('user_id', user.id)
    .eq('status', 'approved')
    .single()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAuthorized = profile?.role === 'admin' || 
    (memberCheck?.role === 'lead' || memberCheck?.role === 'admin')

  if (!isAuthorized) {
    return { error: 'Not authorized' }
  }

  const title = formData.get('title') as string
  const description = formData.get('description') as string
  const location = formData.get('location') as string
  const startDate = formData.get('startDate') as string
  const endDate = formData.get('endDate') as string
  const maxAttendees = formData.get('maxAttendees') as string
  const imageUrl = formData.get('imageUrl') as string

  const { error } = await supabase.from('events').insert({
    club_id: clubId,
    title,
    description,
    location,
    event_date: startDate,
    is_admin_approved: false,
    status: 'pending',
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/events')
  revalidatePath('/lead')
  return { success: true }
}

export async function updateEvent(eventId: string, formData: FormData) {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: event } = await supabase
    .from('events')
    .select('club_id')
    .eq('id', eventId)
    .single()

  if (!event) {
    return { error: 'Event not found' }
  }

  const { data: memberCheck } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', event.club_id)
    .eq('user_id', user.id)
    .eq('status', 'approved')
    .single()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAuthorized = profile?.role === 'admin' || 
    (memberCheck?.role === 'lead' || memberCheck?.role === 'admin')

  if (!isAuthorized) {
    return { error: 'Not authorized' }
  }

  const title = formData.get('title') as string
  const description = formData.get('description') as string
  const location = formData.get('location') as string
  const startDate = formData.get('startDate') as string
  const endDate = formData.get('endDate') as string
  const maxAttendees = formData.get('maxAttendees') as string
  const imageUrl = formData.get('imageUrl') as string
  const isPublished = formData.get('isPublished') === 'true'

  const { error } = await supabase
    .from('events')
    .update({
      title,
      description,
      location,
      start_date: startDate,
      end_date: endDate || null,
      max_attendees: maxAttendees ? parseInt(maxAttendees) : null,
      image_url: imageUrl || null,
      is_published: isPublished,
      updated_at: new Date().toISOString(),
    })
    .eq('id', eventId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/events')
  revalidatePath(`/events/${eventId}`)
  revalidatePath('/lead')
  return { success: true }
}

export async function deleteEvent(eventId: string) {
  'use server'
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data: event } = await supabase
    .from('events')
    .select('club_id')
    .eq('id', eventId)
    .single()

  if (!event) {
    throw new Error('Event not found')
  }

  const { data: memberCheck } = await supabase
    .from('club_members')
    .select('role')
    .eq('club_id', event.club_id)
    .eq('user_id', user.id)
    .eq('status', 'approved')
    .single()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const isAuthorized = profile?.role === 'admin' || 
    (memberCheck?.role === 'lead' || memberCheck?.role === 'admin')

  if (!isAuthorized) {
    throw new Error('Not authorized')
  }

  const { error } = await supabase
    .from('events')
    .delete()
    .eq('id', eventId)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/events')
  revalidatePath('/lead')
  revalidatePath('/admin')
}

export async function verifyClub(clubId: string, status: 'approved' | 'rejected') {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return { error: 'Only admins can verify clubs' }
  }

  const approved = status === 'approved'
  const { error } = await supabase
    .from('clubs')
    .update({ is_approved: approved })
    .eq('id', clubId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/admin')
  revalidatePath('/clubs')
  revalidatePath(`/clubs/${clubId}`)
  return { success: true }
}

export async function verifyEvent(eventId: string, status: 'approved' | 'rejected') {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return { error: 'Only admins can verify events' }
  }

  const approved = status === 'approved'
  const { error } = await supabase
    .from('events')
    .update({ 
      is_admin_approved: approved,
      status: approved ? 'approved' : 'rejected'
    })
    .eq('id', eventId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/admin')
  revalidatePath('/events')
  revalidatePath(`/events/${eventId}`)
  return { success: true }
}

// Event Registration Actions
export async function registerForEvent(eventId: string) {
  'use server'
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data: existing } = await supabase
    .from('event_registrations')
    .select('*')
    .eq('event_id', eventId)
    .eq('user_id', user.id)
    .single()

  if (existing) {
    throw new Error('Already registered for this event')
  }

  const { data: event } = await supabase
    .from('events')
    .select('max_attendees')
    .eq('id', eventId)
    .single()

  const { count } = await supabase
    .from('event_registrations')
    .select('*', { count: 'exact', head: true })
    .eq('event_id', eventId)
    .neq('status', 'cancelled')

  if (event?.max_attendees && count && count >= event.max_attendees) {
    throw new Error('Event is full')
  }

  const { error } = await supabase.from('event_registrations').insert({
    event_id: eventId,
    user_id: user.id,
    status: 'registered',
  })

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/events')
  revalidatePath('/student')
}

export async function cancelEventRegistration(eventId: string) {
  'use server'
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('event_registrations')
    .update({ status: 'cancelled' })
    .eq('event_id', eventId)
    .eq('user_id', user.id)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/events')
  revalidatePath('/student')
}

// Profile Actions
export async function updateProfile(formData: FormData) {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const fullName = formData.get('fullName') as string
  const bio = formData.get('bio') as string
  const department = formData.get('department') as string
  const yearOfStudy = formData.get('yearOfStudy') as string
  const avatarUrl = formData.get('avatarUrl') as string

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: fullName,
      bio: bio || null,
      department: department || null,
      year_of_study: yearOfStudy ? parseInt(yearOfStudy) : null,
      avatar_url: avatarUrl || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/profile')
  return { success: true }
}

// Announcement Actions
export async function createAnnouncement(formData: FormData) {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const title = formData.get('title') as string
  const content = formData.get('content') as string
  const clubId = formData.get('clubId') as string
  const isGlobal = formData.get('isGlobal') === 'true'

  const { error } = await supabase.from('announcements').insert({
    title,
    content,
    club_id: isGlobal ? null : clubId,
    is_global: isGlobal,
    created_by: user.id,
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/student')
  revalidatePath('/lead')
  revalidatePath(`/clubs/${clubId}`)
  return { success: true }
}

// Admin Actions
export async function updateUserRole(userId: string, role: 'student' | 'lead' | 'admin') {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return { error: 'Not authorized' }
  }

  const { error } = await supabase
    .from('profiles')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('id', userId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/admin')
  revalidatePath('/admin/users')
  return { success: true }
}

export async function toggleEventPublished(eventId: string, isPublished: boolean) {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return { error: 'Not authorized' }
  }

  const { error } = await supabase
    .from('events')
    .update({ is_published: isPublished, updated_at: new Date().toISOString() })
    .eq('id', eventId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/admin')
  revalidatePath('/admin/events')
  revalidatePath(`/events/${eventId}`)
  return { success: true }
}

export async function markAttendance(eventId: string, userId: string) {
  const supabase = await createActionClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin' && profile?.role !== 'lead') {
    return { error: 'Not authorized' }
  }

  const { error } = await supabase
    .from('event_registrations')
    .update({ status: 'attended', updated_at: new Date().toISOString() })
    .eq('event_id', eventId)
    .eq('user_id', userId)

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/events/${eventId}`)
  return { success: true }
}