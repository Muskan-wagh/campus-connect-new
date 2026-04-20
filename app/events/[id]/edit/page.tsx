import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { EventEditForm } from './edit-client'

export default async function EventEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) notFound()

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('id', id)
    .single()

  if (!event) notFound()

  const { data: membership } = await supabase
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
    membership?.role === 'lead' || membership?.role === 'admin'

  if (!isAuthorized) notFound()

  return <EventEditForm event={event} />
}